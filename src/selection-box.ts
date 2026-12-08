import { HY_DRAG_CANCEL, HYPointerDrag, dragTargetAllowed } from './internal/pointer-drag.js';
import { finiteNumber } from './internal/numbers.js';

export interface HYSelectionBoxRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
export interface HYSelectionBoxItem { readonly key: string; readonly rect: HYSelectionBoxRect; }
export type HYSelectionBoxMode = 'intersect' | 'contain';
export type HYSelectionBoxOperation = 'replace' | 'add' | 'toggle';
export interface HYSelectionBoxDetail {
  readonly rect: HYSelectionBoxRect;
  readonly hitKeys: readonly string[];
  readonly keys: readonly string[];
  readonly operation: HYSelectionBoxOperation;
}
export interface HYSelectionBoxEndDetail extends HYSelectionBoxDetail { readonly cancelled: boolean; }

const DEFAULT_ITEMS = '[data-selection-key]';
const DEFAULT_CANCEL = `${HY_DRAG_CANCEL},summary,[role="button"],[data-no-select]`;
type Point = { x: number; y: number };
interface Gesture {
  readonly start: Point;
  readonly base: readonly string[];
  readonly operation: HYSelectionBoxOperation;
  last: Point;
}

function hit(selection: HYSelectionBoxRect, item: HYSelectionBoxRect, mode: HYSelectionBoxMode): boolean {
  const { x, y, width, height } = item;
  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return false;
  const right = selection.x + selection.width;
  const bottom = selection.y + selection.height;
  if (mode === 'contain') return x >= selection.x && y >= selection.y && x + width <= right && y + height <= bottom;
  return x < right && y < bottom && x + width > selection.x && y + height > selection.y;
}

/** Draws a marquee over a scrollable surface and proposes a selection by application keys. */
export class HYSelectionBox extends HTMLElement {
  static readonly observedAttributes = ['disabled'];
  private readonly _viewport = document.createElement('div');
  private readonly _marquee = document.createElement('div');
  private readonly _pointer = new HYPointerDrag();
  private _gesture: Gesture | null = null;
  private _selectedKeys: string[] = [];
  private _frame = 0;
  private _revision = 0;
  private _suppressClick = false;

