import { artwork, textTypes } from './prototype-design.js';
import { basics, controls, layouts } from './mobile/shared-demos.js';
import { mobileDemos } from './mobile/mobile-demos.js';
import { workflowDemos } from './mobile/mobile-workflow-demos.js';
import { demo, text, toggle } from './mobile/settings.js';

// The editor and offline renderer use the same local presets as the component gallery.
const presets = {
  ...basics, ...controls, ...layouts, ...mobileDemos, ...workflowDemos,
  'float-button-group': demo('悬浮按钮组', [], 'inline',
    '<hy-float-button inline label="添加"><hy-icon name="plus"></hy-icon></hy-float-button><hy-float-button inline label="设置"><hy-icon name="settings"></hy-icon></hy-float-button>'),
  'tree-node': demo('树节点', [text('label', '节点名称'), toggle('selected', '选中')], 'label="项目目录"'),
  window: demo('窗口', [text('heading', '窗口标题'), toggle('maximized', '最大化')],
    'open heading="项目窗口" width="280" height="160" x="12" y="12"', '拖动标题栏移动窗口'),
};

export const componentCategories = {
  '布局与容器': ['container', 'grid', 'grid-item', 'space', 'column', 'layout', 'split', 'splitter', 'card', 'tabs', 'header', 'navigation'],
  '基础元素': ['textbox', 'button', 'image', 'input', 'textarea', 'icon', 'divider', 'typography', 'text-ellipsis', 'button-group', 'hotspot'],
  '图形与文字': Object.keys(artwork),
  '表单与输入': ['form', 'form-item', 'search', 'input-number', 'input-tag', 'input-otp', 'mentions', 'auto-complete', 'checkbox', 'radio', 'switch', 'range', 'rate', 'signature', 'upload'],
  '选择器': ['select', 'selector', 'tree-select', 'cascader', 'segmented', 'transfer', 'color-picker', 'color-picker-panel', 'date-picker', 'date-picker-panel', 'time-picker', 'time-select', 'calendar'],
  '导航与菜单': ['hy-header', 'page-header', 'menu', 'dropdown', 'context-menu', 'breadcrumb', 'anchor', 'pagination', 'steps', 'affix', 'backtop', 'float-button', 'float-button-group'],
  '数据展示': ['metrics', 'chart', 'table', 'data-list', 'tree', 'tree-node', 'statistic', 'countdown', 'descriptions', 'timeline', 'listy', 'virtual-list', 'collapse', 'progress'],
  '数据交互': ['data-filter', 'data-form', 'filter-bar', 'infinite-scroll', 'scrollbar'],
  '内容与媒体': ['text', 'carousel', 'masonry', 'image-preview', 'avatar', 'avatar-group', 'qr-code', 'barrage', 'watermark', 'border-beam', 'badge', 'ribbon', 'tag'],
  '弹层与反馈': ['modal', 'dialog', 'drawer', 'window', 'popover', 'popconfirm', 'tooltip', 'notification', 'toast', 'tour', 'alert', 'result', 'empty', 'skeleton', 'spin'],
  '编辑器': ['layers', 'stage', 'properties', 'history-controls', 'config-provider', 'virtual-mouse', 'virtual-keyboard'],
  '拖拽与交互': ['draggable', 'resizable', 'drag-source', 'dropzone', 'sortable', 'selection-box', 'expandable'],
  '移动端': ['social', 'social-nav', 'nav-bar', 'tab-bar', 'cell', 'cell-group', 'notice-bar', 'swipe-cell', 'pull-refresh', 'safe-area', 'index-bar', 'submit-bar'],
  '移动端表单与弹层': ['action-sheet', 'bottom-panel', 'number-keyboard', 'area-picker', 'wheel-picker', 'picker-group', 'address-edit', 'address-list'],
};

export const basicContainers = {
  container: { title: '基础容器', width: 400, height: 240 },
  grid: { title: 'Grid 网格容器', width: 480, height: 260, layout: { mode: 'grid', columns: 2, padding: 12 } },
  'grid-item': { title: 'Grid Item 网格项', width: 220, height: 120 },
  space: { title: 'Space 横向容器', width: 460, height: 148, layout: { mode: 'row', padding: 12 } },
  column: { title: '纵向容器', width: 300, height: 280, layout: { mode: 'column', padding: 12 } },
  layout: { title: 'Layout 页面布局', width: 640, height: 420 },
  splitter: { title: 'Splitter 多面板分隔', width: 620, height: 260 },
};

