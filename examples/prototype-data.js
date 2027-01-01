import {mapMock,matchesMock} from './prototype-mock.js';
export const sourceStates = [['ready', '正常'], ['loading', '加载中'], ['empty', '空数据'], ['error', '失败']];
const name = value => typeof value === 'string' && /^[A-Za-z][\w-]{0,39}$/.test(value);
const text = (value, length) => typeof value === 'string' && value.length <= length;
const object = value => value && typeof value === 'object' && !Array.isArray(value);
export const dataValueLimit = 1000;
const scalar = value => value === null || typeof value === 'boolean' || Number.isFinite(value) || text(value, dataValueLimit);
const hasState = value => sourceStates.some(([key]) => key === value);

// Use only the fields read by this block's live renderer, including for old imports.
export function activeBinding({ type, binding }) {
  if (!binding) return;
  const { source, variable, filterField, filterVariable, searchVariable, selectionVariable, detailPage } = binding;
  if (type === 'input') return variable ? { variable } : undefined;
  if (!source) return;
  if (type === 'data-filter') return { source, variable, filterField };
  if (type === 'data-form') return { source, selectionVariable };
  if (!['metrics', 'table', 'data-list'].includes(type)) return;
  return { source, searchVariable, ...(filterField && { filterField, filterVariable }),
    ...(type !== 'metrics' && { selectionVariable, detailPage }) };
}

export function parsePrototypeData(raw) {
  if (raw === undefined) return { variables: {}, sources: {} };
  if (!object(raw) || !object(raw.variables) || !object(raw.sources)) throw new Error('变量和数据源需要使用 JSON 对象');
  const variables = Object.entries(raw.variables);
  const sources = Object.entries(raw.sources);
  if (variables.length > 50 || sources.length > 20 || variables.some(([key, value]) => !name(key) || !scalar(value))) {
    throw new Error('变量的名称或初始值无效，最多可配置 50 个变量和 20 个数据源');
  }
  return { variables: Object.fromEntries(variables), sources: Object.fromEntries(sources.map(([key, source]) => [key, parseSource(key, source)])) };
}

function parseSource(key, source) {
  if (source?.mock!==undefined) source={...source,rows:mapMock(source)};
  if (!name(key) || !object(source) || !Array.isArray(source.columns) || !source.columns.length || source.columns.length > 12
    || !Array.isArray(source.rows) || source.rows.length > 200 || (source.state !== undefined && !hasState(source.state))
    || (source.delay !== undefined && (!Number.isInteger(source.delay) || source.delay < 0 || source.delay > 5000))) {
    throw new Error(`数据源 ${key} 无效`);
  }
  const keys = new Set();
  const columns = source.columns.map(column => {
    if (!object(column) || !name(column.key) || column.key === 'id' || keys.has(column.key) || !text(column.label, 80) || !column.label.trim()
      || (column.options !== undefined && (!Array.isArray(column.options) || column.options.length > 30 ||
        column.options.some(value => !text(value, 100)) || new Set(column.options).size !== column.options.length))) {
      throw new Error(`数据源 ${key} 的列配置无效`);
    }
    keys.add(column.key);
    return { key: column.key, label: column.label, ...(column.options && { options: [...column.options] }) };
  });
  const ids = new Set();
  const rows = source.rows.map(row => {
    if (!object(row) || !(text(row.id, 80) || Number.isSafeInteger(row.id)) || !String(row.id).trim() || ids.has(String(row.id))
      || Object.entries(row).some(([field, value]) => field !== 'id' && (!keys.has(field) || !scalar(value)))) {
      throw new Error(`数据源 ${key} 的记录无效，ID 必须唯一且字段需要在列中定义`);
    }
    const id = String(row.id);
    ids.add(id);
    return { ...row, id };
  });
  return { columns, rows, ...(source.mock && {mock:structuredClone(source.mock)}), state: source.state ?? 'ready', delay: source.delay ?? 0 };
}

export function validDataBinding(value) {
  return value === undefined || object(value) && Object.entries(value).every(([key, field]) => {
    if (key === 'detailPage') return Number.isSafeInteger(field) && field > 0;
    return ['source', 'variable', 'searchVariable', 'filterVariable', 'filterField', 'selectionVariable'].includes(key) && name(field);
  });
}

