import { calculateMeasuredRange, calculateVirtualListRange, measureVirtualOffsets } from './internal/virtual-range.js';
import { upgradeProperties } from './internal/upgrade-properties.js';
import type { HYVirtualListRange } from './internal/virtual-range.js';
export { calculateVirtualListRange } from './internal/virtual-range.js';
export type { HYVirtualListRange } from './internal/virtual-range.js';

export type HYVirtualListAlign = 'auto' | 'start' | 'center' | 'end';

export type HYVirtualListItemRenderer<T = unknown> = (
  item: T,
  index: number,
) => Node | string | number | null | undefined;

export type HYVirtualListItemSize<T = unknown> = (item: T, index: number) => number;
export type HYVirtualListItemKey<T = unknown> = (item: T, index: number) => string | number;

export interface HYVirtualListRangeChangeDetail extends HYVirtualListRange {
  readonly renderedCount: number;
  readonly total: number;
}

export interface HYVirtualListItemClickDetail<T = unknown> {
  readonly item: T;
  readonly index: number;
}

const DEFAULT_ITEM_HEIGHT = 40;
const DEFAULT_HEIGHT = 320;
const DEFAULT_OVERSCAN = 3;

function finiteNumber(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

export class HYVirtualList<T = unknown> extends HTMLElement {
  private readonly _viewport = document.createElement('div');
  private readonly _spacer = document.createElement('div');
  private readonly _window = document.createElement('div');
  private readonly _empty = document.createElement('div');
  private _items: readonly T[] = [];
  private _renderItem: HYVirtualListItemRenderer<T> | null = null;
  private _itemHeight = DEFAULT_ITEM_HEIGHT;
  private _getItemHeight: HYVirtualListItemSize<T> | null = null;
  private _getItemKey: HYVirtualListItemKey<T> | null = null;
  private _offsets: readonly number[] | null = null;
  private _height = DEFAULT_HEIGHT;
  private _overscan = DEFAULT_OVERSCAN;
  private _range: HYVirtualListRange | null = null;
  private readonly _rows = new Map<number, HTMLElement>();
  private _resizeObserver: ResizeObserver | null = null;
  private _connected = false;
  private readonly _onScroll = () => this._renderWindow();
  private readonly _onClick = (event: Event) => this._handleClick(event);

  static get observedAttributes(): string[] {
    return ['item-height', 'height', 'overscan', 'aria-label'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host {
        display: block;
        min-width: 0;
        color: var(--hy-text-color, #eef3ff);
        font: calc(var(--hy-font-size-sm, 12px) + 1px)/var(--hy-line-height-snug, 1.4) var(--hy-font-family, system-ui, sans-serif);
      }
      .viewport {
        position: relative;
        height: var(--hy-virtual-list-height, 320px);
        overflow-x: hidden;
        overflow-y: auto;
        overscroll-behavior: contain;
        overflow-anchor: none;
        border: 1px solid var(--hy-border-color, #3d4654);
        border-radius: var(--hy-virtual-list-border-radius, var(--hy-radius-md, 6px));
        outline: none;
        background: var(--hy-surface-color, #171d27);
        scrollbar-color: var(--hy-border-strong-color, #596779) var(--hy-input-bg-color, #111722);
        scrollbar-width: thin;
      }
      .viewport:focus-visible {
        border-color: var(--hy-focus-border-color, #79a8ff);
        box-shadow: 0 0 0 2px var(--hy-focus-ring-color, rgba(121, 168, 255, 0.22));
      }
      .viewport::-webkit-scrollbar { width: var(--hy-virtual-list-scrollbar-size, 10px); }
      .viewport::-webkit-scrollbar-track { background: var(--hy-input-bg-color, #111722); }
      .viewport::-webkit-scrollbar-thumb {
        min-height: 28px;
        border: 2px solid var(--hy-input-bg-color, #111722);
        border-radius: var(--hy-radius-full, 999px);
        background: var(--hy-border-strong-color, #596779);
      }
      .viewport::-webkit-scrollbar-thumb:hover { background: var(--hy-accent-color, #79a8ff); }
      .spacer { position: relative; width: 100%; }
      .window { position: absolute; inset: 0 0 auto; will-change: transform; }
      .hy-virtual-list-item {
        display: flex;
        align-items: center;
        width: 100%;
        padding-inline: var(--hy-virtual-list-item-padding-inline, 0);
        overflow: hidden;
        border-bottom: 1px solid var(--hy-border-subtle-color, var(--hy-border-color, #3d4654));
        background: var(--hy-surface-color, #171d27);
        box-sizing: border-box;
      }
      .hy-virtual-list-item:hover { background: var(--hy-hover-bg-color, #273241); }
      .empty {
        display: grid;
        height: 100%;
        place-items: center;
        padding: var(--hy-space-12, 24px);
        color: var(--hy-secondary-text-color, #9aa8ba);
        box-sizing: border-box;
      }
      .empty[hidden], .spacer[hidden] { display: none; }
    `;

    this._viewport.className = 'viewport';
    this._viewport.part.add('scroller');
    this._viewport.tabIndex = 0;
    this._viewport.setAttribute('role', 'list');
    this._spacer.className = 'spacer';
    this._window.className = 'window';
    this._spacer.append(this._window);
    this._empty.className = 'empty';
    this._empty.hidden = true;
    const emptySlot = document.createElement('slot');
    emptySlot.name = 'empty';
    emptySlot.textContent = 'No data';
    this._empty.append(emptySlot);
    this._viewport.append(this._spacer, this._empty);
    root.append(style, this._viewport);
  }

  connectedCallback(): void {
    if (this._connected) return;
    this._connected = true;
    upgradeProperties(this, 'height', 'itemHeight', 'overscan', 'getItemHeight', 'getItemKey', 'renderItem', 'items');
    this._syncAttributes();
    this._viewport.addEventListener('scroll', this._onScroll, { passive: true });
    this._window.addEventListener('click', this._onClick);
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this._renderWindow());
      this._resizeObserver.observe(this._viewport);
    }
    this.refresh();
  }

  disconnectedCallback(): void {
    if (!this._connected) return;
    this._connected = false;
    this._viewport.removeEventListener('scroll', this._onScroll);
    this._window.removeEventListener('click', this._onClick);
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
    this._replaceRows([]);
  }

  attributeChangedCallback(name?: string): void {
    if (name === 'aria-label') { this._syncLabel(); return; }
    const previousHeight = this._itemHeight;
    this._syncAttributes();
    if (!name || previousHeight !== this._itemHeight) this.refresh();
    else this._renderWindow();
  }

  get items(): readonly T[] { return this._items; }
  set items(value: readonly T[]) {
    const keyOf = this._getItemKey;
    const top = this._viewport.scrollTop;
    const anchor = keyOf && this._items.length ? this._visibleRange(top).visibleStartIndex : -1;
    const key = keyOf && anchor >= 0 && anchor < this._items.length ? keyOf(this._items[anchor]!, anchor) : undefined;
    const inset = anchor >= 0 ? top - this._offset(anchor) : 0;
    this._items = Array.isArray(value) ? value : [];
    if (!this._measure()) return;
    const next = keyOf && key !== undefined ? this._items.findIndex((item, index) => keyOf(item, index) === key) : -1;
    if (next >= 0) this._viewport.scrollTop = this._offset(next) + Math.min(inset, this._offset(next + 1) - this._offset(next) - 1);
    this._renderWindow(true);
  }

  get scrollElement(): HTMLElement { return this._viewport; }
  get getItemHeight(): HYVirtualListItemSize<T> | null { return this._getItemHeight; }
  set getItemHeight(value: HYVirtualListItemSize<T> | null) { this._getItemHeight = value; this.refresh(); }
  get getItemKey(): HYVirtualListItemKey<T> | null { return this._getItemKey; }
  set getItemKey(value: HYVirtualListItemKey<T> | null) { this._getItemKey = value; }

  get renderItem(): HYVirtualListItemRenderer<T> | null { return this._renderItem; }
  set renderItem(value: HYVirtualListItemRenderer<T> | null) {
    this._renderItem = typeof value === 'function' ? value : null;
    this.refresh();
  }

  get itemHeight(): number { return this._itemHeight; }
  set itemHeight(value: number) {
    const next = Math.max(1, finiteNumber(Number(value), DEFAULT_ITEM_HEIGHT));
    if (next === this._itemHeight && this.getAttribute('item-height') === String(next)) return;
    this._reflectNumber('item-height', next);
  }

  get height(): number { return this._height; }
  set height(value: number) {
    const next = Math.max(1, finiteNumber(Number(value), DEFAULT_HEIGHT));
    if (next === this._height && this.getAttribute('height') === String(next)) return;
    this._reflectNumber('height', next);
  }

  get overscan(): number { return this._overscan; }
  set overscan(value: number) {
    const next = Math.max(0, Math.floor(finiteNumber(Number(value), DEFAULT_OVERSCAN)));
    if (next === this._overscan && this.getAttribute('overscan') === String(next)) return;
    this._reflectNumber('overscan', next);
  }

  refresh(): void {
    this._range = null;
    if (this._measure()) this._renderWindow(true);
  }

  scrollToKey(key: string | number, align: HYVirtualListAlign = 'auto'): boolean {
    const keyOf = this._getItemKey;
    const index = keyOf ? this._items.findIndex((item, position) => keyOf(item, position) === key) : -1;
    if (index < 0) return false;
    this.scrollToIndex(index, align);
    return true;
  }

  scrollToIndex(index: number, align: HYVirtualListAlign = 'auto'): void {
    if (this._items.length === 0) return;
    const targetIndex = Math.min(this._items.length - 1, Math.max(0, Math.floor(finiteNumber(index, 0))));
    const viewportHeight = this._viewport.clientHeight || this._height;
    const itemStart = this._offset(targetIndex);
    const itemEnd = this._offset(targetIndex + 1);
    const currentStart = this._viewport.scrollTop;
    const currentEnd = currentStart + viewportHeight;
    let nextScrollTop = currentStart;

    if (align === 'start') nextScrollTop = itemStart;
    else if (align === 'center') nextScrollTop = itemStart - (viewportHeight - (itemEnd - itemStart)) / 2;
    else if (align === 'end') nextScrollTop = itemEnd - viewportHeight;
    else if (itemStart < currentStart) nextScrollTop = itemStart;
    else if (itemEnd > currentEnd) nextScrollTop = itemEnd - viewportHeight;

    const maxScrollTop = Math.max(0, this._offset(this._items.length) - viewportHeight);
    this._viewport.scrollTop = Math.min(maxScrollTop, Math.max(0, nextScrollTop));
    this._renderWindow();
  }

  private _syncAttributes(): void {
    this._itemHeight = this._readPositiveAttribute('item-height', DEFAULT_ITEM_HEIGHT);
    this._height = this._readPositiveAttribute('height', DEFAULT_HEIGHT);
    this._overscan = this._readNonNegativeAttribute('overscan', DEFAULT_OVERSCAN);
    this._syncLabel();
    this._applyHeight();
  }

  private _syncLabel(): void {
    const label = this.getAttribute('aria-label');
    if (label) this._viewport.setAttribute('aria-label', label);
    else this._viewport.removeAttribute('aria-label');
  }

  private _applyHeight(): void {
    if (this.hasAttribute('height')) this._viewport.style.height = `${this._height}px`;
    else this._viewport.style.removeProperty('height');
  }

  private _readPositiveAttribute(name: string, fallback: number): number {
    if (!this.hasAttribute(name)) return fallback;
    const value = Number(this.getAttribute(name));
    return Number.isFinite(value) && value > 0 ? value : fallback;
  }

  private _readNonNegativeAttribute(name: string, fallback: number): number {
    if (!this.hasAttribute(name)) return fallback;
    const value = Number(this.getAttribute(name));
    return Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback;
  }

  private _reflectNumber(name: string, value: number): void {
    const text = String(value);
    if (this.getAttribute(name) !== text) this.setAttribute(name, text);
  }

  private _offset(index: number): number { return this._offsets?.[index] ?? index * this._itemHeight; }

  private _measureGeneration = 0;
  private _measure(): boolean {
    const generation = ++this._measureGeneration;
    const size = this._getItemHeight;
    const offsets = size ? measureVirtualOffsets(this._items, (item, index) => finiteNumber(size(item, index), this._itemHeight)) : null;
    if (generation !== this._measureGeneration) return false;
    this._offsets = offsets;
    this._spacer.hidden = this._items.length === 0;
    this._spacer.style.height = `${this._offset(this._items.length)}px`;
    return true;
  }

  private _visibleRange(scrollTop: number): HYVirtualListRange {
    const viewport = this._viewport.clientHeight || this._height;
    return this._offsets
      ? calculateMeasuredRange(this._offsets, viewport, scrollTop, this._overscan)
      : calculateVirtualListRange(this._items.length, this._itemHeight, viewport, scrollTop, this._overscan);
  }

  private _renderGeneration = 0;
  private _committing = false;
  private _renderWindow(force = false): void {
    // Focus changes and custom element lifecycle callbacks can synchronously replace items.
    if (this._committing) { this._renderGeneration++; return; }
    const count = this._items.length;
    this._spacer.hidden = count === 0;
    this._empty.hidden = count !== 0;

    if (count === 0) {
      this._range = null;
      this._commitRows([], ++this._renderGeneration);
      return;
    }

    const range = this._visibleRange(this._viewport.scrollTop);
    if (!force && this._range
      && range.startIndex === this._range.startIndex
      && range.endIndex === this._range.endIndex
      && range.visibleStartIndex === this._range.visibleStartIndex
      && range.visibleEndIndex === this._range.visibleEndIndex) return;

    const generation = ++this._renderGeneration;
    this._range = range;
    this._window.style.transform = `translateY(${this._offset(range.startIndex)}px)`;
    const rows: HTMLElement[] = [];
    for (let index = range.startIndex; index < range.endIndex; index += 1) {
      const item = this._items[index] as T;
      const retained = !force ? this._rows.get(index) : undefined;
      if (retained) { rows.push(retained); continue; }
      const row = document.createElement('div');
      row.className = 'hy-virtual-list-item';
      row.dataset.hyVirtualListGenerated = '';
      row.dataset.index = String(index);
      row.style.height = `${this._offset(index + 1) - this._offset(index)}px`;
      row.setAttribute('role', 'listitem');
      row.setAttribute('aria-posinset', String(index + 1));
      row.setAttribute('aria-setsize', String(count));
      const content = this._renderItem
        ? this._renderItem(item, index)
        : String(item ?? '');
      if (generation !== this._renderGeneration) return;
      if (content instanceof Node) row.append(content);
      else row.textContent = String(content);
      rows.push(row);
    }
    if (!this._commitRows(rows, generation)) return;
    this.dispatchEvent(new CustomEvent<HYVirtualListRangeChangeDetail>('visible-range-change', {
      bubbles: true,
      composed: true,
      detail: {
        ...range,
        renderedCount: range.endIndex - range.startIndex,
        total: count,
      },
    }));
  }

  private _handleClick(event: Event): void {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('.hy-virtual-list-item') : null;
    const index = Number(target?.dataset.index);
    if (!target || !Number.isInteger(index) || index < 0 || index >= this._items.length) return;
    const item = this._items[index] as T;
    this.dispatchEvent(new CustomEvent<HYVirtualListItemClickDetail<T>>('item-click', {
      bubbles: true,
      composed: true,
      detail: { item, index },
    }));
  }

  private _commitRows(rows: readonly HTMLElement[], generation: number): boolean {
    this._committing = true;
    try { this._replaceRows(rows); }
    finally { this._committing = false; }
    if (generation === this._renderGeneration) return true;
    this._renderWindow(true);
    return false;
  }

  private _replaceRows(rows: readonly HTMLElement[]): void {
    const retained = new Set(rows), active = this.shadowRoot?.activeElement;
    for (const row of this._rows.values()) if (!retained.has(row)) {
      if (this.isConnected && active && row.contains(active)) this._viewport.focus({ preventScroll: true });
      row.remove();
    }
    this._rows.clear();
    let cursor = this._window.firstElementChild;
    for (const row of rows) {
      this._rows.set(Number(row.dataset.index), row);
      if (row !== cursor) this._window.insertBefore(row, cursor);
      cursor = row.nextElementSibling;
    }
  }
}

export function defineVirtualListComponents(): void {
  if (!customElements.get('hy-virtual-list')) customElements.define('hy-virtual-list', HYVirtualList);
}
