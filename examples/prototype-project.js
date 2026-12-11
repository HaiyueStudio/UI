import { prototypeComponents, prototypeRegionLabel, prototypeTemplates } from './prototype-page.js';

export const homePage = 'home';
export const pageId = page => page.id ?? homePage;
export const pagesOf = project => [project, ...(project.pages ?? [])];
export const findPage = (project, id) => pagesOf(project).find(page => pageId(page) === id);
const storageKey = 'haiyue-prototype-drafts-v1';
const locationKey = 'haiyue-prototype-location';
const imageSource = /^data:image\/(?:png|jpeg|gif|webp|avif);base64,[a-z0-9+/]+=*$/i;

export function validatePrototypeProject(project) {
  if (!project || pageId(project) !== homePage || !Object.hasOwn(prototypeTemplates, project.kind) ||
      invalidPages(project.pages)) throw new Error('Invalid project');
  const ids = new Set();
  for (const page of pagesOf(project)) {
    const id = pageId(page);
    if (ids.has(id) || typeof id !== 'string' || typeof page.title !== 'string' ||
        !Number.isSafeInteger(page.width) || page.width < 90 || !Number.isSafeInteger(page.height) || page.height < 48 ||
        !Array.isArray(page.blocks)) throw new Error('Invalid page');
    ids.add(id);
    const blocks = new Map(page.blocks.map(block => [block?.id, block]));
    if (blocks.size !== page.blocks.length) throw new Error('Duplicate block');
    for (const block of page.blocks) {
      if (!block || !Number.isSafeInteger(block.id) || block.id < 1 || !Object.hasOwn(prototypeComponents, block.type) ||
          typeof block.title !== 'string' || typeof block.text !== 'string' ||
          ![block.x, block.y, block.width, block.height].every(Number.isFinite) ||
          block.x < 0 || block.y < 0 || block.width < 90 || block.height < 48 ||
          (block.background && !/^#[\da-f]{6}$/i.test(block.background)) || (block.source && !imageSource.test(block.source))) {
        throw new Error('Invalid block');
      }
      const seen = new Set([block.id]);
      for (let child = block; child.parentId; ) {
        const parent = blocks.get(child.parentId);
        if (!parent || seen.has(parent.id) || !prototypeRegionLabel(parent, child.region)) throw new Error('Invalid container');
        seen.add(parent.id);
        child = parent;
      }
    }
  }
  return project;
}

function invalidPages(pages) {
  return pages !== undefined && (!Array.isArray(pages) || pages.some(page => !page || typeof page.id !== 'string' || !page.id));
}

export function restorePrototypeDrafts() {
  const drafts = new Map();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    for (const project of saved) {
      try { drafts.set(project.kind, validatePrototypeProject(project)); } catch { /* Keep other drafts if one is invalid. */ }
    }
  } catch { /* Storage may be unavailable. */ }
  return drafts;
}

export function savePrototypeDrafts(drafts, dirty) {
  const current = restorePrototypeDrafts();
  for (const kind of dirty) current.set(kind, drafts.get(kind));
  localStorage.setItem(storageKey, JSON.stringify([...current.values()]));
}

export function restorePrototypeLocation() {
  try {
    const location = JSON.parse(sessionStorage.getItem(locationKey) ?? 'null');
    if (location && Object.hasOwn(prototypeTemplates, location.kind)) return location;
  } catch { /* The default template remains available. */ }
  return null;
}

export function savePrototypeLocation(kind, page) {
  try { sessionStorage.setItem(locationKey, JSON.stringify({ kind, page })); } catch { /* Optional view preference. */ }
}

export function downloadPrototype(root, content, name, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  root.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readPrototypeImage(file) {
  const source = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  if (!imageSource.test(source)) throw new Error('Unsupported image');
  return source;
}
