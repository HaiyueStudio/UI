import { activeBinding, dataValueLimit } from './prototype-data.js';

function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(label, click) {
  const result = element('hy-button', label);
  result.addEventListener('click', click);
  return result;
}

function notice(content, retry) {
  const box = element('div', '', 'prototype-data-notice');
  const message = element('p');
  message.setAttribute('role', 'status');
  const trigger = button('重试', retry);
  box.append(message, trigger);
  content.append(box);
  return (state, empty = '暂无匹配记录') => {
    box.hidden = state === 'ready';
    trigger.hidden = state !== 'error';
    message.textContent = { ready: '', loading: '正在加载…', empty, error: '加载失败', missing: '请选择可用的数据源' }[state];
  };
}

function watch(context, binding, update) {
  update();
  if (!context.editing) context.session.subscribe(binding, update, context.signal);
}

function sourceStatus(source, rows) {
  if (!source) return 'missing';
  if (source.status !== 'ready') return source.status;
  return rows.length ? 'ready' : 'empty';
}

function renderInput(content, item, context) {
  const input = element('hy-input');
  input.setAttribute('aria-label', item.title);
  input.setAttribute('placeholder', item.text);
  input.allowClear = true;
  input.setAttribute('maxlength', String(dataValueLimit));
  const { variable } = item.binding;
  watch(context, item.binding, () => {
    const value = String(context.session.get(variable) ?? '');
    if (input.value !== value) input.value = value;
    input.disabled = context.session.get(variable) === undefined;
  });
  input.addEventListener('input', () => {
    if (input.value.length > dataValueLimit) {
      const end = input.value.charCodeAt(dataValueLimit - 1);
      input.value = input.value.slice(0, end >= 0xd800 && end <= 0xdbff ? dataValueLimit - 1 : dataValueLimit);
    }
    context.session.set(variable, input.value);
  });
  content.append(input);
}

function renderFilter(content, item, context) {
  const { session } = context;
  const { source, filterField, variable } = item.binding;
  const bar = element('hy-filter-bar');
  const selector = element('hy-selector');
  selector.slot = 'filter';
  selector.setAttribute('aria-label', item.title);
  selector.columns = 2;
  bar.append(selector);
  content.append(bar);
  const setDraft = () => { const active = String(session.get(variable) ?? ''); selector.value = active ? 'value:' + active : 'all'; };
  bar.addEventListener('filter-open', setDraft);
  bar.addEventListener('filter-reset', () => { selector.value = 'all'; });
  bar.addEventListener('filter-apply', () => session.set(variable, selector.value.startsWith('value:') ? selector.value.slice(6) : ''));
  watch(context, item.binding, () => {
    const data = session.source(source);
    const column = data?.columns.find(column => column.key === filterField);
    const options = column?.options ?? [...new Set((data?.rows ?? []).flatMap(row => row[filterField] == null ? [] : [String(row[filterField])]))];
    const active = String(session.get(variable) ?? '');
    selector.options = [{ label: '全部', value: 'all' }, ...options.filter(Boolean).map(value => ({ label: value, value: 'value:' + value }))];
    bar.items = [{ key: 'filter', label: item.title, count: active ? 1 : 0, disabled: !column || session.get(variable) === undefined }];
  });
}

function renderDataset(content, item, context) {
  const { session, navigate } = context;
  const binding = item.binding;
  content.append(element('h3', item.title));
  const status = notice(content, () => session.retry(binding.source));
  const data = session.source(binding.source);
  const columns = data?.columns ?? [];
  const open = row => {
    if (binding.selectionVariable) session.set(binding.selectionVariable, row.id);
    if (binding.detailPage) navigate?.(binding.detailPage);
  };

  if (item.type === 'metrics') {
    const metrics = element('div', '', 'prototype-metrics');
    const total = element('hy-statistic');
    total.setAttribute('label', '匹配结果');
    const all = element('hy-statistic');
    all.setAttribute('label', '数据源总数');
    metrics.append(total, all);
    content.append(metrics);
    watch(context, binding, () => {
      const rows = session.rows(binding);
      status(sourceStatus(data, rows));
      metrics.hidden = !data || !['ready', 'empty'].includes(data.status);
      total.value = rows.length;
      all.value = data?.status === 'empty' ? 0 : data?.rows.length ?? 0;
    });
    return;
  }

  const canOpen = Boolean(binding.selectionVariable || binding.detailPage);
  if (item.type === 'table') {
    const table = element('hy-table', '', 'prototype-resource-table');
    table.setAttribute('aria-label', item.title);
    table.pageSize = 5;
    table.columns = [...columns.map(({ key, label }) => ({ key, title: label })),
      ...(canOpen ? [{ key: '_detail', title: '操作', render: (_, row) => button('查看详情', event => { event.stopPropagation(); open(row); }) }] : [])];
    content.append(table);
    watch(context, binding, () => {
      const rows = session.rows(binding);
      const state = sourceStatus(data, rows);
      status(state);
      table.hidden = state !== 'ready';
      table.page = 1;
      table.dataSource = rows;
    });
    return;
  }

  const list = element('ul', '', 'prototype-data-list');
  content.append(list);
  watch(context, binding, () => {
    const rows = session.rows(binding);
    const state = sourceStatus(data, rows);
    status(state);
    list.hidden = state !== 'ready';
    const active = document.activeElement?.closest('.prototype-data-record')?.dataset.recordId;
    let nextFocus;
    list.replaceChildren(...rows.map(row => {
      const record = element('li', '', 'prototype-data-record');
      record.dataset.recordId = row.id;
      record.append(element('h4', String(row[columns[0]?.key] ?? row.id)));
      for (const { key, label } of columns.slice(1)) record.append(element('p', `${label} · ${row[key] ?? ''}`));
      if (canOpen) {
        const trigger = button('查看详情', () => open(row));
        trigger.setAttribute('aria-label', `查看详情 ${row[columns[0]?.key] ?? row.id}`);
        if (active === row.id) nextFocus = trigger;
        record.append(trigger);
      }
      return record;
    }));
    nextFocus?.focus({ preventScroll: true });
  });
}

