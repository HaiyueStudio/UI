import {renderExtension} from './prototype-extensions.js';
import { installActions } from './prototype-actions.js';
import { prepareTransition, installMotion, closeAnimated } from './prototype-motion.js';
import { bindTokens, withTokenBatch } from './prototype-tokens.js';
import { applyDesign, artwork, renderArtwork } from './prototype-design.js';
import { composedRegions, configureComposition } from './prototype-containers.js';
import { basicContainers, renderWidget, widgets } from './prototype-widgets.js';
import { isFlow, applyPrototypeItemLayout, applyPrototypeLayout, effectiveItem, effectiveLayout, prototypeBoardWidth, usesResponsiveLayout } from './prototype-layout.js';
import { renderBoundPrototypeBlock } from './prototype-data-blocks.js';
import { applyPrototypeTheme, resolveInstance } from './prototype-presentation.js';
import { workOrdersTemplate } from './prototype-work-orders.js';

export { prototypeComponents } from './prototype-widgets.js';

function block(type, title, x, y, width, height, text = '') {
  return { type, title, x, y, width, height, text };
}

export const prototypeTemplates = {
  'work-orders': workOrdersTemplate,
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

const galleryPhotos = ['锈色座椅', '光影楼梯', '材质研究', '橄榄色角落'];
export const defaultMetrics = [['访问人数', '12846'], ['在线任务', '84'], ['待审核', '12'], ['已发布', '326']]
  .map(([label, value]) => ({ label, value }));
export const defaultColumns = ['名称', '状态', '负责人'].map(label => ({ label }));
export const defaultRows = [
  ['春季发布素材', '已发布', '林青'], ['移动端导航方案', '待审核', '陆川'],
  ['图标组件资源', '草稿', '小满'], ['品牌图片库', '已发布', '林青'],
  ['数据面板原型', '待审核', '小满'], ['社区活动封面', '草稿', '陆川'],
];
export const defaultSlides = item => galleryPhotos.map(label => ({ label, title: item.title, text: item.text }));
export const defaultTabLabels = ['标签一', '标签二'];

export function prototypeLink(value) {
  if (!value) return '';
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; }
  catch { return ''; }
}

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
  for (const { label, value } of item.props?.metrics ?? defaultMetrics) {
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
  const columns = (item.props?.columns ?? defaultColumns).map(({ label }, index) => ({
    key: `column${index}`, title: label, sortable: index === 0,
  }));
  const rows = (item.props?.rows ?? defaultRows).map((row, index) => ({
    id: index + 1, ...Object.fromEntries(columns.map(({ key }, cell) => [key, row[cell] ?? ''])),
  }));
  const row = titleRow(item.title);
  const search = node('hy-input', 'prototype-search');
  search.setAttribute('placeholder', '搜索资源');
  search.setAttribute('aria-label', '搜索资源');
  const table = node('hy-table', 'prototype-resource-table');
  table.setAttribute('aria-label', item.title);
  table.pageSize = 3;
  table.columns = columns;
  table.dataSource = rows;
  search.addEventListener('input', () => {
    table.page = 1;
    table.dataSource = rows.filter(resource => columns.some(({ key }) => resource[key].includes(search.value.trim())));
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

function photo(project, index, className = '', slide) {
  const figure = node('div', `prototype-photo ${className}`);
  figure.setAttribute('role', 'img');
  figure.setAttribute('aria-label', slide?.label ?? galleryPhotos[index]);
  if (!slide?.image && index < galleryPhotos.length) figure.dataset.photo = String(index);
  const url = slide?.image || project.images?.[index];
  if (url) {
    const image = node('img');
    image.src = url;
    image.alt = '';
    figure.append(image);
  }
  return figure;
}

function renderCarousel(content, item, project, editing, snapshot) {
  content.classList.add('prototype-hero-block');
  const carousel = node('hy-carousel');
  carousel.setAttribute('aria-label', item.title);
  carousel.setAttribute('effect', 'fade');
  carousel.setAttribute('interval', '4200');
  carousel.setAttribute('show-progress', '');
  if (!editing && !snapshot) carousel.setAttribute('autoplay', '');
  for (const [index, details] of (item.props?.slides ?? defaultSlides(item)).entries()) {
    const slide = node('div', 'prototype-slide');
    const copy = node('div', 'prototype-hero-copy');
    copy.append(node('p', 'prototype-photo-label', details.label), node('h3', '', details.title), node('p', '', details.text));
    const url = prototypeLink(details.link);
    if (url) {
      const link = node('a', '', details.label || '查看详情');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      copy.append(link);
    }
    slide.append(photo(project, index, '', details), copy);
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
  extension(content,item){content.append(renderExtension(item.extension.view))},
  header: renderHeader, navigation: renderNavigation, metrics: renderMetrics, chart: renderChart, table: renderTable,
  layers: renderLayers, stage: renderStage, properties: renderProperties, carousel: renderCarousel, masonry: renderMasonry,
  social: renderSocial, 'social-nav': renderSocialNav, text: renderText,
  textbox(content, item) {
    content.append(node('div', 'prototype-textbox', item.text));
  },
  image(content, item) {
    const image = node('hy-image', 'prototype-placed-image');
    image.alt = item.title;
    image.preview = item.props?.preview ?? false;
    image.fit = item.props?.fit ?? 'contain';
    if (item.source) image.src = item.source;
    else {
      const placeholder = node('span', '', item.title);
      placeholder.slot = 'fallback';
      image.append(placeholder);
    }
    content.append(image);
  },
  input(content, item) {
    const input = node('hy-input');
    input.setAttribute('placeholder', item.text);
    input.setAttribute('aria-label', item.title);
    content.append(input);
  },
};

const containerRegions = {
  layout: [['header', '页头'], ['aside', '侧栏'], ['body', '主内容'], ['footer', '页脚']],
  splitter: [['first', '左面板'], ['middle', '中面板'], ['last', '右面板']],
  split: [['first', '左栏'], ['second', '右栏']],
  card: [['body', '内容区']],
  tabs: [['first', '标签一'], ['second', '标签二']],
  group: [['body', '组内成员']],
};

export function prototypeRegions(item) {
  const composed = composedRegions(item);
  if (composed) return composed;
  if (item.type === 'split' && item.direction === 'vertical') return [['first', '上栏'], ['second', '下栏']];
  return containerRegions[item.type] ?? (Object.hasOwn(basicContainers, item.type) ? [['body', '内容区']] : []);
}

export function prototypeRegionLabel(item, region) {
  return prototypeRegions(item).find(([key]) => key === region)?.[1];
}

export function createPrototypeBlock(item, project, editing = false, onAction, context) {
  item=bindTokens(item,context?.workspace?.theme?.tokens);
  const content = node('div', 'prototype-block');
  content.dataset.blockType = item.type;
  if (item.background) content.style.setProperty('--block-background', item.background);
  if (item.type === 'instance') {
    applyDesign(content, item);
    const source = String(context?.scope??'').split('/instance-').length<=10 && resolveInstance(item, context?.workspace);
    if (!source) {
      content.append(node('span', 'prototype-instance-unavailable', '复用区块来源不可用'));
      return content;
    }
    const inner = node('div');
    const { width, height } = source.root;
    renderPrototypePage(inner, { ...project, width, height, layout: undefined, breakpoints: undefined, blocks: source.blocks },
      context.navigate, { ...context, editing, inheritTokens:true, scope: (context.scope ?? project.id) + '/instance-' + item.id });
    inner.classList.add('prototype-instance-board');
    content.append(inner);
    return content;
  }
  const regions = prototypeRegions(item);
  if (!regions.length) {
    if (Object.hasOwn(artwork, item.type)) renderArtwork(content, item);
    else if (widgets.has(item.type)) renderWidget(content, item, project);
    else if (!renderBoundPrototypeBlock(content, item, context?.session ? context : undefined)) renderers[item.type]?.(content, item, project, editing, context?.snapshot);
    applyDesign(content, item);
    if (item.action || item.type === 'button' || item.type === 'hotspot') {
      if (editing && item.type === 'hotspot') content.append(node('span', '', item.title));
      else content.append(button(item.action?.label || item.text || item.title, event => {
        const trigger = event.composedPath().find(node => node instanceof HTMLButtonElement);
        onAction?.(item.action, trigger ?? event.currentTarget);
      }));
    }
    return content;
  }

  content.classList.add('prototype-container');
  applyDesign(content, item);
  const grouped = item.type === 'group';
  const plain = ['container', 'grid', 'space', 'column'].includes(item.type);
  const component = grouped ? node('div', 'prototype-group-body') : plain ? node('div', 'prototype-basic-body') : node(item.type === 'hy-header' ? item.type : 'hy-' + item.type);
  if (item.props?.compose) configureComposition(component, item, regions, editing);
  if (item.type === 'layout') component.asideWidth = item.props?.asideWidth ?? 144;
  if (item.type === 'grid-item') component.span = item.props?.span ?? 1;
  if (grouped) content.classList.add('prototype-group');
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
    const layout = effectiveLayout(item, context?.device, context?.workspace?.theme?.spacing);
    const tag = layout.mode === 'grid' ? 'hy-grid' : layout.mode === 'free' ? 'div' : 'hy-space';
    const region = node(tag, 'prototype-container-region');
    if (tag === 'hy-grid') region.columns = layout.columns;
    if (tag === 'hy-space') {
      region.direction = layout.mode;
      region.align = layout.align;
    }
    if (tag !== 'div') region.gap = layout.gap;
    region.dataset.prototypeRegion = key;
    region.dataset.regionLabel = prototypeRegionLabel(item, key);
    applyPrototypeLayout(region, layout);
    region.style.setProperty('--prototype-region-padding', `${layout.padding}px`);
    if (key !== 'body' && !['splitter', 'carousel', 'masonry'].includes(item.type)) region.slot = key;
    component.append(region);
  }
  content.append(component);
  return content;
}

export function setPrototypeBoard(board, project, device = 'desktop', theme, inheritTokens = false) {
  board.className = 'prototype-board';
  board.dataset.prototype = project.kind;
  board.dataset.device = device;
  applyPrototypeTheme(board, theme, inheritTokens);
  if (project.background) board.style.setProperty('--prototype-canvas',project.background);
  board.toggleAttribute('data-responsive', usesResponsiveLayout(project));
  applyPrototypeLayout(board, effectiveLayout(project, device, theme?.spacing));
  board.style.setProperty('--prototype-width', `${prototypeBoardWidth(project, device)}px`);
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

const previewControllers = new WeakMap();
const presentedOverlays = new WeakMap();

export function disposePrototypePage(board) {
  previewControllers.get(board)?.abort();
  previewControllers.delete(board);
}

function overlayPresenter(board, project, workspace, navigate, options) {
  let active;
  function dismiss() {
    if (!active) return;
    presentedOverlays.delete(board);
    const { shell, inner } = active;
    active = undefined;
    shell.open = false;
    disposePrototypePage(inner);
    shell.remove();
  }
  options.signal.addEventListener('abort', dismiss, { once: true });
  return function openOverlay(id, trigger) {
    const page = workspace?.pages.find(page => page.id === id && page.overlay);
    if (!page) return;
    const opener = active?.opener ?? trigger;
    dismiss();
    const shell = node({ dialog: 'hy-modal', drawer: 'hy-drawer', bottom: 'hy-bottom-panel' }[page.overlay], 'prototype-overlay');
    shell.dataset.prototype = page.kind;
    shell.heading = page.title;
    if (page.overlay === 'drawer') {
      shell.style.setProperty('--hy-drawer-width', page.width + 'px');
      shell.mask = true;
    } else {
      shell.showFooter = false;
      if (page.overlay === 'bottom') {
        shell.closeAnimated = false;
        shell.initialHeight = Math.min(720, page.height + 80);
        shell.minHeight = 160;
      } else shell.width = page.width + 48;
    }
    applyPrototypeTheme(shell, workspace.theme);
    const motion=page.motion??{};
    const mask=motion.mask==='clear'?'transparent':motion.mask==='dark'?'rgba(0,0,0,.8)':undefined;
    if (mask) for (const name of ['modal','drawer','bottom-panel']) shell.style.setProperty('--hy-'+name+'-mask-color',mask);
    if (['left','right','bottom','top'].includes(motion.placement)) {
      if (page.overlay==='drawer') shell.placement=motion.placement;
      else shell.dataset.placement=motion.placement;
    }
    let closing=false;
    function close() {
      if (closing || active?.shell!==shell) return;
      closing=true;
      closeAnimated(shell,motion,()=>{
        if (active?.shell!==shell) return;
        dismiss();
        if (opener?.isConnected) opener.focus({preventScroll:true});
      });
    }
    if (motion.exit && motion.exit!=='none') {
      if (page.overlay==='drawer') shell.beforeClose=()=>{close();return false;};
      else shell.addEventListener('modal-cancel',event=>{
        if (event.target!==shell) return;
        event.preventDefault();
        close();
      });
    }
    const inner = node('div');
    const closeEvent = page.overlay === 'drawer' ? 'drawer-close' : 'modal-close';
    shell.addEventListener(closeEvent, event => {
      if (event.target !== shell || active?.shell !== shell) return;
      close();
    });
    shell.append(inner);
    (options.portal ?? board).append(shell);
    active = { shell, inner, opener };
    const host = opener?.getRootNode().host ?? opener;
    const placement = host?.closest('[data-preview-block]');
    presentedOverlays.set(board, { id, source: placement?.dataset.previewBlock, scope: placement?.dataset.previewScope });
    renderPrototypePage(inner, { ...page, images: project.images }, navigate, {
      ...options, openOverlay, onCloseOverlay:close, scope: page.id,
    });
    inner.classList.add('prototype-overlay-board');
    shell.open = true;
  };
}

export function renderPrototypePage(board, project, navigate, options = {}) {
  return withTokenBatch(options.workspace?.theme?.tokens, () => renderBoard(board, project, navigate, options));
}

function renderBoard(board, project, navigate, {
  device = 'desktop', session, workspace, signal, editing = false, snapshot = false, portal, openOverlay, onCloseOverlay, scope = project.id, preserveOverlay = false, inheritTokens = false,
} = {}) {
  const transition=prepareTransition(board,project,editing || snapshot);
  const previousOverlay = preserveOverlay ? presentedOverlays.get(board) : undefined;
  disposePrototypePage(board);
  const controller = new AbortController();
  previewControllers.set(board, controller);
  if (signal) {
    const abort = () => controller.abort();
    signal.addEventListener('abort', abort, { once: true, signal: controller.signal });
    if (signal.aborted) controller.abort();
  }
  const context = { session, device, navigate, workspace, scope, signal: controller.signal, pageId: project.id, editing, snapshot,
    openOverlay: openOverlay ?? overlayPresenter(board, project, workspace, navigate, { workspace, portal, device, session, signal: controller.signal }),
    onCloseOverlay,
    afterSubmit(submit) {
      if (submit?.close) onCloseOverlay?.();
      if (submit?.page) navigate?.(submit.page);
    },
  };
  setPrototypeBoard(board, project, device, workspace?.theme, inheritTokens);
  board.classList.add('prototype-preview-board');
  const layers = new Map(project.blocks.map((item, index) => [item.id, index + 1]));
  const byParent = groupPrototypeBlocks(project.blocks);
  const targets=new Map();
  const tabs = new Map();
  function children(parent) {
    const members = byParent.get(parent?.id) ?? [];
    return effectiveLayout(parent ?? project, device).mode === 'free' ? [...members].sort((a, b) => a.y - b.y || a.x - b.x) : members;
  }
  function activate(action, trigger) {
    if (editing || !action) return;
    if (action.type === 'page') navigate?.(action.page);
    else if (action.type === 'back') navigate?.('back');
    else if (action.type === 'overlay') context.openOverlay(action.page, trigger);
    else if (action.type === 'tab') {
      const target = tabs.get(action.target);
      if (!target) return;
      for (let region = target.closest('[data-prototype-region]'); region; region = region.parentElement.closest('[data-prototype-region]')) {
        if (region.parentElement.localName === 'hy-tabs') region.parentElement.value = region.dataset.prototypeRegion;
      }
      target.value = action.region;
      target.scrollIntoView({ block: 'nearest' });
    } else if (action.type === 'dialog') {
      const dialog = node('dialog', 'prototype-action-dialog');
      dialog.setAttribute('aria-label', action.title);
      const close = node('button', '', '关闭');
      close.type = 'button';
      close.addEventListener('click', () => dialog.close());
      dialog.addEventListener('close', () => { dialog.remove(); trigger?.focus(); }, { once: true });
      dialog.append(node('h3', '', action.title), node('p', '', action.text), close);
      board.append(dialog);
      dialog.showModal();
    }
  }
  function layout(item, parent) {
    const container = node('section', 'prototype-layout-item');
    container.classList.toggle('prototype-layout-group', item.type === 'group');
    container.toggleAttribute('data-fill', Boolean(item.fill));
    container.dataset.previewBlock = String(item.id);
    container.dataset.previewScope = String(scope);
    container.setAttribute('aria-label', item.title);
    const parentLayout = effectiveLayout(parent ? bindTokens(parent,workspace?.theme?.tokens) : project, device);
    const size = effectiveItem(item, device);
    applyPrototypeItemLayout(container, item, parentLayout, device);
    const padding = parent ? parentLayout.padding : 0;
    if (!isFlow(item, parentLayout, device)) {
      container.style.setProperty('--block-x', parent ? `${item.x + padding}px` : `${item.x / project.width * 100}%`);
      container.style.setProperty('--block-y', `${item.y + padding}px`);
      container.style.setProperty('--block-width', parent && item.props?.fillWidth ? `max(0px, calc(100% - ${item.x + 2 * padding}px))`
        : parent ? `${size.width}px` : `${size.width / project.width * 100}%`);
      container.style.setProperty('--block-height', parent && item.props?.fillHeight ? `max(0px, calc(100% - ${item.y + 2 * padding}px))` : `${size.height}px`);
    }
    if (item.fill) container.style.setProperty('--prototype-fill-inset', `${padding}px`);
    container.style.setProperty('--block-layer', layers.get(item.id));
    const content = createPrototypeBlock(item, project, editing, activate, context);
    if (item.type === 'tabs') tabs.set(item.id, content.firstElementChild);
    for (const child of children(item)) {
      if (!effectiveItem(child, device).hidden) content.firstElementChild.querySelector(`:scope > [data-prototype-region="${child.region}"]`).append(layout(child, item));
    }
    container.append(content);
    targets.set(item.id,container);
    if (!snapshot) {
      installMotion(container,bindTokens(item,workspace?.theme?.tokens),board,context);
      installActions(container,item,board,context,targets);
    }
    return container;
  }
  board.replaceChildren(...children().filter(item => !effectiveItem(item, device).hidden).map(item => layout(item)));
  transition();
  if (previousOverlay) {
    const placements = board.querySelectorAll('[data-preview-block]');
    const origin = [...placements].find(item => item.dataset.previewBlock === previousOverlay.source && item.dataset.previewScope === previousOverlay.scope);
    const button = origin?.querySelector(':scope > .prototype-block > hy-button');
    context.openOverlay(previousOverlay.id, button?.shadowRoot?.querySelector('button'));
  }
}
