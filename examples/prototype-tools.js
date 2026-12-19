import { createPrototypeBlock } from './prototype-page.js';
import { componentCategories, prototypeComponents } from './prototype-widgets.js';
import { insertionAt } from './prototype-geometry.js';

function gesture(event, move, finish) {
  event.preventDefault();
  event.stopPropagation();
  const controller = new AbortController();
  const options = { signal: controller.signal };
  window.addEventListener('pointermove', e => { if (e.pointerId === event.pointerId) move(e); }, options);
  for (const type of ['pointerup','pointercancel']) window.addEventListener(type, e => {
    if (e.pointerId !== event.pointerId) return;
    controller.abort();
    finish?.(e, type === 'pointercancel');
  }, options);
}

export function initializeTools({ find, surface, viewport, board, marker, state, add, commands, filterLayers, saveGuides, resetPan }) {
  const boardToggle = find('#prototype-board-toggle');
  const boardTools = find('#prototype-board-tools');
  function showBoardTools(show) {
    boardToggle.setAttribute('aria-expanded', String(show));
    boardTools.hidden = !show;
  }
  const desktop = matchMedia('(min-width: 1000px)');
  const stacked = matchMedia('(max-width: 739px)');
  const updateBoards = () => showBoardTools(desktop.matches);
  const updateLayers = () => { find('#prototype-layer-panel').open = !stacked.matches; };
  updateBoards();
  updateLayers();
  desktop.addEventListener('change', updateBoards);
  stacked.addEventListener('change', updateLayers);
  boardToggle.onclick = () => showBoardTools(boardTools.hidden);
  const more = find('.prototype-more');
  more.onclick = () => more.setAttribute('aria-expanded', String(more.getAttribute('aria-expanded') !== 'true'));

  const flyouts = surface.querySelectorAll('.prototype-shortcuts, .prototype-page-layout');
  function dismiss(event) {
    for (const menu of flyouts) {
      if (menu.open && !menu.contains(event.target) && event.target !== find('#prototype-device')) menu.open = false;
    }
  }
  surface.addEventListener('pointerdown', dismiss, true);
  surface.addEventListener('focusin', dismiss);
  surface.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    for (const menu of flyouts) {
      if (!menu.open) continue;
      event.preventDefault();
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });

  const panel = find('#prototype-palette');
  const tree = find('#prototype-layers');
  const workspace = find('.prototype-workspace');
  const assets = find('#prototype-assets');
  const search = panel.querySelector('input');
  function regionAt(event) {
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (!hit || !board.contains(hit)) return;
    const region = hit.closest('[data-prototype-region]');
    return region?.closest('.prototype-instance-board') ? board : region ?? board;
  }
  function paletteButton(button, type) {
    let dragged = false;
    button.onclick = () => { if (!dragged) add(type); };
    button.onpointerdown = event => {
      if (event.button || !event.isPrimary) return;
      dragged = false;
      let active;
      const ghost = document.createElement('span');
      ghost.className = 'prototype-distance';
      ghost.textContent = prototypeComponents[type].title;
      const update = point => {
        if (!dragged && Math.hypot(point.clientX - event.clientX, point.clientY - event.clientY) < 4) return;
        if (!dragged) { dragged = true; surface.append(ghost); }
        ghost.style.left = (point.clientX + 12) + 'px';
        ghost.style.top = (point.clientY + 12) + 'px';
        const target = regionAt(point);
        if (active !== target) {
          active?.removeAttribute('data-drop-target');
          active = target;
          active?.setAttribute('data-drop-target','');
        }
        return insertionAt(target, point, marker);
      };
      gesture(event, update, (point,cancelled) => {
        const beforeId = cancelled ? undefined : update(point);
        ghost.remove();
        marker.hidden = true;
        active?.removeAttribute('data-drop-target');
        if (active && !cancelled && state().editing) {
          add(type, { target:active, beforeId, clientX:point.clientX, clientY:point.clientY });
        }
        setTimeout(() => { dragged = false; }, 0);
      });
    };
  }
  const scope=find('#prototype-collection');
  const key='hy-prototype-palette-v1';
  const saved={star:[],recent:[]};
  try{
    const raw=JSON.parse(localStorage.getItem(key));
    for(const k of Object.keys(saved))if(Array.isArray(raw?.[k]))saved[k]=raw[k].filter(t=>Object.hasOwn(prototypeComponents,t));
  }catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(saved))}catch{}};
  const thumbs=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting){target.replaceChildren();continue}
      const type=target.dataset.thumb;
      const spec=prototypeComponents[type];
      const mini=createPrototypeBlock({id:1,type,text:'',...spec},{id:1,kind:'admin'},true);
      Object.assign(mini.style,{width:spec.width+'px',height:spec.height+'px',transformOrigin:'top left',transform:'scale('+Math.min(48/spec.width,28/spec.height)+')'});
      target.replaceChildren(mini);
    }
  });
  const rows=new Map();
  for (const [name, types] of Object.entries(componentCategories)) {
    const category=document.createElement('details');
    const heading=document.createElement('summary');
    heading.textContent=name;
    category.append(heading);
    category.open=!assets.children.length;
    for(const type of types){
      const row=document.createElement('div');
      row.className='prototype-tile';
      const button=document.createElement('button');
      button.type='button';
      button.dataset.component=type;
      button.setAttribute('aria-label',prototypeComponents[type].title);
      button.textContent=prototypeComponents[type].title;
      const thumb=document.createElement('span');
      thumb.className='prototype-board';
      thumb.dataset.thumb=type;
      thumb.inert=true;
      thumb.setAttribute('aria-hidden','true');
      thumbs.observe(thumb);
      button.prepend(thumb);
      paletteButton(button,type);
      const star=document.createElement('button');
      star.type='button';
      star.setAttribute('aria-label','收藏'+prototypeComponents[type].title);
      const icon=document.createElement('hy-icon');icon.name='star';star.append(icon);
      star.setAttribute('aria-pressed',String(saved.star.includes(type)));
      star.onclick=()=>{
        saved.star=saved.star.includes(type)?saved.star.filter(t=>t!==type):[type,...saved.star];
        star.setAttribute('aria-pressed',String(saved.star.includes(type)));
        save();filter();
      };
      row.append(button,star);rows.set(type,{row,category});category.append(row);
    }
    assets.append(category);
  }
  const collection=document.createElement('div');
  assets.before(collection);
  collection.className='prototype-collection';
  const empty=document.createElement('p');
  empty.textContent='暂无匹配组件';
  assets.after(empty);
  function filter(){
    const term=search.value.trim().toLowerCase();
    const list=saved[scope.value];
    assets.hidden=!!list;
    if(list)collection.replaceChildren(...list.map(t=>rows.get(t)?.row).filter(Boolean));
    else for(const {row,category} of rows.values())category.append(row);
    let matches=0;
    for(const [type,{row}] of rows){
      row.hidden=Boolean(list&&!list.includes(type))||!(prototypeComponents[type].title+' hy-'+type).toLowerCase().includes(term);
      if(!row.hidden)matches++;
    }
    empty.hidden=!!matches;
    for(const category of assets.children){
      category.hidden=!category.querySelector('.prototype-tile:not([hidden])');
      category.open=!!term||category===assets.firstElementChild;
    }
  }
  function record(type){
    if(!rows.has(type))return;
    saved.recent=[type,...saved.recent.filter(t=>t!==type)].slice(0,16);
    save();if(scope.value==='recent')filter();
  }
  scope.onchange=search.oninput=filter;
  empty.hidden=true;
  for (const show of [true,false]) find(show ? '#prototype-show-assets' : '#prototype-show-tree').onclick = () => {
    tree.hidden = show;
    panel.hidden = !show;
    find('#prototype-show-tree').setAttribute('aria-pressed', String(!show));
    find('#prototype-show-assets').setAttribute('aria-pressed', String(show));
  };
  find('#prototype-layer-search').oninput = filterLayers;
  for (const side of ['left','right']) {
    const pane = find(side === 'left' ? '#prototype-layer-panel' : '#prototype-inspector');
    const toggle = find('#prototype-' + side + '-toggle');
    toggle.onclick = () => {
      const collapsed = workspace.toggleAttribute('data-collapse-' + side);
      toggle.setAttribute('aria-pressed', String(!collapsed));
    };
    const handle = document.createElement('span');
    handle.className = 'prototype-panel-handle';
    handle.dataset.side = side;
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('aria-label', side === 'left' ? '调整左栏宽度' : '调整右栏宽度');
    handle.tabIndex = 0;
    const adjust = width => {
      const value = Math.max(140, Math.min(Math.round(width), Math.floor(workspace.clientWidth * .38)));
      workspace.style.setProperty('--' + side + '-width', value + 'px');
      handle.setAttribute('aria-valuenow', value);
    };
    const direction = side === 'left' ? 1 : -1;
    handle.onpointerdown = e => {
      const start = pane.offsetWidth;
      gesture(e, point => adjust(start + direction * (point.clientX - e.clientX)));
    };
    handle.onkeydown = e => {
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      adjust(pane.offsetWidth + direction * (e.key === 'ArrowLeft' ? -10 : 10));
    };
    pane.append(handle);
  }

  const properties = find('#prototype-properties');
  const fields = find('#prototype-property-fields');
  const tabs = find('#prototype-property-tabs');
  let section = 'all';
  function filterProperties() {
    const types = new Set();
    for (const node of fields.children) {
      const field = node.matches('[data-property-field]') ? node : node.querySelector('[data-property-field]');
      const key = field?.dataset.propertyField ?? '';
      const type = node.dataset.section ?? (/^(action|dialog-|submit-)/.test(key) ? 'interaction'
        : /^(binding|data-|row-|column-|metric-|rows-|columns-|metrics-)/.test(key) ? 'data' : 'design');
      types.add(type);
      node.toggleAttribute('data-filtered', section !== 'all' && section !== type);
    }
    fields.toggleAttribute('data-empty', section !== 'all' && !types.has(section));
  }
  for (const button of tabs.children) button.onclick = () => {
    section = button.dataset.section;
    for (const item of tabs.children) item.setAttribute('aria-pressed', String(item === button));
    properties.open = true;
    find('#prototype-inspector').dataset.section = section;
    filterProperties();
  };
  new MutationObserver(filterProperties).observe(fields, { childList: true });

  const dialog = find('#prototype-command');
  const query = dialog.querySelector('input');
  const list = dialog.querySelector('div');
  let activeCommand;
  function highlight(button) {
    activeCommand?.setAttribute('aria-selected', 'false');
    activeCommand = button;
    if (!button) {
      query.removeAttribute('aria-activedescendant');
      return;
    }
    button.setAttribute('aria-selected', 'true');
    query.setAttribute('aria-activedescendant', button.id);
    button.scrollIntoView({ block: 'nearest' });
  }
  function filterCommands() {
    const term = query.value.trim().toLowerCase();
    list.replaceChildren();
    for (const [name, action] of Object.entries(commands)) {
      if (!name.toLowerCase().includes(term)) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.id = 'prototype-command-' + list.childElementCount;
      button.tabIndex = -1;
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', 'false');
      const [label, shortcut] = name.split('  ');
      button.textContent = label;
      if (shortcut) {
        const key = document.createElement('kbd');
        key.textContent = shortcut;
        button.append(key);
      }
      button.onclick = () => { dialog.close(); action(); };
      list.append(button);
    }
    highlight(list.firstElementChild);
    if (!activeCommand) list.textContent = '未找到命令';
  }
  query.oninput = filterCommands;
  query.onkeydown = event => {
    if (event.isComposing || !['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (!activeCommand) return;
    if (event.key === 'Enter') activeCommand.click();
    else if (event.key === 'ArrowDown') highlight(activeCommand.nextElementSibling ?? list.firstElementChild);
    else highlight(activeCommand.previousElementSibling ?? list.lastElementChild);
  };
  find('#prototype-command-open').onclick = () => {
    query.value = '';
    dialog.showModal();
    filterCommands();
  };

  const drawButtons = surface.querySelectorAll('[data-draw]');
  let tool;
  function choose(type) {
    resetPan();
    tool = type === 'select' ? undefined : type;
    for (const button of drawButtons) button.setAttribute('aria-pressed', String(button.dataset.draw === type));
    viewport.toggleAttribute('data-drawing', Boolean(tool));
    viewport.focus({ preventScroll: true });
  }
  for (const button of drawButtons) button.onclick = () => choose(button.dataset.draw);
  let drawing = false;
  viewport.addEventListener('pointerdown', event => {
    if (!tool || !state().editing || event.button || !board.contains(event.target) || viewport.hasAttribute('data-pan')) return;
    event.stopImmediatePropagation();
    const target = regionAt(event);
    if (!target) return;
    const rect = document.createElement('span');
    rect.className = 'prototype-drawing';
    surface.append(rect);
    drawing = true;
    const box = e => ({ clientX: Math.min(event.clientX,e.clientX), clientY: Math.min(event.clientY,e.clientY),
      width: Math.abs(e.clientX-event.clientX), height: Math.abs(e.clientY-event.clientY) });
    gesture(event, e => {
      const b = box(e);
      Object.assign(rect.style, { left:b.clientX+'px', top:b.clientY+'px', width:b.width+'px', height:b.height+'px' });
    }, (e, cancelled) => {
      rect.remove();
      const type = tool;
      choose('select');
      setTimeout(() => { drawing = false; }, 0);
      if (cancelled || !type || !target.isConnected) return;
      const b = box(e);
      const size = Math.max(b.width,b.height) > 4 ? { width:b.width / state().zoom, height:b.height / state().zoom } : undefined;
      add(type, { target, clientX:b.clientX, clientY:b.clientY, size });
    });
  }, true);
  viewport.addEventListener('click', event => { if (drawing) event.stopImmediatePropagation(); }, true);
  const guides = initializeGuides({ viewport, board, find, state, saveGuides });
  return { record, choose, sync: guides, cancel() { if (!tool) return false; choose('select'); return true; } };
}

function initializeGuides({ viewport, board, find, state, saveGuides }) {
  const rulers = find('#prototype-rulers');
  const lock = find('#prototype-guide-lock');
  const grid = find('#prototype-grid');
  const overlay = document.createElement('div');
  overlay.className = 'prototype-ruler-overlay';
  const distance = document.createElement('output');
  distance.className = 'prototype-distance';
  distance.hidden = true;
  viewport.append(overlay, distance);
  const position = () => {
    const a = viewport.getBoundingClientRect();
    const b = board.getBoundingClientRect();
    return { left: b.left - a.left - viewport.clientLeft, top: b.top - a.top - viewport.clientTop };
  };
  let pending;
  function sync() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(draw);
  }
  function draw() {
    const { editing, project, zoom } = state();
    board.toggleAttribute('data-no-grid', !grid.checked);
    overlay.replaceChildren();
    overlay.hidden = !editing || !rulers.checked;
    if (overlay.hidden) return;
    const { left, top } = position();
    Object.assign(overlay.style, { left: viewport.scrollLeft+'px', top:viewport.scrollTop+'px',
      width:viewport.clientWidth+'px', height:viewport.clientHeight+'px' });
    const guides = project.guides ?? [];
    function place(axis, value, node) {
      node.style[axis === 'x' ? 'left' : 'top'] = ((axis === 'x' ? left : top) + value * zoom) + 'px';
    }
    function start(e, axis, index) {
      if (lock.checked || e.button || index < 0 && guides.length >= 100) return;
      const line = index < 0 ? makeLine({axis,value:0}, -1) : e.currentTarget;
      let moved = false;
      function update(point) {
        const rect = board.getBoundingClientRect();
        const raw = axis === 'x' ? point.clientX - rect.left : point.clientY - rect.top;
        const limit = axis === 'x' ? board.offsetWidth : board.offsetHeight;
        const value = Math.max(0, Math.min(limit, Math.round(raw / zoom)));
        place(axis, value, line);
        line.textContent = String(value);
        moved = true;
        return value;
      }
      gesture(e, update, (point, cancelled) => {
        if (!cancelled && moved && state().project === project) {
          const next = guides.slice();
          next[index < 0 ? next.length : index] = { axis, value:update(point) };
          saveGuides(next);
        }
        if (moved || index < 0) sync();
      });
    }
    function makeLine({axis,value}, index) {
      const line = document.createElement('span');
      line.className = 'prototype-guide';
      line.dataset.axis = axis;
      line.title = value + ' px · 双击删除';
      if (lock.checked) line.style.pointerEvents = 'none';
      line.onpointerdown = e => start(e, axis, index);
      line.ondblclick = e => {
        e.stopPropagation();
        if (!lock.checked) { saveGuides(guides.filter((_, i) => i !== index)); sync(); }
      };
      place(axis,value,line);
      overlay.append(line);
      return line;
    }
    guides.forEach(makeLine);
    for (const axis of ['x','y']) {
      const ruler = document.createElement('div');
      ruler.className = 'prototype-ruler';
      ruler.dataset.axis = axis;
      const step = Math.ceil(48 / zoom / 10) * 10;
      const limit = axis === 'x' ? board.offsetWidth : board.offsetHeight;
      const offset = axis === 'x' ? left : top;
      const extent = axis === 'x' ? viewport.clientWidth : viewport.clientHeight;
      for (let v = 0; v <= limit; v += step) {
        if (v * zoom + offset < 0 || v * zoom + offset > extent) continue;
        const tick = document.createElement('span');
        tick.textContent = v;
        place(axis,v,tick);
        ruler.append(tick);
      }
      ruler.onpointerdown = e => start(e, axis === 'x' ? 'y' : 'x', -1);
      overlay.append(ruler);
    }
  }
  overlay.addEventListener('click', e => e.stopPropagation());
  viewport.addEventListener('scroll', sync, { passive:true });
  new ResizeObserver(sync).observe(viewport);
  for (const input of [rulers,lock,grid]) input.onchange = sync;
  const hide = () => { distance.hidden = true; };
  window.addEventListener('keyup', e => { if (e.key === 'Alt') hide(); });
  viewport.addEventListener('pointerleave', hide);
  viewport.addEventListener('pointermove', e => {
    hide();
    if (!e.altKey || e.buttons) return;
    const { frame, zoom, editing } = state();
    const hover = e.target.closest('.prototype-edit-frame');
    if (!editing || !frame || !hover || hover === frame) return;
    const a = frame.getBoundingClientRect(), b = hover.getBoundingClientRect();
    const gap = (x,y) => Math.round(Math.max(0,x,y) / zoom);
    distance.textContent = '↔ ' + gap(a.left-b.right,b.left-a.right) + '   ↕ ' + gap(a.top-b.bottom,b.top-a.bottom) + ' px';
    distance.style.left = (e.clientX + 10) + 'px';
    distance.style.top = (e.clientY + 10) + 'px';
    distance.hidden = false;
  });
  return sync;
}
