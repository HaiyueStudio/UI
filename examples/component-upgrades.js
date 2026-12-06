export function initializeComponentUpgrades() {
  const byId = id => document.getElementById(id);
  const assets = Array.from({ length: 960 }, (_, index) => ({
    id: index + 1,
    name: `${index % 2 ? '场景' : '材质'} ${String(index + 1).padStart(3, '0')}`,
    category: index % 2 ? '场景' : '材质',
  }));
  const select = byId('select-advanced');
  select.options = assets.map(asset => ({ value: String(asset.id), label: asset.name }));
  select.searchProvider = async (query, signal) => {
    await new Promise(resolve => window.setTimeout(resolve, 160));
    if (signal.aborted) return [];
    return assets.filter(asset => asset.name.includes(query)).map(asset => ({ value: String(asset.id), label: asset.name }));
  };
  select.addEventListener('value-change', () => {
    const data = new FormData(byId('select-advanced-form'));
    byId('select-advanced-output').textContent = data.getAll('assets').length ? `表单中的资源 ID：${data.getAll('assets').join('、')}` : '最多选择 3 项';
  });

  const table = byId('remote-table-example');
  table.columns = [
    { key: 'name', title: '名称', fixed: 'start', sortable: true, filterable: true },
    { key: 'category', title: '类别', filterOptions: [{ value: '场景', label: '场景' }, { value: '材质', label: '材质' }] },
  ];
  table.renderExpandedRow = row => `资源 ID ${row.id} · ${row.category}`;
  let request = 0;
  function loadPage({ page, pageSize, filters, sort }, delay) {
    const current = ++request;
    const result = assets.filter(row => (!filters.name || row.name.includes(filters.name)) && (!filters.category || row.category === filters.category));
    if (sort?.direction === 'desc') result.reverse();
    const update = () => {
      if (current !== request) return;
      table.total = result.length;
      table.dataSource = result.slice((page - 1) * pageSize, page * pageSize);
      table.loading = false;
    };
    if (delay) { table.loading = true; window.setTimeout(update, delay); }
    else update();
  }
  loadPage({ page: 1, pageSize: table.pageSize, filters: {}, sort: null }, 0);
  table.addEventListener('table-change', event => loadPage(event.detail, 180));
  table.addEventListener('selection-change', event => { byId('remote-table-selection').textContent = `已选 ${event.detail.selectedRowKeys.length} 项`; });

  const date = byId('date-range-example');
  const today = new Date();
  const iso = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, '0')).join('-');
  const week = new Date(today); week.setDate(week.getDate() + 6);
  date.presets = [{ label: '未来 7 天', values: [iso(today), iso(week)] }];
  byId('time-range-example').disabledTime = value => value.startsWith('12:');

  const form = byId('field-validation-example');
  form.querySelector('hy-form-item[name="end"]').rules = [{
    validator(value, _signal, { values }) {
      if (!value || value < values.begin) return '结束时间必须晚于或等于开始时间';
    },
  }];
  byId('validate-end-example').addEventListener('click', () => {
    void form.validateFields(['end']).then(valid => { if (!valid) form.scrollToField('end'); });
  });

  const branches = [{ value: 'texture', label: '材质', hasChildren: true }, {
    value: 'scene', label: '场景', children: [{ value: 'ocean', label: '海面' }, { value: 'moon', label: '月光' }],
  }];
  const loadChildren = async () => [{ value: 'wood', label: '木纹' }, { value: 'metal', label: '金属' }];
  const treeSelect = byId('linked-tree-select-example');
  treeSelect.options = branches;
  treeSelect.loadChildren = loadChildren;
  const cascader = byId('cascader-paths-example');
  cascader.options = branches;
  cascader.loadChildren = loadChildren;
  const tree = byId('filtered-tree-example');
  tree.data = [
    { id: 'scenes', label: '场景', children: [{ id: 'ocean', label: '海面' }, { id: 'moon', label: '月光' }] },
    { id: 'textures', label: '材质', children: [{ id: 'wood', label: '木纹' }, { id: 'metal', label: '金属' }] },
  ];
  byId('tree-filter-example').addEventListener('input', event => { tree.filterText = event.target.value; });

  const range = byId('vertical-range-example');
  range.marks = { 0: '静音', 50: '50%', 100: '最大' };
  range.formatValue = value => `${value}%`;
  const descriptions = byId('description-breakpoints-example');
  descriptions.breakpoints = [{ minWidth: 360, columns: 2 }, { minWidth: 640, columns: 3 }];
  descriptions.labelWidth = 76;
  descriptions.items = [
    { label: '项目', value: '月光计划', labelAlign: 'end' },
    { label: '负责人', value: 'Lin' },
    { label: '状态', value: '已同步' },
  ];
}
