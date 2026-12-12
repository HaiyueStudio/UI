import { hyText, watchLocale } from './internal/locale.js';

/** An inline notice with optional actions and dismissal. */
export class HYNoticeBar extends HTMLElement {
  private readonly _text: HTMLElement;
  private readonly _message: HTMLSlotElement;
  private readonly _close: HTMLButtonElement;
  private _stopLocale: (() => void) | undefined;

  static get observedAttributes(): string[] { return ['message', 'closable', 'close-label']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; color: var(--hy-notice-bar-color, var(--hy-text-color, #eef0ff)); font: var(--hy-font-size-sm, 12px)/1.5 var(--hy-font-family, system-ui, sans-serif); }
        :host([hidden]), [hidden] { display: none; }
        .bar { display: flex; align-items: center; min-block-size: var(--hy-mobile-target-size, 44px); gap: var(--hy-space-4, 8px); padding-inline: var(--hy-space-5, 10px); border-radius: var(--hy-notice-bar-radius, var(--hy-radius-md, 6px)); background: var(--hy-notice-bar-bg-color, var(--hy-surface-elevated-color, #181a40)); }
        .message { flex: 1 1 auto; min-inline-size: 0; padding-block: var(--hy-space-3, 6px); overflow-wrap: anywhere; }
        button { min-inline-size: var(--hy-mobile-target-size, 44px); min-block-size: var(--hy-mobile-target-size, 44px); border: 0; background: transparent; color: inherit; font: var(--hy-font-size-xl, 20px) var(--hy-font-family, system-ui, sans-serif); cursor: pointer; }
        button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
      </style>
      <div class="bar" part="bar">
        <slot name="icon"></slot>
        <div class="message" part="message" role="status"><span></span><slot></slot></div>
        <slot name="action"></slot>
        <button type="button" part="close" hidden>×</button>
      </div>`;
    this._text = root.querySelector('.message span')!;
    this._message = root.querySelector('.message slot')!;
    this._close = root.querySelector('button')!;
    this._close.addEventListener('click', () => {
      if (this.dispatchEvent(new CustomEvent('dismiss', { bubbles: true, composed: true, cancelable: true }))) this.hidden = true;
    });
  }

  connectedCallback(): void { this._stopLocale = watchLocale(this, () => this._sync()); this._sync(); }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = undefined; }
  attributeChangedCallback(): void { this._sync(); }

  private _sync(): void {
    this._text.textContent = this.getAttribute('message') ?? '';
    this._text.hidden = !this.hasAttribute('message');
    this._message.hidden = !this._text.hidden;
    this._close.hidden = !this.hasAttribute('closable');
    this._close.setAttribute('aria-label', this.getAttribute('close-label') ?? hyText(this, 'Dismiss notice'));
  }
}

export function defineNoticeBarComponents(): void {
  if (!customElements.get('hy-notice-bar')) customElements.define('hy-notice-bar', HYNoticeBar);
}
