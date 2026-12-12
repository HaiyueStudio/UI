import { defaultColumns, defaultMetrics, defaultRows, defaultSlides, defaultTabLabels, prototypeLink, prototypeRegions } from './prototype-page.js';
import { validImage } from './prototype-project.js';

export function renderPropertyFields(host, { block, project, pages, locked, change, report, layout }) {
  host.replaceChildren();
  if (!block) return;
  const props = block.props ?? {};
  const set = (key, value) => change({ props: { ...props, [key]: value } });

  function control(parent, label, key, value, apply, { type = 'text', max = 250, options } = {}) {
    const wrapper = document.createElement('label');
    wrapper.textContent = label;
    const field = document.createElement(options ? 'select' : 'input');
    field.dataset.propertyField = key;
    field.disabled = locked;
    if (options) field.replaceChildren(...options.map(([value, label]) => new Option(label, value)));
    else {
      field.type = type;
      if (type === 'number') { field.min = '0'; field.max = String(max); }
      else field.maxLength = max;
    }
    if (type === 'checkbox') field.checked = Boolean(value);
    else field.value = String(value ?? '');
    field.addEventListener('change', () => {
      if (field.disabled) return;
      if (type === 'checkbox') apply(field.checked);
      else if (type === 'number') {
        if (!Number.isFinite(field.valueAsNumber)) { field.value = String(value ?? 0); return; }
        apply(Math.max(0, Math.min(max, Math.round(field.valueAsNumber))));
      } else apply(field.value);
    });
    wrapper.append(field);
    parent.append(wrapper);
    return field;
  }

  function button(parent, label, key, act, disabled = false) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.dataset.propertyField = key;
    element.disabled = locked || disabled;
    element.addEventListener('click', act);
    parent.append(element);
  }

  function list(key, title, items, render, add) {
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = title;
    group.append(legend);
    for (const [index, item] of items.entries()) {
      const line = document.createElement('div');
      line.className = 'prototype-property-row';
      const replace = value => set(key, items.map((entry, position) => position === index ? value : entry));
      render(line, item, index, replace);
      button(line, `删除${title}${index + 1}`, `${key}-remove-${index}`, () => set(key, items.filter((_, i) => i !== index)));
      group.append(line);
    }
    button(group, `新增${title}`, `${key}-add`, () => set(key, [...items, add()]), items.length >= 100);
    host.append(group);
  }

  if (block.type === 'metrics') {
    list('metrics', '指标', props.metrics ?? defaultMetrics, (line, item, index, replace) => {
      control(line, `指标${index + 1}名称`, `metric-label-${index}`, item.label, label => replace({ ...item, label }));
      control(line, `指标${index + 1}数值`, `metric-value-${index}`, item.value, value => replace({ ...item, value }));
    }, () => ({ label: '新指标', value: '0' }));
  }

  if (block.type === 'table') {
    const columns = props.columns ?? defaultColumns;
    const rows = props.rows ?? defaultRows;
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = '表格列';
    group.append(legend);
    for (const [index, column] of columns.entries()) {
      const line = document.createElement('div');
      line.className = 'prototype-property-row';
      control(line, `列${index + 1}标题`, `column-${index}`, column.label, label =>
        set('columns', columns.map((column, i) => i === index ? { label } : column)));
      button(line, `删除列${index + 1}`, `column-remove-${index}`, () => change({ props: {
        ...props, columns: columns.filter((_, i) => i !== index), rows: rows.map(row => row.filter((_, i) => i !== index)),
      } }), columns.length <= 1);
      group.append(line);
    }
    button(group, '新增列', 'column-add', () => set('columns', [...columns, { label: '新列' }]), columns.length >= 100);
    host.append(group);
    list('rows', '数据行', rows, (line, cells, row, replace) => {
      for (const [column, { label }] of columns.entries()) {
        control(line, `第${row + 1}行 ${label}`, `row-${row}-${column}`, cells[column], value =>
          replace(columns.map((_, index) => index === column ? value : cells[index] ?? '')));
      }
    }, () => columns.map(() => ''));
  }

  if (block.type === 'carousel') {
    list('slides', '幻灯片', props.slides ?? defaultSlides(block), (line, slide, index, replace) => {
      for (const [key, label] of [['label', '名称'], ['title', '标题'], ['text', '正文']]) {
        control(line, `幻灯片${index + 1}${label}`, `slide-${key}-${index}`, slide[key], value => replace({ ...slide, [key]: value }));
      }
      control(line, `幻灯片${index + 1}链接`, `slide-link-${index}`, slide.link, value => {
        if (value && !prototypeLink(value)) { report('请输入 http 或 https 链接'); return; }
        replace({ ...slide, link: value });
      }, { max: 512 });
      const image = control(line, `幻灯片${index + 1}图片`, `slide-image-${index}`, '', () => {}, { type: 'file' });
      image.accept = 'image/png,image/jpeg,image/webp,image/gif';
      image.addEventListener('change', () => {
        const file = image.files[0];
        if (!file) return;
        if (file.size > 500_000) { report('图片需小于 500 KB'); return; }
        const reader = new FileReader();
        reader.addEventListener('load', () => {
          if (validImage(reader.result)) replace({ ...slide, image: reader.result });
          else report('请选择 PNG、JPEG、WebP 或 GIF 图片');
        }, { once: true });
        reader.addEventListener('error', () => report('图片读取失败'), { once: true });
        reader.readAsDataURL(file);
      });
      if (slide.image) button(line, `移除幻灯片${index + 1}图片`, `slide-clear-${index}`, () => replace({ ...slide, image: undefined }));
    }, () => ({ label: '新幻灯片', title: '', text: '' }));
  }

  if (block.type === 'tabs') {
    for (const [index, label] of (props.tabLabels ?? defaultTabLabels).entries()) {
      control(host, `标签${index + 1}名称`, `tab-label-${index}`, label,
        value => set('tabLabels', (props.tabLabels ?? defaultTabLabels).map((label, position) => position === index ? value : label)), { max: 80 });
    }
  }

  if (prototypeRegions(block).length) {
    control(host, '容器内边距', 'padding', props.padding ?? 0, value => set('padding', value), { type: 'number', max: Math.max(80, props.padding ?? 0) });
    control(host, '子板块间距', 'gap', props.gap ?? 8, value => set('gap', value), { type: 'number', max: 80 });
    button(host, '纵向重排子板块', 'layout', layout);
  }
  if (block.parentId) {
    control(host, '填充容器宽度', 'fill-width', props.fillWidth, value => set('fillWidth', value), { type: 'checkbox' });
    control(host, '填充容器高度', 'fill-height', props.fillHeight, value => set('fillHeight', value), { type: 'checkbox' });
  }

  if (block.type === 'image') {
    const label = document.createElement('label');
    label.textContent = '图片文件';
    const file = document.createElement('input');
    file.type = 'file';
    file.accept = 'image/png,image/jpeg,image/webp,image/gif,image/avif';
    file.disabled = locked;
    label.append(file);
    host.append(label);
    file.addEventListener('change', () => {
      const image = file.files[0];
      if (!image) return;
      file.value = '';
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        if (validImage(reader.result, Infinity)) change({ source: reader.result });
        else report('图片格式不支持');
      }, { once: true });
      reader.addEventListener('error', () => report('图片读取失败'), { once: true });
      reader.readAsDataURL(image);
    });
    if (block.source) button(host, '移除图片', 'image-clear', () => change({ source: undefined }));
  }

  if (block.type === 'button' || block.type === 'hotspot') {
    const action = block.action;
    const targets = project.blocks.filter(item => item.type === 'tabs').flatMap(item => prototypeRegions(item).map(([region, label]) =>
      [`${item.id}/${region}`, `${item.title} / ${label}`]));
    function configure(type) {
      const label = action?.label || block.text.slice(0, 80) || block.title;
      if (type === 'page') change({ action: { type, label, page: pages.find(page => page.id !== project.id)?.id ?? project.id } });
      else if (type === 'dialog') change({ action: { type, label, title: '提示', text: '' } });
      else if (type === 'back') change({ action: { type, label } });
      else if (type === 'tab' && targets.length) {
        const [target, region] = targets[0][0].split('/');
        change({ action: { type, label, target: Number(target), region } });
      } else if (type === 'tab') report('请先添加标签页容器');
      else change({ action: undefined });
    }
    control(host, '点击动作', 'action', action?.type ?? '', configure, { options: [
      ['', '无'], ['page', '跳转页面'], ['back', '返回上一页'], ['dialog', '打开弹窗'], ['tab', '切换标签'],
    ] });
    if (!action) return;
    control(host, '按钮文案', 'action-label', action.label, label => change({ action: { ...action, label } }), { max: 80 });
    if (action.type === 'page') control(host, '目标页面', 'action-page', action.page,
      page => change({ action: { ...action, page: Number(page) } }), { options: pages.map(page => [page.id, page.title]) });
    if (action.type === 'dialog') {
      control(host, '弹窗标题', 'dialog-title', action.title, title => change({ action: { ...action, title } }), { max: 80 });
      control(host, '弹窗内容', 'dialog-text', action.text, text => change({ action: { ...action, text } }), { max: 500 });
    }
    if (action.type === 'tab') control(host, '目标标签', 'action-tab', `${action.target}/${action.region}`, value => {
      const [target, region] = value.split('/');
      change({ action: { ...action, target: Number(target), region } });
    }, { options: targets });
  }
}
