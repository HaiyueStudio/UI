export const kinds = {
  color: '颜色',
  spacing: '间距',
  typography: '字号',
  radius: '圆角',
  shadow: '阴影',
  motion: '动效时长',
};
const defaults = { color: '#546ae5', spacing: '8', typography: '16', radius: '6', shadow: '12', motion: '260' };
const fields = {
  background: ['背景色', 'color'],
  ink: ['前景色', 'color'],
  borderColor: ['边框色', 'color'],
  fontSize: ['字号', 'typography'],
  radius: ['圆角', 'radius'],
  shadow: ['阴影', 'shadow'],
  padding: ['内边距', 'spacing'],
  gap: ['间距', 'spacing'],
  duration: ['动效时长', 'motion'],
};
const validName = (key) =>
  typeof key === 'string' && /^[a-zA-Z][\w-]{0,47}$/.test(key) && !Object.hasOwn(Object.prototype, key);
const prefix = '--hy-design-';
const suffix = (type) => (type === 'color' ? '' : type === 'motion' ? 'ms' : 'px');
const renderTokens = new WeakMap();
function indexTokens(set) {
  return new Map(set?.rows.map(row => [row.name, row]));
}
export function resolveTokens(set, mode = set?.mode, index = indexTokens(set)) {
  const values = new Map(),
    visiting = new Set();
  function resolve(key, kind) {
    const row = index.get(key);
    if (!row || kind !== row.type || visiting.has(key)) throw Error('引用缺失、类型不符或循环引用 · ' + key);
    if (values.has(key)) return values.get(key);
    visiting.add(key);
    const raw = row.values[mode] || row.values[set.modes[0]];
    let value;
    if (raw?.startsWith('@')) value = resolve(raw.slice(1), kind);
    else if (kind === 'color' && /^#[\da-f]{6}$/i.test(raw)) value = raw;
    else if (
      kind !== 'color' &&
      /^\d+$/.test(raw) &&
      +raw <= (kind === 'motion' ? 10000 : 500) &&
      (kind !== 'typography' || +raw > 0)
    )
      value = +raw;
    else throw Error('变量值无效 · ' + key);
    visiting.delete(key);
    values.set(key, value);
    return value;
  }
  for (const row of set?.rows ?? []) resolve(row.name, row.type);
  return values;
}

export function parseTokens(set) {
  if (set === undefined) return;
  const { modes, mode, rows } = set ?? {};
  if (
    !Array.isArray(modes) ||
    modes.length > 8 ||
    !modes.includes(mode) ||
    new Set(modes).size !== modes.length ||
    modes.some((m) => !validName(m)) ||
    !Array.isArray(rows) ||
    rows.length > 150 ||
    rows.some(
      (row) =>
        !validName(row?.name) ||
        !Object.hasOwn(kinds, row.type) ||
        !row.values ||
        Array.isArray(row.values) ||
        typeof row.values !== 'object' ||
        Object.entries(row.values).some(([k, v]) => !modes.includes(k) || typeof v !== 'string' || v.length > 64)
    ) ||
    new Set(rows.map((r) => r.name)).size !== rows.length
  )
    throw Error('请检查变量名称、模式和重复项');
  for (const m of modes) resolveTokens(set, m);
  return { modes, mode, rows };
}
export function validTokenBindings(bindings) {
  return (
    bindings === undefined ||
    (bindings &&
      typeof bindings === 'object' &&
      !Array.isArray(bindings) &&
      Object.entries(bindings).every(([key, name]) => Object.hasOwn(fields, key) && validName(name)))
  );
}
// Rebuild at board setup; share one lookup across the synchronous layer render.
function tokenBatch(set) {
  const index = indexTokens(set);
  return { mode: set.mode, rows: set.rows, index, values: resolveTokens(set, set.mode, index) };
}

// Share one snapshot across nested instances. Standalone calls always see current values.
export function withTokenBatch(set, render) {
  if (!set || renderTokens.has(set)) return render();
  renderTokens.set(set, tokenBatch(set));
  try { return render(); }
  finally { renderTokens.delete(set); }
}
export function bindTokens(block, set) {
  if (!set || !block.tokens) return block;
  const result = { ...block };
  const cached = renderTokens.get(set);
  const { values, index } = cached?.mode === set.mode && cached?.rows === set.rows ? cached : tokenBatch(set);
  for (const [key, name] of Object.entries(block.tokens)) {
    if (index.get(name)?.type !== fields[key][1]) continue;
    const value = values.get(name);
    if (key === 'background') result.background = value;
    else {
      const target = ['padding', 'gap'].includes(key)
        ? 'layout'
        : key === 'fontSize'
          ? 'props'
          : key === 'duration'
            ? 'motion'
            : 'design';
      result[target] = { ...result[target], [key]: value };
      if (key === 'ink') result.props = { ...result.props, textColor: value };
    }
  }
  return result;
}
export function applyTokens(element, set) {
  for (const key of Array.from(element.style)) if (key.startsWith(prefix)) element.style.removeProperty(key);
  if (!set) return;
  const { values } = renderTokens.get(set) ?? tokenBatch(set);
  for (const { name, type } of set.rows)
    element.style.setProperty(prefix + type + '-' + name, values.get(name) + suffix(type));
}
export function tokenCSS(set) {
  parseTokens(set);
  return set.modes
    .map((mode) => {
      const lines = set.rows.map((row) => {
        const value = row.values[mode] || row.values[set.modes[0]];
        const name = prefix + row.type + '-';
        return (
          '  ' +
          name +
          row.name +
          ': ' +
          (value.startsWith('@') ? 'var(' + name + value.slice(1) + ')' : value + suffix(row.type)) +
          ';'
        );
      });
      return (mode === set.mode ? ':root, ' : '') + '[data-theme="' + mode + '"] {\n' + lines.join('\n') + '\n}';
    })
    .join('\n');
}
export function readTokenCSS(css) {
  const rows = new Map(),
    modes = [];
  let active;
  const rest = css
    .trim()
    .replace(/(:root,\s*)?\[data-theme="([\w-]+)"\]\s*\{([^{}]*)\}/g, (_, root, mode, body) => {
      modes.push(mode);
      if (root) active = mode;
      for (const line of body
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean)) {
        const match = /^--hy-design-([a-z]+)-([\w-]+):\s*(.+)$/.exec(line);
        if (!match) throw Error('不支持的 CSS 变量');
        const [, type, name, raw] = match;
        const row = rows.get(name) ?? { type, name, values: {} };
        if (row.type !== type || !validName(mode) || Object.hasOwn(row.values, mode)) throw Error('变量重复');
        const alias = /^var\(--hy-design-([a-z]+)-([\w-]+)\)$/.exec(raw);
        if (alias && alias[1] !== type) throw Error('引用类型不一致');
        row.values[mode] = alias ? '@' + alias[2] : raw.replace(/(px|ms)$/, '');
        rows.set(name, row);
      }
      return '';
    });
  if (rest.trim()) throw Error('请使用编辑器导出的 CSS Variables 格式');
  return parseTokens({ rows: [...rows.values()], modes, mode: active ?? modes[0] });
}
export function renderTokenFields(host, { block, theme, control, change }) {
  const rows = theme?.tokens?.rows ?? [];
  if (!rows.length && !block.tokens) return;
  const group = document.createElement('fieldset');
  const title = document.createElement('legend');
  title.textContent = '绑定设计变量';
  group.append(title);
  for (const [key, [label, kind]] of Object.entries(fields)) {
    const options = rows.filter((r) => r.type === kind).map((r) => [r.name, r.name]);
    const current = block.tokens?.[key];
    if (!options.length && !current) continue;
    if (current && !options.some(([name]) => name === current)) options.push([current, current + ' · 已失效']);
    control(
      group,
      label + '变量',
      'token-' + key,
      current ?? '',
      (value) => {
        const tokens = { ...block.tokens };
        if (value) tokens[key] = value;
        else delete tokens[key];
        change({ tokens });
      },
      { options: [['', '使用本地值'], ...options] }
    );
  }
  host.append(group);
}

