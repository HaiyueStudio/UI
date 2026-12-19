import { buildPrototypeModules } from './build-prototype-modules.mjs';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rollup } from 'rollup';
import { nodeResolve } from '@rollup/plugin-node-resolve';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assets = [
  ['code-editor.js', 'codemirror.js', 'es'],
];

await Promise.all(assets.map(async ([entry, file, format]) => {
  const input = resolve(repositoryRoot, 'examples', entry);
  const output = resolve(repositoryRoot, 'examples/vendor', file);
  mkdirSync(dirname(output), { recursive: true });
  const bundle = await rollup({ input, plugins: [nodeResolve({ browser: true })] });
  try {
    await bundle.write({ file: output, format, generatedCode: 'es2015', sourcemap: false });
  } finally {
    await bundle.close();
  }
  console.log(`Example asset built at ${output}`);
}));
await buildPrototypeModules(repositoryRoot);
