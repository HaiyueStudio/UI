import { HYTreeModel, checkedTreeLeaves, deriveTreeChecks, toggleTreeCheck } from './tree-model.js';
import { calculateVirtualListRange } from './internal/virtual-range.js';
import { HYTreeNode } from './tree-node.js';
import { isKeyboardControlEvent } from './internal/keyboard.js';
import { HYTreeMotion } from './internal/tree-motion.js';
import type {
  FlatTreeNode,
  HYTreeDataChangeDetail,
  HYTreeDropPosition,
  HYTreeNodeContextMenuDetail,
  HYTreeNodeData,
  HYTreeSelectionChangeDetail,
} from './tree-types.js';

export { HYTreeNode } from './tree-node.js';
export type {
  HYTreeDataChangeDetail,
  HYTreeDropPosition,
  HYTreeNodeContextMenuDetail,
  HYTreeNodeData,
  HYTreeSelectionChangeDetail,
} from './tree-types.js';

export interface HYTreeRenderContext {
  readonly node: HYTreeNodeData;
  readonly depth: number;
  readonly expanded: boolean;
  readonly selected: boolean;
  readonly hasChildren: boolean;
}
export type HYTreeRenderer = (context: HYTreeRenderContext) => Node | string | null | undefined;
export interface HYTreeExpandDetail { readonly expandedKeys: readonly string[]; readonly id: string | null; }

interface RenderedTreeRow {
  row: HTMLElement;
  toggle: HTMLButtonElement;
  content: HTMLElement;
  renderer: HTMLElement & {
    node?: HYTreeNodeData;
    depth?: number;
    selected?: boolean;
    expanded?: boolean;
    hasChildren?: boolean;
  };
  rendererTag: string;
  custom?: { context: HYTreeRenderContext; label: string | undefined; icon: string | undefined } | undefined;
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const TREE_TOGGLE_ICON_PATHS = [
  'M318.57 223.95l322.99 322.99c21.87 21.87 57.33 21.87 79.2 0 21.87-21.87 21.87-57.33 0-79.2l-323-322.99c-21.87-21.87-57.33-21.87-79.2 0-21.86 21.87-21.86 57.33 0.01 79.2z',
  'M729.75 555.95L406.76 878.93c-21.87 21.87-57.33 21.87-79.2 0-21.87-21.87-21.87-57.33 0-79.2l322.99-322.99c21.87-21.87 57.33-21.87 79.2 0 21.87 21.88 21.87 57.34 0 79.21z',
];
const HIERARCHY_MEASURE_PREFIX = 'editor.hierarchy.';

function measureHierarchyTreeStage<T>(stage: 'index-update' | 'tree-rebuild', operation: () => T): T {
  const startedAt = performance.now();
  try {
    return operation();
  } finally {
    const name = `${HIERARCHY_MEASURE_PREFIX}${stage}`;
    performance.clearMeasures(name);
    performance.measure(name, { start: startedAt, end: performance.now() });
  }
}

function createTreeToggleIconSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('class', 'toggle-icon');
  svg.setAttribute('viewBox', '0 0 1024 1024');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const pathData of TREE_TOGGLE_ICON_PATHS) {
    const path = document.createElementNS(SVG_NAMESPACE, 'path');
    path.setAttribute('d', pathData);
    path.setAttribute('fill', 'currentColor');
    svg.append(path);
  }
  return svg;
}

export class HYTree extends HTMLElement {
  private static readonly VIRTUALIZATION_THRESHOLD = 160;
  private static readonly ROW_HEIGHT = 28;
  private static readonly OVERSCAN_ROWS = 8;
  private readonly _root: ShadowRoot;
  private readonly _style = document.createElement('style');
  private readonly _list = document.createElement('div');
  private readonly _rowCache = new Map<string, RenderedTreeRow>();
  private readonly _motion = new HYTreeMotion(this, this._list, row => {
    const id = row.dataset.id; if (id && this._rowCache.get(id)?.row === row) this._rowCache.delete(id);
  });
  private _clipboard: HYTreeNodeData[] = [];
  private _data: HYTreeNodeData[] = [];
  private _selectedId: string | null = null;
  private _selectedIds = new Set<string>();
  private _selectionAnchorId: string | null = null;
  private _activeId: string | null = null;
  private _expandedIds = new Set<string>();
  private _configuredExpandedKeys: string[] | null = null;
  private _defaultExpandedKeys: readonly string[] = [];
  private readonly _model = new HYTreeModel(this._expandedIds);
  private _checked = new Set<string>();
  private _checkStates = new Map<string, 'true' | 'false' | 'mixed'>();
  private readonly _loads = new Map<string, AbortController>();
  private _failedLoads = new WeakSet<HYTreeNodeData>();
  private _loadChildren: ((node: HYTreeNodeData, signal: AbortSignal) => Promise<HYTreeNodeData[]>) | null = null;
  canDrag: ((node: HYTreeNodeData) => boolean) | null = null;
  canDrop: ((source: HYTreeNodeData, target: HYTreeNodeData, position: HYTreeDropPosition) => boolean) | null = null;
  private _filterOption: ((query: string, node: HYTreeNodeData) => boolean) | null = null;
  private _renderTitle: HYTreeRenderer | null = null;
  private _renderIcon: HYTreeRenderer | null = null;
  private _renderNode: HYTreeRenderer | null = null;
  private _dragNodeId: string | null = null;
  private _syncingSelectionAttributes = false;
  private _resizeObserver: ResizeObserver | null = null;

  static get observedAttributes(): string[] {
    return ['data', 'selected-id', 'selected-ids', 'allow-drag', 'filter-text', 'checkable', 'check-linked',
      'animated', 'animation-duration', 'arrow-animated', 'arrow-animation-duration'];
  }

