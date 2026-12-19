import {validExtension} from './prototype-extensions.js';
import {parseReview} from './prototype-review.js';
import { validEvents } from './prototype-actions.js';
import { validMotion } from './prototype-motion.js';
import { validTokenBindings } from './prototype-tokens.js';
import { validGeometryOptions } from './prototype-geometry.js';
import { validDesign, textTypes } from './prototype-design.js';
import { validPanels, validPanelKey, acceptsChild } from './prototype-containers.js';
import { prototypeComponents, validWidgetSettings } from './prototype-widgets.js';
import { prototypeRegions, prototypeTemplates } from './prototype-page.js';
import { validResponsiveLayout } from './prototype-layout.js';
import { parsePrototypeData, validDataBinding } from './prototype-data.js';
import { instanceRefs, checkLibrary, overlayKinds, parsePrototypeLibrary, parsePrototypeTheme, validPrototypeInstance } from './prototype-presentation.js';

export const draftKey = 'haiyue-prototype-drafts-v1';
export const formatVersion = 1;
export const versionLimit = 30;
export const geometryLimit = 48_000;
const idLimit = 1_000_000_000;

export function workspaceDocument({ pages, current, start, theme, library, data, assets, comments }) {
  return { pages, current, start, theme, library, data, assets, comments };
}

export function workspaceName(workspace) {
  return workspace.name ?? prototypeTemplates[workspace.kind].title;
}

export function workspaceFileBase(workspace) {
  const name = workspace.name?.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '');
  return 'haiyue-' + (name || workspace.kind);
}

export function newWorkspaceId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

export function createWorkspace(kind, name) {
  const template = prototypeTemplates[kind];
  const identity = name === undefined ? { id: kind, kind } : { id: newWorkspaceId(), kind, name };
  if (template.pages) {
    const { pages, data } = structuredClone(template);
    return { ...identity, current: pages[0].id, pages: pages.map(page => ({ ...page, kind })), data };
  }
  return { ...identity, current: 1, pages: [{ id: 1, kind, title: template.title, width: template.width, height: template.height,
    blocks: template.blocks.map((block, index) => ({ ...block, id: index + 1 })) }] };
}

export function nextIds(items, count = 1) {
  const occupied = new Set(items.map(item => item.id).filter(id => id > 0 && id <= idLimit));
  let largest = 0;
  for (const id of occupied) largest = Math.max(largest, id);
  let candidate = largest < idLimit ? largest + 1 : 1;
  return Array.from({ length: count }, () => {
    while (occupied.has(candidate)) candidate = candidate === idLimit ? 1 : candidate + 1;
    const id = candidate;
    occupied.add(id);
    return id;
  });
}

export function nextId(items) {
  return nextIds(items)[0];
}

// Keep dangling links reserved. Reusing their IDs silently retargets existing actions.
export function reservedPages({ pages, library = [] }) {
  const ids = library.map(entry => entry.page);
  for (const page of pages) {
    ids.push(page.id, page.sheet);
    for (const block of page.blocks) {
      ids.push(block.action?.page, block.binding?.detailPage, block.submit?.page);
      for (const event of block.events ?? []) for (const step of event.steps) ids.push(step.page);
      for (const override of Object.values(block.overrides ?? {})) ids.push(override.binding?.detailPage);
    }
  }
  return ids.filter(Number.isSafeInteger).map(id => ({ id }));
}

export function reservedMasters({ pages, library = [] }) {
  return [...library, ...pages.flatMap(page => instanceRefs(page.blocks).map(id => ({ id })))];
}

export function validImage(value, limit = 700_000) {
  return typeof value === 'string' && value.length <= limit && /^data:image\/(?:png|jpeg|webp|gif|avif|svg\+xml);base64,[a-z\d+/]+={0,2}$/i.test(value);
}

const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const label = (value, limit) => typeof value === 'string' && value.length <= limit;
const id = value => integer(value, 1, idLimit);
const records = (value, check) => value === undefined || Array.isArray(value) && value.length <= 100 && value.every(check);
const textFields = (...names) => item => item && names.every(name => label(item[name], 250));
const object = value => value && typeof value === 'object' && !Array.isArray(value);

