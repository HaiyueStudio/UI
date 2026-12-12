import { createPrototypeBlock, groupPrototypeBlocks, prototypeComponents, prototypeRegionLabel, prototypeRegions,
  prototypeTemplates, renderPrototypePage, setPrototypeBoard } from './prototype-page.js';
import { createWorkspace, draftKey, formatVersion, nextId, parseWorkspace, readDraft } from './prototype-project.js';
import { renderPropertyFields } from './prototype-properties.js';

const styleUrl = new URL('./prototype-page.css', import.meta.url);
const runtimeUrl = new URL('./vendor/prototype-page.js', import.meta.url);
const artworkUrl = new URL('./assets/prototype-studio.jpg', import.meta.url);
const geometryKeys = ['x', 'y', 'width', 'height'];
const regionSelector = '[data-prototype-region]';
const minWidth = 90;
const minHeight = 48;
const componentCategories = {
  '布局与容器': ['split', 'card', 'tabs', 'header', 'navigation'],
  '基础元素': ['button', 'image', 'input', 'hotspot'],
  '数据展示': ['metrics', 'chart', 'table'],
  '内容与媒体': ['text', 'carousel', 'masonry'],
  '编辑器': ['layers', 'stage', 'properties'],
  '移动端': ['social', 'social-nav'],
};
const artworkBlocks = new Set(['carousel', 'masonry', 'social']);
const moveKeys = new Map([['ArrowLeft', [-1, 0]], ['ArrowRight', [1, 0]], ['ArrowUp', [0, -1]], ['ArrowDown', [0, 1]]]);
const historyLimit = 60;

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
  const selectionBox = document.createElement('hy-selection-box');
  selectionBox.itemSelector = '.prototype-edit-frame[data-selection-key]';
  selectionBox.cancel = '.prototype-edit-frame';
  const board = document.createElement('div');
  selectionBox.append(board);
  viewport.append(selectionBox);
  const layers = document.createElement('hy-tree');
  layers.setAttribute('aria-label', '板块图层');
  find('#prototype-layer-tree').append(layers);
  const layerPanel = find('#prototype-layer-panel');
  const layerVisibility = find('#prototype-layer-visibility');
  const layerLock = find('#prototype-layer-lock');
  const connections = find('#prototype-connections');
  const connectionList = find('#prototype-connection-list');
  const layerMove = find('#prototype-layer-move');
  const layerDestination = find('#prototype-layer-destination');
  const pageTabs = find('#prototype-page-tabs');
  const pagePanel = find('#prototype-page-panel');
  const addPage = find('#prototype-add-page');
  const pageTitle = find('#prototype-page-title');
  const zoomControl = find('#prototype-zoom');
  const fitSelection = find('#prototype-fit-selection');
  const deletePage = find('#prototype-delete-page');
  const canvasFields = { width: find('#prototype-canvas-width'), height: find('#prototype-canvas-height') };
  const sizing = find('#prototype-sizing');
  const align = find('#prototype-align');
  const background = find('#prototype-background');
  const resetBackground = find('#prototype-background-reset');
  const snapControl = find('#prototype-snap');
  const panControl = find('#prototype-pan');
  const arrange = find('#prototype-arrange');
  const propertyFields = find('#prototype-property-fields');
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
  const saved = readDraft();
  const projects = new Map(saved.projects?.map(item => [item.kind, item]));
  const views = new Map(saved.views);
  const draftHistory = new Map();
  const frames = new Map();
  if (Object.hasOwn(prototypeTemplates, saved.active)) template.value = saved.active;
  let workspace = projects.get(template.value) ?? createWorkspace(template.value);
  projects.set(workspace.kind, workspace);
  let project = workspace.pages.find(page => page.id === workspace.current);
  let blocksByParent;
  let isEditing = true;
  let selectedIds = [];
  let selectedId;
  let destinationOverride;
  let clipboard;
  let togglingFullscreen = false;
  let imageRequest;
  let images = [];
  let pointer;
  let move;
  let nudge;
  let zoom = 1;
  let scrollSave;
  let textSave;
  let saveQueued = false;
  let pan;
  let space = false;
  let suppressCanvasClick = false;
  let renderedPage;
  let visitedPages = [];
  let menuOrigin = viewport;

  const categories = Object.keys(componentCategories).map(label => ({ value: label, label, keepOpen: true }));
  add.items = categories;
  new MutationObserver(() => {
    addTrigger.setAttribute('aria-expanded', String(add.open));
    if (!add.open) add.items = categories;
  })
    .observe(add, { attributes: true, attributeFilter: ['open'] });

  const currentBlock = () => project.blocks.find(block => block.id === selectedId);
  const childrenOf = id => blocksByParent.get(id) ?? [];
  const needsArtwork = draft => draft.blocks.some(block => !block.hidden && artworkBlocks.has(block.type) &&
    (block.type !== 'carousel' || !block.props?.slides || block.props.slides.some((slide, index) => index < 4 && !slide.image)));
  const familyOf = block => [block, ...childrenOf(block.id).flatMap(familyOf)];
  const renderData = () => ({ ...project, images });
  const focusCanvas = () => viewport.focus({ preventScroll: true });
  const viewKey = () => `${workspace.kind}:${project.id}`;
  const selection = () => project.blocks.filter(block => selectedIds.includes(block.id));
  const editableSelection = () => selection().filter(block => !isLocked(block));

  function cacheView() {
    views.set(viewKey(), { zoom: zoomControl.value, snap: snapControl.checked, selectedIds: [...selectedIds],
      left: viewport.scrollLeft, top: viewport.scrollTop,
      tabs: [...frames].flatMap(([id, frame]) => {
        const tab = frame.querySelector(':scope > .prototype-container > hy-tabs');
        return tab ? [[id, tab.value]] : [];
      }) });
  }

  function restoreView() {
    const saved = views.get(viewKey());
    selectedIds = Array.isArray(saved?.selectedIds) ? saved.selectedIds.filter(id => project.blocks.some(block => block.id === id))
      : project.blocks.slice(0, 1).map(block => block.id);
    selectedId = selectedIds.at(-1);
    destinationOverride = undefined;
    showZoom(saved?.zoom === 'fit' || Number(saved?.zoom) >= .1 && Number(saved?.zoom) <= 2 ? saved.zoom : 'fit');
    snapControl.checked = saved?.snap === true;
    render();
    viewport.scrollTo(Number(saved?.left) || 0, Number(saved?.top) || 0);
  }

  function saveDraft() {
    cacheView();
    const active = document.activeElement;
    const block = currentBlock();
    const pendingTitle = active === titleField && block && !titleField.disabled
      ? { title: titleField.value.trim() || prototypeComponents[block.type].title } : null;
    const pendingText = active === textField && block && !textField.disabled ? { text: textField.value } : null;
    const pendingPageTitle = active === pageTitle ? pageTitle.value.trim() : '';
    const drafts = [...projects.values()].map(saved => saved === workspace && (pendingTitle || pendingText || pendingPageTitle)
      ? { ...saved, pages: saved.pages.map(item => item === project ? { ...project, title: pendingPageTitle || project.title,
        blocks: project.blocks.map(item => item === block ? { ...item, ...pendingTitle, ...pendingText } : item) } : item) }
      : saved);
    try {
      localStorage.setItem(draftKey, JSON.stringify({ version: formatVersion, active: workspace.kind,
        projects: drafts.map(project => ({ ...project, version: formatVersion })), views: [...views] }));
      find('#prototype-draft-status').textContent = '草稿已保存';
    } catch {
      find('#prototype-draft-status').textContent = '草稿保存失败，请下载项目文件';
    }
  }

  function queueSave() {
    if (saveQueued) return;
    saveQueued = true;
    queueMicrotask(() => { saveQueued = false; saveDraft(); });
  }

  viewport.addEventListener('scroll', () => {
    clearTimeout(scrollSave);
    scrollSave = setTimeout(saveDraft, 150);
  }, { passive: true });
  for (const field of [titleField, textField, pageTitle]) field.addEventListener('input', () => {
    clearTimeout(textSave);
    textSave = setTimeout(saveDraft, 150);
  });
  window.addEventListener('pagehide', () => {
    finishNudge();
    const field = document.activeElement;
    if (field instanceof HTMLInputElement && inspector.contains(field) && field.type !== 'file') {
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
    saveDraft();
  });

  function history() {
    if (!draftHistory.has(workspace.kind)) draftHistory.set(workspace.kind, { undo: [], redo: [] });
    return draftHistory.get(workspace.kind);
  }

  function snapshot() {
    const pages = workspace.pages.map(page => ({ ...page, blocks: page.blocks.map(block => ({ ...block })) }));
    return { pages, current: project.id, selectedIds: [...selectedIds], blocks: pages.find(page => page.id === project.id).blocks };
  }

  function updateHistoryControls() {
    undo.disabled = history().undo.length === 0;
    redo.disabled = history().redo.length === 0;
  }

  function remember(before) {
    finishNudge();
    const stacks = history();
    stacks.undo.push(before);
    if (stacks.undo.length > historyLimit) stacks.undo.shift();
    stacks.redo.length = 0;
    updateHistoryControls();
    queueSave();
  }

  function restoreHistory(direction) {
    finishNudge();
    const stacks = history();
    const state = stacks[direction].pop();
    if (!state) return;
    stacks[direction === 'undo' ? 'redo' : 'undo'].push(snapshot());
    workspace.pages = state.pages;
    workspace.current = state.current;
    project = workspace.pages.find(page => page.id === state.current);
    selectedIds = state.selectedIds;
    selectedId = selectedIds.at(-1);
    destinationOverride = undefined;
    render();
    queueSave();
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
    const padding = regionPadding(frame.parentElement);
    const width = Math.max(minWidth, frame.parentElement === board ? Math.min(rect.width, project.width) : rect.width);
    const height = Math.max(minHeight, frame.parentElement === board ? Math.min(rect.height, project.height) : rect.height);
    const x = frame.parentElement === board ? Math.min(rect.x, project.width - width) : rect.x;
    const y = frame.parentElement === board ? Math.min(rect.y, project.height - height) : rect.y;
    return frame.setRect({ width, height, x: Math.max(0, x) + padding, y: Math.max(0, y) + padding });
  }

  function localRect(frame, rect) {
    const padding = regionPadding(frame.parentElement);
    return { ...rect, x: Math.max(0, rect.x - padding), y: Math.max(0, rect.y - padding) };
  }

  function regionPadding(region) {
    return region?.matches(regionSelector) ? Number.parseFloat(region.style.getPropertyValue('--prototype-region-padding')) || 0 : 0;
  }

  function isLocked(block) {
    for (let ancestor = block; ancestor; ancestor = project.blocks.find(item => item.id === ancestor.parentId)) {
      if (ancestor.locked) return true;
    }
    return false;
  }

  function layerNodes(parent, slot) {
    return childrenOf(parent).filter(block => block.region === slot).toReversed().map(block => ({
      id: String(block.id),
      label: `${block.title}${block.hidden ? '（隐藏）' : ''}${block.locked ? '（锁定）' : ''}`,
      children: block.type === 'group' ? layerNodes(block.id, 'body') : prototypeRegions(block).map(([region, label]) => ({
        id: `${block.id}/${region}`, label, children: layerNodes(block.id, region),
      })),
    }));
  }

  function containerDestinations() {
    const forbidden = new Set(selection().flatMap(familyOf).map(item => item.id));
    return project.blocks.filter(block => !forbidden.has(block.id) && !isLocked(block))
      .flatMap(block => prototypeRegions(block).map(([region, label]) =>
        new Option(`${block.title} / ${label}`, `${block.id}/${region}`)));
  }

  function destinationOf(value) {
    if (value === 'root') return {};
    const [id, region] = value.split('/');
    return { parentId: Number(id), region };
  }

  function pasteDestination() {
    if (destinationOverride) {
      const target = destinationOf(destinationOverride);
      const parent = project.blocks.find(block => block.id === target.parentId);
      return parent && !isLocked(parent) ? target : null;
    }
    const block = currentBlock();
    if (!block) return {};
    const regions = prototypeRegions(block);
    if (isLocked(block) && regions.length) return null;
    if (regions.length) {
      const tabs = frames.get(block.id)?.querySelector(':scope > .prototype-container > hy-tabs');
      return { parentId: block.id, region: regions.find(([key]) => key === tabs?.value)?.[0] ?? regions[0][0] };
    }
    const parent = project.blocks.find(item => item.id === block.parentId);
    return parent ? isLocked(parent) ? null : { parentId: block.parentId, region: block.region } : {};
  }

  function selectionOptions(parent) {
    return childrenOf(parent?.id).flatMap(item => {
      const label = parent ? `${parent.title} / ${prototypeRegionLabel(parent, item.region)} / ${item.title}` : item.title;
      return [new Option(label, item.id), ...selectionOptions(item)];
    });
  }

  function syncSelection(refreshOptions = false) {
    const block = currentBlock();
    const editable = Boolean(block && !isLocked(block));
    if (refreshOptions) {
      blockPicker.replaceChildren(new Option('选择板块', ''), ...selectionOptions());
      const data = layerNodes();
      const open = new Set(layers.expandedKeys);
      function branches(node) {
        return node.children.length ? [node.id, ...node.children.flatMap(branches)] : [];
      }
      const known = new Set(layers.data.flatMap(branches));
      for (const key of data.flatMap(branches)) if (!known.has(key)) open.add(key);
      layers.data = data;
      layers.expandedKeys = [...open];
    }
    layers.selectedIds = destinationOverride ? [destinationOverride] : selectedIds.map(String);
    blockPicker.value = block ? String(block.id) : '';
    blockPicker.disabled = project.blocks.length === 0;
    remove.disabled = !editableSelection().length;
    titleField.disabled = !editable;
    const siblings = block && frames.get(block.id)?.parentElement;
    const candidates = editableSelection();
    for (const [id, frame] of frames) {
      const item = project.blocks.find(block => block.id === id);
      const selected = selectedIds.includes(id);
      frame.toggleAttribute('data-selected', selected);
      frame.toggleAttribute('data-primary', id === selectedId);
      if (frame.parentElement === (siblings ?? board) && !isLocked(item)) frame.dataset.selectionKey = String(id);
      else delete frame.dataset.selectionKey;
    }
    selectionBox.selectedKeys = selectedIds.map(String);
    titleField.value = block?.title ?? '';
    textField.value = block?.text ?? '';
    textField.disabled = !editable || !prototypeComponents[block.type].editableText;
    directionField.parentElement.hidden = block?.type !== 'split';
    directionField.disabled = !editable;
    directionField.value = block?.direction ?? 'horizontal';
    arrange.disabled = candidates.length < 2;
    fitSelection.disabled = !block;
    align.disabled = !editable || block.fill;
    layerVisibility.disabled = !editable;
    layerVisibility.textContent = block?.hidden ? '显示图层' : '隐藏图层';
    layerLock.disabled = !block || !block.locked && !editable;
    layerLock.textContent = block?.locked ? '解锁图层' : '锁定图层';
    syncGeometry(block);
    syncProperties(block);
  }

  function syncGeometry(block) {
    for (const [key, field] of geometryFields) {
      field.value = block ? String(block[key]) : '';
      field.disabled = !block || isLocked(block) || block.fill || block.type === 'group' && (key === 'width' || key === 'height');
    }
  }

  function selectMany(ids, region) {
    const primary = project.blocks.find(block => block.id === ids.at(-1));
    selectedIds = primary ? ids.filter(id => project.blocks.some(block => block.id === id &&
      block.parentId === primary.parentId && block.region === primary.region)) : [];
    selectedId = selectedIds.at(-1);
    destinationOverride = region;
    syncSelection();
    queueSave();
  }

  function select(id, keepGroup = false) {
    if (!destinationOverride && id === selectedId && (keepGroup || selectedIds.length < 2)) return;
    if (keepGroup && selectedIds.includes(id)) { selectMany([...selectedIds.filter(key => key !== id), id]); return; }
    selectMany(id === undefined ? [] : [id]);
  }

  function placementFor(block) {
    return block.parentId
      ? frames.get(block.parentId).querySelector(`:scope > .prototype-container > * > [data-prototype-region="${block.region}"]`)
      : board;
  }

  function placeFrame(frame, block) {
    const placement = placementFor(block);
    frame.bounds = 'none';
    placement.append(frame);
    fitFrame(frame, block);
  }

  function fitFrame(frame, block) {
    const placement = frame.parentElement;
    const padding = regionPadding(placement);
    if (block.fill) {
      frame.setRect({ x: padding, y: padding,
        width: (block.parentId ? placement.clientWidth : project.width) - 2 * padding,
        height: (block.parentId ? placement.clientHeight : project.height) - 2 * padding });
      return;
    }
    const width = block.parentId && block.props?.fillWidth && placement.clientWidth
      ? Math.max(minWidth, placement.clientWidth - block.x - 2 * padding) : block.width;
    const height = block.parentId && block.props?.fillHeight && placement.clientHeight
      ? Math.max(minHeight, placement.clientHeight - block.y - 2 * padding) : block.height;
    applyGeometry(frame, { ...block, width, height });
  }

  const regionResize = new ResizeObserver(entries => {
    for (const { target } of entries) {
      const parent = Number(target.closest('.prototype-edit-frame')?.dataset.blockId);
      for (const block of childrenOf(parent)) {
        const frame = frames.get(block.id);
        if (frame?.parentElement === target && !frame.hasAttribute('resizing') && (block.fill || block.props?.fillWidth || block.props?.fillHeight)) {
          fitFrame(frame, block);
        }
      }
    }
  });

  function findDropTarget(drag) {
    for (const element of document.elementsFromPoint(drag.clientX, drag.clientY)) {
      if (drag.frame.contains(element)) continue;
      if (!board.contains(element)) return undefined;
      const region = element.closest(regionSelector);
      if (region && board.contains(region)) {
        const owner = project.blocks.find(item => item.id === Number(region.closest('.prototype-edit-frame')?.dataset.blockId));
        return owner && !isLocked(owner) ? region : undefined;
      }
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
    const left = Math.max(0, rect.left);
    const top = Math.max(0, rect.top);
    const right = Math.min(window.innerWidth, rect.right);
    const bottom = Math.min(window.innerHeight, rect.bottom);
    const step = (point, start, end, direction) => point < start + 28 && direction < 0 ? -12 : point > end - 28 && direction > 0 ? 12 : 0;
    if (move.clientX >= left && move.clientX <= right && move.clientY >= top && move.clientY <= bottom) {
      const { scrollLeft, scrollTop } = viewport;
      viewport.scrollBy(step(move.clientX, left, right, move.dx), step(move.clientY, top, bottom, move.dy));
      if (viewport.scrollLeft !== scrollLeft || viewport.scrollTop !== scrollTop) highlightDrop(move);
    }
    move.scrollFrame = requestAnimationFrame(scrollDuringMove);
  }

  function clearMove() {
    if (!move) return;
    cancelAnimationFrame(move.scrollFrame);
    move.frame.removeAttribute('data-drop-source');
    move.target?.removeAttribute('data-drop-target');
    clearGuides();
    move = undefined;
  }

  function moveToRegion(block, drag, origin) {
    const { target, frame } = drag;
    const previousParent = block.parentId;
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
    const { x: clientX, y: clientY } = pointIn(target, drag);
    const padding = regionPadding(target);
    const width = Math.max(minWidth, Math.min(origin.width, target.clientWidth));
    const height = Math.max(minHeight, Math.min(origin.height, target.clientHeight));
    const x = Math.min(target.clientWidth - width - padding, clientX - drag.offsetX * width / origin.width);
    const y = Math.min(target.clientHeight - height - padding, clientY - drag.offsetY * height / origin.height);
    writeGeometry(block, { x: Math.max(0, x), y: Math.max(0, y), width, height });
    project.blocks.splice(project.blocks.indexOf(block), 1);
    project.blocks.push(block);
    blocksByParent = groupPrototypeBlocks(project.blocks);
    placeFrame(frame, block);
    if (!block.fill) writeGeometry(block, localRect(frame, frame.rect));
    updateGroupBounds({ parentId: previousParent });
    updateGroupBounds(block);
    syncSelection(true);
    focusCanvas();
  }

  function pointIn(target, { clientX, clientY }) {
    const box = target.getBoundingClientRect();
    const scaleX = box.width / target.offsetWidth || 1;
    const scaleY = box.height / target.offsetHeight || 1;
    const padding = regionPadding(target);
    return { x: (clientX - box.left) / scaleX + target.scrollLeft - padding,
      y: (clientY - box.top) / scaleY + target.scrollTop - padding };
  }

  let guideParent;
  function clearGuides() {
    guideParent?.removeAttribute('data-guide-x');
    guideParent?.removeAttribute('data-guide-y');
    guideParent = undefined;
  }

  function snapMove(block, rect, members, draw) {
    const target = frames.get(block.id).parentElement;
    const padding = regionPadding(target);
    const others = childrenOf(block.parentId).filter(item => item.region === block.region && !item.hidden && !members.has(item.id));
    const result = { ...rect };
    if (draw) guideParent = target;
    for (const [axis, dimension, extent] of [['x', 'width', target.clientWidth], ['y', 'height', target.clientHeight]]) {
      const origin = rect[axis];
      const size = rect[dimension];
      const edges = [0, extent / 2 - padding, extent - 2 * padding,
        ...others.flatMap(item => [item[axis], item[axis] + item[dimension] / 2, item[axis] + item[dimension]])];
      const near = 6 / zoom;
      let offset = near;
      let guide;
      for (const edge of edges) {
        for (const point of [origin, origin + size / 2, origin + size]) {
          if (Math.abs(edge - point) < Math.abs(offset)) { offset = edge - point; guide = edge; }
        }
      }
      result[axis] = guide === undefined ? Math.round(origin / 8) * 8 : origin + offset;
      if (draw) {
        target.toggleAttribute(`data-guide-${axis}`, guide !== undefined);
        if (guide !== undefined) target.style.setProperty(`--prototype-guide-${axis}`, `${guide + padding}px`);
      }
    }
    return result;
  }

  function moveSiblings(origins, dx, dy, snap = false, draw = false) {
    origins = origins.filter(item => !item.fill);
    if (!origins.length) return;
    const base = origins[0];
    const rect = snap ? snapMove(base, { ...base, x: base.x + dx, y: base.y + dy }, new Set(origins.map(item => item.id)), draw) : null;
    if (rect) { dx = rect.x - base.x; dy = rect.y - base.y; }
    dx = Math.max(dx, -Math.min(...origins.map(item => item.x)));
    dy = Math.max(dy, -Math.min(...origins.map(item => item.y)));
    if (!base.parentId) {
      dx = Math.min(dx, project.width - Math.max(...origins.map(item => item.x + item.width)));
      dy = Math.min(dy, project.height - Math.max(...origins.map(item => item.y + item.height)));
    }
    for (const item of origins) {
      const block = project.blocks.find(block => block.id === item.id);
      const frame = frames.get(item.id);
      const applied = applyGeometry(frame, { ...item, x: item.x + dx, y: item.y + dy });
      const local = localRect(frame, applied);
      block.x = Math.round(local.x);
      block.y = Math.round(local.y);
      if (block.props?.fillWidth || block.props?.fillHeight) fitFrame(frame, block);
    }
    updateGroupBounds(base);
  }

  function beginNudge() { nudge ??= snapshot(); }

  function finishNudge() {
    if (!nudge) return;
    const before = nudge;
    nudge = undefined;
    const original = new Map(before.blocks.map(block => [block.id, block]));
    if (project.blocks.some(block => [...geometryKeys, 'ratio'].some(key => block[key] !== original.get(block.id)?.[key]))) remember(before);
  }

  function nudgeSelection(x, y, step) {
    const items = editableSelection();
    if (!items.length) return;
    beginNudge();
    moveSiblings(items, x * step, y * step);
    syncGeometry(currentBlock());
  }

  function updateMove(event) {
    if (move?.pointerId !== event.pointerId) return;
    if (!move.started) {
      if (Math.hypot(event.clientX - move.clientX, event.clientY - move.clientY) < 4) return;
      move.started = true;
      move.frame.setAttribute('data-drop-source', '');
      move.scrollFrame = requestAnimationFrame(scrollDuringMove);
    }
    move.dx = event.clientX - move.clientX || move.dx;
    move.dy = event.clientY - move.clientY || move.dy;
    move.clientX = event.clientX;
    move.clientY = event.clientY;
    highlightDrop(move);
  }

  viewport.addEventListener('pointerdown', event => {
    if (!isEditing || !event.isPrimary || event.button !== 0 || space || panControl.getAttribute('aria-pressed') === 'true') return;
    finishNudge();
    const path = event.composedPath();
    const split = path[0]?.matches?.('[part~="bar"]') ? path.find(node => node.localName === 'hy-split') : undefined;
    pointer = { event, frame: frameIn(path), split };
  }, { capture: true });
  window.addEventListener('pointermove', updateMove, { capture: true });
  window.addEventListener('pointerup', event => {
    updateMove(event);
    if (pointer?.event.pointerId === event.pointerId) pointer = undefined;
    queueSave();
  }, { capture: true });
  window.addEventListener('pointercancel', event => {
    if (pointer?.event.pointerId === event.pointerId) pointer = undefined;
  }, { capture: true });

  function observeSplit(split, block) {
    split.addEventListener('ratio-change', event => {
      if (event.target !== split || (block.ratio ?? .5) === event.detail.ratio) return;
      if (pointer?.split !== split) beginNudge();
      else if (!pointer.remembered) {
        remember(snapshot());
        pointer.remembered = true;
      }
      block.ratio = event.detail.ratio;
    });
  }

  function renderFrame(block) {
    let beforeDrag;
    const frame = document.createElement('hy-resizable');
    frame.className = 'prototype-edit-frame';
    frame.dataset.blockId = String(block.id);
    frame.toggleAttribute('data-block-group', block.type === 'group');
    frame.resizable = block.type !== 'group' && !block.fill;
    frame.hidden = Boolean(block.hidden);
    frame.disabled = isLocked(block);
    frame.minWidth = block.fill ? 1 : minWidth;
    frame.minHeight = block.fill ? 1 : minHeight;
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
    if (block.type === 'tabs') content.firstElementChild.addEventListener('tab-change', queueSave);
    frame.append(content, grip);
    frame.addEventListener('pointerdown', event => {
      if (event.button === 0 && frameIn(event.composedPath()) === frame && !event.shiftKey && !event.ctrlKey && !event.metaKey) select(block.id, true);
    });
    frame.addEventListener('focusin', event => {
      if (frameIn(event.composedPath()) === frame && !pointer?.event.shiftKey && !pointer?.event.ctrlKey && !pointer?.event.metaKey) select(block.id, true);
    });
    frame.addEventListener('resize-start', event => {
      if (event.composedPath()[0] !== frame) return;
      if (pointer?.frame !== frame) { event.preventDefault(); return; }
      select(block.id, true);
      beforeDrag = snapshot();
      if (event.detail.handle === 'move') {
        const box = frame.getBoundingClientRect();
        const { pointerId, clientX, clientY } = pointer.event;
        move = { frame, pointerId, clientX, clientY, offsetX: (clientX - box.left) / zoom, offsetY: (clientY - box.top) / zoom,
          group: beforeDrag.blocks.filter(item => selectedIds.includes(item.id) && !isLocked(item)) };
      }
    });
    frame.addEventListener('resize', event => {
      if (event.composedPath()[0] !== frame || event.detail.source === 'api') return;
      if (event.detail.source === 'keyboard') beginNudge();
      if (event.detail.handle === 'move' && move?.frame === frame) {
        const origin = beforeDrag.blocks.find(item => item.id === block.id);
        const point = pointIn(frame.parentElement, move);
        moveSiblings(move.group, point.x - move.offsetX - origin.x, point.y - move.offsetY - origin.y, snapControl.checked, true);
      } else {
        const rect = localRect(frame, event.detail);
        const applied = localRect(frame, applyGeometry(frame, rect));
        writeGeometry(block, applied);
        updateGroupBounds(block);
      }
      if (block.id === selectedId) syncGeometry(block);
    });
    frame.addEventListener('resize-end', event => {
      if (event.composedPath()[0] !== frame || !beforeDrag) return;
      const before = beforeDrag;
      beforeDrag = undefined;
      const drag = move?.frame === frame ? move : undefined;
      if (drag) { clearMove(); if (drag.started) suppressClick(); }
      if (frames.get(block.id) !== frame) return;
      const origin = before.blocks.find(item => item.id === block.id);
      if (event.detail.cancelled || (block.parentId && drag?.started && !drag.target)) {
        for (const item of drag?.group ?? [origin]) {
          const current = project.blocks.find(block => block.id === item.id);
          writeGeometry(current, localRect(frames.get(item.id), applyGeometry(frames.get(item.id), item)));
          if (current.fill || current.props?.fillWidth || current.props?.fillHeight) fitFrame(frames.get(item.id), current);
        }
        updateGroupBounds(block);
      } else if (drag?.group.length === 1 && drag.target && drag.target !== frame.parentElement) {
        moveToRegion(block, drag, origin);
        remember(before);
      } else {
        if (drag?.started) {
          const point = pointIn(frame.parentElement, drag);
          moveSiblings(drag.group, point.x - drag.offsetX - origin.x, point.y - drag.offsetY - origin.y, snapControl.checked);
        }
        if ((drag?.group ?? [origin]).some(item => {
          const current = project.blocks.find(block => block.id === item.id);
          return geometryKeys.some(key => current[key] !== item[key]);
        })) remember(before);
      }
      if (block.id === selectedId) syncGeometry(block);
    });
    frames.set(block.id, frame);
    frame.toggleAttribute('data-fill', Boolean(block.fill));
    placeFrame(frame, block);
    for (const region of content.querySelectorAll(regionSelector)) regionResize.observe(region);
    nameFrame(frame, block);
    for (const child of childrenOf(block.id)) renderFrame(child);
    return frame;
  }

  function nameFrame(frame, block) {
    frame.setAttribute('aria-label', block.title);
    frame.querySelector(':scope > [data-prototype-grip]').setAttribute('aria-label', `移动 ${block.title}`);
  }

  function render() {
    const storedTabs = views.get(viewKey())?.tabs;
    const tabValues = new Map(renderedPage === viewKey() && frames.size
      ? [...frames].map(([id, frame]) => [id, frame.querySelector(':scope > .prototype-container > hy-tabs')?.value])
      : Array.isArray(storedTabs) ? storedTabs.filter(entry => Array.isArray(entry)) : []);
    renderedPage = viewKey();
    blocksByParent = groupPrototypeBlocks(project.blocks);
    function fitGroups(parent) {
      for (const block of childrenOf(parent)) {
        fitGroups(block.id);
        if (block.type === 'group') sizeGroup(block);
      }
    }
    fitGroups();
    clearMove();
    regionResize.disconnect();
    frames.clear();
    contextMenu.close();
    add.close();
    inspector.hidden = !isEditing;
    layerPanel.hidden = !isEditing;
    syncConnections();
    selectionBox.disabled = !isEditing;
    syncPan();
    find('#prototype-add-tools').hidden = !isEditing;
    const pageOptions = workspace.pages.map(page => ({ value: String(page.id), label: page.title }));
    const options = pageTabs.options;
    if (options.length !== pageOptions.length || pageOptions.some(({ value, label }, index) =>
      options[index].value !== value || options[index].label !== label)) pageTabs.options = pageOptions;
    pageTabs.value = pagePanel.slot = String(project.id);
    addPage.hidden = !isEditing;
    addPage.disabled = workspace.pages.length >= 30;
    deletePage.disabled = workspace.pages.length < 2;
    pageTitle.value = project.title;
    for (const [key, field] of Object.entries(canvasFields)) field.value = String(project[key]);
    for (const button of modeButtons) button.setAttribute('aria-pressed', String((button.dataset.prototypeMode === 'edit') === isEditing));
    if (isEditing) {
      setPrototypeBoard(board, project);
      board.classList.add('prototype-edit-board');
      board.replaceChildren();
      for (const block of childrenOf()) renderFrame(block);
      for (const [index, block] of project.blocks.entries()) {
        const frame = frames.get(block.id);
        frame.style.zIndex = String(index + 1);
        const tab = frame.querySelector(':scope > .prototype-container > hy-tabs');
        if (tab && tabValues.get(block.id)) tab.value = tabValues.get(block.id);
      }
      revealTabs(frames.get(selectedId));
      syncSelection(true);
    } else renderPrototypePage(board, renderData(), navigatePage);
    applyZoom();
    updateHistoryControls();
    requestImages();
  }

  template.addEventListener('change', () => {
    finishNudge();
    cacheView();
    if (!projects.has(template.value)) projects.set(template.value, createWorkspace(template.value));
    workspace = projects.get(template.value);
    visitedPages = [];
    project = workspace.pages.find(page => page.id === workspace.current);
    status.textContent = '';
    restoreView();
    queueSave();
  });

  function changePage(id) {
    const next = workspace.pages.find(page => page.id === id);
    if (!next || next === project) return;
    finishNudge();
    cacheView();
    workspace.current = id;
    project = next;
    restoreView();
    queueSave();
    if (!isEditing) focusCanvas();
  }

  function navigatePage(id) {
    if (id === 'back') {
      while (visitedPages.length) {
        const previous = visitedPages.pop();
        if (previous !== project.id && workspace.pages.some(page => page.id === previous)) {
          changePage(previous);
          break;
        }
      }
    } else if (id !== project.id && workspace.pages.some(page => page.id === id)) {
      visitedPages.push(project.id);
      changePage(id);
    }
  }

  pageTabs.addEventListener('tab-change', event => {
    if (event.composedPath()[0] === pageTabs) changePage(Number(event.detail.value));
  });
  pageTitle.addEventListener('change', () => {
    const title = pageTitle.value.trim() || project.title;
    if (title !== project.title) { remember(snapshot()); project.title = title; render(); }
    else pageTitle.value = title;
  });

  function insertPage(copy) {
    if (workspace.pages.length >= 30) { status.textContent = '每个项目最多 30 页'; return; }
    finishNudge();
    remember(snapshot());
    const id = nextId(workspace.pages);
    const page = copy ? { ...structuredClone(project), id, title: `${project.title.slice(0, 74)} 副本` }
      : { id, kind: workspace.kind, title: `页面 ${id}`, width: project.width, height: project.height, blocks: [] };
    if (copy) {
      for (const block of page.blocks) if (block.action?.type === 'page' && block.action.page === project.id) block.action.page = id;
    }
    workspace.pages.push(page);
    changePage(id);
  }

  function syncConnections() {
    const actions = project.blocks.filter(block => !block.hidden && block.action);
    connections.hidden = !isEditing || !actions.length;
    connectionList.replaceChildren(...actions.map(block => {
      const action = block.action;
      const row = document.createElement('li');
      const source = document.createElement('button');
      source.type = 'button';
      source.textContent = action.label || block.title;
      source.addEventListener('click', () => { select(block.id); revealFrame(frames.get(block.id)); });
      let destination;
      if (action.type === 'page') {
        const page = workspace.pages.find(page => page.id === action.page);
        destination = document.createElement('button');
        destination.type = 'button';
        destination.disabled = !page;
        destination.textContent = page?.title ?? '页面不存在';
        destination.addEventListener('click', () => changePage(action.page));
      } else if (action.type === 'tab') {
        const tab = project.blocks.find(block => block.id === action.target);
        destination = document.createElement('button');
        destination.type = 'button';
        destination.disabled = !tab;
        destination.textContent = tab ? `${tab.title} / ${prototypeRegionLabel(tab, action.region)}` : '标签不存在';
        destination.addEventListener('click', () => {
          select(action.target);
          const frame = frames.get(action.target);
          revealFrame(frame);
          const tabs = frame?.querySelector(':scope > .prototype-container > hy-tabs');
          if (tabs) { tabs.value = action.region; queueSave(); }
        });
      } else {
        destination = document.createElement('span');
        destination.textContent = action.type === 'back' ? '返回上一页' : `弹窗 ${action.title}`;
      }
      row.append(source, ' → ', destination);
      return row;
    }));
  }

  addPage.addEventListener('click', () => {
    insertPage(false);
    pageTabs.shadowRoot.querySelector('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
  });
  find('#prototype-copy-page').addEventListener('click', () => insertPage(true));
  deletePage.addEventListener('click', () => {
    if (workspace.pages.length < 2) return;
    finishNudge();
    remember(snapshot());
    const index = workspace.pages.indexOf(project);
    workspace.pages.splice(index, 1);
    changePage(workspace.pages[Math.max(0, index - 1)].id);
    pageTabs.shadowRoot.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
  });

  for (const [key, field] of Object.entries(canvasFields)) {
    field.addEventListener('keydown', event => {
      if (event.key === 'Enter') field.dispatchEvent(new Event('change'));
    });
    field.addEventListener('change', () => {
      const value = Math.max(Number(field.min), Math.min(Number(field.max), Math.round(field.valueAsNumber)));
      if (!Number.isFinite(value) || value === project[key]) { field.value = String(project[key]); return; }
      remember(snapshot());
      project[key] = value;
      for (const block of childrenOf()) {
        if (!block.fill) writeGeometry(block, localRect(frames.get(block.id), applyGeometry(frames.get(block.id), block)));
      }
      render();
    });
  }

  for (const button of modeButtons) button.addEventListener('click', () => {
    const edit = button.dataset.prototypeMode === 'edit';
    if (edit === isEditing) return;
    finishNudge();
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
    if (isLocked(block)) return;
    const frame = frames.get(block.id);
    const changed = localRect(frame, applyGeometry(frame, { ...block, ...partial }));
    if (geometryKeys.some(key => block[key] !== Math.round(changed[key]))) {
      remember(snapshot());
      writeGeometry(block, changed);
      if (block.props?.fillWidth && 'width' in partial || block.props?.fillHeight && 'height' in partial) {
        block.props = { ...block.props, ...('width' in partial ? { fillWidth: false } : {}), ...('height' in partial ? { fillHeight: false } : {}) };
        syncProperties(block);
      }
      if (block.props?.fillWidth || block.props?.fillHeight) fitFrame(frame, block);
      updateGroupBounds(block);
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

  let propertyState;
  function syncProperties(block) {
    const disabled = !block || isLocked(block);
    sizing.value = block?.fill ? 'fill' : 'fixed';
    sizing.disabled = disabled || block?.type === 'group';
    background.value = block?.background || '#ffffff';
    background.disabled = disabled;
    resetBackground.disabled = disabled || !block?.background;
    const locked = block ? isLocked(block) : false;
    const pageNames = workspace.pages.map(page => page.title).join('\n');
    if (propertyState?.block === block && propertyState?.props === block?.props && propertyState?.action === block?.action &&
        propertyState?.locked === locked && propertyState?.page === project && propertyState.pageNames === pageNames) return;
    const state = { block, props: block?.props, action: block?.action, locked, page: project, pageNames };
    propertyState = state;
    const field = document.activeElement?.dataset.propertyField;
    const page = project;
    renderPropertyFields(propertyFields, { block, project, pages: workspace.pages, locked,
      report: message => { status.textContent = message; },
      layout: () => layoutChildren(block),
      change: changes => {
        if (page !== project || currentBlock() !== block || propertyState !== state || isLocked(block)) return;
        finishNudge();
        remember(snapshot());
        Object.assign(block, changes);
        render();
      } });
    if (field) [...propertyFields.querySelectorAll('[data-property-field]')]
      .find(element => element.dataset.propertyField === field)?.focus({ preventScroll: true });
  }

  sizing.addEventListener('change', () => {
    const block = currentBlock();
    if (sizing.disabled || !block || Boolean(block.fill) === (sizing.value === 'fill')) return;
    remember(snapshot());
    block.fill = sizing.value === 'fill';
    render();
  });

  function changeBackground(value) {
    const block = currentBlock();
    if (!block || isLocked(block) || value && !/^#[0-9a-f]{6}$/i.test(value) || (block.background ?? '') === value) return;
    remember(snapshot());
    block.background = value || undefined;
    frames.get(block.id).firstElementChild.style.setProperty('--block-background', value);
    if (!value) background.value = '#ffffff';
    resetBackground.disabled = !value;
  }

  background.addEventListener('value-change', event => changeBackground(event.detail.value));
  resetBackground.addEventListener('click', () => changeBackground(''));

  function layoutChildren(parent) {
    if (!parent || currentBlock() !== parent || isLocked(parent)) return;
    const moves = [];
    for (const [region] of prototypeRegions(parent)) {
      let y = 0;
      for (const child of childrenOf(parent.id).filter(block => block.region === region && !block.hidden && !isLocked(block))) {
        moves.push({ child, y });
        y += child.height + (parent.props?.gap ?? 8);
      }
    }
    if (!moves.some(({ child, y }) => child.y !== y)) return;
    remember(snapshot());
    for (const { child, y } of moves) child.y = y;
    render();
  }

  function insertBlocks(families, destination, duplicate = false, origin) {
    if (project.blocks.length + families.flat().length > 500) { status.textContent = '每页最多 500 个板块'; return; }
    const parent = project.blocks.find(block => block.id === destination.parentId);
    if (parent && isLocked(parent)) return;
    finishNudge();
    remember(snapshot());
    let id = nextId(project.blocks);
    const ids = new Map(families.flat().map(block => [block.id, id++]));
    let bottom = Math.max(0, ...childrenOf(destination.parentId).filter(block => block.region === destination.region)
      .map(block => block.y + block.height));
    const added = [];
    for (const [source, ...descendants] of families) {
      const item = { ...source, id: ids.get(source.id), ...destination };
      if (!item.parentId) { delete item.parentId; delete item.region; }
      const sameRegion = source.parentId === item.parentId && source.region === item.region;
      if (parent && !duplicate && (!sameRegion || source.id === undefined)) {
        item.x = 0;
        item.y = bottom ? bottom + (parent.props?.gap ?? 8) : 0;
        bottom = item.y + item.height;
      }
      if (!item.parentId) {
        item.width = Math.min(item.width, project.width);
        item.x = Math.min(item.x, project.width - item.width);
        project.height = Math.min(48_000, Math.max(project.height, item.y + item.height + 16));
      }
      const group = [item, ...descendants.map(block => ({ ...block, id: ids.get(block.id), parentId: ids.get(block.parentId) }))];
      for (const block of group) {
        if (block.action?.type === 'tab') {
          if (ids.has(block.action.target)) block.action = { ...block.action, target: ids.get(block.action.target) };
          else if (origin && origin !== viewKey()) delete block.action;
        } else if (block.action?.type === 'page' && origin && !origin.startsWith(`${workspace.kind}:`)) delete block.action;
      }
      project.blocks.push(...group);
      added.push(item.id);
    }
    selectedIds = added;
    selectedId = added.at(-1);
    destinationOverride = undefined;
    render();
    revealFrame(frames.get(selectedId));
  }

  add.addEventListener('item-select', ({ detail: { value: type } }) => {
    if (type === 'categories') { add.items = categories; return; }
    if (Object.hasOwn(componentCategories, type)) {
      add.items = [
        { value: 'categories', label: '返回分类', keepOpen: true },
        { separator: true },
        ...componentCategories[type].map(value => ({ value, label: prototypeComponents[value].title })),
      ];
      return;
    }
    const definition = prototypeComponents[type];
    if (!isEditing || !definition) return;
    const y = Math.max(0, ...childrenOf().map(block => block.y + block.height)) + 16;
    const { title, width, height, text = '' } = definition;
    const destination = destinationOverride ? destinationOf(destinationOverride) : { parentId: undefined, region: undefined };
    insertBlocks([[{ type, title, width: Math.max(minWidth, Math.min(width, project.width - 32)), height, text, x: 16, y }]], destination);
    status.textContent = `已添加${definition.title}`;
  });

  function deleteBlock() {
    const removed = editableSelection().filter(block => !familyOf(block).some(item => item.locked));
    if (!removed.length) return;
    const index = project.blocks.indexOf(removed[0]);
    remember(snapshot());
    const family = new Set(removed.flatMap(familyOf));
    project.blocks = project.blocks.filter(block => !family.has(block));
    selectedId = removed[0].parentId ?? project.blocks[Math.min(index, project.blocks.length - 1)]?.id;
    selectedIds = selectedId === undefined ? [] : [selectedId];
    render();
    status.textContent = `已删除 ${removed.length} 个板块`;
    focusCanvas();
  }

  function copyBlock() {
    if (!selectedIds.length) return;
    clipboard = { origin: viewKey(), families: structuredClone(selection().map(familyOf)) };
    status.textContent = `已复制 ${clipboard.families.length} 个板块`;
  }

  function cloneBlocks(families, duplicate = false) {
    if (!families?.length) return;
    const source = families[0][0];
    const target = duplicate ? { parentId: source.parentId, region: source.region } : pasteDestination();
    if (!target) { status.textContent = '目标容器已锁定'; return; }
    const copies = families.map(([item, ...children]) => [{ ...item, x: item.x + 16, y: item.y + 16 }, ...children]);
    insertBlocks(copies, { parentId: target.parentId, region: target.region }, duplicate, duplicate ? undefined : clipboard.origin);
    status.textContent = `${duplicate ? '已创建副本' : '已粘贴'} ${copies.length} 个板块`;
    focusCanvas();
  }

  const commands = {
    add: () => { addTrigger.focus({ preventScroll: true }); addTrigger.click(); },
    remove: deleteBlock,
    undo: () => restoreHistory('undo'),
    redo: () => restoreHistory('redo'),
    copy: copyBlock,
    paste: () => cloneBlocks(clipboard?.families),
    duplicate: () => cloneBlocks(structuredClone(editableSelection().map(familyOf)), true),
    group: groupSelection,
    ungroup: ungroupSelection,
    rename: () => { titleField.focus({ preventScroll: true }); titleField.select(); },
    front: () => changeLayerOrder(1),
    back: () => changeLayerOrder(-1),
    lock: toggleLayerLock,
    visibility: toggleLayerVisibility,
    'move-root': () => moveSelection('root'),
    'move-container': openLayerDestination,
  };
  remove.addEventListener('click', commands.remove);
  undo.addEventListener('click', commands.undo);
  redo.addEventListener('click', commands.redo);
  function selectLayer(primary, ids) {
    if (primary?.includes('/')) {
      selectMany([], primary);
      const region = destinationOf(primary);
      const frame = frames.get(region.parentId);
      revealFrame(frame);
      const tabs = frame?.querySelector(':scope > .prototype-container > hy-tabs');
      if (tabs) tabs.value = region.region;
    } else {
      selectMany(ids.filter(id => !id.includes('/')).map(Number));
      revealFrame(frames.get(selectedId));
    }
  }

  layers.addEventListener('selection-change', event => {
    if (event.target === layers) selectLayer(event.detail.selectedId, event.detail.selectedIds);
  });

  const layerBlock = id => project.blocks.find(block => String(block.id) === id);
  const sameLayer = (source, target) => source && target && source.parentId === target.parentId && source.region === target.region;
  layers.allowDrag = true;
  layers.canDrag = node => {
    const block = layerBlock(node.id);
    return Boolean(block && !isLocked(block));
  };
  layers.canDrop = (source, target, position) => position !== 'inside' && Boolean(sameLayer(layerBlock(source.id), layerBlock(target.id)));
  layers.addEventListener('data-change', event => {
    if (event.target !== layers || event.detail.action !== 'drop') return;
    const { sourceId, targetId, dropPosition } = event.detail;
    const source = layerBlock(sourceId);
    const target = layerBlock(targetId);
    if (!sameLayer(source, target) || isLocked(source)) return;
    remember(snapshot());
    project.blocks.splice(project.blocks.indexOf(source), 1);
    project.blocks.splice(project.blocks.indexOf(target) + Number(dropPosition === 'before'), 0, source);
    render();
  });

  layers.addEventListener('node-context-menu', event => {
    if (event.target !== layers || !isEditing) return;
    const { id, selectedIds: ids, clientX, clientY } = event.detail;
    selectLayer(id, [...ids.filter(key => key !== id), id]);
    openContextMenu(clientX, clientY, layers);
  });

  function openLayerDestination() {
    const options = containerDestinations();
    if (!options.length) return;
    layerMove.replaceChildren(...options);
    layerDestination.showModal();
    layerMove.focus();
  }

  layerDestination.addEventListener('submit', event => {
    if (event.submitter?.value === 'move' && layerMove.value) moveSelection(layerMove.value);
  });
  find('#prototype-layer-cancel').addEventListener('click', () => layerDestination.close());

  function moveSelection(destination) {
    if (destination !== 'root' && !containerDestinations().some(option => option.value === destination)) return;
    const { parentId, region } = destinationOf(destination);
    const moved = editableSelection().filter(block => block.parentId !== parentId || block.region !== region);
    if (!moved.length) return;
    remember(snapshot());
    const parent = project.blocks.find(block => block.id === parentId);
    let bottom = Math.max(0, ...childrenOf(parentId).filter(block => block.region === region).map(block => block.y + block.height));
    for (const block of moved) {
      block.parentId = parentId;
      block.region = region;
      block.x = 0;
      block.y = bottom ? bottom + (parent?.props?.gap ?? 8) : 0;
      if (!parent) {
        block.width = Math.min(block.width, project.width);
        project.height = Math.min(48_000, Math.max(project.height, block.y + block.height + 16));
      }
      bottom = block.y + block.height;
    }
    render();
    revealFrame(frames.get(selectedId));
  }

  function changeLayerOrder(offset) {
    const block = currentBlock();
    if (!block || isLocked(block)) return;
    const siblings = childrenOf(block.parentId).filter(item => item.region === block.region);
    const next = siblings[siblings.indexOf(block) + offset];
    if (!next) return;
    remember(snapshot());
    const currentIndex = project.blocks.indexOf(block);
    const nextIndex = project.blocks.indexOf(next);
    [project.blocks[currentIndex], project.blocks[nextIndex]] = [next, block];
    render();
  }

  function toggleLayerLock() {
    const block = currentBlock();
    if (!block || !block.locked && isLocked(block)) return;
    remember(snapshot());
    block.locked = !block.locked;
    render();
  }
  function toggleLayerVisibility() {
    const block = currentBlock();
    if (!block || isLocked(block)) return;
    remember(snapshot());
    block.hidden = !block.hidden;
    render();
  }
  layerVisibility.addEventListener('click', toggleLayerVisibility);
  layerLock.addEventListener('click', toggleLayerLock);

  function canGroup() {
    return selectedIds.length > 1 && project.blocks.length < 500 && editableSelection().length === selectedIds.length;
  }

  function sizeGroup(group) {
    const children = childrenOf(group.id);
    group.width = Math.max(minWidth, ...children.map(child => child.x + child.width));
    group.height = Math.max(minHeight, ...children.map(child => child.y + child.height));
  }

  function updateGroupBounds(block) {
    let parent = project.blocks.find(item => item.id === block.parentId);
    while (parent?.type === 'group') {
      sizeGroup(parent);
      const frame = frames.get(parent.id);
      if (frame) fitFrame(frame, parent);
      parent = project.blocks.find(item => item.id === parent.parentId);
    }
  }

  function groupSelection() {
    if (!canGroup()) return;
    const members = editableSelection();
    const memberRects = members.map(block => ({ block, width: frames.get(block.id).width, height: frames.get(block.id).height }));
    const x = Math.min(...members.map(block => block.x));
    const y = Math.min(...members.map(block => block.y));
    const width = Math.max(...memberRects.map(({ block, width }) => block.x + width)) - x;
    const height = Math.max(...memberRects.map(({ block, height }) => block.y + height)) - y;
    const group = {
      id: nextId(project.blocks), type: 'group', title: '编组', text: '', x, y, width, height,
      parentId: members[0].parentId, region: members[0].region,
    };
    remember(snapshot());
    const top = project.blocks.indexOf(members.at(-1));
    project.blocks.splice(top + 1, 0, group);
    for (const rectangle of memberRects) {
      const { block, width, height } = rectangle;
      Object.assign(block, { x: block.x - x, y: block.y - y, width, height, parentId: group.id, region: 'body' });
      if (block.props?.fillWidth || block.props?.fillHeight) block.props = { ...block.props, fillWidth: false, fillHeight: false };
    }
    selectedIds = [group.id];
    selectedId = group.id;
    render();
    status.textContent = `已编组 ${members.length} 个板块`;
  }

  function ungroupSelection() {
    const group = currentBlock();
    if (group?.type !== 'group' || isLocked(group)) return;
    remember(snapshot());
    const members = childrenOf(group.id);
    const ids = new Set(members.map(block => block.id));
    project.blocks = project.blocks.flatMap(block => block === group ? members : ids.has(block.id) ? [] : [block]);
    for (const block of members) {
      const rect = frames.get(block.id).rect;
      Object.assign(block, { x: group.x + block.x, y: group.y + block.y, width: rect.width, height: rect.height,
        parentId: group.parentId, region: group.region });
      if (group.hidden) block.hidden = true;
      if (block.props?.fillWidth || block.props?.fillHeight) block.props = { ...block.props, fillWidth: false, fillHeight: false };
    }
    selectedIds = members.map(block => block.id);
    selectedId = selectedIds.at(-1);
    render();
    status.textContent = '已解组';
  }

  arrange.addEventListener('change', () => {
    const action = arrange.value;
    arrange.value = '';
    const items = editableSelection().filter(item => !item.fill);
    if (!action || items.length < (action.startsWith('space') ? 3 : 2)) return;
    const horizontal = ['left', 'right', 'center-x', 'space-x'].includes(action);
    const axis = horizontal ? 'x' : 'y';
    const size = horizontal ? 'width' : 'height';
    items.sort((a, b) => a[axis] - b[axis]);
    const start = items[0][axis];
    const end = Math.max(...items.map(item => item[axis] + item[size]));
    const gap = Math.max(0, (end - start - items.reduce((sum, item) => sum + item[size], 0)) / (items.length - 1));
    let position = start;
    const before = snapshot();
    for (const item of items) {
      let value = start;
      if (action.startsWith('center')) value = (start + end - item[size]) / 2;
      else if (action === 'right' || action === 'bottom') value = end - item[size];
      else if (action.startsWith('space')) { value = position; position += item[size] + gap; }
      const frame = frames.get(item.id);
      const rect = localRect(frame, applyGeometry(frame, { ...item, [axis]: Math.round(value) }));
      item[axis] = Math.round(rect[axis]);
    }
    if (items.some(item => item[axis] !== before.blocks.find(block => block.id === item.id)[axis])) remember(before);
    syncGeometry(currentBlock());
  });

  align.addEventListener('change', () => {
    const action = align.value;
    align.value = '';
    const block = currentBlock();
    if (!action || !block || align.disabled) return;
    const horizontal = ['left', 'right', 'center-x'].includes(action);
    const axis = horizontal ? 'x' : 'y';
    const dimension = horizontal ? 'width' : 'height';
    const placement = frames.get(block.id).parentElement;
    const available = block.parentId ? placement[horizontal ? 'clientWidth' : 'clientHeight'] - 2 * regionPadding(placement) : project[dimension];
    const fraction = action.startsWith('center') ? .5 : Number(action === 'right' || action === 'bottom');
    changeGeometry(block, { [axis]: Math.max(0, Math.round((available - block[dimension]) * fraction)) });
  });

  function applyZoom() {
    zoom = !isEditing ? 1 : zoomControl.value === 'fit' ? Math.max(.1, Math.min(1,
      (viewport.clientWidth - 20) / project.width, (viewport.clientHeight - 20) / project.height)) : Number(zoomControl.value) || 1;
    board.style.zoom = String(zoom);
  }

  function showZoom(value) {
    const custom = zoomControl.querySelector('[data-custom-zoom]');
    if (custom && custom.value !== value) custom.remove();
    if (![...zoomControl.options].some(option => option.value === value)) {
      const option = new Option(`${Math.round(Number(value) * 100)}%`, value);
      option.dataset.customZoom = '';
      zoomControl.add(option);
    }
    zoomControl.value = value;
  }

  function setZoom(next, x, y) {
    if (pointer?.frame?.hasAttribute('resizing') || pointer?.split || pan) return;
    const before = board.getBoundingClientRect();
    const anchor = { x: (x - before.left) / zoom, y: (y - before.top) / zoom };
    showZoom(String(Math.max(.1, Math.min(2, Math.round(next * 100) / 100))));
    applyZoom();
    const after = board.getBoundingClientRect();
    viewport.scrollBy(after.left + anchor.x * zoom - x, after.top + anchor.y * zoom - y);
    queueSave();
  }

  viewport.addEventListener('wheel', event => {
    if (!isEditing || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1);
    if (delta) setZoom(zoom - delta / 1000, event.clientX, event.clientY);
  }, { passive: false });
  for (const [id, delta] of [['#prototype-zoom-out', -.25], ['#prototype-zoom-in', .25]]) {
    find(id).addEventListener('click', () => {
      const rect = viewport.getBoundingClientRect();
      setZoom(zoom + delta, rect.left + viewport.clientWidth / 2, rect.top + viewport.clientHeight / 2);
    });
  }
  fitSelection.addEventListener('click', () => {
    const boxes = selection().map(block => frames.get(block.id).getBoundingClientRect()).filter(rect => rect.width && rect.height);
    if (!boxes.length) return;
    const left = Math.min(...boxes.map(box => box.left));
    const top = Math.min(...boxes.map(box => box.top));
    const width = Math.max(...boxes.map(box => box.right)) - left;
    const height = Math.max(...boxes.map(box => box.bottom)) - top;
    const bounds = board.getBoundingClientRect();
    const center = { x: (left + width / 2 - bounds.left) / zoom, y: (top + height / 2 - bounds.top) / zoom };
    const old = zoom;
    const viewportBox = viewport.getBoundingClientRect();
    setZoom(old * Math.min((viewport.clientWidth - 24) / width, (viewport.clientHeight - 24) / height), left, top);
    const updated = board.getBoundingClientRect();
    viewport.scrollBy(updated.left + center.x * zoom - (viewportBox.left + viewport.clientWidth / 2),
      updated.top + center.y * zoom - (viewportBox.top + viewport.clientHeight / 2));
  });

  zoomControl.addEventListener('change', () => { applyZoom(); queueSave(); });
  snapControl.addEventListener('change', queueSave);
  new ResizeObserver(() => { if (zoomControl.value === 'fit') applyZoom(); }).observe(viewport);

  function syncPan() {
    const enabled = isEditing && (space || panControl.getAttribute('aria-pressed') === 'true');
    viewport.toggleAttribute('data-pan', enabled);
    selectionBox.disabled = enabled || !isEditing;
  }

  panControl.addEventListener('click', () => {
    panControl.setAttribute('aria-pressed', String(panControl.getAttribute('aria-pressed') !== 'true'));
    syncPan();
    focusCanvas();
  });

  viewport.addEventListener('pointerdown', event => {
    if (!viewport.hasAttribute('data-pan') || event.button !== 0 || !event.isPrimary) return;
    pan = { id: event.pointerId, x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
    event.preventDefault();
    event.stopPropagation();
    viewport.setPointerCapture(event.pointerId);
  }, { capture: true });
  viewport.addEventListener('pointermove', event => {
    if (pan?.id !== event.pointerId) return;
    viewport.scrollTo(pan.left + pan.x - event.clientX, pan.top + pan.y - event.clientY);
  });
  viewport.addEventListener('lostpointercapture', event => {
    if (pan?.id !== event.pointerId) return;
    pan = undefined;
    suppressClick();
    queueSave();
  });

  function suppressClick() {
    suppressCanvasClick = true;
    setTimeout(() => { suppressCanvasClick = false; }, 0);
  }

  selectionBox.addEventListener('selection-end', event => {
    if (event.target !== selectionBox || event.detail.cancelled) return;
    selectMany(event.detail.keys.map(Number));
    suppressClick();
    focusCanvas();
  });

  function frameIn(path) {
    return path.find(node => node instanceof HTMLElement && frames.get(Number(node.dataset.blockId)) === node);
  }

  function openContextMenu(x, y, origin = viewport) {
    const block = currentBlock();
    const editable = Boolean(block && !isLocked(block));
    const members = editableSelection();
    const siblings = block ? childrenOf(block.parentId).filter(item => item.region === block.region) : [];
    const moveToContainer = members.length && containerDestinations().length;
    const stacks = history();
    contextMenu.items = [
      { label: '添加组件…', value: 'add' },
      { label: '复制板块', value: 'copy', disabled: !block },
      { label: origin === layers ? '粘贴到此处' : '粘贴板块', value: 'paste', disabled: !clipboard || !pasteDestination() },
      { label: '创建副本', value: 'duplicate', disabled: !members.length },
      { separator: true },
      { label: '编组', value: 'group', disabled: !canGroup() },
      { label: '解组', value: 'ungroup', disabled: !editable || block.type !== 'group' },
      { label: '重命名', value: 'rename', disabled: !editable },
      { label: '上移', value: 'front', disabled: !editable || siblings.at(-1) === block },
      { label: '下移', value: 'back', disabled: !editable || siblings[0] === block },
      { label: block?.locked ? '解锁' : '锁定', value: 'lock', disabled: !editable && !block?.locked },
      { label: block?.hidden ? '显示' : '隐藏', value: 'visibility', disabled: !editable },
      { label: '移到根画布', value: 'move-root', disabled: !members.some(item => item.parentId) },
      { label: '移到容器…', value: 'move-container', disabled: !moveToContainer },
      { separator: true },
      { label: '撤销', value: 'undo', disabled: !stacks.undo.length },
      { label: '重做', value: 'redo', disabled: !stacks.redo.length },
      { label: '删除板块', value: 'remove', disabled: !members.some(item => !familyOf(item).some(member => member.locked)) },
    ];
    add.close();
    menuOrigin = origin;
    menuOrigin.focus({ preventScroll: true });
    contextMenu.openAt(x, y);
  }

  viewport.addEventListener('click', event => {
    if (!isEditing || event.defaultPrevented || suppressCanvasClick || viewport.hasAttribute('data-pan')) return;
    const path = event.composedPath();
    const frame = frameIn(path);
    const id = frame ? Number(frame.dataset.blockId) : undefined;
    if (id && (event.shiftKey || event.metaKey || event.ctrlKey)) {
      selectMany(selectedIds.includes(id) ? selectedIds.filter(key => key !== id) : [...selectedIds, id]);
    } else select(id, path.some(node => node instanceof HTMLElement && node.hasAttribute('data-prototype-grip')));
    if (!path.some(node => node instanceof HTMLElement && node.matches('button, [role="separator"]'))) focusCanvas();
  });
  viewport.addEventListener('contextmenu', event => {
    if (!isEditing || event.defaultPrevented || frames.get(selectedId)?.hasAttribute('resizing')) return;
    event.preventDefault();
    const frame = frameIn(event.composedPath());
    const region = event.composedPath().find(node => node instanceof HTMLElement && node.matches(regionSelector));
    if (region && region.closest('.prototype-edit-frame') === frame) {
      selectMany([], `${frame.dataset.blockId}/${region.dataset.prototypeRegion}`);
    } else select(frame ? Number(frame.dataset.blockId) : undefined, true);
    openContextMenu(event.clientX, event.clientY);
  });
  contextMenu.addEventListener('item-select', ({ detail: { value } }) => {
    menuOrigin.focus({ preventScroll: true });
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
    if (event.key === 'Escape' && event.defaultPrevented && path.includes(contextMenu)) menuOrigin.focus({ preventScroll: true });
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
    if (event.code === 'Space' && path[0] === viewport) {
      event.preventDefault();
      space = true;
      syncPan();
      return;
    }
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
      else if (key === 'g' && event.shiftKey && block?.type === 'group') action = commands.ungroup;
      else if (key === 'g' && !event.shiftKey && canGroup()) action = commands.group;
    } else if (!modified) {
      if (block && moveKeys.has(event.key) && path.includes(viewport)) {
        const [x, y] = moveKeys.get(event.key);
        const step = event.shiftKey ? 10 : 1;
        action = () => nudgeSelection(x, y, step);
      } else if (!event.repeat) {
        if (key === 'delete' && block) action = commands.remove;
        else if (key === 'escape' && block && document.fullscreenElement !== surface) action = () => { select(undefined); focusCanvas(); };
        else if (key === 'f') action = toggleFullscreen;
        else if (key === 'contextmenu' || key === 'f10' && event.shiftKey) action = () => {
          if (path.includes(layers)) {
            const active = layers.shadowRoot.activeElement;
            const rowId = active?.getAttribute('aria-activedescendant');
            const row = rowId && layers.shadowRoot.getElementById(rowId);
            const rect = (row || layers).getBoundingClientRect();
            openContextMenu(rect.left + 8, rect.top + 8, layers);
            return;
          }
          const bounds = (frames.get(selectedId) ?? viewport).getBoundingClientRect();
          const viewportBounds = viewport.getBoundingClientRect();
          openContextMenu(Math.max(bounds.left, viewportBounds.left) + 8, Math.max(bounds.top, viewportBounds.top) + 8);
        };
      }
    }
    if (action) { event.preventDefault(); action(); }
  });

  window.addEventListener('keyup', event => {
    if (moveKeys.has(event.key) || ['Home', 'End'].includes(event.key)) finishNudge();
    if (event.code === 'Space' && space) { space = false; syncPan(); }
  });
  window.addEventListener('blur', () => {
    finishNudge();
    space = false;
    syncPan();
  });

  function download(content, filename, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    root.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  find('#prototype-save-project').addEventListener('click', () => {
    finishNudge();
    download(JSON.stringify({ ...workspace, version: formatVersion }, null, 2),
      `haiyue-${workspace.kind}.json`, 'application/json');
    status.textContent = '已下载项目文件';
  });
  const projectFile = find('#prototype-project-file');
  find('#prototype-load-project').addEventListener('click', () => projectFile.click());
  projectFile.addEventListener('change', async () => {
    const file = projectFile.files[0];
    projectFile.value = '';
    if (!file) return;
    try {
      const imported = parseWorkspace(JSON.parse(await file.text()));
      finishNudge();
      cacheView();
      const previous = projects.get(imported.kind);
      if (previous) {
        const previousPage = previous.pages.find(page => page.id === previous.current);
        draftHistory.set(imported.kind, { redo: [], undo: [{ pages: previous.pages, current: previous.current,
          selectedIds: views.get(`${previous.kind}:${previous.current}`)?.selectedIds ?? [], blocks: previousPage.blocks }] });
      }
      workspace = imported;
      projects.set(imported.kind, imported);
      template.value = imported.kind;
      project = workspace.pages.find(page => page.id === workspace.current);
      restoreView();
      queueSave();
      status.textContent = '已导入项目文件';
    } catch (error) { status.textContent = `导入失败：${error.message}`; }
  });

  exportButton.addEventListener('click', async () => {
    finishNudge();
    const snapshot = structuredClone({ ...project, pages: workspace.pages, current: project.id });
    exportButton.disabled = true;
    status.textContent = '正在生成 HTML…';
    try {
      if (snapshot.pages.some(needsArtwork)) {
        try { snapshot.images = await getImages(); }
        catch { status.textContent = '导出失败，示例图片加载失败。请重试。'; return; }
      }
      const [styles, runtime] = await Promise.all([assetText(styleUrl), assetText(runtimeUrl)]);
      download(pageCode(snapshot, styles, runtime), `haiyue-${snapshot.kind}.html`, 'text/html;charset=utf-8');
      status.textContent = '已导出 HTML';
    } catch {
      status.textContent = '导出失败，请重试';
    } finally { exportButton.disabled = false; }
  });

  restoreView();
}
