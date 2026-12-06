import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';

test('Table event payloads and workflow component subpaths compile for TypeScript consumers', () => {
  const compiler = fileURLToPath(new URL('../node_modules/typescript/bin/tsc', import.meta.url));
  const fixture = fileURLToPath(new URL('./fixtures/table-consumer.ts', import.meta.url));
  const result = spawnSync(process.execPath, [
    compiler, '--noEmit', '--strict', '--module', 'NodeNext', '--target', 'ESNext',
    '--lib', 'ESNext,DOM,DOM.Iterable', fixture,
  ], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.error?.message ?? result.stdout ?? result.stderr);
});
