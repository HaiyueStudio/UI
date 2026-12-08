export function initializeAdvancedControls() {
  const byId = id => document.getElementById(id);
  const grid = byId('advanced-grid');
  grid.columns = [
    { key: 'name', title: '名称', group: '资源信息', width: 150, fixed: 'start', sortable: true },
    { key: 'format', title: '格式', group: '资源信息', sortable: true },
    { key: 'size', title: '体积', sortable: true },
  ];
  grid.dataSource = Array.from({ length: 180 }, (_, index) => ({ id: index + 1, name: `资源 ${index + 1}`, format: index % 2 ? 'GLB' : 'PNG', size: index + 16 }));
  grid.rowSelectable = row => row.id % 4 !== 0;
  grid.summarize = rows => ({ name: '合计', size: rows.reduce((total, row) => total + row.size, 0) });
  const rangeEnabled = byId('advanced-range-enabled');
  const rangeMode = byId('advanced-range-mode');
  const rangeClear = byId('advanced-range-clear');
  const rangeResult = byId('advanced-range-result');
  rangeEnabled.addEventListener('change', () => {
    grid.rangeSelectable = rangeEnabled.checked;
    rangeMode.disabled = !grid.rangeSelectable;
    rangeResult.textContent = grid.rangeSelectable ? '从单元格开始拖动' : '';
  });
  rangeMode.addEventListener('change', () => { grid.rangeSelectionMode = rangeMode.value; });
  rangeClear.addEventListener('click', () => grid.clearRangeSelection());
  grid.addEventListener('range-selection-change', ({ detail: { selection } }) => {
    rangeClear.toggleAttribute('disabled', !selection);
    if (!selection) { rangeResult.textContent = grid.rangeSelectable ? '从单元格开始拖动' : ''; return; }
    const { mode, rowIndices, columnKeys } = selection;
    rangeResult.textContent = mode === 'row' ? `已框选 ${rowIndices.length} 行` : mode === 'column'
      ? `已框选 ${columnKeys.length} 列` : `已框选 ${rowIndices.length} 行 × ${columnKeys.length} 列`;
  });

  const form = byId('advanced-form');
  const confirmation = form.querySelector('[name="confirmed"]');
  confirmation.rules = [{ validator: (value, _signal, { values }) => value === values.project ? '' : '两次输入的项目名不一致' }];
  const rows = [];
  byId('advanced-add-field').addEventListener('click', () => {
    rows.push(String(rows.length + 1));
    form.setFieldRows(byId('advanced-fields'), rows, key => {
      const row = document.createElement('hy-form-item');
      row.name = `parameters.${key}.width`;
      row.label = `参数 ${key} 宽度`;
      const field = document.createElement('hy-input-number');
      field.unit = 'px';
      row.append(field);
      return row;
    });
  });
  form.addEventListener('form-submit', () => { byId('advanced-form-output').textContent = JSON.stringify(form.structuredValues); });

  const select = byId('advanced-tags');
  select.options = [
    { value: 'scene', label: '场景', group: '内容' },
    { value: 'lighting', label: '灯光', group: '制作' },
    { value: 'models', label: '模型', group: '内容' },
  ];
  select.values = ['scene', 'lighting'];
  const tree = byId('advanced-tree');
  tree.data = [{ id: 'assets', label: '素材权限', expanded: true, children: [{ id: 'read', label: '读取' }, { id: 'write', label: '编辑' }, { id: 'publish', label: '发布', disabled: true }] }];
  tree.checkedKeys = ['read'];
  const treeSelect = byId('advanced-tree-tags');
  treeSelect.options = [{ value: 'materials', label: '材质', children: [{ value: 'metal', label: '金属' }, { value: 'wood', label: '木材' }] }];
  treeSelect.values = ['metal', 'wood'];
  const tabs = byId('advanced-tabs');
  tabs.options = [
    { value: 'list', label: '浏览' }, { value: 'settings', label: '编辑' },
    { value: 'history', label: '历史' }, { value: 'permissions', label: '权限' }, { value: 'export', label: '导出' },
  ];
  tabs.beforeChange = next => next !== 'settings' || byId('advanced-quantity').checkValidity();
  const locale = byId('advanced-locale');
  byId('advanced-language').addEventListener('click', () => {
    locale.dataset.hyLocale = locale.dataset.hyLocale === 'zh-CN' ? 'en' : 'zh-CN';
  });
}
