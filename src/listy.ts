import { calculateVirtualListRange } from './internal/virtual-range.js';
import { finiteNumber } from './internal/numbers.js';
import { hyText } from './internal/locale.js';

export interface HYListyItem { readonly key: string; readonly label: string; readonly group?: string; readonly disabled?: boolean; }
export interface HYListySelectionDetail { readonly keys: readonly string[]; readonly item: HYListyItem; }
type ListRow = { item: HYListyItem; position: number } | { heading: string };
type RenderedRow = { element: HTMLElement; row: ListRow; renderer: HYListy['renderItem'] };
let instance = 0;

export class HYListy extends HTMLElement {
  static get observedAttributes(): string[] { return ['multiple', 'selection', 'checkmarks', 'row-height', 'aria-label']; }
  private readonly _scroll = document.createElement('div');
  private readonly _body = document.createElement('div');
  private readonly _empty = document.createElement('slot');
  private readonly _id = `hy-listy-${++instance}`;
  private _items: HYListyItem[] = [];
  private _rows: ListRow[] = [];
  private _rowNodes = new Map<string, RenderedRow>();
  private readonly _before = document.createElement('div');
  private readonly _after = document.createElement('div');
  private _indices = new Map<string, number>();
  private _keys = new Set<string>();
  private _pendingKeys = new Set<string>();
  private _active = '';
  private _signature = '';
  private _edge = '';
  private _renderItem: ((item: HYListyItem, index: number) => Node | string) | null = null;
  private readonly _observer = new ResizeObserver(() => this._render());

