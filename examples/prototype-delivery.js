import { activeBinding } from './prototype-data.js';
import { mapMock } from './prototype-mock.js';
import { prototypeFlowEdges } from './prototype-flow.js';
import { prototypeLink } from './prototype-page.js';
import { resolveInstance, reusableSource, startPrototypePage, visiblePrototypeBlocks } from './prototype-presentation.js';
import { createPrototypeZip } from './prototype-zip.js';

function usesArtwork(block) {
  if (block.props?.compose) return false;
  return block.type === 'image-preview' || block.type === 'masonry' || block.type === 'social' ||
    (block.type === 'carousel' && (!block.props?.slides || block.props.slides.some((slide, index) => index < 4 && !slide.image)));
}

export function needsArtwork(workspace, pages) {
  for (const { block } of visiblePrototypeBlocks(workspace, pages)) if (usesArtwork(block)) return true;
  return false;
}

// Partial delivery must not disclose records or initial values belonging to
// unrelated boards. Inspect resolved overrides, including nested instances.
function scopedData(workspace, pages) {
  const { data } = workspace;
  if (!data || pages.length === workspace.pages.length) return data;
  const sources = new Set();
  const variables = new Set();
  const expression = value => {
    if (typeof value === 'string' && value.startsWith('$')) variables.add(value.slice(1));
  };
  function collect(block) {
    const { events } = block;
    const binding = activeBinding(block);
    if (binding) {
      sources.add(binding.source);
      for (const key of ['variable', 'filterVariable', 'searchVariable', 'selectionVariable']) variables.add(binding[key]);
    }
    for (const event of events ?? []) {
      for (const step of event.steps) {
        const read = value => {
          if (!['$ok', '$value', '$drag'].includes(value)) expression(value);
        };
        if (['eq', 'ne', 'gt', 'lt'].includes(step.condition)) {
          read(step.left);
          read(step.right);
        } else if (step.condition === 'truth') read(step.left);
        if (step.type === 'set') variables.add(step.variable);
        if (['set', 'toast', 'update', 'create'].includes(step.type)) read(step.value);
        if (['refresh', 'update', 'create', 'move', 'remove'].includes(step.type)) sources.add(step.source);
        if (['update', 'create', 'move', 'remove'].includes(step.type)) read(step.row);
        if (step.type === 'move') read(step.before);
      }
    }
    if (block.type === 'instance') resolveInstance(block, workspace)?.blocks.forEach(collect);
  }
  for (const page of pages) page.blocks.forEach(collect);
  const pick = (record, keys) => Object.fromEntries(Object.entries(record).filter(([key]) => keys.has(key)));
  const used = pick(data.sources, sources);
  for (const source of Object.values(used)) Object.values(source.mock?.params ?? {}).forEach(expression);
  return { sources: used, variables: pick(data.variables, variables) };
}

// A delivery needs the mapped rows and live filters, never the original API
// response (which may contain fields that the author didn't choose to display).
function deliveryData(workspace, pages, schemaOnly) {
  const data = scopedData(workspace, pages);
  if (!data) return;
  const sources = Object.entries(data.sources).map(([key, source]) => {
    const { mock, columns, state, delay } = source;
    if (schemaOnly) return [key, { columns, state, delay, rows: [] }];
    if (!mock) return [key, source];
    const rows = mapMock(source);
    return [key, { columns, state, delay, rows, ...(mock.params && { mock: { params: mock.params } }) }];
  });
  const variables = schemaOnly
    ? Object.fromEntries(Object.keys(data.variables).map(key => [key, null]))
    : data.variables;
  return { variables, sources: Object.fromEntries(sources) };
}

export function deliveryDocument(workspace, { pageIds, startId, picture = false, schemaOnly = false } = {}) {
  const pages = pageIds ? workspace.pages.filter(page => pageIds.has(page.id)) : workspace.pages;
  const start = pages.find(page => page.id === startId && !page.overlay) ?? startPrototypePage({ ...workspace, pages }) ?? (picture?pages[0]:undefined);
  if (!start) return;
  const included = new Set(pages.map(page => page.id));
  // Follow each effective instance separately: overrides can differ for the same master.
  const refs = new Set();
  function collectMasters(block) {
    if (block.type !== 'instance') return;
    const instance = resolveInstance(block, workspace);
    if (!instance) return;
    refs.add(block.ref);
    instance.blocks.forEach(collectMasters);
  }
  for (const page of pages) page.blocks.forEach(collectMasters);
  const library = workspace.library?.filter(entry => refs.has(entry.id));
  const sources = new Map();
  for (const entry of library ?? []) {
    if (included.has(entry.page)) continue;
    const source = reusableSource(workspace.pages, entry);
    if (!source) continue;
    if (!sources.has(entry.page)) sources.set(entry.page, { page: source.page, ids: new Set() });
    const { ids } = sources.get(entry.page);
    for (const block of source.blocks) ids.add(block.id);
  }
  const sourcePages = [...sources.values()].map(({ page, ids }) => ({ ...page, blocks: page.blocks.filter(block => ids.has(block.id)) }));
  return structuredClone({ ...start, current: start.id, start: start.id, pages, sourcePages,
    library, theme: workspace.theme, data: deliveryData(workspace, pages, schemaOnly) });
}

