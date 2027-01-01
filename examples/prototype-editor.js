import {initializeStudio} from './prototype-studio.js';
import {pluginEditor,materialize} from './prototype-plugins.js';
import { focusedRuntime } from './prototype-bundle.js';
import { initializeAtlas, sheet, sheetTabs } from './prototype-atlas.js';
import { bindTokens, withTokenBatch } from './prototype-tokens.js';
import { initializeTools } from './prototype-tools.js';
import { insertionAt, equalGap, resizeChild } from './prototype-geometry.js';
import { minimum, textTypes } from './prototype-design.js';
import { compositions, acceptsChild } from './prototype-containers.js';
import { componentCategories, prototypeComponents, widgets } from './prototype-widgets.js';
import { createPrototypeBlock, groupPrototypeBlocks, prototypeRegionLabel, prototypeRegions,
  renderPrototypePage, setPrototypeBoard, disposePrototypePage } from './prototype-page.js';
import { createPrototypeDataSession } from './prototype-data.js';
import { isFlow, applyPrototypeItemLayout, effectiveItem, effectiveLayout, prototypeBoardWidth, prototypeDevices } from './prototype-layout.js';
import { initializePrototypeSettings } from './prototype-settings.js';
import { createWorkspace, formatVersion, geometryLimit, newWorkspaceId, nextId, nextIds, reservedPages, reservedMasters, parseWorkspace, versionLimit,
  workspaceDocument, workspaceFileBase, workspaceName } from './prototype-project.js';
import { createDraftWriter, readDrafts } from './prototype-drafts.js';
import { initializeProjectControls } from './prototype-project-controls.js';
import { initializeDeliveryControls } from './prototype-delivery-controls.js';
import { checkDeliveryImages, deliveryDocument, inspectDelivery, needsArtwork, packageDelivery } from './prototype-delivery.js';
import { renderPropertyFields } from './prototype-properties.js';
import { checkLibrary, resolveInstance, canAddInstance, pageLabel, startPrototypePage } from './prototype-presentation.js';
import { renderPrototypeFlow } from './prototype-flow.js';
import { initializePrototypePresentation } from './prototype-presentation-controls.js';

