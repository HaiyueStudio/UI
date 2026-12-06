import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const entries = Object.entries(pkg.exports).filter(([, target]) => typeof target === 'object');
const files = entries.map(([, target]) => resolve(root, target.import.replace('./dist/', './src/').replace(/\.js$/, '.ts')));
const config = ts.getParsedCommandLineOfConfigFile(resolve(root, 'tsconfig.json'), {}, {
  ...ts.sys,
  onUnRecoverableConfigFileDiagnostic(diagnostic) {
    throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
  },
});
const program = ts.createProgram(files, {
  ...config.options,
  declaration: true,
  emitDeclarationOnly: false,
  sourceMap: false,
});
const checker = program.getTypeChecker();
const declarations = new Map();
const declarationSources = new Map();
const runtimeFiles = new Map();
const runtimeSources = new Map();
program.emit(undefined, (file, content, _bom, _error, sources) => {
  const source = sources?.[0];
  if (!source) return;
  if (file.endsWith('.d.ts')) {
    const key = file.replaceAll('\\', '/');
    declarations.set(source.fileName, key);
    declarationSources.set(key, { content, source: source.fileName });
  } else if (file.endsWith('.js')) {
    // Keep runtime analysis isolated from declarations left by an earlier build.
    const key = resolve(root, '.api-runtime', relative(config.options.outDir, file)).replaceAll('\\', '/');
    runtimeFiles.set(source.fileName, key);
    runtimeSources.set(key, { content, source: source.fileName });
  }
});
function inspectEmitted(sources, options) {
  const host = ts.createCompilerHost(options);
  const virtualDirectories = new Set();
  for (const file of sources.keys()) {
    for (let directory = dirname(file); !virtualDirectories.has(directory);) {
      virtualDirectories.add(directory);
      const parent = dirname(directory);
      if (parent === directory) break;
      directory = parent;
    }
  }
  const { fileExists, readFile, getSourceFile, directoryExists } = host;
  host.fileExists = file => sources.has(file.replaceAll('\\', '/')) || fileExists(file);
  host.readFile = file => sources.get(file.replaceAll('\\', '/'))?.content ?? readFile(file);
  host.directoryExists = directory => virtualDirectories.has(directory.replaceAll('\\', '/')) || directoryExists(directory);
  host.getSourceFile = (file, languageVersion, onError, shouldCreateNewSourceFile) => {
    const emitted = sources.get(file.replaceAll('\\', '/'));
    return emitted ? ts.createSourceFile(file, emitted.content, languageVersion, true)
      : getSourceFile(file, languageVersion, onError, shouldCreateNewSourceFile);
  };
  return ts.createProgram([...sources.keys()], options, host);
}
// Resolve references in the emitted public declarations themselves. Source
// implementations may use unrelated private aliases with the same name.
const declarationProgram = inspectEmitted(declarationSources, { ...config.options, noEmit: true });
const declarationChecker = declarationProgram.getTypeChecker();
const runtimeProgram = inspectEmitted(runtimeSources, { ...config.options, allowJs: true, noEmit: true });
const runtimeChecker = runtimeProgram.getTypeChecker();
const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });
const signatures = new Map();
const visited = new Set();

function resolveSymbol(typeChecker, symbol) {
  return symbol && symbol.flags & ts.SymbolFlags.Alias ? typeChecker.getAliasedSymbol(symbol) : symbol;
}

function symbolIdentity(symbol, emittedSources) {
  const ids = (symbol?.declarations ?? []).flatMap(node => {
    const filename = node.getSourceFile().fileName.replaceAll('\\', '/');
    const source = emittedSources ? emittedSources.get(filename)?.source : filename;
    if (!source || !source.startsWith(root.replaceAll('\\', '/') + '/')) return [];
    const names = [symbol.name];
    for (let parent = node.parent; parent && !ts.isSourceFile(parent); parent = parent.parent) {
      if (ts.isModuleDeclaration(parent)) names.unshift(parent.name.text);
    }
    return [`${relative(root, source).replaceAll('\\', '/')}:${names.join('.')}`];
  });
  return [...new Set(ids)].sort();
}