export function inspectDelivery(document) {
  const visible = [...visiblePrototypeBlocks(document)];
  const issues = prototypeFlowEdges(document, visible).filter(edge => edge.broken).map(edge =>
    edge.page.title + ' / ' + edge.label + ' · ' + edge.targetLabel);
  const images = new Map();
  function image(url, label) {
    if (url) {
      const locations = images.get(url) ?? [];
      locations.push(label);
      images.set(url, locations);
    } else issues.push(label + ' · 未配置图片');
  }
  let artwork = false;
  for (const { page, block, source } of visible) {
    artwork ||= usesArtwork(block);
    const label = page.title + ' / ' + (block === source ? block.title : source.title + ' / ' + block.title);
    if (block.design?.fill === 'image') image(block.texture, label + '背景');
    if (block.type === 'image') image(block.source, label);
    if (block.type === 'carousel' && !block.props?.compose) {
      for (const [index, slide] of (block.props?.slides ?? []).entries()) {
        const slot = label + ' / 幻灯片 ' + (index + 1);
        if (slide.image || index >= 4) image(slide.image, slot);
        if (slide.link && !prototypeLink(slide.link)) issues.push(slot + ' · 链接地址无效');
      }
    }
  }
  return { issues, images, artwork };
}

export async function checkDeliveryImages(images) {
  const results = await Promise.all([...images].map(async ([url, locations]) => {
    const image = new Image();
    image.src = url;
    try { await image.decode(); }
    catch { return locations.map(label => label + ' · 图片无法读取'); }
    return [];
  }));
  return results.flat();
}

function htmlCode(document, styles, runtime, split) {
  const title = document.title.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const data = JSON.stringify(document, null, split ? 2 : 0).replaceAll('<', '\\u003c');
  const css = split ? '<link rel="stylesheet" href="./styles.css">' : '<style>\n' + styles + '\n</style>';
  const script = split ? '<script src="./app.js"></script>' : '<script>\n' + runtime.replace(/<\/script/gi, '<\\/script') + '\n</script>';
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${css}
</head>
<body class="prototype-output">
<main id="prototype-page"></main>
<script type="application/json" id="prototype-data">${data}</script>
${script}
</body>
</html>
`;
}

export function packageDelivery(document, styles, runtime, format, main) {
  if (format === 'html') return new Blob([htmlCode(document, styles, runtime, false)], { type: 'text/html;charset=utf-8' });
  const files = new Map([['styles.css', styles], ['app.js', runtime]]);
  const paths = new Map();
  function extract(url) {
    if (!url) return url;
    if (paths.has(url)) return paths.get(url);
    const match = /^data:image\/(png|jpeg|webp|gif|avif);base64,([a-z0-9+/]+=*)$/i.exec(url);
    if (!match) return url;
    const extension = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const path = 'assets/image-' + (paths.size + 1) + '.' + extension;
    let decoded;
    try { decoded = atob(match[2]); }
    catch { return url; }
    files.set(path, Uint8Array.from(decoded, character => character.charCodeAt(0)));
    paths.set(url, './' + path);
    return './' + path;
  }
  const { title, kind, current, start, pages, sourcePages, library, theme, data, images } = structuredClone(document);
  for (const page of [...pages, ...sourcePages]) {
    for (const block of page.blocks) {
      if (block.texture) block.texture = extract(block.texture);
      for (const value of Object.values(block.overrides??{})) if (value.source) value.source=extract(value.source);
      if (block.source) block.source = extract(block.source);
      for (const slide of block.props?.slides ?? []) if (slide.image) slide.image = extract(slide.image);
    }
  }
  const output = { title, kind, current, start, pages, sourcePages, library, theme, data, images: images?.map(extract) };
  if(format==='source'){
    const scripts=['project.js'];
    files.set('project.js','// 项目主题、数据、组件库与入口\nwindow.prototypeProject = '+JSON.stringify({...output,pages:[]},null,2).replaceAll('"__proto__":','["__proto__"]:')+';');
    for(const page of pages){
      const path='pages/board-'+page.id+'.js';
      scripts.push(path);
      files.set(path,'// 画板和图层\nwindow.prototypeProject.pages.push('+JSON.stringify(page,null,2).replaceAll('"__proto__":','["__proto__"]:')+');');
    }
    files.set('main.js',main);
    files.set('README.txt','直接打开 index.html。修改 pages 中各画板及图层，project.js 中的主题与数据，main.js 中的路由和事件，以及 styles.css 中的样式。app.js 是按需打包的运行库。');
    const html=htmlCode({title},styles,runtime,true).replace(/<script type="application\/json".*?<\/script>/s,()=>scripts.map(path=>'<script src="./'+path+'"></script>').join('\n'));
    files.set('index.html',html.replace('</body>','<script src="./main.js"></script>\n</body>'));
  }else files.set('index.html', htmlCode(output, styles, runtime, true));
  return createPrototypeZip(files);
}
