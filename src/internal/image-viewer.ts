import { hyIconSvg } from '../portable/icons.js';
import { previewPaths } from './preview-icons.js';
import { enterModal } from './modal-stack.js';

const actions = [
  ['previous', 'chevron-left', 'Previous image'], ['next', 'chevron-right', 'Next image'],
  ['out', 'zoom-out', 'Zoom out'], ['in', 'zoom-in', 'Zoom in'],
  ['left', 'rotate-left', 'Rotate left'], ['right', 'rotate-right', 'Rotate right'],
  ['reset', 'reset', 'Reset view'], ['close', 'close', 'Close preview'],
] as const;

export interface HYImagePreviewItem { src: string; alt?: string; caption?: string; }
export interface HYImagePreviewChangeDetail { index: number; item: HYImagePreviewItem; }
export interface HYImagePreviewOpenDetail { open: boolean; index: number; }
export interface HYImageViewerOptions { initialZoom: number; zoomStep: number; loop: boolean; wheelZoom: boolean; closeOnMask: boolean; }

/** Native modal image viewer shared by isolated Image and ImagePreview entries. */
export class HYImageViewer {
  readonly dialog = document.createElement('dialog');
  private readonly _stage = document.createElement('div');
  private readonly _imageHost = document.createElement('div');
  private readonly _status = document.createElement('div');
  private readonly _caption = document.createElement('div');
  private readonly _counter = document.createElement('span');
  private readonly _buttons = new Map<string, HTMLButtonElement>();
  private _items: HYImagePreviewItem[] = [];
  private _index = 0;
  private _open = false;
  private _zoom = 1;
  private _rotation = 0;
  private _x = 0;
  private _y = 0;
  private _image: HTMLImageElement | null = null;
  private _imageListeners: AbortController | null = null;
  private _returnFocus: HTMLElement | null = null;
  private _leaveModal: (() => void) | undefined;
  private readonly _resize = new ResizeObserver(() => this._transform());
  private readonly _pointers = new Map<number, PointerEvent>();
  private _single: { start: PointerEvent; onImage: boolean; axis?: 'x' | 'y' } | null = null;
  private _lastTap: PointerEvent | null = null;
  private _slide: Animation | null = null;
  private _pinch: { distance: number; zoom: number; cx: number; cy: number; x: number; y: number } | null = null;
  private _maskDown = false;
  private _options: HYImageViewerOptions = { initialZoom: 1, zoomStep: .2, loop: true, wheelZoom: true, closeOnMask: true };

