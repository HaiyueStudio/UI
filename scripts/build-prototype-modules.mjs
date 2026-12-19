import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { rollup } from 'rollup';

// Preserve Rollup's shared dependency graph. The editor packs only reachable
// chunks, without eval, external requests or an ES module server at file://.
export async function buildPrototypeModules(root) {
  const read = (path) => readFileSync(resolve(root, path), 'utf8');
  const tags = {};
  const entries = {};
  for (const [, fn, file] of read('dist/index.js').matchAll(
    /^import \{ (define\w+Components) \} from '\.\/(.+)\.js';/gm,
  )) {
    const source = read('dist/' + file + '.js');
    const names = [...source.matchAll(/customElements\.define\(['"](hy-[\w-]+)['"]/g)].map((m) => m[1]);
    if (!names.length) continue;
    entries[file] = 'import { ' + fn + ' } from "./dist/' + file + '.js"; ' + fn + '();';
    for (const name of names) tags[name] = file + '.js';
  }
  const input = Object.fromEntries(Object.keys(entries).map((name) => [name, 'virtual:' + name]));
  input.api = 'virtual:api';
  entries.api =
    "export {renderPrototypePage} from './examples/prototype-page.js'; export {createPrototypeDataSession} from './examples/prototype-data.js'; export {prototypeDevice} from './examples/prototype-layout.js';";

  const bundle = await rollup({
    input,
    plugins: [
      {
        name: 'focused-registration',
        resolveId(id, importer) {
          if (id.startsWith('virtual:')) return id;
          if (importer?.startsWith('virtual:')) return resolve(root, id);
        },
        load(id) {
          if (id.startsWith('virtual:')) return entries[id.slice(8)];
        },
      },
    ],
  });
  try {
    const { output } = await bundle.generate({
      format: 'cjs',
      generatedCode: 'es2015',
      entryFileNames: '[name].js',
      chunkFileNames: 'shared-[hash].js',
    });
    const chunks = Object.fromEntries(output.map((c) => [c.fileName, { code: c.code, imports: c.imports }]));
    writeFileSync(
      resolve(root, 'examples/vendor/prototype-modules.json'),
      JSON.stringify({ tags, chunks, main: read('examples/prototype-export.js') }),
    );
  } finally {
    await bundle.close();
  }
}
