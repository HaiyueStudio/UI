import { hyText, watchLocale } from './internal/locale.js';
import { boundedMilliseconds, finiteNumber } from './internal/numbers.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

/** An inline notice with optional actions and dismissal. */
export class HYNoticeBar extends HTMLElement {
  private readonly _viewport: HTMLElement;
  private readonly _ticker: HTMLElement;
  private readonly _resize = new ResizeObserver(() => this._measure());
  private readonly _text: HTMLElement;
  private readonly _rotation: HTMLSlotElement;
  private _motion?: MediaQueryList;
  private _connectedDocument: Document | undefined;
  private readonly _message: HTMLSlotElement;
  private readonly _close: HTMLButtonElement;
  private _stopLocale: (() => void) | undefined;
  private _delayTimer = 0;
  private _messages: string[] = [];
  private _index = 0;

  static get observedAttributes(): string[] { return ['message', 'closable', 'close-label', 'scrollable', 'scroll-speed', 'scroll-delay', 'action-label', 'interval', 'transition']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; color: var(--hy-notice-bar-color, var(--hy-text-color, #eef0ff)); font: var(--hy-font-size-sm, 12px)/1.5 var(--hy-font-family, system-ui, sans-serif); }
        :host([hidden]), [hidden] { display: none; }
        .bar {
          --_size: var(--hy-notice-bar-height, var(--hy-mobile-target-size, 36px));
          display: flex; align-items: center; min-block-size: var(--_size); gap: var(--hy-space-3, 6px);
          padding-inline: var(--hy-space-5, 10px); border-radius: var(--hy-notice-bar-radius, var(--hy-radius-sm, 4px));
          background: var(--hy-notice-bar-bg-color, color-mix(in srgb, var(--hy-accent-color, #8177f2) 8%, transparent));
        }
        .message { flex: 1; min-inline-size: 0; padding-block: var(--hy-space-2, 4px); overflow-wrap: anywhere; }
        .rotation { display: none; }
        .ticker[data-list] { white-space: pre-line; }
        :host([wrap="false"]:not([scrollable])) .ticker { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        :host([pause-on-hover]:hover) .message .ticker { animation-play-state: paused; }
        @media (prefers-reduced-motion: no-preference) {
          :host([scrollable]) .message { overflow: hidden; }
          :host([scrollable]) .ticker {
            inline-size: max-content; white-space: nowrap;
            animation: hy-notice-scroll var(--_duration, 0s) linear var(--_delay, 0s) infinite;
          }
          :host([scrollable]) .ticker:dir(rtl) { animation-name: hy-notice-scroll-rtl; }
          :host([scrollable]) .message .ticker[data-list] { inline-size: 100%; animation-name: var(--_transition, hy-notice-rotate); animation-duration: var(--_interval); animation-delay: calc(-.08 * var(--_interval)); }
          :host([transition="fade"]) .ticker { --_transition: hy-notice-fade; }
          :host([transition="none"]) .ticker { --_transition: hy-notice-step; }
          :host([scrollable]) .ticker[data-list] .rotation { display: block; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
          :host([scrollable]) .ticker[data-list] .full { display: none; }
          :host([paused]) .ticker, :host(:focus-within) .ticker,
          :host([scrollable]) .ticker:is([data-waiting], [data-background]) { animation-play-state: paused; }
        }
        @keyframes hy-notice-scroll { from { transform: translateX(var(--_start)); } to { transform: translateX(-100%); } }
        @keyframes hy-notice-scroll-rtl { from { transform: translateX(calc(-1 * var(--_start))); } to { transform: translateX(100%); } }
        @keyframes hy-notice-fade { 0%, 100% { opacity: 0; } 8%, 92% { opacity: 1; } }
        @keyframes hy-notice-step { from { opacity: 1; } to { opacity: 1; } }
        @keyframes hy-notice-rotate {
          0% { transform: translateY(100%); opacity: 0; }
          8%, 92% { transform: none; opacity: 1; }
          100% { transform: translateY(-100%); opacity: 0; }
        }
        button {
          display: grid; place-items: center; flex: 0 0 var(--_size); min-block-size: var(--_size); padding: 0;
          margin-inline-end: calc(-1 * var(--hy-space-5, 10px)); border: 0; background: transparent;
          color: inherit; opacity: .75; cursor: pointer;
        }
        button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
        .action { margin: 0; flex: none; color: var(--hy-accent-color, #8177f2); opacity: 1; font: inherit; }
      </style>
      <div class="bar" part="bar">
        <slot name="icon"></slot>
        <div class="message" part="message" role="status"><div class="ticker" part="ticker"><slot class="rotation" name="message-inactive"></slot><span class="full"></span><slot></slot></div></div>
        <slot name="action"><button type="button" class="action" part="action" hidden></button></slot>
        <button type="button" part="close" hidden>
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        </button>
      </div>`;
    this._viewport = root.querySelector('.message')!;
    this._ticker = root.querySelector('.ticker')!;
    this._text = root.querySelector('.message span')!;
    this._rotation = root.querySelector('.rotation')!;
    this._message = root.querySelector('.message slot:not([name])')!;
    this._close = root.querySelector('[part=close]')!;
    root.querySelector('.action')!.addEventListener('click', () => this.dispatchEvent(new CustomEvent('action-request', { bubbles: true, composed: true })));
    this._ticker.addEventListener('animationiteration', event => {
      if (event.target !== this._ticker) return;
      if (this._messages.length) {
        this._index = (this._index + 1) % this._messages.length;
        this._showCurrent();
      }
      this.dispatchEvent(new CustomEvent('replay', { detail: { index: this._index }, bubbles: true, composed: true }));
    });
    this._close.addEventListener('click', () => {
      if (this.dispatchEvent(new CustomEvent('dismiss', { bubbles: true, composed: true, cancelable: true }))) this.hidden = true;
    });
  }

  connectedCallback(): void {
    this._connectedDocument = this.ownerDocument;
    upgradeProperties(this, 'scrollable', 'scrollSpeed', 'paused', 'scrollDelay', 'wrap', 'pauseOnHover', 'interval', 'transition', 'messages');
    this._motion = this.ownerDocument.defaultView!.matchMedia('(prefers-reduced-motion: reduce)');
    this._motion.addEventListener('change', this._showCurrent);
    this.ownerDocument.addEventListener('visibilitychange', this._visibility);
    this._visibility();
    this._stopLocale = watchLocale(this, () => this._sync());
    this._sync();
    this.restart();
  }
  disconnectedCallback(): void {
    this._resize.disconnect();
    this._motion?.removeEventListener('change', this._showCurrent);
    // During adoption ownerDocument may already point at the receiving frame.
    this._connectedDocument?.removeEventListener('visibilitychange', this._visibility);
    this._connectedDocument?.defaultView?.clearTimeout(this._delayTimer);
    this._connectedDocument = undefined;
    this._delayTimer = 0;
    this._stopLocale?.();
    this._stopLocale = undefined;
  }
  attributeChangedCallback(name: string): void {
    this._sync();
    if (this.isConnected && ['message', 'scroll-delay', 'scrollable', 'transition', 'interval'].includes(name)) this.restart();
  }

  get scrollable(): boolean { return this.hasAttribute('scrollable'); }
  set scrollable(value: boolean) { this.toggleAttribute('scrollable', Boolean(value)); }
  get scrollSpeed(): number { return Math.max(1, finiteNumber(this.getAttribute('scroll-speed'), 50)); }
  set scrollSpeed(value: number) { this.setAttribute('scroll-speed', String(value)); }
  get paused(): boolean { return this.hasAttribute('paused'); }
  set paused(value: boolean) { this.toggleAttribute('paused', Boolean(value)); }
  get wrap(): boolean { return this.getAttribute('wrap') !== 'false'; }
  set wrap(value: boolean) { this.setAttribute('wrap', String(Boolean(value))); }
  get pauseOnHover(): boolean { return this.hasAttribute('pause-on-hover'); }
  set pauseOnHover(value: boolean) { this.toggleAttribute('pause-on-hover', Boolean(value)); }
  get scrollDelay(): number { return boundedMilliseconds(this.getAttribute('scroll-delay'), 0); }
  set scrollDelay(value: number) { this.setAttribute('scroll-delay', String(value)); }
  get interval(): number { return Math.max(500, finiteNumber(this.getAttribute('interval'), 3000)); }
  set interval(value: number) { this.setAttribute('interval', String(value)); }
  get transition(): 'slide' | 'fade' | 'none' {
    const mode = this.getAttribute('transition');
    return mode === 'fade' || mode === 'none' ? mode : 'slide';
  }
  set transition(value: 'slide' | 'fade' | 'none') { this.setAttribute('transition', value); }
  get messages(): readonly string[] { return [...this._messages]; }
  set messages(value: readonly string[]) {
    this._messages = value.filter(message => typeof message === 'string' && message.trim());
    this._text.replaceChildren();
    this._messages.forEach((message, index) => {
      const slot = this.ownerDocument.createElement('slot');
      slot.name = 'message-' + index;
      slot.textContent = message;
      if (index) this._text.append('\n');
      this._text.append(slot);
    });
    this._sync(); this.restart();
  }
  private _visibility = (): void => {
    this._ticker.toggleAttribute('data-background', this.ownerDocument.hidden);
  };

  // First matching slot wins. Release the current slot to the full list when motion is off.
  private _showCurrent = (): void => {
    this._rotation.name = this._messages.length && this.scrollable && !this._motion?.matches
      ? 'message-' + this._index : 'message-inactive';
    this._rotation.textContent = this._messages[this._index] ?? '';
  };
  restart(): void {
    this._index = 0;
    this._showCurrent();
    const view = this._connectedDocument?.defaultView;
    view?.clearTimeout(this._delayTimer);
    this._ticker.removeAttribute('data-waiting');
    if (!view || !this.scrollable || !this.isConnected) return;
    if (this.scrollDelay) {
      this._ticker.setAttribute('data-waiting', '');
      this._delayTimer = view.setTimeout(() => this._ticker.removeAttribute('data-waiting'), this.scrollDelay);
    }
    // Seeking a running animation backwards can fire animationiteration and skip the first message.
    this._ticker.style.animationName = 'none';
    this._measure();
    this._ticker.style.removeProperty('animation-name');
  }

  private _measure(): void {
    const start = this._viewport.clientWidth;
    const width = this._ticker.offsetWidth;
    if (!start || !width) return;
    // Begin with the complete leading edge in view, then loop from outside the viewport.
    const speed = this.scrollSpeed;
    const style = this._ticker.style;
    style.setProperty('--_start', start + 'px');
    style.setProperty('--_duration', (start + width) / speed + 's');
    style.setProperty('--_delay', -start / speed + 's');
  }

  private _sync(): void {
    const list = this._messages.length > 0;
    const message = this.getAttribute('message') ?? '';
    this._ticker.toggleAttribute('data-list', list);
    this._ticker.style.setProperty('--_interval', this.interval + 'ms');
    this._viewport.setAttribute('aria-live', list ? 'off' : 'polite');
    if (!list && this._text.textContent !== message) this._text.textContent = message;
    this._text.hidden = !list && !this.hasAttribute('message');
    this._message.hidden = !this._text.hidden;
    const action = this.shadowRoot!.querySelector<HTMLButtonElement>('.action')!;
    action.textContent = this.getAttribute('action-label') ?? '';
    action.hidden = !action.textContent;
    this._close.hidden = !this.hasAttribute('closable');
    this._close.setAttribute('aria-label', this.getAttribute('close-label') ?? hyText(this, 'Dismiss notice'));
    this._resize.disconnect();
    if (this.scrollable && this.isConnected) {
      this._resize.observe(this._viewport);
      this._resize.observe(this._ticker);
    }
  }
}

export function defineNoticeBarComponents(): void {
  if (!customElements.get('hy-notice-bar')) customElements.define('hy-notice-bar', HYNoticeBar);
}
