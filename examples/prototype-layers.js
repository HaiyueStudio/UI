const layerDragType = 'application/x-haiyue-prototype-layer';

function control(item, action, label, iconName, callback) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.layerId = item.id;
  button.dataset.layerAction = action;
  button.setAttribute('aria-label', `${label} ${item.title}`);
  const icon = document.createElement('hy-icon');
  icon.name = iconName;
  button.append(icon);
  button.addEventListener('click', callback);
  const tooltip = document.createElement('hy-tooltip');
  tooltip.label = label;
  tooltip.delay = 1000;
  tooltip.append(button);
  return tooltip;
}

export function renderPrototypeLayers(list, childrenOf, state) {
  const active = document.activeElement;
  const focus = list.contains(active) ? active.dataset : undefined;
  function row(item) {
    const entry = document.createElement('li');
    const line = document.createElement('div');
    line.className = 'prototype-layer-row';
    line.draggable = !item.locked;
    line.toggleAttribute('data-selected', state.selected.has(item.id));
    line.addEventListener('dragstart', event => {
      event.dataTransfer.setData(layerDragType, String(item.id));
      event.dataTransfer.effectAllowed = 'move';
      event.stopPropagation();
    });
    line.addEventListener('dragover', event => {
      if (!event.dataTransfer.types.includes(layerDragType)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    });
    line.addEventListener('drop', event => {
      const source = Number(event.dataTransfer.getData(layerDragType));
      if (!source) return;
      event.preventDefault();
      const bounds = line.getBoundingClientRect();
      state.reorder(source, item.id, event.clientY < bounds.top + bounds.height / 2);
    });
    const title = document.createElement('button');
    title.type = 'button';
    title.textContent = item.title;
    title.title = item.title;
    title.dataset.layerId = item.id;
    title.dataset.layerAction = 'select';
    title.setAttribute('aria-pressed', String(state.selected.has(item.id)));
    title.addEventListener('click', event => state.select(item.id, event.shiftKey || event.ctrlKey || event.metaKey));
    line.append(title,
      control(item, 'visibility', item.hidden ? '显示' : '隐藏', item.hidden ? 'eye-off' : 'eye', () => state.toggle(item, 'hidden')),
      control(item, 'lock', item.locked ? '解锁' : '锁定', item.locked ? 'lock' : 'unlock', () => state.toggle(item, 'locked')));
    entry.append(line);
    const children = childrenOf(item.id);
    if (children.length) {
      const sublist = document.createElement('ul');
      sublist.className = 'prototype-layer-list';
      sublist.hidden = state.collapsed.has(item.id);
      const collapse = control(item, 'expand', sublist.hidden ? '展开' : '收起', sublist.hidden ? 'chevron-right' : 'chevron-down', () => state.collapse(item.id));
      collapse.firstElementChild.setAttribute('aria-expanded', String(!sublist.hidden));
      line.prepend(collapse);
      sublist.append(...children.toReversed().map(row));
      entry.append(sublist);
    }
    return entry;
  }
  list.replaceChildren(...childrenOf().toReversed().map(row));
  if (focus?.layerId) {
    [...list.querySelectorAll('button[data-layer-action]')].find(button => button.dataset.layerId === focus.layerId &&
      button.dataset.layerAction === focus.layerAction)?.focus({ preventScroll: true });
  }
}

export function prototypeBounds(rects) {
  const x = Math.min(...rects.map(rect => rect.x));
  const y = Math.min(...rects.map(rect => rect.y));
  return { x, y, width: Math.max(...rects.map(rect => rect.x + rect.width)) - x,
    height: Math.max(...rects.map(rect => rect.y + rect.height)) - y };
}
