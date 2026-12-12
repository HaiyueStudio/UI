import { hyText, watchLocale } from './internal/locale.js';
import { finiteNumber } from './internal/numbers.js';
import { dragTargetAllowed, HYPointerDrag } from './internal/pointer-drag.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYPullRefreshDetail { readonly source: 'pull' | 'button' | 'api'; }
type Pull = { readonly id: number; readonly x: number; readonly y: number; claimed: boolean };

/** Refresh by pulling down from the top of the scroll area or pressing the refresh button. */
export class HYPullRefresh extends HTMLElement {
  private readonly _viewport: HTMLElement;
  private readonly _content: HTMLElement;
  private readonly _status: HTMLElement;
  private readonly _button: HTMLButtonElement;
  private readonly _drag = new HYPointerDrag();
  private _touch: Pull | undefined;
  private _distance = 0;
  private _stopLocale: (() => void) | undefined;

  static get observedAttributes(): string[] {
    return ['refreshing', 'disabled', 'threshold', 'refresh-label', 'pull-text', 'release-text', 'refreshing-text'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; color: var(--hy-text-color, #eef0ff); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
        .toolbar { display: flex; min-block-size: var(--hy-mobile-target-size, 44px); justify-content: space-between; align-items: center; padding-inline: var(--hy-space-5, 10px); gap: var(--hy-space-4, 8px); color: var(--hy-secondary-text-color, #a9add4); background: var(--hy-pull-refresh-bg-color, var(--hy-surface-elevated-color, #181a40)); }
        button { min-block-size: var(--hy-mobile-target-size, 44px); min-inline-size: var(--hy-mobile-target-size, 44px); border: 0; color: var(--hy-accent-color, #8177f2); background: transparent; cursor: pointer; font: inherit; }
        button:disabled { opacity: .5; cursor: default; }
        button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
        .viewport { max-block-size: var(--hy-pull-refresh-max-height, none); overflow: auto; overscroll-behavior-y: contain; }
        .content { transform: translateY(var(--_pull-offset, 0px)); transition: transform var(--hy-pull-refresh-duration, 180ms) ease; }
        .content[data-pulling] { transition: none; user-select: none; }
        @media (prefers-reduced-motion: reduce) { .content { transition: none; } }
      </style>
      <div class="toolbar" part="toolbar"><span role="status" part="status"></span><button type="button" part="refresh"></button></div>
      <div class="viewport" part="viewport"><div class="content" part="content"><slot></slot></div></div>`;
    this._viewport = root.querySelector('.viewport')!;
    this._content = root.querySelector('.content')!;
    this._status = root.querySelector('[role="status"]')!;
    this._button = root.querySelector('button')!;
    this._button.addEventListener('click', () => this._request('button'));
    this._viewport.addEventListener('pointerdown', this._pointerDown);
    this._viewport.addEventListener('touchstart', this._touchStart, { passive: true });
    this._viewport.addEventListener('touchmove', this._touchMove, { passive: false });
    this._viewport.addEventListener('touchend', this._touchEnd, { passive: true });
    this._viewport.addEventListener('touchcancel', this._touchEnd, { passive: true });
  }

  connectedCallback(): void {
    upgradeProperties(this, 'threshold', 'disabled', 'refreshing');
    this._stopLocale = watchLocale(this, () => this._sync());
    this._sync();
  }
  disconnectedCallback(): void {
    this._touch = undefined; this._drag.cancel(); this._paint(0, false);
    this._stopLocale?.(); this._stopLocale = undefined;
  }
  attributeChangedCallback(name: string): void {
    if (name === 'refreshing' || name === 'disabled') {
      this._touch = undefined; this._drag.cancel(); this._paint(0, false);
    }
    this._sync();
  }

  get refreshing(): boolean { return this.hasAttribute('refreshing'); }
  set refreshing(value: boolean) { this.toggleAttribute('refreshing', Boolean(value)); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }
  get threshold(): number { return Math.max(24, Math.min(180, finiteNumber(this.getAttribute('threshold'), 56))); }
  set threshold(value: number) { this.setAttribute('threshold', String(value)); }

  requestRefresh(): boolean { return this._request('api'); }

  private _sync(): void {
    this._syncStatus();
    this._button.textContent = this.getAttribute('refresh-label') ?? hyText(this, 'Refresh');
    this._button.disabled = this.disabled;
    this._button.setAttribute('aria-disabled', String(this.disabled || this.refreshing));
    this._viewport.setAttribute('aria-busy', String(this.refreshing));
  }

  private _syncStatus(): void {
    const status = this.refreshing ? this.getAttribute('refreshing-text') ?? hyText(this, 'Refreshing…')
      : this._distance >= this.threshold ? this.getAttribute('release-text') ?? hyText(this, 'Release to refresh')
      : this.getAttribute('pull-text') ?? hyText(this, 'Pull to refresh');
    if (this._status.textContent !== status) this._status.textContent = status;
  }

  private _request(source: HYPullRefreshDetail['source']): boolean {
    if (this.disabled || this.refreshing) return false;
    this.refreshing = true;
    const detail: HYPullRefreshDetail = { source };
    const accepted = this.dispatchEvent(new CustomEvent('refresh', { detail, bubbles: true, composed: true, cancelable: true }));
    if (!accepted) this.refreshing = false;
    return accepted;
  }

  private _paint(distance: number, pulling: boolean): void {
    this._distance = distance;
    this._content.toggleAttribute('data-pulling', pulling);
    this._content.style.setProperty('--_pull-offset', `${distance}px`);
    this._syncStatus();
  }

  private _canPull(event: Event): boolean {
    if (event.defaultPrevented || this.disabled || this.refreshing ||
        !dragTargetAllowed(event, this, '', '[data-no-pull],input,textarea,select,[contenteditable]')) return false;
    for (const node of event.composedPath()) {
      if (!(node instanceof HTMLElement)) continue;
      const root = node === this.ownerDocument.scrollingElement;
      const scrollable = /^(auto|scroll)$/.test(getComputedStyle(node).overflowY);
      if (root || scrollable && node.scrollHeight > node.clientHeight + 1) return node.scrollTop <= 0;
    }
    return true;
  }

  private _pulled(distance: number): void {
    this._paint(Math.min(this.threshold * 1.45, Math.max(0, distance * .55)), true);
  }

  private _end(cancelled: boolean): void {
    const refresh = !cancelled && this._distance >= this.threshold;
    this._paint(0, false);
    if (refresh) this._request('pull');
  }

  private _pointerDown = (origin: PointerEvent): void => {
    if (origin.pointerType === 'touch' || !this._canPull(origin)) return;
    this._drag.start(origin, this._viewport, {
      start: () => !this.disabled && !this.refreshing,
      move: event => {
        const down = event.clientY - origin.clientY;
        if (this._distance === 0 && down <= Math.abs(event.clientX - origin.clientX)) { this._drag.cancel(); return; }
        this._pulled(down);
      },
      end: (_event, cancelled) => this._end(cancelled),
    }, 8);
  };

  private _touchStart = (event: TouchEvent): void => {
    if (event.touches.length !== 1) { this._touch = undefined; this._end(true); return; }
    if (!this._canPull(event)) return;
    const touch = event.touches[0]!;
    this._touch = { id: touch.identifier, x: touch.clientX, y: touch.clientY, claimed: false };
  };

  private _touchMove = (event: TouchEvent): void => {
    const origin = this._touch;
    if (!origin || event.touches.length !== 1) return;
    const touch = event.touches[0]!;
    if (touch.identifier !== origin.id) return;
    const down = touch.clientY - origin.y;
    const across = Math.abs(touch.clientX - origin.x);
    if (!origin.claimed && Math.max(Math.abs(down), across) < 6) return;
    if (!event.cancelable || !origin.claimed && (down <= across || !this._canPull(event))) {
      this._touch = undefined; this._end(true); return;
    }
    event.preventDefault(); origin.claimed = true;
    this._pulled(down);
  };

  private _touchEnd = (event: TouchEvent): void => {
    if (!this._touch || ![...event.changedTouches].some(touch => touch.identifier === this._touch?.id)) return;
    this._touch = undefined;
    this._end(event.type === 'touchcancel');
  };
}

export function definePullRefreshComponents(): void {
  if (!customElements.get('hy-pull-refresh')) customElements.define('hy-pull-refresh', HYPullRefresh);
}