export function tokenEditor(host, download) {
  let set;
  const find = (key) => host.querySelector('[data-token="' + key + '"]');
  const list = find('rows'),
    mode = find('mode'),
    status = find('status');
  function draw() {
    mode.replaceChildren(...set.modes.map((k) => new Option({ light: '浅色', dark: '深色' }[k] ?? k, k)));
    mode.value = set.mode;
    list.replaceChildren();
    for (const row of set.rows) {
      const line = document.createElement('div');
      line.className = 'prototype-token-row';
      const name = document.createElement('input'),
        value = document.createElement('input'),
        kind = document.createElement('select');
      name.placeholder = '变量名';
      name.value = row.name;
      kind.replaceChildren(...Object.entries(kinds).map(([key, label]) => new Option(label, key)));
      kind.value = row.type;
      value.value = row.values[set.mode] ?? '';
      value.placeholder = row.values[set.modes[0]] || defaults[row.type];
      for (const [field, label] of [
        [name, '变量名'],
        [kind, '变量类别'],
        [value, '变量值'],
      ])
        field.setAttribute('aria-label', label);
      name.oninput = () => {
        row.name = name.value.trim();
      };
      value.oninput = () => {
        row.values[set.mode] = value.value.trim();
      };
      kind.onchange = () => {
        row.type = kind.value;
        row.values = { [set.modes[0]]: defaults[row.type] };
        draw();
      };
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '移除';
      remove.onclick = () => {
        set.rows.splice(set.rows.indexOf(row), 1);
        draw();
      };
      line.append(kind, name, value, remove);
      list.append(line);
    }
  }
  mode.onchange = () => {
    set.mode = mode.value;
    draw();
  };
  find('add').onclick = () => {
    set.rows.push({ name: '', type: 'color', values: { [set.modes[0]]: defaults.color } });
    draw();
  };
  find('brand').onclick = () => {
    const key = find('brand-name').value.trim();
    if (!validName(key) || set.modes.includes(key) || set.modes.length >= 8) {
      status.textContent = '请输入唯一的英文模式名称，最多 8 个模式';
      return;
    }
    set.modes.push(key);
    set.mode = key;
    find('brand-name').value = '';
    draw();
  };
  find('file').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    try {
      const raw = await file.text();
      const parsed = file.name.endsWith('.css') ? readTokenCSS(raw) : parseTokens(JSON.parse(raw));
      set = parsed;
      draw();
      status.textContent = '已读入，保存主题后生效';
    } catch (error) {
      status.textContent = error.message;
    }
  };
  for (const type of ['css', 'json'])
    find(type).onclick = () => {
      try {
        parseTokens(set);
        download(
          type === 'css' ? tokenCSS(set) : JSON.stringify(set, null, 2),
          'design-tokens.' + type,
          type === 'css' ? 'text/css' : 'application/json'
        );
      } catch (error) {
        status.textContent = error.message;
      }
    };
  return {
    open(tokens) {
      set = structuredClone(tokens ?? { modes: ['light', 'dark'], mode: 'light', rows: [] });
      status.textContent = '';
      draw();
    },
    read() {
      return set.rows.length ? parseTokens(set) : undefined;
    },
  };
}