function renderForm(content, item, context) {
  const { session } = context;
  const binding = item.binding;
  content.append(element('h3', item.title));
  const status = notice(content, () => session.retry(binding.source));
  const fieldArea = element('div');
  const outcome = element('p', '', 'prototype-form-outcome');
  outcome.setAttribute('role', 'status');
  content.append(fieldArea, outcome);
  let currentRow;
  let syncFields;
  watch(context, binding, () => {
    const source = session.source(binding.source);
    const row = source?.status === 'ready' && source.rows.find(row => row.id === String(session.get(binding.selectionVariable)));
    status(sourceStatus(source, row ? [row] : []), '请先在列表中选择一条记录');
    if ((row || undefined) === currentRow) return;
    if (row && row.id === currentRow?.id) {
      currentRow = row;
      syncFields();
      return;
    }
    currentRow = row || undefined;
    syncFields = undefined;
    fieldArea.replaceChildren();
    outcome.textContent = '';
    if (!row) return;

    const draftKey = JSON.stringify([binding.source, context.scope ?? context.pageId, item.id, row.id]);
    const form = element('hy-form');
    form.setAttribute('aria-label', item.title);
    const controls = new Map();
    const fields = element('div', '', 'prototype-data-form-fields');
    const fieldValue = (row, key) => Object.hasOwn(row, key) ? String(row[key] ?? '') : '';
    for (const column of source.columns) {
      const caption = element('span', column.label);
      const field = element('label');
      const input = element(column.options ? 'select' : 'hy-input');
      input.setAttribute('name', column.key);
      input.setAttribute('aria-label', column.label);
      input.setAttribute('required', '');
      if (column.options) input.replaceChildren(...column.options.map(value => new Option(value, value)));
      else input.setAttribute('maxlength', String(dataValueLimit));
      controls.set(column.key, input);
      field.append(caption, input);
      fields.append(field);
    }
    syncFields = () => {
      const draft = session.draft(draftKey) ?? {};
      for (const [key, input] of controls) {
        if (input.localName === 'hy-input') {
          const type = typeof currentRow[key] === 'number' ? 'number' : 'text';
          if (input.type !== type) input.type = type;
        }
        const value = Object.hasOwn(draft, key) ? draft[key] : fieldValue(currentRow, key);
        if (input.value !== value) input.value = value;
      }
    };
    syncFields();
    const save = element('button', '保存记录', 'prototype-data-submit');
    save.type = 'submit';
    function readChanges() {
      return Object.fromEntries([...controls].flatMap(([key, input]) =>
        input.value === fieldValue(currentRow, key) ? [] : [[key, input.value]]));
    }
    function saveDraft() {
      const changes = readChanges();
      session.setDraft(draftKey, Object.keys(changes).length ? changes : undefined, binding.source, row.id);
    }
    form.addEventListener('input', saveDraft);
    form.addEventListener('change', saveDraft);
    form.addEventListener('form-submit', event => {
      event.preventDefault();
      const changes = readChanges();
      const submitted = Object.fromEntries(source.columns.filter(column => Object.hasOwn(changes, column.key)).map(({ key, options }) =>
        [key, !options && typeof currentRow[key] === 'number' ? Number(changes[key]) : changes[key]]));
      session.setDraft(draftKey, undefined);
      if (session.update(binding.source, row.id, submitted)) {
        outcome.textContent = '已保存记录';
        context.afterSubmit?.(item.submit);
      } else {
        session.setDraft(draftKey, changes, binding.source, row.id);
        outcome.textContent = '保存失败，请检查字段值后重试';
      }
    });
    form.append(fields, save);
    fieldArea.append(form);
  });
}

export const dataBlockTypes = ['input', 'metrics', 'table', 'data-filter', 'data-list', 'data-form'];

export function renderBoundPrototypeBlock(content, item, context) {
  if (!dataBlockTypes.includes(item.type)) return false;
  const custom = item.type.startsWith('data-');
  const binding = activeBinding(item);
  if (!binding || !context) {
    if (custom) content.append(element('h3', item.title), element('p', '在组件配置中选择数据绑定'));
    return custom;
  }
  item = { ...item, binding };
  if (item.type === 'input') renderInput(content, item, context);
  else if (item.type === 'data-filter') renderFilter(content, item, context);
  else if (item.type === 'data-form') renderForm(content, item, context);
  else renderDataset(content, item, context);
  return true;
}
