function block(type, title, x, y, width, height, text = '') {
  return { type, title, x, y, width, height, text };
}

export const prototypeTemplates = {
  admin: { title: '企业中台', width: 880, height: 664, blocks: [
    block('header', '资源管理中心', 16, 16, 848, 58, '运营工作台'),
    block('navigation', '运营管理', 16, 88, 152, 560),
    block('metrics', '关键指标', 182, 88, 682, 120),
    block('chart', '访问趋势', 182, 222, 682, 184),
    block('table', '资源列表', 182, 420, 682, 228),
  ] },
  studio: { title: '编辑器工作台', width: 880, height: 584, blocks: [
    block('header', '场景工作台', 16, 16, 848, 58, '创作工具'),
    block('layers', '图层', 16, 88, 160, 480),
    block('stage', '日落习作', 190, 88, 458, 480),
    block('properties', '属性', 662, 88, 202, 480),
  ] },
  campaign: { title: '宣传页', width: 880, height: 958, blocks: [
    block('header', '绎造工作室', 16, 16, 848, 58, '设计与空间'),
    block('carousel', '让日常值得停留', 16, 88, 848, 340, '以自然材质与柔和光线，设计可长久相处的空间。'),
    block('masonry', '精选作品', 16, 442, 848, 420),
    block('text', '从一个想法开始', 16, 876, 848, 66, '空间设计 · 家具设计 · 材料研究'),
  ] },
  social: { title: '移动社交', width: 360, height: 680, blocks: [
    block('header', '巷口', 10, 10, 340, 58, '邻里社区'),
    block('social', '社区', 10, 80, 340, 516),
    block('social-nav', '快捷入口', 10, 608, 340, 62),
  ] },
};

export const prototypeComponents = {
  split: { title: 'Split 分栏', width: 620, height: 264 },
  card: { title: '卡片容器', width: 360, height: 224 },
  tabs: { title: '标签页容器', width: 400, height: 224 },
  header: { title: '页头', width: 360, height: 66, editableText: true }, navigation: { title: '侧栏导航', width: 180, height: 210 },
  metrics: { title: '指标卡', width: 440, height: 128 }, chart: { title: '趋势图', width: 420, height: 184 },
  table: { title: '资源表格', width: 560, height: 246 }, layers: { title: '图层树', width: 192, height: 212 },
  stage: { title: '编辑器画布', width: 420, height: 350 }, properties: { title: '属性面板', width: 222, height: 248 },
  carousel: { title: '图片轮播', width: 480, height: 260, editableText: true }, masonry: { title: '作品瀑布流', width: 520, height: 320 },
  social: { title: '会话与动态', width: 340, height: 416 }, 'social-nav': { title: '移动导航', width: 340, height: 68 },
  text: { title: '文本板块', width: 284, height: 96, editableText: true },
  button: { title: '按钮', width: 144, height: 48, editableText: true },
  image: { title: '图片', width: 260, height: 180 },
  input: { title: '输入框', width: 240, height: 60, editableText: true },
  hotspot: { title: '交互热点', width: 144, height: 64 },
  group: { title: '编组', width: 260, height: 180 },
};

const galleryPhotos = ['锈色座椅', '光影楼梯', '材质研究', '橄榄色角落'];
const contacts = [
  { name: '林纸', initials: '林', message: '周末的设计集市，一起去吗？', time: '09:41', color: 'peach' },
  { name: '陆川', initials: '陆', message: '发你几张工作室的照片。', time: '昨天', color: 'sky' },
  { name: '小满', initials: '满', message: '我收藏了这家小店。', time: '周五', color: 'moss' },
];