const dimensions = {
  icon: [90, 64], avatar: [96, 72], 'avatar-group': [200, 72], 'float-button-group': [104, 136],
  'qr-code': [180, 176], 'text-ellipsis': [320, 104], textarea: [300, 120], 'input-otp': [360, 84],
  'color-picker-panel': [320, 364], 'date-picker-panel': [360, 396], calendar: [420, 380],
  'address-edit': [380, 540], 'address-list': [380, 250], 'picker-group': [390, 486],
  'wheel-picker': [360, 340], 'number-keyboard': [360, 354], 'virtual-keyboard': [420, 310],
  'virtual-mouse': [300, 170], signature: [380, 260], 'index-bar': [360, 340], 'pull-refresh': [360, 252],
  'cell-group': [360, 216], 'swipe-cell': [360, 128], 'submit-bar': [360, 88], selector: [340, 148],
  tree: [300, 206], menu: [240, 172], transfer: [520, 292], 'virtual-list': [360, 232], listy: [320, 212],
  scrollbar: [320, 224], 'infinite-scroll': [300, 180], collapse: [320, 212], descriptions: [340, 226],
  sortable: [320, 196], draggable: [320, 190], resizable: [320, 190], 'selection-box': [340, 180],
  'drag-source': [280, 148], dropzone: [280, 148], expandable: [340, 176], window: [360, 224],
  watermark: [360, 200], barrage: [420, 180], skeleton: [320, 174], empty: [320, 190], result: [320, 220],
  anchor: [340, 224], affix: [320, 190], backtop: [320, 228], timeline: [320, 184],
  form: [340, 132], 'form-item': [340, 120], mentions: [320, 112],
  'notice-bar': [360, 84], 'page-header': [360, 84], 'hy-header': [360, 84], steps: [380, 100],
};

const reservedFields = new Set(['fixed', 'route', 'href', 'open', 'hidden', 'pattern']);
export const widgets = new Map();
export const prototypeComponents = {
  ...basicContainers,
  extension: {title:'插件组件',width:260,height:96},
  ...Object.fromEntries(Object.entries(artwork).map(([type, [title, width, height]]) =>
    [type, { title, width, height, editableText: textTypes.includes(type), text: type === 'richtext' ? '**标题** 与 *正文*' : '' }])),
  textbox: { title: '文本框', width: 260, height: 72, editableText: true, text: '请输入文本' },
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
  button: { title: '交互按钮', width: 168, height: 64, editableText: true },
  image: { title: '图片', width: 260, height: 180 },
  input: { title: '输入框', width: 240, height: 60, editableText: true },
  'data-filter': { title: '数据筛选栏', width: 220, height: 54 },
  'data-list': { title: '数据卡片列表', width: 360, height: 300 },
  'data-form': { title: '记录编辑表单', width: 340, height: 280 },
  hotspot: { title: '交互热点', width: 144, height: 64 },
  instance: { title: '复用区块实例', width: 280, height: 96 },
  group: { title: '编组', width: 90, height: 48 },
};

for (const type of Object.values(componentCategories).flat()) {
  if (Object.hasOwn(prototypeComponents, type)) continue;
  const key = type === 'hy-header' ? 'header' : type;
  const preset = presets[key];
  const [width, height] = dimensions[type] ?? [280, 80];
  const title = ({ 'hy-header': 'Header 页头栏', textarea: '多行文本框' })[type] ?? preset.label;
  const fields = preset.fields.filter(field => !reservedFields.has(field.key));
  widgets.set(type, { ...preset, tag: 'hy-' + (preset.tag ?? key), fields });
  prototypeComponents[type] = { title, width, height };
}

export function validWidgetValue(field, value) {
  if (field.choices) return field.choices.includes(value);
  if (typeof field.fallback === 'boolean') return typeof value === 'boolean';
  if (typeof field.fallback === 'number') return Number.isFinite(value) && Math.abs(value) <= 48000;
  return typeof value === 'string' && value.length <= (field.multiline ? 16000 : 500) && !field.parseOptions?.(value).error;
}

export function validWidgetSettings(type, settings) {
  if (settings === undefined) return true;
  const preset = widgets.get(type);
  return preset && settings && typeof settings === 'object' && !Array.isArray(settings) &&
    Object.entries(settings).every(([key, value]) => preset.fields.some(field => field.key === key && validWidgetValue(field, value)));
}

let anchorSequence = 0;
export function renderWidget(content, item, project) {
  const preset = widgets.get(item.type);
  content.classList.add('prototype-widget');
  // Only the fixed gallery markup is parsed. Project data is applied through known field writers.
  content.innerHTML = `<${preset.tag} ${preset.attrs}>${preset.content}</${preset.tag}>`;
  const target = content.firstElementChild;
  target.removeAttribute('id');
  target.dataset.widget = item.type;
  preset.setup?.(target, item.type === 'anchor' ? ++anchorSequence : 0);
  if (item.type === 'image-preview') {
    target.images = (project.images ?? []).map((src, index) => ({ src, alt: item.title + ' ' + (index + 1) }));
  }
  for (const field of preset.fields) {
    const settings = item.props?.widget;
    if (settings && Object.hasOwn(settings, field.key)) field.write(target, settings[field.key]);
  }
}
