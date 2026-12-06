import { hyText, watchLocale } from './internal/locale.js';

export interface HYScrollbarPosition {
  readonly top: number;
  readonly left: number;
  readonly remaining: number;
}
export interface HYScrollbarLoadResult { readonly done?: boolean; }
export interface HYScrollbarLoadErrorDetail { readonly error: unknown; }
export type HYScrollbarLoadMore = (signal: AbortSignal) => Promise<HYScrollbarLoadResult | void>;

export class HYScrollbar extends HTMLElement {
  static readonly observedAttributes = ['aria-label', 'distance', 'height', 'loading', 'finished'];
  private readonly _viewport = document.createElement('div');
  private readonly _content = document.createElement('div');
  private readonly _state = document.createElement('div');
  private readonly _status = document.createElement('span');
  private readonly _retry = document.createElement('button');
  private _observer: ResizeObserver | null = null;
  private _stopLocale: (() => void) | null = null;
  private _request: AbortController | null = null;
  private _frame: number | null = null;
  private _loadMore: HYScrollbarLoadMore | null = null;
  private _lastEnd = '';
  private _failed = false;

  constructor() {
    super();
    const style = document.createElement('style');
    style.textContent = `
      :host { --_hy-scrollbar-height: var(--hy-scrollbar-height, 20rem); display: block; min-inline-size: 0; min-block-size: 0; color: var(--hy-text-color, #eef3ff); }
      [hidden], :host([hidden]) { display: none !important; }
      [part="viewport"] {
        max-block-size: var(--_hy-scrollbar-height, var(--hy-scrollbar-height, 20rem)); overflow: auto;
        scrollbar-color: var(--hy-scrollbar-thumb-color, var(--hy-border-color, #596779)) var(--hy-scrollbar-track-color, transparent);
      }
      [part="viewport"]:focus-visible { outline: 2px solid var(--hy-focus-border-color, #79a8ff); outline-offset: 2px; }
      [part="content"] { display: flow-root; }
      [part="state"] { padding-block: var(--hy-space-3, 6px); color: var(--hy-muted-text-color, #8290a3); }
      button { color: var(--hy-accent-color, #79a8ff); background: transparent; border: 1px solid currentColor; border-radius: var(--hy-radius-sm, 4px); padding: var(--hy-space-2, 4px) var(--hy-space-4, 8px); cursor: pointer; font: inherit; }
    `;
    this._viewport.part.add('viewport'); this._viewport.tabIndex = 0; this._viewport.setAttribute('role', 'region');
    this._content.part.add('content');
    this._content.append(document.createElement('slot')); this._viewport.append(this._content);
    this._state.part.add('state');
    this._status.setAttribute('role', 'status');
    this._retry.type = 'button'; this._retry.part.add('retry');
    this._state.append(this._status, this._retry);
    this.attachShadow({ mode: 'open' }).append(style, this._viewport, this._state);
    this._viewport.addEventListener('scroll', () => {
      this.dispatchEvent(new CustomEvent<HYScrollbarPosition>('scroll-change', { detail: this.position, bubbles: true, composed: true }));
      this._scheduleCheck();
    }, { passive: true });
    this._retry.addEventListener('click', () => { this._viewport.focus({ preventScroll: true }); this.retry(); });
    this._sync();
  }

