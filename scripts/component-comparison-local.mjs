import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import ts from '../node_modules/typescript/lib/typescript.js';

export function inspectLocal(root) {
  const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
  const sources = Object.entries(pkg.exports).filter(([key, entry]) =>
    /^\.\/[\w-]+$/.test(key) && !['./core', './portable'].includes(key) && typeof entry?.import === 'string')
    .map(([key, entry]) => [key.slice(2), resolve(root, entry.import.replace('./dist/', './src/').replace(/\.js$/, '.ts'))]);
  const config = ts.getParsedCommandLineOfConfigFile(resolve(root, 'tsconfig.json'), {}, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: diagnostic => { throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')); },
  });
  const program = ts.createProgram(sources.map(([, file]) => file), config.options);
  const checker = program.getTypeChecker();
  const resolveSymbol = symbol => symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  const pathOf = file => relative(root, file.fileName).replaceAll('\\', '/');
  const inRepo = node => pathOf(node.getSourceFile()).startsWith('src/');
  const ref = node => {
    const file = node.getSourceFile();
    return { path: pathOf(file), line: file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1 };
  };
  const tags = new Map();
  function walk(node, visitor) {
    visitor(node);
    ts.forEachChild(node, child => walk(child, visitor));
  }
  for (const file of program.getSourceFiles().filter(file => pathOf(file).startsWith('src/'))) {
    walk(file, node => {
      if (!ts.isCallExpression(node) || node.expression.getText(file) !== 'customElements.define') return;
      const [tag, ctor] = node.arguments;
      if (!tag || !ctor || !ts.isStringLiteral(tag)) return;
      const symbol = resolveSymbol(checker.getSymbolAtLocation(ctor));
      if (!symbol) return;
      if (!tags.has(symbol)) tags.set(symbol, new Set());
      tags.get(symbol).add(tag.text);
    });
  }
  const lifecycle = /^(?:attributeChanged|connected|connectedMove|disconnected|adopted|formAssociated|formDisabled|formReset|formStateRestore)Callback$/;
  const classes = new Map();
  function describeMembers(type) {
    const members = [];
    for (const member of checker.getPropertiesOfType(type)) {
      const name = member.name;
      if (name.startsWith('__@') || lifecycle.test(name)) continue;
      const declarations = (member.declarations ?? []).filter(inRepo);
      const publicDeclarations = declarations.filter(node => !node.modifiers?.some(modifier =>
        [ts.SyntaxKind.PrivateKeyword, ts.SyntaxKind.ProtectedKeyword].includes(modifier.kind)));
      if (!publicDeclarations.length) continue;
      const node = publicDeclarations[0];
      const kind = ts.isMethodDeclaration(node) || ts.isMethodSignature(node) ? 'method' : 'property';
      members.push({ name, kind, ...ref(node) });
    }
    return members;
  }
  function describeClass(symbol) {
    if (classes.has(symbol)) return classes.get(symbol);
    const declaration = symbol.declarations.find(ts.isClassDeclaration);
    const type = checker.getDeclaredTypeOfSymbol(symbol);
    const members = describeMembers(type);
    const secondary = new Map();
    function collectDeclared(type) {
      for (const node of type.symbol?.declarations ?? []) {
        if (!inRepo(node) || !ts.isClassDeclaration(node)) continue;
        for (const item of node.members) {
          if (item.name?.getText() === 'observedAttributes') {
            walk(item, value => {
              if (ts.isStringLiteral(value)) secondary.set(`attribute:${value.text}`, { name: value.text, kind: 'attribute', ...ref(value) });
            });
          }
          walk(item, value => {
            if (ts.isBinaryExpression(value) && value.operatorToken.kind === ts.SyntaxKind.EqualsToken
              && ts.isPropertyAccessExpression(value.left) && value.left.name.text === 'name' && ts.isStringLiteral(value.right)
              && checker.getTypeAtLocation(value.left.expression).symbol?.name === 'HTMLSlotElement') {
              const name = value.right.text;
              secondary.set(`slot:${name}`, { name, kind: 'slot', ...ref(value.right) });
            }
            if (ts.isCallExpression(value) && ts.isPropertyAccessExpression(value.expression) && value.expression.name.text === 'add'
              && ts.isPropertyAccessExpression(value.expression.expression) && value.expression.expression.name.text === 'part') {
              for (const name of value.arguments.filter(ts.isStringLiteral)) {
                secondary.set(`part:${name.text}`, { name: name.text, kind: 'part', ...ref(name) });
              }
            }
            if (!ts.isNewExpression(value) || !ts.isIdentifier(value.expression) || !/^(?:Custom)?Event$/.test(value.expression.text)) return;
            const name = value.arguments?.[0];
            if (name && ts.isStringLiteral(name)) secondary.set(`event:${name.text}`, { name: name.text, kind: 'event', ...ref(name) });
          });
        }
      }
      for (const base of type.getBaseTypes() ?? []) collectDeclared(base);
    }
    collectDeclared(type);
    const value = { name: symbol.name, tags: [...(tags.get(symbol) ?? [])].sort(), ...ref(declaration),
      members: [...members, ...secondary.values()].sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name)) };
    classes.set(symbol, value);
    return value;
  }
  const components = {};
  for (const [key, file] of sources) {
    const node = program.getSourceFile(file.replaceAll('\\', '/'));
    const moduleSymbol = node && checker.getSymbolAtLocation(node);
    if (!moduleSymbol) throw new Error(`Cannot resolve local entry ${key}`);
    const exports = checker.getExportsOfModule(moduleSymbol).map(resolveSymbol);
    components[key] = {
      path: pathOf(node),
      classes: exports.filter(symbol => symbol?.declarations?.some(ts.isClassDeclaration)).map(describeClass),
      shapes: exports.flatMap(symbol => {
        const declaration = symbol?.declarations?.find(node => ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node));
        if (!declaration) return [];
        const members = describeMembers(checker.getDeclaredTypeOfSymbol(symbol));
        return members.length ? [{ name: symbol.name, ...ref(declaration), members }] : [];
      }),
      functions: exports.flatMap(symbol => (symbol?.declarations ?? []).filter(ts.isFunctionDeclaration)
        .map(node => ({ name: symbol.name, ...ref(node) }))).filter(item => !item.name.startsWith('define')),
    };
  }
  return { package: pkg.name, version: pkg.version, components: Object.fromEntries(Object.entries(components).sort(([a], [b]) => a.localeCompare(b))) };
}