export function createPrototypeDataSession(data, { simulate = true } = {}) {
  const definition = parsePrototypeData(data);
  const variables = new Map(Object.entries(definition.variables));
  const sources = new Map(Object.entries(definition.sources).map(([key, source]) =>
    [key, { ...source, status: source.state, timer: undefined, started: !simulate }]));
  const listeners = new Set();
  const drafts = new Map();

  function notify(change) {
    for (const listener of [...listeners]) if (listeners.has(listener)) listener(change);
  }

  function load(key, result, delay, announce = true) {
    const source = sources.get(key);
    if (!source) return;
    clearTimeout(source.timer);
    source.started = true;
    source.status = delay ? 'loading' : result;
    if (delay) source.timer = setTimeout(() => {
      source.timer = undefined;
      source.status = result;
      notify({ source: key });
    }, delay);
    if (announce) notify({ source: key });
  }

  function sourceFor(key) {
    const source = sources.get(key);
    if (source && !source.started) {
      const result = source.state === 'loading' ? 'ready' : source.state;
      const delay = source.state === 'loading' ? Math.max(350, source.delay) : source.delay;
      load(key, result, delay, false);
    }
    return source;
  }

  function matches(change, binding) {
    return change.source !== undefined && change.source === binding.source || change.variable !== undefined &&
      ([binding.variable, binding.searchVariable, binding.filterVariable, binding.selectionVariable].includes(change.variable) ||
      Object.values(sources.get(binding.source)?.mock?.params??{}).includes('$'+change.variable));
  }

  return {
    source: sourceFor,
    get: key => variables.get(key),
    set(key, value) {
      if (!variables.has(key) || !scalar(value) || Object.is(variables.get(key), value)) return;
      variables.set(key, value);
      notify({ variable: key });
    },
    subscribe(binding, listener, signal) {
      if (signal?.aborted) return;
      const observe = change => { if (matches(change, binding)) listener(); };
      listeners.add(observe);
      signal?.addEventListener('abort', () => listeners.delete(observe), { once: true });
    },
    rows(binding) {
      const source = sourceFor(binding.source);
      if (!source || source.status !== 'ready') return [];
      const query = String(variables.get(binding.searchVariable) ?? '').trim().toLowerCase();
      const filter = variables.get(binding.filterVariable);
      return source.rows.filter(row => matchesMock(source.mock?.params,row,variables) && (!binding.filterField || filter === '' || filter == null || String(row[binding.filterField]) === String(filter)) &&
        (!query || source.columns.some(({ key }) => String(row[key] ?? '').toLowerCase().includes(query))));
    },
    retry(key) { load(key, 'ready', Math.max(250, sources.get(key)?.delay ?? 0)); },
    simulate(key, state) {
      if (!hasState(state)) return;
      load(key, state === 'loading' ? 'ready' : state, state === 'loading' ? 900 : 0);
    },
    mutate(type,key,id,field,value,before) {
      const source=sourceFor(key);
      if (!source || source.status!=='ready' || !id.trim() || id.length>80) return false;
      const rows=source.rows;
      const index=rows.findIndex(row=>row.id===id);
      if (type==='create') {
        const column=source.columns.find(c=>c.key===field);
        if (index>=0 || rows.length>=200 || !column || !scalar(value) || column.options && !column.options.includes(value)) return false;
        rows.push({id,[field]:value});
      } else if (type==='remove' && index>=0) {
        rows.splice(index,1);
        for (const [token, draft] of drafts) if (draft.source === key && draft.id === id) drafts.delete(token);
      }
      else if (type==='move' && index>=0 && id!==before && (!before || rows.some(row=>row.id===before))) {
        const [row]=rows.splice(index,1);
        rows.splice(before?rows.findIndex(row=>row.id===before):rows.length,0,row);
      } else return false;
      notify({source:key});
      return true;
    },
    update(key, id, values) {
      const source = sourceFor(key);
      const index = source?.rows.findIndex(row => row.id === id) ?? -1;
      if (index < 0 || source.status !== 'ready') return false;
      const row = source.rows[index];
      if (Object.keys(values).some(field => !source.columns.some(column => column.key === field))) return false;
      const changes = [];
      for (const column of source.columns) {
        if (!Object.hasOwn(values, column.key)) continue;
        const value = values[column.key];
        if (!scalar(value) || (column.options && !column.options.includes(value))) return false;
        if (!Object.is(row[column.key], value)) changes.push([column.key, value]);
      }
      if (!changes.length) return true;
      source.rows[index] = { ...row, ...Object.fromEntries(changes) };
      notify({ source: key });
      return true;
    },
    draft(key) { return drafts.get(key)?.value; },
    setDraft(key, value, source, id) {
      if (value === undefined) drafts.delete(key);
      else drafts.set(key, { value, source, id });
    },
    dispose() {
      for (const source of sources.values()) clearTimeout(source.timer);
      listeners.clear();
      drafts.clear();
    },
  };
}