function validProperties(block) {
  const props = block.props;
  if (props !== undefined && (!object(props)
    || !validPanels(block) || (props.columnsCount !== undefined && !integer(props.columnsCount, 1, 12))
    || !validWidgetSettings(block.type, props.widget)
    || (props.fontSize !== undefined && !integer(props.fontSize, 8, 200))
    || (props.textColor !== undefined && (typeof props.textColor !== 'string' || !/^#[0-9a-f]{6}$/i.test(props.textColor)))
    || (props.textAlign !== undefined && !['start', 'center', 'end'].includes(props.textAlign))
    || (props.bold !== undefined && typeof props.bold !== 'boolean')
    || (props.span !== undefined && !integer(props.span, 1, 12))
    || (props.asideWidth !== undefined && !integer(props.asideWidth, 48, 1024))
    || (props.fit !== undefined && !['contain', 'cover', 'fill', 'none', 'scale-down'].includes(props.fit))
    || (props.preview !== undefined && typeof props.preview !== 'boolean')
    || !records(props.metrics, textFields('label', 'value'))
    || !records(props.columns, textFields('label'))
    || !records(props.rows, row => Array.isArray(row) && row.length <= 100 && row.every(cell => label(cell, 250)))
    || !records(props.slides, slide => textFields('label', 'title', 'text')(slide) &&
      (slide.image === undefined || validImage(slide.image)) && (slide.link === undefined || label(slide.link, 512)))
    || !records(props.tabLabels, value => label(value, 80))
    || (props.padding !== undefined && !integer(props.padding, 0, geometryLimit))
    || (props.gap !== undefined && !integer(props.gap, 0, 80))
    || !['fillWidth', 'fillHeight'].every(key => props[key] === undefined || typeof props[key] === 'boolean'))) return false;
  const action = block.action;
  return action === undefined || object(action) && label(action.label, 80) &&
    (action.type === 'back' || ['page', 'overlay'].includes(action.type) && id(action.page) || action.type === 'dialog' && label(action.title, 80) && label(action.text, 500)
      || action.type === 'tab' && id(action.target) && validPanelKey(action.region));
}

function validatePage(raw, kind) {
  if (!object(raw) || !id(raw.id) || !label(raw.title, 80) || !raw.title.trim() ||
    (raw.sheet!==undefined && !id(raw.sheet)) || (raw.point!==undefined && (!object(raw.point)||!Number.isSafeInteger(raw.point.x)||!Number.isSafeInteger(raw.point.y))) ||
    !validMotion(raw.motion) || (raw.background!==undefined && (typeof raw.background!=='string' || !/^#[a-f0-9]{6}$/i.test(raw.background))) ||
    (raw.guides !== undefined && (!Array.isArray(raw.guides) || raw.guides.length > 100 || raw.guides.some(g => !g || !['x','y'].includes(g.axis) || !integer(g.value, 0, geometryLimit)))) ||
    !integer(raw.width, 90, 4096) || !integer(raw.height, 48, geometryLimit) ||
    (raw.overlay !== undefined && !Object.hasOwn(overlayKinds, raw.overlay)) || !validResponsiveLayout(raw, true) || !Array.isArray(raw.blocks) || raw.blocks.length > 500) throw new Error('页面数据无效');
  const blocks = new Map();
  for (const block of raw.blocks) {
    if (!object(block) || !id(block.id) || blocks.has(block.id) || !Object.hasOwn(prototypeComponents, block.type)
      || !label(block.title, 80) || !label(block.text, textTypes.includes(block.type) ? 8000 : 250) || !integer(block.x, 0, geometryLimit)
      || !integer(block.y, 0, geometryLimit) || !integer(block.width, 1, geometryLimit) || !integer(block.height, 1, geometryLimit)
      || (block.direction !== undefined && !['horizontal', 'vertical'].includes(block.direction))
      || (block.ratio !== undefined && !(typeof block.ratio === 'number' && block.ratio >= 0 && block.ratio <= 1))
      || !['hidden', 'locked', 'fill'].every(key => block[key] === undefined || typeof block[key] === 'boolean')
      || (block.background !== undefined && (typeof block.background !== 'string' || !/^#[0-9a-f]{6}$/i.test(block.background)))
      || !validExtension(block) || !validEvents(block.events) || !validMotion(block.motion) || !validTokenBindings(block.tokens)
      || (block.fontAsset!==undefined && (typeof block.fontAsset!=='string'||!/^data:font\/(?:woff2?|ttf|otf);base64,[a-z0-9+/]+=*$/i.test(block.fontAsset)||block.fontAsset.length>=2800000))
      || !validGeometryOptions(block) || !validDesign(block) || (block.texture !== undefined && !validImage(block.texture, Infinity))
      || (block.source !== undefined && !validImage(block.source, Infinity))
      || !validResponsiveLayout(block) || !validDataBinding(block.binding) || !validProperties(block) || !validPrototypeInstance(block, validImage) ||
      (block.submit !== undefined && (block.type !== 'data-form' || !object(block.submit) ||
        (block.submit.page !== undefined && !id(block.submit.page)) ||
        (block.submit.close !== undefined && typeof block.submit.close !== 'boolean')))) throw new Error('板块属性无效');
    blocks.set(block.id, block);
  }
  for (const block of blocks.values()) {
    const visited = new Set([block.id]);
    for (let item = block; item.parentId !== undefined;) {
      const parent = blocks.get(item.parentId);
      if (!parent || !acceptsChild(parent, item) || visited.has(parent.id) || visited.size > 32 ||
        !prototypeRegions(parent).some(([region]) => region === item.region)) throw new Error('容器关系无效');
      visited.add(parent.id);
      item = parent;
    }
  }
  return { id: raw.id, kind, title: raw.title, width: raw.width, height: raw.height, blocks: raw.blocks, ...(raw.guides && { guides: raw.guides }),
    ...(raw.motion && {motion:raw.motion}), ...(raw.background && {background:raw.background}), ...(raw.sheet && {sheet:raw.sheet}), ...(raw.point && {point:raw.point}),
    ...(raw.overlay && { overlay: raw.overlay }), ...(raw.layout && { layout: raw.layout }), ...(raw.breakpoints && { breakpoints: raw.breakpoints }) };
}

function parseDocument(record, kind) {
  if (!object(record) || !Array.isArray(record.pages) || !record.pages.length || record.pages.length > 30) {
    throw new Error('不支持的原型项目');
  }
  const pages = record.pages.map(page => validatePage(page, kind));
  if (new Set(pages.map(page => page.id)).size !== pages.length || !pages.some(page => page.id === record.current) ||
      !pages.some(page => !page.overlay) || (record.start !== undefined && !pages.some(page => page.id === record.start && !page.overlay))) {
    throw new Error('页面标识无效');
  }
  const library=parsePrototypeLibrary(record.library);
  checkLibrary({pages,library});
  return { ...parseReview(record,pages), current: record.current, pages, start: record.start,
    theme: parsePrototypeTheme(record.theme), library,
    data: record.data === undefined ? undefined : parsePrototypeData(record.data) };
}

export function parseWorkspace(record) {
  if (record?.version === formatVersion && record.project) record = migrateProject(record.project);
  if (!object(record) || record.version !== formatVersion || !Object.hasOwn(prototypeTemplates, record.kind)) {
    throw new Error('不支持的原型项目');
  }
  const { kind, name } = record;
  const projectId = record.id ?? kind;
  if (typeof projectId !== 'string' || (projectId !== kind && !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(projectId)) ||
      (name !== undefined && (!label(name, 80) || !name.trim()))) throw new Error('项目标识或名称无效');
  if (record.versions !== undefined && (!Array.isArray(record.versions) || record.versions.length > versionLimit)) {
    throw new Error('项目版本列表无效');
  }
  const ids = new Set();
  const versions = record.versions?.map(version => {
    if (!object(version) || !id(version.id) || ids.has(version.id) || !label(version.name, 80) || !version.name.trim() ||
        !integer(version.createdAt, 0, 8_640_000_000_000_000)) throw new Error('项目版本无效');
    ids.add(version.id);
    return { id: version.id, name: version.name, createdAt: version.createdAt, content: parseDocument(version.content, kind) };
  });
  return { id: projectId, kind, name, ...parseDocument(record, kind), versions };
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

export function readLegacyDraft() {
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
      device: saved.device,
      templates: Array.isArray(saved.templates) ? saved.templates.filter(entry =>
        Array.isArray(entry) && Object.hasOwn(prototypeTemplates, entry[0]) && typeof entry[1] === 'string') : [],
      projects: saved.projects.flatMap(project => {
        try { return [parseWorkspace(project)]; } catch { return []; }
      }),
      views: Array.isArray(saved.views) ? saved.views.filter(entry => Array.isArray(entry) && typeof entry[0] === 'string' && object(entry[1])) : [],
    };
  } catch { return {}; }
}
