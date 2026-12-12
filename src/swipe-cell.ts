import { hyText, watchLocale } from './internal/locale.js';
import { dragTargetAllowed, HYPointerDrag } from './internal/pointer-drag.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYSwipeCellChangeDetail { readonly open: boolean; }

/** A list row with trailing actions that can be revealed with touch or a button. */
export class HYSwipeCell extends HTMLElement {
  private readonly _track: HTMLElement;
  private readonly _actions: HTMLElement;
  private readonly _toggle: HTMLButtonElement;
  private readonly _slot: HTMLSlotElement;
  private readonly _drag = new HYPointerDrag();
  private readonly _resize = new ResizeObserver(() => this._position(this.open ? this._width() : 0));
  private _outside: AbortController | undefined;
  private _stopLocale: (() => void) | undefined;
  private _suppressClick = false;

  static get observedAttributes(): string[] { return ['open', 'disabled', 'actions-label']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; position: relative; overflow: hidden; isolation: isolate; }
        .track { display: flex; align-items: stretch; position: relative; z-index: 1; background: var(--hy-swipe-cell-bg-color, var(--hy-surface-elevated-color, #181a40)); touch-action: pan-y; touch-action: pan-y pinch-zoom; transform: translateX(var(--_swipe-cell-offset, 0px)); transition: transform var(--hy-swipe-cell-duration, 180ms) ease; }
        .track[data-dragging] { transition: none; user-select: none; }
        .content { min-inline-size: 0; flex: 1 1 auto; }
        .actions { display: flex; position: absolute; inset-block: 0; inset-inline-end: 0; max-inline-size: 80%; align-items: stretch; overflow-x: auto; visibility: hidden; }
        .track[data-dragging] + .actions, .actions[data-open] { visibility: visible; }
        .toggle { flex: 0 0 var(--hy-mobile-target-size, 44px); min-block-size: var(--hy-mobile-target-size, 44px); border: 0; border-block-end: 1px solid var(--hy-border-color, #343765); color: var(--hy-secondary-text-color, #a9add4); background: transparent; font: var(--hy-font-size-xl, 20px) var(--hy-font-family, system-ui, sans-serif); cursor: pointer; }
        .toggle:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
        [hidden] { display: none; }
        @media (prefers-reduced-motion: reduce) { .track { transition: none; } }
      </style>
      <div class="track" part="track">
        <div class="content" part="content"><slot></slot></div>
        <button type="button" part="toggle" class="toggle" aria-controls="actions" aria-expanded="false">⋯</button>
      </div>
      <div class="actions" part="actions" id="actions" inert><slot name="actions"></slot></div>`;
    this._track = root.querySelector('.track')!;
    this._actions = root.querySelector('.actions')!;
    this._slot = root.querySelector('slot[name="actions"]')!;
    this._toggle = root.querySelector('button')!;
    this._slot.addEventListener('slotchange', () => this._sync());
    this._toggle.addEventListener('click', () => this._change(!this.open));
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
        event.preventDefault(); this._change(false); this._toggle.focus({ preventScroll: true });
      }
    });
  }

  connectedCallback(): void {
    upgradeProperties(this, 'open', 'disabled');
    this._stopLocale = watchLocale(this, () => this._sync());
    this._resize.observe(this._actions);
    this._sync();
  }
  disconnectedCallback(): void {
    this._drag.cancel(); this._resize.disconnect(); this._outside?.abort(); this._outside = undefined;
    this._stopLocale?.(); this._stopLocale = undefined;
  }
  attributeChangedCallback(): void { this._drag.cancel(); this._sync(); }

  get open(): boolean { return this.hasAttribute('open') && !this.disabled; }
  set open(value: boolean) { this.toggleAttribute('open', Boolean(value)); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }

  private _width(): number { return this._actions.offsetWidth; }
  private _direction(): number { return getComputedStyle(this).direction === 'rtl' ? 1 : -1; }

  private _position(distance: number): void {
    if (!this.isConnected) return;
    this._track.style.setProperty('--_swipe-cell-offset', `${distance * this._direction()}px`);
  }

  private _sync(): void {
    const actions = this._slot.assignedElements().length > 0;
    const active = this.open && actions;
    this._toggle.hidden = !actions;
    this._toggle.disabled = this.disabled;
    this._toggle.setAttribute('aria-label', this.getAttribute('actions-label') ?? hyText(this, 'Actions'));
    this._toggle.setAttribute('aria-expanded', String(active));
    this._actions.inert = !active;
    this._actions.toggleAttribute('data-open', active);
    this._actions.setAttribute('aria-hidden', String(!active));
    this._actions.toggleAttribute('hidden', !actions);
    this._position(active ? this._width() : 0);
    this._outside?.abort(); this._outside = undefined;
    if (!active || !this.isConnected) return;
    this._outside = new AbortController();
    this.ownerDocument.addEventListener('pointerdown', event => {
      if (!event.composedPath().includes(this)) this._change(false);
    }, { capture: true, signal: this._outside.signal });
  }

  private _change(open: boolean): void {
    if (this.disabled || this.open === open) return;
    this.open = open;
    const detail: HYSwipeCellChangeDetail = { open };
    this.dispatchEvent(new CustomEvent('open-change', { detail, bubbles: true, composed: true }));
  }

  private _begin = (origin: PointerEvent): void => {
    this._suppressClick = false;
    if (origin.defaultPrevented || this.disabled || !this._width() ||
        !dragTargetAllowed(origin, this, '', '[data-no-swipe],input,textarea,select,[contenteditable],.toggle')) return;
    const width = this._width();
    const direction = this._direction();
    const initial = this.open ? width : 0;
    let dragged = false;
    const distance = (event: PointerEvent) => initial + (event.clientX - origin.clientX) * direction;
    this._drag.start(origin, this._track, {
      start: () => !this.disabled,
      move: event => {
        if (!dragged && Math.abs(event.clientY - origin.clientY) > Math.abs(event.clientX - origin.clientX)) {
          this._drag.cancel(); return;
        }
        dragged = true; this._suppressClick = true;
        this._track.toggleAttribute('data-dragging', true);
        this._position(Math.max(0, Math.min(width, distance(event))));
      },
      end: (event, cancelled) => {
        this._track.removeAttribute('data-dragging');
        if (dragged && !cancelled) this._change(distance(event) > width / 2);
        this._position(this.open ? this._width() : 0);
      },
    }, 8);
  };
}

export function defineSwipeCellComponents(): void {
  if (!customElements.get('hy-swipe-cell')) customElements.define('hy-swipe-cell', HYSwipeCell);
}
