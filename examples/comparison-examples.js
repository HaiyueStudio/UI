import { exampleIcon } from './example-icons.js';

export function initializeComparisonExamples(imageScenes) {
  const byId = id => document.getElementById(id);
  const table = byId('comparison-table');
  table.columns = [
    { key: 'id', title: '编号', fixed: 'start', width: 86 },
    ...Array.from({ length: 30 }, (_, index) => ({ key: `stage${index}`, title: `步骤 ${index + 1}`, width: 130, ...(index === 0 ? { responsive: 640 } : {}) })),
    { key: 'owner', title: '负责人', fixed: 'end', width: 96 },
  ];
  table.dataSource = Array.from({ length: 100 }, (_, index) => ({
    id: index + 1, owner: index % 2 ? '阿宁' : '小林',
    ...Object.fromEntries(Array.from({ length: 30 }, (_, stage) => [`stage${stage}`, index % 3 ? '已完成' : '等待审核与资源归档'])),
  }));
  table.rowProps = record => ({ className: record.id % 3 === 1 ? 'review-row' : '', style: { height: record.id % 3 === 1 ? '64px' : '34px' } });
  table.headerCellProps = (column, index) => ({ attributes: { 'data-demo-column': index }, style: { fontWeight: column.fixed ? '700' : '400' } });
  table.cellProps = ({ record, column }) => ({ attributes: { 'data-demo-cell': `${record.id}-${column.key}` } });
  table.addEventListener('row-double-click', event => { byId('comparison-table-result').value = `已查看第 ${event.detail.record.id} 行`; });
  table.addEventListener('row-context-menu', event => {
    event.preventDefault();
    byId('comparison-table-result').value = `第 ${event.detail.record.id} 行的上下文操作`;
  });
  byId('comparison-table-jump').addEventListener('click', () => table.scrollToRow(80));
  byId('comparison-table-columns').addEventListener('click', () => { table.hiddenColumnKeys = table.hiddenColumnKeys.length ? [] : ['owner']; });
  table.addEventListener('current-row-change', event => { byId('comparison-table-result').value = `当前行 ${event.detail.key}`; });

  const form = byId('comparison-form');
  const asset = form.querySelector('hy-form-item');
  asset.normalizeValue = value => String(value).trim();
  asset.rules = [{ validator: async (value, signal) => {
    await new Promise(resolve => setTimeout(resolve, 120));
    if (!signal.aborted && String(value).trim() === '重复') return '该名称已被使用';
  } }];
  const formToggle = byId('comparison-form-toggle');
  formToggle.addEventListener('click', () => { form.disabled = !form.disabled; formToggle.setAttribute('aria-pressed', String(form.disabled)); });
  const remark = byId('comparison-remark');
  byId('comparison-form-preserve').addEventListener('click', () => {
    if (remark.isConnected) remark.remove();
    else form.formElement.append(remark);
  });

  const tree = byId('comparison-tree');
  tree.data = [{ id: 'workspace', label: '项目', expanded: true, children: [{ id: 'images', label: '图片' }, { id: 'notes', label: '笔记' }] }];
  tree.renderTitle = ({ node, selected }) => `${node.label}${selected ? ' · 当前' : ''}`;
  tree.renderIcon = ({ hasChildren }) => exampleIcon(hasChildren ? 'folder' : 'file');
  byId('comparison-tree-expand').addEventListener('click', () => tree.expandAll());
  byId('comparison-tree-collapse').addEventListener('click', () => tree.collapseAll());

  const select = byId('comparison-select');
  const resources = Array.from({ length: 48 }, (_, index) => ({ label: `资源 ${index + 1}`, value: String(index + 1) }));
  select.searchValue = '';
  select.filterSort = (left, right) => Number(left.value) - Number(right.value);
  select.searchProvider = async query => resources.filter(option => option.label.includes(query)).slice(0, 12);
  select.options = resources.slice(0, 12);
  select.addEventListener('end-reached', async ({ detail }) => {
    const matches = resources.filter(option => option.label.includes(detail.query));
    if (detail.count >= matches.length) return;
    await new Promise(resolve => setTimeout(resolve, 180));
    if (detail.signal.aborted) return;
    select.options = matches.slice(0, detail.count + 12);
    byId('comparison-select-result').value = `显示 ${select.options.length} / ${matches.length} 项`;
  });

  const upload = byId('comparison-upload');
  upload.addEventListener('upload-change', ({ detail }) => {
    byId('comparison-upload-result').value = detail.fileList.map(file => file.relativePath ?? file.name).join('、');
  });

  const provider = byId('comparison-provider');
  provider.popupContainer = byId('comparison-popup-host');
  upload.beforeRemove = (file, signal) => provider.feedback.confirm({ heading: '移除文件', content: `移除 ${file.relativePath ?? file.name}？`, signal });
  byId('comparison-prompt').addEventListener('click', async () => {
    const result = await provider.feedback.prompt({ heading: '重命名资源', inputLabel: '名称', required: true, initialValue: '草稿', validate: async value => {
      await new Promise(resolve => setTimeout(resolve, 180));
      if (value.trim().length < 3) return '请输入至少三个字符';
    } });
    byId('comparison-prompt-result').value = result.accepted ? `名称已改为 ${result.value}` : '已取消';
  });
  byId('comparison-modal-open').addEventListener('click', () => byId('comparison-modal').showModal());
  byId('comparison-tooltip').addEventListener('open-change', event => { event.currentTarget.open = event.detail.open; });
  byId('comparison-dropdown').items = [{ value: 'pin', label: '置顶（保留菜单）', keepOpen: true }, { value: 'details', label: '查看详情' }];
  const menu = byId('comparison-menu');
  menu.renderIcon = ({ icon }) => exampleIcon(icon);
  menu.items = [{ key: 'assets', label: '资源', icon: 'folder', children: [{ key: 'image', label: '图像', icon: 'image' }, { key: 'sound', label: '音频', icon: 'volume' }] }];
  const date = byId('comparison-date');
  date.renderCell = ({ text, date, outside }) => {
    const label = document.createElement('span');
    label.textContent = !outside && date.getDate() === 16 ? `${text} ·` : text;
    return label;
  };
  date.addEventListener('value-change', event => { byId('comparison-date-result').value = event.detail.value; });
  byId('comparison-time').disabledTime = time => time >= '12:00' && time < '13:30';

  const layoutResult = byId('comparison-layout-result');
  const splitter = byId('comparison-splitter');
  splitter.addEventListener('panel-resize', event => { layoutResult.value = event.detail.sizes.map(size => `${Math.round(size)} px`).join(' / '); });
  splitter.addEventListener('collapse-change', event => { layoutResult.value = event.detail.collapsed ? '已折叠详情面板' : '已展开详情面板'; });
  byId('comparison-page').addEventListener('back', () => { layoutResult.value = '收到返回项目事件'; });
  byId('comparison-pane-restore').addEventListener('click', () => splitter.expand(2));
  const list = byId('comparison-list');
  list.items = resources.map((option, index) => ({ key: option.value, label: option.label, group: index < 24 ? '待审核' : '已归档', disabled: index === 5 }));
  list.addEventListener('selection-change', event => { byId('comparison-list-result').value = `已选择 ${event.detail.keys.length} 项`; });
  const directory = byId('comparison-directory');
  directory.options = [{ value: 'catalog', label: '项目', expanded: true, children: resources.map(option => ({ ...option, label: `${option.label} · 文件` })) }];
  const preview = byId('comparison-preview');
  preview.images = imageScenes;
  byId('comparison-preview-open').addEventListener('click', () => preview.show(0));
  const tabs = byId('comparison-tabs');
  tabs.renderIcon = ({ icon }) => exampleIcon(icon);
  tabs.options = [{ value: 'detail', label: '详情', icon: 'file-text' }, { value: 'logs', label: '日志', disabled: true, icon: 'clock' }];
  byId('comparison-descriptions').items = [
    { key: 'status', label: '状态', value: '待审核', rowSpan: 2, valueStyle: { 'font-weight': '700' } },
    { label: '负责人', value: '小林' }, { label: '范围', value: '项目素材' }, { label: '备注', value: '次日跟进', span: 'filled' },
  ];
  const timer = byId('comparison-countdown');
  const resetTimer = () => { timer.deadline = Date.now() + 90_000; };
  resetTimer();
  byId('comparison-reset-timer').addEventListener('click', resetTimer);
  byId('comparison-countdown-toggle').addEventListener('click', () => { if (timer.paused) timer.resume(); else timer.pause(); });

  const gradient = byId('comparison-gradient');
  gradient.gradientStops = [{ color: '#255a91', position: 0 }, { color: '#329e73cc', position: 62 }, { color: '#f5b748', position: 100 }];
  byId('comparison-progress').segments = [{ percent: 24, color: 'var(--hy-accent-color)' }, { percent: 20, color: 'var(--hy-warning-color)' }];
  byId('comparison-badge').formatCount = value => Intl.NumberFormat('zh-CN', { notation: 'compact' }).format(value);
  byId('comparison-transfer').options = resources.slice(0, 13);
  const tour = byId('comparison-tour');
  tour.markerRenderer = ({ marker }) => exampleIcon(marker);
  tour.steps = [{ target: '#comparison-scroll', title: '可编辑文本', description: '编辑或复制示例文字。', marker: 'file-text' }, { target: '#comparison-guide', title: '悬浮操作', description: '回顶按钮只控制指定容器。', marker: 'arrow-up' }];
  tour.indicatorsRenderer = (index, count) => `步骤 ${index + 1} / ${count}`;
  tour.buttonRenderer = (_action, label) => label === 'Finish' ? '完成' : label === 'Next' ? '继续' : '返回';
  byId('comparison-guide').addEventListener('action', () => tour.start());
  const carousel = byId('comparison-carousel');
  let playing = false;
  byId('comparison-carousel-play').addEventListener('click', () => { playing = !playing; if (playing) carousel.play(); else carousel.pause(); });
}
