export const artwork = {
  rectangle: ['矩形', 180, 110], ellipse: ['圆形', 112, 112], line: ['直线', 180, 8],
  arrow: ['箭头', 180, 24], svg: ['SVG 图形', 112, 112], richtext: ['富文本', 300, 112],
  transparent: ['透明区域', 180, 100],
};
export const textTypes = ['textbox', 'richtext'];
const compact = new Set(['icon', 'divider', 'badge', 'tag', 'textbox', 'button', 'checkbox', 'radio', 'switch', 'image', 'hotspot', ...Object.keys(artwork)]);
export const minimum = type => compact.has(type) ? [1, 1] : [90, 48];
const faces = new Map();
const fontSources = new Map();
let fontSequence = 0;
let observer;
let fontCleanupQueued = false;
export function fontSource(name) { return fontSources.get(name); }
function releaseUnusedFonts() {
  for (const [url, entry] of faces) {
    for (const node of entry.users) {
      if (!node.isConnected || node.style.fontFamily !== entry.name) entry.users.delete(node);
    }
    if (entry.users.size) continue;
    document.fonts.delete(entry.face);
    fontSources.delete(entry.name);
    faces.delete(url);
  }
  if (!faces.size) {
    observer?.disconnect();
    observer = undefined;
  }
}
export function retainClonedFonts(root) {
  if (!faces.size) return;
  for (const node of [root, ...root.querySelectorAll('[style]')]) {
    const url = fontSource(node.style.fontFamily);
    if (url) faces.get(url).users.add(node);
  }
}
export function assetFont(url, node) {
  let entry = faces.get(url);
  if (!entry) {
    const name = 'hy-design-font-' + fontSequence++;
    const face = new FontFace(name, 'url("' + url + '")');
    document.fonts.add(face);
    entry = { name, face, users:new Set() };
    faces.set(url, entry);
    fontSources.set(name, url);
  }
  // Canvases, overlays and image exports can share the same font concurrently.
  entry.users.add(node);
  if (!observer) {
    observer = new MutationObserver(records => {
      if (records.some(record => record.removedNodes.length)) releaseUnusedFonts();
    });
    observer.observe(document, { childList:true, subtree:true });
  }
  if (!fontCleanupQueued) {
    fontCleanupQueued = true;
    queueMicrotask(() => {
      fontCleanupQueued = false;
      releaseUnusedFonts();
    });
  }
  return entry.name;
}
const fonts = ['inherit', 'system-ui', 'serif', 'monospace', 'Arial', 'Microsoft YaHei'];
const colors = ['endColor', 'borderColor', 'shadowColor', 'ink'];
const integer = (min, max) => value => Number.isInteger(value) && value >= min && value <= max;
const percent = integer(0, 100);
const validators = {
  ...Object.fromEntries(colors.map(key => [key, value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)])),
  ...Object.fromEntries(['tl', 'tr', 'br', 'bl', 'radius'].map(key => [key, integer(0, 2000)])),
  borderWidth: integer(0, 100), borderStyle: ['solid', 'dashed', 'dotted'], opacity: percent,
  angle: integer(-360, 360), rotation: integer(-360, 360), shadow: integer(0, 100),
  overflow: ['auto', 'hidden', 'visible', 'scroll'], fill: ['solid', 'gradient', 'image', 'none'],
  font: fonts, lineHeight: integer(50, 400), tracking: integer(-10, 100), italic: [true, false],
  decoration: ['none', 'underline', 'line-through'], cropX: percent, cropY: percent, scale: integer(100, 500),
};
export function validDesign(block) {
  const style = block.design;
  return (style === undefined || style && typeof style === 'object' && !Array.isArray(style) &&
    Object.entries(style).every(([key, value]) => Object.hasOwn(validators, key) &&
      (Array.isArray(validators[key]) ? validators[key].includes(value) : validators[key](value)))) &&
    (block.path === undefined || typeof block.path === 'string' && block.path.length <= 8000 &&
      /^[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE,.+\s-]+$/.test(block.path));
}

const pathDefault = 'M50 4 L64 34 L97 39 L73 62 L79 95 L50 79 L21 95 L27 62 L3 39 L36 34 Z';
export function renderArtwork(content, block) {
  if (block.type === 'richtext') {
    const copy = document.createElement('div');
    copy.className = 'prototype-textbox';
    for (const part of block.text.split(/(\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*]+\*)/g)) {
      const marker = ['**', '__', '~~', '*'].find(token => part.startsWith(token) && part.endsWith(token) && part.length > 2 * token.length);
      if (!marker) { copy.append(part); continue; }
      const element = document.createElement(({ '**': 'strong', '__': 'u', '~~': 's', '*': 'em' })[marker]);
      element.textContent = part.slice(marker.length, -marker.length);
      copy.append(element);
    }
    content.append(copy);
  } else if (['line', 'arrow', 'svg'].includes(block.type)) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', block.title);
    path.setAttribute('d', block.type === 'svg' ? block.path || pathDefault : block.type === 'arrow'
      ? 'M0 50 H98 M89 12 L98 50 L89 88' : 'M0 50 H100');
    if (block.type !== 'svg') {
      path.setAttribute('stroke', 'currentColor');
      path.setAttribute('stroke-width', '2');
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      path.setAttribute('fill', 'none');
    } else path.setAttribute('fill', 'currentColor');
    svg.append(path);
    content.append(svg);
  }
}

