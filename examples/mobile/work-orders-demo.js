import { demo } from './settings.js';

const statusOptions = [
  { value: 'open', label: '待处理', description: '等待分派或确认' },
  { value: 'active', label: '处理中', description: '已有负责人' },
  { value: 'done', label: '已完成' },
];
const priorityOptions = [{ value: 'high', label: '高优先级' }, { value: 'normal', label: '普通' }];
const workOrders = Array.from({ length: 72 }, (_, index) => ({
  id: String(1001 + index),
  title: ['设备巡检', '权限开通', '资产登记', '现场维修', '异常复核', '资料归档'][index % 6],
  status: statusOptions[index % 3].value,
  priority: priorityOptions[index % 2].value,
}));

function waitForPage(view, signal) {
  return new Promise(resolve => {
    const finish = () => {
      view.clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      resolve();
    };
    const timer = view.setTimeout(finish, 260);
    signal.addEventListener('abort', finish, { once: true });
    if (signal.aborted) finish();
  });
}

function setupOrders(host) {
  const doc = host.ownerDocument;
  const search = host.querySelector('hy-input');
  const filters = host.querySelector('hy-filter-bar');
  const draft = Object.fromEntries([...filters.querySelectorAll('hy-selector')].map(selector => [selector.slot, selector]));
  draft.status.options = statusOptions;
  draft.priority.options = priorityOptions;
  const list = host.querySelector('hy-virtual-list');
  const refresh = host.querySelector('hy-pull-refresh');
  const more = host.querySelector('hy-infinite-scroll');
  const result = host.querySelector('output');
  const archived = new Set();
  let selected = { status: [], priority: [] };
  let query = '';
  let failNext = false;
  let rows = [];
  let candidates = [];

  function updateFilters() {
    filters.items = [
      { key: 'status', label: '处理状态', count: selected.status.length },
      { key: 'priority', label: '优先级', count: selected.priority.length },
    ];
  }

  function updateResults() {
    result.textContent = rows.length ? `已加载 ${rows.length} / ${candidates.length} 条` : '暂无匹配工单';
  }

  function reset() {
    candidates = workOrders.filter(item => !archived.has(item.id)
      && (!query || `${item.title} ${item.id}`.includes(query))
      && (!selected.status.length || selected.status.includes(item.status))
      && (!selected.priority.length || selected.priority.includes(item.priority)));
    rows = [];
    list.items = rows;
    list.scrollElement.scrollTop = 0;
    updateResults();
    more.reset(Boolean(candidates.length));
  }

  list.height = Number(host.dataset.listHeight ?? 300);
  list.getItemKey = item => item.id;
  list.getItemHeight = item => item.priority === 'high' ? 72 : 58;
  list.renderItem = item => {
    const row = doc.createElement('hy-swipe-cell');
    row.setAttribute('row-key', item.id);
    row.setAttribute('close-on-action', '');
    row.style.inlineSize = '100%';
    const cell = doc.createElement('hy-cell');
    cell.setAttribute('label', `${item.title} #${item.id}`);
    cell.setAttribute('description', statusOptions.find(option => option.value === item.status).label);
    cell.setAttribute('value', priorityOptions.find(option => option.value === item.priority).label);
    cell.setAttribute('border', 'false');
    const button = doc.createElement('hy-button');
    button.slot = 'actions'; button.label = '归档';
    button.addEventListener('click', () => { archived.add(item.id); reset(); });
    row.append(cell, button);
    return row;
  };

  more.scrollTarget = list.scrollElement;
  more.loadMore = async ({ signal }) => {
    await waitForPage(doc.defaultView, signal);
    if (signal.aborted) return;
    if (failNext) { failNext = false; refresh.finishRefresh(false); throw Error('模拟加载失败'); }
    rows = [...rows, ...candidates.slice(rows.length, rows.length + 10)];
    list.items = rows;
    updateResults();
    refresh.finishRefresh(true);
    return rows.length < candidates.length;
  };
  host.querySelector('[data-fail]').addEventListener('click', () => { failNext = true; });
  refresh.addEventListener('refresh', () => {
    reset();
    if (!candidates.length) refresh.finishRefresh(true);
  });
  for (const event of ['search', 'search-cancel']) {
    search.addEventListener(event, e => { query = e.detail.value.trim(); reset(); });
  }
  filters.addEventListener('filter-open', event => {
    draft[event.detail.key].values = selected[event.detail.key];
  });
  filters.addEventListener('filter-reset', event => { draft[event.detail.key].values = []; });
  filters.addEventListener('filter-apply', event => {
    selected = { ...selected, [event.detail.key]: draft[event.detail.key].values };
    updateFilters(); reset();
  });
  updateFilters();
  reset();
}

export const workOrdersDemo = {
  tag: 'safe-area',
  ...demo('移动端工单列表', [{
    label: '列表高度', fallback: 300,
    read: target => target.querySelector('hy-virtual-list').height,
    write(target, value) { target.querySelector('hy-virtual-list').height = Math.max(160, value); },
  }], 'edges="top bottom"', `
    <hy-nav-bar heading="工单"></hy-nav-bar>
    <div style="display:grid;gap:var(--hy-space-4,8px);padding:var(--hy-space-4,8px)">
      <hy-input type="search" search-shape="round" search-cancel allow-clear placeholder="搜索标题或编号" aria-label="搜索工单"></hy-input>
      <hy-filter-bar>
        <hy-selector slot="status" multiple columns="2" aria-label="处理状态"></hy-selector>
        <hy-selector slot="priority" multiple columns="2" aria-label="优先级"></hy-selector>
      </hy-filter-bar>
      <hy-pull-refresh><hy-virtual-list height="300" aria-label="工单"></hy-virtual-list></hy-pull-refresh>
      <hy-infinite-scroll threshold="100"></hy-infinite-scroll>
      <output aria-live="polite"></output>
      <hy-button data-fail label="模拟下一次加载失败"></hy-button>
    </div>
  `, [['紧凑列表', 'edges="top bottom" data-list-height="210"']], setupOrders),
};