  connectedCallback(): void {
    this._stopLocale = watchLocale(this, () => this._sync());
    this._observer = new ResizeObserver(() => this._scheduleCheck());
    this._observer.observe(this._viewport); this._observer.observe(this._content);
    this._sync();
    this._scheduleCheck();
  }
  disconnectedCallback(): void {
    this._observer?.disconnect(); this._observer = null;
    this._stopLocale?.(); this._stopLocale = null;
    this._cancel();
    const view = this.ownerDocument.defaultView;
    if (this._frame !== null) view?.cancelAnimationFrame(this._frame);
    this._frame = null;
    this._lastEnd = '';
  }
  attributeChangedCallback(name: string, previous: string | null, next: string | null): void {
    if (name === 'finished' && previous !== null && next === null) this._lastEnd = '';
    this._sync(); this._scheduleCheck();
  }
  get height(): string { return this.getAttribute('height') ?? ''; }
  set height(value: string | number) { this.setAttribute('height', String(value)); }
  get distance(): number {
    const value = Number(this.getAttribute('distance') ?? 24);
    return Number.isFinite(value) ? Math.max(0, value) : 24;
  }
  set distance(value: number) { this.setAttribute('distance', String(value)); }
  get loading(): boolean { return this.hasAttribute('loading') || this._request !== null; }
  set loading(value: boolean) { this.toggleAttribute('loading', Boolean(value)); }
  get finished(): boolean { return this.hasAttribute('finished'); }
  set finished(value: boolean) { this.toggleAttribute('finished', Boolean(value)); }
  get loadMore(): HYScrollbarLoadMore | null { return this._loadMore; }
  set loadMore(value: HYScrollbarLoadMore | null) {
    if (value === this._loadMore) return;
    this._cancel(); this._loadMore = value; this._failed = false; this._lastEnd = '';
    this._sync(); this._scheduleCheck();
  }
  get position(): HYScrollbarPosition {
    const { scrollTop: top, scrollLeft: left, scrollHeight, clientHeight } = this._viewport;
    return { top, left, remaining: Math.max(0, scrollHeight - clientHeight - top) };
  }
  override scrollTo(options?: ScrollToOptions): void;
  override scrollTo(x: number, y: number): void;
  override scrollTo(options?: ScrollToOptions | number, y?: number): void {
    if (typeof options === 'number') this._viewport.scrollTo(options, y ?? 0);
    else this._viewport.scrollTo(options);
  }
  scrollToEnd(behavior: ScrollBehavior = 'auto'): void { this.scrollTo({ top: this._viewport.scrollHeight, behavior }); }
  retry(): void {
    if (!this._failed) return;
    this._failed = false; this._lastEnd = '';
    this._sync(); this._scheduleCheck();
  }

  private _cancel(): void {
    const request = this._request;
    this._request = null;
    request?.abort();
  }
  private _sync(): void {
    const raw = this.height.trim();
    const height = /^\d+(?:\.\d+)?$/u.test(raw) ? raw + 'px' : raw;
    if (height && CSS.supports('max-block-size', height)) this.style.setProperty('--_hy-scrollbar-height', height);
    else this.style.removeProperty('--_hy-scrollbar-height');
    this._viewport.setAttribute('aria-label', this.getAttribute('aria-label') ?? hyText(this, 'Scrollable content'));
    this._viewport.setAttribute('aria-busy', String(this.loading));
    this._status.textContent = this.loading ? hyText(this, 'Loading…')
      : this.finished ? hyText(this, 'All items loaded') : this._failed ? hyText(this, 'Could not load data') : '';
    this._state.hidden = !this._status.textContent;
    this._retry.hidden = !this._failed || this.finished || this.loading;
    this._retry.textContent = hyText(this, 'Retry');
  }
  private _scheduleCheck(): void {
    const view = this.ownerDocument.defaultView;
    if (!view || !this.isConnected || this._frame !== null) return;
    this._frame = view.requestAnimationFrame(() => { this._frame = null; this._checkEnd(); });
  }
  private _checkEnd(): void {
    if (!this.isConnected || !this._viewport.getClientRects().length) return;
    const position = this.position;
    if (position.remaining > this.distance + 0.5) { this._lastEnd = ''; return; }
    const key = `${this._viewport.scrollHeight}:${this._viewport.clientHeight}`;
    if (this.loading || this.finished || this._failed || key === this._lastEnd) return;
    this._lastEnd = key;
    const loader = this._loadMore;
    this.dispatchEvent(new CustomEvent<HYScrollbarPosition>('end-reached', { detail: position, bubbles: true, composed: true }));
    if (loader && loader === this._loadMore && this.isConnected && !this.finished && !this.loading) void this._load(loader);
  }
  private async _load(loader: HYScrollbarLoadMore): Promise<void> {
    const request = new AbortController();
    this._request = request; this._sync();
    try {
      const result = await loader(request.signal);
      if (this._request === request && result?.done) this.finished = true;
    } catch (error) {
      if (this._request !== request) return;
      this._failed = true;
      this.dispatchEvent(new CustomEvent<HYScrollbarLoadErrorDetail>('load-error', { detail: { error }, bubbles: true, composed: true }));
    } finally {
      if (this._request === request) { this._request = null; this._sync(); this._scheduleCheck(); }
    }
  }
}

export function defineScrollbarComponents(): void {
  if (!customElements.get('hy-scrollbar')) customElements.define('hy-scrollbar', HYScrollbar);
}