export function applyDesign(content, block) {
  const style = block.design ?? {};
  const css = content.style;
  if (Object.hasOwn(artwork, block.type)) content.classList.add('prototype-artwork');
  if (style.fill === 'none') css.background = 'transparent';
  if (style.fill === 'gradient') css.backgroundImage = 'linear-gradient(' + (style.angle ?? 120) + 'deg, var(--block-background, var(--prototype-accent)), ' + (style.endColor ?? '#a6c8ff') + ')';
  if (style.fill === 'image' && block.texture) css.background = 'center / cover url("' + block.texture + '")';
  if (style.borderWidth != null) css.border = style.borderWidth + 'px ' + (style.borderStyle ?? 'solid') + ' ' + (style.borderColor ?? 'var(--prototype-line)');
  if (style.radius != null || ['tl','tr','br','bl'].some(k => style[k] != null)) {
    css.borderRadius = ['tl','tr','br','bl'].map(k => (style[k] ?? style.radius ?? 0) + 'px').join(' ');
  }
  if (style.shadow) css.boxShadow = '0 3px ' + style.shadow + 'px ' + (style.shadowColor ?? '#192438') + '55';
  if (style.opacity != null) css.opacity = String(style.opacity / 100);
  if (style.rotation) css.rotate = style.rotation + 'deg';
  if (style.overflow) css.overflow = style.overflow;
  if (style.ink) css.color = style.ink;
  if (textTypes.includes(block.type)) {
    const copy = content.querySelector('.prototype-textbox');
    const props = block.props ?? {};
    if (props.fontSize) copy.style.fontSize = props.fontSize + 'px';
    if (props.textColor) copy.style.color = props.textColor;
    copy.style.fontWeight = props.bold ? '700' : '400';
    copy.style.textAlign = props.textAlign ?? 'start';
    copy.style.fontFamily = block.fontAsset?assetFont(block.fontAsset, copy):style.font ?? 'inherit';
    copy.style.fontStyle = style.italic ? 'italic' : 'normal';
    copy.style.lineHeight = String((style.lineHeight ?? 145) / 100);
    copy.style.letterSpacing = (style.tracking ?? 0) + 'px';
    copy.style.textDecoration = style.decoration ?? 'none';
  }
  if (block.type === 'image') {
    css.setProperty('--crop-position', (style.cropX ?? 50) + '% ' + (style.cropY ?? 50) + '%');
    css.setProperty('--crop-scale', String((style.scale ?? 100) / 100));
  }
}

export function renderDesignFields(host, { block, control, button, change, report, upload }) {
  const group = document.createElement('details');
  const title = document.createElement('summary');
  title.textContent = '外观与效果';
  group.open = Boolean(block.design);
  group.append(title);
  host.append(group);
  const style = block.design ?? {};
  function field(key, label, value, options, parent = group) {
    const choices = Array.isArray(options) && typeof options[0] === 'string';
    const config = choices ? { options: validators[key].map((choice, i) => [choice, options[i]]) }
      : Array.isArray(options) ? { type: 'number', min: options[0], max: options[1] } : { type: options };
    control(parent, label, 'style-' + key, style[key] ?? value, next => {
      const design = { ...style, [key]: next };
      if (key === 'radius') for (const corner of ['tl','tr','br','bl']) delete design[corner];
      if (key === 'borderColor' || key === 'borderStyle') design.borderWidth ??= 1;
      change({ design, ...(key==='font'&&{fontAsset:undefined}) });
    }, config);
  }
  if (textTypes.includes(block.type)) {
    field('font', '字体', 'inherit', ['跟随主题','系统字体','衬线','等宽','Arial','微软雅黑'], host);
    field('lineHeight', '行高（%）', 145, [50,400], host);
    field('tracking', '字间距', 0, [-10,100], host);
    field('italic', '斜体', false, 'checkbox', host);
    field('decoration', '文本装饰', 'none', ['无','下划线','删除线'], host);
    if (block.type === 'richtext') {
      const hint = document.createElement('small');
      hint.textContent = '局部格式可用 **粗体**、*斜体*、__下划线__、~~删除线~~';
      host.append(hint);
    }
  }
  if (block.type === 'svg') control(host, 'SVG 路径（100 × 100）', 'svg-path', block.path ?? pathDefault, path => {
    if (validDesign({ path })) change({ path }); else report('请输入以 M 开头的 SVG 路径数据');
  }, { multiline: true, max: 8000 });
  if (block.type === 'image') {
    field('cropX', '裁剪中心 X（%）', 50, [0,100], host);
    field('cropY', '裁剪中心 Y（%）', 50, [0,100], host);
    field('scale', '图片缩放（%）', 100, [100,500], host);
  }
  field('fill', '填充', 'solid', ['纯色','渐变','背景图片','透明']);
  if (style.fill === 'gradient') {
    field('endColor', '渐变终点色', '#a6c8ff', 'color');
    field('angle', '渐变角度', 120, [-360,360]);
  }
  if (style.fill === 'image') upload(group, 'texture', '背景图片');
  field('ink', '前景色', '#192438', 'color');
  field('opacity', '不透明度（%）', 100, [0,100]);
  field('rotation', '旋转角度', 0, [-360,360]);
  field('borderWidth', '边框宽度', 0, [0,100]);
  field('borderStyle', '边框样式', 'solid', ['实线','虚线','点线']);
  field('borderColor', '边框颜色', '#192438', 'color');
  field('radius', '统一圆角', 0, [0,2000]);
  for (const [i, key] of ['tl','tr','br','bl'].entries()) field(key, ['左上','右上','右下','左下'][i] + '圆角', style.radius ?? 0, [0,2000]);
  field('shadow', '阴影模糊', 0, [0,100]);
  field('shadowColor', '阴影颜色', '#192438', 'color');
  field('overflow', '内容溢出', 'auto', ['自动','裁剪','可见','滚动']);
  if (block.design) button(group, '重置外观', 'design-reset', () => change({ design: undefined, texture: undefined }));
}
