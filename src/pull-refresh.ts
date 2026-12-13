import { hyText, watchLocale } from './internal/locale.js';
import { boundedMilliseconds, finiteNumber } from './internal/numbers.js';
import { dragTargetAllowed, dragViewportGeometry, HYPointerDrag } from './internal/pointer-drag.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYPullRefreshDetail { readonly source: 'pull' | 'button' | 'api'; }
type Pull = { readonly id: number; readonly x: number; readonly y: number; readonly controller: AbortController; claimed: boolean };

/** Refresh by pulling down from the top of the scroll area or pressing the refresh button. */
export class HYPullRefresh extends HTMLElement {
  private readonly _viewport: HTMLElement;
  private readonly _content: HTMLElement;
  private readonly _status: HTMLSlotElement;
  private readonly _button: HTMLButtonElement;
  private readonly _drag = new HYPointerDrag();
  private _touch: Pull | undefined;
  private _revision = 0;
  private _distance = 0;
  private _feedbackTimer = 0;
  private _failed = false;
  private _scale = 1;
  private _stopLocale: (() => void) | undefined;

  static get observedAttributes(): string[] {
    return ['refreshing', 'disabled', 'threshold', 'refresh-label', 'pull-text', 'release-text', 'refreshing-text',
      'success-text', 'success-duration', 'error-text', 'error-duration', 'resistance', 'hide-button'];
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
      <div class="toolbar" part="toolbar"><span role="status" part="status"><slot name="pulling"></slot></span><button type="button" part="refresh"></button></div>
      <div class="viewport" part="viewport"><div class="content" part="content"><slot></slot></div></div>`;
    this._viewport = root.querySelector('.viewport')!;
    this._content = root.querySelector('.content')!;
    this._status = root.querySelector('[role="status"] slot')!;
    this._button = root.querySelector('button')!;
    this._button.addEventListener('click', () => this._request('button'));
    this._viewport.addEventListener('pointerdown', this._pointerDown);
    this._viewport.addEventListener('touchstart', this._touchStart, { passive: true });
    this._viewport.addEventListener('touchmove', this._touchMove, { passive: false });
  }

  connectedCallback(): void {
    upgradeProperties(this, 'threshold', 'disabled', 'refreshing', 'resistance', 'successDuration', 'errorDuration');
    this._stopLocale = watchLocale(this, () => this._sync());
    this._sync();
  }
  disconnectedCallback(): void {
    this._clearFeedback();
    this._resetPull();
    this._stopLocale?.(); this._stopLocale = undefined;
  }
  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (before === after) return;
    if (name === 'refreshing' || name === 'disabled' || name === 'success-duration' || name === 'error-duration') this._clearFeedback();
    if (name === 'refreshing' && this.refreshing) this._failed = false;
    if (name === 'refreshing' || name === 'disabled' || name === 'threshold' || name === 'resistance') {
      this._resetPull();
    }
    if (name === 'refreshing' && !this.refreshing && !this.disabled && this.isConnected) {
      const duration = this._failed ? this.errorDuration : this.successDuration;
      if (duration && (this._failed || this.getAttribute('success-text') || this.querySelector(':scope > [slot="success"]'))) {
        this._feedbackTimer = this.ownerDocument.defaultView!.setTimeout(() => {
          this._feedbackTimer = 0; this._syncStatus();
        }, duration);
      }
    }
    this._sync();
  }

  get refreshing(): boolean { return this.hasAttribute('refreshing'); }
  set refreshing(value: boolean) { this.toggleAttribute('refreshing', Boolean(value)); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }
  get threshold(): number { return Math.max(24, Math.min(180, finiteNumber(this.getAttribute('threshold'), 56))); }
  set threshold(value: number) { this.setAttribute('threshold', String(value)); }
  get resistance(): number { return Math.min(1, Math.max(.1, finiteNumber(this.getAttribute('resistance'), .55))); }
  set resistance(value: number) { this.setAttribute('resistance', String(value)); }
  get successDuration(): number { return boundedMilliseconds(this.getAttribute('success-duration'), 800); }
  set successDuration(value: number) { this.setAttribute('success-duration', String(value)); }
  get errorDuration(): number { return boundedMilliseconds(this.getAttribute('error-duration'), 1800); }
  set errorDuration(value: number) { this.setAttribute('error-duration', String(value)); }

  requestRefresh(): boolean { return this._request('api'); }
  finishRefresh(success = true): void {
    if (!this.refreshing) return;
    this._failed = !success;
    this.refreshing = false;
  }

  private _clearFeedback(): void {
    this.ownerDocument.defaultView?.clearTimeout(this._feedbackTimer);
    this._feedbackTimer = 0;
  }

  private _sync(): void {
    this._syncStatus();
    this._button.textContent = this.getAttribute('refresh-label') ?? hyText(this, 'Refresh');
    this._button.disabled = this.disabled;
    this._button.hidden = this.hasAttribute('hide-button');
    this._button.setAttribute('aria-disabled', String(this.disabled || this.refreshing));
    this._viewport.setAttribute('aria-busy', String(this.refreshing));
  }

  private _syncStatus(): void {
    const state = this.refreshing ? 'refreshing' : this._feedbackTimer ? this._failed ? 'error' : 'success'
      : this._distance >= this.threshold ? 'release' : 'pulling';
    const fallback = { refreshing: 'Refreshing…', success: 'Refreshed', error: 'Refresh failed',
      release: 'Release to refresh', pulling: 'Pull to refresh' };
    const status = this.getAttribute((state === 'pulling' ? 'pull' : state) + '-text') ?? hyText(this, fallback[state]);
    if (this._status.name !== state) this._status.name = state;
    if (this._status.textContent !== status) this._status.textContent = status;
  }

  private _request(source: HYPullRefreshDetail['source']): boolean {
    if (this.disabled || this.refreshing) return false;
    this.refreshing = true;
    const detail: HYPullRefreshDetail = { source };
    const accepted = this.dispatchEvent(new CustomEvent('refresh', { detail, bubbles: true, composed: true, cancelable: true }));
    if (!accepted) { this.refreshing = false; this._clearFeedback(); this._syncStatus(); }
    return accepted;
  }

  private _paint(distance: number, pulling: boolean): void {
    const changed = distance !== this._distance;
    this._distance = distance;
    this._content.toggleAttribute('data-pulling', pulling);
    this._content.style.setProperty('--_pull-offset', `${distance}px`);
    this._syncStatus();
    if (changed && this.isConnected) this.dispatchEvent(new CustomEvent('pull-change', {
      detail: { distance, ready: distance >= this.threshold }, bubbles: true, composed: true,
    }));
  }

  private _canPull(event: Event): boolean {
    if (event.defaultPrevented || this.disabled || this.refreshing || this._viewport.scrollTop > 0 ||
        !dragTargetAllowed(event, this, '', '[data-no-pull],input,textarea,select,[contenteditable],hy-wheel-picker,hy-pull-refresh,[role=slider]')) return false;
    let outsideContent = false;
    for (const node of event.composedPath()) {
      if (node === this._viewport) outsideContent = true;
      if (!(node instanceof HTMLElement)) continue;
      if (node === this.ownerDocument.scrollingElement) return node.scrollTop <= 0;
      const scrollable = /^(auto|scroll)$/.test(getComputedStyle(node).overflowY);
      if (scrollable && node.scrollHeight > node.clientHeight + 1) {
        if (node.scrollTop > 0) return false;
        if (outsideContent) return true;
      }
    }
    return true;
  }

  private _pulled(distance: number): void {
    this._clearFeedback();
    this._paint(Math.min(this.threshold * 1.45, Math.max(0, distance / this._scale * this.resistance)), true);
  }

  private _end(cancelled: boolean, travel = 0): void {
    // A coalesced final movement may only arrive with pointerup/touchend.
    const refresh = !cancelled && this._viewport.scrollTop <= 0 && travel / this._scale * this.resistance >= this.threshold;
    const revision = this._revision;
    this._paint(0, false);
    // A pull-change listener can replace, disable or remount this instance.
    if (refresh && this.isConnected && revision === this._revision) this._request('pull');
  }

  private _resetPull(): void {
    this._revision++;
    this._releaseTouch();
    this._drag.cancel();
    this._paint(0, false);
  }

  private _releaseTouch(): void {
    this._touch?.controller.abort();
    this._touch = undefined;
  }

  private _watchTouches = (event: TouchEvent): void => {
    if (event.touches.length > 1) this._resetPull();
  };

  private _cancelTouch = (): void => this._resetPull();

  private _pointerDown = (origin: PointerEvent): void => {
    if (origin.pointerType === 'touch' || !this._canPull(origin)) return;
    this._scale = dragViewportGeometry(this._viewport).scaleY;
    this._drag.start(origin, this._viewport, {
      start: () => { this._revision++; return !this.disabled && !this.refreshing; },
      move: event => {
        const down = event.clientY - origin.clientY;
        if (this._distance === 0 && down <= Math.abs(event.clientX - origin.clientX)) { this._drag.cancel(); return; }
        this._pulled(down);
      },
      end: (event, cancelled) => this._end(cancelled, event.clientY - origin.clientY),
    }, 8);
  };

  private _touchStart = (event: TouchEvent): void => {
    if (event.touches.length !== 1) return;
    if (!this._canPull(event)) return;
    this._scale = dragViewportGeometry(this._viewport).scaleY;
    const touch = event.touches[0]!;
    this._revision++;
    this._releaseTouch();
    const controller = new AbortController();
    this._touch = { id: touch.identifier, x: touch.clientX, y: touch.clientY, controller, claimed: false };
    const options = { passive: true, capture: true, signal: controller.signal };
    this.ownerDocument.addEventListener('touchstart', this._watchTouches, options);
    this.ownerDocument.defaultView?.addEventListener('blur', this._cancelTouch, { signal: controller.signal });
    // The original target keeps receiving touchend even after a list replaces it.
    const target = event.composedPath()[0] ?? this._viewport;
    const finish = (end: Event) => this._touchEnd(end as TouchEvent);
    target.addEventListener('touchend', finish, options);
    target.addEventListener('touchcancel', finish, options);
  };

  private _touchMove = (event: TouchEvent): void => {
    const origin = this._touch;
    if (!origin) return;
    if (event.touches.length !== 1) { this._resetPull(); return; }
    const touch = event.touches[0]!;
    if (touch.identifier !== origin.id) return;
    const down = touch.clientY - origin.y;
    const across = Math.abs(touch.clientX - origin.x);
    if (!origin.claimed && Math.max(Math.abs(down), across) < 6) return;
    if (!event.cancelable || !origin.claimed && (down <= across || !this._canPull(event))) {
      this._resetPull(); return;
    }
    event.preventDefault(); origin.claimed = true;
    this._pulled(down);
  };

  private _touchEnd = (event: TouchEvent): void => {
    const origin = this._touch;
    if (!origin) return;
    const touch = [...event.changedTouches].find(touch => touch.identifier === origin.id);
    if (!touch) return;
    this._releaseTouch();
    const cancelled = !origin.claimed || event.type === 'touchcancel' || event.touches.length > 0
      || !event.composedPath().includes(this._viewport);
    this._end(cancelled, touch.clientY - origin.y);
  };
}

export function definePullRefreshComponents(): void {
  if (!customElements.get('hy-pull-refresh')) customElements.define('hy-pull-refresh', HYPullRefresh);
}
