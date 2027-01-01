import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYInfiniteScrollLoadOptions {
  readonly signal: AbortSignal;
  readonly retry: boolean;
}
/** Resolve with false at the end of the collection. The caller owns and appends the records. */
export type HYInfiniteScrollLoader = (options: HYInfiniteScrollLoadOptions) => boolean | void | Promise<boolean | void>;
export interface HYInfiniteScrollErrorDetail { readonly error: unknown; }
export type HYInfiniteScrollState = 'idle' | 'loading' | 'error' | 'finished';

export class HYInfiniteScroll extends HTMLElement {
  private readonly _status = document.createElement('span');
  private readonly _button = document.createElement('button');
  private _loader: HYInfiniteScrollLoader | null = null;
  private _target: HTMLElement | null = null;
  private _request: AbortController | undefined;
  private _listeners: AbortController | undefined;
  private _observer: IntersectionObserver | ResizeObserver | undefined;
  private _contentObserver: MutationObserver | undefined;
  private _stopLocale: (() => void) | undefined;
  private _visible = false;
  private _state: HYInfiniteScrollState = 'idle';
  private _lastExtent: number | undefined;
  private _scheduled: { view: Window; id: number } | undefined;

  static get observedAttributes(): string[] { return ['threshold', 'disabled', 'manual', 'finished']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; text-align: center; color: var(--hy-secondary-text-color, #9aa8ba); font: inherit; }
      :host([hidden]), [hidden] { display: none; }
      .footer { display: grid; justify-items: center; gap: var(--hy-space-2, 4px); padding: var(--hy-space-4, 8px); }
      button { font: inherit; color: var(--hy-accent-color, #79a8ff); background: transparent; border: 0;
        min-block-size: var(--hy-mobile-target-size, 44px); padding-inline: var(--hy-space-6, 12px); cursor: pointer; }
      button[aria-disabled="true"] { opacity: .6; cursor: default; }
    `;
    const footer = document.createElement('div');
    footer.className = 'footer'; footer.part.add('footer');
    this._status.part.add('status'); this._status.setAttribute('role', 'status'); this._status.tabIndex = -1;
    this._button.type = 'button'; this._button.part.add('button');
    this._button.addEventListener('click', () => { void this.requestLoad(); });
    footer.append(this._status, this._button); root.append(style, footer);
  }

  connectedCallback(): void {
    upgradeProperties(this, 'loadMore', 'scrollTarget', 'threshold', 'hasMore');
    this._stopLocale = watchLocale(this, () => this._render());
    this._observe();
    this._render();
  }

  disconnectedCallback(): void {
    this._stopLocale?.(); this._stopLocale = undefined;
    this._disconnectObservers();
    this._lastExtent = undefined;
    this._clearRequest()?.abort();
  }

  attributeChangedCallback(name: string): void {
    if (name === 'threshold' || name === 'manual') this._observe();
    if (name === 'disabled' || name === 'finished') this._lastExtent = undefined;
    if (!this.hasMore || this.hasAttribute('disabled')) this._clearRequest()?.abort();
    this._render(); this._check();
  }

  get threshold(): number {
    const value = Number(this.getAttribute('threshold') ?? 150);
    return Number.isFinite(value) ? Math.max(0, value) : 150;
  }
  set threshold(value: number) { this.setAttribute('threshold', String(value)); }
  get loadMore(): HYInfiniteScrollLoader | null { return this._loader; }
  set loadMore(value: HYInfiniteScrollLoader | null) {
    if (value === this._loader) return;
    const pending = this._clearRequest();
    this._loader = value;
    this._lastExtent = undefined;
    pending?.abort();
    this._render(); this._check();
  }
  get scrollTarget(): HTMLElement | null { return this._target; }
  set scrollTarget(value: HTMLElement | null) {
    if (value === this._target) return;
    this._target = value; this._lastExtent = undefined;
    this._observe();
  }
  get hasMore(): boolean { return !this.hasAttribute('finished'); }
  set hasMore(value: boolean) { this.toggleAttribute('finished', !value); }
  get state(): HYInfiniteScrollState { return this.hasMore ? this._state : 'finished'; }

  /** Cancel the current generation and allow a new page to load. */
  reset(hasMore = true): void {
    const pending = this._clearRequest();
    this._lastExtent = undefined;
    this.hasMore = hasMore;
    pending?.abort();
    this._render(); this._check();
  }

  async requestLoad(): Promise<boolean> {
    if (!this.isConnected || this.hasAttribute('disabled') || !this._loader || !this.hasMore || this._request) return false;
    const retry = this._state === 'error';
    const request = this._request = new AbortController();
    this._lastExtent = this._extent();
    this._state = 'loading'; this._render();
    try {
      const more = await this._loader({ signal: request.signal, retry });
      if (this._request !== request) return false;
      this._request = undefined;
      this._state = 'idle';
      if (more === false) this.hasMore = false;
      this._render(); this._scheduleCheck();
      return true;
    } catch (error) {
      if (this._request !== request) return false;
      this._request = undefined;
      this._state = 'error'; this._render();
      this.dispatchEvent(new CustomEvent<HYInfiniteScrollErrorDetail>('load-error', { detail: { error }, bubbles: true, composed: true }));
      return false;
    }
  }

  private _clearRequest(): AbortController | undefined {
    const request = this._request;
    this._request = undefined;
    this._state = 'idle';
    return request;
  }

  private _disconnectObservers(): void {
    this._scheduled?.view.cancelAnimationFrame(this._scheduled.id); this._scheduled = undefined;
    this._observer?.disconnect(); this._observer = undefined;
    this._contentObserver?.disconnect(); this._contentObserver = undefined;
    this._listeners?.abort(); this._listeners = undefined;
    this._visible = false;
  }

  private _observe(): void {
    this._disconnectObservers();
    if (!this.isConnected || this.hasAttribute('manual')) return;
    const target = this._target;
    if (target) {
      const controller = this._listeners = new AbortController();
      target.addEventListener('scroll', this._check, { passive: true, signal: controller.signal });
      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(() => {
          if (this._observer === observer) this._scheduleCheck();
        });
        this._observer = observer;
        observer.observe(target);
        for (const child of target.children) observer.observe(child, { box: 'border-box' });
        this._contentObserver = new MutationObserver(records => {
          for (const record of records) {
            for (const node of record.removedNodes) if (node instanceof Element && node.parentElement !== target) observer.unobserve(node);
            for (const node of record.addedNodes) if (node instanceof Element && node.parentElement === target) observer.observe(node, { box: 'border-box' });
          }
          this._scheduleCheck();
        });
        this._contentObserver.observe(target, { childList: true });
      }
      this._check();
    } else if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(entries => {
        if (this._observer !== observer) return;
        this._visible = entries.at(-1)?.isIntersecting ?? false;
        if (!this._visible) this._lastExtent = undefined;
        this._check();
      }, { rootMargin: `0px 0px ${this.threshold}px 0px` });
      this._observer = observer;
      observer.observe(this);
    }
  }

  private _scheduleCheck(): void {
    const view = this.ownerDocument.defaultView;
    if (!view || this._scheduled) return;
    this._scheduled = { view, id: view.requestAnimationFrame(() => { this._scheduled = undefined; this._check(); }) };
  }

  private _extent(): number {
    const target = this._target;
    if (!target) return (this.ownerDocument.scrollingElement?.scrollHeight ?? 0) + this.offsetTop;
    if (target.scrollHeight > target.clientHeight) return target.scrollHeight;
    // Until the first overflow, measure layout progress, not animated transforms.
    for (let node = target.lastElementChild; node; node = node.previousElementSibling) {
      if (!(node instanceof HTMLElement) || !node.offsetHeight) continue;
      const offset = node.offsetParent === target ? 0 : target.offsetTop + target.clientTop;
      return node.offsetTop + node.offsetHeight - offset;
    }
    return 0;
  }

  private _check = (): void => {
    if (!this.isConnected || !this.hasMore || !this._loader || this.hasAttribute('disabled') || this.hasAttribute('manual') || this._state !== 'idle') return;
    const target = this._target;
    const nearEnd = target
      ? target.clientHeight > 0 && target.scrollHeight - target.clientHeight - target.scrollTop <= this.threshold
      : this._visible;
    if (!nearEnd) { this._lastExtent = undefined; return; }
    if (this._lastExtent === undefined || this._extent() > this._lastExtent) void this.requestLoad();
  };

  private _render(): void {
    const state = this.state;
    const label = { idle: '', loading: 'Loading…', error: 'Could not load more', finished: 'No more items' }[state];
    this._status.hidden = !label;
    this._status.textContent = label ? hyText(this, label) : '';
    if (state === 'finished' && this.shadowRoot?.activeElement === this._button) this._status.focus({ preventScroll: true });
    this._button.hidden = !this._loader || state === 'finished';
    this._button.textContent = hyText(this, state === 'error' ? 'Retry' : 'Load more');
    this._button.setAttribute('aria-disabled', String(this.hasAttribute('disabled') || state === 'loading'));
  }
}

export function defineInfiniteScrollComponents(): void {
  if (!customElements.get('hy-infinite-scroll')) customElements.define('hy-infinite-scroll', HYInfiniteScroll);
}
