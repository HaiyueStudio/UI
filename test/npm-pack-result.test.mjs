import assert from 'node:assert/strict';
import test from 'node:test';
import { readNpmPackResult } from '../scripts/npm-pack-result.mjs';

test('npm pack reports can be arrays or keyed by package name', () => {
  const entry = { name: '@haiyue/ui', filename: 'haiyue-ui.tgz', files: [] };
  assert.deepEqual(readNpmPackResult(JSON.stringify([entry]), entry.name), entry);
  assert.deepEqual(readNpmPackResult(JSON.stringify({ [entry.name]: entry }), entry.name), entry);
  assert.throws(() => readNpmPackResult('[]', entry.name), /did not report a tarball/);
});
