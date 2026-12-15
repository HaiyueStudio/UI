import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';
import { finiteNumber } from './internal/numbers.js';

/** Mobile footer that keeps a summary and its primary action together. */
export class HYSubmitBar extends HTMLElement {
  static readonly observedAttributes = ['label', 'value', 'action-label', 'loading', 'disabled', 'price', 'decimal-length', 'currency', 'suffix-label', 'tip', 'loading-label', 'secondary-label', 'use-grouping', 'locale'];
  private readonly _label: HTMLElement;
  private readonly _value: HTMLElement;
  private readonly _button: HTMLButtonElement;
  private readonly _secondary: HTMLButtonElement;
  private readonly _actionText: HTMLElement;
  private _stopLocale: (() => void) | undefined;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; min-inline-size: 0; color: var(--hy-text-color, #eef0ff); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
        :host([hidden]) { display: none; }
        :host([sticky]) { position: sticky; inset-block-end: 0; z-index: var(--hy-submit-bar-z-index, 1); }
        .bar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--hy-space-4, 8px) var(--hy-space-6, 12px); padding: var(--hy-space-4, 8px) var(--hy-space-6, 12px); border-block-start: 1px solid var(--hy-border-color, #343765); background: var(--hy-submit-bar-bg-color, var(--hy-surface-elevated-color, #181a40)); }
        :host([safe-area-bottom]) .bar { padding-block-end: calc(var(--hy-space-4, 8px) + var(--hy-safe-area-bottom, env(safe-area-inset-bottom, 0px))); }
        .summary { flex: 1 1 8em; min-inline-size: 0; overflow-wrap: anywhere; }
        :host([text-align="end"]) .summary { text-align: end; }
        :host([round]) button { border-radius: 999px; }
        .tip { background: var(--hy-submit-bar-tip-bg-color, var(--hy-hover-bg-color, #242752)); padding: 6px 12px; font-size: var(--hy-font-size-sm, 12px); overflow-wrap: anywhere; }
        .tip:empty { display: none; }
        .suffix { color: var(--hy-secondary-text-color, #a9add4); font-size: var(--hy-font-size-sm, 12px); }
        .label { display: block; color: var(--hy-secondary-text-color, #a9add4); }
        .label:empty, .value:empty { display: none; }
        .value { color: var(--hy-submit-bar-value-color, var(--hy-text-color, #eef0ff)); font-size: var(--hy-font-size-lg, 16px); font-variant-numeric: tabular-nums; }
        button { display: inline-flex; align-items: center; justify-content: center; gap: var(--hy-space-3, 6px); box-sizing: border-box; min-inline-size: min(7em, 100%); min-block-size: var(--hy-mobile-target-size, 44px); max-inline-size: 100%; margin-inline-start: auto; padding: var(--hy-space-2, 4px) var(--hy-space-6, 12px); border: 0; border-radius: var(--hy-radius-md, 6px); background: var(--hy-button-solid-bg-color, var(--hy-accent-strong-color, #554cc6)); color: var(--hy-button-solid-text-color, var(--hy-selected-text-color, #fff)); font: inherit; font-weight: var(--hy-font-weight-semibold, 600); cursor: pointer; overflow-wrap: anywhere; }
        button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: 2px; }
        button[hidden] { display: none; }
        button.secondary { margin-inline-start: 0; background: transparent; border: 1px solid var(--hy-border-color, #343765); color: inherit; }
        button:disabled, button[aria-disabled="true"] { opacity: .6; cursor: default; }
        button[aria-busy="true"]::before { content: ''; flex: 0 0 auto; inline-size: 1em; block-size: 1em; box-sizing: border-box; border: 2px solid currentColor; border-inline-end-color: transparent; border-radius: 50%; animation: spin .8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) { button[aria-busy="true"]::before { animation: none; } }
      </style>
      <slot name="tip"><div class="tip" part="tip"></div></slot>
      <div class="bar" part="bar">
        <slot name="start"></slot>
        <div class="summary" part="summary"><slot name="summary"><span class="label" part="label"></span><strong class="value" part="value"></strong><span class="suffix" part="suffix"></span></slot></div>
        <slot name="actions"></slot>
        <button type="button" part="action"><span></span></button>
        <button type="button" class="secondary" part="secondary" hidden></button>
      </div>`;
    this._label = root.querySelector('.label')!;
    this._value = root.querySelector('.value')!;
    this._button = root.querySelector('[part=action]')!;
    this._secondary = root.querySelector('.secondary')!;
    this._secondary.addEventListener('click', () => {
      if (!this.disabled && !this.loading && this.secondaryLabel) this.dispatchEvent(new CustomEvent('secondary-request', { bubbles: true, composed: true }));
    });
    this._actionText = this._button.querySelector('span')!;
    this._button.addEventListener('click', () => {
      if (this.disabled || this.loading) return;
      this.dispatchEvent(new CustomEvent('submit-request', { bubbles: true, composed: true }));
    });
  }

  connectedCallback(): void {
    upgradeProperties(this, 'secondaryLabel', 'useGrouping', 'locale', 'label', 'value', 'actionLabel', 'loading', 'disabled', 'price', 'currency', 'decimalLength', 'tip', 'suffixLabel');
    this._stopLocale = watchLocale(this, () => this._sync());
    this._sync();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = undefined; }
  attributeChangedCallback(): void { this._sync(); }

  get label(): string { return this.getAttribute('label') ?? ''; }
  set label(value: string) { this.setAttribute('label', value); }
  get value(): string { return this.getAttribute('value') ?? ''; }
  set value(value: string) { this.setAttribute('value', value); }
  get price(): number | null {
    const price = finiteNumber(this.getAttribute('price'), NaN);
    return Number.isSafeInteger(price) ? price : null;
  }
  set price(value: number | null) { if (value === null) this.removeAttribute('price'); else this.setAttribute('price', String(value)); }
  get decimalLength(): number { return Math.max(0, Math.min(6, Math.trunc(finiteNumber(this.getAttribute('decimal-length'), 2)))); }
  set decimalLength(value: number) { this.setAttribute('decimal-length', String(value)); }
  get currency(): string { return this.getAttribute('currency') ?? '¥'; }
  set currency(value: string) { this.setAttribute('currency', value); }
  get tip(): string { return this.getAttribute('tip') ?? ''; }
  set tip(value: string) { this.setAttribute('tip', value); }
  get suffixLabel(): string { return this.getAttribute('suffix-label') ?? ''; }
  set suffixLabel(value: string) { this.setAttribute('suffix-label', value); }
  get secondaryLabel(): string { return this.getAttribute('secondary-label') ?? ''; }
  set secondaryLabel(value: string) { this.setAttribute('secondary-label', value); }
  get useGrouping(): boolean { return this.hasAttribute('use-grouping'); }
  set useGrouping(value: boolean) { this.toggleAttribute('use-grouping', value); }
  get locale(): string { return this.getAttribute('locale') ?? ''; }
  set locale(value: string) { this.setAttribute('locale', value); }
  get formattedValue(): string {
    const price = this.price;
    if (price === null) return this.value;
    const places = this.decimalLength;
    const digits = String(Math.abs(price)).padStart(places + 1, '0');
    const whole = places ? digits.slice(0, -places) : digits;
    const sign = price < 0 ? '-' : '';
    if (this.useGrouping || this.locale) {
      // Keep the minor units separate. Dividing MAX_SAFE_INTEGER by 100 would round the cents.
      try {
        const formatter = new Intl.NumberFormat(this.locale || undefined, { useGrouping: this.useGrouping, minimumFractionDigits: places });
        const units = new Intl.NumberFormat(this.locale || undefined, { useGrouping: false, minimumIntegerDigits: Math.max(1, places) });
        const localized = formatter.formatToParts(Number(whole)).map(part =>
          part.type === 'fraction' ? units.format(Number(digits.slice(-places))) : part.value).join('');
        return sign + this.currency + localized;
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
      }
    }
    return sign + this.currency + whole + (places ? '.' + digits.slice(-places) : '');
  }
  get actionLabel(): string { return this.getAttribute('action-label')?.trim() || hyText(this, 'Submit'); }
  set actionLabel(value: string) { this.setAttribute('action-label', value); }
  get loading(): boolean { return this.hasAttribute('loading'); }
  set loading(value: boolean) { this.toggleAttribute('loading', Boolean(value)); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }

  private _sync(): void {
    this._label.textContent = this.label;
    this._value.textContent = this.formattedValue;
    this.shadowRoot!.querySelector('.tip')!.textContent = this.tip;
    this.shadowRoot!.querySelector('.suffix')!.textContent = this.suffixLabel;
    this._actionText.textContent = this.loading && this.getAttribute('loading-label') || this.actionLabel;
    this._secondary.hidden = !this.secondaryLabel;
    this._secondary.textContent = this.secondaryLabel;
    this._secondary.disabled = this.disabled || this.loading;
    this._button.disabled = this.disabled;
    if (this.loading) {
      this._button.setAttribute('aria-busy', 'true');
      this._button.setAttribute('aria-disabled', 'true');
    } else {
      this._button.removeAttribute('aria-busy');
      this._button.removeAttribute('aria-disabled');
    }
  }
}

export function defineSubmitBarComponents(): void {
  if (!customElements.get('hy-submit-bar')) customElements.define('hy-submit-bar', HYSubmitBar);
}
