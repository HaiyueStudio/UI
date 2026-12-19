export const prototypeDevices = {
  desktop: { label: '桌面' },
  tablet: { label: '平板', width: 768 },
  mobile: { label: '手机', width: 390 },
};

export const layoutModes = [['free', '自由布局'], ['row', '横向'], ['column', '纵向'], ['grid', '网格']];
export const layoutAlignments = [['stretch', '拉伸'], ['start', '起始对齐'], ['center', '居中'], ['end', '末端对齐']];
export const itemSizeModes = [['fixed', '固定'], ['fill', '填满'], ['hug', '适应内容']];
export const distributions = [['start', '起始'], ['center', '居中'], ['end', '末端'], ['space-between', '两端分布'], ['space-around', '环绕分布'], ['space-evenly', '等距分布']];
export const isFlow = (item, layout, device) => layout.mode !== 'free' && !effectiveItem(item, device).absolute;
export function validTracks(text) {
  return typeof text === 'string' && text.length <= 160 && (!text || (text.trim().split(/\s+/).length <= 12 &&
    text.trim().split(/\s+/).every(value => /^(?:auto|\d{1,4}(?:\.\d{1,3})?(?:px|fr))$/.test(value))));
}
const defaultLayout = { mode: 'free', justify: 'start', wrap: 'nowrap', gap: 8, padding: 0, columns: 2, align: 'stretch' };

export function prototypeDevice(width) {
  return width < 600 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
}

export function prototypeBoardWidth(page, device) {
  const width = prototypeDevices[device]?.width ?? page.width;
  return page.overlay ? Math.min(page.width, width) : width;
}

export function effectiveLayout(item, device, spacing = defaultLayout.gap) {
  return { ...defaultLayout, gap: item.props?.gap ?? spacing, padding: item.props?.padding ?? 0,
    ...item.layout, ...item.breakpoints?.[device]?.layout };
}

export function effectiveItem(item, device) {
  const override = item.breakpoints?.[device];
  return { width: item.width, height: item.height, hidden: Boolean(item.hidden),
    widthMode: 'fill', heightMode: 'fixed', minWidth: 0, minHeight: 0, ...item.size, ...override?.size,
    ...(override?.hidden === undefined ? {} : { hidden: override.hidden }) };
}

export function usesResponsiveLayout(page) {
  return Boolean(page.layout || page.breakpoints || page.blocks.some(item => item.layout || item.breakpoints || item.size));
}

export function applyPrototypeLayout(element, layout) {
  element.dataset.layout = layout.mode;
  const flow = layout.mode !== 'free';
  element.style.justifyContent = flow ? layout.justify : '';
  element.style.flexWrap = flow ? layout.wrap : '';
  element.style.rowGap = flow && layout.rowGap != null ? layout.rowGap + 'px' : '';
  element.style.columnGap = flow && layout.columnGap != null ? layout.columnGap + 'px' : '';
  element.style.padding = flow ? ['Top', 'Right', 'Bottom', 'Left'].map(side => (layout['padding' + side] ?? layout.padding) + 'px').join(' ') : '';
  element.style.gridTemplateColumns = layout.mode === 'grid' ? layout.tracks ?? '' : '';
  element.style.gridTemplateRows = layout.mode === 'grid' ? layout.rows ?? '' : '';
  element.style.setProperty('--prototype-gap', `${layout.gap}px`);
  element.style.setProperty('--prototype-padding', `${layout.padding}px`);
  element.style.setProperty('--prototype-columns', String(layout.columns));
  element.style.setProperty('--prototype-align', layout.align);
}

export function applyPrototypeItemLayout(element, item, layout, device) {
  const size = effectiveItem(item, device);
  const flow = isFlow(item, layout, device);
  element.toggleAttribute('data-flow-item', flow);
  element.style.maxWidth = flow && size.maxWidth ? size.maxWidth + 'px' : '';
  element.style.maxHeight = flow && size.maxHeight ? size.maxHeight + 'px' : '';
  element.dataset.widthMode = size.widthMode;
  element.dataset.heightMode = size.heightMode;
  element.style.setProperty('--prototype-item-width', `${size.width}px`);
  element.style.setProperty('--prototype-item-height', `${size.height}px`);
  element.style.setProperty('--prototype-item-min-width', `${size.minWidth}px`);
  element.style.setProperty('--prototype-item-min-height', `${size.minHeight}px`);
  const grid = flow && layout.mode === 'grid';
  const columns = layout.tracks?.trim() ? layout.tracks.trim().split(/\s+/).length : layout.columns;
  const start = Math.min(columns, size.gridColumn || 1);
  const span = Math.min(columns - start + 1, size.columnSpan ?? item.props?.span ?? 1);
  element.style.gridColumn = grid ? (size.gridColumn ? start : 'auto') + ' / span ' + span : '';
  element.style.gridRow = grid ? (size.gridRow || 'auto') + ' / span ' + (size.rowSpan || 1) : '';
  element.hidden = size.hidden;
}

const object = value => value && typeof value === 'object' && !Array.isArray(value);
const inRange = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const layoutValidators = {
  justify: value => distributions.some(([key]) => key === value),
  wrap: value => ['wrap', 'nowrap'].includes(value),
  tracks: validTracks, rows: validTracks,
  ...Object.fromEntries(['paddingLeft','paddingTop','paddingRight','paddingBottom','rowGap','columnGap'].map(key => [key, value => inRange(value, 0, 240)])),
  mode: value => layoutModes.some(([mode]) => value === mode),
  align: value => layoutAlignments.some(([align]) => value === align),
  gap: value => inRange(value, 0, 160),
  padding: value => inRange(value, 0, 240),
  columns: value => inRange(value, 1, 12),
};
const sizeMode = value => itemSizeModes.some(([mode]) => value === mode);
const sizeValidators = {
  absolute: value => typeof value === 'boolean',
  maxWidth: value => inRange(value, 0, 4096), maxHeight: value => inRange(value, 0, 48000),
  gridColumn: value => inRange(value, 0, 12), gridRow: value => inRange(value, 0, 500),
  columnSpan: value => inRange(value, 1, 12), rowSpan: value => inRange(value, 1, 500),
  width: value => inRange(value, 1, 4096),
  height: value => inRange(value, 1, 48000),
  minWidth: value => inRange(value, 0, 4096),
  minHeight: value => inRange(value, 0, 48000),
  widthMode: sizeMode, heightMode: sizeMode,
};
function validFields(record, validators) {
  return object(record) && Object.entries(record).every(([key, value]) =>
    Object.hasOwn(validators, key) && validators[key](value));
}

export function validResponsiveLayout(item, page = false) {
  const validators = { layout: value => validFields(value, layoutValidators) };
  if (!page) {
    validators.size = value => validFields(value, sizeValidators);
    validators.hidden = value => typeof value === 'boolean';
  }
  return (item.layout === undefined || validators.layout(item.layout)) &&
    (item.size === undefined || (!page && validators.size(item.size))) &&
    (item.breakpoints === undefined || object(item.breakpoints) &&
      Object.entries(item.breakpoints).every(([device, override]) =>
        (device === 'tablet' || device === 'mobile') && validFields(override, validators)));
}
