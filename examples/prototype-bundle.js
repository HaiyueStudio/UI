import { widgets } from './prototype-widgets.js';

// Preset setup callbacks create these siblings or slotted controls at runtime.
const setupElements = {
  'tab-bar': 'hy-icon',
  'action-sheet': 'hy-icon',
  'drag-source': 'hy-dropzone',
  dropzone: 'hy-drag-source',
};

const dependencies = {
  header: 'avatar button',
  navigation: 'button',
  metrics: 'statistic button',
  chart: 'button',
  table: 'input table button',
  layers: 'tree',
  stage: 'window button',
  properties: 'input button',
  social: 'tabs avatar button',
  'social-nav': 'button',
  'data-list': 'button',
  'data-form': 'form input button',
  'data-filter': 'filter-bar selector button',
  hotspot: 'button',
  'hy-header': 'header',
};
export function requiredElements(project) {
  const names = new Set();
  for (const page of [...project.pages, ...project.sourcePages]) {
    if (page.overlay) names.add('hy-' + { dialog: 'modal', bottom: 'bottom-panel', drawer: 'drawer' }[page.overlay]);
    for (const b of page.blocks) {
      const preset = widgets.get(b.type);
      if (preset) {
        names.add(preset.tag);
        if (setupElements[b.type]) names.add(setupElements[b.type]);
        for (const [, name] of preset.content.matchAll(/<(hy-[\w-]+)/g)) names.add(name);
      } else for (const name of (dependencies[b.type] ?? b.type).split(' ')) names.add('hy-' + name);
      if (b.action || b.binding?.source) names.add('hy-button');
      for (const layout of [b.layout, ...Object.values(b.breakpoints ?? {}).map((x) => x.layout)]) {
        if (layout?.mode === 'grid') names.add('hy-grid');
        if (['row', 'column'].includes(layout?.mode)) names.add('hy-space');
      }
    }
  }
  return names;
}
export function focusedRuntime(project, { tags, chunks, main }, source = false) {
  const entries = [...new Set([...requiredElements(project)].map((tag) => tags[tag]).filter(Boolean))];
  entries.push('api.js');
  const used = new Set(entries);
  for (const id of used) for (const dep of chunks[id].imports) used.add(dep);
  const modules = [...used]
    .map((id) => JSON.stringify(id) + ': function(exports,require){\n' + chunks[id].code + '\n}')
    .join(',\n');
  return [
    '// Haiyue UI · ' + entries.join(', '),
    '(() => {',
    'const modules = {\n' + modules + '\n};',
    'const cache = new Map();',
    'function load(path) {',
    '  const id = path.replace(/^\\.\\//, "");',
    '  if (!cache.has(id)) {',
    '    const exports = {};',
    '    cache.set(id, exports);',
    '    modules[id](exports, load);',
    '  }',
    '  return cache.get(id);',
    '}',
    ...entries.map((id) => (id === 'api.js' ? 'window.HaiyuePrototype = ' : '') + 'load(' + JSON.stringify(id) + ');'),
    '})();',
    source ? '' : main,
  ].join('\n');
}
