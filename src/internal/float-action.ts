import { finiteNumber } from './numbers.js';
import { hyText, watchLocale } from './locale.js';

export type HYFloatAction = 'button' | 'backtop';

export class HYFloatActionBase extends HTMLElement {
  static get observedAttributes(): string[] { return ['action', 'label', 'disabled', 'target', 'visibility-height', 'behavior', 'inline']; }
  protected get _defaultAction(): HYFloatAction { return 'button'; }
  private readonly _button = document.createElement('button');
  private readonly _icon = document.createTextNode('');
  private _target: HTMLElement | Window | null = null;
  private _targetValue: HTMLElement | Window | null = null;
  private _listeners: AbortController | null = null;
  private _stopLocale: (() => void) | undefined;
  private readonly _targetObserver = new MutationObserver(() => this._syncTarget());
  constructor() {
    super(); const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { position:fixed; z-index:var(--hy-float-z-index,var(--hy-popup-z-index,20)); inset-inline-end:var(--hy-float-inline-offset,24px); inset-block-end:var(--hy-float-block-offset,24px); display:inline-flex; }
      :host([inline]) { position:static; }
      :host([data-offscreen]), :host([hidden]) { display:none; }
      button { display:inline-grid; place-items:center; min-inline-size:var(--hy-float-button-size,44px); min-block-size:var(--hy-float-button-size,44px); padding:var(--hy-space-4,8px); border:1px solid var(--hy-border-color,#3d4654); border-radius:var(--hy-float-radius,999px); background:var(--hy-surface-elevated-color,#171d27); color:var(--hy-text-color,#eef3ff); box-shadow:var(--hy-popup-shadow,0 4px 16px rgba(0,0,0,.2)); font:inherit; cursor:pointer; }
      button:hover:not(:disabled) { background:var(--hy-hover-bg-color,#293447); } button:disabled { opacity:.55; cursor:default; }
      :focus-visible { outline:2px solid var(--hy-focus-border-color,#79a8ff); outline-offset:2px; }
    `;
    const slot = document.createElement('slot'); slot.append(this._icon);
    this._button.type = 'button'; this._button.part.add('button'); this._button.append(slot);
    root.append(style, this._button);
    this._button.addEventListener('click', () => {
      if (!this.dispatchEvent(new CustomEvent('action', { detail: { action: this.action }, bubbles: true, composed: true, cancelable: true }))) return;
      if (this.action === 'backtop') this.scrollToTop();
    });
  }
  connectedCallback(): void { this._stopLocale = watchLocale(this, () => this._sync()); this._sync(); }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = undefined; this._listeners?.abort(); this._listeners = null; this._targetObserver.disconnect(); this._target = null; }
  attributeChangedCallback(): void { this._sync(); }
  get action(): HYFloatAction { const value = this.getAttribute('action'); return value === 'backtop' || value === 'button' ? value : this._defaultAction; }
  set action(value: HYFloatAction) { this.setAttribute('action', value); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', value); }
  get target(): HTMLElement | Window | string | null { return this._targetValue ?? this.getAttribute('target'); }
  set target(value: HTMLElement | Window | string | null) {
    this._targetValue = typeof value === 'string' ? null : value;
    if (typeof value === 'string') this.setAttribute('target', value); else this.removeAttribute('target');
    this._sync();
  }
  get visibilityHeight(): number { return Math.max(0, finiteNumber(this.getAttribute('visibility-height'), 200)); }
  set visibilityHeight(value: number) { this.setAttribute('visibility-height', String(value)); }
  get behavior(): ScrollBehavior { return this.getAttribute('behavior') === 'instant' ? 'instant' : this.getAttribute('behavior') === 'auto' ? 'auto' : 'smooth'; }
  set behavior(value: ScrollBehavior) { this.setAttribute('behavior', value); }
  override focus(options?: FocusOptions): void { this._button.focus(options); }
  scrollToTop(): boolean {
    this._syncTarget();
    if (this.disabled || !this._target) return false;
    const reduced = this.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._target.scrollTo({ top: 0, behavior: reduced ? 'instant' : this.behavior });
    this.dispatchEvent(new CustomEvent('backtop', { bubbles: true, composed: true }));
    return true;
  }
  private _sync(): void {
    const back = this.action === 'backtop';
    this._icon.data = back ? '↑' : '+';
    this._button.disabled = this.disabled;
    this._button.setAttribute('aria-label', this.getAttribute('label') || hyText(this, back ? 'Back to top' : 'Action'));
    this._targetObserver.disconnect();
    const target = this.target;
    if (this.isConnected && back && typeof target === 'string' && target) {
      this._targetObserver.observe(this.getRootNode(), { childList: true, attributes: true, subtree: true });
    } else if (this.isConnected && back && target instanceof HTMLElement) {
      this._targetObserver.observe(target.ownerDocument, { childList: true, subtree: true });
      for (let root = target.getRootNode(); root instanceof ShadowRoot; root = root.host.getRootNode()) {
        this._targetObserver.observe(root, { childList: true, subtree: true });
      }
    }
    this._syncTarget();
  }
  private _syncTarget(): void {
    if (!this.isConnected) return;
    let target = this.target;
    if (typeof target === 'string') {
      const root = this.getRootNode() as Document | ShadowRoot;
      try { target = root.querySelector<HTMLElement>(target); } catch { target = null; }
    }
    const candidate = this.action === 'backtop' ? target ?? (this.target ? null : this.ownerDocument.defaultView) : null;
    const next = candidate instanceof HTMLElement && !candidate.isConnected ? null : candidate;
    if (next !== this._target) {
      this._listeners?.abort(); this._listeners = null; this._target = next;
      if (next) {
        this._listeners = new AbortController();
        next.addEventListener('scroll', this._syncVisibility, { signal: this._listeners.signal, passive: true });
      }
    }
    this._syncVisibility();
  }
  private _syncVisibility = (): void => {
    const position = this._target instanceof HTMLElement ? this._target.scrollTop : this._target?.scrollY ?? 0;
    this.toggleAttribute('data-offscreen', this.action === 'backtop' && (!this._target || position < this.visibilityHeight));
  };
}
