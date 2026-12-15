import { HYModal, topModal } from './internal/modal.js';
import { dragTargetAllowed, HY_DRAG_CANCEL, HYPointerDrag } from './internal/pointer-drag.js';
import { boundedMilliseconds, finiteNumber } from './internal/numbers.js';
import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYBottomPanelSnapDetail {
  readonly index: number;
  readonly previousIndex: number;
  readonly height: number;
  readonly source: 'drag' | 'keyboard';
}

const defaultPoints = [240, 440, 640];
const resizeAttributes = ['snap-index', 'resize-disabled', 'min-height', 'initial-height', 'height', 'max-height', 'drag-to-close', 'close-threshold', 'drag-header', 'magnetic', 'content-draggable'];
type Resize = { move(y: number): void; end(y: number, cancelled: boolean): void };

/** Modal bottom panel with a dedicated resize handle and independently scrolling content. */
export class HYBottomPanel extends HYModal {
  private readonly _surface: HTMLDialogElement;
  private readonly _body: HTMLElement;
  private readonly _chrome: HTMLElement[];
  private readonly _layoutObserver = new ResizeObserver(() => this._measureLayout());
  private _layoutMinimum = 0;
  private _touch: { origin: Touch; resize?: Resize } | undefined;
  private _freeHeight: number | undefined;
  private _dragHeight: number | undefined;
  private readonly _handle = document.createElement('div');
  private readonly _resizeDrag = new HYPointerDrag();
  private _points = [...defaultPoints];
  private _activeInitialHeight = 0;
  private _listeners: AbortController | undefined;
  private _stopResizeLocale: (() => void) | undefined;

  static override get observedAttributes(): string[] {
    return [...new Set([...super.observedAttributes, ...resizeAttributes, 'resize-label', 'non-modal'])];
  }

