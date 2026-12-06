import { getHYFeedback } from '../dist/config-provider.js';

const byId = id => document.getElementById(id);

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(signal.reason); return; }
    const cancel = () => { clearTimeout(timer); reject(signal.reason); };
    const timer = setTimeout(() => { signal?.removeEventListener('abort', cancel); resolve(); }, ms);
    signal?.addEventListener('abort', cancel, { once: true });
  });
}

function initializeTable() {
  const table = byId('workflow-table');
  const output = byId('workflow-table-result');
  const resources = Array.from({ length: 24 }, (_, index) => ({
    id: index + 1, name: `资源 ${index + 1}`, kind: index % 2 ? '图像' : '场景',
    note: '预览图、源文件与版本记录保存在同一个资源目录中。',
  }));
  table.columns = [
    { key: 'name', title: '资源名称', width: 140, sortable: true, resizable: true },
    { key: 'kind', title: '类型', width: 105, filterOptions: ['图像', '场景'].map(value => ({ value, label: value })) },
    { key: 'note', title: '资源说明', width: 180, overflowTooltip: true, resizable: true },
  ];
  table.total = resources.length;
  table.dataProvider = async ({ page, pageSize, sorts, filterValues }, signal) => {
    await delay(page % 2 ? 280 : 550, signal);
    const filtered = resources.filter(row => !filterValues.kind?.length || filterValues.kind.includes(row.kind));
    if (sorts[0]?.direction === 'desc') filtered.reverse();
    const start = (page - 1) * pageSize;
    return { rows: filtered.slice(start, start + pageSize), total: filtered.length };
  };
  table.addEventListener('column-resize', ({ detail }) => { output.textContent = `列宽 ${detail.width}px`; });
  table.addEventListener('table-change', ({ detail }) => { output.textContent = `请求第 ${detail.page} 页`; });
  byId('workflow-table-retry').addEventListener('click', () => table.reload());
  byId('workflow-reset-width').addEventListener('click', () => { table.columnWidths = {}; output.textContent = '已还原列宽'; });
  byId('workflow-scroll-row').addEventListener('click', () => {
    const row = table.visibleData.at(-1);
    output.textContent = row && table.scrollToRow(row.id) ? `已定位 ${row.name}` : '表格正在加载';
  });
}

function initializeFormAndFeedback() {
  const form = byId('workflow-form');
  const output = byId('workflow-form-result');
  const list = form.createFieldList(byId('workflow-list'), 'members', () => {
    const input = document.createElement('hy-input');
    input.dataset.field = 'name';
    input.setAttribute('aria-label', '成员姓名');
    input.setAttribute('placeholder', '成员姓名');
    return input;
  }, [{ name: '小林' }]);
  byId('workflow-add-row').addEventListener('click', () => list.add());
  byId('workflow-reset-field').addEventListener('click', () => form.resetFields(['title']));
  byId('workflow-reset-list').addEventListener('click', () => form.resetFields(['members']));
  byId('workflow-validate').addEventListener('click', async () => {
    output.textContent = await form.validateFields(undefined, { validateOnly: true }) ? '静默校验通过' : '还有必填项未填写';
  });
  form.addEventListener('form-submit', () => { output.textContent = '提交成功'; });
  form.addEventListener('form-invalid', () => { output.textContent = '已定位到校验失败的字段'; });

  byId('workflow-toast').addEventListener('click', event => getHYFeedback(event.currentTarget).toast.success('草稿已保存'));
  byId('workflow-notification').addEventListener('click', event => getHYFeedback(event.currentTarget).notification.info('资源目录已更新'));
  byId('workflow-confirm').addEventListener('click', async event => {
    const accepted = await getHYFeedback(event.currentTarget).confirm({ heading: '发布资源', content: '将当前版本发布到资源目录？' });
    byId('workflow-feedback-result').textContent = accepted ? '已确认发布' : '已取消';
  });
}