  constructor() {
    super();
    this._root = this.attachShadow({ mode: 'open' });
    this._style.textContent = `
      :host {
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        align-items: stretch;
        justify-content: flex-start;
        width: 100%;
        min-height: 0;
        color: var(--hy-tree-text-color, var(--hy-text-color, #c8d3e4));
        background: var(--hy-panel-bg-color, #171d28);
        font: var(--hy-font-size-sm, 12px) var(--hy-font-family, system-ui, sans-serif);
        text-align: left;
        user-select: none;
        overflow: auto;
      }
      .list {
        box-sizing: border-box;
        width: 100%;
        flex: 0 0 auto;
        padding: var(--hy-space-2, 4px);
      }
      .row {
        height: 28px;
        display: flex;
        align-items: center;
        gap: var(--hy-space-2, 4px);
        padding-left: calc(var(--hy-space-2, 4px) + var(--_hy-tree-depth, 0) * var(--hy-space-8, 16px));
        border-radius: var(--hy-radius-sm, 4px);
        color: var(--hy-tree-text-color, var(--hy-text-color, #c8d3e4));
        cursor: default;
      }
      .virtual-spacer {
        width: 1px;
        pointer-events: none;
      }
      .row[data-hy-tree-motion] { overflow: hidden; }
      .row:hover {
        background: var(--hy-hover-bg-color, #222b3a);
      }
      .row.selected {
        background: var(--hy-selected-bg-color, var(--hy-accent-strong-color, #255a91));
        color: var(--hy-selected-text-color, #fff);
      }
      .row.active:not(.selected) {
        background: var(--hy-tree-active-bg-color, var(--hy-hover-bg-color, #222b3a));
        color: var(--hy-tree-active-text-color, var(--hy-tree-text-color, #dce8fb));
      }
      .row.active {
        outline: var(--hy-tree-active-ring-width, 1px) solid var(--hy-tree-active-ring-color, var(--hy-focus-border-color, #3d6fa8));
        outline-offset: -1px;
      }
      .toggle {
        width: 18px;
        height: 18px;
        flex: 0 0 18px;
        border: 0;
        padding: 0;
        background: transparent;
        color: var(--hy-tree-icon-color, var(--hy-secondary-text-color, #8fa7c8));
        cursor: pointer;
        display: inline-grid;
        place-items: center;
      }
      .toggle.empty {
        cursor: default;
        visibility: hidden;
      }
      .toggle-icon {
        width: 12px;
        height: 12px;
        color: var(--hy-tree-icon-color, var(--hy-secondary-text-color, #8fa7c8));
        transition: transform var(--_hy-tree-arrow-duration, 160ms) var(--_hy-tree-animation-easing, ease), color var(--_hy-tree-arrow-duration, 160ms) ease;
      }
      .toggle.expanded .toggle-icon {
        transform: rotate(90deg);
        color: var(--hy-tree-icon-active-color, #b9d4ff);
      }
      .row:hover .toggle-icon {
        color: var(--hy-tree-icon-active-color, #b9d4ff);
      }
      .content {
        min-width: 0;
        flex: 1 1 auto;
      }
      .row.drop-before {
        box-shadow: inset 0 2px 0 var(--hy-drop-indicator-color, #62a8ff);
      }
      .row.drop-after {
        box-shadow: inset 0 -2px 0 var(--hy-drop-indicator-color, #62a8ff);
      }
      .row.drop-inside {
        outline: 1px solid var(--hy-drop-indicator-color, #62a8ff);
        background: var(--hy-drop-target-bg-color, #223650);
      }
      @media (prefers-reduced-motion: reduce) { .toggle-icon { transition: none; } }
    `;
    this._list.className = 'list';
    this._root.append(this._style, this._list);
  }