  constructor() {
    super();
    const root = this.shadowRoot!;
    this._surface = root.querySelector('dialog')!;
    this._body = root.querySelector('[part="body"]')!;
    const style = document.createElement('style');
    style.textContent = `
      :host dialog, :host([centered="false"]) dialog { position: fixed; inset: auto 0 var(--_hy-bottom-panel-viewport-offset, 0px); margin: 0 auto; width: min(100%, var(--_hy-modal-width, var(--hy-bottom-panel-max-width, 560px))); max-width: 100%; height: var(--_hy-bottom-panel-height); max-height: calc(100vh - 16px); max-height: calc(100dvh - 16px); border-radius: var(--hy-bottom-panel-radius, var(--hy-radius-xl, 12px)) var(--hy-bottom-panel-radius, var(--hy-radius-xl, 12px)) 0 0; transform: translateY(var(--_hy-bottom-panel-offset, 0px)); transition: height var(--hy-bottom-panel-duration, 180ms) ease, transform var(--hy-bottom-panel-duration, 180ms) ease; }
      :host([non-modal]) dialog { z-index: var(--hy-bottom-panel-z-index, 10); }
      :host dialog[open] { animation: hy-bottom-panel-enter var(--hy-bottom-panel-duration, 180ms) ease-out; }
      :host(:not([open])) dialog[open] { pointer-events: none; }
      :host dialog[data-resizing] { transition: none; user-select: none; }
      @keyframes hy-bottom-panel-enter { from { transform: translateY(100%); } to { transform: none; } }
      .resize-handle { display: grid; place-items: center; flex: 0 0 auto; min-block-size: var(--hy-bottom-panel-handle-height, 24px); touch-action: none; user-select: none; cursor: ns-resize; }
      .resize-handle::after { content: ""; inline-size: 44px; block-size: 4px; border-radius: 999px; background: var(--hy-bottom-panel-handle-color, var(--hy-border-strong-color, #484b84)); }
      .resize-handle[aria-disabled="true"] { cursor: default; }
      :host([drag-header]:not([resize-disabled])) [part="header"] { touch-action: none; cursor: ns-resize; user-select: none; }
      :host([round="false"]) dialog { border-radius: 0; }
      :host([hide-handle][resize-disabled]) .resize-handle { display: none; }
      .resize-handle:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
      [part="header"] { min-height: var(--hy-mobile-target-size, 44px); padding: 0 var(--hy-space-2, 4px) 0 var(--hy-space-8, 16px); }
      [part="close-button"] { min-width: var(--hy-mobile-target-size, 44px); min-height: var(--hy-mobile-target-size, 44px); }
      [part="body"] { overscroll-behavior-y: contain; padding-block-start: var(--hy-space-5, 10px); padding-block-end: max(var(--hy-space-7, 14px), var(--hy-safe-area-bottom, env(safe-area-inset-bottom, 0px))); }
      [part="footer"] { padding-block-end: max(var(--hy-space-6, 12px), var(--hy-safe-area-bottom, env(safe-area-inset-bottom, 0px))); }
      :host dialog[data-overflow] { overflow-y: auto; overscroll-behavior-y: contain; }
      :host dialog[data-overflow] .resize-handle, :host([drag-header]) dialog[data-overflow] [part="header"] { touch-action: pan-y; cursor: auto; }
      dialog[data-overflow] [part="body"] { flex: none; overflow: visible; }
      @media (prefers-reduced-motion: reduce) { :host dialog[open] { animation: none; transition: none; } }
    `;
    this._handle.className = 'resize-handle'; this._handle.part.add('handle');
    this._handle.setAttribute('role', 'slider');
    this._handle.setAttribute('aria-orientation', 'vertical');
    this._handle.addEventListener('pointerdown', this._beginResize);
    this._body.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch' && this._canDragContent(event)) this._beginResize(event);
    });
    this._body.addEventListener('touchstart', event => {
      if (event.touches.length !== 1) { this._cancelResize(); return; }
      if (this._canDragContent(event)) this._touch = { origin: event.touches[0]! };
    }, { passive: true });
    this._body.addEventListener('touchmove', this._moveContent, { passive: false });
    for (const name of ['touchend', 'touchcancel'] as const) {
      this._body.addEventListener(name, event => {
        const gesture = this._touch;
        if (!gesture) return;
        const touch = [...event.changedTouches].find(touch => touch.identifier === gesture.origin.identifier);
        if (!touch) return;
        this._touch = undefined;
        gesture.resize?.end(touch.clientY, name === 'touchcancel' || event.touches.length > 0 || !this._canInteract);
      });
    }
    const header = root.querySelector('header')!;
    this._chrome = [this._handle, header, root.querySelector('footer')!];
    this.addEventListener('modal-open', event => {
      if (event.target === this) this._measureLayout(true);
    });
    header.addEventListener('pointerdown', event => {
      if (this.dragHeader && !this.draggable && dragTargetAllowed(event, header)) this._beginResize(event);
    });
    this._handle.addEventListener('keydown', this._keydown);
    this._surface.addEventListener('cancel', event => {
      if (!this._surface.hasAttribute('data-resizing')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this._cancelResize();
    }, { capture: true });
    this._surface.prepend(this._handle);
    root.append(style);
  }

  override connectedCallback(): void {
    upgradeProperties(this, 'snapPoints', 'snapIndex', 'resizeDisabled', 'height', 'minHeight', 'maxHeight',
      'initialHeight', 'dragToClose', 'dragHeader', 'magnetic', 'contentDraggable', 'closeThreshold', 'closeAnimated', 'closeDuration', 'nonModal', 'open');
    this._stopResizeLocale = watchLocale(this, () => this._sync());
    this._listeners = new AbortController();
    for (const node of this._chrome) this._layoutObserver.observe(node, { box: 'border-box' });
    const view = this.ownerDocument.defaultView;
    const resize = () => { this._cancelResize(); this._syncViewport(); this._sync(); };
    // A second touch may start outside the body, including on the resize handle.
    view?.addEventListener('touchstart', event => {
      if (this._touch && event.touches.length > 1) this._cancelResize();
    }, { capture: true, passive: true, signal: this._listeners.signal });
    view?.addEventListener('blur', () => this._cancelResize(), { signal: this._listeners.signal });
    view?.addEventListener('resize', resize, { signal: this._listeners.signal });
    view?.visualViewport?.addEventListener('resize', resize, { signal: this._listeners.signal });
    view?.visualViewport?.addEventListener('scroll', this._syncViewport, { signal: this._listeners.signal });
    this._syncViewport();
    this.ownerDocument.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !this._surface.hasAttribute('data-resizing')) return;
      event.preventDefault();
      event.stopPropagation();
      this._cancelResize();
    }, { capture: true, signal: this._listeners.signal });
    if (this.open) this._resetOpeningHeight();
    this._sync();
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    this._layoutObserver.disconnect();
    this._cancelResize(); this._listeners?.abort(); this._listeners = undefined;
    this._stopResizeLocale?.(); this._stopResizeLocale = undefined;
    super.disconnectedCallback();
  }

  override attributeChangedCallback(name: string, before: string | null, value: string | null): void {
    if (before === value) return;
    if (name === 'open' || name === 'non-modal' || resizeAttributes.includes(name)) this._cancelResize();
    if (name === 'snap-index' || name === 'magnetic' || name === 'height') this._freeHeight = undefined;
    if (name === 'open' && value !== null) this._resetOpeningHeight();
    this._sync();
    super.attributeChangedCallback(name, before, value);
  }

  get nonModal(): boolean { return this.hasAttribute('non-modal'); }
  set nonModal(value: boolean) { this.toggleAttribute('non-modal', value); }
  protected override get _modalPresentation(): boolean { return !this.nonModal; }

  private get _canInteract(): boolean {
    const top = topModal(this.ownerDocument);
    return this.nonModal ? !top : top === this;
  }

  private _syncViewport = (): void => {
    const view = this.ownerDocument.defaultView;
    const viewport = view?.visualViewport;
    const offset = view && viewport && viewport.scale === 1
      ? Math.max(0, view.innerHeight - viewport.height - viewport.offsetTop) : 0;
    this._surface.style.setProperty('--_hy-bottom-panel-viewport-offset', `${offset}px`);
  };

  get snapPoints(): readonly number[] { return [...this._points]; }
  set snapPoints(points: readonly number[]) {
    const normalized = [...new Set(points.filter(Number.isFinite).map(Math.round).filter(point => point > 0))].sort((a, b) => a - b);
    this._cancelResize();
    this._freeHeight = undefined;
    this._points = normalized.length ? normalized : [...defaultPoints];
    this._sync();
  }

  get snapIndex(): number {
    return Math.max(0, Math.min(this._heights().length - 1, Math.trunc(finiteNumber(this.getAttribute('snap-index'), 0))));
  }
  set snapIndex(value: number) {
    if (String(value) === this.getAttribute('snap-index') && this._freeHeight !== undefined) {
      this._cancelResize(); this._freeHeight = undefined; this._sync();
    } else this.setAttribute('snap-index', String(value));
  }
  get resizeDisabled(): boolean { return this.hasAttribute('resize-disabled'); }
  set resizeDisabled(disabled: boolean) { this.toggleAttribute('resize-disabled', Boolean(disabled)); }

  get minHeight(): number { return Math.max(0, finiteNumber(this.getAttribute('min-height'), 0)); }
  set minHeight(value: number) { this.setAttribute('min-height', String(value)); }
  get initialHeight(): number { return Math.max(0, finiteNumber(this.getAttribute('initial-height'), 0)); }
  set initialHeight(value: number) { this.setAttribute('initial-height', String(value)); }
  get dragToClose(): boolean { return this.getAttribute('drag-to-close') !== 'false'; }
  set dragToClose(value: boolean) { this.setAttribute('drag-to-close', String(Boolean(value))); }
  get dragHeader(): boolean { return this.hasAttribute('drag-header'); }
  set dragHeader(value: boolean) { this.toggleAttribute('drag-header', Boolean(value)); }
  get contentDraggable(): boolean { return this.hasAttribute('content-draggable'); }
  set contentDraggable(value: boolean) { this.toggleAttribute('content-draggable', Boolean(value)); }
  get magnetic(): boolean { return this.getAttribute('magnetic') !== 'false'; }
  set magnetic(value: boolean) { this.setAttribute('magnetic', String(Boolean(value))); }
  get currentHeight(): number {
    if (this._dragHeight !== undefined) return this._dragHeight;
    const heights = this._heights();
    return this._freeHeight === undefined ? heights[this.snapIndex]! : Math.max(heights[0]!, Math.min(heights.at(-1)!, this._freeHeight));
  }
  get closeThreshold(): number { return Math.max(0, finiteNumber(this.getAttribute('close-threshold'), 64)); }
  set closeThreshold(value: number) { this.setAttribute('close-threshold', String(value)); }
  get closeAnimated(): boolean { return this.getAttribute('close-animated') !== 'false'; }
  set closeAnimated(value: boolean) { this.setAttribute('close-animated', String(Boolean(value))); }
  get closeDuration(): number {
    if (this.hasAttribute('close-duration')) return boundedMilliseconds(this.getAttribute('close-duration'), 180);
    const style = getComputedStyle(this);
    return boundedMilliseconds(style.getPropertyValue('--hy-bottom-panel-close-duration').trim()
      || style.getPropertyValue('--hy-bottom-panel-duration').trim(), 180);
  }
  set closeDuration(value: number) { this.setAttribute('close-duration', String(value)); }

  protected override _syncPanelHeight(_dialog: HTMLDialogElement): void {
    // The same effective heights drive snapping, dragging and CSS layout.
  }

  protected override _animateClose(dialog: HTMLDialogElement): Animation | undefined {
    if (!this.closeAnimated || this.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const duration = this.closeDuration;
    if (duration > 0) return dialog.animate(
      [{ transform: getComputedStyle(dialog).transform }, { transform: 'translateY(100%)' }],
      { duration, easing: 'ease-in', fill: 'forwards' },
    );
  }

  // Include the frame and space for a line of body content. Long titles, slotted
  // footers and safe-area padding can change after the dialog has opened.
  private _measureLayout(opening = false): void {
    if (!this._surface.open || !this.open) return;
    const body = getComputedStyle(this._body);
    const frame = getComputedStyle(this._surface);
    const height = Math.ceil(this._chrome.reduce((sum, node) => sum + node.getBoundingClientRect().height, 0)
      + parseFloat(body.paddingTop) + parseFloat(body.paddingBottom) + (parseFloat(body.lineHeight) || 0)
      + parseFloat(frame.borderTopWidth) + parseFloat(frame.borderBottomWidth));
    if (height === this._layoutMinimum) return;
    this._cancelResize();
    const previous = this.currentHeight;
    this._layoutMinimum = height;
    if (opening) this._resetOpeningHeight();
    else if (this._freeHeight === undefined) {
      // Raising the minimum can merge several snap points into one.
      const index = this._heights().indexOf(previous);
      if (index >= 0 && index !== this.snapIndex) this.snapIndex = index;
    }
    this._sync();
  }

  private _heightLimits(): { minimum: number; maximum: number } {
    const view = this.ownerDocument.defaultView;
    const viewport = view ? Math.min(view.innerHeight, view.visualViewport?.height ?? Infinity) : Infinity;
    const maximum = Math.min(this.maxHeight || Infinity, Math.max(1, viewport - 16));
    return { minimum: Math.min(maximum, Math.max(this.minHeight || 96, this._layoutMinimum)), maximum };
  }

  private _heights(): number[] {
    const { minimum, maximum } = this._heightLimits();
    const points = [...this._points];
    if (this.minHeight) points.push(minimum);
    if (this.maxHeight) points.push(maximum);
    const opening = (this.open ? this._activeInitialHeight : this.initialHeight) || this.height;
    if (opening) points.push(opening);
    return [...new Set(points.map(point => Math.min(maximum, Math.max(minimum, point))))].sort((a, b) => a - b);
  }

  private _resetOpeningHeight(): void {
    this._freeHeight = undefined;
    this._activeInitialHeight = this.initialHeight;
    const opening = this._activeInitialHeight || this.height;
    if (!opening) return;
    const { minimum, maximum } = this._heightLimits();
    this.snapIndex = this._heights().indexOf(Math.min(maximum, Math.max(minimum, opening)));
  }

  private _paint(height: number): void {
    this._surface.style.setProperty('--_hy-bottom-panel-height', `${height}px`);
  }

  private _sync(): void {
    this._surface.toggleAttribute('data-overflow', this._layoutMinimum > this._heightLimits().maximum);
    const heights = this._heights();
    const index = this.snapIndex;
    const height = this.currentHeight;
    const disabled = this.resizeDisabled || (heights.length < 2 && !this.dragToClose);
    if (this._dragHeight === undefined && (this.open || !this._surface.open)) {
      this._paint(height);
      this._surface.style.removeProperty('--_hy-bottom-panel-offset');
    }
    this._handle.tabIndex = disabled ? -1 : 0;
    this._handle.setAttribute('aria-disabled', String(disabled));
    this._handle.setAttribute('aria-label', this.getAttribute('resize-label') ?? hyText(this, 'Panel height'));
    this._handle.setAttribute('aria-valuemin', String(this.magnetic ? 1 : heights[0]));
    this._handle.setAttribute('aria-valuemax', String(this.magnetic ? heights.length : heights.at(-1)));
    this._handle.setAttribute('aria-valuenow', String(this.magnetic ? index + 1 : height));
    this._handle.setAttribute('aria-valuetext', hyText(this, '{0} pixels', Math.round(height)));
  }

  private _change(index: number, source: HYBottomPanelSnapDetail['source'], freeHeight?: number): void {
    const previousIndex = this.snapIndex;
    const previousHeight = this.currentHeight;
    if (index !== previousIndex) this.snapIndex = index;
    this._freeHeight = freeHeight;
    this._sync();
    if (index === previousIndex && previousHeight === this.currentHeight) return;
    const detail: HYBottomPanelSnapDetail = { index, previousIndex, height: this.currentHeight, source };
    this.dispatchEvent(new CustomEvent('snap-change', { detail, bubbles: true, composed: true }));
  }

  private _cancelResize(): void {
    this._resizeDrag.cancel();
    const touch = this._touch;
    this._touch = undefined;
    touch?.resize?.end(touch.origin.clientY, true);
  }

  private _canDragContent(event: Event): boolean {
    if (!this.contentDraggable || !this.open || !this._canInteract || this.resizeDisabled || this._surface.hasAttribute('data-overflow') || this._body.scrollTop > 0 || event.defaultPrevented ||
        !dragTargetAllowed(event, this._body, '', HY_DRAG_CANCEL + ',[data-no-panel-drag],[role=slider],hy-pull-refresh,hy-wheel-picker')) return false;
    for (const node of event.composedPath()) {
      if (node === this._body) break;
      if (node instanceof HTMLElement && node.scrollHeight > node.clientHeight + 1 &&
          /^(auto|scroll)$/.test(getComputedStyle(node).overflowY)) return false;
    }
    return true;
  }

  private _canClaim(dx: number, dy: number): boolean {
    if (Math.abs(dy) <= Math.abs(dx) || this._body.scrollTop > 0) return false;
    const heights = this._heights();
    return dy < 0 ? this.currentHeight < heights.at(-1)! : this.dragToClose || this.currentHeight > heights[0]!;
  }

  // Keep native scrolling at full height. Claim only a vertical, cancelable touch from the top.
  private _moveContent = (event: TouchEvent): void => {
    const gesture = this._touch;
    if (!gesture) return;
    const touch = event.touches[0];
    if (!event.cancelable || event.defaultPrevented || event.touches.length !== 1 || touch?.identifier !== gesture.origin.identifier || !this._canInteract) {
      this._cancelResize(); return;
    }
    if (!gesture.resize) {
      const dx = touch.clientX - gesture.origin.clientX, dy = touch.clientY - gesture.origin.clientY;
      if (Math.hypot(dx, dy) < 5) return;
      if (!this._canClaim(dx, dy)) { this._touch = undefined; return; }
      gesture.resize = this._startResize(gesture.origin.clientY);
    }
    event.preventDefault();
    gesture.resize.move(touch.clientY);
  };

  private _beginResize = (origin: PointerEvent): void => {
    if (origin.defaultPrevented || !this.open || !this._canInteract || this.resizeDisabled || this._touch ||
        origin.pointerType === 'touch' && this._surface.hasAttribute('data-overflow')) return;
    const target = origin.currentTarget as HTMLElement;
    let resize: Resize | undefined;
    this._resizeDrag.start(origin, target, {
      cancelOnMultiTouch: true,
      start: () => this.open && !this.resizeDisabled && (this._heights().length > 1 || this.dragToClose),
      move: event => {
        if (!resize && target === this._body && !this._canClaim(event.clientX - origin.clientX, event.clientY - origin.clientY)) {
          this._resizeDrag.cancel(); return;
        }
        resize ??= this._startResize(origin.clientY);
        resize.move(event.clientY);
      },
      end: (event, cancelled) => resize?.end(event.clientY, cancelled),
    }, 5);
  };

  private _startResize(originY: number): Resize {
    const heights = this._heights();
    const initial = this._surface.getBoundingClientRect().height;
    const minimum = heights[0]!;
    const paintDrag = (y: number) => {
      const requested = initial + originY - y;
      const height = Math.max(minimum, Math.min(heights.at(-1)!, requested));
      this._dragHeight = height;
      this._paint(height);
      const offset = this.dragToClose ? Math.max(0, minimum - requested) : 0;
      this._surface.style.setProperty('--_hy-bottom-panel-offset', `${offset}px`);
      return { height, offset };
    };
    this._surface.getAnimations().find(animation =>
      'animationName' in animation && animation.animationName === 'hy-bottom-panel-enter')?.cancel();
    this._surface.setAttribute('data-resizing', '');
    return {
      move: y => {
        const detail = paintDrag(y);
        this.dispatchEvent(new CustomEvent('height-change', { detail, bubbles: true, composed: true }));
      },
      end: (y, cancelled) => {
        const position = !cancelled && this.open ? paintDrag(y) : undefined;
        this._dragHeight = undefined;
        this._surface.removeAttribute('data-resizing');
        if (!position) { this._sync(); return; }
        if (position.offset > 0 && position.offset >= this.closeThreshold) {
          this._requestAction('drag');
          if (this.open) this._sync();
          return;
        }
        let nearest = this.snapIndex;
        for (const [index, point] of heights.entries()) {
          if (Math.abs(point - position.height) < Math.abs(heights[nearest]! - position.height)) nearest = index;
        }
        this._change(nearest, 'drag', this.magnetic ? undefined : position.height);
      },
    };
  }

  private _keydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || !this.open || this.resizeDisabled || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const heights = this._heights();
    const last = heights.length - 1;
    const current = this.currentHeight;
    const next = heights.findIndex(height => height > current);
    const atOrAbove = heights.findIndex(height => height >= current);
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? last
      : event.key === 'ArrowUp' || event.key === 'ArrowRight' ? (next < 0 ? last : next)
        : event.key === 'ArrowDown' || event.key === 'ArrowLeft' ? (atOrAbove < 0 ? last : atOrAbove - 1) : null;
    if (index === null) return;
    event.preventDefault();
    this._change(Math.max(0, Math.min(last, index)), 'keyboard');
  };
}

export function defineBottomPanelComponents(): void {
  if (!customElements.get('hy-bottom-panel')) customElements.define('hy-bottom-panel', HYBottomPanel);
}
