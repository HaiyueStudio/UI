import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export type HYNumberKeyboardKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'delete' | 'confirm';
export interface HYNumberKeyboardInputDetail { readonly key: HYNumberKeyboardKey; }

const keys: readonly HYNumberKeyboardKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'delete', 'confirm'];

/** A touch numeric keypad that sends key intents to the application. */
export class HYNumberKeyboard extends HTMLElement {
  private readonly _panel = document.createElement('div');
  private readonly _keys = new Map<HYNumberKeyboardKey, HTMLButtonElement>();
  private _stopLocale: (() => void) | undefined;

  static get observedAttributes(): string[] { return ['decimal', 'disabled', 'confirm-label', 'delete-label', 'aria-label']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; color: var(--hy-text-color, #eef0ff); background: var(--hy-number-keyboard-bg-color, var(--hy-surface-color, #10132f)); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
      .panel { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--hy-space-3, 6px); padding: var(--hy-space-5, 10px); }
      :host([safe-area-bottom]) .panel { padding-block-end: max(var(--hy-space-5, 10px), env(safe-area-inset-bottom, 0px)); }
      button { min-inline-size: 0; min-block-size: max(48px, var(--hy-mobile-target-size, 44px)); border: 1px solid var(--hy-border-color, #343765); border-radius: var(--hy-radius-lg, 8px); color: inherit; background: var(--hy-surface-elevated-color, #181a40); font: inherit; touch-action: manipulation; cursor: pointer; }
      button[data-digit], button[data-key="."] { font-size: var(--hy-font-size-xl, 20px); font-variant-numeric: tabular-nums; }
      button[data-key="0"][data-wide] { grid-column: span 2; }
      button[data-key="confirm"] { grid-column: 1 / -1; color: var(--hy-selected-text-color, #fff); background: var(--hy-accent-strong-color, #554cc6); }
      button:not(:disabled):active { filter: brightness(.9); }
      button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: 1px; }
      button:disabled { opacity: .5; cursor: default; }
      button[hidden] { display: none; }
    `;
    this._panel.className = 'panel'; this._panel.part.add('keys'); this._panel.setAttribute('role', 'group');
    for (const key of keys) {
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.key = key; button.textContent = key;
      button.toggleAttribute('data-digit', /^\d$/.test(key));
      button.part.add('key');
      if (key === 'delete' || key === 'confirm') button.part.add(key);
      button.addEventListener('click', () => {
        if (button.disabled || button.hidden) return;
        const detail: HYNumberKeyboardInputDetail = { key };
        this.dispatchEvent(new CustomEvent('key-input', { detail, bubbles: true, composed: true }));
      });
      this._keys.set(key, button); this._panel.append(button);
    }
    root.append(style, this._panel);
  }

  connectedCallback(): void {
    upgradeProperties(this, 'decimal', 'disabled');
    this._stopLocale = watchLocale(this, () => this._sync());
    this._sync();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = undefined; }
  attributeChangedCallback(): void { this._sync(); }

  get decimal(): boolean { return this.hasAttribute('decimal'); }
  set decimal(value: boolean) { this.toggleAttribute('decimal', Boolean(value)); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }

  private _sync(): void {
    this._panel.setAttribute('aria-label', this.getAttribute('aria-label') ?? hyText(this, 'Number keyboard'));
    this._keys.get('delete')!.textContent = this.getAttribute('delete-label') ?? hyText(this, 'Delete');
    this._keys.get('confirm')!.textContent = this.getAttribute('confirm-label') ?? hyText(this, 'Confirm');
    this._keys.get('.')!.hidden = !this.decimal;
    this._keys.get('0')!.toggleAttribute('data-wide', !this.decimal);
    for (const button of this._keys.values()) button.disabled = this.disabled;
  }
}

export function defineNumberKeyboardComponents(): void {
  if (!customElements.get('hy-number-keyboard')) customElements.define('hy-number-keyboard', HYNumberKeyboard);
}