function initializeSearchAndDates() {
  const members = [{ value: 'design', label: '设计 · 小林' }, { value: 'web', label: '前端 · 小徐' }, { value: 'ops', label: '运维 · 小陈' }];
  const select = byId('workflow-select');
  select.options = members;
  let shouldFail = true;
  select.searchProvider = async (query, signal) => {
    await delay(170, signal);
    if (query === 'offline' && shouldFail) { shouldFail = false; throw new Error('示例请求失败'); }
    return query === 'offline' ? members : members.filter(option => option.label.includes(query));
  };
  byId('workflow-search-retry').addEventListener('click', () => select.retrySearch());

  const tree = byId('workflow-tree');
  tree.options = [{ value: 'team', label: '产品团队', children: members }];
  tree.filterOption = (query, option) => option.label.includes(query) || option.value.startsWith(query.toLowerCase());
  byId('workflow-tree-add').addEventListener('click', () => {
    const options = tree.options;
    if (!options[0].children.some(child => child.value === 'qa')) {
      options[0].children.push({ value: 'qa', label: '测试 · 小程' });
      tree.options = options;
    }
    tree.value = 'qa';
    tree.focus();
    tree.open = false;
  });
  const dates = byId('workflow-dates');
  dates.disabledDate = (date, { from }) => Boolean(from && Math.abs(Date.parse(date) - Date.parse(from)) > 6 * 86400000);
  dates.presets = [{ label: '12 月 10–16 日', values: ['2026-12-10', '2026-12-16'] }];
  dates.addEventListener('value-change', ({ detail }) => { byId('workflow-date-result').textContent = detail.values?.join(' 至 ') ?? ''; });
  byId('workflow-hours').disabledTime = value => value.slice(11) < '09:00' || value.slice(11) > '17:00';
}

function initializeFilesAndActivity() {
  const upload = byId('workflow-upload');
  const status = byId('workflow-upload-result');
  upload.request = async ({ signal, onProgress }) => {
    for (const progress of [25, 50, 75, 100]) { await delay(180, signal); onProgress(progress); }
  };
  upload.addEventListener('upload-change', ({ detail }) => {
    const running = detail.fileList.filter(file => file.status === 'uploading').length;
    const done = detail.fileList.filter(file => file.status === 'done').length;
    status.textContent = `上传中 ${running}，已完成 ${done} / ${detail.fileList.length}`;
  });
  const scrollbar = byId('workflow-scrollbar');
  const list = byId('workflow-activity');
  const append = () => {
    const start = list.children.length;
    for (let index = start; index < start + 6; index++) {
      const row = document.createElement('li'); row.textContent = `活动记录 ${index + 1}`; list.append(row);
    }
  };
  append();
  let shouldFail = true;
  scrollbar.loadMore = async signal => {
    await delay(300, signal);
    if (shouldFail) { shouldFail = false; throw new Error('示例请求失败'); }
    append();
    return { done: list.children.length >= 24 };
  };
  byId('workflow-scroll-end').addEventListener('click', () => scrollbar.scrollToEnd());
}

function initializeCalendarTransferAndTimer() {
  const calendar = byId('workflow-calendar');
  const heading = byId('workflow-calendar-heading');
  const syncHeading = () => { heading.textContent = calendar.mode === 'year' ? calendar.viewDate.slice(0, 4) : calendar.viewDate.slice(0, 7); };
  const navigate = direction => {
    const date = new Date(`${calendar.viewDate}T00:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() + direction * (calendar.mode === 'year' ? 12 : 1));
    calendar.goToDate(date.toISOString().slice(0, 10));
  };
  calendar.addEventListener('view-change', syncHeading);
  calendar.addEventListener('mode-change', syncHeading);
  byId('workflow-calendar-prev').addEventListener('click', () => navigate(-1));
  byId('workflow-calendar-next').addEventListener('click', () => navigate(1));
  byId('workflow-calendar-mode').addEventListener('click', () => { calendar.mode = calendar.mode === 'year' ? 'month' : 'year'; syncHeading(); });
  syncHeading();

  const transfer = byId('workflow-transfer');
  transfer.options = ['设计', '开发', '测试'].map(value => ({ value, label: value }));
  transfer.values = ['开发'];
  transfer.checkedKeys = { source: [], target: [] };
  transfer.addEventListener('checked-change', ({ detail }) => { transfer.checkedKeys = detail; });
  transfer.addEventListener('value-change', ({ detail }) => { byId('workflow-transfer-result').textContent = detail.value.join('、'); });

  const timer = byId('workflow-countdown');
  const restart = () => { timer.deadline = Date.now() + 90_000; byId('workflow-timer-result').textContent = ''; };
  timer.addEventListener('finish', () => { byId('workflow-timer-result').textContent = '倒计时已结束'; });
  byId('workflow-restart-timer').addEventListener('click', restart);
  restart();
}

export function initializeWorkflowControls() {
  initializeTable();
  initializeFormAndFeedback();
  initializeSearchAndDates();
  initializeFilesAndActivity();
  initializeCalendarTransferAndTimer();
}
