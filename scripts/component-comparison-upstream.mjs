export const upstreams = {
  antd: {
    name: 'Ant Design', version: '6.7.2', catalog: 'https://ant.design/components/overview/',
    route: '/components/', repository: 'ant-design/ant-design',
    document: slug => `components/${slug}/index.en-US.md`,
  },
  elementPlus: {
    name: 'Element Plus', version: '2.14.9', catalog: 'https://element-plus.org/en-US/component/overview.html',
    route: '/en-US/component/', repository: 'element-plus/element-plus',
    document: slug => `docs/en-US/component/${slug}.md`,
  },
};

const clean = value => value.replace(/<[^>]+>/g, '').replace(/[`*~]/g, '')
  .replace(/\s*\^\([^)]+\)|\s*\{#[^}]+\}/g, '').replaceAll('\\|', '|').trim();

export function catalogLinks(html, source) {
  const result = new Map();
  const catalog = new URL(source.catalog);
  for (const [, href] of html.matchAll(/\bhref=["']([^"']+)["']/g)) {
    const url = new URL(href, catalog);
    if (url.origin !== catalog.origin || !url.pathname.startsWith(source.route)) continue;
    const slug = url.pathname.slice(source.route.length).replace(/(?:\.html|\/)$/, '');
    if (!/^[_a-z][a-z0-9-]*$/.test(slug) || ['overview', 'changelog'].includes(slug)) continue;
    if (!result.has(slug)) result.set(slug, new URL(`${source.route}${slug}${source.route === '/components/' ? '/' : '.html'}`, catalog).href);
  }
  return result;
}

function cells(line) {
  return line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(cell => cell.trim());
}

function tableKind(headings, column) {
  const scope = headings.slice(-2).join(' ');
  if (/token/i.test(scope) || /token/i.test(column)) return 'token';
  if (/semantic dom/i.test(scope)) return 'semantic';
  if (/\bslots?\b/i.test(scope) || /slot/i.test(column)) return 'slot';
  if (/\bevents?\b/i.test(scope) || /event/i.test(column)) return 'event';
  if (/\b(ref|exposes?|methods?|functions?)\b/i.test(scope) || /method|function/i.test(column)) return 'method';
  return 'property';
}

export function parseDocument(markdown, slug) {
  const lines = markdown.split(/\r?\n/);
  const title = clean(lines.find(line => /^title:\s/.test(line))?.replace(/^title:\s*/, '')
    ?? lines.find(line => /^#\s/.test(line))?.slice(2) ?? slug);
  const groups = new Map();
  const demos = new Set();
  const headings = [];
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (/^```|^~~~/.test(line)) { inFence = !inFence; continue; }
    if (inFence) continue;
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      headings.length = level - 1;
      headings[level - 1] = clean(heading[2]);
    }
    const antDemo = /<code\b[^>]*\bsrc=["'](?:\.\/)?demo\/([^"']+)["']/.exec(line);
    if (antDemo) demos.add(antDemo[1].replace(/\.[^.]+$/, ''));
    if (/^:::demo\b/.test(line)) {
      const demo = lines.slice(i + 1, i + 8).find(candidate => /^\s*[\w-]+\/[\w/.-]+\s*$/.test(candidate));
      if (demo) demos.add(demo.trim());
    }
    if (!line.startsWith('|') || !/^\s*\|?\s*:?-{2,}/.test(lines[i + 1] ?? '')) continue;
    const header = cells(line);
    const scope = headings.filter(Boolean).slice(title === headings[0] ? 1 : 0);
    const apiTable = scope.some(name => /\b(api|design token|semantic dom|attributes?|events?|slots?|exposes?|methods?)\b/i.test(name))
      || /property|attribute|prop|event|method|parameter|slot|token/i.test(header[0]);
    i += 2;
    for (; i < lines.length && /^\s*\|/.test(lines[i]); i++) {
      if (!apiTable) continue;
      const [rawName] = cells(lines[i]);
      const name = clean(rawName).replace(/\s+[56]\.\d+(?:\.\d+)?$/, '');
      if (!name || /^[-—]+$/.test(name)) continue;
      let kind = tableKind(scope, header[0]);
      if (kind === 'property' && /^on[A-Z]/.test(name)) kind = 'event';
      const group = scope.join(' / ') || 'API';
      const key = `${group}\0${kind}`;
      if (!groups.has(key)) groups.set(key, { name: group, kind, items: [] });
      const items = groups.get(key).items;
      if (!items.some(item => item.name === name)) items.push({ name, line: i + 1, ...(rawName.includes('~~') || /\^\(deprecated/i.test(rawName) ? { deprecated: true } : {}) });
    }
    i--;
  }
  return { title, tables: [...groups.values()], demos: [...demos] };
}

async function fetchText(url) {
  let failure;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (response.ok) return await response.text();
      if (response.status === 404) return null;
      throw new Error(`HTTP ${response.status}: ${url}`);
    } catch (error) {
      failure = error;
      if (attempt < 2) await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 500));
    }
  }
  throw failure;
}

export async function collectUpstream() {
  const result = {};
  for (const [id, source] of Object.entries(upstreams)) {
    const html = await fetchText(source.catalog);
    if (!html) throw new Error(`Catalog unavailable: ${source.catalog}`);
    const routes = [...catalogLinks(html, source)].sort(([a], [b]) => a.localeCompare(b));
    if (routes.length < 50) throw new Error(`Catalog parser found only ${routes.length} entries for ${source.name}`);
    const components = {};
    for (let start = 0; start < routes.length; start += 10) {
      await Promise.all(routes.slice(start, start + 10).map(async ([slug, url]) => {
        const path = source.document(slug);
        const markdown = await fetchText(`https://raw.githubusercontent.com/${source.repository}/${source.version}/${path}`);
        components[slug] = {
          url, source: `https://github.com/${source.repository}/blob/${source.version}/${path}`,
          ...(markdown === null ? { title: slug, missingSource: true, tables: [], demos: [] } : parseDocument(markdown, slug)),
        };
      }));
    }
    result[id] = { name: source.name, version: source.version, catalog: source.catalog,
      components: Object.fromEntries(routes.map(([slug]) => [slug, components[slug]])) };
  }
  return { schemaVersion: 1, libraries: result };
}
