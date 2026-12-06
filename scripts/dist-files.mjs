import assert from 'node:assert/strict';
import { readFileSync, readdirSync, realpathSync, unlinkSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const configuration = resolve(root, 'tsconfig.json');
const config = ts.parseJsonConfigFileContent(JSON.parse(readFileSync(configuration, 'utf8')), ts.sys, root, undefined, configuration);
const toPackagePath = file => relative(root, file).split(sep).join('/');
const emitted = /(?:\.js(?:\.map)?|\.d\.ts(?:\.map)?)$/u;

export function expectedDistFiles() {
  return config.fileNames.flatMap(source => ts.getOutputFileNames(config, source, !ts.sys.useCaseSensitiveFileNames))
    .map(toPackagePath).filter(file => emitted.test(file)).sort();
}

if (process.argv[2] === '--prune') {
  assert.equal(realpathSync(dist), resolve(realpathSync(root), 'dist'), 'Expected a local dist directory');
  const expected = new Set(expectedDistFiles());
  for (const entry of readdirSync(dist, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !emitted.test(entry.name)) continue;
    const file = resolve(entry.parentPath, entry.name);
    if (!expected.has(toPackagePath(file))) unlinkSync(file);
  }
}
