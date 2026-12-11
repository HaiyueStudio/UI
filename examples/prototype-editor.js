import { createPrototypeBlock, groupPrototypeBlocks, prototypeComponents, prototypeRegionLabel, prototypeTemplates, renderPrototypeFlow, setPrototypeBackground, setPrototypeBoard } from './prototype-page.js';
import { downloadPrototype, findPage, pageId, pagesOf, readPrototypeImage, restorePrototypeDrafts, restorePrototypeLocation, savePrototypeDrafts, savePrototypeLocation, validatePrototypeProject } from './prototype-project.js';
import { prototypeBounds, renderPrototypeLayers } from './prototype-layers.js';

const styleUrl = new URL('./prototype-page.css', import.meta.url);
const runtimeUrl = new URL('./vendor/prototype-page.js', import.meta.url);
const artworkUrl = new URL('./assets/prototype-studio.jpg', import.meta.url);
const geometryKeys = ['x', 'y', 'width', 'height'];
const regionSelector = '[data-prototype-region]';
const minWidth = 90;
const minHeight = 48;
const snapDistance = 8;
const minZoom = 25;
const maxZoom = 200;
const componentCategories = new Map([
  ['layout', { label: '布局与容器', types: ['split', 'card', 'tabs', 'header', 'navigation'] }],
  ['basic', { label: '基础元素', types: ['button', 'image', 'input', 'hotspot'] }],
  ['data', { label: '数据展示', types: ['metrics', 'chart', 'table'] }],
  ['content', { label: '内容与媒体', types: ['text', 'carousel', 'masonry'] }],
  ['workspace', { label: '编辑器', types: ['layers', 'stage', 'properties'] }],
  ['social', { label: '移动端', types: ['social', 'social-nav'] }],
]);
const artworkBlocks = new Set(['carousel', 'masonry', 'social']);
const moveKeys = new Map([['ArrowLeft', [-1, 0]], ['ArrowRight', [1, 0]], ['ArrowUp', [0, -1]], ['ArrowDown', [0, 1]]]);
const alignments = [
  { value: 'left', label: '左对齐', axis: 'x', fraction: 0 },
  { value: 'center', label: '水平居中', axis: 'x', fraction: .5 },
  { value: 'right', label: '右对齐', axis: 'x', fraction: 1 },
  { separator: true },
  { value: 'top', label: '顶部对齐', axis: 'y', fraction: 0 },
  { value: 'middle', label: '垂直居中', axis: 'y', fraction: .5 },
  { value: 'bottom', label: '底部对齐', axis: 'y', fraction: 1 },
];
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
  const selectionBox = find('#prototype-viewport');
  const viewport = selectionBox.shadowRoot.querySelector('[part="viewport"]');
  const board = document.createElement('div');
  selectionBox.append(board);
  const layerPanel = find('#prototype-layers');
  const layerList = find('#prototype-layer-list');
  const pageTabs = find('#prototype-page-tabs');
  const pageActions = find('#prototype-page-actions');
  const workspace = find('.prototype-workspace');
  const pageTitle = find('#prototype-page-title');
  const pageRemove = find('#prototype-page-remove');
  const layerTop = find('#prototype-layer-top');
  const layerBottom = find('#prototype-layer-bottom');
  const saveStatus = find('#prototype-save-status');
  const projectFile = find('#prototype-project-file');
  const batchPanel = find('#prototype-batch');
  const batchAction = find('#prototype-batch-action');
  const selectionCount = find('#prototype-selection-count');
  const fitSelection = find('#prototype-fit-selection');
  const paddingField = find('#prototype-padding');
  const imageField = find('#prototype-image');
  const interaction = find('#prototype-interaction');
  const actionField = find('#prototype-action');
  const targetField = find('#prototype-action-target');
  const actionText = find('#prototype-action-text');
  const inspector = find('#prototype-inspector');
  const tools = find('#prototype-add-tools');
  const blockPicker = find('#prototype-selection');
  const add = find('#prototype-add');
  const addTrigger = add.querySelector('button');
  const align = find('#prototype-align');
  const alignTrigger = align.querySelector('button');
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
  const backgroundField = find('#prototype-background');
  const backgroundReset = find('#prototype-background-reset');
  const directionField = find('#prototype-split-direction');
  const sizingField = find('#prototype-sizing');
  const snapToggle = find('#prototype-snap');
  const zoomOut = find('#prototype-zoom-out');
  const zoomReset = find('#prototype-zoom-reset');
  const zoomIn = find('#prototype-zoom-in');
  const geometryFields = new Map(geometryKeys.map(key => [key, find(`#prototype-${key}`)]));
  const canvasFields = new Map(['width', 'height'].map(key => [key, find(`#prototype-canvas-${key}`)]));
  const modeButtons = [...root.querySelectorAll('[data-prototype-mode]')];
  const projects = restorePrototypeDrafts();
  const draftHistory = new Map();
  const pageViews = new Map();
  const frames = new Map();
  const previousLocation = restorePrototypeLocation();
  if (previousLocation) template.value = previousLocation.kind;
  let draft = projects.get(template.value) ?? createProject(template.value);
  let project = findPage(draft, previousLocation?.page) ?? draft;
  let blocksByParent;
  projects.set(draft.kind, draft);
  let isEditing = true;
  let selectedId = project.blocks[0]?.id;
  let selected = new Set(selectedId ? [selectedId] : []);
  const collapsed = new Set();
  let saveTimer;
  const dirtyDrafts = new Set();
  let clipboard;
  let togglingFullscreen = false;
  let imageRequest;
  const images = [];
  let pointer;
  let move;
  let zoom = 100;
  let pageScrollFrame;
  let spaceDown = false;
  let pan;
  let ignoreCanvasClick = false;
  let marqueeTarget;
  const guides = ['x', 'y'].map(axis => {
    const line = document.createElement('span');
    line.className = 'prototype-guide';
    line.dataset.axis = axis;
    line.setAttribute('aria-hidden', 'true');
    return line;
  });

  const categories = [...componentCategories].map(([value, category]) => ({ value: `category:${value}`, label: category.label, keepOpen: true }));
  add.items = categories;
  align.items = alignments;
  for (const [dropdown, trigger] of [[add, addTrigger], [align, alignTrigger]]) {
    new MutationObserver(() => {
      trigger.setAttribute('aria-expanded', String(dropdown.open));
      if (dropdown === add && !add.open) add.items = categories;
    })
      .observe(dropdown, { attributes: true, attributeFilter: ['open'] });
  }

  const currentBlock = () => project.blocks.find(block => block.id === selectedId);
  const childrenOf = id => blocksByParent.get(id) ?? [];
  const needsArtwork = document => pagesOf(document).some(page => page.blocks.some(block => artworkBlocks.has(block.type)));
  const familyOf = block => [block, ...childrenOf(block.id).flatMap(familyOf)];
  const renderData = () => ({ ...project, kind: draft.kind, images });
  const focusCanvas = () => selectionBox.focus({ preventScroll: true });
  const canvasScale = () => zoom / 100;
  const nextBlockId = () => Math.max(0, ...project.blocks.map(block => block.id)) + 1;

  function setZoom(value, clientX, clientY) {
    const next = Math.max(minZoom, Math.min(maxZoom, Math.round(value)));
    if (!isEditing || next === zoom || pointer?.frame?.resizing || pointer?.split) return;
    const view = viewport.getBoundingClientRect();
    const before = board.getBoundingClientRect();
    const anchorX = clientX ?? view.left + viewport.clientWidth / 2;
    const anchorY = clientY ?? view.top + viewport.clientHeight / 2;
    const x = (anchorX - before.left) / canvasScale();
    const y = (anchorY - before.top) / canvasScale();
    updateZoom(next);
    const after = board.getBoundingClientRect();
    viewport.scrollBy(after.left + x * canvasScale() - anchorX, after.top + y * canvasScale() - anchorY);
  }

  function updateZoom(value) {
    zoom = value;
    board.style.setProperty('--prototype-zoom', canvasScale());
    zoomReset.textContent = `${zoom}%`;
    zoomReset.setAttribute('aria-label', `重置缩放，当前 ${zoom}%`);
    zoomOut.disabled = zoom === minZoom;
    zoomIn.disabled = zoom === maxZoom;
  }

  viewport.addEventListener('wheel', event => {
    if (!isEditing || !event.ctrlKey) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1;
    const delta = event.deltaY * unit;
    if (delta) setZoom(zoom + Math.sign(-delta) * Math.max(1, Math.round(Math.abs(delta) / 10)), event.clientX, event.clientY);
  }, { passive: false });
  zoomOut.addEventListener('click', () => setZoom(zoom - 25));
  zoomReset.addEventListener('click', () => setZoom(100));
  zoomIn.addEventListener('click', () => setZoom(zoom + 25));

  function fitCanvas(toSelection) {
    const origin = board.getBoundingClientRect();
    const scale = canvasScale();
    const boxes = toSelection ? [...selected].flatMap(id => {
      const frame = frames.get(id);
      if (!frame?.getClientRects().length) return [];
      const rect = frame.getBoundingClientRect();
      return [{ x: (rect.left - origin.left) / scale, y: (rect.top - origin.top) / scale, width: rect.width / scale, height: rect.height / scale }];
    }) : [{ x: 0, y: 0, width: project.width, height: project.height }];
    if (!boxes.length) return;
    const rect = prototypeBounds(boxes);
    setZoom(Math.floor(Math.min((viewport.clientWidth - 24) / rect.width, (viewport.clientHeight - 24) / rect.height) * 100));
    const canvas = board.getBoundingClientRect();
    const view = viewport.getBoundingClientRect();
    viewport.scrollBy(canvas.left - view.left + (rect.x + rect.width / 2) * canvasScale() - viewport.clientWidth / 2,
      canvas.top - view.top + (rect.y + rect.height / 2) * canvasScale() - viewport.clientHeight / 2);
  }
  find('#prototype-fit').addEventListener('click', () => fitCanvas(false));
  fitSelection.addEventListener('click', () => fitCanvas(true));

  function endPan() {
    if (!pan) return;
    selectionBox.removeAttribute('data-panning');
    pan = undefined;
  }
  selectionBox.addEventListener('pointerdown', event => {
    ignoreCanvasClick = false;
    if (!isEditing || !spaceDown || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    selectionBox.setPointerCapture(event.pointerId);
    pan = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
    ignoreCanvasClick = true;
    selectionBox.setAttribute('data-panning', '');
  }, { capture: true });
  selectionBox.addEventListener('pointermove', event => {
    if (pan?.pointerId === event.pointerId) viewport.scrollTo(pan.left + pan.x - event.clientX, pan.top + pan.y - event.clientY);
  });
  selectionBox.addEventListener('lostpointercapture', endPan);
  function releaseSpace() {
    spaceDown = false;
    selectionBox.removeAttribute('data-pan-ready');
  }
  window.addEventListener('keyup', event => { if (event.code === 'Space') releaseSpace(); });
  window.addEventListener('blur', () => { releaseSpace(); endPan(); });

  function history() {
    if (!draftHistory.has(draft.kind)) draftHistory.set(draft.kind, { undo: [], redo: [] });
    return draftHistory.get(draft.kind);
  }

  function snapshot() {
    const document = structuredClone(draft);
    const page = pageId(project);
    return { document, page, selectedId, selected: [...selected], blocks: findPage(document, page).blocks };
  }

  function saveDrafts() {
    if (!dirtyDrafts.size) return;
    clearTimeout(saveTimer);
    try {
      savePrototypeDrafts(projects, dirtyDrafts);
      dirtyDrafts.clear();
      saveStatus.textContent = '草稿已保存到本机';
    } catch { saveStatus.textContent = '本机存储不可用或空间不足，请导出项目 JSON。'; }
  }

  function queueSave() {
    dirtyDrafts.add(draft.kind);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveDrafts, 300);
  }
  window.addEventListener('pagehide', saveDrafts);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveDrafts(); });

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
    queueSave();
  }

  function restoreHistory(direction) {
    const stacks = history();
    const state = stacks[direction].pop();
    if (!state) return;
    stacks[direction === 'undo' ? 'redo' : 'undo'].push(snapshot());
    const changedPage = state.page !== pageId(project);
    if (changedPage) rememberPageView();
    draft = state.document;
    projects.set(draft.kind, draft);
    project = findPage(draft, state.page);
    savePrototypeLocation(draft.kind, pageId(project));
    selectedId = state.selectedId;
    selected = new Set(state.selected);
    const view = changedPage ? pageViews.get(pageViewKey()) : undefined;
    if (changedPage && isEditing) updateZoom(view?.zoom ?? 100);
    render();
    if (changedPage) restorePageScroll(view);
    queueSave();
    focusCanvas();
    status.textContent = direction === 'undo' ? '已撤销' : '已重做';
  }

  function getImages() {
    imageRequest ??= loadImages().then(result => {
      images.push(...result);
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
    if (!needsArtwork(isEditing ? project : draft)) { artworkStatus.textContent = ''; return; }
    void getImages().catch(() => { /* getImages already reports the failure. */ });
  }

  function writeGeometry(block, rect) {
    for (const key of geometryKeys) block[key] = Math.round(rect[key]);
  }

  function applyGeometry(frame, rect) {
    return frame.setRect({ ...rect, x: Math.max(0, rect.x), y: Math.max(0, rect.y) });
  }

  function clearGuides() {
    for (const line of guides) line.remove();
  }

  function snapPosition(block, rect, target, withinTarget = target === board, showGuides = false) {
    if (showGuides) clearGuides();
    if (!snapToggle.checked || block.fill) return rect;
    const siblings = childrenOf(block.parentId).filter(item => item.id !== block.id && item.region === block.region && !item.hidden && !selected.has(item.id));
    if (!siblings.length) return rect;

    const maxX = withinTarget ? Math.max(0, target.scrollLeft + target.clientWidth - rect.width) : Infinity;
    const maxY = withinTarget ? Math.max(0, target.scrollTop + target.clientHeight - rect.height) : Infinity;
    const tolerance = snapDistance / canvasScale();
    const aligned = { ...rect };
    for (const [axis, limit, sizeKey, cross, crossSize, total, line] of [
      ['x', maxX, 'width', 'y', 'height', target.clientWidth, guides[0]],
      ['y', maxY, 'height', 'x', 'width', target.clientHeight, guides[1]],
    ]) {
      const position = Math.min(limit, Math.max(0, Math.round(rect[axis])));
      let closest = position;
      let distance = Infinity;
      let guide;
      const size = rect[sizeKey];
      const consider = (value, mark) => {
        const candidate = Math.round(value);
        const gap = Math.abs(candidate - position);
        if (candidate >= 0 && candidate <= limit && gap <= tolerance && gap < distance) {
          closest = candidate;
          distance = gap;
          guide = mark;
        }
      };
      for (const sibling of siblings) {
        const start = sibling.fill ? 0 : sibling[axis];
        const span = sibling.fill ? total : sibling[sizeKey];
        for (const fraction of [0, .5, 1]) consider(start + span * fraction - size * fraction, start + span * fraction);
        consider(start - size, start);
        consider(start + span, start + span);
      }
      const neighbors = siblings.filter(item => !item.fill && item[cross] < rect[cross] + rect[crossSize] &&
        item[cross] + item[crossSize] > rect[cross]).sort((a, b) => a[axis] - b[axis]);
      for (let index = 1; index < neighbors.length; index++) {
        const end = neighbors[index - 1][axis] + neighbors[index - 1][sizeKey];
        const start = neighbors[index][axis];
        const gap = start - end;
        if (gap < 0) continue;
        consider(end - neighbors[index - 1][sizeKey] - gap - size, end - neighbors[index - 1][sizeKey]);
        consider(start + neighbors[index][sizeKey] + gap, start + neighbors[index][sizeKey]);
        if (gap >= size) consider((end + start - size) / 2, (end + start) / 2);
      }
      if (showGuides && guide !== undefined) {
        line.style.setProperty('--position', `${guide}px`);
        target.append(line);
      }
      aligned[axis] = closest;
    }
    return aligned.x === rect.x && aligned.y === rect.y ? rect : aligned;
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
    remove.disabled = !editableSelection().length;
    titleField.disabled = !block || Boolean(block.locked);
    drawSelection(selected);
    titleField.value = block?.title ?? '';
    textField.value = block?.text ?? '';
    textField.parentElement.firstChild.textContent = block?.type === 'input' ? '占位文字' : block?.type === 'button' ? '按钮文案' : '正文';
    textField.disabled = !block || block.locked || !prototypeComponents[block.type].editableText;
    directionField.parentElement.hidden = block?.type !== 'split';
    directionField.value = block?.direction ?? 'horizontal';
    directionField.disabled = Boolean(block?.locked);
    sizingField.disabled = !block || Boolean(block.locked);
    sizingField.value = block?.fill ? 'fill' : 'fixed';
    alignTrigger.disabled = align.disabled = !block || Boolean(block.fill || block.locked);
    fitSelection.disabled = ![...selected].some(id => frames.get(id)?.getClientRects().length);
    selectionCount.value = `已选 ${selected.size} 个板块`;
    batchPanel.hidden = selected.size < 2;
    batchAction.disabled = !batchBlocks().length;
    paddingField.parentElement.hidden = block?.type !== 'card';
    paddingField.disabled = Boolean(block?.locked);
    paddingField.value = block?.padding ?? 0;
    imageField.parentElement.hidden = block?.type !== 'image';
    imageField.disabled = Boolean(block?.locked);
    syncInteraction(block);
    syncGeometry(block);
    syncBackground(block);
    syncLayers();
  }

  function syncBackground(block) {
    backgroundField.disabled = !block || Boolean(block.locked);
    backgroundReset.disabled = !block?.background || Boolean(block.locked);
    backgroundField.value = block?.background || getComputedStyle(board).getPropertyValue('--prototype-surface').trim();
  }

  function syncGeometry(block) {
    const fixed = block && !block.fill;
    for (const [key, field] of geometryFields) {
      field.value = fixed ? String(block[key]) : '';
      field.disabled = !fixed || Boolean(block.locked);
    }
  }

  function syncCanvasFields() {
    for (const [key, field] of canvasFields) field.value = String(project[key]);
  }

  function drawSelection(keys) {
    for (const [id, frame] of frames) frame.toggleAttribute('data-selected', keys.has(id));
  }

  function setSelection(keys, lead) {
    selected = new Set(keys);
    selectedId = selected.has(lead) ? lead : [...selected].at(-1);
    selectionBox.selectedKeys = [...selected].map(String);
    syncSelection();
  }

  function select(id, toggle = false) {
    if (!toggle) {
      if (selectedId !== id || selected.size > 1) setSelection(id ? [id] : [], id);
    } else if (id) {
      const keys = new Set(selected);
      if (!keys.delete(id)) keys.add(id);
      setSelection(keys, id);
    }
  }

  const editableSelection = () => project.blocks.filter(block => selected.has(block.id) && !block.locked && !block.hidden);
  const samePlacement = (a, b) => a.parentId === b.parentId && a.region === b.region;
  function batchBlocks() {
    const blocks = editableSelection();
    return blocks.length > 1 && blocks.length === selected.size && blocks.every(block => !block.fill && samePlacement(block, blocks[0])) ? blocks : [];
  }

  function syncLayers() {
    const block = currentBlock();
    const siblings = block ? childrenOf(block.parentId).filter(item => samePlacement(block, item)) : [];
    layerTop.disabled = !block || block.locked || siblings.at(-1) === block;
    layerBottom.disabled = !block || block.locked || siblings[0] === block;
    renderPrototypeLayers(layerList, childrenOf, {
      selected, collapsed,
      select(id, toggle) { select(id, toggle); revealFrame(frames.get(id)); },
      collapse(id) { if (!collapsed.delete(id)) collapsed.add(id); syncLayers(); },
      toggle(block, key) {
        remember(snapshot());
        block[key] = !block[key];
        const frame = frames.get(block.id);
        frame.hidden = Boolean(block.hidden);
        frame.disabled = Boolean(block.locked);
        syncSelection();
      },
      reorder(source, target, above) { reorderLayer(source, target, above); },
    });
  }

  function reorderLayer(sourceId, targetId, above) {
    const source = project.blocks.find(block => block.id === sourceId);
    const target = project.blocks.find(block => block.id === targetId);
    if (!source || !target || source === target || source.locked || !samePlacement(source, target)) return;
    remember(snapshot());
    project.blocks.splice(project.blocks.indexOf(source), 1);
    project.blocks.splice(project.blocks.indexOf(target) + Number(above), 0, source);
    blocksByParent = groupPrototypeBlocks(project.blocks);
    syncLayers();
    syncLayerOrder();
  }

  function syncLayerOrder() {
    project.blocks.forEach((block, index) => frames.get(block.id)?.style.setProperty('--block-layer', index + 1));
  }

  for (const [button, top] of [[layerTop, true], [layerBottom, false]]) button.addEventListener('click', () => {
    const block = currentBlock();
    const siblings = childrenOf(block.parentId).filter(item => samePlacement(block, item));
    reorderLayer(block.id, (top ? siblings.at(-1) : siblings[0]).id, top);
  });

  function placementFor(block) {
    return block.parentId
      ? frames.get(block.parentId).querySelector(`:scope > .prototype-container > * > [data-prototype-region="${block.region}"]`)
      : board;
  }

  function placeFrame(frame, block) {
    const placement = placementFor(block);
    placement.append(frame);
    updateFrameSizing(frame, block);
  }

  function updateFrameSizing(frame, block) {
    const fill = Boolean(block.fill);
    frame.toggleAttribute('data-fill', fill);
    frame.resizable = frame.keyboard = !fill;
    frame.bounds = !fill && frame.parentElement === board ? board : 'none';
    return applyGeometry(frame, fill ? { ...block, x: 0, y: 0 } : block);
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
    const target = drag.group ? drag.frame.parentElement : findDropTarget(drag);
    if (target === drag.target) return;
    clearGuides();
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
    clearGuides();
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
    const x = target.scrollLeft + Math.min(target.clientWidth - width, (drag.clientX - box.left) / canvasScale() - drag.offsetX * width / drag.width);
    const y = target.scrollTop + Math.min(target.clientHeight - height, (drag.clientY - box.top) / canvasScale() - drag.offsetY * height / drag.height);
    const rect = { x: Math.max(0, x), y: Math.max(0, y), width, height };
    writeGeometry(block, snapPosition(block, rect, target, true));
    project.blocks.splice(project.blocks.indexOf(block), 1);
    project.blocks.push(block);
    blocksByParent = groupPrototypeBlocks(project.blocks);
    placeFrame(frame, block);
    if (!block.fill) writeGeometry(block, frame.rect);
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
    if (!isEditing || event.defaultPrevented || !event.isPrimary || event.button !== 0) return;
    const path = event.composedPath();
    const split = path[0]?.matches?.('[part~="bar"]') ? path.find(node => node.localName === 'hy-split') : undefined;
    pointer = { event, frame: frameIn(path), split, target: path[0] };
    marqueeTarget = path.find(node => node.matches?.(regionSelector)) ?? board;
  }, { capture: true });

  selectionBox.getItems = () => {
    const area = viewport.getBoundingClientRect();
    return [...frames].flatMap(([id, frame]) => {
      if (frame.parentElement !== marqueeTarget || frame.disabled || !frame.getClientRects().length) return [];
      const rect = frame.getBoundingClientRect();
      return [{ key: String(id), rect: { x: rect.left - area.left - viewport.clientLeft + viewport.scrollLeft,
        y: rect.top - area.top - viewport.clientTop + viewport.scrollTop, width: rect.width, height: rect.height } }];
    });
  };
  selectionBox.addEventListener('selection-start', event => {
    if (spaceDown || !pointer || (pointer.frame && pointer.target !== marqueeTarget)) event.preventDefault();
  });
  selectionBox.addEventListener('selection-preview', event => drawSelection(new Set(event.detail.keys.map(Number))));
  selectionBox.addEventListener('selection-end', event => {
    if (event.detail.cancelled) { drawSelection(selected); return; }
    ignoreCanvasClick = true;
    setSelection(event.detail.keys.map(Number), selectedId);
    focusCanvas();
  });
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
    frame.hidden = Boolean(block.hidden);
    frame.disabled = Boolean(block.locked);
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
      if (!event.defaultPrevented && event.button === 0 && !event.shiftKey && !event.ctrlKey && !event.metaKey &&
          !selected.has(block.id) && frameIn(event.composedPath()) === frame) select(block.id);
    });
    frame.addEventListener('focusin', event => {
      if (!pointer && !selected.has(block.id) && frameIn(event.composedPath()) === frame) select(block.id);
    });
    frame.addEventListener('resize-start', event => {
      if (event.composedPath()[0] !== frame) return;
      if (pointer?.frame !== frame) { event.preventDefault(); return; }
      if (spaceDown || block.locked || pointer.event.shiftKey || pointer.event.ctrlKey || pointer.event.metaKey) { event.preventDefault(); return; }
      if (!selected.has(block.id)) select(block.id);
      beforeDrag = snapshot();
      if (event.detail.handle === 'move') {
        const box = frame.getBoundingClientRect();
        const { pointerId, clientX, clientY } = pointer.event;
        move = { frame, pointerId, clientX, clientY, offsetX: clientX - box.left, offsetY: clientY - box.top, width: box.width, height: box.height };
        const blocks = batchBlocks();
        if (blocks.length) {
          const originals = beforeDrag.blocks.filter(item => selected.has(item.id));
          move.group = { blocks, originals, anchor: originals.find(item => item.id === block.id) };
        }
      }
    });
    frame.addEventListener('resize', event => {
      if (event.composedPath()[0] !== frame || event.detail.source === 'api' || block.fill) return;
      const parent = frame.parentElement;
      const withinParent = move?.frame === frame && move.started && (!move.target || move.target === parent);
      const candidate = withinParent ? snapPosition(block, event.detail, parent, undefined, true) : event.detail;
      if (move?.frame === frame && move.group) {
        translateBlocks(move.group.blocks, candidate.x - move.group.anchor.x, candidate.y - move.group.anchor.y, move.group.originals);
        syncGeometry(currentBlock());
        return;
      }
      const rect = candidate !== event.detail || candidate.x < 0 || candidate.y < 0 ? applyGeometry(frame, candidate) : candidate;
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
      if (drag?.started) ignoreCanvasClick = true;
      if (drag?.group) {
        const { blocks, originals, anchor } = drag.group;
        if (event.detail.cancelled) translateBlocks(blocks, 0, 0, originals);
        else {
          if (drag.target) {
            const bounds = drag.target.getBoundingClientRect();
            const rect = snapPosition(block, { ...anchor,
              x: drag.target.scrollLeft + (drag.clientX - bounds.left - drag.offsetX) / canvasScale(),
              y: drag.target.scrollTop + (drag.clientY - bounds.top - drag.offsetY) / canvasScale(),
            }, drag.target);
            translateBlocks(blocks, rect.x - anchor.x, rect.y - anchor.y, originals);
          }
          if (blocks.some((item, index) => item.x !== originals[index].x || item.y !== originals[index].y)) remember(before);
        }
      } else if (drag?.target && drag.target !== frame.parentElement && !event.detail.cancelled) {
        moveToRegion(block, drag, origin);
        remember(before);
      } else if (block.fill) {
        applyGeometry(frame, { ...block, x: 0, y: 0 });
      } else if (event.detail.cancelled || (block.parentId && drag?.started && !drag.target)) {
        writeGeometry(block, applyGeometry(frame, origin));
      } else {
        if (drag?.target) {
          const bounds = drag.target.getBoundingClientRect();
          const rect = { ...origin,
            x: drag.target.scrollLeft + (drag.clientX - bounds.left - drag.offsetX) / canvasScale(),
            y: drag.target.scrollTop + (drag.clientY - bounds.top - drag.offsetY) / canvasScale(),
          };
          writeGeometry(block, applyGeometry(frame, snapPosition(block, rect, drag.target)));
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
    cancelAnimationFrame(pageScrollFrame);
    blocksByParent = groupPrototypeBlocks(project.blocks);
    syncLayerOrder();
    clearMove();
    frames.clear();
    contextMenu.close();
    add.close();
    align.close();
    backgroundField.open = false;
    inspector.hidden = !isEditing;
    layerPanel.hidden = !isEditing;
    tools.hidden = !isEditing;
    pageActions.hidden = !isEditing;
    pageTabs.toggleAttribute('data-preview', !isEditing);
    selectionBox.disabled = !isEditing;
    selectionBox.selectedKeys = [...selected].map(String);
    syncPages();
    for (const button of modeButtons) button.setAttribute('aria-pressed', String((button.dataset.prototypeMode === 'edit') === isEditing));
    if (isEditing) {
      setPrototypeBoard(board, renderData());
      board.classList.add('prototype-edit-board');
      board.replaceChildren();
      for (const block of childrenOf()) renderFrame(block);
      syncLayerOrder();
      revealTabs(frames.get(selectedId));
      syncSelection(true);
      syncCanvasFields();
    } else renderPrototypeFlow(board, { ...draft, images }, pageId(project), id => {
      if (pageId(project) !== id) {
        project = findPage(draft, id);
        selectedId = project.blocks[0]?.id;
        selected = new Set(selectedId ? [selectedId] : []);
        syncActivePageTab();
        restorePageScroll();
      }
    });
    updateHistoryControls();
    requestImages();
  }

  template.addEventListener('change', () => {
    rememberPageView();
    if (!projects.has(template.value)) projects.set(template.value, createProject(template.value));
    draft = projects.get(template.value);
    status.textContent = '';
    switchPage(draft);
  });

  function syncPages() {
    const options = pagesOf(draft).map(page => ({ label: page.title, value: pageId(page) }));
    const previous = pageTabs.options;
    if (previous.length !== options.length || options.some((option, index) =>
      option.value !== previous[index].value || option.label !== previous[index].label)) pageTabs.options = options;
    syncActivePageTab();
    pageTitle.value = project.title;
    pageRemove.disabled = project === draft;
  }

  function syncActivePageTab() {
    const id = pageId(project);
    if (workspace.slot !== id) workspace.slot = id;
    if (pageTabs.value !== id) pageTabs.value = id;
    const strip = pageTabs.shadowRoot.querySelector('[role="tablist"]');
    const active = strip.querySelector('[aria-selected="true"]');
    if (!active) return;
    const { left, right } = active.getBoundingClientRect();
    const bounds = strip.getBoundingClientRect();
    if (left < bounds.left) strip.scrollBy(left - bounds.left, 0);
    else if (right > bounds.right) strip.scrollBy(right - bounds.right, 0);
  }

  const pageViewKey = () => `${draft.kind}:${pageId(project)}`;

  function rememberPageView() {
    if (!isEditing) return;
    pageViews.set(pageViewKey(), { zoom, left: viewport.scrollLeft, top: viewport.scrollTop,
      selectedId, selected: [...selected], collapsed: [...collapsed] });
  }

  function restorePageScroll({ left = 0, top = 0 } = {}) {
    cancelAnimationFrame(pageScrollFrame);
    viewport.scrollTo(left, top);
    // The viewport moves between slots. WebKit can restore its previous scroll after reassignment.
    pageScrollFrame = requestAnimationFrame(() => viewport.scrollTo(left, top));
  }

  function switchPage(page) {
    if (!page) return;
    project = page;
    savePrototypeLocation(draft.kind, pageId(project));
    const view = isEditing ? pageViews.get(pageViewKey()) : undefined;
    const ids = new Set(project.blocks.map(block => block.id));
    selected = new Set(view ? view.selected.filter(id => ids.has(id)) : [...ids].slice(0, 1));
    selectedId = selected.has(view?.selectedId) ? view.selectedId : [...selected].at(-1);
    collapsed.clear();
    for (const id of view?.collapsed ?? []) if (ids.has(id)) collapsed.add(id);
    if (isEditing) updateZoom(view?.zoom ?? 100);
    render();
    restorePageScroll(view);
  }

  pageTabs.beforeChange = rememberPageView;
  pageTabs.addEventListener('tab-change', event => {
    if (event.target === pageTabs) switchPage(findPage(draft, event.detail.value));
  });
  find('#prototype-page-add').addEventListener('click', () => {
    rememberPageView();
    remember(snapshot());
    const page = { id: crypto.randomUUID(), title: `页面 ${pagesOf(draft).length + 1}`, width: project.width, height: project.height, blocks: [] };
    (draft.pages ??= []).push(page);
    switchPage(page);
    pageTitle.focus();
    pageTitle.select();
  });
  pageRemove.addEventListener('click', () => {
    if (project === draft) return;
    rememberPageView();
    remember(snapshot());
    const pages = pagesOf(draft);
    const index = pages.indexOf(project);
    const next = pages[index + 1] ?? pages[index - 1];
    const removed = project.id;
    draft.pages = draft.pages.filter(page => page !== project);
    for (const page of pagesOf(draft)) for (const block of page.blocks) {
      if (block.target === removed) {
        delete block.target;
        if (block.action === 'page') delete block.action;
      }
    }
    switchPage(next);
    focusCanvas();
  });
  pageTitle.addEventListener('change', () => {
    const title = pageTitle.value.trim();
    if (title && title !== project.title) {
      remember(snapshot());
      project.title = title;
      syncInteraction(currentBlock());
    }
    syncPages();
  });

  for (const button of modeButtons) button.addEventListener('click', () => {
    const edit = button.dataset.prototypeMode === 'edit';
    if (edit === isEditing) return;
    rememberPageView();
    isEditing = edit;
    status.textContent = '';
    if (edit) switchPage(project);
    else render();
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
    if (block.locked) return;
    const frame = frames.get(block.id);
    const changed = applyGeometry(frame, { ...block, ...partial });
    if (geometryKeys.some(key => block[key] !== Math.round(changed[key]))) {
      remember(snapshot());
      writeGeometry(block, changed);
    }
    syncGeometry(block);
  }

  function translateBlocks(blocks, dx, dy, originals = blocks) {
    const bounds = prototypeBounds(originals);
    const root = !blocks[0].parentId;
    const x = Math.max(-bounds.x, root ? Math.min(dx, project.width - bounds.x - bounds.width) : dx);
    const y = Math.max(-bounds.y, root ? Math.min(dy, project.height - bounds.y - bounds.height) : dy);
    blocks.forEach((block, index) => {
      const origin = originals[index];
      writeGeometry(block, applyGeometry(frames.get(block.id), { ...origin, x: origin.x + x, y: origin.y + y }));
    });
  }

  function applyBatch(action) {
    const blocks = batchBlocks();
    if (!blocks.length) return;
    const bounds = prototypeBounds(blocks);
    if (action === 'group') {
      remember(snapshot());
      const { parentId, region } = blocks[0];
      const group = { ...bounds, id: nextBlockId(), type: 'group', title: '编组', text: '', parentId, region };
      project.blocks.splice(project.blocks.indexOf(blocks.at(-1)) + 1, 0, group);
      for (const block of blocks) {
        block.x -= bounds.x;
        block.y -= bounds.y;
        block.parentId = group.id;
        block.region = 'body';
      }
      selectedId = group.id;
      selected = new Set([group.id]);
      render();
      focusCanvas();
      return;
    }
    const alignment = alignments.find(item => item.value === action);
    const changes = new Map();
    if (alignment?.axis) {
      const { axis, fraction } = alignment;
      const size = axis === 'x' ? 'width' : 'height';
      for (const block of blocks) changes.set(block, { [axis]: bounds[axis] + (bounds[size] - block[size]) * fraction });
    } else if (action === 'distribute-x' || action === 'distribute-y') {
      if (blocks.length < 3) { status.textContent = '等距分布需要至少三个板块'; return; }
      const axis = action.at(-1);
      const size = axis === 'x' ? 'width' : 'height';
      const sorted = blocks.toSorted((a, b) => a[axis] - b[axis]);
      const gap = (bounds[size] - sorted.reduce((total, block) => total + block[size], 0)) / (blocks.length - 1);
      if (gap < 0) { status.textContent = '当前范围不足以无重叠分布这些板块'; return; }
      let position = bounds[axis];
      for (const block of sorted) { changes.set(block, { [axis]: position }); position += block[size] + gap; }
    } else if (action === 'size') {
      const { width, height } = currentBlock();
      for (const block of blocks) changes.set(block, { width, height });
    }
    if (!changes.size) return;
    remember(snapshot());
    for (const [block, partial] of changes) writeGeometry(block, applyGeometry(frames.get(block.id), { ...block, ...partial }));
    syncGeometry(currentBlock());
  }

  batchAction.addEventListener('change', () => {
    const action = batchAction.value;
    batchAction.value = '';
    applyBatch(action);
  });

  for (const [key, field] of geometryFields) field.addEventListener('change', () => {
    const block = currentBlock();
    if (!block || block.fill || !Number.isFinite(field.valueAsNumber)) { syncGeometry(block); return; }
    changeGeometry(block, { [key]: field.valueAsNumber });
  });

  for (const [key, field] of canvasFields) {
    const resizeCanvas = () => {
      const size = Math.max(Number(field.min), Math.round(field.valueAsNumber));
      if (isEditing && Number.isSafeInteger(size) && size !== project[key]) {
        remember(snapshot());
        project[key] = size;
        board.style.setProperty(`--prototype-${key}`, `${size}px`);
        for (const block of childrenOf()) {
          if (!block.fill) writeGeometry(block, applyGeometry(frames.get(block.id), block));
        }
        syncGeometry(currentBlock());
      }
      field.value = String(project[key]);
    };
    field.addEventListener('change', resizeCanvas);
    field.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      resizeCanvas();
    });
  }

  sizingField.addEventListener('change', () => {
    const block = currentBlock();
    const fill = sizingField.value === 'fill';
    if (!block || fill === Boolean(block.fill)) return;
    remember(snapshot());
    block.fill = fill;
    const rect = updateFrameSizing(frames.get(block.id), block);
    if (!fill) writeGeometry(block, rect);
    syncSelection();
  });

  align.addEventListener('item-select', ({ detail: { value } }) => {
    const block = currentBlock();
    const alignment = alignments.find(item => item.value === value);
    if (!block || block.fill || !alignment?.axis) return;
    const { axis, fraction } = alignment;
    const container = placementFor(block);
    const space = axis === 'x' ? container.clientWidth - block.width : container.clientHeight - block.height;
    changeGeometry(block, { [axis]: Math.round(Math.max(0, space) * fraction) });
  });

  function changeBackground(color) {
    const block = currentBlock();
    if (!block || block.locked || color === (block.background ?? '')) return;
    remember(snapshot());
    block.background = color;
    setPrototypeBackground(frames.get(block.id).firstElementChild, color);
    syncBackground(block);
  }

  backgroundField.addEventListener('value-change', ({ detail: { value } }) => changeBackground(value));
  backgroundReset.addEventListener('click', () => changeBackground(''));

  function syncInteraction(block) {
    const available = block?.type === 'button' || block?.type === 'hotspot';
    interaction.hidden = !available;
    actionField.disabled = Boolean(block?.locked);
    targetField.disabled = actionText.disabled = actionField.disabled;
    actionField.value = block?.action ?? '';
    targetField.parentElement.hidden = block?.action !== 'page';
    actionText.parentElement.hidden = block?.action !== 'dialog';
    targetField.replaceChildren(new Option('选择页面', ''), ...pagesOf(draft).filter(page => page !== project)
      .map(page => new Option(page.title, pageId(page))));
    targetField.value = block?.target ?? '';
    actionText.value = block?.actionText ?? '';
  }

  function changeProperty(block, key, value) {
    if (!block || block.locked || block[key] === value) return false;
    remember(snapshot());
    block[key] = value;
    return true;
  }

  for (const [key, field] of [['action', actionField], ['target', targetField], ['actionText', actionText]]) {
    field.addEventListener('change', () => {
      const block = currentBlock();
      if (changeProperty(block, key, field.value)) syncInteraction(block);
    });
  }
  paddingField.addEventListener('change', () => {
    const block = currentBlock();
    const value = Math.max(0, Math.round(paddingField.valueAsNumber));
    if (block?.type !== 'card' || !Number.isFinite(value)) { paddingField.value = block?.padding ?? 0; return; }
    if (changeProperty(block, 'padding', value)) frames.get(block.id).firstElementChild.style.setProperty('--prototype-card-padding', `${value}px`);
  });
  imageField.addEventListener('change', async () => {
    const file = imageField.files[0];
    imageField.value = '';
    const block = currentBlock();
    const originalPage = project;
    if (!file || block?.type !== 'image' || block.locked) return;
    try {
      const source = await readPrototypeImage(file);
      if (originalPage !== project || !project.blocks.includes(block) || !changeProperty(block, 'source', source)) return;
      const content = createPrototypeBlock(block, renderData(), true);
      content.inert = true;
      frames.get(block.id)?.firstElementChild.replaceWith(content);
    } catch { status.textContent = '无法读取图片，请选择 PNG、JPEG、GIF、WebP 或 AVIF 文件。'; }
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
    const id = nextBlockId();
    const item = { ...source, id };
    if (!item.parentId) {
      item.width = Math.min(item.width, project.width);
      item.x = Math.min(item.x, project.width - item.width);
      project.height = Math.max(project.height, item.y + item.height + 16);
      board.style.setProperty('--prototype-height', `${project.height}px`);
      syncCanvasFields();
    }
    const ids = new Map([[source.id, id], ...descendants.map((block, index) => [block.id, id + index + 1])]);
    project.blocks.push(item, ...descendants.map(block => ({ ...block, id: ids.get(block.id), parentId: ids.get(block.parentId) })));
    blocksByParent = groupPrototypeBlocks(project.blocks);
    const frame = renderFrame(item);
    selectedId = id;
    selected = new Set([id]);
    selectionBox.selectedKeys = [String(id)];
    syncLayerOrder();
    syncSelection(true);
    requestImages();
    revealFrame(frame);
  }

  add.addEventListener('item-select', ({ detail: { value: type } }) => {
    const category = type.startsWith('category:') && componentCategories.get(type.slice('category:'.length));
    if (category) {
      add.items = [
        { value: 'categories', label: '返回分类', keepOpen: true },
        { separator: true },
        ...category.types.map(value => ({ value, label: prototypeComponents[value].title })),
      ];
      return;
    }
    if (type === 'categories') { add.items = categories; return; }
    const definition = prototypeComponents[type];
    if (!isEditing || !definition) return;
    const y = Math.max(0, ...childrenOf().map(block => block.y + block.height)) + 16;
    const { title, width, height } = definition;
    insertBlocks([{ type, title, width: Math.max(minWidth, Math.min(width, project.width - 32)), height, text: '', x: 16, y }]);
    status.textContent = `已添加${definition.title}`;
  });

  function deleteBlock() {
    const roots = selectionRoots(editableSelection()).filter(block => !familyOf(block).some(item => item.locked));
    if (!roots.length) return;
    const first = roots[0];
    const index = project.blocks.indexOf(first);
    remember(snapshot());
    const family = new Set(roots.flatMap(familyOf));
    project.blocks = project.blocks.filter(block => !family.has(block));
    blocksByParent = groupPrototypeBlocks(project.blocks);
    if (!needsArtwork(project)) artworkStatus.textContent = '';
    for (const block of family) { frames.get(block.id)?.remove(); frames.delete(block.id); }
    selectedId = first.parentId ?? project.blocks[Math.min(index, project.blocks.length - 1)]?.id;
    selected = new Set(selectedId ? [selectedId] : []);
    selectionBox.selectedKeys = [...selected].map(String);
    syncSelection(true);
    syncLayerOrder();
    status.textContent = roots.length === 1 ? `已删除${first.title}` : `已删除 ${roots.length} 个板块`;
    focusCanvas();
  }

  function copyBlock() {
    const roots = selectionRoots(project.blocks.filter(block => selected.has(block.id)));
    if (!roots.length) return;
    clipboard = { kind: draft.kind, families: roots.map(block => familyOf(block).map(item => ({ ...item }))) };
    status.textContent = `已复制 ${roots.length} 个板块`;
  }

  function selectionRoots(blocks) {
    const ids = new Set(blocks.map(block => block.id));
    const byId = new Map(project.blocks.map(block => [block.id, block]));
    return blocks.filter(block => {
      for (let parent = byId.get(block.parentId); parent; parent = byId.get(parent.parentId)) if (ids.has(parent.id)) return false;
      return true;
    });
  }

  function cloneBlocks(families, keepRegion = false, kind = draft.kind) {
    if (!families?.length) return;
    remember(snapshot());
    let nextId = nextBlockId();
    let bottom = Math.max(0, ...childrenOf().map(block => block.y + block.height)) + 16;
    const copies = [];
    for (const [source, ...descendants] of families) {
      const copy = { ...source, id: nextId++, x: source.x + 16, y: source.y + 16 };
      if (copy.parentId && !keepRegion) {
        delete copy.parentId;
        delete copy.region;
        copy.x = 16;
        copy.y = bottom;
        bottom += copy.height + 16;
      }
      if (!copy.parentId) {
        copy.width = Math.min(copy.width, project.width);
        copy.x = Math.min(copy.x, project.width - copy.width);
        project.height = Math.max(project.height, copy.y + copy.height + 16);
      }
      const ids = new Map([[source.id, copy.id], ...descendants.map(block => [block.id, nextId++])]);
      const family = [copy, ...descendants.map(block => ({ ...block, id: ids.get(block.id), parentId: ids.get(block.parentId) }))];
      for (const item of family) if (item.action === 'page' && (kind !== draft.kind || !findPage(draft, item.target))) {
        delete item.target;
        delete item.action;
      }
      copies.push(copy.id);
      project.blocks.push(...family);
    }
    selectedId = copies.at(-1);
    selected = new Set(copies);
    render();
    revealFrame(frames.get(selectedId));
    focusCanvas();
  }

  function ungroup() {
    const group = currentBlock();
    if (group?.type !== 'group' || group.locked) return;
    remember(snapshot());
    const members = childrenOf(group.id);
    for (const child of members) {
      if (child.fill) { child.fill = false; child.x = 0; child.y = 0; child.width = group.width; child.height = group.height; }
      child.x += group.x;
      child.y += group.y;
      child.parentId = group.parentId;
      child.region = group.region;
    }
    project.blocks = project.blocks.filter(block => !members.includes(block));
    project.blocks.splice(project.blocks.indexOf(group), 1, ...members);
    selected = new Set(members.map(block => block.id));
    selectedId = members.at(-1)?.id;
    render();
    focusCanvas();
  }

  const commands = {
    add: () => { addTrigger.focus({ preventScroll: true }); addTrigger.click(); },
    remove: deleteBlock,
    undo: () => restoreHistory('undo'),
    redo: () => restoreHistory('redo'),
    copy: copyBlock,
    paste: () => cloneBlocks(clipboard?.families, false, clipboard?.kind),
    duplicate: () => cloneBlocks(selectionRoots(project.blocks.filter(block => selected.has(block.id))).map(familyOf), true),
    group: () => applyBatch('group'),
    ungroup,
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
      { label: '编组', value: 'group', disabled: !batchBlocks().length },
      { label: '取消编组', value: 'ungroup', disabled: currentBlock()?.type !== 'group' || currentBlock()?.locked },
      { separator: true },
      { label: '撤销', value: 'undo', disabled: !stacks.undo.length },
      { label: '重做', value: 'redo', disabled: !stacks.redo.length },
      { label: '删除板块', value: 'remove', disabled: !hasBlock },
    ];
    add.close();
    align.close();
    focusCanvas();
    contextMenu.openAt(x, y);
  }

  viewport.addEventListener('click', event => {
    if (!isEditing || event.defaultPrevented || ignoreCanvasClick) return;
    const path = event.composedPath();
    const frame = frameIn(path);
    select(frame ? Number(frame.dataset.blockId) : undefined, event.shiftKey || event.ctrlKey || event.metaKey);
    if (!path.some(node => node instanceof HTMLElement && node.matches('button, [role="separator"]'))) focusCanvas();
  });
  viewport.addEventListener('contextmenu', event => {
    if (!isEditing || event.defaultPrevented || frames.get(selectedId)?.hasAttribute('resizing')) return;
    event.preventDefault();
    const frame = frameIn(event.composedPath());
    const id = frame ? Number(frame.dataset.blockId) : undefined;
    if (!selected.has(id)) select(id);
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
    if (event.defaultPrevented || event.isComposing || event.altKey || add.open || align.open || backgroundField.open) return;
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
    if (event.code === 'Space' && !modified && path.includes(selectionBox)) {
      event.preventDefault();
      spaceDown = true;
      selectionBox.setAttribute('data-pan-ready', '');
      return;
    }
    let action;
    if (modified && !event.repeat) {
      if (key === 'z') action = event.shiftKey ? commands.redo : commands.undo;
      else if (key === 'y') action = commands.redo;
      else if (key === 'c' && block && !event.shiftKey) action = commands.copy;
      else if (key === 'v' && clipboard && !event.shiftKey) action = commands.paste;
      else if (key === 'd' && block && !event.shiftKey) action = commands.duplicate;
      else if (key === 'g' && block) action = event.shiftKey ? commands.ungroup : commands.group;
      else if (key === 'a' && path.includes(selectionBox)) action = () => {
        const blocks = childrenOf(block?.parentId).filter(item => !item.hidden && !item.locked && item.region === block?.region);
        setSelection(blocks.map(item => item.id), selectedId);
      };
    } else if (!modified) {
      if (block && !block.fill && !block.locked && moveKeys.has(event.key) && path.includes(selectionBox)) {
        const [x, y] = moveKeys.get(event.key);
        const step = event.shiftKey ? 10 : 1;
        action = () => {
          const blocks = batchBlocks();
          if (blocks.length) {
            const before = snapshot();
            translateBlocks(blocks, x * step, y * step);
            if (blocks.some(item => {
              const origin = before.blocks.find(record => record.id === item.id);
              return item.x !== origin.x || item.y !== origin.y;
            })) remember(before);
            syncGeometry(block);
          } else if (selected.size === 1) changeGeometry(block, { x: block.x + x * step, y: block.y + y * step });
        };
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

  find('#prototype-save-project').addEventListener('click', () => {
    downloadPrototype(root, JSON.stringify({ version: 1, project: draft }, null, 2), `haiyue-${draft.kind}.json`, 'application/json');
    status.textContent = '已导出项目 JSON';
  });
  find('#prototype-load-project').addEventListener('click', () => projectFile.click());
  projectFile.addEventListener('change', async () => {
    const file = projectFile.files[0];
    projectFile.value = '';
    if (!file) return;
    try {
      const record = JSON.parse(await file.text());
      if (record.version !== 1) throw new Error('Unsupported project version');
      const imported = validatePrototypeProject(record.project);
      rememberPageView();
      for (const key of pageViews.keys()) if (key.startsWith(`${imported.kind}:`)) pageViews.delete(key);
      draft = projects.get(imported.kind) ?? createProject(imported.kind);
      project = draft;
      selected = new Set();
      selectedId = undefined;
      remember(snapshot());
      draft = imported;
      projects.set(draft.kind, draft);
      template.value = draft.kind;
      isEditing = true;
      switchPage(draft);
      status.textContent = '项目已导入';
    } catch { status.textContent = '无法导入项目。请选择原型编辑器导出的有效项目 JSON。'; }
  });

  exportButton.addEventListener('click', async () => {
    const snapshot = structuredClone(draft);
    exportButton.disabled = true;
    status.textContent = '正在生成 HTML…';
    try {
      if (needsArtwork(snapshot)) {
        try { snapshot.images = await getImages(); }
        catch { status.textContent = '导出失败，示例图片加载失败。请重试。'; return; }
      }
      const [styles, runtime] = await Promise.all([assetText(styleUrl), assetText(runtimeUrl)]);
      downloadPrototype(root, pageCode(snapshot, styles, runtime), `haiyue-${snapshot.kind}.html`, 'text/html;charset=utf-8');
      status.textContent = '已导出 HTML';
    } catch {
      status.textContent = '导出失败，请重试';
    } finally { exportButton.disabled = false; }
  });

  render();
}