  /** When set, returns item bounds in unscrolled CSS pixels relative to the viewport content. */
  getItems: (() => readonly HYSelectionBoxItem[]) | null = null;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; position: relative; min-inline-size: 0; min-block-size: 0; }
      .viewport { box-sizing: border-box; inline-size: 100%; block-size: 100%; overflow: auto; touch-action: var(--hy-selection-box-touch-action, none); }
      :host([disabled]) .viewport { touch-action: auto; }
      :host([selecting]) .viewport { user-select: none; }
      .overlay { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: var(--hy-selection-box-z-index, 1); }
      .marquee { position: absolute; box-sizing: border-box; border: 1px solid var(--hy-selection-box-border-color, var(--hy-accent-color, #79a8ff));
        background: var(--hy-selection-box-bg-color, var(--hy-focus-ring-color, rgba(61,111,168,.24))); }
      [hidden] { display: none; }
    `;
    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.setAttribute('aria-hidden', 'true');
    this._viewport.className = 'viewport';
    this._viewport.part.add('viewport');
    this._viewport.append(document.createElement('slot'));
    this._marquee.className = 'marquee';
    this._marquee.part.add('marquee');
    this._marquee.hidden = true;
    overlay.append(this._marquee);
    root.append(style, this._viewport, overlay);
    this._viewport.addEventListener('pointerdown', this._start);
    this._viewport.addEventListener('scroll', () => this._queuePreview(), { passive: true });
    this._viewport.addEventListener('click', event => {
      if (this._suppressClick && event.detail > 0 && event.composedPath()[0] === this._viewport) {
        event.preventDefault();
        event.stopPropagation();
      }
      this._suppressClick = false;
    }, true);
  }

  disconnectedCallback(): void { this.cancelSelection(); }
  attributeChangedCallback(): void { if (this.disabled) this.cancelSelection(); }

  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }
  get selecting(): boolean { return this._gesture !== null; }
  get mode(): HYSelectionBoxMode { return this.getAttribute('mode') === 'contain' ? 'contain' : 'intersect'; }
  set mode(value: HYSelectionBoxMode) { this.setAttribute('mode', value); }
  get itemSelector(): string { return this.getAttribute('item-selector')?.trim() || DEFAULT_ITEMS; }
  set itemSelector(value: string) { this.setAttribute('item-selector', value); }
  get cancel(): string { return this.getAttribute('cancel')?.trim() ?? ''; }
  set cancel(value: string) { this.setAttribute('cancel', value); }
  get threshold(): number { return Math.max(1, finiteNumber(this.getAttribute('threshold'), 4)); }
  set threshold(value: number) { this.setAttribute('threshold', String(Math.max(1, finiteNumber(value, 4)))); }
  get selectedKeys(): readonly string[] { return [...this._selectedKeys]; }
  set selectedKeys(value: readonly string[]) { this._selectedKeys = [...new Set(value.filter(key => typeof key === 'string' && key.length > 0))]; }
  cancelSelection(): void { this._revision++; this._pointer.cancel(); }

  private _start = (event: PointerEvent): void => {
    this._suppressClick = false;
    if (this.disabled || event.defaultPrevented || event.button !== 0 || this.selecting) return;
    const path = event.composedPath();
    if (path.find(node => node instanceof HYSelectionBox) !== this) return;
    if (!dragTargetAllowed(event, this, '', DEFAULT_CANCEL) ||
        !dragTargetAllowed(event, this, '', this.cancel) ||
        !dragTargetAllowed(event, this, '', this.itemSelector)) return;
    const origin = { x: event.clientX, y: event.clientY };
    const operation = event.ctrlKey || event.metaKey ? 'toggle' : event.shiftKey ? 'add' : 'replace';
    const gesture: Gesture = { start: this._point(origin), last: origin, base: this.selectedKeys, operation };
    const revision = this._revision;
    const tracking = this._pointer.start(event, this._viewport, {
      start: () => {
        const detail: HYSelectionBoxDetail = { rect: { ...gesture.start, width: 0, height: 0 }, hitKeys: [], keys: [...gesture.base], operation };
        if (!this.dispatchEvent(new CustomEvent<HYSelectionBoxDetail>('selection-start', { detail, bubbles: true, composed: true, cancelable: true })) ||
            this.disabled || !this.isConnected || revision !== this._revision) return false;
        this._gesture = gesture;
        this.toggleAttribute('selecting', true);
        this._marquee.hidden = false;
        return true;
      },
      move: move => {
        gesture.last = { x: move.clientX, y: move.clientY };
        this._queuePreview();
      },
      end: (up, cancelled) => {
        if (!cancelled) gesture.last = { x: up.clientX, y: up.clientY };
        this._finish(gesture, cancelled);
      },
    }, this.threshold);
    // Canvas background gestures must not also start the browser's text drag.
    if (tracking) event.preventDefault();
  };

  private _geometry() {
    const rect = this._viewport.getBoundingClientRect();
    const scaleX = rect.width / this._viewport.offsetWidth || 1;
    const scaleY = rect.height / this._viewport.offsetHeight || 1;
    return {
      left: rect.left + this._viewport.clientLeft * scaleX,
      top: rect.top + this._viewport.clientTop * scaleY,
      scaleX, scaleY,
      scrollX: this._viewport.scrollLeft, scrollY: this._viewport.scrollTop,
      width: this._viewport.clientWidth, height: this._viewport.clientHeight,
    };
  }

  private _point(client: Point, geometry = this._geometry()): Point {
    return {
      x: geometry.scrollX + Math.min(geometry.width, Math.max(0, (client.x - geometry.left) / geometry.scaleX)),
      y: geometry.scrollY + Math.min(geometry.height, Math.max(0, (client.y - geometry.top) / geometry.scaleY)),
    };
  }

  private _items(geometry: ReturnType<HYSelectionBox['_geometry']>): readonly HYSelectionBoxItem[] {
    if (this.getItems) return this.getItems();
    let items: NodeListOf<Element>;
    try { items = this.querySelectorAll(this.itemSelector); } catch { return []; }
    return [...items].flatMap(item => {
      const key = item.getAttribute('data-selection-key');
      if (!key || item.closest('hy-selection-box') !== this || item.closest('[hidden],[inert],[disabled],[aria-disabled="true"]') || !item.getClientRects().length) return [];
      const box = item.getBoundingClientRect();
      return [{ key, rect: {
        x: geometry.scrollX + (box.left - geometry.left) / geometry.scaleX,
        y: geometry.scrollY + (box.top - geometry.top) / geometry.scaleY,
        width: box.width / geometry.scaleX, height: box.height / geometry.scaleY,
      } }];
    });
  }

  private _measure(gesture: Gesture, cancelled: boolean): HYSelectionBoxDetail {
    const geometry = this._geometry();
    const end = this._point(gesture.last, geometry);
    const { start, base, operation } = gesture;
    const rect = { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), width: Math.abs(end.x - start.x), height: Math.abs(end.y - start.y) };
    const hitKeys = new Set<string>();
    if (!cancelled && rect.width > 0 && rect.height > 0) {
      const mode = this.mode;
      for (const item of this._items(geometry)) if (item.key && hit(rect, item.rect, mode)) hitKeys.add(item.key);
    }
    const keys = new Set(cancelled || operation !== 'replace' ? base : []);
    for (const key of hitKeys) {
      if (operation === 'toggle' && keys.has(key)) keys.delete(key);
      else keys.add(key);
    }
    if (!cancelled && this._gesture === gesture) {
      this._marquee.style.left = `${rect.x - geometry.scrollX + this._viewport.clientLeft}px`;
      this._marquee.style.top = `${rect.y - geometry.scrollY + this._viewport.clientTop}px`;
      this._marquee.style.width = `${rect.width}px`;
      this._marquee.style.height = `${rect.height}px`;
    }
    return { rect, hitKeys: [...hitKeys], keys: [...keys], operation };
  }

  private _queuePreview(): void {
    if (!this._gesture || this._frame) return;
    this._frame = requestAnimationFrame(() => {
      this._frame = 0;
      const gesture = this._gesture;
      if (!gesture) return;
      const detail = this._measure(gesture, false);
      if (this._gesture === gesture) this.dispatchEvent(new CustomEvent<HYSelectionBoxDetail>('selection-preview', { detail, bubbles: true, composed: true }));
    });
  }

  private _finish(gesture: Gesture, cancelled: boolean): void {
    if (this._gesture !== gesture) return;
    cancelAnimationFrame(this._frame);
    this._frame = 0;
    this._gesture = null;
    this._suppressClick = !cancelled;
    this.toggleAttribute('selecting', false);
    this._marquee.hidden = true;
    const detail = this._measure(gesture, cancelled);
    this.dispatchEvent(new CustomEvent<HYSelectionBoxEndDetail>('selection-end', { detail: { ...detail, cancelled }, bubbles: true, composed: true }));
  }
}

export function defineSelectionBoxComponents(): void {
  if (!customElements.get('hy-selection-box')) customElements.define('hy-selection-box', HYSelectionBox);
}
