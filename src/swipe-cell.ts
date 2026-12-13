import { hyText, watchLocale } from './internal/locale.js';
import { finiteNumber } from './internal/numbers.js';
import { dragTargetAllowed, dragViewportGeometry, HYPointerDrag } from './internal/pointer-drag.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYSwipeCellChangeDetail { readonly open: boolean; readonly side: 'start' | 'end'; }

/** A list row with leading and trailing actions that can be revealed with touch or a button. */
export class HYSwipeCell extends HTMLElement {
  private readonly _slide: HTMLElement;
  private readonly _hint: HTMLElement;
  private readonly _track: HTMLElement;
  private readonly _actions: HTMLElement;
  private readonly _leading: HTMLElement;
  private readonly _startToggle: HTMLButtonElement;
  private readonly _toggle: HTMLButtonElement;
  private readonly _slot: HTMLSlotElement;
  private readonly _contentSlot: HTMLSlotElement;
  private readonly _drag = new HYPointerDrag();
  private readonly _resize = new ResizeObserver(() => {
    if (!this._slide.hasAttribute('data-dragging')) this._position(this._offset());
  });
  private _outside: AbortController | undefined;
  private _stopLocale: (() => void) | undefined;
  private _suppressClick = false;
  private _beforeDelete: (() => boolean | Promise<boolean>) | undefined;
  private _deleteSession: object | undefined;

