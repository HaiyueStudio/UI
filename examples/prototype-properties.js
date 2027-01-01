import { eventFields } from './prototype-actions.js';
import { motionFields } from './prototype-motion.js';
import { renderTokenFields } from './prototype-tokens.js';
import { geometryControls } from './prototype-geometry.js';
import { renderDesignFields, textTypes } from './prototype-design.js';
import { renderCompositionFields } from './prototype-containers.js';
import { HY_ICON_NAMES } from '../dist/icon.js';
import { widgets, validWidgetValue } from './prototype-widgets.js';
import { defaultColumns, defaultMetrics, defaultRows, defaultSlides, prototypeLink, prototypeRegions } from './prototype-page.js';
import { validImage } from './prototype-project.js';
import { renderLayoutFields } from './prototype-layout-controls.js';

import { pageLabel, reusableSource } from './prototype-presentation.js';

const instanceMembers = new WeakMap();

export function renderPropertyFields(host, { block, widget, project, pages, library, data, theme, device, parentMode, flowItem, locked, change, report, layout, locate, detach }) {
  host.replaceChildren();
  if (!block) return;
  const props = block.props ?? {};
  const set = (key, value) => change({ props: { ...props, [key]: value } });

  function control(parent, label, key, value, apply, { type = 'text', min = 0, max = 250, options, multiline, decimal } = {}) {
    const wrapper = document.createElement('label');
    wrapper.textContent = label;
    const field = document.createElement(options ? 'select' : multiline ? 'textarea' : 'input');
    field.dataset.propertyField = key;
    field.disabled = locked;
    if (options) field.replaceChildren(...options.map(([value, label]) => new Option(label, value)));
    else {
      if (multiline) field.rows = 5;
      else field.type = type;
      if (decimal) field.step = 'any';
      if (type === 'number') { field.min = String(min); field.max = String(max); }
      else field.maxLength = max;
    }
    if (type === 'checkbox') field.checked = Boolean(value);
    else field.value = String(value ?? '');
    field.addEventListener('change', () => {
      if (field.disabled) return;
      if (type === 'checkbox') apply(field.checked);
      else if (type === 'number') {
        if (!Number.isFinite(field.valueAsNumber)) { field.value = String(value ?? 0); return; }
        apply(Math.max(min, Math.min(max, decimal ? field.valueAsNumber : Math.round(field.valueAsNumber))));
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

  const pageOptions = pages.filter(page => !page.overlay).map(page => [String(page.id), page.title]);
  function destinationOptions(options, value) {
    return value && !options.some(([id]) => id === String(value))
      ? [...options, [String(value), '目标已失效']] : options;
  }

  renderCompositionFields(host, { block, project, change, control, button, report });
  if (widget) {
    const settings = props.widget ?? {};
    const preset = widgets.get(block.type);
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = preset.tag;
    group.append(legend);
    for (const field of preset.fields) {
      const { key, label, fallback, multiline } = field;
      const choices = block.type === 'icon' && key === 'name' ? HY_ICON_NAMES : field.choices;
      const options = choices ? choices.map(value => [value, value]) : undefined;
      const numeric = !options && typeof fallback === 'number';
      const type = numeric ? 'number' : typeof fallback === 'boolean' ? 'checkbox' : 'text';
      const value = settings[key] ?? field.read(widget);
      const input = control(group, label, 'widget-' + key, value, next => {
        const error = !validWidgetValue(field, next) ? field.parseOptions?.(next).error ?? '属性值无效' : field.validate && field.write(widget, next);
        if (error) {
          report(error);
          input.setCustomValidity(error);
          input.reportValidity();
          return;
        }
        set('widget', { ...settings, [key]: next });
      }, { type, options, multiline, decimal: numeric, min: -48000, max: numeric ? 48000 : multiline ? 16000 : 500 });
      input.addEventListener('input', () => input.setCustomValidity(''));
    }
    if (Object.keys(settings).length) button(group, '恢复组件默认值', 'widget-reset', () => set('widget', undefined));
    if (preset.fields.length) host.append(group);
  }
  function upload(parent, key, name) {
    const label = document.createElement('label');
    label.textContent = name;
    const file = document.createElement('input');
    file.type = 'file';
    file.accept = 'image/png,image/jpeg,image/webp,image/gif,image/avif';
    file.disabled = locked;
    label.append(file);
    parent.append(label);
    file.addEventListener('change', () => {
      const image = file.files[0];
      if (!image) return;
      file.value = '';
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        if (validImage(reader.result, Infinity)) change({ [key]: reader.result });
        else report('图片格式不支持');
      }, { once: true });
      reader.addEventListener('error', () => report('图片读取失败'), { once: true });
      reader.readAsDataURL(image);
    });
    if (block[key]) button(parent, '移除图片', key === 'source' ? 'image-clear' : 'texture-clear', () => change({ [key]: undefined }));
  }
  geometryControls(host, { block, container: prototypeRegions(block).length > 0, flowItem, change, control });
  renderTokenFields(host,{block,theme,control,change});
  renderDesignFields(host, { block, control, button, change, report, upload });
  if (textTypes.includes(block.type)) {
    control(host, '字号（px）', 'font-size', props.fontSize ?? theme?.fontSize ?? 13,
      value => set('fontSize', value), { type: 'number', min: 8, max: 200 });
    control(host, '文字颜色', 'text-color', props.textColor ?? theme?.ink ?? '#192438',
      value => set('textColor', value), { type: 'color' });
    control(host, '加粗', 'bold', props.bold, value => set('bold', value), { type: 'checkbox' });
    control(host, '文字对齐', 'text-align', props.textAlign ?? 'start', value => set('textAlign', value),
      { options: [['start', '左对齐'], ['center', '居中'], ['end', '右对齐']] });
  }
  if (block.type === 'grid-item') control(host, '跨列数', 'span', props.span ?? 1,
    value => set('span', value), { type: 'number', min: 1, max: 12 });
  if (block.type === 'layout') control(host, '侧栏宽度', 'aside-width', props.asideWidth ?? 144,
    value => set('asideWidth', value), { type: 'number', min: 48, max: 1024 });

  if (block.type === 'instance') {
    const entry = library?.find(item => item.id === block.ref);
    const exposed=key=>!entry?.expose || entry.expose.includes(key);
    const options = (library ?? []).map(item => [String(item.id), item.name]);
    if (entry?.family) control(host,'切换变体 · '+entry.family,'instance-variant',block.ref,
      ref=>change({ref:Number(ref),overrides:undefined}),
      {options:library.filter(e=>e.family===entry.family).map(e=>[String(e.id),e.name])});
    control(host, '引用母版', 'instance-ref', block.ref,
      ref => change({ ref: Number(ref), overrides: undefined }), { options: destinationOptions(options, block.ref) });
    const source = reusableSource(pages, entry);
    if (!source || source.root.type==='instance') {
      const warning = document.createElement('p');
      warning.textContent = '母版来源不可用，请重新选择母版。';
      host.append(warning);
      return;
    }
    button(host, '定位母版', 'instance-source', () => locate(entry.page, entry.block));
    button(host,'解除实例关联','instance-detach',detach);
    if (block.overrides) button(host,'清除全部覆盖','instance-clear',()=>change({overrides:undefined}));
    const optionsHost = document.createElement('div');
    const memberId = instanceMembers.get(block);
    const member = source.blocks.find(item => item.id === memberId) ?? source.root;
    function renderOverrides(item) {
      instanceMembers.set(block, item.id);
      optionsHost.replaceChildren();
      const overrides = block.overrides ?? {};
      const current = overrides[item.id] ?? {};
      function modify(next) {
        const copy = { ...overrides };
        if (Object.keys(next).length) copy[item.id] = next;
        else delete copy[item.id];
        change({ overrides: Object.keys(copy).length ? copy : undefined });
      }
      for (const [key, title, max] of [['title', '标题覆盖', 80], ['text', '正文覆盖', 250]]) {
        if (!exposed(key)) continue;
        const input = control(optionsHost, title, 'instance-' + key, current[key] ?? '', value => {
          const next = { ...current };
          if (value) next[key] = value;
          else delete next[key];
          modify(next);
        }, { max });
        input.placeholder = item[key];
      }
      if (exposed('background')) control(optionsHost,'背景覆盖','instance-background',current.background??item.background??'#ffffff',
        background=>modify({...current,background}),{type:'color'});
      if (exposed('source') && item.type==='image') {
        const file=control(optionsHost,'替换图片','instance-image','',()=>{},{type:'file'});
        file.accept='image/png,image/jpeg,image/webp,image/gif,image/avif';
        file.onchange=()=>{
          if (!file.files[0]) return;
          const reader=new FileReader();
          reader.onload=()=>validImage(reader.result,Infinity)?modify({...current,source:reader.result}):report('图片格式不支持');
          reader.readAsDataURL(file.files[0]);
        };
      }
      if (exposed('ref') && item!==source.root && !source.blocks.some(child=>child.parentId===item.id)) {
        control(optionsHost,'内容插槽 · 替换子组件','instance-slot',current.ref??'',value=>{
          const next={...current};
          if (value) next.ref=Number(value);else delete next.ref;
          modify(next);
        },{options:[['','使用原组件'],...options]});
      }
      if (exposed('widget') && !item.props?.compose) for (const field of widgets.get(item.type)?.fields??[]) {
        const {key,label,fallback,multiline}=field;
        const names=item.type==='icon'&&key==='name'?HY_ICON_NAMES:field.choices;
        const type=typeof fallback==='number'?'number':typeof fallback==='boolean'?'checkbox':'text';
        control(optionsHost,label+'覆盖','instance-widget-'+key,current.widget?.[key]??item.props?.widget?.[key]??fallback,value=>{
          if (!validWidgetValue(field,value)) return report(field.parseOptions?.(value).error ?? '组件属性值无效');
          modify({...current,widgetType:item.type,widget:{...current.widget,[key]:value}});
        },{type,multiline,decimal:type==='number',min:-48000,max:type==='number'?48000:multiline?16000:500,options:names?.map(name=>[name,name])});
      }
      if (exposed('binding') && ['input', 'table', 'metrics', 'data-filter', 'data-list', 'data-form'].includes(item.type)) {
        const binding = current.binding === null ? undefined : current.binding ?? item.binding;
        renderDataBindingFields(optionsHost, { block: { ...item, binding }, data, pages, control,
          change: ({ binding }) => modify({ ...current, binding: binding ?? null }) });
      }
      if (Object.keys(current).length) button(optionsHost, '恢复母版设置', 'instance-reset', () => modify({}));
    }
    control(host, '实例成员', 'instance-member', member.id, id => renderOverrides(source.blocks.find(item => item.id === Number(id))), {
      options: source.blocks.map(item => [item.id, item.title + ' · #' + item.id]),
    });
    host.append(optionsHost);
    renderOverrides(member);
  }

  const container = prototypeRegions(block).length > 0 && block.type !== 'group';
  if (container || parentMode !== 'free' || flowItem || device !== 'desktop') {
    renderLayoutFields(host, { item: block, device, spacing: theme?.spacing, container, parentMode, control, button, change });
  }
  eventFields(host,{block,project,pages,data,control,button,change});
  motionFields(host,{item:block,control,change});
  renderDataBindingFields(host, { block, data, pages, control, change });

  if (block.type === 'metrics' && !block.binding?.source) {
    list('metrics', '指标', props.metrics ?? defaultMetrics, (line, item, index, replace) => {
      control(line, `指标${index + 1}名称`, `metric-label-${index}`, item.label, label => replace({ ...item, label }));
      control(line, `指标${index + 1}数值`, `metric-value-${index}`, item.value, value => replace({ ...item, value }));
    }, () => ({ label: '新指标', value: '0' }));
  }

  if (block.type === 'table' && !block.binding?.source) {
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

  if (block.type === 'carousel' && !props.compose) {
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

  if (prototypeRegions(block).length && !block.layout && !block.breakpoints?.[device]?.layout) {
    control(host, '容器内边距', 'padding', props.padding ?? 0, value => set('padding', value), { type: 'number', max: Math.max(80, props.padding ?? 0) });
    control(host, '子板块间距', 'gap', props.gap ?? theme?.spacing ?? 8, value => set('gap', value), { type: 'number', max: 80 });
    button(host, '纵向重排子板块', 'layout', layout);
  }
  if (block.parentId) {
    control(host, '填充容器宽度', 'fill-width', props.fillWidth, value => set('fillWidth', value), { type: 'checkbox' });
    control(host, '填充容器高度', 'fill-height', props.fillHeight, value => set('fillHeight', value), { type: 'checkbox' });
  }

  if (block.type === 'image') {
    control(host, '图片填充', 'fit', props.fit ?? 'contain', fit => set('fit', fit),
      { options: [['contain', '完整显示'], ['cover', '裁切填满'], ['fill', '拉伸'], ['none', '原始尺寸'], ['scale-down', '缩小适应']] });
    control(host, '点击预览', 'preview', props.preview, value => set('preview', value), { type: 'checkbox' });
    upload(host, 'source', '图片文件');
  }

  if (block.type === 'data-form') {
    const submit = block.submit ?? {};
    control(host, '提交后关闭弹层', 'submit-close', submit.close,
      close => change({ submit: { ...submit, close } }), { type: 'checkbox' });
    control(host, '提交后跳转页面', 'submit-page', submit.page ?? '',
      page => change({ submit: { ...submit, page: page ? Number(page) : undefined } }), {
        options: [['', '留在当前位置'], ...destinationOptions(pageOptions, submit.page)],
      });
  }

  if (['button', 'hotspot', 'transparent'].includes(block.type)) {
    const action = block.action;
    const overlayOptions = pages.filter(page => page.overlay).map(page => [String(page.id), pageLabel(page)]);
    const targets = project.blocks.filter(item => item.type === 'tabs').flatMap(item => prototypeRegions(item).map(([region, label]) =>
      [`${item.id}/${region}`, `${item.title} / ${label}`]));
    function configure(type) {
      const label = action?.label || block.text.slice(0, 80) || block.title;
      if (type === 'page') change({ action: { type, label, page: Number((pageOptions.find(([id]) => Number(id) !== project.id) ?? pageOptions[0])[0]) } });
      else if (type === 'overlay' && overlayOptions.length) change({ action: { type, label, page: Number(overlayOptions[0][0]) } });
      else if (type === 'overlay') {
        report('请先新建画布，在画布类型中选择弹层');
        actionControl.value = action?.type ?? '';
      }
      else if (type === 'dialog') change({ action: { type, label, title: '提示', text: '' } });
      else if (type === 'back') change({ action: { type, label } });
      else if (type === 'tab' && targets.length) {
        const [target, region] = targets[0][0].split('/');
        change({ action: { type, label, target: Number(target), region } });
      } else if (type === 'tab') report('请先添加标签页容器');
      else change({ action: undefined });
    }
    const actionControl = control(host, '点击动作', 'action', action?.type ?? '', configure, { options: [
      ['', '无'], ['page', '跳转页面'], ['back', '返回上一页'], ['dialog', '打开文本弹窗'], ['overlay', '打开弹层画布'], ['tab', '切换标签'],
    ] });
    if (!action) return;
    control(host, '按钮文案', 'action-label', action.label, label => change({ action: { ...action, label } }), { max: 80 });
    if (action.type === 'page' || action.type === 'overlay') {
      const overlay = action.type === 'overlay';
      control(host, overlay ? '目标弹层' : '目标页面', 'action-page', action.page,
        page => change({ action: { ...action, page: Number(page) } }),
        { options: destinationOptions(overlay ? overlayOptions : pageOptions, action.page) });
    }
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

function renderDataBindingFields(host, { block, data, pages, control, change }) {
  const type = block.type;
  if (!['input', 'table', 'metrics', 'data-filter', 'data-list', 'data-form'].includes(type)) return;
  const group = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = '数据绑定';
  group.append(legend);
  host.append(group);
  const binding = block.binding ?? {};
  const variableOptions = Object.keys(data?.variables ?? {}).map(key => [key, key]);
  const sourceOptions = Object.keys(data?.sources ?? {}).map(key => [key, key]);
  const fieldOptions = (data?.sources?.[binding.source]?.columns ?? []).map(column => [column.key, column.label]);

  function field(label, key, options, empty = '未绑定') {
    const previous = binding[key];
    const choices = previous && !options.some(([key]) => key === String(previous))
      ? [...options, [String(previous), `已缺失 · ${previous}`]] : options;
    control(group, label, 'binding-' + key, previous ?? '', value => {
      const next = { ...binding };
      if (value === '') delete next[key];
      else next[key] = key === 'detailPage' ? Number(value) : value;
      if (key === 'source' && !data?.sources?.[value]?.columns.some(column => column.key === next.filterField)) delete next.filterField;
      if (key === 'source' && !value) { change({ binding: undefined }); return; }
      if (!next.filterField) delete next.filterVariable;
      change({ binding: Object.keys(next).length ? next : undefined });
    }, { options: [['', empty], ...choices] });
  }

  if (type === 'input') { field('输入变量', 'variable', variableOptions); return; }
  field('本地数据源', 'source', sourceOptions);
  if (!binding.source) return;
  if (type === 'data-filter') {
    field('筛选字段', 'filterField', fieldOptions);
    field('写入变量', 'variable', variableOptions);
    return;
  }
  if (type === 'data-form') { field('记录 ID 变量', 'selectionVariable', variableOptions); return; }
  field('搜索变量', 'searchVariable', variableOptions);
  field('筛选字段', 'filterField', fieldOptions);
  if (binding.filterField) field('筛选值变量', 'filterVariable', variableOptions);
  if (type !== 'metrics') {
    field('记录 ID 变量', 'selectionVariable', variableOptions);
    field('详情页面', 'detailPage', pages.filter(page => !page.overlay).map(page => [String(page.id), page.title]));
  }
}
