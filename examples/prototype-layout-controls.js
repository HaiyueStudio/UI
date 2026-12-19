import { distributions, validTracks, effectiveItem, effectiveLayout, itemSizeModes, layoutAlignments, layoutModes, prototypeDevices } from './prototype-layout.js';

export function renderLayoutFields(host, { item, device, spacing, page = false, container = false, parentMode, control, button, change }) {
  const group = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = page ? prototypeDevices[device].label + '页面布局' : prototypeDevices[device].label + '布局与尺寸';
  group.append(legend);
  host.append(group);
  const override = device === 'desktop' ? undefined : item.breakpoints?.[device];
  const responsive = device !== 'desktop';
  const layout = effectiveLayout(item, device, spacing);
  const size = page ? null : effectiveItem(item, device);

  function set(key, value) {
    if (!responsive) { change({ [key]: value }); return; }
    const next = { ...override, [key]: value };
    if (value === undefined || (value && typeof value === 'object' && !Object.keys(value).length)) delete next[key];
    const breakpoints = { ...item.breakpoints, [device]: next };
    if (!Object.keys(next).length) delete breakpoints[device];
    change({ breakpoints: Object.keys(breakpoints).length ? breakpoints : undefined });
  }

  function setting(key, property, value) {
    const original = responsive ? override?.[key] : item[key];
    const updated = { ...original, [property]: value };
    if (value === '') delete updated[property];
    set(key, Object.keys(updated).length ? updated : undefined);
  }

  function choice(label, key, property, value, options) {
    control(group, label, property, responsive ? override?.[key]?.[property] ?? '' : value,
      next => setting(key, property, next), { options: responsive ? [['', '继承桌面'], ...options] : options });
  }

  function number(label, key, property, value, max, min = 0) {
    control(group, label, property, value, next => setting(key, property, next), { type: 'number', min, max });
  }

  if (container) {
    choice('布局方式', 'layout', 'mode', layout.mode, layoutModes);
    if (layout.mode !== 'free') {
      choice('子板块对齐', 'layout', 'align', layout.align, layoutAlignments);
      number('布局间距', 'layout', 'gap', layout.gap, 160);
      number('布局内边距', 'layout', 'padding', layout.padding, 240);
      choice('主轴分布', 'layout', 'justify', layout.justify, distributions);
      if (layout.mode !== 'grid') choice('自动换行', 'layout', 'wrap', layout.wrap, [['nowrap', '不换行'], ['wrap', '换行']]);
      for (const [key, label] of [['rowGap', '行间距'], ['columnGap', '列间距'], ['paddingTop', '上内边距'], ['paddingRight', '右内边距'], ['paddingBottom', '下内边距'], ['paddingLeft', '左内边距']]) {
        number(label, 'layout', key, layout[key] ?? (key.endsWith('Gap') ? layout.gap : layout.padding), 240);
      }
      if (layout.mode === 'grid') {
        number('网格列数', 'layout', 'columns', layout.columns, 12, 1);
        for (const [key, label] of [['tracks', '列轨道'], ['rows', '行轨道']]) {
          const field = control(group, label, key, layout[key] ?? '', value => {
            if (!validTracks(value)) { field.setCustomValidity('请填写最多 12 个 px、fr 或 auto 轨道'); field.reportValidity(); return; }
            setting('layout', key, value.trim());
          }, { max: 160 });
          field.placeholder = '如 120px 1fr auto';
          field.addEventListener('input', () => field.setCustomValidity(''));
        }
      }
    }
  }
  if (!page) {
    if (parentMode && parentMode !== 'free') {
      control(group, '脱离自动布局', 'absolute', size.absolute, value => setting('size', 'absolute', value), { type: 'checkbox' });
      if (parentMode === 'grid' && !size.absolute) {
        number('起始列（0 自动）', 'size', 'gridColumn', size.gridColumn ?? 0, 12);
        number('起始行（0 自动）', 'size', 'gridRow', size.gridRow ?? 0, 500);
        if (item.type !== 'grid-item') number('跨列数', 'size', 'columnSpan', size.columnSpan ?? 1, 12, 1);
        number('跨行数', 'size', 'rowSpan', size.rowSpan ?? 1, 500, 1);
      }
    }
    choice('宽度模式', 'size', 'widthMode', size.widthMode, itemSizeModes);
    choice('高度模式', 'size', 'heightMode', size.heightMode, itemSizeModes);
    if (size.widthMode === 'fixed') number('固定宽度', 'size', 'width', size.width, 4096, 1);
    if (size.heightMode === 'fixed') number('固定高度', 'size', 'height', size.height, 48000, 1);
    number('最小宽度', 'size', 'minWidth', size.minWidth, 4096);
    number('最小高度', 'size', 'minHeight', size.minHeight, 48000);
    number('最大宽度（0 不限）', 'size', 'maxWidth', size.maxWidth ?? 0, 4096);
    number('最大高度（0 不限）', 'size', 'maxHeight', size.maxHeight ?? 0, 48000);
    if (responsive) control(group, '设备可见性', 'visibility', override?.hidden === undefined ? '' : override.hidden ? 'hide' : 'show',
      value => set('hidden', value === '' ? undefined : value === 'hide'),
      { options: [['', '继承桌面'], ['show', '显示'], ['hide', '隐藏']] });
  }
  if (override) button(group, '清除此设备的覆盖', 'breakpoint-reset', () => {
    const breakpoints = { ...item.breakpoints };
    delete breakpoints[device];
    change({ breakpoints: Object.keys(breakpoints).length ? breakpoints : undefined });
  });
}
