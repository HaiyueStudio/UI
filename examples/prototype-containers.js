export const compositions = {
  form: ['表单内容', 'column'], 'form-item': ['输入控件', 'column'],
  'button-group': ['按钮', 'row'], 'hy-header': ['页头', 'row'],
  carousel: ['幻灯片', 'free'], collapse: ['折叠面板', 'column'], masonry: ['瀑布流卡片', 'column'],
  'cell-group': ['单元格', 'column'], 'safe-area': ['安全区内容', 'column'],
  'config-provider': ['配置范围', 'column'], watermark: ['水印内容', 'free'],
};
export const panelKinds = ['tabs', 'splitter', 'carousel', 'collapse', 'masonry'];
export const panelMinimum = type => type === 'splitter' ? 2 : 1;
export const validPanelKey = key => typeof key === 'string' && /^(first|second|middle|last|panel-[1-9]\d{0,8})$/.test(key);

export function panels(item) {
  if (item.props?.panels) return item.props.panels;
  if (item.type === 'splitter') return [['first', '左面板'], ['middle', '中面板'], ['last', '右面板']];
  const labels = item.type === 'tabs' ? ['标签一', '标签二'] : [compositions[item.type][0] + ' 1', compositions[item.type][0] + ' 2'];
  return ['first', 'second'].map((key, index) => [key, item.props?.tabLabels?.[index] || labels[index]]);
}

export function composedRegions(item) {
  if (item.type === 'tabs' || item.type === 'splitter') return panels(item);
  if (!item.props?.compose || !Object.hasOwn(compositions, item.type)) return;
  if (panelKinds.includes(item.type)) return panels(item);
  if (item.type === 'hy-header') return [['brand', '品牌'], ['navigation', '导航'], ['actions', '操作'], ['body', '内容']];
  return [['body', compositions[item.type][0]]];
}

export function validPanels(item) {
  const { compose, panels: list } = item.props ?? {};
  if (compose !== undefined && (typeof compose !== 'boolean' || !Object.hasOwn(compositions, item.type))) return false;
  if (list === undefined) return true;
  return panelKinds.includes(item.type) && Array.isArray(list) && list.length >= panelMinimum(item.type) && list.length <= 32 &&
    list.every(pair => Array.isArray(pair) && pair.length === 2 && validPanelKey(pair[0]) && typeof pair[1] === 'string' && pair[1].length <= 80) &&
    new Set(list.map(([key]) => key)).size === list.length;
}

export function acceptsChild(parent, child) {
  if (!parent?.props?.compose) return true;
  if (parent.type === 'button-group') return child.type === 'button';
  if (parent.type === 'form') return child.type !== 'form';
  if (parent.type === 'form-item') return !['form', 'form-item'].includes(child.type);
  return true;
}

export function configureComposition(component, item, regions, editing) {
  if (item.type === 'form-item') {
    component.label = item.title;
    component.name = 'field-' + item.id;
  }
  if (item.type === 'form') component.layout = 'vertical';
  if (item.type === 'cell-group') component.heading = item.title;
  if (item.type === 'watermark') component.content = item.title;
  if (item.type === 'carousel') component.draggable = !editing;
  if (item.type === 'masonry') component.columns = item.props.columnsCount ?? 2;
  if (item.type === 'collapse') {
    component.items = regions.map(([key, title]) => {
      const slot = document.createElement('slot');
      slot.name = key;
      return { key, title, content: slot };
    });
    component.activeKeys = editing ? regions.map(([key]) => key) : [regions[0][0]];
  }
}

export function renderCompositionFields(host, { block, project, change, control, button, report }) {
  const props = block.props ?? {};
  const composition = compositions[block.type];
  const occupied = key => project.blocks.some(item => item.parentId === block.id && (!key || item.region === key));
  if (composition) {
    button(host, props.compose ? '切回示例内容' : '改为空白容器', 'compose', () => {
      if (occupied()) { report('请先移出容器内的组件'); return; }
      change({ props: { ...props, compose: !props.compose }, layout: props.compose ? undefined : { mode: composition[1] } });
    }, occupied());
    if (!props.compose) return;
    if (block.type === 'masonry') control(host, '瀑布流列数', 'columns-count', props.columnsCount ?? 2,
      columnsCount => change({ props: { ...props, columnsCount } }), { type: 'number', min: 1, max: 12 });
  }
  if (!panelKinds.includes(block.type)) return;
  const list = panels(block);
  const save = panels => change({ props: { ...props, panels, tabLabels: undefined } });
  const name = block.type === 'tabs' ? '标签' : '面板';
  for (const [index, [key, label]] of list.entries()) {
    const line = document.createElement('div');
    line.className = 'prototype-property-row';
    host.append(line);
    control(line, name + (index + 1) + '名称', 'tab-label-' + index, label, value =>
      save(list.map(pair => pair[0] === key ? [key, value.trim() || label] : pair)), { max: 80 });
    const linked = project.blocks.some(item => item.action?.target === block.id && item.action.region === key);
    button(line, '删除' + name + (index + 1), 'panel-remove-' + index, () => save(list.filter(pair => pair[0] !== key)),
      list.length <= panelMinimum(block.type) || occupied(key) || linked);
    if (occupied(key) || linked) line.append('请先移出子组件或解除跳转');
  }
  button(host, '新增' + name, 'panel-add', () => {
    let n = 1;
    while (list.some(([key]) => key === 'panel-' + n)) n++;
    save([...list, ['panel-' + n, name + (list.length + 1)]]);
  }, list.length >= 32);
}