function recordSignature(symbol) {
  if (!symbol || visited.has(symbol)) return;
  visited.add(symbol);
  const nodesBySource = new Map();
  for (const declaration of symbol.declarations ?? []) {
    const source = declaration.getSourceFile();
    const emitted = declarationSources.get(source.fileName.replaceAll('\\', '/'));
    if (!emitted) continue;
    const topLevel = declaration.parent === source || ts.isVariableDeclaration(declaration) && declaration.parent.parent.parent === source;
    if (!topLevel || !declaration.name) continue;
    const node = ts.isClassDeclaration(declaration)
      ? ts.factory.updateClassDeclaration(declaration, declaration.modifiers, declaration.name, declaration.typeParameters, declaration.heritageClauses,
          declaration.members.filter(member =>
            !member.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.PrivateKeyword)
            && (!member.name || !ts.isPrivateIdentifier(member.name))))
      : declaration;
    const key = `${emitted.source.slice(root.length + 1).replaceAll('\\', '/')}:${symbol.name}`;
    const nodes = nodesBySource.get(key) ?? [];
    const references = [];
    visitReferences(node, references);
    nodes.push(JSON.stringify([printer.printNode(ts.EmitHint.Unspecified, node, source), references]));
    nodesBySource.set(key, nodes);
  }
  for (const [key, nodes] of nodesBySource) signatures.set(key, createHash('sha256').update(nodes.join('\n')).digest('hex'));
}

function visitReferences(node, references) {
  const reference = ts.isTypeReferenceNode(node) ? node.typeName
    : ts.isExpressionWithTypeArguments(node) || ts.isComputedPropertyName(node) ? node.expression
    : ts.isTypeQueryNode(node) ? node.exprName
    : ts.isImportTypeNode(node) ? node.qualifier : undefined;
  if (reference) {
    const target = resolveSymbol(declarationChecker, declarationChecker.getSymbolAtLocation(reference));
    const identity = symbolIdentity(target, declarationSources);
    references.push(identity);
    recordSignature(target);
  }
  ts.forEachChild(node, child => visitReferences(child, references));
}

function recordExport(target) {
  for (const declaration of target.declarations ?? []) {
    const file = declarations.get(declaration.getSourceFile().fileName);
    const source = file && declarationProgram.getSourceFile(file);
    if (!source) continue;
    const module = declarationChecker.getSymbolAtLocation(source);
    const symbol = module?.exports?.get(target.escapedName) ?? source.locals?.get(target.escapedName);
    if (symbol) recordSignature(resolveSymbol(declarationChecker, symbol));
  }
}
const entrypoints = Object.fromEntries(entries.map(([name], index) => {
  const source = program.getSourceFile(files[index]);
  const symbol = source && checker.getSymbolAtLocation(source);
  if (!symbol) throw new Error(`Cannot inspect public entry ${name}`);
  const runtimeSource = runtimeProgram.getSourceFile(runtimeFiles.get(source.fileName));
  const runtimeModule = runtimeSource && runtimeChecker.getSymbolAtLocation(runtimeSource);
  const runtimeExports = new Set(runtimeModule ? runtimeChecker.getExportsOfModule(runtimeModule).map(item => item.name) : []);
  const exports = checker.getExportsOfModule(symbol).map(symbol => {
    const target = resolveSymbol(checker, symbol);
    recordExport(target);
    return { name: symbol.name, kind: runtimeExports.has(symbol.name) ? 'value' : 'type', target: symbolIdentity(target) };
  }).sort((a, b) => a.name.localeCompare(b.name));
  return [name, exports];
}));
const snapshot = { schemaVersion: 4, package: pkg.name, exports: pkg.exports, entrypoints, signatures: Object.fromEntries([...signatures].sort(([a], [b]) => a.localeCompare(b))) };
const file = resolve(root, 'review/api-surface.json');
const serialized = JSON.stringify(snapshot, null, 2) + '\n';
if (process.argv[2] === '--write') {
  writeFileSync(file, serialized);
  console.log('[ui-api] Wrote reviewed API baseline.');
} else if (process.argv[2] === '--check') {
  if (readFileSync(file, 'utf8') !== serialized) throw new Error('UI API changed. Review the public surface and update review/api-surface.json explicitly.');
  console.log(`[ui-api] ${entries.length} entrypoints match the independent UI baseline.`);
} else throw new Error('Usage: node scripts/api-surface.mjs --check|--write');

function normalizeDeclaration(path, source) {
  const parsed = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const transformed = ts.transform(parsed, [context => {
    const visit = node => {
      if (ts.isClassElement(node) && !ts.isConstructorDeclaration(node)
        && (node.name && ts.isPrivateIdentifier(node.name)
          || ts.getModifiers(node)?.some(modifier => modifier.kind === ts.SyntaxKind.PrivateKeyword))) return undefined;
      return ts.visitEachChild(node, visit, context);
    };
    return node => ts.visitNode(node, visit);
  }]);
  try {
    return ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed }).printFile(transformed.transformed[0]);
  } finally { transformed.dispose(); }
}
