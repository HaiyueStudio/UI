import { prototypeComponents, prototypeRegions, prototypeTemplates } from './prototype-page.js';

export const draftKey = 'haiyue-prototype-drafts-v1';
export const formatVersion = 1;

export function createWorkspace(kind) {
  const template = prototypeTemplates[kind];
  return { kind, current: 1, pages: [{ id: 1, kind, title: template.title, width: template.width, height: template.height,
    blocks: template.blocks.map((block, index) => ({ ...block, id: index + 1 })) }] };
}

export function nextId(items) {
  return items.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
}

export function validImage(value, limit = 700_000) {
  return typeof value === 'string' && value.length <= limit && /^data:image\/(?:png|jpeg|webp|gif|avif);base64,[a-z\d+/]+={0,2}$/i.test(value);
}

const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const label = (value, limit) => typeof value === 'string' && value.length <= limit;
const id = value => integer(value, 1, 1_000_000_000);
const records = (value, check) => value === undefined || Array.isArray(value) && value.length <= 100 && value.every(check);
const textFields = (...names) => item => item && names.every(name => label(item[name], 250));
const object = value => value && typeof value === 'object' && !Array.isArray(value);

function validProperties(block) {
  const props = block.props;
  if (props !== undefined && (!object(props)
    || !records(props.metrics, textFields('label', 'value'))
    || !records(props.columns, textFields('label'))
    || !records(props.rows, row => Array.isArray(row) && row.length <= 100 && row.every(cell => label(cell, 250)))
    || !records(props.slides, slide => textFields('label', 'title', 'text')(slide) &&
      (slide.image === undefined || validImage(slide.image)) && (slide.link === undefined || label(slide.link, 512)))
    || !records(props.tabLabels, value => label(value, 80))
    || (props.padding !== undefined && !integer(props.padding, 0, 48000))
    || (props.gap !== undefined && !integer(props.gap, 0, 80))
    || !['fillWidth', 'fillHeight'].every(key => props[key] === undefined || typeof props[key] === 'boolean'))) return false;
  const action = block.action;
  return action === undefined || object(action) && label(action.label, 80) &&
    (action.type === 'back' || action.type === 'page' && id(action.page) || action.type === 'dialog' && label(action.title, 80) && label(action.text, 500)
      || action.type === 'tab' && id(action.target) && ['first', 'second'].includes(action.region));
}

function validatePage(raw, kind) {
  if (!object(raw) || !id(raw.id) || !label(raw.title, 80) || !raw.title.trim() ||
    !integer(raw.width, 90, 4096) || !integer(raw.height, 48, 48_000) ||
    !Array.isArray(raw.blocks) || raw.blocks.length > 500) throw new Error('页面数据无效');
  const blocks = new Map();
  for (const block of raw.blocks) {
    if (!object(block) || !id(block.id) || blocks.has(block.id) || !Object.hasOwn(prototypeComponents, block.type)
      || !label(block.title, 80) || !label(block.text, 250) || !integer(block.x, 0, 48000)
      || !integer(block.y, 0, 48000) || !integer(block.width, 1, 48000) || !integer(block.height, 1, 48000)
      || (block.direction !== undefined && !['horizontal', 'vertical'].includes(block.direction))
      || (block.ratio !== undefined && !(typeof block.ratio === 'number' && block.ratio >= 0 && block.ratio <= 1))
      || !['hidden', 'locked', 'fill'].every(key => block[key] === undefined || typeof block[key] === 'boolean')
      || (block.background !== undefined && (typeof block.background !== 'string' || !/^#[0-9a-f]{6}$/i.test(block.background)))
      || (block.source !== undefined && !validImage(block.source, Infinity))
      || !validProperties(block)) throw new Error('板块属性无效');
    blocks.set(block.id, block);
  }
  for (const block of blocks.values()) {
    const visited = new Set([block.id]);
    for (let item = block; item.parentId !== undefined;) {
      const parent = blocks.get(item.parentId);
      if (!parent || visited.has(parent.id) || visited.size > 32 ||
        !prototypeRegions(parent).some(([region]) => region === item.region)) throw new Error('容器关系无效');
      visited.add(parent.id);
      item = parent;
    }
  }
  return { id: raw.id, kind, title: raw.title, width: raw.width, height: raw.height, blocks: raw.blocks };
}

export function parseWorkspace(record) {
  if (record?.version === formatVersion && record.project) record = migrateProject(record.project);
  if (!object(record) || record.version !== formatVersion || !Object.hasOwn(prototypeTemplates, record.kind) ||
    !Array.isArray(record.pages) || !record.pages.length || record.pages.length > 30) throw new Error('不支持的原型项目');
  const pages = record.pages.map(page => validatePage(page, record.kind));
  if (new Set(pages.map(page => page.id)).size !== pages.length || !pages.some(page => page.id === record.current)) {
    throw new Error('页面标识无效');
  }
  return { kind: record.kind, current: record.current, pages };
}

function migrateProject(project, active) {
  if (!object(project) || !Array.isArray(project.blocks) || (project.pages !== undefined && !Array.isArray(project.pages))) {
    throw new Error('不支持的原型项目');
  }
  const legacyPages = [project, ...(project.pages ?? [])];
  const ids = new Map(legacyPages.map((page, index) => [page.id ?? 'home', index + 1]));
  if (legacyPages.length !== ids.size) throw new Error('页面标识无效');
  const pages = legacyPages.map((page, index) => ({
    id: index + 1, title: page.title, width: page.width, height: page.height,
    blocks: page.blocks.map(block => {
      const { action, target, actionText, padding, ...rest } = block;
      const label = (block.text || block.title).slice(0, 80);
      if (action === 'page') rest.action = { type: action, label, page: ids.get(target) ?? index + 1 };
      else if (action === 'back') rest.action = { type: action, label };
      else if (action === 'dialog') rest.action = { type: action, label, title: block.title, text: actionText ?? '' };
      if (padding !== undefined) rest.props = { ...rest.props, padding };
      if (!rest.background) delete rest.background;
      if (!rest.source) delete rest.source;
      return rest;
    }),
  }));
  return { version: formatVersion, kind: project.kind, current: ids.get(active) ?? 1, pages };
}

export function readDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey));
    if (Array.isArray(saved)) {
      let location;
      try { location = JSON.parse(sessionStorage.getItem('haiyue-prototype-location') ?? 'null'); } catch { /* Optional view preference. */ }
      return {
        active: location?.kind,
        projects: saved.flatMap(project => {
          try { return [parseWorkspace(migrateProject(project, location?.kind === project.kind ? location.page : undefined))]; }
          catch { return []; }
        }),
      };
    }
    if (!saved || saved.version !== formatVersion || !Array.isArray(saved.projects)) return {};
    return {
      active: saved.active,
      projects: saved.projects.flatMap(project => {
        try { return [parseWorkspace(project)]; } catch { return []; }
      }),
      views: Array.isArray(saved.views) ? saved.views.filter(entry => Array.isArray(entry) && typeof entry[0] === 'string' && object(entry[1])) : [],
    };
  } catch { return {}; }
}