  static get observedAttributes(): string[] { return ['row-key', 'open', 'side', 'disabled', 'actions-label', 'start-label', 'swipe-to-delete', 'delete-threshold', 'threshold', 'close-on-outside', 'start-width', 'end-width', 'hidden']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; position: relative; overflow: hidden; overflow: clip; isolation: isolate; }
        .slide { position: relative; transform: translateX(var(--_swipe-cell-offset, 0px)); transition: transform var(--hy-swipe-cell-duration, 180ms) ease; }
        .slide[data-dragging] { transition: none; user-select: none; }
        .track { display: flex; align-items: stretch; background: var(--hy-swipe-cell-bg-color, var(--hy-surface-elevated-color, #181a40)); touch-action: pan-y; touch-action: pan-y pinch-zoom; }
        .content { min-inline-size: 0; flex: 1 1 auto; }
        .actions, .hint { position: absolute; inset-block: 0; inset-inline-start: 100%; }
        .actions { display: flex; inline-size: max-content; max-inline-size: 80%; align-items: stretch; overflow-x: auto; visibility: hidden; }
        .actions ::slotted(*) { flex: 1 0 auto; }
        #leading { inset-inline: auto 100%; }
        .slide[data-dragging] .actions, .actions[data-open] { visibility: visible; }
        .slide[data-dragging] .actions:has(+ .hint:not([hidden])) { visibility: hidden; }
        .hint { display: grid; place-items: center; inline-size: var(--_reveal); overflow: hidden; white-space: nowrap;
          color: var(--hy-selected-text-color, #fff); background: var(--hy-swipe-cell-delete-bg-color, var(--hy-danger-color, #bc324c));
          font: var(--hy-font-size-sm, 12px)/1.4 var(--hy-font-family, system-ui, sans-serif); pointer-events: none; }
        .slide[data-delete-ready] .hint { font-weight: var(--hy-font-weight-semibold, 600); }
        .toggle { flex: 0 0 var(--hy-mobile-target-size, 44px); min-block-size: var(--hy-mobile-target-size, 44px); border: 0; border-block-end: 1px solid var(--hy-border-color, #343765); color: var(--hy-secondary-text-color, #a9add4); background: transparent; font: var(--hy-font-size-xl, 20px) var(--hy-font-family, system-ui, sans-serif); cursor: pointer; }
        .toggle:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
        :host([hidden]), [hidden] { display: none; }
        @media (prefers-reduced-motion: reduce) { .slide { transition: none; } }
      </style>
      <div class="slide">
        <div class="track" part="track">
          <button type="button" part="start-toggle" class="toggle" aria-controls="leading" aria-expanded="false" hidden>⋯</button>
          <div class="content" part="content"><slot></slot></div>
          <button type="button" part="toggle" class="toggle" aria-controls="actions" aria-expanded="false">⋯</button>
        </div>
        <div class="actions" part="start-actions" id="leading" inert><slot name="start-actions"></slot></div>
        <div class="actions" part="actions" id="actions" inert><slot name="actions"></slot></div>
        <div class="hint" part="delete-hint" aria-hidden="true" hidden></div>
      </div>`;
    this._slide = root.querySelector('.slide')!;
    this._hint = root.querySelector('.hint')!;
    this._track = root.querySelector('.track')!;
    this._actions = root.querySelector('#actions')!;
    this._leading = root.querySelector('#leading')!;
    this._slot = root.querySelector('slot[name="actions"]')!;
    this._contentSlot = root.querySelector('.content slot')!;
    this._toggle = root.querySelector('[part=toggle]')!;
    this._startToggle = root.querySelector('[part=start-toggle]')!;
    root.addEventListener('slotchange', () => { this._cancelDelete(); this._drag.cancel(); this._sync(); });
    this._toggle.addEventListener('click', () => this._change(!this.open || this.side !== 'end', 'end'));
    this._startToggle.addEventListener('click', () => this._change(!this.open || this.side !== 'start', 'start'));
    for (const area of [this._leading, this._actions]) area.addEventListener('click', event => {
      if (this.closeOnAction && !event.defaultPrevented) this._change(false);
    });
    this._track.addEventListener('pointerdown', this._begin);
    this._track.addEventListener('dragstart', event => {
      if (!this.disabled && dragTargetAllowed(event, this, '', '[data-no-swipe],input,textarea,select,[contenteditable]')) event.preventDefault();
    });
    this._track.addEventListener('click', event => {
      if (this._suppressClick && event.detail !== 0) {
        this._suppressClick = false; event.preventDefault(); event.stopImmediatePropagation();
      }
    }, { capture: true });
    this.addEventListener('keydown', event => {
      if (event.key === 'Escape' && this.open && !event.defaultPrevented) {
        event.preventDefault(); this._change(false);
        (this.side === 'start' ? this._startToggle : this._toggle).focus({ preventScroll: true });
      }
    });
  }

  connectedCallback(): void {
    upgradeProperties(this, 'open', 'side', 'disabled', 'swipeToDelete', 'deleteThreshold', 'threshold', 'closeOnAction', 'closeOnOutside',
      'startWidth', 'endWidth', 'beforeDelete', 'rowKey');
    this._stopLocale = watchLocale(this, () => this._sync());
    this._resize.observe(this._actions);
    this._resize.observe(this._leading);
    this._sync();
  }
  disconnectedCallback(): void {
    this._cancelDelete(); this._drag.cancel(); this._resize.disconnect(); this._outside?.abort(); this._outside = undefined;
    this._stopLocale?.(); this._stopLocale = undefined;
  }
  attributeChangedCallback(_name: string, previous: string | null, next: string | null): void {
    if (previous === next) return;
    this._cancelDelete();
    this._drag.cancel();
    this._sync();
  }

  /** Set this to the record ID when recycling a row, even if two rows look identical. */
  get rowKey(): string { return this.getAttribute('row-key') ?? ''; }
  set rowKey(value: string) { this.setAttribute('row-key', value); }
  get open(): boolean { return this.hasAttribute('open') && !this.disabled; }
  set open(value: boolean) { this.toggleAttribute('open', Boolean(value)); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }

  get swipeToDelete(): boolean { return this.hasAttribute('swipe-to-delete'); }
  set swipeToDelete(value: boolean) { this.toggleAttribute('swipe-to-delete', Boolean(value)); }
  get deleteThreshold(): number { return Math.max(1, finiteNumber(this.getAttribute('delete-threshold'), 160)); }
  set deleteThreshold(value: number) { this.setAttribute('delete-threshold', String(value)); }
  get threshold(): number { return Math.min(1, Math.max(0, finiteNumber(this.getAttribute('threshold'), .5))); }
  set threshold(value: number) { this.setAttribute('threshold', String(value)); }
  get side(): 'start' | 'end' { return this.getAttribute('side') === 'start' ? 'start' : 'end'; }
  set side(value: 'start' | 'end') { this.setAttribute('side', value); }
  get closeOnOutside(): boolean { return this.getAttribute('close-on-outside') !== 'false'; }
  set closeOnOutside(value: boolean) { this.setAttribute('close-on-outside', String(Boolean(value))); }
  get closeOnAction(): boolean { return this.hasAttribute('close-on-action'); }
  set closeOnAction(value: boolean) { this.toggleAttribute('close-on-action', Boolean(value)); }
  get startWidth(): number { return Math.max(0, finiteNumber(this.getAttribute('start-width'), 0)); }
  set startWidth(value: number) { this.setAttribute('start-width', String(value)); }
  get endWidth(): number { return Math.max(0, finiteNumber(this.getAttribute('end-width'), 0)); }
  set endWidth(value: number) { this.setAttribute('end-width', String(value)); }
  get beforeDelete(): (() => boolean | Promise<boolean>) | undefined { return this._beforeDelete; }
  set beforeDelete(value: (() => boolean | Promise<boolean>) | undefined) {
    this._cancelDelete();
    this._beforeDelete = value;
    this._sync();
  }

  private _offset(): number { return !this.open ? 0 : this.side === 'start' ? -this._leading.offsetWidth : this._actions.offsetWidth; }
  private _direction(): number { return getComputedStyle(this).direction === 'rtl' ? 1 : -1; }

  private _position(distance: number): void {
    if (!this.isConnected) return;
    this._slide.style.setProperty('--_swipe-cell-offset', `${distance * this._direction()}px`);
  }

  private _sync(): void {
    this._leading.style.inlineSize = this.startWidth ? this.startWidth + 'px' : '';
    this._actions.style.inlineSize = this.endWidth ? this.endWidth + 'px' : '';
    const actions = this._slot.assignedElements().length > 0;
    const active = this.open && this.side === 'end' && actions;
    const leading = this._leading.querySelector('slot')!.assignedElements().length > 0;
    const start = this.open && this.side === 'start' && leading;
    this._startToggle.hidden = !leading;
    this._startToggle.disabled = this.disabled;
    this._startToggle.setAttribute('aria-label', this.getAttribute('start-label') || hyText(this, 'Leading actions'));
    this._startToggle.setAttribute('aria-expanded', String(start));
    this._leading.inert = !start;
    this._leading.toggleAttribute('data-open', start);
    this._leading.setAttribute('aria-hidden', String(!start));
    this._leading.hidden = !leading;
    this._toggle.hidden = !actions;
    this._toggle.disabled = this.disabled;
    this._toggle.setAttribute('aria-label', this.getAttribute('actions-label') ?? hyText(this, 'Actions'));
    this._toggle.setAttribute('aria-expanded', String(active));
    this._actions.inert = !active || Boolean(this._deleteSession);
    this._actions.toggleAttribute('data-open', active);
    this._actions.setAttribute('aria-hidden', String(!active));
    this._actions.toggleAttribute('hidden', !actions);
    this._position(this._offset());
    this._outside?.abort(); this._outside = undefined;
    if ((!active && !start) || !this.closeOnOutside || !this.isConnected) return;
    this._outside = new AbortController();
    this.ownerDocument.addEventListener('pointerdown', event => {
      if (!event.composedPath().includes(this)) this._change(false);
    }, { capture: true, signal: this._outside.signal });
  }

  private _change(open: boolean, side = this.side): void {
    if (this.disabled || this.open === open && (!open || side === this.side)) return;
    const detail: HYSwipeCellChangeDetail = { open, side };
    if (!this.dispatchEvent(new CustomEvent('before-open-change', { detail, bubbles: true, composed: true, cancelable: true }))) return;
    if (this.disabled || !this.isConnected || open && !(side === 'start' ? this._leading : this._actions).querySelector('slot')!.assignedElements().length) return;
    if (open) this.side = side;
    this.open = open;
    this.dispatchEvent(new CustomEvent('open-change', { detail, bubbles: true, composed: true }));
  }

  private _cancelDelete(): void {
    this._deleteSession = undefined;
    this._actions.removeAttribute('aria-busy');
    this._actions.inert = !this.open || this.side !== 'end';
  }

  private async _requestDelete(action: Element | undefined, canDelete: () => boolean): Promise<void> {
    const session = {};
    this._deleteSession = session;
    try {
      if (this.beforeDelete) {
        this._actions.setAttribute('aria-busy', 'true');
        this._actions.inert = true;
        if (!await this.beforeDelete()) return;
      }
      if (this._deleteSession !== session || !canDelete()) return;
      const request = new CustomEvent('delete-request', { bubbles: true, composed: true, cancelable: true });
      if (!this.dispatchEvent(request) || this._deleteSession !== session || !canDelete()) return;
      this._cancelDelete();
      this._change(false);
      if (!this.open && canDelete() && action instanceof HTMLElement) action.click();
    } catch (error) {
      if (this._deleteSession === session) {
        this.dispatchEvent(new CustomEvent('delete-error', { detail: { error }, bubbles: true, composed: true }));
      }
    } finally {
      if (this._deleteSession === session) { this._cancelDelete(); this._sync(); }
    }
  }

  private _begin = (origin: PointerEvent): void => {
    this._suppressClick = false;
    if (origin.defaultPrevented || this.disabled || this._deleteSession ||
        !dragTargetAllowed(origin, this, '', 'hy-swipe-cell,[data-no-swipe],input,textarea,select,[contenteditable],.toggle')) return;
    const width = this._actions.offsetWidth;
    const leading = this._leading.offsetWidth;
    const action = this._slot.assignedElements().find(item => item.matches('[data-swipe-delete]'));
    const rowKey = this.rowKey;
    // For unkeyed rows also reject obvious in-place content changes while a guard is pending.
    // Loading feedback in either action slot is independent of the record.
    const recordText = () => this._contentSlot.assignedNodes().map(node => node.textContent).join('');
    const originalText = !rowKey && this.swipeToDelete ? recordText() : null;
    const sameRow = () => this.rowKey === rowKey && (rowKey !== '' || recordText() === originalText);
    const canDelete = () => this.isConnected && !this.hidden && this.swipeToDelete && !this.disabled &&
      (!action || action.assignedSlot === this._slot && action.hasAttribute('data-swipe-delete') &&
        !action.matches(':disabled, [disabled], [hidden], [aria-disabled="true"]'));
    if (!width && !leading && !canDelete()) return;
    const direction = this._direction();
    const initial = this._offset();
    const { scaleX, width: rowWidth } = dragViewportGeometry(this);
    const threshold = this.deleteThreshold;
    let dragged = false;
    // Only count travel during this gesture. An already-open row has no head start.
    const travel = (event: PointerEvent) => (event.clientX - origin.clientX) * direction / scaleX;
    this._drag.start(origin, this._track, {
      cancelOnMultiTouch: true,
      start: () => !this.disabled,
      move: event => {
        if (!dragged && Math.abs(event.clientY - origin.clientY) > Math.abs(event.clientX - origin.clientX)) {
          this._drag.cancel(); return;
        }
        dragged = true; this._suppressClick = true;
        const delta = travel(event);
        const distance = Math.max(-leading, Math.min(initial + delta, rowWidth));
        const deletable = initial >= 0 && canDelete();
        const ready = deletable && delta >= threshold;
        const reveal = ready || (deletable && distance > width);
        this._slide.toggleAttribute('data-dragging', true);
        this._slide.toggleAttribute('data-delete-ready', ready);
        this._hint.hidden = !reveal;
        if (reveal) {
          this._hint.style.setProperty('--_reveal', distance + 'px');
          const message = hyText(this, ready ? 'Release to delete' : 'Keep swiping');
          if (this._hint.textContent !== message) this._hint.textContent = message;
        }
        this._position(reveal ? distance : Math.min(width, distance));
      },
      end: (event, cancelled) => {
        this._slide.removeAttribute('data-dragging');
        this._slide.removeAttribute('data-delete-ready');
        this._hint.hidden = true;
        if (dragged && !cancelled) {
          const delta = travel(event);
          if (initial >= 0 && canDelete() && delta >= threshold) {
            if (sameRow()) void this._requestDelete(action, () => sameRow() && canDelete());
          } else {
            const distance = initial + delta;
            const limit = (distance < 0 ? leading : width);
            const shown = Math.abs(distance);
            this._change(limit > 0 && shown > 0 && shown >= limit * this.threshold, distance < 0 ? 'start' : 'end');
          }
        }
        this._position(this._offset());
      },
    }, 8);
  };
}

export function defineSwipeCellComponents(): void {
  if (!customElements.get('hy-swipe-cell')) customElements.define('hy-swipe-cell', HYSwipeCell);
}
