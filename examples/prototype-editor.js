import { createPrototypeBlock, groupPrototypeBlocks, prototypeComponents, prototypeRegionLabel, prototypeTemplates, renderPrototypePage, setPrototypeBoard } from './prototype-page.js';

const styleUrl = new URL('./prototype-page.css', import.meta.url);
const runtimeUrl = new URL('./vendor/prototype-page.js', import.meta.url);
const artworkUrl = new URL('./assets/prototype-studio.jpg', import.meta.url);
const geometryKeys = ['x', 'y', 'width', 'height'];
const regionSelector = '[data-prototype-region]';
const minWidth = 90;
const minHeight = 48;
const artworkBlocks = new Set(['carousel', 'masonry', 'social']);
const moveKeys = new Map([['ArrowLeft', [-1, 0]], ['ArrowRight', [1, 0]], ['ArrowUp', [0, -1]], ['ArrowDown', [0, 1]]]);
const historyLimit = 60;

function createProject(kind) {
  const template = prototypeTemplates[kind];
  return { kind, title: template.title, width: template.width, height: template.height,
    blocks: template.blocks.map((block, index) => ({ ...block, id: index + 1 })) };
}

async function loadImages() {
  const image = new Image();
  image.src = artworkUrl.href;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(image.naturalWidth / 2);
  canvas.height = Math.floor(image.naturalHeight / 2);
  const context = canvas.getContext('2d');
  if (!context || !canvas.width || !canvas.height) throw new Error('Invalid prototype artwork');
  const images = [];
  for (let index = 0; index < 4; index++) {
    const { width, height } = canvas;
    context.drawImage(image, index % 2 * width, Math.floor(index / 2) * height, width, height, 0, 0, width, height);
    images.push(canvas.toDataURL('image/jpeg', 0.86));
  }
  if (images.some(url => !url.startsWith('data:image/jpeg;base64,'))) throw new Error('Could not encode prototype artwork');
  return images;
}

async function assetText(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to load ${url.pathname}`);
  return response.text();
}

function pageCode(project, styles, runtime) {
  const title = project.title.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const data = JSON.stringify(project).replaceAll('<', '\\u003c');
  const script = runtime.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${title}</title>\n<style>\n${styles}\n</style>\n</head>\n<body class="prototype-output">\n<main id="prototype-page"></main>\n<script type="application/json" id="prototype-data">${data}</script>\n<script>\n${script}\n</script>\n</body>\n</html>\n`;
}