function node(tag, className = '', text = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function button(text, action, className = '') {
  const element = node('hy-button', className, text);
  element.addEventListener('click', action);
  return element;
}

function navigateWithin(element, kind) {
  element.closest('.prototype-board')?.querySelector(`[data-block-type="${kind}"]`)?.scrollIntoView({ block: 'nearest' });
}

function titleRow(title) {
  const row = node('div', 'prototype-title-row');
  row.append(node('h3', '', title));
  return row;
}

function avatar(initials, name, color = 'sky') {
  const image = node('hy-avatar', `prototype-avatar ${color}`);
  image.setAttribute('name', name);
  image.textContent = initials;
  return image;
}

function renderHeader(content, item, project) {
  content.classList.add('prototype-header-block');
  const mark = node('span', 'prototype-mark', project.kind === 'social' ? '巷' : 'H');
  mark.setAttribute('aria-hidden', 'true');
  const brand = node('div', 'prototype-brand');
  brand.append(node('h3', '', item.title), node('p', '', item.text));
  content.append(mark, brand);
  if (project.kind === 'campaign') content.append(button('浏览作品', event => navigateWithin(event.currentTarget, 'masonry')));
  else content.append(avatar('林', '林青'));
}

function renderNavigation(content, item) {
  content.classList.add('prototype-navigation');
  content.append(titleRow(item.title));
  const links = [['总览', 'metrics'], ['访问分析', 'chart'], ['资源列表', 'table']];
  for (const [index, [name, kind]] of links.entries()) {
    const link = button(name, event => {
      for (const other of content.querySelectorAll('hy-button')) other.removeAttribute('aria-pressed');
      event.currentTarget.setAttribute('aria-pressed', 'true');
      navigateWithin(event.currentTarget, kind);
    });
    if (index === 0) link.setAttribute('aria-pressed', 'true');
    content.append(link);
  }
}

function renderMetrics(content, item) {
  content.append(titleRow(item.title));
  const metrics = node('div', 'prototype-metrics');
  for (const [label, value] of [['访问人数', '12846'], ['在线任务', '84'], ['待审核', '12'], ['已发布', '326']]) {
    const metric = node('hy-statistic');
    metric.setAttribute('label', label);
    metric.setAttribute('value', value);
    metrics.append(metric);
  }
  content.append(metrics);
}

function renderChart(content, item) {
  const row = titleRow(item.title);
  const chart = node('div', 'prototype-chart');
  chart.setAttribute('role', 'img');
  const periods = [[29, 42, 41, 62, 55, 78, 92], [48, 42, 65, 53, 71, 66, 84]];
  let period = 0;
  const paint = () => {
    chart.setAttribute('aria-label', `访问趋势 ${periods[period].join('、')}`);
    chart.replaceChildren(...periods[period].map((value, index) => {
      const column = node('div', 'prototype-chart-column');
      const bar = node('span');
      bar.style.blockSize = `${value}%`;
      column.append(bar, node('small', '', `周${'一二三四五六日'[index]}`));
      return column;
    }));
  };
  const switcher = button('切换周期', () => { period = 1 - period; paint(); });
  paint();
  row.append(switcher);
  content.append(row, chart);
}

function renderTable(content, item) {
  const rows = [
    { id: 1, name: '春季发布素材', status: '已发布', owner: '林青' }, { id: 2, name: '移动端导航方案', status: '待审核', owner: '陆川' },
    { id: 3, name: '图标组件资源', status: '草稿', owner: '小满' }, { id: 4, name: '品牌图片库', status: '已发布', owner: '林青' },
    { id: 5, name: '数据面板原型', status: '待审核', owner: '小满' }, { id: 6, name: '社区活动封面', status: '草稿', owner: '陆川' },
  ];
  const row = titleRow(item.title);
  const search = node('hy-input', 'prototype-search');
  search.setAttribute('placeholder', '搜索资源');
  search.setAttribute('aria-label', '搜索资源');
  const table = node('hy-table', 'prototype-resource-table');
  table.setAttribute('aria-label', item.title);
  table.pageSize = 3;
  table.columns = [{ key: 'name', title: '名称', sortable: true }, { key: 'status', title: '状态' }, { key: 'owner', title: '负责人' }];
  table.dataSource = rows;
  search.addEventListener('input', () => {
    table.page = 1;
    table.dataSource = rows.filter(resource => resource.name.includes(search.value.trim()));
  });
  row.append(search);
  content.append(row, table);
}

function renderLayers(content, item) {
  content.append(titleRow(item.title));
  const tree = node('hy-tree', 'prototype-layer-tree');
  tree.data = [{ id: 'scene', label: '日落场景', children: [
    { id: 'sky', label: '天空' }, { id: 'sun', label: '太阳' }, { id: 'mountains', label: '山形' },
  ] }];
  tree.expandedKeys = ['scene'];
  content.append(tree);
}

function renderStage(content, item, project, editing) {
  const row = titleRow(item.title);
  const stage = node('div', 'prototype-studio-stage');
  const artwork = node('div', 'prototype-studio-art');
  artwork.setAttribute('aria-label', '日落场景预览');
  stage.append(artwork);
  if (!editing) {
    const panel = node('hy-window');
    panel.setAttribute('heading', '预览信息');
    panel.setAttribute('width', '168');
    panel.setAttribute('height', '110');
    panel.setAttribute('x', '14');
    panel.setAttribute('y', '14');
    panel.append(node('p', '', '拖动标题栏移动窗口。'));
    row.append(button('打开浮窗', () => panel.show()));
    stage.append(panel);
  }
  content.append(row, stage);
}

function renderProperties(content, item) {
  const name = node('hy-input');
  name.setAttribute('value', '日落习作');
  name.setAttribute('aria-label', '场景名称');
  name.addEventListener('input', () => {
    const heading = content.closest('.prototype-board')?.querySelector('[data-block-type="stage"] h3');
    if (heading) heading.textContent = name.value;
  });
  const palette = node('div', 'prototype-palette');
  for (const [label, color] of [['暖橙', '#ea915d'], ['暮紫', '#ae8cda'], ['湖蓝', '#77b9d6']]) {
    const swatch = button(label, () => {
      content.closest('.prototype-board')?.querySelector('.prototype-studio-art')?.style.setProperty('--prototype-sun', color);
    });
    palette.append(swatch);
  }
  content.append(titleRow(item.title), node('p', '', '场景名称'), name, node('p', '', '太阳颜色'), palette);
}

function photo(project, index, className = '') {
  const figure = node('div', `prototype-photo ${className}`);
  figure.setAttribute('role', 'img');
  figure.setAttribute('aria-label', galleryPhotos[index]);
  figure.dataset.photo = String(index);
  const url = project.images?.[index];
  if (url) {
    const image = node('img');
    image.src = url;
    image.alt = '';
    figure.append(image);
  }
  return figure;
}

function renderCarousel(content, item, project, editing) {
  content.classList.add('prototype-hero-block');
  const carousel = node('hy-carousel');
  carousel.setAttribute('aria-label', item.title);
  carousel.setAttribute('effect', 'fade');
  carousel.setAttribute('interval', '4200');
  carousel.setAttribute('show-progress', '');
  if (!editing) carousel.setAttribute('autoplay', '');
  for (const [index, label] of galleryPhotos.entries()) {
    const slide = node('div', 'prototype-slide');
    const copy = node('div', 'prototype-hero-copy');
    copy.append(node('p', 'prototype-photo-label', label), node('h3', '', item.title), node('p', '', item.text));
    slide.append(photo(project, index), copy);
    carousel.append(slide);
  }
  content.append(carousel);
}

function renderMasonry(content, item, project) {
  content.append(titleRow(item.title));
  const list = node('hy-masonry', 'prototype-masonry');
  list.setAttribute('min-column-width', '210');
  list.setAttribute('gap', '10');
  for (const [index, label] of galleryPhotos.entries()) {
    const card = node('article', 'prototype-photo-card');
    const image = photo(project, index);
    image.style.blockSize = `${[140, 188, 121, 166][index]}px`;
    card.append(image, node('h4', '', label));
    list.append(card);
  }
  content.append(list);
}

function renderSocial(content, item, project) {
  const tabs = node('hy-tabs', 'prototype-social-tabs');
  tabs.setAttribute('aria-label', item.title);
  tabs.options = [{ value: 'messages', label: '会话' }, { value: 'feed', label: '发现' }];
  const messages = node('div', 'prototype-messages');
  messages.slot = 'messages';
  const inbox = () => {
    messages.replaceChildren(...contacts.map(contact => {
      const entry = node('button', 'prototype-contact');
      entry.type = 'button';
      const copy = node('span', 'prototype-contact-copy');
      copy.append(node('strong', '', contact.name), node('small', '', contact.message));
      entry.append(avatar(contact.initials, contact.name, contact.color), copy, node('time', '', contact.time));
      entry.addEventListener('click', () => openThread(contact));
      return entry;
    }));
  };
  function openThread(contact) {
    const row = titleRow(contact.name);
    row.prepend(button('返回会话', inbox));
    const thread = node('div', 'prototype-thread');
    thread.setAttribute('aria-live', 'polite');
    thread.append(node('p', 'prototype-message', contact.message));
    const composer = node('form', 'prototype-composer');
    const input = node('input');
    input.placeholder = '输入消息';
    input.setAttribute('aria-label', '输入消息');
    const send = node('button', '', '发送');
    send.type = 'submit';
    composer.append(input, send);
    composer.addEventListener('submit', event => {
      event.preventDefault();
      if (!input.value.trim()) return;
      thread.append(node('p', 'prototype-message own', input.value.trim()));
      input.value = '';
      thread.scrollTop = thread.scrollHeight;
      input.focus();
    });
    messages.replaceChildren(row, thread, composer);
  }
  inbox();
  const feed = node('div', 'prototype-feed');
  feed.slot = 'feed';
  const post = node('article');
  post.append(node('h4', '', '陆川 · 工作室日记'), node('p', '', '午后的光线刚刚好。'), photo(project, 1));
  feed.append(post);
  tabs.append(messages, feed);
  content.append(tabs);
}

function renderSocialNav(content) {
  content.classList.add('prototype-social-navigation');
  for (const [label, panel] of [['会话', 'messages'], ['发现', 'feed']]) {
    content.append(button(label, () => {
      const tabs = content.closest('.prototype-board')?.querySelector('.prototype-social-tabs');
      if (tabs) tabs.value = panel;
    }));
  }
}

function renderText(content, item) {
  content.append(titleRow(item.title), node('p', 'prototype-copy', item.text));
}

const renderers = {
  header: renderHeader, navigation: renderNavigation, metrics: renderMetrics, chart: renderChart, table: renderTable,
  layers: renderLayers, stage: renderStage, properties: renderProperties, carousel: renderCarousel, masonry: renderMasonry,
  social: renderSocial, 'social-nav': renderSocialNav, text: renderText,
  button(content, item, project) {
    content.append(button(item.text || item.title, () => project.activate?.(item)));
  },
  image(content, item) {
    const image = node('img', 'prototype-placed-image');
    image.alt = item.title;
    if (item.source) { image.src = item.source; content.append(image); }
    else content.append(node('span', '', item.title));
  },
  input(content, item) {
    const input = node('hy-input');
    input.placeholder = item.text;
    input.setAttribute('aria-label', item.title);
    content.append(input);
  },
  hotspot(content, item, project, editing) {
    const target = editing ? node('span', '', item.title) : button(item.title, () => project.activate?.(item));
    content.append(target);
  },
};

const containerRegions = {
  split: [['first', '左栏'], ['second', '右栏']],
  card: [['body', '内容区']],
  tabs: [['first', '标签一'], ['second', '标签二']],
  group: [['body', '编组内容']],
};

export function prototypeRegionLabel(item, region) {
  if (item.type === 'split' && item.direction === 'vertical') return region === 'first' ? '上栏' : '下栏';
  return containerRegions[item.type]?.find(([key]) => key === region)?.[1];
}

export function setPrototypeBackground(content, color = '') {
  content.style.setProperty('--block-background', color);
}

export function createPrototypeBlock(item, project, editing = false) {
  const content = node('div', 'prototype-block');
  content.dataset.blockType = item.type;
  setPrototypeBackground(content, item.background);
  const regions = containerRegions[item.type];
  if (!regions) {
    renderers[item.type](content, item, project, editing);
    return content;
  }

  content.classList.add('prototype-container');
  const component = node(item.type === 'group' ? 'div' : `hy-${item.type}`);
  component.setAttribute('aria-label', item.title);
  if (item.type === 'split') {
    component.direction = item.direction ?? 'horizontal';
    component.ratio = item.ratio ?? .5;
  } else if (item.type === 'card') {
    component.heading = item.title;
  } else if (item.type === 'tabs') {
    component.options = regions.map(([value, label]) => ({ value, label }));
  }
  for (const [key] of regions) {
    const region = node('div', 'prototype-container-region');
    region.dataset.prototypeRegion = key;
    region.dataset.regionLabel = prototypeRegionLabel(item, key);
    if (item.type !== 'card' && item.type !== 'group') region.slot = key;
    component.append(region);
  }
  content.append(component);
  if (item.type === 'card' && item.padding !== undefined) content.style.setProperty('--prototype-card-padding', `${item.padding}px`);
  return content;
}

export function setPrototypeBoard(board, project) {
  board.className = 'prototype-board';
  board.dataset.prototype = project.kind;
  board.style.setProperty('--prototype-width', `${project.width}px`);
  board.style.setProperty('--prototype-height', `${project.height}px`);
}

export function groupPrototypeBlocks(blocks) {
  const byParent = new Map();
  for (const block of blocks) {
    const parent = block.parentId || undefined;
    if (!byParent.has(parent)) byParent.set(parent, []);
    byParent.get(parent).push(block);
  }
  return byParent;
}

export function renderPrototypePage(board, project) {
  setPrototypeBoard(board, project);
  board.classList.add('prototype-preview-board');
  const layers = new Map(project.blocks.map((item, index) => [item.id, index + 1]));
  const byParent = groupPrototypeBlocks([...project.blocks].sort((a, b) => a.y - b.y || a.x - b.x));
  function layout(item) {
    const container = node('section', 'prototype-layout-item');
    container.toggleAttribute('data-fill', Boolean(item.fill));
    container.setAttribute('aria-label', item.title);
    container.style.setProperty('--block-x', item.parentId ? `${item.x}px` : `${item.x / project.width * 100}%`);
    container.style.setProperty('--block-y', `${item.y}px`);
    container.style.setProperty('--block-width', item.parentId ? `${item.width}px` : `${item.width / project.width * 100}%`);
    container.style.setProperty('--block-height', `${item.height}px`);
    container.style.setProperty('--block-layer', layers.get(item.id));
    const content = createPrototypeBlock(item, project);
    for (const child of (byParent.get(item.id) ?? []).filter(block => !block.hidden)) {
      content.firstElementChild.querySelector(`:scope > [data-prototype-region="${child.region}"]`).append(layout(child));
    }
    container.append(content);
    return container;
  }
  board.replaceChildren(...(byParent.get(undefined) ?? []).filter(block => !block.hidden).map(layout));
}

export function renderPrototypeFlow(board, project, start = 'home', onNavigate) {
  const pages = new Map([['home', project], ...(project.pages ?? []).map(page => [page.id, page])]);
  const previous = [];
  let active = pages.has(start) ? start : 'home';
  let modal;
  function show(id) {
    modal?.close();
    active = id;
    renderPrototypePage(board, { ...pages.get(id), kind: project.kind, images: project.images, activate });
    onNavigate?.(id);
  }
  function activate(block) {
    if (block.action === 'page' && pages.has(block.target) && block.target !== active) {
      previous.push(active);
      show(block.target);
    } else if (block.action === 'back' && previous.length) {
      show(previous.pop());
    } else if (block.action === 'dialog') {
      modal?.remove();
      modal = node('dialog', 'prototype-dialog');
      modal.setAttribute('aria-label', block.title);
      const close = node('button', '', '关闭');
      close.type = 'button';
      close.addEventListener('click', () => modal.close());
      modal.append(node('h3', '', block.title), node('p', '', block.actionText), close);
      modal.addEventListener('close', event => event.currentTarget.remove(), { once: true });
      board.append(modal);
      modal.showModal();
    }
  }
  show(active);
}
