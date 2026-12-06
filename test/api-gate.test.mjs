import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, cpSync, symlinkSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const source = fileURLToPath(new URL('../', import.meta.url));
test('UI API gate works without Engine and detects public exports and referenced signature changes', () => {
  const root = mkdtempSync(resolve(tmpdir(), 'ui-api-isolation-'));
  try {
    for (const item of ['scripts/api-surface.mjs', 'src', 'review/api-surface.json', 'package.json', 'tsconfig.json', 'tsconfig.base.json']) {
      mkdirSync(resolve(root, item, '..'), { recursive: true });
      cpSync(resolve(source, item), resolve(root, item), { recursive: true });
    }
    symlinkSync(resolve(source, 'node_modules'), resolve(root, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
    const run = (flag = '--check') => spawnSync(process.execPath, ['scripts/api-surface.mjs', flag], { cwd: root, encoding: 'utf8' });
    let result = run();
    assert.equal(result.status, 0, result.stderr);
    const input = resolve(root, 'src/input.ts');
    const original = readFileSync(input, 'utf8');
    const signatureChange = original.replace('value: string;', 'value: string | number;');
    assert.notEqual(signatureChange, original);
    writeFileSync(input, signatureChange);
    result = run();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /UI API changed/);
    writeFileSync(input, original);
    const form = resolve(root, 'src/form.ts');
    const originalForm = readFileSync(form, 'utf8');
    const narrowed = originalForm.replace('type SettableFormValue = string | number | boolean', 'type SettableFormValue = string | number');
    assert.notEqual(narrowed, originalForm);
    writeFileSync(form, narrowed);
    result = run();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /UI API changed/);
    writeFileSync(form, originalForm);
    const entry = resolve(root, 'src/expandable.ts');
    const originalEntry = readFileSync(entry, 'utf8');
    writeFileSync(entry, originalEntry + '\nexport const HYUnreviewed = 1;\n');
    result = run();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /UI API changed/);
    writeFileSync(entry, originalEntry);

    const core = resolve(root, 'src/core/index.ts');
    const originalCore = readFileSync(core, 'utf8');
    const typeOnly = originalCore.replace('export { HYPlatformViewController }', 'export type { HYPlatformViewController }');
    assert.notEqual(typeOnly, originalCore);
    writeFileSync(core, typeOnly);
    result = run();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /UI API changed/);

    // Both possible targets already reach the snapshot through the core barrel.
    // A global union of declaration hashes cannot distinguish this retargeting.
    const alias = originalCore + "\nimport type { HYReason as Probe } from './types.js';\nexport interface HYAuditConsumer { keep(value: Probe): void; }\n";
    writeFileSync(core, alias);
    result = run('--write');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(run().status, 0);
    writeFileSync(core, alias.replace('HYReason as Probe', 'HYFeature as Probe'));
    result = run();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /UI API changed/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