export function initializePrototypeEditor(root) {
  const find = selector => root.querySelector(selector);
  const surface = find('.prototype-editor');
  const template = find('#prototype-template');
  const viewport = find('#prototype-viewport');
  const board = document.createElement('div');
  viewport.append(board);
  const inspector = find('#prototype-inspector');
  const blockPicker = find('#prototype-selection');
  const add = find('#prototype-add');
  const addTrigger = add.querySelector('button');
  const remove = find('#prototype-remove');
  const undo = find('#prototype-undo');
  const redo = find('#prototype-redo');
  const fullscreen = find('#prototype-fullscreen');
  const contextMenu = find('#prototype-context-menu');
  const exportButton = find('#prototype-export');
  const status = find('#prototype-status');
  const artworkStatus = find('#prototype-artwork-status');
  const titleField = find('#prototype-title');
  const textField = find('#prototype-text');
  const directionField = find('#prototype-split-direction');
  const geometryFields = new Map(geometryKeys.map(key => [key, find(`#prototype-${key}`)]));
  const modeButtons = [...root.querySelectorAll('[data-prototype-mode]')];
  const projects = new Map();
  const draftHistory = new Map();
  const frames = new Map();
  let project = createProject(template.value);
  let blocksByParent;
  projects.set(project.kind, project);
  let isEditing = true;
  let selectedId = project.blocks[0].id;
  let clipboard;
  let togglingFullscreen = false;
  let imageRequest;
  let images = [];
  let pointer;
  let move;

  add.items = Object.entries(prototypeComponents).map(([value, component]) => ({ value, label: component.title }));
  new MutationObserver(() => addTrigger.setAttribute('aria-expanded', String(add.open)))
    .observe(add, { attributes: true, attributeFilter: ['open'] });

  const currentBlock = () => project.blocks.find(block => block.id === selectedId);
  const childrenOf = id => blocksByParent.get(id) ?? [];
  const needsArtwork = draft => draft.blocks.some(block => artworkBlocks.has(block.type));
  const familyOf = block => [block, ...childrenOf(block.id).flatMap(familyOf)];
  const renderData = () => ({ ...project, images });
  const focusCanvas = () => viewport.focus({ preventScroll: true });

  function history() {
    if (!draftHistory.has(project.kind)) draftHistory.set(project.kind, { undo: [], redo: [] });
    return draftHistory.get(project.kind);
  }

  function snapshot() {
    return { height: project.height, selectedId, blocks: project.blocks.map(block => ({ ...block })) };
  }

  function updateHistoryControls() {
    undo.disabled = history().undo.length === 0;
    redo.disabled = history().redo.length === 0;
  }

  function remember(before) {
    const stacks = history();
    stacks.undo.push(before);
    if (stacks.undo.length > historyLimit) stacks.undo.shift();
    stacks.redo.length = 0;
    updateHistoryControls();
  }

  function restoreHistory(direction) {
    const stacks = history();
    const state = stacks[direction].pop();
    if (!state) return;
    stacks[direction === 'undo' ? 'redo' : 'undo'].push(snapshot());
    project.height = state.height;
    project.blocks = state.blocks;
    selectedId = state.selectedId;
    render();
    focusCanvas();
    status.textContent = direction === 'undo' ? '已撤销' : '已重做';
  }

  function getImages() {
    imageRequest ??= loadImages().then(result => {
      images = result;
      artworkStatus.textContent = '';
      for (const figure of board.querySelectorAll('.prototype-photo[data-photo]')) {
        const url = images[Number(figure.dataset.photo)];
        if (!url || figure.querySelector('img')) continue;
        const image = document.createElement('img');
        image.src = url;
        image.alt = '';
        figure.append(image);
      }
      return result;
    }, error => {
      imageRequest = undefined;
      if (needsArtwork(project)) artworkStatus.textContent = '示例图片加载失败。可重试导出，或切换模板后重新加载。';
      throw error;
    });
    return imageRequest;
  }

  function requestImages() {
    if (!needsArtwork(project)) { artworkStatus.textContent = ''; return; }
    void getImages().catch(() => { /* getImages already reports the failure. */ });
  }

  function writeGeometry(block, rect) {
    for (const key of geometryKeys) block[key] = Math.round(rect[key]);
  }

  function applyGeometry(frame, rect) {
    return frame.setRect({ ...rect, x: Math.max(0, rect.x), y: Math.max(0, rect.y) });
  }

  function selectionOptions(parent) {
    return childrenOf(parent?.id).flatMap(item => {
      const label = parent ? `${parent.title} / ${prototypeRegionLabel(parent, item.region)} / ${item.title}` : item.title;
      return [new Option(label, item.id), ...selectionOptions(item)];
    });
  }

  function syncSelection(refreshOptions = false) {
    const block = currentBlock();
    if (refreshOptions) blockPicker.replaceChildren(new Option('选择板块', ''), ...selectionOptions());
    blockPicker.value = block ? String(block.id) : '';
    blockPicker.disabled = project.blocks.length === 0;
    remove.disabled = !block;
    titleField.disabled = !block;
    for (const [id, frame] of frames) frame.toggleAttribute('data-selected', id === selectedId);
    titleField.value = block?.title ?? '';
    textField.value = block?.text ?? '';
    textField.disabled = !block || !prototypeComponents[block.type].editableText;
    directionField.parentElement.hidden = block?.type !== 'split';
    directionField.value = block?.direction ?? 'horizontal';
    syncGeometry(block);
  }

  function syncGeometry(block) {
    for (const [key, field] of geometryFields) {
      field.value = block ? String(block[key]) : '';
      field.disabled = !block;
    }
  }

  function select(id) {
    if (selectedId === id) return;
    selectedId = id;
    syncSelection();
  }

  function placementFor(block) {
    return block.parentId
      ? frames.get(block.parentId).querySelector(`:scope > .prototype-container > * > [data-prototype-region="${block.region}"]`)
      : board;
  }

  function placeFrame(frame, block) {
    const placement = placementFor(block);
    frame.bounds = placement === board ? board : 'none';
    placement.append(frame);
    applyGeometry(frame, block);
  }

  function findDropTarget(drag) {
    for (const element of document.elementsFromPoint(drag.clientX, drag.clientY)) {
      if (drag.frame.contains(element)) continue;
      if (!board.contains(element)) return undefined;
      const region = element.closest(regionSelector);
      if (region && board.contains(region)) return region;
      return element.closest('.prototype-container') ? undefined : board;
    }
  }

  function highlightDrop(drag) {
    const target = findDropTarget(drag);
    if (target === drag.target) return;
    drag.target?.removeAttribute('data-drop-target');
    drag.target = target;
    if (target && target !== drag.frame.parentElement) target.setAttribute('data-drop-target', '');
  }

  function scrollDuringMove() {
    if (!move) return;
    const rect = viewport.getBoundingClientRect();
    const step = (point, start, end) => point < start + 28 ? -12 : point > end - 28 ? 12 : 0;
    if (move.clientX >= rect.left && move.clientX <= rect.right && move.clientY >= rect.top && move.clientY <= rect.bottom) {
      const { scrollLeft, scrollTop } = viewport;
      viewport.scrollBy(step(move.clientX, rect.left, rect.right), step(move.clientY, rect.top, rect.bottom));
      if (viewport.scrollLeft !== scrollLeft || viewport.scrollTop !== scrollTop) highlightDrop(move);
    }
    move.scrollFrame = requestAnimationFrame(scrollDuringMove);
  }

  function clearMove() {
    if (!move) return;
    cancelAnimationFrame(move.scrollFrame);
    move.frame.removeAttribute('data-drop-source');
    move.target?.removeAttribute('data-drop-target');
    move = undefined;
  }

  function moveToRegion(block, drag, origin) {
    const { target, frame } = drag;
    if (target === board) {
      delete block.parentId;
      delete block.region;
      status.textContent = `已将${block.title}移回画布`;
    } else {
      block.parentId = Number(target.closest('.prototype-edit-frame').dataset.blockId);
      block.region = target.dataset.prototypeRegion;
      const parent = project.blocks.find(item => item.id === block.parentId);
      status.textContent = `已将${block.title}放入${parent.title}的${target.dataset.regionLabel}`;
    }
    const box = target.getBoundingClientRect();
    const width = Math.max(minWidth, Math.min(origin.width, target.clientWidth));
    const height = Math.max(minHeight, Math.min(origin.height, target.clientHeight));
    const x = target.scrollLeft + Math.min(target.clientWidth - width, drag.clientX - box.left - drag.offsetX * width / origin.width);
    const y = target.scrollTop + Math.min(target.clientHeight - height, drag.clientY - box.top - drag.offsetY * height / origin.height);
    writeGeometry(block, { x: Math.max(0, x), y: Math.max(0, y), width, height });
    project.blocks.splice(project.blocks.indexOf(block), 1);
    project.blocks.push(block);
    blocksByParent = groupPrototypeBlocks(project.blocks);
    placeFrame(frame, block);
    writeGeometry(block, frame.rect);
    syncSelection(true);
    focusCanvas();
  }

  function updateMove(event) {
    if (move?.pointerId !== event.pointerId) return;
    if (!move.started) {
      if (Math.hypot(event.clientX - move.clientX, event.clientY - move.clientY) < 4) return;
      move.started = true;
      move.frame.setAttribute('data-drop-source', '');
      move.scrollFrame = requestAnimationFrame(scrollDuringMove);
    }
    move.clientX = event.clientX;
    move.clientY = event.clientY;
    highlightDrop(move);
  }

  viewport.addEventListener('pointerdown', event => {
    if (!isEditing || !event.isPrimary || event.button !== 0) return;
    const path = event.composedPath();
    const split = path[0]?.matches?.('[part~="bar"]') ? path.find(node => node.localName === 'hy-split') : undefined;
    pointer = { event, frame: frameIn(path), split };
  }, { capture: true });
  window.addEventListener('pointermove', updateMove, { capture: true });
  window.addEventListener('pointerup', event => {
    updateMove(event);
    if (pointer?.event.pointerId === event.pointerId) pointer = undefined;
  }, { capture: true });
  window.addEventListener('pointercancel', event => {
    if (pointer?.event.pointerId === event.pointerId) pointer = undefined;
  }, { capture: true });

  function observeSplit(split, block) {
    split.addEventListener('ratio-change', event => {
      if (event.target !== split || (block.ratio ?? .5) === event.detail.ratio) return;
      if (pointer?.split !== split || !pointer.remembered) {
        remember(snapshot());
        if (pointer?.split === split) pointer.remembered = true;
      }
      block.ratio = event.detail.ratio;
    });
  }

  function renderFrame(block) {
    let beforeDrag;
    const frame = document.createElement('hy-resizable');
    frame.className = 'prototype-edit-frame';
    frame.dataset.blockId = String(block.id);
    frame.setAttribute('min-width', minWidth);
    frame.setAttribute('min-height', minHeight);
    frame.setAttribute('move-handle', '[data-prototype-grip]');
    frame.setAttribute('cancel', '[data-no-move]');
    const grip = document.createElement('button');
    grip.type = 'button';
    grip.setAttribute('data-prototype-grip', '');
    const icon = document.createElement('hy-icon');
    icon.name = 'grip';
    grip.append(icon);
    const content = createPrototypeBlock(block, renderData(), true);
    const isContainer = content.classList.contains('prototype-container');
    content.inert = !isContainer;
    if (block.type === 'split') observeSplit(content.firstElementChild, block);
    frame.append(content, grip);
    frame.addEventListener('pointerdown', event => {
      if (event.button === 0 && frameIn(event.composedPath()) === frame) select(block.id);
    });
    frame.addEventListener('focusin', event => {
      if (frameIn(event.composedPath()) === frame) select(block.id);
    });
    frame.addEventListener('resize-start', event => {
      if (event.composedPath()[0] !== frame) return;
      if (pointer?.frame !== frame) { event.preventDefault(); return; }
      select(block.id);
      beforeDrag = snapshot();
      if (event.detail.handle === 'move') {
        const box = frame.getBoundingClientRect();
        const { pointerId, clientX, clientY } = pointer.event;
        move = { frame, pointerId, clientX, clientY, offsetX: clientX - box.left, offsetY: clientY - box.top };
      }
    });
    frame.addEventListener('resize', event => {
      if (event.composedPath()[0] !== frame || event.detail.source === 'api') return;
      const rect = event.detail.x < 0 || event.detail.y < 0 ? applyGeometry(frame, event.detail) : event.detail;
      if (event.detail.source === 'keyboard' && geometryKeys.some(key => block[key] !== Math.round(rect[key]))) remember(snapshot());
      writeGeometry(block, rect);
      if (block.id === selectedId) syncGeometry(block);
    });
    frame.addEventListener('resize-end', event => {
      if (event.composedPath()[0] !== frame || !beforeDrag) return;
      const before = beforeDrag;
      beforeDrag = undefined;
      const drag = move?.frame === frame ? move : undefined;
      if (drag) clearMove();
      if (frames.get(block.id) !== frame) return;
      const origin = before.blocks.find(item => item.id === block.id);
      if (event.detail.cancelled || (block.parentId && drag?.started && !drag.target)) {
        writeGeometry(block, applyGeometry(frame, origin));
      } else if (drag?.target && drag.target !== frame.parentElement) {
        moveToRegion(block, drag, origin);
        remember(before);
      } else {
        if (drag?.target) {
          const bounds = drag.target.getBoundingClientRect();
          writeGeometry(block, applyGeometry(frame, { ...origin,
            x: drag.target.scrollLeft + drag.clientX - bounds.left - drag.offsetX,
            y: drag.target.scrollTop + drag.clientY - bounds.top - drag.offsetY,
          }));
        }
        if (geometryKeys.some(key => block[key] !== origin[key])) remember(before);
      }
      if (block.id === selectedId) syncGeometry(block);
    });
    frames.set(block.id, frame);
    placeFrame(frame, block);
    nameFrame(frame, block);
    for (const child of childrenOf(block.id)) renderFrame(child);
    return frame;
  }

  function nameFrame(frame, block) {
    frame.setAttribute('aria-label', block.title);
    frame.querySelector(':scope > [data-prototype-grip]').setAttribute('aria-label', `移动 ${block.title}`);
  }

  function render() {
    blocksByParent = groupPrototypeBlocks(project.blocks);
    clearMove();
    frames.clear();
    contextMenu.close();
    add.close();
    inspector.hidden = !isEditing;
    find('#prototype-add-tools').hidden = !isEditing;
    for (const button of modeButtons) button.setAttribute('aria-pressed', String((button.dataset.prototypeMode === 'edit') === isEditing));
    if (isEditing) {
      setPrototypeBoard(board, project);
      board.classList.add('prototype-edit-board');
      board.replaceChildren();
      for (const block of childrenOf()) renderFrame(block);
      revealTabs(frames.get(selectedId));
      syncSelection(true);
    } else renderPrototypePage(board, renderData());
    updateHistoryControls();
    requestImages();
  }

  template.addEventListener('change', () => {
    if (!projects.has(template.value)) projects.set(template.value, createProject(template.value));
    project = projects.get(template.value);
    selectedId = project.blocks[0]?.id;
    status.textContent = '';
    viewport.scrollTo(0, 0);
    render();
  });

  for (const button of modeButtons) button.addEventListener('click', () => {
    const edit = button.dataset.prototypeMode === 'edit';
    if (edit === isEditing) return;
    isEditing = edit;
    status.textContent = '';
    render();
  });

  blockPicker.addEventListener('change', () => {
    select(blockPicker.value ? Number(blockPicker.value) : undefined);
    revealFrame(frames.get(selectedId));
  });

  function revealTabs(frame) {
    for (let region = frame?.closest(regionSelector); region; region = region.parentElement.closest(regionSelector)) {
      if (region.parentElement.localName === 'hy-tabs') region.parentElement.value = region.dataset.prototypeRegion;
    }
  }

  function revealFrame(frame) {
    revealTabs(frame);
    frame?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function changeGeometry(block, partial) {
    const frame = frames.get(block.id);
    const changed = applyGeometry(frame, { ...block, ...partial });
    if (geometryKeys.some(key => block[key] !== Math.round(changed[key]))) {
      remember(snapshot());
      writeGeometry(block, changed);
    }
    syncGeometry(block);
  }

  for (const [key, field] of geometryFields) field.addEventListener('change', () => {
    const block = currentBlock();
    if (!block || field.value === '') { syncGeometry(block); return; }
    changeGeometry(block, { [key]: field.valueAsNumber });
  });

  for (const [key, field] of [['title', titleField], ['text', textField]]) field.addEventListener('change', () => {
    const block = currentBlock();
    if (!block || field.disabled) return;
    const value = key === 'title' ? field.value.trim() || prototypeComponents[block.type].title : field.value;
    if (value === block[key]) { field.value = value; return; }
    remember(snapshot());
    block[key] = value;
    const frame = frames.get(block.id);
    const current = frame.firstElementChild;
    if (current.classList.contains('prototype-container')) {
      const component = current.firstElementChild;
      component.setAttribute('aria-label', value);
      if (block.type === 'card') component.heading = value;
    } else {
      const content = createPrototypeBlock(block, renderData(), true);
      content.inert = true;
      current.replaceWith(content);
    }
    nameFrame(frame, block);
    syncSelection(true);
  });

  directionField.addEventListener('change', () => {
    const block = currentBlock();
    const direction = directionField.value;
    if (block?.type !== 'split' || (block.direction ?? 'horizontal') === direction) return;
    remember(snapshot());
    block.direction = direction;
    const split = frames.get(block.id).firstElementChild.firstElementChild;
    split.direction = direction;
    for (const region of split.children) region.dataset.regionLabel = prototypeRegionLabel(block, region.dataset.prototypeRegion);
    syncSelection(true);
  });

  function insertBlocks([source, ...descendants]) {
    remember(snapshot());
    const id = Math.max(0, ...project.blocks.map(block => block.id)) + 1;
    const item = { ...source, id };
    if (!item.parentId) {
      item.width = Math.min(item.width, project.width);
      item.x = Math.min(item.x, project.width - item.width);
      project.height = Math.max(project.height, item.y + item.height + 16);
      board.style.setProperty('--prototype-height', `${project.height}px`);
    }
    const ids = new Map([[source.id, id], ...descendants.map((block, index) => [block.id, id + index + 1])]);
    project.blocks.push(item, ...descendants.map(block => ({ ...block, id: ids.get(block.id), parentId: ids.get(block.parentId) })));
    blocksByParent = groupPrototypeBlocks(project.blocks);
    const frame = renderFrame(item);
    selectedId = id;
    syncSelection(true);
    requestImages();
    revealFrame(frame);
  }

  add.addEventListener('item-select', ({ detail: { value: type } }) => {
    const definition = prototypeComponents[type];
    if (!isEditing || !definition) return;
    const y = Math.max(0, ...childrenOf().map(block => block.y + block.height)) + 16;
    const { title, width, height } = definition;
    insertBlocks([{ type, title, width: Math.min(width, project.width - 32), height, text: '', x: 16, y }]);
    status.textContent = `已添加${definition.title}`;
  });

  function deleteBlock() {
    const removed = currentBlock();
    if (!removed) return;
    const index = project.blocks.indexOf(removed);
    remember(snapshot());
    const family = new Set(familyOf(removed));
    project.blocks = project.blocks.filter(block => !family.has(block));
    blocksByParent = groupPrototypeBlocks(project.blocks);
    if (!needsArtwork(project)) artworkStatus.textContent = '';
    frames.get(removed.id)?.remove();
    for (const block of family) frames.delete(block.id);
    selectedId = removed.parentId ?? project.blocks[Math.min(index, project.blocks.length - 1)]?.id;
    syncSelection(true);
    status.textContent = `已删除${removed.title}`;
    focusCanvas();
  }

  function copyBlock() {
    const block = currentBlock();
    if (!block) return;
    clipboard = familyOf(block).map(item => ({ ...item }));
    status.textContent = `已复制${block.title}`;
  }

  function cloneBlock(family, message, keepRegion = false) {
    if (!family) return;
    const [source, ...descendants] = family;
    const copy = { ...source, x: source.x + 16, y: source.y + 16 };
    if (copy.parentId && !keepRegion) {
      delete copy.parentId;
      delete copy.region;
      copy.x = 16;
      copy.y = Math.max(0, ...childrenOf().map(block => block.y + block.height)) + 16;
    }
    insertBlocks([copy, ...descendants]);
    status.textContent = `${message}${source.title}`;
    focusCanvas();
  }

  const commands = {
    add: () => { addTrigger.focus({ preventScroll: true }); addTrigger.click(); },
    remove: deleteBlock,
    undo: () => restoreHistory('undo'),
    redo: () => restoreHistory('redo'),
    copy: copyBlock,
    paste: () => cloneBlock(clipboard, '已粘贴'),
    duplicate: () => {
      const block = currentBlock();
      if (block) cloneBlock(familyOf(block), '已创建副本 ', true);
    },
  };
  remove.addEventListener('click', commands.remove);
  undo.addEventListener('click', commands.undo);
  redo.addEventListener('click', commands.redo);

  function frameIn(path) {
    return path.find(node => node instanceof HTMLElement && frames.get(Number(node.dataset.blockId)) === node);
  }

  function openContextMenu(x, y) {
    const hasBlock = Boolean(currentBlock());
    const stacks = history();
    contextMenu.items = [
      { label: '添加组件…', value: 'add' },
      { label: '复制板块', value: 'copy', disabled: !hasBlock },
      { label: '粘贴板块', value: 'paste', disabled: !clipboard },
      { label: '创建副本', value: 'duplicate', disabled: !hasBlock },
      { separator: true },
      { label: '撤销', value: 'undo', disabled: !stacks.undo.length },
      { label: '重做', value: 'redo', disabled: !stacks.redo.length },
      { label: '删除板块', value: 'remove', disabled: !hasBlock },
    ];
    add.close();
    focusCanvas();
    contextMenu.openAt(x, y);
  }

  viewport.addEventListener('click', event => {
    if (!isEditing || event.defaultPrevented) return;
    const path = event.composedPath();
    const frame = frameIn(path);
    select(frame ? Number(frame.dataset.blockId) : undefined);
    if (!path.some(node => node instanceof HTMLElement && node.matches('button, [role="separator"]'))) focusCanvas();
  });
  viewport.addEventListener('contextmenu', event => {
    if (!isEditing || event.defaultPrevented || frames.get(selectedId)?.hasAttribute('resizing')) return;
    event.preventDefault();
    const frame = frameIn(event.composedPath());
    select(frame ? Number(frame.dataset.blockId) : undefined);
    openContextMenu(event.clientX, event.clientY);
  });
  contextMenu.addEventListener('item-select', ({ detail: { value } }) => {
    focusCanvas();
    commands[value]?.();
  });

  function syncFullscreen() {
    const expanded = document.fullscreenElement === surface || surface.hasAttribute('data-fullscreen');
    fullscreen.setAttribute('aria-pressed', String(expanded));
    const label = expanded ? '退出全屏' : '全屏';
    fullscreen.setAttribute('aria-label', label);
    fullscreen.parentElement.label = label;
    fullscreen.firstElementChild.name = expanded ? 'fullscreen-exit' : 'fullscreen';
  }

  async function toggleFullscreen() {
    if (togglingFullscreen) return;
    togglingFullscreen = true;
    try {
      if (surface.hasAttribute('data-fullscreen')) surface.removeAttribute('data-fullscreen');
      else if (document.fullscreenElement === surface) await document.exitFullscreen();
      else {
        try {
          if (!surface.requestFullscreen) surface.setAttribute('data-fullscreen', '');
          else await surface.requestFullscreen();
        } catch { surface.setAttribute('data-fullscreen', ''); }
      }
    } catch { status.textContent = '暂时无法退出全屏'; }
    finally { togglingFullscreen = false; syncFullscreen(); }
  }

  document.addEventListener('fullscreenchange', syncFullscreen);
  fullscreen.addEventListener('click', toggleFullscreen);

  surface.addEventListener('keydown', event => {
    const path = event.composedPath();
    if (event.key === 'Escape' && event.defaultPrevented && path.includes(contextMenu)) focusCanvas();
    if (event.defaultPrevented || event.isComposing || event.altKey || add.open) return;
    if (contextMenu.hasAttribute('open')) {
      if (event.key === 'Tab') contextMenu.close();
      return;
    }
    if (path.some(node => node instanceof HTMLElement && (node.isContentEditable || node.matches('input, textarea, select, [role="textbox"]')))) return;
    if (frames.get(selectedId)?.hasAttribute('resizing')) return;
    if (event.key === 'Escape' && surface.hasAttribute('data-fullscreen')) {
      event.preventDefault(); void toggleFullscreen(); return;
    }
    if (!isEditing) return;
    const key = event.key.toLowerCase();
    const block = currentBlock();
    const modified = event.ctrlKey || event.metaKey;
    let action;
    if (modified && !event.repeat) {
      if (key === 'z') action = event.shiftKey ? commands.redo : commands.undo;
      else if (key === 'y') action = commands.redo;
      else if (key === 'c' && block && !event.shiftKey) action = commands.copy;
      else if (key === 'v' && clipboard && !event.shiftKey) action = commands.paste;
      else if (key === 'd' && block && !event.shiftKey) action = commands.duplicate;
    } else if (!modified) {
      if (block && moveKeys.has(event.key) && path.includes(viewport)) {
        const [x, y] = moveKeys.get(event.key);
        const step = event.shiftKey ? 10 : 1;
        action = () => changeGeometry(block, { x: block.x + x * step, y: block.y + y * step });
      } else if (!event.repeat) {
        if (key === 'delete' && block) action = commands.remove;
        else if (key === 'escape' && block && document.fullscreenElement !== surface) action = () => { select(undefined); focusCanvas(); };
        else if (key === 'f') action = toggleFullscreen;
        else if (key === 'contextmenu' || key === 'f10' && event.shiftKey) action = () => {
          const bounds = (frames.get(selectedId) ?? viewport).getBoundingClientRect();
          const viewportBounds = viewport.getBoundingClientRect();
          openContextMenu(Math.max(bounds.left, viewportBounds.left) + 8, Math.max(bounds.top, viewportBounds.top) + 8);
        };
      }
    }
    if (action) { event.preventDefault(); action(); }
  });

  exportButton.addEventListener('click', async () => {
    const snapshot = structuredClone(project);
    exportButton.disabled = true;
    status.textContent = '正在生成 HTML…';
    try {
      if (needsArtwork(snapshot)) {
        try { snapshot.images = await getImages(); }
        catch { status.textContent = '导出失败，示例图片加载失败。请重试。'; return; }
      }
      const [styles, runtime] = await Promise.all([assetText(styleUrl), assetText(runtimeUrl)]);
      const url = URL.createObjectURL(new Blob([pageCode(snapshot, styles, runtime)], { type: 'text/html;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `haiyue-${snapshot.kind}.html`;
      root.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = '已导出 HTML';
    } catch {
      status.textContent = '导出失败，请重试';
    } finally { exportButton.disabled = false; }
  });

  render();
}