const styleUrl = new URL('./prototype-page.css', import.meta.url);
const runtimeUrl = new URL('./vendor/prototype-modules.json', import.meta.url);
const artworkUrl = new URL('./assets/prototype-studio.jpg', import.meta.url);
const geometryKeys = ['x', 'y', 'width', 'height'];
const regionSelector = '[data-prototype-region]';
const minWidth = 90;
const minHeight = 48;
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
  const layerIcons = {
    table: 'table', image: 'image', textbox: 'file-text', chart: 'chart-bar', metrics: 'grid',
    group: 'folder', split: 'columns', menu: 'list', header: 'panel-left', instance: 'copy',
  };
  layers.renderIcon = ({ node }) => {
    const icon = document.createElement('hy-icon');
    icon.setAttribute('name', layerIcons[node.type] ?? (node.children?.length ? 'folder' : 'file'));
    return icon;
  };
  find('#prototype-layer-tree').append(layers);
  const layerPanel = find('#prototype-layer-panel');
  const layerVisibility = find('#prototype-layer-visibility');
  const layerLock = find('#prototype-layer-lock');
  const connections = find('#prototype-connections');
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
  const saved = readDrafts();
  const writer = createDraftWriter(saved.projects);
  const projects = new Map(saved.projects?.map(item => [item.id, item]));
  const recentlyUsed = new Map(saved.templates);
  const views = new Map(saved.views);
  const draftHistory = new Map();
  const frames = new Map();
  let workspace = projects.get(saved.active) ?? projects.get(template.value) ?? createWorkspace(template.value);
  projects.set(workspace.id, workspace);
  recentlyUsed.set(workspace.kind, workspace.id);
  template.value = workspace.kind;
  if (workspace.id === saved.active && workspace.pages.some(page => page.id === saved.page)) workspace.current = saved.page;
  let project = workspace.pages.find(page => page.id === workspace.current);
  let blocksByParent;
  let isEditing = true;
  let device = Object.hasOwn(prototypeDevices, saved.device) ? saved.device : 'desktop';
  let dataSession;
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
  let editingOverlay;
  let renderVersion = 0;
  let instanceRefreshQueued = false;
  let menuOrigin = viewport;

  const categories = [
    { value: 'find-component', label: '搜索组件…' }, { separator: true },
    ...Object.keys(componentCategories).map(label => ({ value: label, label, keepOpen: true })),
  ];
  const normalize = text => text.toLowerCase().replace(/[\s_-]/gu, '');
  const componentTypes = new Map(Object.values(componentCategories).flat().map(type => {
    const { title } = prototypeComponents[type];
    const tag = widgets.get(type)?.tag ?? (type === 'header' ? '' : 'hy-' + type);
    return [type, [title, type, tag].map(normalize)];
  }));
  const componentSearch = find('#prototype-component-search');
  const query = componentSearch.querySelector('input');
  const results = componentSearch.querySelector('.prototype-search-results');
  function filterComponents() {
    const term = normalize(query.value);
    results.replaceChildren();
    const matches = [...componentTypes].filter(([, names]) => names.some(name => name.includes(term)));
    if (term) matches.sort((a, b) => Number(b[1].includes(term)) - Number(a[1].includes(term)));
    for (const [type] of matches) {
      const { title } = prototypeComponents[type];
      const item = document.createElement('button');
      item.type = 'button';
      item.textContent = title;
      item.addEventListener('click', () => {
        componentSearch.close();
        addComponent(type);
      });
      results.append(item);
    }
    if (!results.childElementCount) results.textContent = '没有匹配的组件';
    results.scrollTop = 0;
  }
  query.addEventListener('input', filterComponents);
  query.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    results.firstElementChild?.click();
  });
  add.items = categories;
  new MutationObserver(() => {
    addTrigger.setAttribute('aria-expanded', String(add.open));
    if (!add.open) add.items = categories;
  })
    .observe(add, { attributes: true, attributeFilter: ['open'] });

  const currentBlock = () => project.blocks.find(block => block.id === selectedId);
  const childrenOf = id => blocksByParent.get(id) ?? [];
  const familyOf = block => [block, ...childrenOf(block.id).flatMap(familyOf)];
  const renderData = () => ({ ...project, get images() { return images; } });
  const dataContext = () => ({ session: dataSession, device, pageId: project.id, editing: true, workspace });
  function projectArtwork() {
    const candidates = isEditing ? [project] : workspace.pages.filter(page => page === project || page.overlay);
    return needsArtwork(workspace, candidates);
  }
  const canDeletePage = () => project.overlay || workspace.pages.some(page => page !== project && !page.overlay);
  function nextBlockIds(count = 1, page = project) {
    const refs = workspace.library?.filter(entry => entry.page === page.id) ?? [];
    const sources = new Set(refs.map(entry => entry.id));
    const reserved = workspace.pages.flatMap(page => page.blocks
      .filter(block => sources.has(block.ref)).flatMap(block => Object.keys(block.overrides ?? {}).map(Number)));
    for (const block of page.blocks) {
      if (block.action?.type==='tab') reserved.push(block.action.target);
      for (const event of block.events??[]) for (const step of event.steps) if (step.target) reserved.push(step.target);
    }
    return nextIds([...page.blocks, ...refs.map(entry => ({ id: entry.block })), ...reserved.map(id => ({ id }))], count);
  }
  const parentLayout = block => effectiveLayout(bindTokens(project.blocks.find(item => item.id === block.parentId) ?? project,workspace.theme?.tokens), device);
  const inFlow = block => isFlow(block, parentLayout(block), device);
  const isHidden = block => Boolean(block && effectiveItem(block, device).hidden);
  const resetDataSession = () => {
    dataSession?.dispose();
    dataSession = createPrototypeDataSession(workspace.data, { simulate: !isEditing });
  };
  const focusCanvas = () => viewport.focus({ preventScroll: true });
  const viewKey = () => workspace.id + ':' + project.id;
  const selection = () => project.blocks.filter(block => selectedIds.includes(block.id));
  const editableSelection = () => selection().filter(block => !isLocked(block));

  const settings = initializePrototypeSettings(root, {
    state: () => ({ workspace, project, device, isEditing, session: dataSession }),
    selectDevice(value) {
      if (!Object.hasOwn(prototypeDevices, value) || value === device) return;
      device = value; render(); queueSave();
    },
    changePage(changes) { remember(snapshot()); Object.assign(project, changes); render(); },
    changeData(data) {
      remember(snapshot()); workspace.data = data; resetDataSession(); render(); status.textContent = '已保存项目数据';
    },
  });
  const presentation = initializePrototypePresentation(root, {
    state: () => ({ workspace, project, isEditing, selected: selectedIds.length === 1 ? currentBlock() : undefined,
      family: currentBlock() ? familyOf(currentBlock()) : [] }),
    board,download,
    update(changes, message) {
      checkLibrary({...workspace,...changes});
      remember(snapshot());
      Object.assign(workspace, changes);
      render();
      status.textContent = message;
    },
    changePage(overlay) {
      remember(snapshot());
      if (overlay && workspace.start === project.id) workspace.start = undefined;
      if (overlay && !project.overlay && !project.blocks.length) {
        project.width = overlay === 'dialog' ? 480 : 390;
        project.height = overlay === 'drawer' ? 550 : 360;
      }
      project.overlay = overlay;
      render();
    },
    locate: locateFlowBlock,
    insert(entry, source) {
      const block = { type: 'instance', ref: entry.id, title: entry.name, text: '', x: 16,
        y: Math.min(geometryLimit - source.height, Math.max(0, ...childrenOf().map(item => item.y + item.height)) + 16),
        width: Math.min(source.width, project.width - 16), height: source.height, size: source.size, breakpoints: source.breakpoints };
      if (!insertBlocks([[block]], {})) return false;
      status.textContent = '已插入复用区块实例';
      return true;
    },
    report(message) { status.textContent = message; },
    allocateReference() {
      return nextId(reservedMasters(workspace));
    },
  });
  const projectControls = initializeProjectControls(root, {
    active: () => workspace,
    projects,
    refresh() {
      for (const saved of readDrafts().projects) if (saved.id !== workspace.id && !draftHistory.get(saved.id)?.undo.length) {
        projects.set(saved.id, saved);
        writer.track(saved);
      }
    },
    open: openWorkspace,
    create(name) {
      openWorkspace(createWorkspace(workspace.kind, name));
      status.textContent = '已新建独立项目';
    },
    rename(name) {
      workspace.name = name;
      queueSave();
    },
    saveVersion(name) {
      finishNudge();
      const previous = workspace.versions;
      const versions = previous ?? [];
      if (versions.length >= versionLimit) return;
      const version = { id: nextId(versions), name, createdAt: Date.now(), content: structuredClone(workspaceDocument(workspace)) };
      workspace.versions = [...versions, version];
      if (saveDraft()) return version;
      workspace.versions = previous;
    },
    restoreVersion(version) {
      finishNudge();
      cacheView();
      remember(snapshot());
      Object.assign(workspace, structuredClone(version.content));
      project = workspace.pages.find(page => page.id === workspace.current);
      isEditing = true;
      editingOverlay = undefined;
      visitedPages = [];
      resetDataSession();
      restoreView();
      queueSave();
      status.textContent = '已恢复版本「' + version.name + '」';
    },
    removeVersion(version) {
      workspace.versions = workspace.versions.filter(item => item !== version);
      queueSave();
    },
  });
  initializeDeliveryControls(root, {
    active: () => workspace,
    verify: verifyDelivery,
    deliver: (document, format, issueCount) => deliver(document, format, issueCount, workspaceFileBase(workspace)),
  });
  resetDataSession();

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
    const active = document.activeElement;
    const block = currentBlock();
    const pendingTitle = active === titleField && block && !titleField.disabled
      ? { title: titleField.value.trim() || prototypeComponents[block.type].title } : null;
    const inline = block && frames.get(block.id)?.querySelector(':scope > .prototype-inline');
    const pendingText = (inline || active === textField) && block && !textField.disabled
      ? { text: (inline || textField).value } : null;
    const pendingPageTitle = active === pageTitle ? pageTitle.value.trim() : '';
    const draft = pendingTitle || pendingText || pendingPageTitle
      ? { ...workspace, pages: workspace.pages.map(item => item === project ? { ...project, title: pendingPageTitle || project.title,
        blocks: project.blocks.map(item => item === block ? { ...item, ...pendingTitle, ...pendingText } : item) } : item) }
      : workspace;
    try {
      const copy = writer.project(draft);
      if (copy) {
        const old = workspace.id;
        const latest = readDrafts().projects.find(saved => saved.id === old);
        if (latest) projects.set(old, latest);
        else projects.delete(old);
        const stacks = history();
        workspace.id = copy.id;
        workspace.name = copy.name;
        projects.set(copy.id, workspace);
        recentlyUsed.set(workspace.kind, copy.id);
        draftHistory.set(copy.id, stacks);
        draftHistory.delete(old);
        for (const [key, view] of views) if (key.startsWith(old + ':')) views.set(copy.id + key.slice(old.length), view);
        projectControls.sync();
        status.textContent = '其他标签页已更新项目，本次编辑已保存为冲突副本';
      }
      find('#prototype-draft-status').textContent = copy ? '草稿已保存为冲突副本' : '草稿已保存';
      saveView();
      return true;
    } catch {
      find('#prototype-draft-status').textContent = '草稿保存失败，请下载项目文件';
      return false;
    }
  }

  function saveView() {
    cacheView();
    try { writer.view({ active: workspace.id, page: project.id, device, templates: [...recentlyUsed], views: [...views] }); }
    catch { /* View preferences are optional and cannot roll back a saved project. */ }
  }

  function queueSave() {
    if (saveQueued) return;
    saveQueued = true;
    queueMicrotask(() => { saveQueued = false; saveDraft(); });
  }

  viewport.addEventListener('scroll', () => {
    clearTimeout(scrollSave);
    scrollSave = setTimeout(saveView, 150);
  }, { passive: true });
  function scheduleTextSave() {
    clearTimeout(textSave);
    textSave = setTimeout(saveDraft, 150);
  }
  for (const field of [titleField, textField, pageTitle]) field.addEventListener('input', scheduleTextSave);
  window.addEventListener('pagehide', () => {
    finishNudge();
    const field = document.activeElement;
    if (field instanceof HTMLInputElement && inspector.contains(field) && field.type !== 'file') {
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
    saveDraft();
  });

  function history() {
    if (!draftHistory.has(workspace.id)) draftHistory.set(workspace.id, { undo: [], redo: [] });
    return draftHistory.get(workspace.id);
  }

  function snapshot() {
    const pages = workspace.pages.map(page => ({ ...page, blocks: page.blocks.map(block => ({ ...block })) }));
    return { pages, assets:workspace.assets, comments:workspace.comments, data: workspace.data, theme: workspace.theme, library: workspace.library, start: workspace.start, current: project.id, selectedIds: [...selectedIds], blocks: pages.find(page => page.id === project.id).blocks };
  }

  function updateHistoryControls() {
    undo.disabled = history().undo.length === 0;
    redo.disabled = history().redo.length === 0;
  }

  let editRevision = 0;
  function remember(before) {
    finishNudge();
    editRevision++;
    const stacks = history();
    stacks.undo.push(before);
    if (stacks.undo.length > historyLimit) stacks.undo.shift();
    stacks.redo.length = 0;
    updateHistoryControls();
    queueSave();
    queueInstanceRefresh();
  }

  function restoreHistory(direction) {
    finishNudge();
    const stacks = history();
    const state = stacks[direction].pop();
    if (!state) return;
    editRevision++;
    stacks[direction === 'undo' ? 'redo' : 'undo'].push(snapshot());
    const { pages, theme, library, start } = state;
    Object.assign(workspace, { pages, theme, library, start,assets:state.assets,comments:state.comments });
    if (workspace.data !== state.data) { workspace.data = state.data; resetDataSession(); }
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
      for (const preview of surface.querySelectorAll('hy-image-preview[data-widget]')) {
        preview.images = images.map((src, i) => ({ src, alt: '图片 ' + (i + 1) }));
      }
      artworkStatus.textContent = '';
      for (const figure of surface.querySelectorAll('.prototype-photo[data-photo]')) {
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
      if (projectArtwork()) artworkStatus.textContent = '示例图片加载失败。可重试导出，或切换模板后重新加载。';
      throw error;
    });
    return imageRequest;
  }

  function requestImages() {
    if (!projectArtwork()) { artworkStatus.textContent = ''; return; }
    void getImages().catch(() => { /* getImages already reports the failure. */ });
  }

  const geometryOf = item => ({ ...item, ...effectiveItem(item, device) });
  function geometryChanged(block, original) {
    const now = effectiveItem(block, device), old = effectiveItem(original, device);
    return block.x !== original.x || block.y !== original.y || now.width !== old.width || now.height !== old.height;
  }

  function resizeDescendants(parent, old) {
    const before = geometryOf(old), after = geometryOf(parent);
    if (after.width === before.width && after.height === before.height) return;
    for (const child of childrenOf(parent === project ? undefined : parent.id)) {
      if (child.fill || inFlow(child)) continue;
      const original = { ...child };
      writeGeometry(child, resizeChild(geometryOf(child), before, after));
      fitFrame(frames.get(child.id), child);
      resizeDescendants(child, original);
    }
  }

  function writeGeometry(block, rect) {
    const current = effectiveItem(block, device);
    for (const key of geometryKeys) {
      const dimension = key === 'width' || key === 'height';
      const breakpoint = block.breakpoints?.[device];
      const limit = key === 'width' && (breakpoint?.size?.width ?? block.size?.width) !== undefined ? 4096 : geometryLimit;
      const value = Math.min(limit, Math.max(dimension ? 1 : 0, Math.round(rect[key])));
      if (dimension && value === current[key]) continue;
      if (dimension && breakpoint?.size?.[key] !== undefined) {
        block.breakpoints = { ...block.breakpoints, [device]: { ...breakpoint, size: { ...breakpoint.size, [key]: value } } };
      } else {
        if (dimension && block.size?.[key] !== undefined) block.size = { ...block.size, [key]: value };
        block[key] = value;
      }
    }
  }

  function applyGeometry(frame, rect) {
    const padding = regionPadding(frame.parentElement);
    const width = Math.max(frame.minWidth, frame.parentElement === board ? Math.min(rect.width, project.width) : rect.width);
    const height = Math.max(frame.minHeight, frame.parentElement === board ? Math.min(rect.height, project.height) : rect.height);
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
      type: block.type,
      label: `${block.title}${isHidden(block) ? '（隐藏）' : ''}${block.locked ? '（锁定）' : ''}`,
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
      const term = normalize(find('#prototype-layer-search').value);
      const filter = nodes => nodes.map(node => ({ ...node, children: filter(node.children) }))
        .filter(node => normalize(node.label).includes(term) || node.children.length);
      const data = term ? filter(layerNodes()) : layerNodes();
      const open = new Set(layers.expandedKeys);
      function branches(node) {
        return node.children.length ? [node.id, ...node.children.flatMap(branches)] : [];
      }
      const known = new Set(layers.data.flatMap(branches));
      for (const key of data.flatMap(branches)) if (term || !known.has(key)) open.add(key);
      layers.data = data;
      layers.expandedKeys = [...open];
    }
    layers.selectedIds = destinationOverride ? [destinationOverride] : selectedIds.map(String);
    blockPicker.value = block ? String(block.id) : '';
    blockPicker.disabled = project.blocks.length === 0;
    remove.disabled = !editableSelection().length;
    titleField.disabled = !editable;
    const siblings = block && frames.get(block.id)?.parentElement;
    const candidates = editableSelection().filter(item => !inFlow(item));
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
    textField.maxLength = textTypes.includes(block?.type) ? 8000 : 250;
    textField.value = block?.text ?? '';
    textField.disabled = !editable || !prototypeComponents[block.type].editableText;
    directionField.parentElement.hidden = block?.type !== 'split';
    directionField.disabled = !editable;
    directionField.value = block?.direction ?? 'horizontal';
    arrange.disabled = candidates.length < 2;
    fitSelection.disabled = !block;
    align.disabled = !editable || block.fill || inFlow(block);
    layerVisibility.disabled = !editable;
    layerVisibility.textContent = isHidden(block) ? '显示图层' : '隐藏图层';
    layerLock.disabled = !block || !block.locked && !editable;
    layerLock.textContent = block?.locked ? '解锁图层' : '锁定图层';
    syncGeometry(block);
    syncProperties(block);
  }

  function syncGeometry(block) {
    const size = block && effectiveItem(block, device);
    find('#prototype-readout').textContent = isEditing ? [
      project.width + ' × ' + project.height, Math.round(zoom * 100) + '%', '选中 ' + selectedIds.length,
      block && block.title + '  ·  X ' + block.x + '  Y ' + block.y + '  ·  ' + size.width + ' × ' + size.height,
    ].filter(Boolean).join('     /     ') : '';
    for (const [key, field] of geometryFields) {
      if (key === 'width' || key === 'height') field.min = String(minimum(block?.type)[key === 'width' ? 0 : 1]);
      field.value = block ? String(size[key] ?? block[key]) : '';
      field.disabled = !block || isLocked(block) || block.fill || inFlow(block) || block.type === 'group' && (key === 'width' || key === 'height');
    }
  }

  function selectMany(ids, region) {
    // A canvas pointerdown changes selection before the browser dispatches blur.
    const active = document.activeElement;
    if (ids.at(-1) !== selectedId && (active === titleField || active === textField || [...geometryFields.values()].includes(active) || active?.classList.contains('prototype-inline'))) active.blur();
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
    if (!block.parentId) return board;
    const parent = frames.get(block.parentId);
    return [...parent.firstElementChild.querySelectorAll(regionSelector)].find(region =>
      region.dataset.prototypeRegion === block.region && region.closest('.prototype-edit-frame') === parent);
  }

  function placeFrame(frame, block) {
    const placement = placementFor(block);
    frame.bounds = 'none';
    placement.append(frame);
    const layout = parentLayout(block);
    applyPrototypeItemLayout(frame, block, layout, device);
    const flow = isFlow(block, layout, device);
    frame.movable = true;
    frame.resizable = !flow && block.type !== 'group' && !block.fill;
    fitFrame(frame, block);
  }

  function fitFrame(frame, block) {
    const placement = frame.parentElement;
    if (inFlow(block)) return;
    const size = effectiveItem(block, device);
    const padding = regionPadding(placement);
    if (block.fill) {
      frame.setRect({ x: padding, y: padding,
        width: (block.parentId ? placement.clientWidth : project.width) - 2 * padding,
        height: (block.parentId ? placement.clientHeight : project.height) - 2 * padding });
      return;
    }
    const width = block.parentId && block.props?.fillWidth && placement.clientWidth
      ? Math.max(minWidth, placement.clientWidth - block.x - 2 * padding) : size.width;
    const height = block.parentId && block.props?.fillHeight && placement.clientHeight
      ? Math.max(minHeight, placement.clientHeight - block.y - 2 * padding) : size.height;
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

  function allowsFamilies(parent, families) {
    const byId = new Map(project.blocks.map(item => [item.id, item]));
    let depth = 0;
    for (let p = parent; p; p = byId.get(p.parentId)) depth++;
    for (const family of families) {
      if (!acceptsChild(parent, family[0])) return false;
      const depths = new Map([[family[0].id, depth]]);
      for (const item of family.slice(1)) depths.set(item.id, depths.get(item.parentId) + 1);
      if (Math.max(...depths.values()) > 32) return false;
    }
    return true;
  }
  const marker = document.createElement('div');
  marker.className = 'prototype-insertion';
  marker.hidden = true;
  surface.append(marker);
  function findDropTarget(drag) {
    for (const element of document.elementsFromPoint(drag.clientX, drag.clientY)) {
      if (drag.frame.contains(element)) continue;
      if (!board.contains(element)) return undefined;
      const region = element.closest(regionSelector);
      if (region && board.contains(region)) {
        const owner = project.blocks.find(item => item.id === Number(region.closest('.prototype-edit-frame')?.dataset.blockId));
        if (!owner || isLocked(owner)) return;
        const dragged = project.blocks.find(item => item.id === Number(drag.frame.dataset.blockId));
        if (dragged && !allowsFamilies(owner, [familyOf(dragged)])) return;
        if (dragged && !canAddInstance(project,owner.id,workspace,familyOf(dragged))) return;
        return region;
      }
      return element.closest('.prototype-container') ? undefined : board;
    }
  }

  function highlightDrop(drag) {
    const target = findDropTarget(drag);
    drag.beforeId = insertionAt(target, drag, marker);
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
    marker.hidden = true;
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
    const width = Math.max(frame.minWidth, Math.min(origin.width, target.clientWidth));
    const height = Math.max(frame.minHeight, Math.min(origin.height, target.clientHeight));
    const x = Math.min(target.clientWidth - width - padding, clientX - drag.offsetX * width / origin.width);
    const y = Math.min(target.clientHeight - height - padding, clientY - drag.offsetY * height / origin.height);
    writeGeometry(block, { x: Math.max(0, x), y: Math.max(0, y), width, height });
    project.blocks.splice(project.blocks.indexOf(block), 1);
    const index = project.blocks.findIndex(item => item.id === drag.beforeId);
    project.blocks.splice(index < 0 ? project.blocks.length : index, 0, block);
    blocksByParent = groupPrototypeBlocks(project.blocks);
    placeFrame(frame, block);
    if (drag.beforeId && inFlow(block)) target.insertBefore(frame, frames.get(drag.beforeId));
    if (previousParent === block.parentId && inFlow(block)) writeGeometry(block, origin);
    if (!block.fill && !inFlow(block)) writeGeometry(block, localRect(frame, frame.rect));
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
    const others = childrenOf(block.parentId).filter(item => item.region === block.region && !isHidden(item) && !members.has(item.id));
    const result = { ...rect };
    if (draw) guideParent = target;
    for (const [axis, dimension, extent] of [['x', 'width', target.clientWidth], ['y', 'height', target.clientHeight]]) {
      const origin = rect[axis];
      const size = rect[dimension];
      const edges = [0, extent / 2 - padding, extent - 2 * padding,
        ...others.flatMap(item => [item[axis], item[axis] + item[dimension] / 2, item[axis] + item[dimension]])];
      if (target === board && find('#prototype-rulers').checked) edges.push(...(project.guides ?? []).filter(g => g.axis === axis).map(g => g.value));
      const near = 6 / zoom;
      let offset = near;
      let guide;
      for (const edge of edges) {
        for (const point of [origin, origin + size / 2, origin + size]) {
          if (Math.abs(edge - point) < Math.abs(offset)) { offset = edge - point; guide = edge; }
        }
      }
      const gap = equalGap(others, axis, dimension, origin, size);
      if (Math.abs(gap - origin) < Math.abs(offset)) { offset = gap - origin; guide = gap; }
      result[axis] = guide === undefined ? Math.round(origin / 8) * 8 : origin + offset;
      if (draw) {
        target.toggleAttribute(`data-guide-${axis}`, guide !== undefined);
        if (guide !== undefined) target.style.setProperty(`--prototype-guide-${axis}`, `${guide + padding}px`);
      }
    }
    return result;
  }

  function moveSiblings(origins, dx, dy, snap = false, draw = false) {
    origins = origins.filter(item => !item.fill).map(geometryOf);
    if (!origins.length) return;
    const base = origins[0];
    const rect = snap ? snapMove(base, { ...base, x: base.x + dx, y: base.y + dy }, new Set(origins.map(item => item.id)), draw) : null;
    if (rect) { dx = rect.x - base.x; dy = rect.y - base.y; }
    dx = Math.min(geometryLimit - Math.max(...origins.map(item => item.x)), Math.max(dx, -Math.min(...origins.map(item => item.x))));
    dy = Math.min(geometryLimit - Math.max(...origins.map(item => item.y)), Math.max(dy, -Math.min(...origins.map(item => item.y))));
    if (!base.parentId) {
      dx = Math.min(dx, project.width - Math.max(...origins.map(item => item.x + item.width)));
      dy = Math.min(dy, project.height - Math.max(...origins.map(item => item.y + item.height)));
    }
    for (const item of origins) {
      const block = project.blocks.find(block => block.id === item.id);
      const frame = frames.get(item.id);
      const applied = applyGeometry(frame, { ...item, x: item.x + dx, y: item.y + dy });
      const local = localRect(frame, applied);
      block.x = Math.min(geometryLimit, Math.max(0, Math.round(local.x)));
      block.y = Math.min(geometryLimit, Math.max(0, Math.round(local.y)));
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
    if (project.blocks.some(block => {
      const prior = original.get(block.id);
      return !prior || block.ratio !== prior.ratio || geometryChanged(block, prior);
    })) remember(before);
  }

  function nudgeSelection(x, y, step) {
    const items = editableSelection().filter(item => !inFlow(item));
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
    move.axis = event.shiftKey ? Math.abs(event.clientX - move.startX) > Math.abs(event.clientY - move.startY) ? 'x' : 'y' : undefined;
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
    if (pointer?.event.pointerId === event.pointerId) {
      if (pointer.split) queueInstanceRefresh();
      pointer = undefined;
    }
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
    frame.disabled = isLocked(block);
    frame.minWidth = block.fill ? 1 : minimum(block.type)[0];
    frame.minHeight = block.fill ? 1 : minimum(block.type)[1];
    frame.setAttribute('move-handle', '[data-prototype-grip]');
    frame.setAttribute('cancel', '[data-no-move]');
    const grip = document.createElement('button');
    grip.type = 'button';
    grip.setAttribute('data-prototype-grip', '');
    const icon = document.createElement('hy-icon');
    icon.name = 'grip';
    grip.append(icon);
    const content = createPrototypeBlock(block, renderData(), true, undefined, dataContext());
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
      frame.aspectRatio = block.aspect || pointer.event.shiftKey ? block.width / block.height : null;
      if (event.detail.handle === 'move') {
        const box = frame.getBoundingClientRect();
        const { pointerId, clientX, clientY } = pointer.event;
        move = { frame, pointerId, clientX, clientY, startX: clientX, startY: clientY, copy: pointer.event.altKey && selectedIds.length === 1, offsetX: (clientX - box.left) / zoom, offsetY: (clientY - box.top) / zoom,
          group: beforeDrag.blocks.filter(item => selectedIds.includes(item.id) && !isLocked(item)) };
      }
    });
    frame.addEventListener('resize', event => {
      if (event.composedPath()[0] !== frame || event.detail.source === 'api') return;
      if (event.detail.source === 'keyboard') beginNudge();
      if (event.detail.handle === 'move' && move?.frame === frame) {
        const origin = beforeDrag.blocks.find(item => item.id === block.id);
        const point = pointIn(frame.parentElement, move);
        if (!inFlow(block)) moveSiblings(move.group, move.axis === 'y' ? 0 : point.x - move.offsetX - origin.x,
          move.axis === 'x' ? 0 : point.y - move.offsetY - origin.y, snapControl.checked && !move.axis, true);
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
      if (drag?.started && drag.copy && !event.detail.cancelled && drag.target) {
        const target = drag.target;
        const copy = structuredClone(familyOf(block));
        if (target !== frame.parentElement || inFlow(block)) {
          const {x,y} = pointIn(target, drag);
          writeGeometry(copy[0], { ...origin, x: x - drag.offsetX, y: y - drag.offsetY });
        }
        writeGeometry(block, origin);
        fitFrame(frame, block);
        updateGroupBounds(block);
        insertBlocks([copy], destinationFor(target), true, undefined, drag.beforeId);
        return;
      }
      if (event.detail.cancelled || (block.parentId && drag?.started && !drag.target)) {
        for (const item of drag?.group ?? [origin]) {
          const current = project.blocks.find(block => block.id === item.id);
          Object.assign(current, { x:item.x, y:item.y, width:item.width, height:item.height, size:item.size, breakpoints:item.breakpoints });
          fitFrame(frames.get(item.id), current);
        }
        updateGroupBounds(block);
      } else if (drag?.group.length === 1 && drag.target && (drag.target !== frame.parentElement || inFlow(block))) {
        const destination = destinationFor(drag.target);
        if (!validStructure(project.blocks.map(item => item === block ? { ...item, ...destination } : item))) {
          writeGeometry(block, origin);
          fitFrame(frame, block);
          updateGroupBounds(block);
          return;
        }
        moveToRegion(block, drag, origin);
        remember(before);
      } else {
        if (drag?.started && !inFlow(block)) {
          const point = pointIn(frame.parentElement, drag);
          moveSiblings(drag.group, drag.axis === 'y' ? 0 : point.x - drag.offsetX - origin.x,
            drag.axis === 'x' ? 0 : point.y - drag.offsetY - origin.y, snapControl.checked && !drag.axis);
        }
        if (!drag) resizeDescendants(block, origin);
        if ((drag?.group ?? [origin]).some(item => {
          const current = project.blocks.find(block => block.id === item.id);
          return geometryChanged(current, item);
        })) remember(before);
      }
      if (block.id === selectedId) syncGeometry(block);
    });
    frames.set(block.id, frame);
    frame.toggleAttribute('data-fill', Boolean(block.fill));
    placeFrame(frame, block);
    if (isContainer) for (const region of content.querySelectorAll(regionSelector)) regionResize.observe(region);
    nameFrame(frame, block);
    for (const child of childrenOf(block.id)) renderFrame(child);
    return frame;
  }

  function nameFrame(frame, block) {
    frame.setAttribute('aria-label', block.title);
    frame.querySelector(':scope > [data-prototype-grip]').setAttribute('aria-label', `${inFlow(block) ? '选择' : '移动'} ${block.title}`);
  }

  function queueInstanceRefresh() {
    if (!isEditing || instanceRefreshQueued) return;
    const refs = new Set(workspace.library?.filter(entry => entry.page === project.id).map(entry => entry.id));
    if (!refs.size) return;
    const instances = project.blocks.filter(block => block.type === 'instance');
    if (!instances.length) return;
    const version = renderVersion;
    instanceRefreshQueued = true;
    queueMicrotask(() => {
      instanceRefreshQueued = false;
      if (version !== renderVersion) return;
      for (const block of instances) {
        const frame = frames.get(block.id);
        if (!frame || !project.blocks.includes(block)) continue;
        const content = createPrototypeBlock(block, renderData(), true, undefined, dataContext());
        content.inert = true;
        frame.firstElementChild.replaceWith(content);
      }
    });
  }

  function render() { return withTokenBatch(workspace.theme?.tokens, renderWorkspace); }
  function renderWorkspace() {
    renderVersion++;
    const samePage = renderedPage === viewKey();
    const storedTabs = views.get(viewKey())?.tabs;
    const tabValues = new Map(samePage && frames.size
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
    for (const id of ['add-tools', 'view-tools', 'page-actions']) find('#prototype-' + id).hidden = !isEditing;
    atlas.sync();
    const pageOptions = sheetTabs(workspace.pages.filter(page => isEditing || !page.overlay),project)
      .map(({page,active}) => ({ value: String(active.id), label: pageLabel(page) }));
    const grouped=workspace.pages.some(page=>page!==project&&sheet(page)===sheet(project));
    deletePage.textContent=grouped?'删除画板':'删除页面';
    const options = pageTabs.options;
    if (options.length !== pageOptions.length || pageOptions.some(({ value, label }, index) =>
      options[index].value !== value || options[index].label !== label)) pageTabs.options = pageOptions;
    pageTabs.value = pagePanel.slot = String(project.id);
    addPage.hidden = !isEditing;
    addPage.disabled = workspace.pages.length >= 30;
    deletePage.disabled = !canDeletePage();
    pageTitle.value = project.title;
    for (const [key, field] of Object.entries(canvasFields)) field.value = String(project[key]);
    for (const button of modeButtons) button.setAttribute('aria-pressed', String((button.dataset.prototypeMode === 'edit') === isEditing));
    settings.sync();
    presentation.sync();
    projectControls.sync();
    if (isEditing) {
      disposePrototypePage(board);
      delete board._prototypeMotion;
      setPrototypeBoard(board, project, device, workspace.theme);
      board.classList.add('prototype-edit-board');
      board.replaceChildren();
      for (const block of childrenOf()) renderFrame(block);
      for (const [index, block] of project.blocks.entries()) {
        const frame = frames.get(block.id);
        frame.style.zIndex = String(index + 1);
        const tab = frame.querySelector(':scope > .prototype-container > hy-tabs');
        if (tab && tab.options.some(option => option.value === tabValues.get(block.id))) tab.value = tabValues.get(block.id);
      }
      revealTabs(frames.get(selectedId));
      syncSelection(true);
    } else renderPrototypePage(board, renderData(), navigatePage, { device, session: dataSession, workspace, portal: surface, preserveOverlay: samePage });
    studio.sync();
    applyZoom();
    updateHistoryControls();
    requestImages();
  }

  function openWorkspace(next) {
    finishNudge();
    saveDraft();
    workspace = next;
    projects.set(workspace.id, workspace);
    recentlyUsed.set(workspace.kind, workspace.id);
    template.value = workspace.kind;
    editingOverlay = undefined;
    resetDataSession();
    visitedPages = [];
    project = workspace.pages.find(page => page.id === workspace.current);
    status.textContent = '';
    showCurrentPage();
    queueSave();
  }

  template.addEventListener('change', () => {
    const kind = template.value;
    openWorkspace(projects.get(recentlyUsed.get(kind)) ?? projects.get(kind) ?? createWorkspace(kind));
  });

  function showCurrentPage() {
    if (!isEditing && project.overlay) changePage(startPrototypePage(workspace).id);
    else restoreView();
  }

  function changePage(id) {
    const next = workspace.pages.find(page => page.id === id);
    if (!next || next === project || !isEditing && next.overlay) return;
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
        if (previous !== project.id && workspace.pages.some(page => page.id === previous && !page.overlay)) {
          changePage(previous);
          break;
        }
      }
    } else if (id !== project.id && workspace.pages.some(page => page.id === id && !page.overlay)) {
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

  function insertPage(copy, artboard=false) {
    if (workspace.pages.length >= 30) { status.textContent = '每个项目最多 30 页'; return; }
    finishNudge();
    const id = nextId(reservedPages(workspace));
    const page = copy ? { ...structuredClone(project), id, title: `${project.title.slice(0, 74)} 副本` }
      : { id, kind: workspace.kind, title: `页面 ${id}`, width: project.width, height: project.height, blocks: [] };
    delete page.sheet;
    delete page.point;
    if (artboard) {
      page.sheet=sheet(project);
      if (!copy) page.title='画板 '+id;
    }
    if (copy) {
      for (const block of page.blocks) {
        for (const event of block.events??[]) for (const step of event.steps) if (step.page===project.id) step.page=id;
        if (block.action?.page === project.id) block.action.page = id;
        if (block.binding?.detailPage === project.id) block.binding.detailPage = id;
        for (const override of Object.values(block.overrides ?? {})) {
          if (override.binding?.detailPage === project.id) override.binding.detailPage = id;
        }
        if (block.submit?.page === project.id) block.submit.page = id;
      }
    }
    remember(snapshot());
    workspace.pages.push(page);
    changePage(id);
  }

  function locateFlowBlock(page, id, region) {
    changePage(page);
    select(id);
    const frame = frames.get(id);
    revealFrame(frame);
    if (region) {
      const tabs = frame?.querySelector(':scope > .prototype-container > hy-tabs');
      if (tabs) { tabs.value = region; queueSave(); }
    }
  }

  function syncConnections() {
    connections.hidden = !isEditing;
    if (isEditing && connections.open) renderPrototypeFlow(connections, workspace, { openPage: changePage, locate: locateFlowBlock });
  }
  connections.addEventListener('toggle', syncConnections);

  addPage.addEventListener('click', () => {
    insertPage(false);
    pageTabs.shadowRoot.querySelector('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
  });
  find('#prototype-copy-page').addEventListener('click', () => insertPage(true));
  deletePage.addEventListener('click', () => {
    if (!isEditing || !canDeletePage()) return;
    finishNudge();
    remember(snapshot());
    const index = workspace.pages.indexOf(project);
    workspace.pages.splice(index, 1);
    workspace.comments=workspace.comments?.filter(c=>c.page!==project.id);
    const sibling=workspace.pages.find(page=>sheet(page)===sheet(project));
    if (workspace.start === project.id) workspace.start = undefined;
    changePage(sibling?.id??workspace.pages[Math.max(0, index - 1)].id);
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
      const previous = { width: project.width, height: project.height };
      project[key] = value;
      resizeDescendants(project, previous);
      for (const block of childrenOf()) {
        if (!block.fill && !inFlow(block)) writeGeometry(block, localRect(frames.get(block.id), applyGeometry(frames.get(block.id), geometryOf(block))));
      }
      render();
    });
  }

  for (const button of modeButtons) button.addEventListener('click', () => {
    const edit = button.dataset.prototypeMode === 'edit';
    if (edit === isEditing) return;
    finishNudge();
    isEditing = edit;
    resetDataSession();
    visitedPages = [];
    status.textContent = '';
    if (!edit) {
      editingOverlay = project.overlay ? project.id : undefined;
      if (editingOverlay) { changePage(startPrototypePage(workspace).id); return; }
    } else if (editingOverlay) {
      const previousOverlay = editingOverlay;
      editingOverlay = undefined;
      if (project.id !== previousOverlay) { changePage(previousOverlay); return; }
    }
    render();
  });

  blockPicker.addEventListener('change', () => {
    select(blockPicker.value ? Number(blockPicker.value) : undefined);
    revealFrame(frames.get(selectedId));
  });

  function revealTabs(frame) {
    for (let region = frame?.closest(regionSelector); region; region = region.parentElement.closest(regionSelector)) {
      if (region.parentElement.localName === 'hy-carousel') region.parentElement.index = [...region.parentElement.children].indexOf(region);
      if (region.parentElement.localName === 'hy-tabs') region.parentElement.value = region.dataset.prototypeRegion;
    }
  }

  function revealFrame(frame) {
    revealTabs(frame);
    frame?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function changeGeometry(block, partial) {
    if (isLocked(block) || inFlow(block)) return;
    const frame = frames.get(block.id);
    const previous = geometryOf(block);
    if (block.aspect && partial.width) partial.height = partial.width * previous.height / previous.width;
    if (block.aspect && partial.height) partial.width = partial.height * previous.width / previous.height;
    const changed = localRect(frame, applyGeometry(frame, { ...previous, ...partial }));
    if (geometryKeys.some(key => previous[key] !== Math.round(changed[key]))) {
      remember(snapshot());
      writeGeometry(block, changed);
      resizeDescendants(block, previous);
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
    if (!block || !Number.isFinite(field.valueAsNumber)) { syncGeometry(block); return; }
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
      if (block.type === 'card' || block.type === 'cell-group') component.heading = value;
      if (block.type === 'form-item') component.label = value;
      if (block.type === 'watermark') component.content = value;
    } else {
      const content = createPrototypeBlock(block, renderData(), true, undefined, dataContext());
      content.inert = true;
      current.replaceWith(content);
    }
    nameFrame(frame, block);
    syncSelection(true);
    syncConnections();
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
  function detachInstance() {
    const instance=currentBlock();
    if (instance?.type!=='instance'||isLocked(instance)) return;
    const source=resolveInstance(instance,workspace);
    if (!source || project.blocks.length+source.blocks.length-1>500) {status.textContent='母版不可用或板块数量超限';return;}
    const family=structuredClone(source.blocks);
    const allocated=[instance.id,...(family.length>1?nextBlockIds(family.length-1):[])];
    const ids=new Map(family.map((item,index)=>[item.id,allocated[index]]));
    for (const item of family) {
      item.id=ids.get(item.id);
      if (item.parentId) item.parentId=ids.get(item.parentId);
      if (item.action?.type==='tab') item.action.target=ids.get(item.action.target)??item.action.target;
      for (const event of item.events??[]) for (const step of event.steps) if (step.target) step.target=ids.get(step.target)??step.target;
    }
    for (const key of ['parentId','region','fill','x','y','width','height','size','breakpoints','hidden','locked']) family[0][key]=instance[key];
    const parent=project.blocks.find(b=>b.id===instance.parentId);
    if (!allowsFamilies(parent,[family])) {status.textContent='此位置无法容纳解除关联后的区块';return;}
    const blocks = project.blocks.toSpliced(project.blocks.indexOf(instance), 1, ...family);
    const pages = workspace.pages.map(page => page === project ? { ...page, blocks } : page);
    try { parseWorkspace({ ...workspaceDocument(workspace), version: formatVersion, kind: workspace.kind, pages }); }
    catch (error) { status.textContent = '无法解除关联，' + error.message; return; }
    remember(snapshot());
    project.blocks = blocks;
    render();
    status.textContent='已解除关联，保留实例内容';
  }
  function syncProperties(block) {
    const disabled = !block || isLocked(block);
    sizing.value = block?.fill ? 'fill' : 'fixed';
    sizing.disabled = disabled || block?.type === 'group' || inFlow(block);
    background.value = block?.background || '#ffffff';
    background.disabled = disabled;
    resetBackground.disabled = disabled || !block?.background;
    const locked = block ? isLocked(block) : false;
    const widget = frames.get(block?.id)?.querySelector(':scope > .prototype-widget > [data-widget]');
    const flowItem = block && inFlow(block);
    const parentMode = block && parentLayout(block).mode;
    const pageNames = workspace.pages.map(pageLabel).join('\n');
    if (propertyState?.parentMode === parentMode && propertyState?.widget === widget && propertyState?.flowItem === flowItem && propertyState?.block === block && propertyState?.props === block?.props && propertyState?.action === block?.action &&
        propertyState?.locked === locked && propertyState?.page === project && propertyState.pageNames === pageNames &&
        propertyState.device === device && propertyState.data === workspace.data && propertyState.library === workspace.library && propertyState.theme === workspace.theme) return;
    const state = { block, widget, parentMode, flowItem, props: block?.props, action: block?.action, locked, page: project, pageNames, device, data: workspace.data, library: workspace.library, theme: workspace.theme };
    propertyState = state;
    const field = document.activeElement?.dataset.propertyField;
    const page = project;
    renderPropertyFields(propertyFields, { block, widget, project, pages: workspace.pages, library: workspace.library, data: workspace.data, theme: workspace.theme, device, parentMode, flowItem, locked,
      report: message => { status.textContent = message; },
      layout: () => layoutChildren(block),
      locate: locateFlowBlock,detach:detachInstance,
      change: changes => {
        if (page !== project || currentBlock() !== block || propertyState !== state || isLocked(block)) return;
        if (block.type==='instance') {
          const pages=workspace.pages.map(p=>p!==project?p:{...p,blocks:p.blocks.map(b=>b===block?{...block,...changes}:b)});
          try { checkLibrary({...workspace,pages}); }
          catch(error){status.textContent=error.message;propertyState=undefined;syncProperties(block);return;}
        }
        finishNudge();
        remember(snapshot());
        Object.assign(block, changes);
        propertyState = undefined;
        render();
      } });
    if(block?.extension&&!locked)pluginEditor(propertyFields,block,extension=>{
      if(propertyState!==state||block!==currentBlock()||isLocked(block))return;
      remember(snapshot());block.extension=extension;propertyState=undefined;render();
    },message=>{status.textContent=message});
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
      for (const child of childrenOf(parent.id).filter(block => block.region === region && !isHidden(block) && !isLocked(block))) {
        moves.push({ child, y });
        y = Math.min(geometryLimit, y + child.height + effectiveLayout(parent, device, workspace.theme?.spacing).gap);
      }
    }
    if (!moves.some(({ child, y }) => child.y !== y)) return;
    remember(snapshot());
    for (const { child, y } of moves) child.y = y;
    render();
  }

  function destinationFor(target) {
    return { parentId: target === board ? undefined : Number(target.closest('.prototype-edit-frame').dataset.blockId), region: target.dataset.prototypeRegion };
  }

  function validStructure(blocks) {
    if (!workspace.library?.length) return true;
    const pages = workspace.pages.map(page => page === project ? { ...page, blocks } : page);
    try { checkLibrary({ ...workspace, pages }); return true; }
    catch (error) { status.textContent = error.message; return false; }
  }

  function insertBlocks(families, destination, duplicate = false, origin, beforeId) {
    const inserted = families.flat();
    const crossProject = origin && !origin.startsWith(workspace.id + ':');
    if (inserted.some(block => block.type === 'instance') && (crossProject || !canAddInstance(project,destination.parentId,workspace,inserted))) {
      status.textContent = '请先导入跨项目组件库，并避免母版循环引用';
      return;
    }
    if (project.blocks.length + inserted.length > 500) { status.textContent = '每页最多 500 个板块'; return; }
    const parent = project.blocks.find(block => block.id === destination.parentId);
    if (parent && isLocked(parent)) return;
    if (!allowsFamilies(parent, families)) { status.textContent = '容器不支持此组件或嵌套超过 32 层'; return; }
    finishNudge();
    const allocated = nextBlockIds(inserted.length);
    const ids = new Map(inserted.map((block, index) => [block.id, allocated[index]]));
    let bottom = Math.max(0, ...childrenOf(destination.parentId).filter(block => block.region === destination.region)
      .map(block => block.y + block.height));
    const added = [];
    const planned = [];
    let nextHeight = project.height;
    for (const [source, ...descendants] of families) {
      const item = { ...source, id: ids.get(source.id), ...destination };
      if (!item.parentId) { delete item.parentId; delete item.region; }
      const sameRegion = source.parentId === item.parentId && source.region === item.region;
      if (parent && !duplicate && (!sameRegion || source.id === undefined)) {
        item.x = 0;
        item.y = bottom ? Math.min(geometryLimit - item.height, bottom + effectiveLayout(parent, device, workspace.theme?.spacing).gap) : 0;
        bottom = item.y + item.height;
      }
      writeGeometry(item, { ...item, ...effectiveItem(item, device) });
      if (!item.parentId) {
        item.y = Math.min(item.y, geometryLimit - item.height);
        item.width = Math.min(item.width, project.width);
        item.x = Math.min(item.x, project.width - item.width);
        nextHeight = Math.min(geometryLimit, Math.max(nextHeight, item.y + item.height + 16));
      }
      const group = [item, ...descendants.map(block => ({ ...block, id: ids.get(block.id), parentId: ids.get(block.parentId) }))];
      for (const block of group) {
        if (block.events) block.events=block.events.map(event=>({...event,steps:event.steps.map(step=>{
          if (step.target && ids.has(step.target)) return {...step,target:ids.get(step.target)};
          if (step.target && origin && origin!==viewKey()) return {...step,target:0};
          return crossProject && step.page ? {...step,page:0} : step;
        })}));
        if (block.action?.type === 'tab') {
          if (ids.has(block.action.target)) block.action = { ...block.action, target: ids.get(block.action.target) };
          else if (origin && origin !== viewKey()) delete block.action;
        } else if (crossProject && ['page', 'overlay'].includes(block.action?.type)) delete block.action;
        if (crossProject && block.binding?.detailPage) block.binding = { ...block.binding, detailPage: undefined };
        if (crossProject && block.submit?.page) block.submit = { ...block.submit, page: undefined };
      }
      planned.push(...group);
      added.push(item.id);
    }
    const index = project.blocks.findIndex(block => block.id === beforeId);
    const blocks = project.blocks.toSpliced(index < 0 ? project.blocks.length : index, 0, ...planned);
    if (!validStructure(blocks)) return;
    remember(snapshot());
    project.height = nextHeight;
    project.blocks = blocks;
    selectedIds = added;
    selectedId = added.at(-1);
    destinationOverride = undefined;
    render();
    revealFrame(frames.get(selectedId));
    return true;
  }

  add.addEventListener('item-select', ({ detail: { value: type } }) => {
    if (type === 'find-component') {
      query.value = '';
      filterComponents();
      componentSearch.showModal();
      return;
    }
    if (type === 'categories') { add.items = categories; return; }
    if (Object.hasOwn(componentCategories, type)) {
      add.items = [
        { value: 'categories', label: '返回分类', keepOpen: true },
        { separator: true },
        ...componentCategories[type].map(value => ({ value, label: prototypeComponents[value].title })),
      ];
      return;
    }
    addComponent(type);
  });

  function addComponent(type, placement, plugin) {
    if (!isEditing || !componentTypes.has(type)&&!plugin) return;
    const definition = prototypeComponents[type];
    const { title, width, height, text = '', layout } = definition;
    const y = Math.min(geometryLimit - height, Math.max(0, ...childrenOf().map(block => block.y + block.height)) + 16);
    const destination = placement ? destinationFor(placement.target) : destinationOverride ? destinationOf(destinationOverride) : { parentId: undefined, region: undefined };
    const item = { type, title, width: Math.max(minimum(type)[0], Math.min(width, project.width - 32)), height, text, x: 16, y, ...(layout && { layout: { ...layout } }) };
    if(plugin){item.extension=materialize(plugin);item.title=plugin.title}
    if (compositions[type] && find('#prototype-blank').checked) {
      item.props = { compose: true };
      item.layout = { mode: compositions[type][1] };
    }
    if (placement) {
      writeGeometry(item, { ...item, ...placement.size, ...pointIn(placement.target, placement) });
      item.width = Math.max(minimum(type)[0], item.width);
      item.height = Math.max(minimum(type)[1], item.height);
    }
    if (insertBlocks([[item]], destination, Boolean(placement), undefined, placement?.beforeId)) {
      if(plugin)find('#prototype-properties').open=true;
      tools.record(type);
      status.textContent = '已添加'+item.title;
    }
  }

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
    if (!insertBlocks(copies, { parentId: target.parentId, region: target.region }, duplicate, duplicate ? undefined : clipboard.origin)) return;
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
      const carousel = frame?.querySelector(':scope > .prototype-container > hy-carousel');
      if (carousel) carousel.index = [...carousel.children].findIndex(item => item.dataset.prototypeRegion === region.region);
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
    if (!allowsFamilies(project.blocks.find(item => item.id === parentId), moved.map(familyOf))) {
      status.textContent = '容器不支持此组件或嵌套超过 32 层'; return;
    }
    if (!canAddInstance(project,parentId,workspace,moved.flatMap(familyOf))) {
      status.textContent = '母版不能引用自身';
      return;
    }
    if (!validStructure(project.blocks.map(item => moved.includes(item) ? { ...item, parentId, region } : item))) return;
    remember(snapshot());
    const parent = project.blocks.find(block => block.id === parentId);
    let bottom = Math.max(0, ...childrenOf(parentId).filter(block => block.region === region).map(block => block.y + block.height));
    for (const block of moved) {
      block.parentId = parentId;
      block.region = region;
      block.x = 0;
      block.y = bottom ? Math.min(geometryLimit - block.height, bottom + effectiveLayout(parent ?? project, device, workspace.theme?.spacing).gap) : 0;
      if (!parent) {
        block.width = Math.min(block.width, project.width);
        project.height = Math.min(geometryLimit, Math.max(project.height, block.y + block.height + 16));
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
    const hidden = !isHidden(block);
    if (device === 'desktop') block.hidden = hidden;
    else block.breakpoints = { ...block.breakpoints, [device]: { ...block.breakpoints?.[device], hidden } };
    render();
  }
  layerVisibility.addEventListener('click', toggleLayerVisibility);
  layerLock.addEventListener('click', toggleLayerLock);

  function canGroup() {
    const editable = editableSelection();
    return selectedIds.length > 1 && project.blocks.length < 500 && editable.length === selectedIds.length && editable.every(block => !inFlow(block));
  }

  function sizeGroup(group) {
    const children = childrenOf(group.id);
    group.width = Math.min(geometryLimit, Math.max(minWidth, ...children.map(child => child.x + child.width)));
    group.height = Math.min(geometryLimit, Math.max(minHeight, ...children.map(child => child.y + child.height)));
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

  function groupSelection(auto = false) {
    if (!canGroup()) { status.textContent = '请先选择同一自由布局中的多个未锁定板块'; return; }
    const members = editableSelection();
    const parent = project.blocks.find(item => item.id === members[0].parentId);
    const wrapper = { type: auto === true ? 'container' : 'group' };
    if (!allowsFamilies(parent, members.map(block => [wrapper, { ...block, parentId: undefined }, ...familyOf(block).slice(1)]))) {
      status.textContent = '当前容器或嵌套深度不允许编组'; return;
    }
    const memberRects = members.map(block => ({ block, width: frames.get(block.id).width, height: frames.get(block.id).height }));
    const x = Math.min(...members.map(block => block.x));
    const y = Math.min(...members.map(block => block.y));
    const width = Math.max(...memberRects.map(({ block, width }) => block.x + width)) - x;
    const height = Math.max(...memberRects.map(({ block, height }) => block.y + height)) - y;
    if (width > geometryLimit || height > geometryLimit) { status.textContent = '选区超过编组尺寸范围'; return; }
    const group = {
      id: nextBlockIds()[0], type: 'group', title: '编组', text: '', x, y, width, height,
      parentId: members[0].parentId, region: members[0].region,
    };
    if (!validStructure([...project.blocks, group])) return;
    remember(snapshot());
    const top = project.blocks.indexOf(members.at(-1));
    if (auto === true) {
      const vertical = Math.max(...members.map(item => item.y)) - y > Math.max(...members.map(item => item.x)) - x;
      Object.assign(group, { type: 'container', title: '自动布局', layout: { mode: vertical ? 'column' : 'row', gap: 8 } });
      const ordered = members.slice().sort((a,b) => vertical ? a.y - b.y : a.x - b.x);
      project.blocks = project.blocks.map(item => members.includes(item) ? ordered.shift() : item);
    }
    project.blocks.splice(top + 1, 0, group);
    for (const rectangle of memberRects) {
      const { block, width, height } = rectangle;
      if (auto === true) block.size = { ...block.size, absolute: false, widthMode: 'fixed', heightMode: 'fixed' };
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
    const members = childrenOf(group.id);
    const parent = project.blocks.find(block => block.id === group.parentId);
    if (members.some(child => !acceptsChild(parent, child))) {
      status.textContent = '无法解组，父容器不支持其中的组件';
      return;
    }
    remember(snapshot());
    const ids = new Set(members.map(block => block.id));
    project.blocks = project.blocks.flatMap(block => block === group ? members : ids.has(block.id) ? [] : [block]);
    for (const block of members) {
      const rect = frames.get(block.id).rect;
      writeGeometry(block, { x: group.x + block.x, y: group.y + block.y, width: rect.width, height: rect.height });
      Object.assign(block, { parentId: group.parentId, region: group.region });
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
    const items = editableSelection().filter(item => !item.fill && !inFlow(item));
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
      (viewport.clientWidth - 20) / prototypeBoardWidth(project, device), (viewport.clientHeight - 20) / project.height)) : Number(zoomControl.value) || 1;
    board.style.zoom = String(zoom);
    zoomControl.querySelector('[value="fit"]').textContent = '适应 ' + Math.round(zoom * 100) + '%';
    find('#prototype-zoom-in').disabled = zoom >= 2;
    find('#prototype-zoom-out').disabled = zoom <= .1;
    tools.sync();
    if (isEditing) syncGeometry(currentBlock());
    else find('#prototype-readout').textContent = '';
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
    const enabling = panControl.getAttribute('aria-pressed') !== 'true';
    if (enabling) tools.choose('select');
    panControl.setAttribute('aria-pressed', String(enabling));
    find('[data-draw="select"]').setAttribute('aria-pressed', String(!enabling));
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
      { label: isHidden(block) ? '显示' : '隐藏', value: 'visibility', disabled: !editable },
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
  function editText() {
    const block = currentBlock();
    if (textField.disabled || !textTypes.includes(block?.type)) return;
    const frame = frames.get(block.id);
    if (frame.querySelector(':scope > .prototype-inline')) return;
    const field = document.createElement('textarea');
    field.className = 'prototype-inline';
    field.addEventListener('input', scheduleTextSave);
    field.setAttribute('data-no-move','');
    field.setAttribute('aria-label','画布文本');
    field.value = block.text;
    field.maxLength = textField.maxLength;
    const copy = frame.querySelector('.prototype-textbox');
    if (copy) field.style.font = getComputedStyle(copy).font;
    for (const name of ['click','pointerdown','dblclick']) field.addEventListener(name, event => event.stopPropagation());
    field.onkeydown = event => {
      event.stopPropagation();
      if (event.key === 'Escape') { field.value = block.text; field.blur(); focusCanvas(); }
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { field.blur(); focusCanvas(); }
    };
    field.onblur = () => {
      field.remove();
      queueSave();
      if (currentBlock() === block && !isLocked(block) && field.value !== block.text) {
        textField.value = field.value;
        textField.dispatchEvent(new Event('change'));
      }
    };
    frame.append(field);
    field.focus();
    field.select();
  }

  let styleClipboard;
  function copyStyle() {
    const block = currentBlock();
    if (!block) return;
    const props = Object.fromEntries(['fontSize','textColor','bold','textAlign'].map(key => [key, block.props?.[key]]));
    styleClipboard = { design:block.design, background:block.background, texture:block.texture, props };
    status.textContent = '已复制样式';
  }
  function pasteStyle() {
    const members = editableSelection();
    if (!styleClipboard || !members.length) return;
    remember(snapshot());
    const { props, ...appearance } = styleClipboard;
    for (const block of members) {
      Object.assign(block, appearance);
      if (textTypes.includes(block.type)) block.props = { ...block.props, ...props };
    }
    propertyState = undefined;
    render();
    status.textContent = '已应用样式';
  }
  viewport.addEventListener('dblclick', event => {
    if (isEditing && frameIn(event.composedPath()) === frames.get(selectedId)) editText();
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
    if (event.key === 'Escape' && panControl.getAttribute('aria-pressed') === 'true' && path.includes(viewport)) {
      event.preventDefault();
      panControl.click();
      return;
    }
    if (event.key === 'Escape' && event.defaultPrevented && path.includes(contextMenu)) menuOrigin.focus({ preventScroll: true });
    if (event.defaultPrevented || event.isComposing || add.open ||
        path.some(node => node instanceof HTMLElement && node.matches('dialog, .prototype-overlay'))) return;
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
    if (event.altKey) {
      if (modified && ['c','v'].includes(key)) { event.preventDefault(); if (key === 'c') copyStyle(); else pasteStyle(); }
      return;
    }
    if (modified && !event.repeat) {
      if (key === '/') action = () => find('#prototype-command-open').click();
      else if (key === 'z') action = event.shiftKey ? commands.redo : commands.undo;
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
        else if (key === 'escape' && document.fullscreenElement !== surface) action = () => { if (!tools.cancel()) select(block?.parentId); focusCanvas(); };
        else if (key === 'a' && event.shiftKey) action = () => groupSelection(true);
        else if (key === 'enter' && path.includes(viewport) && block) action = () => {
          const child = childrenOf(block.id).find(item => !isHidden(item));
          if (child) { select(child.id); revealFrame(frames.get(child.id)); } else editText();
        };
        else if (key === 'f' && !event.shiftKey) action = toggleFullscreen;
        else if (['v','t','r','o','f'].includes(key)) action = () => tools.choose(({v:'select',t:'textbox',r:'rectangle',o:'ellipse',f:'container'})[key]);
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
    const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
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
      workspaceFileBase(workspace) + '.json', 'application/json');
    status.textContent = '已下载项目文件';
  });
  const projectFile = find('#prototype-project-file');
  find('#prototype-load-project').addEventListener('click', () => projectFile.click());
  let importRevision = 0;
  projectFile.addEventListener('change', async () => {
    const file = projectFile.files[0];
    projectFile.value = '';
    if (!file) return;
    const revision = ++importRevision;
    try {
      const data = JSON.parse(await file.text());
      if (revision !== importRevision) return;
      const imported = parseWorkspace(data);
      const previous = projects.get(imported.id);
      const conflictingVersions = previous?.versions?.some(version => !imported.versions?.some(item =>
        item.id === version.id && item.createdAt === version.createdAt && JSON.stringify(item) === JSON.stringify(version)));
      if (conflictingVersions) {
        imported.id = newWorkspaceId();
        imported.name = workspaceName(imported).slice(0, 74) + ' 导入副本';
      } else if (previous) {
        finishNudge();
        const selectedIds = previous === workspace ? selection().map(block => block.id)
          : views.get(previous.id + ':' + previous.current)?.selectedIds ?? [];
        draftHistory.set(imported.id, { redo: [], undo: [{ ...workspaceDocument(previous),
          selectedIds, blocks: previous.pages.find(page => page.id === previous.current).blocks }] });
      }
      openWorkspace(imported);
      status.textContent = conflictingVersions ? '已导入项目副本，原项目版本已保留' : '已导入项目文件';
    } catch (error) {
      if (revision === importRevision) status.textContent = '导入失败：' + error.message;
    }
  });

  async function verifyDelivery(document, summary) {
    const issues = [...summary.issues, ...await checkDeliveryImages(summary.images)];
    if (summary.artwork) {
      try { document.images = await getImages(); }
      catch { return { ready: false, issues: [...issues, '示例图片加载失败，请重试'] }; }
    }
    return { ready: true, issues };
  }

  async function deliver(document, format, issueCount, filename) {
    if(['png','svg','pdf'].includes(format)){
      const {exportPictures}=await import('./prototype-pictures.js');
      const [file,suffix]=await exportPictures(document,format);
      download(file,filename+'.'+suffix);status.textContent='已导出 '+document.pages.length+' 张画板';return;
    }
    const [styles, manifest] = await Promise.all([assetText(styleUrl), assetText(runtimeUrl)]);
    const modules=JSON.parse(manifest);
    const runtime=focusedRuntime(document,modules,format==='source');
    if(format==='source'){
      const {main}=modules;
      download(packageDelivery(document,styles,runtime,format,main),filename+'-source.zip');
      status.textContent='已导出项目源码';
      return;
    }
    download(packageDelivery(document, styles, runtime, format), filename + '.' + format);
    status.textContent = (format === 'zip' ? '已导出分离文件 ZIP' : '已导出 HTML') +
      (issueCount ? ' · ' + issueCount + ' 项交付提示' : '');
  }

  exportButton.addEventListener('click', async () => {
    finishNudge();
    const filename = workspaceFileBase(workspace);
    const document = deliveryDocument(workspace);
    exportButton.disabled = true;
    status.textContent = '正在生成 HTML…';
    try {
      const checked = await verifyDelivery(document, inspectDelivery(document));
      if (checked.ready) await deliver(document, 'html', checked.issues.length, filename);
      else status.textContent = '导出失败，示例图片加载失败。请重试。';
    } catch {
      status.textContent = '导出失败，请重试';
    } finally { exportButton.disabled = false; }
  });

  const atlas=initializeAtlas(root,{
    state:()=>({workspace,project,editing:isEditing,selected:currentBlock(),images,refresh:render}),
    open:changePage,add:insertPage,remember:()=>remember(snapshot()),
    connect(from,to){
      const source=project===from?currentBlock():undefined;
      if (source && isLocked(source)) return '请先解锁选中图层';
      if (!source && from.blocks.length>=500) return '画板已达组件上限';
      const jump = source?.events?.find(event => event.on === 'click' && event.steps.length === 1 && ['page','overlay'].includes(event.steps[0].type));
      const retarget = ['page','overlay'].includes(source?.action?.type);
      if (!retarget && !jump && source?.events?.length>=20) return '已达事件上限';
      const action={type:to.overlay?'overlay':'page',page:to.id,label:to.title};
      remember(snapshot());
      if (source) {
        const events=source.events??[];
        const step = { ...jump?.steps[0], type:action.type, page:to.id };
        if (retarget) source.action={...action,label:source.action.label};
        else if (jump) source.events=events.map(event=>event===jump?{...jump,steps:[step]}:event);
        else source.events=[...events,{on:'click',steps:[step]}];
      }
      else from.blocks.push({id:nextBlockIds(1, from)[0],type:'button',title:'前往 '+to.title.slice(0,75),text:to.title,
        x:8,y:Math.max(0,from.height-72),width:Math.min(180,from.width-8),height:56,action});
      render();
      return (source?.title??from.title)+' → '+to.title+'，已创建点击跳转';
    },
  });
  function receiveDocument(next,shared=false){
    const previous=project.id;
    if(shared){
      cacheView();
      draftHistory.delete(workspace.id);
    }else remember(snapshot());
    Object.assign(workspace,workspaceDocument(next));
    project=workspace.pages.find(page=>page.id===previous)??workspace.pages.find(page=>page.id===workspace.current);
    workspace.current=project.id;
    propertyState=undefined;
    resetDataSession();
    if(shared)showCurrentPage();
    else render();
    queueSave();
  }
  let editingField;
  surface.addEventListener('input',event=>{editingField=event.target});
  surface.addEventListener('focusout',()=>{editingField=undefined});
  const studio=initializeStudio({find,board,frames,status,download,openWorkspace,
    state:()=>({workspace,page:project,zoom,editing:isEditing,block:currentBlock(),locked:currentBlock()&&isLocked(currentBlock()),selection:selection(),
      revision:editRevision, manipulating:Boolean(pointer||move||nudge||surface.querySelector('[resizing]')),
      busy:Boolean(surface.querySelector('dialog[open]:not(#prototype-studio),[resizing]')||
        editingField===document.activeElement||document.activeElement?.isContentEditable)}),
    commit:receiveDocument,remote:next=>receiveDocument(next,true),insert:addComponent,
    locate:(page,id)=>id?locateFlowBlock(page,id):changePage(page),
  });
  const tools = initializeTools({ find, surface, viewport, board, marker, add:addComponent,
    state: () => ({ editing:isEditing, project, zoom, frame:frames.get(selectedId) }),
    filterLayers: () => syncSelection(true),
    resetPan: () => {
      panControl.setAttribute('aria-pressed', 'false');
      syncPan();
    },
    saveGuides: guides => { remember(snapshot()); project.guides = guides; },
    commands: {
      '选择工具  V': () => tools.choose('select'), '绘制矩形  R': () => tools.choose('rectangle'),
      '绘制圆形  O': () => tools.choose('ellipse'), '插入文本  T': () => tools.choose('textbox'),
      '创建容器  Shift + F': () => tools.choose('container'), '自动布局  Shift + A': () => groupSelection(true),
      '复制样式  Ctrl + Alt + C': copyStyle, '粘贴样式  Ctrl + Alt + V': pasteStyle,
      '切换标尺': () => find('#prototype-rulers').click(),
      '适应窗口': () => { showZoom('fit'); applyZoom(); queueSave(); }, '切换全屏  F': toggleFullscreen,
      '撤销  Ctrl + Z': commands.undo, '重做  Ctrl + Y': commands.redo,
    }
  });
  restoreView();
}
