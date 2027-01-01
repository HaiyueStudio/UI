import { createWorkspace, draftKey, formatVersion, newWorkspaceId, parseWorkspace, readLegacyDraft, workspaceName } from './prototype-project.js';

const prefix = draftKey + ':project:';
const viewKey = draftKey + ':view';
const persisted = new WeakMap();
const legacyRecords = new WeakMap();
function legacyProjects() {
  const old = JSON.parse(localStorage.getItem(draftKey));
  const records = Array.isArray(old) ? old : old?.projects;
  return Array.isArray(records) ? records : [];
}
const encode = project => JSON.stringify({ ...project, version: formatVersion });

export function readDrafts() {
  const legacy = readLegacyDraft();
  const projects = new Map(legacy.projects?.map(project => [project.id, project]));
  try {
    if (projects.size) for (const record of legacyProjects()) {
      const project = projects.get(record?.id ?? record?.kind);
      if (project) legacyRecords.set(project, JSON.stringify(record));
    }
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix)) continue;
      try {
        const value = localStorage.getItem(key);
        const project = parseWorkspace(JSON.parse(value));
        if (key === prefix + project.id) {
          persisted.set(project, value);
          projects.set(project.id, project);
        }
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
  return { active: preferences.active, page: preferences.page, device: preferences.device,
    templates: Array.isArray(preferences.templates) ? preferences.templates.filter(item =>
      Array.isArray(item) && typeof item[0] === 'string' && typeof item[1] === 'string') : [],
    projects: [...projects.values()], views: [...views] };
}

export function createDraftWriter(projects) {
  // Browsing another page is a view change, not a document edit.
  const content = project => encode({ ...project, current: undefined });
  const committed = new Map();
  const previous = new Map();
  const legacy = new Map();
  function track(project) {
    committed.set(project.id, content(project));
    previous.set(project.id, persisted.get(project) ?? null);
    legacy.set(project.id, legacyRecords.get(project));
  }
  projects.forEach(track);
  const migrated = new Set();
  return {
    track,
    project(project) {
      const fingerprint = content(project);
      if (committed.get(project.id) === fingerprint) return;
      const value = encode(project);
      const stored = localStorage.getItem(prefix + project.id);
      const expected = previous.get(project.id) ?? null;
      // A newly opened template can still be pristine after navigation or pointerup.
      let pristine = false;
      if (!previous.has(project.id) && project.id === project.kind && stored !== null) {
        const initial = content(createWorkspace(project.kind));
        if (fingerprint === initial) return;
        try { pristine = content(JSON.parse(stored)) === initial; } catch { /* Keep unreadable drafts. */ }
      }
      const old = legacy.get(project.id);
      const legacyConflict = stored === null && old !== undefined && JSON.stringify(
        legacyProjects().find(record => (record?.id ?? record?.kind) === project.id)) !== old;
      if (legacyConflict || (stored !== expected && stored !== value && !pristine)) {
        const copy = { ...project, id: newWorkspaceId(), name: workspaceName(project).slice(0, 74) + ' 冲突副本' };
        const serialized = encode(copy);
        localStorage.setItem(prefix + copy.id, serialized);
        committed.set(copy.id, content(copy));
        previous.set(copy.id, serialized);
        return copy;
      }
      try { localStorage.setItem(prefix + project.id, value); }
      catch (error) {
        if (error?.name !== 'QuotaExceededError' || migrated.has(project.id) || !writeLegacyProject(project.id, value, old)) throw error;
        legacy.set(project.id, value);
        committed.set(project.id, fingerprint);
        return;
      }
      committed.set(project.id, fingerprint);
      previous.set(project.id, value);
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

function writeLegacyProject(id, value, expected) {
  const old = JSON.parse(localStorage.getItem(draftKey));
  if (old?.version !== formatVersion || !Array.isArray(old.projects) || localStorage.getItem(prefix + id) !== null) return false;
  const index = old.projects.findIndex(project => (project?.id ?? project?.kind) === id);
  if (index < 0 || JSON.stringify(old.projects[index]) !== expected) return false;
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