  connectedCallback(): void {
    this._motion.connect();
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    if (!this.hasAttribute('role')) this.setAttribute('role', 'tree');
    // Attribute callbacks initialize declarative data; reconnect with the current state.
    if (this.hasAttribute('selected-ids')) this._setSelectionFromSelectedIdsAttribute();
    else this._setSelectionFromSelectedIdAttribute();
    this.addEventListener('keydown', this._onKeyDown);
    this._list.addEventListener('click', this._onListClick);
    this._list.addEventListener('contextmenu', this._onListContextMenu);
    this._list.addEventListener('dragstart', this._onListDragStart);
    this._list.addEventListener('dragover', this._onListDragOver);
    this._list.addEventListener('dragleave', this._onListDragLeave);
    this._list.addEventListener('drop', this._onListDrop);
    this._list.addEventListener('dragend', this._onListDragEnd);
    this.addEventListener('scroll', this._onScroll, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this._render());
      this._resizeObserver.observe(this);
    }
    this._render();
    this._loadExpandedBranches();
  }

  disconnectedCallback(): void {
    this._cancelLoads();
    this._motion.disconnect();
    this.removeEventListener('keydown', this._onKeyDown);
    this._list.removeEventListener('click', this._onListClick);
    this._list.removeEventListener('contextmenu', this._onListContextMenu);
    this._list.removeEventListener('dragstart', this._onListDragStart);
    this._list.removeEventListener('dragover', this._onListDragOver);
    this._list.removeEventListener('dragleave', this._onListDragLeave);
    this._list.removeEventListener('drop', this._onListDrop);
    this._list.removeEventListener('dragend', this._onListDragEnd);
    this.removeEventListener('scroll', this._onScroll);
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
  }

  attributeChangedCallback(name: string): void {
    if (['data', 'animated', 'animation-duration', 'arrow-animated', 'arrow-animation-duration'].includes(name)) this._motion.finish();
    if (name === 'check-linked' || name === 'checkable') this._updateCheckStates();
    if (name === 'filter-text') this._updateFilter();
    if (name === 'data') this._readDataAttribute();
    if (this._syncingSelectionAttributes) return;
    if (!this._syncingSelectionAttributes) {
      if (name === 'selected-id') this._setSelectionFromSelectedIdAttribute();
      if (name === 'selected-ids') this._setSelectionFromSelectedIdsAttribute();
    }
    this._render();
    if (name === 'data' || name === 'filter-text') this._loadExpandedBranches();
  }

  get data(): HYTreeNodeData[] {
    return this._data;
  }

  get renderTitle(): HYTreeRenderer | null { return this._renderTitle; }
  set renderTitle(value: HYTreeRenderer | null) { this._renderTitle = value; this._refreshRenderers(); }
  get renderIcon(): HYTreeRenderer | null { return this._renderIcon; }
  set renderIcon(value: HYTreeRenderer | null) { this._renderIcon = value; this._refreshRenderers(); }
  get renderNode(): HYTreeRenderer | null { return this._renderNode; }
  set renderNode(value: HYTreeRenderer | null) { this._renderNode = value; this._refreshRenderers(); }

  private _refreshRenderers(): void {
    for (const row of this._rowCache.values()) row.custom = undefined;
    this._render();
  }

  get expandedKeys(): readonly string[] { return [...this._expandedIds]; }
  set expandedKeys(value: readonly string[]) {
    this._configuredExpandedKeys = [...new Set(value)];
    this._replaceExpanded(value, false);
  }
  get defaultExpandedKeys(): readonly string[] { return [...this._defaultExpandedKeys]; }
  set defaultExpandedKeys(value: readonly string[]) {
    this._defaultExpandedKeys = [...new Set(value)];
    if (!this._configuredExpandedKeys) {
      for (const id of this._defaultExpandedKeys) this._expandedIds.add(id);
      this._model.invalidateVisibility();
      this._render();
      this._loadExpandedBranches();
    }
  }
  expandAll(): void {
    this._replaceExpanded([...this._model.index.values()].filter(({ node }) => node.children?.length || node.hasChildren).map(({ node }) => node.id), true);
  }
  collapseAll(): void { this._replaceExpanded([], true); }

  private _replaceExpanded(keys: readonly string[], emit: boolean): void {
    const wanted = new Set(keys);
    if (wanted.size === this._expandedIds.size && [...wanted].every(key => this._expandedIds.has(key))) return;
    this._expandedIds.clear();
    for (const key of wanted) this._expandedIds.add(key);
    this._model.invalidateVisibility();
    this._render(emit);
    this._loadExpandedBranches();
    if (emit) this._emitExpand(null);
  }

  private _emitExpand(id: string | null): void {
    if (this._configuredExpandedKeys) this._configuredExpandedKeys = [...this._expandedIds];
    this.dispatchEvent(new CustomEvent<HYTreeExpandDetail>('expand-change', { detail: { id, expandedKeys: this.expandedKeys }, bubbles: true, composed: true }));
  }

  set data(value: HYTreeNodeData[]) {
    this._cancelLoads();
    this._motion.finish();
    this._data = Array.isArray(value) ? value : [];
    this._seedExpanded(this._data);
    this._model.setData(this._data);
    this._refreshRenderers();
    this._loadExpandedBranches();
  }
  get loadChildren(): ((node: HYTreeNodeData, signal: AbortSignal) => Promise<HYTreeNodeData[]>) | null { return this._loadChildren; }
  set loadChildren(value: ((node: HYTreeNodeData, signal: AbortSignal) => Promise<HYTreeNodeData[]>) | null) {
    if (value === this._loadChildren) return;
    this._cancelLoads();
    this._loadChildren = value;
    this._render();
    this._loadExpandedBranches();
  }

  get selectedId(): string | null {
    return this._selectedId;
  }

  set selectedId(value: string | null) {
    this._setSelection(value ? [value] : [], value, false);
  }

  get selectedIds(): string[] {
    return [...this._selectedIds];
  }

  set selectedIds(value: string[]) {
    const ids = Array.isArray(value) ? value : [];
    this._setSelection(ids, ids[ids.length - 1] ?? null, false);
  }

  get allowDrag(): boolean {
    return this.hasAttribute('allow-drag');
  }

  set allowDrag(value: boolean) {
    if (value) this.setAttribute('allow-drag', '');
    else this.removeAttribute('allow-drag');
  }

  get animated(): boolean { return this._motion.animated; }
  set animated(value: boolean) { if (value) this.setAttribute('animated', ''); else this.removeAttribute('animated'); }
  get animationDuration(): number { return this._motion.duration(); }
  set animationDuration(value: number) { this.setAttribute('animation-duration', String(value)); }
  get arrowAnimated(): boolean { return this.getAttribute('arrow-animated') !== 'false'; }
  set arrowAnimated(value: boolean) { this.setAttribute('arrow-animated', String(Boolean(value))); }
  get arrowAnimationDuration(): number { return this._motion.duration(true); }
  set arrowAnimationDuration(value: number) { this.setAttribute('arrow-animation-duration', String(value)); }

  updateData(value: HYTreeNodeData[]): void {
    this.data = value;
  }

  get filterText(): string { return this.getAttribute('filter-text') ?? ''; }
  get checkable(): boolean { return this.hasAttribute('checkable'); }
  set checkable(value: boolean) { this.toggleAttribute('checkable', value); }
  get checkLinked(): boolean { return this.hasAttribute('check-linked'); }
  set checkLinked(value: boolean) { this.toggleAttribute('check-linked', value); }
  get checkedKeys(): string[] { return [...this._checkStates].filter(([, state]) => state === 'true').map(([id]) => id); }
  set checkedKeys(values: readonly string[]) { this._checked = new Set(values); this._updateCheckStates(); this._render(); }
  get halfCheckedKeys(): string[] { return [...this._checkStates].filter(([, state]) => state === 'mixed').map(([id]) => id); }
  set filterText(value: string) {
    if (value.trim()) this.setAttribute('filter-text', value);
    else this.removeAttribute('filter-text');
  }
  get filterOption(): ((query: string, node: HYTreeNodeData) => boolean) | null { return this._filterOption; }
  set filterOption(value: ((query: string, node: HYTreeNodeData) => boolean) | null) {
    this._filterOption = value;
    this._updateFilter();
    this._render();
    this._loadExpandedBranches();
  }
  private _updateFilter(): void {
    const query = this.filterText.trim();
    const normalized = query.toLocaleLowerCase();
    const filter = this._filterOption;
    this._model.setFilter(query ? node => filter ? filter(query, node) : `${node.label ?? ''} ${node.id}`.toLocaleLowerCase().includes(normalized) : null);
  }

  expand(id: string): void {
    const changed = !this._expandedIds.has(id);
    this._expandedIds.add(id);
    const node = this._model.getIndexedNode(id)?.node;
    if (node) this._failedLoads.delete(node);
    this._model.invalidateVisibility();
    this._render(true);
    this._loadExpandedBranches();
    if (changed) this._emitExpand(id);
  }

  collapse(id: string): void {
    if (!this._expandedIds.delete(id)) return;
    this._model.invalidateVisibility();
    this._render(true);
    this._emitExpand(id);
  }

  toggle(id: string): void {
    if (this._expandedIds.has(id)) this.collapse(id);
    else this.expand(id);
  }

  reveal(id: string): boolean {
    const indexed = this._model.getIndexedNode(id);
    if (!indexed) return false;
    for (const ancestorId of indexed.ancestorIds) this._expandedIds.add(ancestorId);
    this._model.invalidateVisibility();
    this._render();
    this._setActiveId(id, true);
    this._loadExpandedBranches();
    return this._model.visibleIndex.has(id);
  }

  copySelection(): boolean {
    return this._copySelection();
  }

  pasteClipboard(): boolean {
    return this._pasteClipboard();
  }

  deleteSelection(): boolean {
    return this._deleteSelection();
  }

  cutSelection(): boolean {
    if (!this._copySelection()) return false;
    return this._deleteSelection();
  }

  private _readDataAttribute(): void {
    this._cancelLoads();
    const raw = this.getAttribute('data');
    if (!raw) {
      this._data = [];
      this._model.setData(this._data);
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      this._data = Array.isArray(parsed) ? parsed : [];
      this._seedExpanded(this._data);
      this._model.setData(this._data);
    } catch (error) {
      console.warn('Invalid hy-tree data attribute.', error);
    }
  }

  private _seedExpanded(nodes: HYTreeNodeData[], includeDefaults = true): void {
    if (this._configuredExpandedKeys) {
      this._expandedIds.clear();
      for (const id of this._configuredExpandedKeys) this._expandedIds.add(id);
      return;
    }
    const defaults = includeDefaults ? new Set(this._defaultExpandedKeys) : null;
    const visit = (items: HYTreeNodeData[]) => {
      for (const node of items) {
        if (!this._model.index.has(node.id) && (node.expanded || defaults?.has(node.id))) this._expandedIds.add(node.id);
        if (node.children) visit(node.children);
      }
    };
    visit(nodes);
  }

  private _render(animate = false): void {
    const focused = this._root.activeElement;
    if (this.checkable && this._model.isVisibilityDirty) this._updateCheckStates();
    this._ensureActiveVisible();
    const visible = this._getVisibleFlatNodes();
    const window = this._getRenderWindow(visible.length);
    const rows: HTMLElement[] = [];
    const activeIndex = this._activeId ? this._model.visibleIndex.get(this._activeId) : undefined;
    const indices = Array.from({ length: window.end - window.start }, (_, index) => window.start + index);
    // Keep the active descendant mounted even when a user scrolls past it.
    if (activeIndex !== undefined && activeIndex < window.start) indices.unshift(activeIndex);
    if (activeIndex !== undefined && activeIndex >= window.end) indices.push(activeIndex);
    let nextIndex = 0;
    for (const index of indices) {
      if (index > nextIndex) rows.push(this._createVirtualSpacer((index - nextIndex) * HYTree.ROW_HEIGHT));
      const item = visible[index]!;
      const rendered = this._getOrCreateRow(item.node.id);
      this._syncRow(rendered, item);
      rows.push(rendered.row);
      nextIndex = index + 1;
    }
    if (nextIndex < visible.length) rows.push(this._createVirtualSpacer((visible.length - nextIndex) * HYTree.ROW_HEIGHT));
    this._motion.render(rows, animate, visible.length >= HYTree.VIRTUALIZATION_THRESHOLD && this.clientHeight > 0);
    if (focused instanceof HTMLButtonElement && focused.classList.contains('toggle')) {
      if (focused.isConnected && !focused.disabled && !focused.closest('[inert]')) focused.focus({ preventScroll: true });
      else this.focus({ preventScroll: true });
    }
    this._syncActiveDescendant();
  }

  private _getRenderWindow(itemCount: number): { start: number; end: number } {
    const viewportHeight = this.clientHeight;
    if (itemCount < HYTree.VIRTUALIZATION_THRESHOLD || viewportHeight <= 0) return { start: 0, end: itemCount };
    const range = calculateVirtualListRange(itemCount, HYTree.ROW_HEIGHT, viewportHeight, this.scrollTop, HYTree.OVERSCAN_ROWS);
    return { start: range.startIndex, end: range.endIndex };
  }

  private _createVirtualSpacer(height: number): HTMLDivElement {
    const spacer = document.createElement('div');
    spacer.className = 'virtual-spacer';
    spacer.style.height = `${height}px`;
    spacer.setAttribute('aria-hidden', 'true');
    return spacer;
  }

  private _getVisibleFlatNodes(): readonly FlatTreeNode[] {
    return this._model.getVisibleNodes();
  }

  private _getVisibleIds(): readonly string[] {
    return this._model.getVisibleIds();
  }

  private _getOrCreateRow(id: string): RenderedTreeRow {
    const cached = this._rowCache.get(id);
    if (cached) return cached;

    const row = document.createElement('div');
    const toggle = document.createElement('button');
    const content = document.createElement('div');
    const renderer = document.createElement('hy-tree-node') as RenderedTreeRow['renderer'];

    row.className = 'row';
    row.dataset.id = id;
    toggle.type = 'button';
    toggle.append(createTreeToggleIconSvg());
    content.className = 'content';
    content.append(renderer);
    row.append(toggle, content);

    const rendered = { row, toggle, content, renderer, rendererTag: 'hy-tree-node' };
    this._rowCache.set(id, rendered);
    return rendered;
  }

  private _syncRow(rendered: RenderedTreeRow, item: FlatTreeNode): void {
    const { node, depth } = item;
    const hasChildren = Boolean(node.children?.length || node.hasChildren && this.loadChildren);
    const expanded = this._model.isExpanded(node.id);
    const selected = this._selectedIds.has(node.id);
    const active = this._activeId === node.id;
    const rendererTag = this._getRendererTag(node);
    const { row, toggle, content } = rendered;

    row.className = `row${selected ? ' selected' : ''}${active ? ' active' : ''}`;
    row.dataset.id = node.id;
    row.style.setProperty('--_hy-tree-depth', String(depth));
    row.draggable = this.allowDrag && !node.disabled && this.canDrag?.(node) !== false;
    row.toggleAttribute('aria-busy', this._loads.has(node.id));

    toggle.className = `${hasChildren ? 'toggle' : 'toggle empty'}${expanded ? ' expanded' : ''}`;
    const toggleEnabled = hasChildren && !this.filterText.trim();
    toggle.disabled = !toggleEnabled;
    toggle.setAttribute('aria-hidden', hasChildren ? 'false' : 'true');
    toggle.tabIndex = toggleEnabled ? 0 : -1;

    if (rendered.rendererTag !== rendererTag) {
      rendered.renderer = document.createElement(rendererTag) as RenderedTreeRow['renderer'];
      rendered.rendererTag = rendererTag;
      rendered.custom = undefined;
      content.replaceChildren(rendered.renderer);
    }
    this._syncRenderer(rendered.renderer, node, depth, expanded, hasChildren, selected);
    if (rendererTag === 'hy-tree-node') this._syncCustomNode(rendered, { node, depth, expanded, hasChildren, selected });
    let check = row.querySelector<HTMLInputElement>(':scope > input');
    if (!check && this.checkable) {
      check = document.createElement('input');
      check.type = 'checkbox';
      check.part.add('checkbox');
      check.tabIndex = -1;
      row.insertBefore(check, content);
    }
    if (check) {
      check.hidden = !this.checkable;
      check.disabled = Boolean(node.disabled);
      check.setAttribute('aria-label', node.label ?? node.id);
      check.checked = this._checkStates.get(node.id) === 'true';
      check.indeterminate = this._checkStates.get(node.id) === 'mixed';
      if (this.checkable) rendered.renderer.setAttribute('aria-checked', this._checkStates.get(node.id) ?? 'false');
      else rendered.renderer.removeAttribute('aria-checked');
    }
  }

  private _syncCustomNode(row: RenderedTreeRow, context: HYTreeRenderContext): void {
    const { node, depth, selected, expanded, hasChildren } = context;
    const previous = row.custom;
    if (previous?.context.node === node && previous.label === node.label && previous.icon === node.icon &&
        previous.context.depth === depth && previous.context.selected === selected && previous.context.expanded === expanded && previous.context.hasChildren === hasChildren) return;
    const { renderer } = row;
    if (!this._renderNode && !this._renderTitle && !this._renderIcon) {
      if (renderer.hasChildNodes()) renderer.replaceChildren();
      return;
    }
    row.custom = { context, label: node.label, icon: node.icon };
    const content = this._renderNode?.(context);
    if (content != null) { renderer.replaceChildren(content); return; }
    const nodes: HTMLElement[] = [];
    const title = this._renderTitle?.(context);
    const icon = this._renderIcon?.(context);
    if (icon != null) {
      const slot = this.ownerDocument.createElement('span'); slot.slot = 'icon'; slot.setAttribute('aria-hidden', 'true'); slot.append(icon); nodes.push(slot);
    }
    if (title != null) {
      const slot = this.ownerDocument.createElement('span'); slot.slot = 'title'; slot.append(title); nodes.push(slot);
    }
    renderer.replaceChildren(...nodes);
  }

  private _getRendererTag(node: HYTreeNodeData): string {
    return typeof node.renderer === 'string' && node.renderer ? node.renderer : 'hy-tree-node';
  }

  private _syncRenderer(
    el: RenderedTreeRow['renderer'],
    node: HYTreeNodeData,
    depth: number,
    expanded: boolean,
    hasChildren: boolean,
    selected: boolean,
  ): void {
    el.node = node;
    el.depth = depth;
    el.selected = selected;
    el.expanded = expanded;
    el.hasChildren = hasChildren;
    el.id = this._getTreeItemElementId(node.id);
    if (!el.hasAttribute('role')) el.setAttribute('role', 'treeitem');
    el.setAttribute('aria-level', String(depth + 1));
    if (hasChildren) el.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    else el.removeAttribute('aria-expanded');
    el.setAttribute('label', String(node.label ?? node.id));
    if (node.icon) el.setAttribute('icon', String(node.icon));
    else el.removeAttribute('icon');
    if (selected) {
      el.setAttribute('selected', '');
      el.setAttribute('aria-selected', 'true');
    } else {
      el.removeAttribute('selected');
      el.setAttribute('aria-selected', 'false');
    }
  }

  private _syncRenderedSelection(): void {
    for (const [id, rendered] of this._rowCache) {
      const selected = this._selectedIds.has(id);
      if (rendered.custom) this._syncCustomNode(rendered, { ...rendered.custom.context, selected });
      rendered.row.classList.toggle('selected', selected);
      rendered.renderer.selected = selected;
      if (selected) {
        rendered.renderer.setAttribute('selected', '');
        rendered.renderer.setAttribute('aria-selected', 'true');
      } else {
        rendered.renderer.removeAttribute('selected');
        rendered.renderer.setAttribute('aria-selected', 'false');
      }
    }
  }

  private _syncRenderedActive(): void {
    for (const [id, rendered] of this._rowCache) {
      rendered.row.classList.toggle('active', this._activeId === id);
    }
    this._syncActiveDescendant();
  }

  private _select(id: string, event: MouseEvent): void {
    const visibleIds = this._getVisibleIds();
    let ids: string[];

    if (event.shiftKey && this._selectionAnchorId) {
      ids = this._getRangeSelection(visibleIds, this._selectionAnchorId, id);
    } else if (event.metaKey || event.ctrlKey) {
      const next = new Set(this._selectedIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      ids = [...next];
      this._selectionAnchorId = id;
    } else {
      ids = [id];
      this._selectionAnchorId = id;
    }

    this._setSelection(ids, id, true);
  }

  private _setSelection(ids: string[], selectedId: string | null, emit: boolean): void {
    const viewChanged = this._model.isVisibilityDirty;
    const uniqueIds = [...new Set(ids)].filter(id => this._model.index.has(id));
    this._selectedIds = new Set(uniqueIds);
    this._selectedId = selectedId && this._selectedIds.has(selectedId)
      ? selectedId
      : uniqueIds[uniqueIds.length - 1] ?? null;
    if (this._selectedId && !this._selectionAnchorId) this._selectionAnchorId = this._selectedId;
    this._setActiveId(this._selectedId, false);
    this._syncSelectionAttributes();
    if (viewChanged) this._render();
    else this._syncRenderedSelection();

    if (!emit) return;
    const node = this._selectedId ? this._model.getIndexedNode(this._selectedId)?.node ?? null : null;
    const nodes = uniqueIds
      .map(id => this._model.getIndexedNode(id)?.node ?? null)
      .filter((item): item is HYTreeNodeData => item !== null);
    this.dispatchEvent(new CustomEvent<HYTreeSelectionChangeDetail>('selection-change', {
      detail: { selectedId: this._selectedId, node, selectedIds: uniqueIds, nodes },
      bubbles: true,
      composed: true,
    }));
  }

  private _syncSelectionAttributes(): void {
    this._syncingSelectionAttributes = true;
    if (this._selectedId === null) this.removeAttribute('selected-id');
    else this.setAttribute('selected-id', this._selectedId);

    if (this._selectedIds.size === 0) this.removeAttribute('selected-ids');
    else this.setAttribute('selected-ids', JSON.stringify([...this._selectedIds]));
    this._syncingSelectionAttributes = false;
  }

  private _setSelectionFromSelectedIdAttribute(): void {
    const id = this.getAttribute('selected-id');
    this._selectedIds = id ? new Set([id]) : new Set();
    this._selectedId = id;
    this._selectionAnchorId = id;
    this._activeId = id;
  }

  private _setSelectionFromSelectedIdsAttribute(): void {
    const raw = this.getAttribute('selected-ids');
    if (!raw) {
      this._setSelectionFromSelectedIdAttribute();
      return;
    }

    try {
      const parsed = JSON.parse(raw);
      const ids = Array.isArray(parsed) ? parsed.map(String) : [];
      this._selectedIds = new Set(ids);
      this._selectedId = ids[ids.length - 1] ?? null;
      this._selectionAnchorId = this._selectedId;
      this._activeId = this._selectedId;
    } catch (error) {
      console.warn('Invalid hy-tree selected-ids attribute.', error);
      this._setSelectionFromSelectedIdAttribute();
    }
  }

  private _getRangeSelection(visibleIds: readonly string[], fromId: string, toId: string): string[] {
    this._getVisibleFlatNodes();
    const fromIndex = this._model.visibleIndex.get(fromId) ?? -1;
    const toIndex = this._model.visibleIndex.get(toId) ?? -1;
    if (fromIndex < 0 || toIndex < 0) return [toId];
    const start = Math.min(fromIndex, toIndex);
    const end = Math.max(fromIndex, toIndex);
    return visibleIds.slice(start, end + 1);
  }

  private _getEventRow(target: EventTarget | null): HTMLElement | null {
    if (!(target instanceof Element)) return null;
    const row = target.closest<HTMLElement>('.row');
    return row && !row.inert && this._list.contains(row) ? row : null;
  }

  private _getRowNode(row: HTMLElement): HYTreeNodeData | null {
    const id = row.dataset.id;
    return id ? this._model.getIndexedNode(id)?.node ?? null : null;
  }

  private _onListClick = (event: MouseEvent): void => {
    const row = this._getEventRow(event.target);
    if (!row) return;
    const node = this._getRowNode(row);
    if (!node) return;
    if (event.target instanceof HTMLInputElement && event.target.type === 'checkbox' && this.checkable) {
      this.focus();
      this._setActiveId(node.id, false);
      this._toggleCheck(node);
      return;
    }

    const toggle = event.target instanceof Element ? event.target.closest('.toggle') : null;
    if (toggle && row.contains(toggle)) {
      event.stopPropagation();
      if ((node.children?.length || node.hasChildren && this.loadChildren) && !this.filterText.trim()) this.toggle(node.id);
      return;
    }

    this.focus();
    this._setActiveId(node.id, false);
    this._select(node.id, event);
  };

  private _onListContextMenu = (event: MouseEvent): void => {
    const row = this._getEventRow(event.target);
    if (!row) return;
    const node = this._getRowNode(row);
    if (!node) return;

    event.preventDefault();
    event.stopPropagation();
    this.focus();
    this._setActiveId(node.id, false);
    if (!this._selectedIds.has(node.id)) this._setSelection([node.id], node.id, true);
    this.dispatchEvent(new CustomEvent<HYTreeNodeContextMenuDetail>('node-context-menu', {
      detail: {
        id: node.id,
        node,
        selectedIds: this.selectedIds,
        clientX: event.clientX,
        clientY: event.clientY,
      },
      bubbles: true,
      composed: true,
    }));
  };

  private _onListDragStart = (event: DragEvent): void => {
    const row = this._getEventRow(event.target);
    if (!row || !this.allowDrag || !row.dataset.id) return;
    this._onDragStart(event, row.dataset.id);
  };

  private _onListDragOver = (event: DragEvent): void => {
    const row = this._getEventRow(event.target);
    if (!row || !this.allowDrag) return;
    this._onDragOver(event, row);
  };

  private _onListDragLeave = (event: DragEvent): void => {
    const row = this._getEventRow(event.target);
    if (row) this._clearDropClass(row);
  };

  private _onListDrop = (event: DragEvent): void => {
    const row = this._getEventRow(event.target);
    if (!row || !this.allowDrag || !row.dataset.id) return;
    this._onDrop(event, row, row.dataset.id);
  };

  private _onListDragEnd = (): void => {
    this._clearAllDropClasses();
  };

  private _onDragStart(event: DragEvent, id: string): void {
    const source = this._model.getIndexedNode(id)?.node;
    if (!source || source.disabled || this.canDrag?.(source) === false) { event.preventDefault(); return; }
    this._dragNodeId = id;
    event.dataTransfer?.setData('text/plain', id);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  private _onDragOver(event: DragEvent, row: HTMLElement): void {
    if (this._dragNodeId && !this._dropAllowed(this._dragNodeId, row.dataset.id!, this._getDropPosition(event, row))) {
      this._clearAllDropClasses();
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    this._clearAllDropClasses();
    row.classList.add(this._getDropClass(event, row));
  }

  private _onDrop(event: DragEvent, row: HTMLElement, targetId: string): void {
    performance.clearMarks(`${HIERARCHY_MEASURE_PREFIX}input-start`);
    performance.mark(`${HIERARCHY_MEASURE_PREFIX}input-start`);
    event.preventDefault();
    const sourceId = this._dragNodeId ?? event.dataTransfer?.getData('text/plain') ?? null;
    this._clearAllDropClasses();
    this._dragNodeId = null;
    if (!sourceId || sourceId === targetId) return;
    const position = this._getDropPosition(event, row);
    if (!this._dropAllowed(sourceId, targetId, position)) return;
    this._preserveCheckedLeaves();
    if (measureHierarchyTreeStage('index-update', () => this._model.moveNode(sourceId, targetId, position))) {
      const checksChanged = this._refreshChecksAfterEdit();
      measureHierarchyTreeStage('tree-rebuild', () => this._render());
      this._loadExpandedBranches();
      if (checksChanged) this._emitChecks(sourceId);
      this.dispatchEvent(new CustomEvent<HYTreeDataChangeDetail>('data-change', {
        detail: { data: this._data, action: 'drop', sourceId, targetId, dropPosition: position },
        bubbles: true,
        composed: true,
      }));
    }
  }

  private _onKeyDown = (event: KeyboardEvent): void => {
    const origin = event.composedPath()[0] ?? event.target;
    const toggle = origin instanceof Element && origin.closest('button.toggle');
    if (event.defaultPrevented || (toggle ? event.key === ' ' || event.key === 'Enter' : isKeyboardControlEvent(event, this))) return;
    const key = event.key.toLowerCase();
    const command = event.metaKey || event.ctrlKey;

    if (command && key === 'c') {
      if (this._copySelection()) event.preventDefault();
      return;
    }

    if (command && key === 'v') {
      if (this._pasteClipboard()) event.preventDefault();
      return;
    }

    if (event.key === 'Delete' || event.key === 'Backspace') {
      if (this._deleteSelection()) event.preventDefault();
      return;
    }

    if (this._handleNavigationKey(event)) event.preventDefault();
  };

  private _handleNavigationKey(event: KeyboardEvent): boolean {
    if (event.altKey || event.metaKey || event.ctrlKey) return false;
    if (event.key === ' ' && this.checkable && this._activeId) {
      const node = this._model.getIndexedNode(this._activeId)?.node;
      if (node && !node.disabled) { this._toggleCheck(node); return true; }
    }
    const visibleIds = this._getVisibleIds();
    if (visibleIds.length === 0) return false;

    const activeId = this._getActiveVisibleId() ?? visibleIds[0];
    if (activeId === undefined) return false;
    const activeIndex = this._model.visibleIndex.get(activeId) ?? 0;
    const linearTarget = this._linearNavigationTarget(event.key, activeIndex, visibleIds);
    if (linearTarget) {
      this._setActiveId(linearTarget);
      return true;
    }
    return this._handleNavigationAction(event.key, activeId);
  }

  private _linearNavigationTarget(
    key: string,
    activeIndex: number,
    visibleIds: readonly string[],
  ): string | null {
    if (key === 'ArrowDown') return visibleIds[Math.min(activeIndex + 1, visibleIds.length - 1)] ?? null;
    if (key === 'ArrowUp') return visibleIds[Math.max(activeIndex - 1, 0)] ?? null;
    if (key === 'Home') return visibleIds[0] ?? null;
    if (key === 'End') return visibleIds[visibleIds.length - 1] ?? null;
    return null;
  }

  private _handleNavigationAction(key: string, activeId: string): boolean {
    if (key === 'ArrowRight') return this._moveActiveRight(activeId);
    if (key === 'ArrowLeft') return this._moveActiveLeft(activeId);
    if (key !== 'Enter' && key !== ' ') return false;
    this._setSelection([activeId], activeId, true);
    return true;
  }

  private _moveActiveRight(activeId: string): boolean {
    const indexed = this._model.getIndexedNode(activeId);
    if (indexed?.node.hasChildren && !indexed.node.children?.length && this.loadChildren && !this.filterText.trim()) {
      this.expand(activeId);
      return true;
    }
    if (!indexed?.node.children?.length) return false;
    if (this.filterText.trim() && !this._model.isExpanded(activeId)) return false;
    if (!this._model.isExpanded(activeId)) {
      this.expand(activeId);
      this._scrollActiveIntoView();
      return true;
    }

    const visibleIds = this._getVisibleIds();
    const activeIndex = this._model.visibleIndex.get(activeId) ?? -1;
    const nextId = visibleIds[activeIndex + 1];
    if (nextId) this._setActiveId(nextId);
    return Boolean(nextId);
  }

  private _moveActiveLeft(activeId: string): boolean {
    const indexed = this._model.getIndexedNode(activeId);
    if (!indexed) return false;
    if (!this.filterText.trim() && indexed.node.children?.length && this._expandedIds.has(activeId)) {
      this.collapse(activeId);
      this._scrollActiveIntoView();
      return true;
    }

    const parentId = indexed.parent?.id;
    if (parentId) this._setActiveId(parentId);
    return Boolean(parentId);
  }

  private _getActiveVisibleId(): string | null {
    this._getVisibleFlatNodes();
    if (this._activeId && this._model.visibleIndex.has(this._activeId)) return this._activeId;
    if (this._selectedId && this._model.visibleIndex.has(this._selectedId)) return this._selectedId;
    return null;
  }

  private _ensureActiveVisible(): void {
    const visibleIds = this._getVisibleIds();
    if (this._activeId && this._model.visibleIndex.has(this._activeId)) {
      this._syncActiveDescendant();
      return;
    }
    this._activeId = this._selectedId && this._model.visibleIndex.has(this._selectedId)
      ? this._selectedId
      : visibleIds[0] ?? null;
    this._syncActiveDescendant();
  }

  private _setActiveId(id: string | null, scroll = true): void {
    this._getVisibleFlatNodes();
    const nextId = id && this._model.visibleIndex.has(id) ? id : this._getActiveVisibleId();
    if (this._activeId === nextId) {
      if (scroll) this._scrollActiveIntoView();
      return;
    }
    this._activeId = nextId;
    this._syncRenderedActive();
    if (scroll) this._scrollActiveIntoView();
  }

  private _syncActiveDescendant(): void {
    if (this._activeId) this.setAttribute('aria-activedescendant', this._getTreeItemElementId(this._activeId));
    else this.removeAttribute('aria-activedescendant');
  }

  private _getTreeItemElementId(id: string): string {
    return `hy-tree-item-${encodeURIComponent(id)}`;
  }

  private _scrollActiveIntoView(): void {
    if (!this._activeId) return;
    let rendered = this._rowCache.get(this._activeId);
    if (!rendered && this.clientHeight > 0) {
      this._getVisibleFlatNodes();
      const index = this._model.visibleIndex.get(this._activeId);
      if (index !== undefined) {
        const rowTop = index * HYTree.ROW_HEIGHT;
        const rowBottom = rowTop + HYTree.ROW_HEIGHT;
        if (rowTop < this.scrollTop) this.scrollTop = rowTop;
        else if (rowBottom > this.scrollTop + this.clientHeight) this.scrollTop = rowBottom - this.clientHeight;
        this._render();
        rendered = this._rowCache.get(this._activeId);
      }
    }
    rendered?.row.scrollIntoView({ block: 'nearest' });
  }

  private _onScroll = (): void => {
    if (this._getVisibleFlatNodes().length >= HYTree.VIRTUALIZATION_THRESHOLD) this._render();
  };

  private _dropAllowed(sourceId: string, targetId: string, position: HYTreeDropPosition): boolean {
    const source = this._model.getIndexedNode(sourceId)?.node;
    const target = this._model.getIndexedNode(targetId)?.node;
    return !!source && !!target && source !== target && !source.disabled && !target.disabled
      && (position !== 'inside' || !this._isUnloaded(target))
      && this.canDrag?.(source) !== false && this.canDrop?.(source, target, position) !== false;
  }

  private _updateCheckStates(): void {
    this._checkStates = deriveTreeChecks(this._data, this._checked, this.checkLinked);
  }

  private _preserveCheckedLeaves(): void {
    if (this.checkable && this.checkLinked && this._checked.size) this._checked = checkedTreeLeaves(this._model.index, this._checkStates);
  }

  private _refreshChecksAfterEdit(): boolean {
    if (!this.checkable) return false;
    const before = this._checkStates;
    this._updateCheckStates();
    return [...before].some(([id, state]) => state !== 'false' && this._checkStates.get(id) !== state)
      || [...this._checkStates].some(([id, state]) => state !== 'false' && before.get(id) !== state);
  }

  private _toggleCheck(node: HYTreeNodeData): void {
    if (node.disabled) return;
    this._checked = toggleTreeCheck(this._model.index, node, this._checked, this._checkStates, this.checkLinked);
    this._updateCheckStates();
    this._render();
    this._emitChecks(node.id);
  }

  private _emitChecks(id: string): void {
    this.dispatchEvent(new CustomEvent('check-change', { detail: { id, checkedKeys: this.checkedKeys, halfCheckedKeys: this.halfCheckedKeys }, bubbles: true, composed: true }));
  }

  private _isUnloaded(node: HYTreeNodeData): boolean { return !!node.hasChildren && !node.children?.length; }

  private _loadExpandedBranches(): void {
    if (!this.isConnected || !this._loadChildren) return;
    for (const { node } of this._model.getVisibleNodes()) {
      if (this._expandedIds.has(node.id) && this._isUnloaded(node)) void this._loadBranch(node.id);
    }
  }

  private async _loadBranch(id: string): Promise<void> {
    const node = this._model.getIndexedNode(id)?.node;
    const loader = this._loadChildren;
    if (!loader || !node || !this._isUnloaded(node) || this._loads.has(id) || this._failedLoads.has(node)) return;
    const request = new AbortController();
    this._loads.set(id, request);
    this._render();
    try {
      const children = await loader.call(this, { ...node }, request.signal);
      if (request.signal.aborted || this._model.getIndexedNode(id)?.node !== node) return;
      if (!Array.isArray(children)) throw new TypeError('Expected child nodes');
      node.children = children;
      node.hasChildren = false;
      this._seedExpanded(children, false);
      this._model.setData(this._data);
      if (this._refreshChecksAfterEdit()) this._emitChecks(id);
      this._loadExpandedBranches();
    } catch (error) {
      if (!request.signal.aborted && this._model.getIndexedNode(id)?.node === node) {
        this._failedLoads.add(node);
        this.dispatchEvent(new CustomEvent('load-error', { detail: { id, error }, bubbles: true, composed: true }));
      }
    } finally {
      if (this._loads.get(id) === request) { this._loads.delete(id); this._render(); }
    }
  }

  private _cancelLoads(): void {
    for (const request of this._loads.values()) request.abort();
    this._loads.clear();
    this._failedLoads = new WeakSet();
  }

  private _copySelection(): boolean {
    const nodes = this._getSelectedTopLevelNodes();
    if (nodes.length === 0) return false;
    this._clipboard = nodes.map(node => this._cloneNode(node));
    return true;
  }

  private _pasteClipboard(): boolean {
    if (this._clipboard.length === 0) return false;
    const target = this._selectedId ? this._model.findNode(this._selectedId) : null;
    if (target && this._isUnloaded(target.node)) return false;
    this._preserveCheckedLeaves();
    if (target && !target.node.children) target.node.children = [];
    const targetList = target?.node.children ?? this._data;
    if (target) {
      this._expandedIds.add(target.node.id);
    }

    const existingIds = new Set(this._model.index.keys());
    const pastedNodes = this._clipboard.map(node => this._cloneNodeWithUniqueIds(node, existingIds));
    targetList.push(...pastedNodes);
    this._seedExpanded(pastedNodes);
    this._model.setData(this._data);
    const checksChanged = this._refreshChecksAfterEdit();
    const pastedIds = pastedNodes.map(node => node.id);
    this._setSelection(pastedIds, pastedIds[pastedIds.length - 1] ?? null, true);
    this._loadExpandedBranches();
    if (checksChanged) this._emitChecks(target?.node.id ?? pastedIds[0]!);
    this.dispatchEvent(new CustomEvent<HYTreeDataChangeDetail>('data-change', {
      detail: { data: this._data, action: 'paste', targetId: target?.node.id ?? null, pastedNodes },
      bubbles: true,
      composed: true,
    }));
    return true;
  }

  private _deleteSelection(): boolean {
    const ids = this._getTopLevelSelectedIds();
    if (ids.length === 0) return false;
    this._preserveCheckedLeaves();
    const deletedIds: string[] = [];
    for (const id of ids) {
      if (this._model.removeNode(id)) deletedIds.push(id);
    }
    if (deletedIds.length === 0) return false;

    this._model.setData(this._data);
    const checksChanged = this._refreshChecksAfterEdit();
    this._setSelection([], null, true);
    if (checksChanged) this._emitChecks(deletedIds[0]!);
    this.dispatchEvent(new CustomEvent<HYTreeDataChangeDetail>('data-change', {
      detail: { data: this._data, action: 'delete', deletedIds },
      bubbles: true,
      composed: true,
    }));
    return true;
  }

  private _cloneNode(node: HYTreeNodeData): HYTreeNodeData {
    return typeof structuredClone === 'function'
      ? structuredClone(node)
      : JSON.parse(JSON.stringify(node)) as HYTreeNodeData;
  }

  private _cloneNodeWithUniqueIds(node: HYTreeNodeData, existingIds: Set<string>): HYTreeNodeData {
    const clone = this._cloneNode(node);
    const assignIds = (item: HYTreeNodeData) => {
      item.id = this._makeUniqueId(item.id, existingIds);
      existingIds.add(item.id);
      item.children?.forEach(assignIds);
    };
    assignIds(clone);
    return clone;
  }

  private _makeUniqueId(baseId: string, existingIds: Set<string>): string {
    const base = `${baseId}-copy`;
    if (!existingIds.has(base)) return base;
    let index = 2;
    while (existingIds.has(`${base}-${index}`)) index++;
    return `${base}-${index}`;
  }

  private _getSelectedTopLevelNodes(): HYTreeNodeData[] {
    return this._getTopLevelSelectedIds()
      .map(id => this._model.getIndexedNode(id)?.node ?? null)
      .filter((node): node is HYTreeNodeData => node !== null);
  }

  private _getTopLevelSelectedIds(): string[] {
    return this._model.topLevelSelection(this._selectedIds);
  }

  private _getDropPosition(event: DragEvent, row: HTMLElement): HYTreeDropPosition {
    const rect = row.getBoundingClientRect();
    const y = event.clientY - rect.top;
    if (y < rect.height * 0.28) return 'before';
    if (y > rect.height * 0.72) return 'after';
    return 'inside';
  }

  private _getDropClass(event: DragEvent, row: HTMLElement): string {
    const position = this._getDropPosition(event, row);
    return `drop-${position}`;
  }

  private _clearDropClass(row: HTMLElement): void {
    row.classList.remove('drop-before', 'drop-after', 'drop-inside');
  }

  private _clearAllDropClasses(): void {
    this._list.querySelectorAll<HTMLElement>('.row').forEach(row => this._clearDropClass(row));
  }
}

export function defineTreeComponents(): void {
  if (!customElements.get('hy-tree-node')) {
    customElements.define('hy-tree-node', HYTreeNode);
  }
  if (!customElements.get('hy-tree')) {
    customElements.define('hy-tree', HYTree);
  }
}
