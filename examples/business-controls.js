export function initializeBusinessControls() {
  const byId = id => document.getElementById(id);
  const teammates = [
    { value: 'design', label: '设计' },
    { value: 'web', label: '前端' },
    { value: 'service', label: '后端' },
    { value: 'operations', label: '运维', disabled: true },
  ];
  const transfer = byId('business-transfer');
  transfer.options = teammates;
  transfer.values = ['web'];
  const otp = byId('business-otp');
  byId('business-otp-length').addEventListener('change', event => { otp.length = Number(event.target.value); });
  byId('business-otp-width').addEventListener('change', event => {
    otp.style.setProperty('--hy-input-otp-digit-width', event.target.value);
  });
  byId('business-otp-mask').addEventListener('checked-change', ({ detail }) => { otp.mask = detail.checked; });
  byId('business-otp-alphanumeric').addEventListener('checked-change', ({ detail }) => { otp.alphanumeric = detail.checked; });
  byId('business-tag').values = ['设计系统', '无障碍'];
  const select = byId('business-select');
  select.options = teammates;
  select.values = ['design'];
  select.renderTag = option => '团队 · ' + option.label;
  const tree = byId('business-tree-select');
  tree.options = [{ value: 'product', label: '产品团队', selectable: false, expanded: true, children: teammates }];
  tree.values = ['web'];
  tree.renderTag = option => '目录 · ' + option.label;
  const config = byId('business-config');
  config.messages = { 'No options': '没有匹配的团队' };
  byId('business-rtl').addEventListener('change', event => { config.direction = event.target.checked ? 'rtl' : 'ltr'; });

  const calendar = byId('business-calendar');
  calendar.renderCell = ({ date, outside }) => outside || !date.endsWith('-15') ? null : ' · 评审';

  const form = byId('business-form');
  const rows = form.createFieldList(byId('business-form-rows'), 'members', ({ key }) => {
    const row = document.createElement('div');
    row.className = 'business-fields';
    const input = document.createElement('hy-input');
    input.dataset.field = 'name';
    input.setAttribute('placeholder', '成员姓名');
    input.setAttribute('aria-label', '成员姓名');
    const remove = document.createElement('hy-button');
    remove.textContent = '删除';
    remove.addEventListener('click', () => rows.remove(rows.keys.indexOf(key)));
    row.append(input, remove);
    return row;
  }, [{ name: '小林' }]);
  byId('business-add').addEventListener('click', () => rows.add());
  form.subscribeField(['members', 0, 'name'], ({ value }) => {
    byId('business-form-output').textContent = '首位成员：' + (value || '—');
  });

  const table = byId('business-table');
  table.columns = [
    { key: 'name', title: '项目', renderFilter: context => {
      const input = document.createElement('input');
      input.type = 'search';
      input.setAttribute('aria-label', '搜索项目');
      input.value = context.values[0] ?? '';
      input.addEventListener('input', () => context.setValues([input.value.trim()]));
      return input;
    } },
    { key: 'status', title: '状态', filterMultiple: true, filterOptions: [{ value: '计划中', label: '计划中' }, { value: '进行中', label: '进行中' }] },
    { key: 'owner', title: '负责人' },
    { key: 'note', title: '备注' },
  ];
  table.dataSource = [
    { id: 'components', name: '组件库', status: '进行中', owner: '前端', children: [{ id: 'testing', name: '浏览器回归', status: '进行中', owner: '前端', note: '覆盖 Chromium / WebKit' }] },
    { id: 'guide', name: '设计指南', status: '计划中', owner: '设计', hasChildren: true },
  ];
  table.loadChildren = async record => [{ id: record.id + '-a11y', name: '无障碍清单', status: '计划中', owner: '设计', note: '按需加载' }];
  table.expandedTreeKeys = ['components'];
  table.spanMethod = ({ record, column }) => column.key === 'owner' && !record.note ? { colSpan: 2 } : undefined;
}
