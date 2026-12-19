import { draftKey, formatVersion, parseWorkspace, readLegacyDraft } from './prototype-project.js';

const prefix = draftKey + ':project:';
const viewKey = draftKey + ':view';
const encode = project => JSON.stringify({ ...project, version: formatVersion });

export function readDrafts() {
  const legacy = readLegacyDraft();
  const projects = new Map(legacy.projects?.map(project => [project.id, project]));
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix)) continue;
      try {
        const project = parseWorkspace(JSON.parse(localStorage.getItem(key)));
        if (key === prefix + project.id) projects.set(project.id, project);
      } catch { /* One invalid project leaves other drafts available. */ }
    }
  } catch { /* Storage may be disabled. */ }

  const views = new Map(legacy.views);
  let preferences = legacy;
  for (const storage of [() => localStorage, () => sessionStorage]) {
    try {
      const view = JSON.parse(storage().getItem(viewKey));
      if (!view) continue;
      preferences = { ...preferences, ...view };
      if (!Array.isArray(view.views)) continue;
      for (const entry of view.views) {
        if (Array.isArray(entry) && typeof entry[0] === 'string' && entry[1] && typeof entry[1] === 'object') {
          views.set(entry[0], entry[1]);
        }
      }
    } catch { /* A missing view preference leaves existing project data available. */ }
  }
  return { active: preferences.active, device: preferences.device,
    templates: Array.isArray(preferences.templates) ? preferences.templates.filter(item =>
      Array.isArray(item) && typeof item[0] === 'string' && typeof item[1] === 'string') : [],
    projects: [...projects.values()], views: [...views] };
}

export function createDraftWriter(projects) {
  const committed = new Map(projects.map(project => [project.id, encode(project)]));
  const migrated = new Set();
  return {
    project(project) {
      const value = encode(project);
      if (committed.get(project.id) === value) return;
      try { localStorage.setItem(prefix + project.id, value); }
      catch (error) {
        if (error?.name !== 'QuotaExceededError' || migrated.has(project.id) || !writeLegacyProject(project.id, value)) throw error;
        committed.set(project.id, value);
        return;
      }
      committed.set(project.id, value);
      if (!migrated.has(project.id)) {
        migrated.add(project.id);
        reclaimLegacy(project.id);
      }
    },
    view(value) {
      const json = JSON.stringify(value);
      try { sessionStorage.setItem(viewKey, json); }
      catch { /* A new tab can still use the last shared preference. */ }
      localStorage.setItem(viewKey, json);
    },
  };
}

function writeLegacyProject(id, value) {
  const old = JSON.parse(localStorage.getItem(draftKey));
  if (old?.version !== formatVersion || !Array.isArray(old.projects) || localStorage.getItem(prefix + id) !== null) return false;
  const index = old.projects.findIndex(project => (project?.id ?? project?.kind) === id);
  if (index < 0) return false;
  old.projects[index] = JSON.parse(value);
  localStorage.setItem(draftKey, JSON.stringify(old));
  return true;
}

function reclaimLegacy(id) {
  try {
    const old = JSON.parse(localStorage.getItem(draftKey));
    const records = Array.isArray(old) ? old : old?.version === formatVersion && old.projects;
    if (!Array.isArray(records)) return;
    const remaining = records.filter(project => (project?.id ?? project?.kind) !== id);
    if (remaining.length === records.length) return;
    localStorage.setItem(draftKey, JSON.stringify(Array.isArray(old) ? remaining : { ...old, projects: remaining }));
  } catch { /* The new record is already saved. Retain the old storage on failure. */ }
}