  constructor() {
    super(); const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display:block; min-inline-size:0; color:var(--hy-text-color,#eef3ff); font:var(--hy-font-size-sm,12px)/1.5 var(--hy-font-family,system-ui,sans-serif); }
      :host([checkmarks]) [role="option"][aria-selected="true"]::after { content: ''; display: inline-block; inline-size: 6px; block-size: 11px; margin-inline: auto 4px; border: solid currentColor; border-width: 0 2px 2px 0; transform: rotate(45deg); flex: none; }
      .scroll { max-block-size:var(--hy-listy-height,240px); overflow:auto; }
      .row, .group { box-sizing:border-box; display:flex; align-items:center; padding-inline:var(--hy-space-5,10px); overflow:hidden; }
      .row[aria-disabled="true"] { opacity:.55; }
      .row[data-active] { outline:2px solid var(--hy-focus-border-color,#79a8ff); outline-offset:-2px; }
      .row[aria-selected="true"] { color:var(--hy-selected-text-color,#fff); background:var(--hy-selected-bg-color,#255a91); }
      .group { color:var(--hy-secondary-text-color,#aebbd0); font-weight:600; }
      [hidden] { display:none !important; }
    `;
    const header = document.createElement('slot'); header.name = 'header'; header.part.add('header');
    const footer = document.createElement('slot'); footer.name = 'footer'; footer.part.add('footer');
    this._empty.name = 'empty'; this._empty.part.add('empty');
    this._scroll.className = 'scroll'; this._scroll.part.add('scroller'); this._scroll.tabIndex = 0;
    this._before.setAttribute('aria-hidden', 'true'); this._after.setAttribute('aria-hidden', 'true');
    this._body.append(this._before, this._after);
    this._scroll.append(this._body, this._empty); root.append(style, header, this._scroll, footer);
    this._scroll.addEventListener('scroll', () => { this._render(); this._emitBoundary(); }, { passive: true });
    this._scroll.addEventListener('keydown', this._onKey);
    this._body.addEventListener('click', event => {
      const row = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-key]') : null;
      if (!row) return;
      const index = this._indices.get(row.dataset.key!);
      if (index !== undefined) this._choose(index);
    });
  }

  connectedCallback(): void { this._observer.observe(this._scroll); this._sync(); }
  disconnectedCallback(): void { this._observer.disconnect(); }
  attributeChangedCallback(): void { this._sync(); }
  get items(): readonly HYListyItem[] { return this._items.map(item => ({ ...item })); }
  set items(value: readonly HYListyItem[]) {
    const seen = new Set<string>();
    this._items = value.filter(item => item.key && !seen.has(item.key) && seen.add(item.key)).map(item => ({ ...item }));
    const groups = new Map<string, HYListyItem[]>();
    for (const item of this._items) {
      const name = item.group ?? '';
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name)!.push(item);
    }
    this._indices.clear(); this._rows = [];
    let position = 0;
    for (const [heading, items] of groups) {
      if (heading) this._rows.push({ heading });
      for (const item of items) { this._indices.set(item.key, this._rows.length); this._rows.push({ item, position: ++position }); }
    }
    for (const key of this._keys) {
      if (this._indices.has(key)) this._pendingKeys.delete(key);
      else if (!this._pendingKeys.has(key)) this._keys.delete(key);
    }
    this._edge = '';
    this._sync();
  }
  get renderItem(): typeof this._renderItem { return this._renderItem; }
  set renderItem(value: typeof this._renderItem) { this._renderItem = value; this._sync(); }
  get scrollElement(): HTMLElement { return this._scroll; }
  get selection(): boolean { return this.hasAttribute('selection') || this.multiple; }
  set selection(value: boolean) { this.toggleAttribute('selection', value); }
  get multiple(): boolean { return this.hasAttribute('multiple'); }
  set multiple(value: boolean) { this.toggleAttribute('multiple', value); }
  get selectedKeys(): readonly string[] { return [...this._keys].filter(key => this._indices.has(key)).slice(0, this.multiple ? undefined : 1); }
  set selectedKeys(value: readonly string[]) {
    this._keys = new Set(value.slice(0, this.multiple ? undefined : 1));
    this._pendingKeys = new Set([...this._keys].filter(key => !this._indices.has(key)));
    this._sync();
  }
  get rowHeight(): number { return Math.max(20, Math.min(160, finiteNumber(this.getAttribute('row-height'), 32))); }
  set rowHeight(value: number) { this.setAttribute('row-height', String(value)); }
  scrollToKey(key: string): boolean {
    const index = this._indices.get(key);
    if (index === undefined) return false;
    const start = index * this.rowHeight;
    const end = start + this.rowHeight;
    if (start < this._scroll.scrollTop) this._scroll.scrollTop = start;
    else if (end > this._scroll.scrollTop + this._scroll.clientHeight) this._scroll.scrollTop = end - this._scroll.clientHeight;
    this._render();
    return true;
  }
  private _sync(): void {
    this._empty.textContent = hyText(this, 'No data');
    this._scroll.setAttribute('role', this.selection ? 'listbox' : 'list');
    this._scroll.setAttribute('aria-label', this.getAttribute('aria-label') || 'Items');
    if (this.selection) this._scroll.setAttribute('aria-multiselectable', String(this.multiple)); else this._scroll.removeAttribute('aria-multiselectable');
    this._empty.hidden = Boolean(this._rows.length);
    if (!this._indices.has(this._active)) this._active = this._items.find(item => !item.disabled)?.key ?? '';
    this._signature = '';
    this._render();
  }
  private _render(): void {
    const height = this.rowHeight;
    const count = this._rows.length;
    const { startIndex, endIndex } = calculateVirtualListRange(count, height, this._scroll.clientHeight || 240, this._scroll.scrollTop, 4);
    const signature = `${startIndex}:${endIndex}:${count}:${height}:${this._active}`;
    if (signature === this._signature) return;
    this._signature = signature;
    this._before.style.height = `${startIndex * height}px`;
    this._after.style.height = `${(count - endIndex) * height}px`;
    const retained = new Map<string, RenderedRow>();
    const visible = this._rows.slice(startIndex, endIndex).map((row, offset) => {
      const key = 'heading' in row ? `group:${row.heading}` : `item:${row.item.key}`;
      const previous = this._rowNodes.get(key);
      const element = previous?.element ?? this.ownerDocument.createElement('div');
      retained.set(key, { element, row, renderer: this._renderItem });
      element.style.height = `${height}px`;
      if ('heading' in row) { element.className = 'group'; element.part.add('group'); if (!previous) element.textContent = row.heading; return element; }
      const { item, position } = row;
      element.className = 'row'; element.part.add('item'); element.id = `${this._id}-${startIndex + offset}`; element.dataset.key = item.key;
      element.setAttribute('role', this.selection ? 'option' : 'listitem');
      element.setAttribute('aria-posinset', String(position)); element.setAttribute('aria-setsize', String(this._items.length));
      element.setAttribute('aria-disabled', String(Boolean(item.disabled)));
      if (this.selection) element.setAttribute('aria-selected', String(this._keys.has(item.key) && (this.multiple || this.selectedKeys[0] === item.key)));
      else element.removeAttribute('aria-selected');
      element.toggleAttribute('data-active', this.selection && item.key === this._active);
      if (item.group) element.setAttribute('aria-label', `${item.group}: ${item.label}`);
      else element.removeAttribute('aria-label');
      const old = previous?.row;
      if (!old || !('item' in old) || previous?.renderer !== this._renderItem || old.position !== position
        || old.item.label !== item.label || old.item.group !== item.group || old.item.disabled !== item.disabled) {
        element.replaceChildren(this._renderItem?.({ ...item }, position - 1) ?? item.label);
      }
      return element;
    });
    for (const [key, { element }] of this._rowNodes) if (!retained.has(key)) element.remove();
    let cursor = this._before.nextSibling;
    for (const element of visible) {
      if (element !== cursor) {
        const movable = this._body as HTMLElement & { moveBefore?: (node: Node, before: Node | null) => void };
        if (element.parentNode === this._body && movable.moveBefore) movable.moveBefore(element, cursor);
        else this._body.insertBefore(element, cursor);
      }
      cursor = element.nextSibling;
    }
    this._rowNodes = retained;
    const active = this._body.querySelector('[data-active]');
    if (active) this._scroll.setAttribute('aria-activedescendant', active.id); else this._scroll.removeAttribute('aria-activedescendant');
  }
  private _choose(index: number): void {
    const row = this._rows[index];
    if (!row || !('item' in row) || row.item.disabled) return;
    const { item } = row;
    this._active = item.key;
    this.dispatchEvent(new CustomEvent('item-click', { detail: { item: { ...item } }, bubbles: true, composed: true }));
    const current = this._items.find(option => option.key === item.key);
    if (!this.selection || !current || current.disabled) return;
    if (!this.multiple) { this._keys.clear(); this._pendingKeys.clear(); }
    if (this._keys.has(item.key)) this._keys.delete(item.key); else this._keys.add(item.key);
    this._sync();
    this.dispatchEvent(new CustomEvent<HYListySelectionDetail>('selection-change', { detail: { keys: this.selectedKeys, item: { ...item } }, bubbles: true, composed: true }));
  }
  private _onKey = (event: KeyboardEvent): void => {
    if (!this.selection || event.target !== this._scroll) return;
    const available = this._items.filter(item => !item.disabled).map(item => item.key).sort((a, b) => this._indices.get(a)! - this._indices.get(b)!);
    if (!available.length) return;
    const index = available.indexOf(this._active);
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this._choose(this._indices.get(this._active) ?? -1); return; }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    this._active = event.key === 'Home' ? available[0]! : event.key === 'End' ? available.at(-1)!
      : available[Math.max(0, Math.min(available.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))]!;
    this.scrollToKey(this._active);
  };
  private _emitBoundary(): void {
    const { scrollTop, scrollHeight, clientHeight } = this._scroll;
    const edge = scrollTop <= 1 ? 'start' : scrollTop + clientHeight >= scrollHeight - 1 ? 'end' : '';
    if (this._edge !== edge && edge) this.dispatchEvent(new CustomEvent('scroll-boundary', { detail: { edge }, bubbles: true, composed: true }));
    this._edge = edge;
  }
}
export function defineListyComponents(): void { if (!customElements.get('hy-listy')) customElements.define('hy-listy', HYListy); }