  constructor(private readonly _host: HTMLElement, root: ShadowRoot, private readonly _onOpen: (detail: HYImagePreviewOpenDetail) => void, private readonly _onChange: (detail: HYImagePreviewChangeDetail) => void) {
    const style = document.createElement('style'); style.textContent = `
      .viewer { box-sizing: border-box; flex-direction: column; width: 100vw; max-width: none; height: 100vh; height: 100dvh; max-height: none; margin: 0; padding: var(--hy-space-6, 12px); border: 0; color: var(--hy-image-preview-text-color, var(--hy-selected-text-color, #fff)); background: var(--hy-image-preview-bg, rgba(12,16,24,.94)); font: var(--hy-font-size-sm, 12px)/1.5 var(--hy-font-family, system-ui, sans-serif); overflow: hidden; overscroll-behavior: contain; }
      .viewer[open] { display: flex; } .viewer:not([open]) { display: none; } .viewer::backdrop { background: var(--hy-image-preview-mask-color, rgba(0,0,0,.65)); }
      .toolbar { display: flex; flex: 0 0 auto; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--hy-space-3, 6px); }
      .toolbar button { display: grid; place-items: center; height: 36px; width: 36px; padding: 0; border: 1px solid var(--hy-border-color, #303746); border-radius: var(--hy-radius-sm, 4px); color: var(--hy-text-color, #d8e2f2); background: var(--hy-surface-elevated-color, #202733); cursor: pointer; touch-action: manipulation; font: inherit; }
      .toolbar :is(svg, hy-icon) { width: 18px; height: 18px; --hy-icon-size: 18px; pointer-events: none; }
      .toolbar button:hover:not(:disabled) { background: var(--hy-hover-bg-color, #273241); } .toolbar button:disabled { opacity: .4; cursor: default; } .toolbar button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #79a8ff); outline-offset: 1px; }
      .stage { position: relative; display: grid; place-items: center; flex: 1 1 auto; min-height: 0; min-width: 0; overflow: hidden; touch-action: none; }
      .image-host { display: contents; } .preview-image { display: block; max-width: calc(100vw - 48px); max-height: calc(100vh - 120px); max-height: calc(100dvh - 120px); object-fit: contain; user-select: none; transform-origin: center; }
      :host([checkerboard]:not([checkerboard="false"])) .preview-image {
        --_tile: calc(2 * var(--hy-image-preview-checker-size, 10px));
        background-image: repeating-conic-gradient(var(--hy-image-preview-checker-light, #f4f5f7) 0 25%, var(--hy-image-preview-checker-dark, #cbd0d8) 25% 50%);
        background-size: var(--_tile) var(--_tile);
      }
      .viewer.zoomed .preview-image { cursor: grab; } .viewer.dragging .preview-image { cursor: grabbing; } .viewer-status { position: absolute; padding: 12px; color: var(--hy-image-preview-text-color, var(--hy-selected-text-color, #fff)); }
      .caption { flex: 0 0 auto; text-align: center; padding: 4px; overflow-wrap: anywhere; } [hidden] { display: none !important; }
      @media (max-width: 480px) { .toolbar { gap: 3px; } .toolbar button { width: clamp(29px, calc((100vw - 84px) / 8), 40px); height: 40px; } }
    `;
    this.dialog.className = 'viewer'; this.dialog.part.add('preview'); this.dialog.setAttribute('aria-label', 'Image preview');
    const toolbar = document.createElement('div'); toolbar.className = 'toolbar'; toolbar.part.add('toolbar');
    for (const [action, icon, label] of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.action = action;
      // Only trusted built-in names and geometry enter the toolbar.
      button.innerHTML = customElements.get('hy-icon') ? `<hy-icon name="${icon}"></hy-icon>`
        : icon === 'reset' || icon === 'close' ? hyIconSvg(icon)
        : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${previewPaths[icon]}"/></svg>`;
      button.setAttribute('aria-label', label);
      button.part.add(action);
      this._buttons.set(action, button);
      toolbar.append(button);
    }
    this._counter.part.add('counter'); this._counter.setAttribute('aria-live', 'polite'); toolbar.prepend(this._counter);
    this._stage.className = 'stage'; this._stage.part.add('stage'); this._imageHost.className = 'image-host'; this._status.className = 'viewer-status'; this._status.part.add('preview-status'); this._status.setAttribute('role', 'status'); this._caption.className = 'caption'; this._caption.part.add('caption');
    this._stage.append(this._imageHost, this._status); this.dialog.append(toolbar, this._stage, this._caption); root.append(style, this.dialog);
    toolbar.addEventListener('click', event => { const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[data-action]') : null; if (button && !button.disabled) this._act(button.dataset.action!); });
    this._bindResetTap(this._buttons.get('reset')!);
    this.dialog.addEventListener('cancel', event => { event.preventDefault(); this.close(); });
    this.dialog.addEventListener('close', () => { if (!this.dialog.open && this._open) this.close(); });
    this.dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); this.close(); }
      else if (!event.ctrlKey && !event.metaKey && !event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) { event.preventDefault(); event.stopPropagation(); this.navigate(event.key === 'ArrowLeft' ? -1 : 1); }
    });
    this.dialog.addEventListener('wheel', event => {
      if (!this._open) return;
      event.preventDefault();
      if (!this._options.wheelZoom || !event.deltaY || !event.composedPath().includes(this._stage)) return;
      this._endGesture();
      const rate = 1 + this._options.zoomStep;
      this._zoom = clamp(this._zoom * (event.deltaY < 0 ? rate : 1 / rate), .2, 5);
      this._transform();
    }, { passive: false });
    this.dialog.addEventListener('pointerdown', event => {
      this._maskDown = !this._pointers.size && (event.target === this.dialog || event.target === this._stage);
    }, true);
    this.dialog.addEventListener('click', event => { if (this._options.closeOnMask && this._maskDown && (event.target === this.dialog || event.target === this._stage)) this.close(); this._maskDown = false; });
    this._stage.addEventListener('pointerdown', event => this._startPointer(event));
    this._stage.addEventListener('pointermove', event => this._movePointer(event));
    this._stage.addEventListener('pointerup', event => this._finishPointer(event));
    const cancel = (event: PointerEvent) => {
      if (this._pointers.has(event.pointerId) && (event.type === 'pointercancel' || event.target === this._stage)) this._endGesture();
    };
    this._stage.addEventListener('pointercancel', cancel);
    this._stage.addEventListener('lostpointercapture', cancel);
  }
  get open(): boolean { return this._open; }
  get index(): number { return this._index; }

  // Immediately after a pinch Chromium can drop the compatibility click if the
  // next swipe starts first. Complete an unambiguous reset tap on touchend.
  private _bindResetTap(button: HTMLButtonElement): void {
    let start: Touch | undefined;
    button.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : undefined;
    }, { passive: true });
    const matches = (touch: Touch | undefined): boolean => !!touch && !!start &&
      touch.identifier === start.identifier && Math.hypot(touch.clientX - start.clientX, touch.clientY - start.clientY) < 8;
    button.addEventListener('touchmove', event => {
      if (event.touches.length !== 1 || !matches(event.touches[0])) start = undefined;
    }, { passive: true });
    button.addEventListener('touchcancel', () => { start = undefined; });
    button.addEventListener('contextmenu', () => { start = undefined; });
    button.addEventListener('touchend', event => {
      const tap = matches(event.changedTouches[0]);
      start = undefined;
      if (!tap || event.touches.length || !this._open || !event.cancelable || event.defaultPrevented) return;
      event.preventDefault();
      button.click();
    }, { passive: false });
  }

  configure(options: HYImageViewerOptions): void {
    if (options.initialZoom !== this._options.initialZoom) { this._endGesture(); this._zoom = options.initialZoom; }
    this._options = options;
    this._syncNavigation();
    this._transform();
  }
  setItems(items: HYImagePreviewItem[], index: number): void {
    index = Math.max(0, Math.min(items.length - 1, Number.isFinite(index) ? Math.floor(index) : 0));
    const changed = index !== this._index || JSON.stringify(items) !== JSON.stringify(this._items); this._items = items.map(item => ({ ...item })); this._index = index;
    if (!items.length) { this.close(); return; } if (changed && this._open) this._render();
  }
  show(): void {
    if (this._open || !this._items.length || !this._host.isConnected) return;
    let active = this._host.ownerDocument.activeElement; while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    this._returnFocus = active instanceof HTMLElement ? active : null; this._open = true; this._render();
    this._leaveModal = enterModal(this._host);
    try { this.dialog.showModal(); }
    catch (error) { this.close(false); throw error; }
    if (!this._open) return;
    this._buttons.get('close')!.focus({ preventScroll: true });
    if (this._open) this._onOpen({ open: true, index: this._index });
  }
  close(notify = true, fallbackFocus?: HTMLElement): void {
    if (!this._open) return;
    this._open = false; this._endGesture(); this._imageListeners?.abort(); this._imageListeners = null;
    this._resize.disconnect();
    this._leaveModal?.(); this._leaveModal = undefined;
    const focus = this._returnFocus; this._returnFocus = null;
    if (this.dialog.open) this.dialog.close();
    if (this._open) return;
    const target = focus?.isConnected && !focus.matches(':disabled') && focus.getClientRects().length ? focus : fallbackFocus;
    if (this._host.isConnected && target?.isConnected) target.focus({ preventScroll: true });
    if (notify && this._host.isConnected) this._onOpen({ open: false, index: this._index });
  }
  dispose(): void { this.close(false); this._imageListeners?.abort(); this._imageListeners = null; }
  navigate(delta: number): void {
    if (this._items.length <= 1) return;
    const length = this._items.length;
    const next = this._options.loop ? (this._index + delta + length) % length : clamp(this._index + delta, 0, length - 1);
    if (next === this._index) return;
    this._index = next; this._render(); this._onChange({ index: this._index, item: { ...this._items[this._index]! } });
  }
  private _act(action: string): void {
    this._endGesture();
    if (action === 'close') this.close(); else if (action === 'previous' || action === 'next') this.navigate(action === 'previous' ? -1 : 1);
    else { if (action === 'in') this._zoom = clamp(this._zoom + this._options.zoomStep, .2, 5); else if (action === 'out') this._zoom = clamp(this._zoom - this._options.zoomStep, .2, 5); else if (action === 'left') this._rotation -= 90; else if (action === 'right') this._rotation += 90; else if (action === 'reset') { this._zoom = this._options.initialZoom; this._rotation = 0; this._x = this._y = 0; } this._transform(); }
  }
  private _render(): void {
    const item = this._items[this._index]; if (!item) return;
    this._endGesture(); this._zoom = this._options.initialZoom; this._rotation = this._x = this._y = 0;
    this._counter.textContent = `${this._index + 1} / ${this._items.length}`; this._caption.textContent = item.caption ?? ''; this._caption.hidden = !item.caption;
    this._syncNavigation();
    this._imageListeners?.abort(); this._imageListeners = new AbortController(); const { signal } = this._imageListeners;
    const view = this._host.ownerDocument.defaultView;
    view?.addEventListener('blur', () => this._endGesture(), { signal });
    // WebKit may update viewport units before observing the resized dialog's children.
    view?.addEventListener('resize', () => this._transform(), { signal });
    const image = document.createElement('img'); image.className = 'preview-image'; image.part.add('preview-image'); image.alt = item.alt ?? ''; image.draggable = false;
    this._image = image; this._status.textContent = 'Loading image…'; this._status.hidden = false;
    image.addEventListener('load', () => { this._status.hidden = true; }, { signal });
    image.addEventListener('error', () => { image.hidden = true; this._status.textContent = 'Image unavailable'; this._status.hidden = false; }, { signal });
    this._imageHost.replaceChildren(image); image.src = item.src;
    this._resize.disconnect();
    this._resize.observe(this._stage);
    this._resize.observe(image);
    this._transform();
  }
  private _syncNavigation(): void {
    const previous = this._buttons.get('previous')!;
    const next = this._buttons.get('next')!;
    previous.disabled = this._items.length <= 1 || !this._options.loop && this._index === 0;
    next.disabled = this._items.length <= 1 || !this._options.loop && this._index >= this._items.length - 1;
    const focused = (this.dialog.getRootNode() as ShadowRoot).activeElement;
    if (previous.disabled && focused === previous || next.disabled && focused === next) this._buttons.get('close')!.focus();
  }
  private _transform(): void {
    if (this._zoom <= 1) this._x = this._y = 0;
    else if (this._image && (this._x || this._y)) {
      // Keep a grabbable patch inside the stage, even after a rotation or viewport resize.
      const sideways = this._rotation % 180 !== 0;
      const width = (sideways ? this._image.offsetHeight : this._image.offsetWidth) * this._zoom;
      const height = (sideways ? this._image.offsetWidth : this._image.offsetHeight) * this._zoom;
      this._x = constrainPan(this._x, width, this._stage.clientWidth);
      this._y = constrainPan(this._y, height, this._stage.clientHeight);
    }
    if (this._image) this._image.style.transform = `translate(${this._x}px, ${this._y}px) rotate(${this._rotation}deg) scale(${this._zoom})`;
    this.dialog.classList.toggle('zoomed', this._zoom > 1);
    this._buttons.get('in')!.disabled = this._zoom >= 5; this._buttons.get('out')!.disabled = this._zoom <= .2;
  }

  private _startPointer(event: PointerEvent): void {
    if (!this._open || !this._image || event.button !== 0 || this._pointers.size >= 2) return;
    const first = this._pointers.values().next().value;
    if (first && (first.pointerType !== 'touch' || event.pointerType !== 'touch')) return;
    const pan = this._zoom > 1 && event.target === this._image;
    if (event.target !== this._image && event.pointerType !== 'touch') return;
    this._slide?.cancel();
    this._slide = null;
    if (pan || first) event.preventDefault();
    this._pointers.set(event.pointerId, event);
    try { this._stage.setPointerCapture(event.pointerId); } catch { /* Synthetic pointers may lack capture. */ }
    this.dialog.classList.toggle('dragging', !first && pan);
    if (!first) {
      this._single = { start: event, onImage: event.target === this._image };
      return;
    }
    // Once two contacts have participated, neither release can be a swipe or a tap.
    this._single = this._lastTap = null;
    this._image.style.translate = '';
    this._maskDown = false;
    const rect = this._image.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    // The transformed center includes pan, even after a quarter-turn.
    this._pinch = {
      distance: Math.hypot(first.clientX - event.clientX, first.clientY - event.clientY),
      zoom: this._zoom, cx: cx - this._x, cy: cy - this._y,
      x: (first.clientX + event.clientX) / 2 - cx,
      y: (first.clientY + event.clientY) / 2 - cy,
    };
  }

  private _movePointer(event: PointerEvent): void {
    const previous = this._pointers.get(event.pointerId);
    if (!previous) return;
    const dx = event.clientX - previous.clientX;
    const dy = event.clientY - previous.clientY;
    const single = this._single;
    if (single && !single.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      single.axis = Math.abs(dx) > Math.abs(dy) * 1.25 ? 'x' : 'y';
      this._lastTap = null;
    }
    this._maskDown = false;
    this._pointers.set(event.pointerId, event);
    const pinch = this._pinch;
    if (pinch) {
      const [a, b] = this._pointers.values();
      if (!a || !b) return;
      const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (!pinch.distance) { pinch.distance = distance; return; }
      this._zoom = clamp(pinch.zoom * distance / pinch.distance, .2, 5);
      const ratio = this._zoom / pinch.zoom;
      this._x = (a.clientX + b.clientX) / 2 - pinch.cx - pinch.x * ratio;
      this._y = (a.clientY + b.clientY) / 2 - pinch.cy - pinch.y * ratio;
    } else if (this.dialog.classList.contains('dragging')) {
      this._x += dx;
      this._y += dy;
    } else if (single?.axis === 'x' && this._zoom <= 1 && this._items.length > 1) {
      const offset = event.clientX - single.start.clientX;
      const blocked = this._buttons.get(offset < 0 ? 'next' : 'previous')!.disabled;
      this._image!.style.translate = `${blocked ? offset / 4 : offset}px`;
      return;
    } else return;
    this._transform();
  }

  private _finishPointer(event: PointerEvent): void {
    if (!this._pointers.delete(event.pointerId)) return;
    this._pinch = null;
    this.dialog.classList.toggle('dragging', this._pointers.size === 1 && this._zoom > 1);
    const single = this._single;
    this._single = null;
    if (!single || !this._image) return;
    const { start, axis } = single;
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    const last = this._lastTap;
    this._lastTap = null;
    if (!axis && Math.hypot(dx, dy) < 8) {
      if (!single.onImage || event.timeStamp - start.timeStamp > 300) return;
      if (last && last.pointerType === event.pointerType && event.timeStamp - last.timeStamp <= 330
        && Math.hypot(event.clientX - last.clientX, event.clientY - last.clientY) <= 28) {
        this._toggleZoom(event);
      } else this._lastTap = event;
      return;
    }
    this._maskDown = false;
    if (this._zoom > 1 || this._items.length < 2) return;
    const before = this._index;
    let offset = parseFloat(this._image.style.translate) || 0;
    this._image.style.translate = '';
    if (axis !== 'y' && Math.abs(dx) > Math.abs(dy) * 1.25
      && Math.abs(dx) >= clamp(this._stage.clientWidth * .15, 40, 80)) {
      this.navigate(dx < 0 ? 1 : -1);
      if (this._index !== before) offset = -Math.sign(dx) * this._stage.clientWidth;
    }
    if (offset && this._open && !this._host.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this._slide = this._image.animate([{ translate: `${offset}px` }, { translate: '0px' }], { duration: 180, easing: 'ease-out' });
    }
  }

  private _toggleZoom(event: PointerEvent): void {
    const initial = this._options.initialZoom;
    if (initial === 5 || this._zoom > 1 && this._zoom !== initial) {
      this._zoom = initial === 5 && this._zoom === 5 ? 1 : initial;
      this._x = this._y = 0;
    } else {
      const rect = this._image!.getBoundingClientRect();
      const next = Math.min(5, Math.max(2, initial * 2));
      const factor = 1 - next / this._zoom;
      this._x += (event.clientX - rect.left - rect.width / 2) * factor;
      this._y += (event.clientY - rect.top - rect.height / 2) * factor;
      this._zoom = next;
    }
    this._transform();
  }

  private _endGesture(): void {
    this._slide?.cancel();
    this._slide = null;
    if (this._image) this._image.style.translate = '';
    this._single = this._lastTap = null;
    this._pinch = null;
    this._maskDown = false;
    for (const id of this._pointers.keys()) {
      if (this._stage.hasPointerCapture(id)) this._stage.releasePointerCapture(id);
    }
    this._pointers.clear();
    this.dialog.classList.remove('dragging');
  }
}
export function normalizePreviewItems(value: unknown): HYImagePreviewItem[] { return Array.isArray(value) ? value.flatMap(item => typeof item === 'string' && item ? [{ src: item }] : item && typeof item.src === 'string' && item.src ? [{ src: item.src, ...(typeof item.alt === 'string' ? { alt: item.alt } : {}), ...(typeof item.caption === 'string' ? { caption: item.caption } : {}) }] : []) : []; }
function clamp(value: number, min: number, max: number): number { return Math.max(min, Math.min(max, value)); }

function constrainPan(value: number, size: number, stage: number): number {
  const limit = (size + stage) / 2 - Math.min(44, size, stage);
  return clamp(value, -limit, limit);
}
