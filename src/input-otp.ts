import { HYEditableValue, HY_EDITOR_STYLES, HY_VALUE_ATTRIBUTES } from './internal/editable-value.js';
import { hyText } from './internal/locale.js';

export interface HYInputOTPChangeDetail { readonly value: string; }

export class HYInputOTP extends HYEditableValue<string, HTMLInputElement> {
  static get observedAttributes(): string[] { return [...HY_VALUE_ATTRIBUTES, 'length', 'mask', 'alphanumeric']; }
  private readonly _slots = document.createElement('div');
  private _composing = false;

  constructor() {
    super(document.createElement('input'));
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = HY_EDITOR_STYLES + `
      :host { max-inline-size: 100%; }
      .control { position: relative; inline-size: fit-content; max-inline-size: 100%; }
      .slots { display: flex; flex-wrap: wrap; gap: var(--hy-space-3, 6px); }
      [part="digit"] {
        --_digit-height: var(--hy-default-control-height, var(--hy-control-height-md, 34px));
        box-sizing: border-box;
        inline-size: var(--hy-input-otp-digit-width, max(2.75em, var(--_digit-height)));
        max-inline-size: 100%;
        min-block-size: var(--_digit-height);
        display: grid;
        place-items: center;
        border: 1px solid var(--hy-border-color, #3d4654);
        border-radius: var(--hy-radius-sm, 4px);
        background: var(--hy-input-bg-color, #171d27);
        font-size: var(--hy-font-size-md, 14px);
        font-variant-numeric: tabular-nums;
      }
      input { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; opacity: 0; cursor: text; }
      .control:focus-within [data-active] { outline: 2px solid var(--hy-focus-border-color, #79a8ff); }
      :host([disabled]) .control { opacity: .55; }
    `;
    const control = document.createElement('div');
    control.className = 'control';
    this._slots.className = 'slots'; this._slots.setAttribute('aria-hidden', 'true');
    this.anchor.type = 'text'; this.anchor.autocomplete = 'one-time-code'; this.anchor.part.add('input');
    this.anchor.spellcheck = false;
    control.append(this._slots, this.anchor);
    root.append(style, control);
    this.anchor.addEventListener('compositionstart', () => { this._composing = true; });
    this.anchor.addEventListener('compositionend', () => { this._composing = false; this._onInput(); });
    this.anchor.addEventListener('input', () => { if (!this._composing) this._onInput(); });
    this.anchor.addEventListener('click', event => {
      // The transparent input is one line. Use the painted cells, including wrapped and RTL rows.
      if (event.detail && !this._composing && !this.readOnly && !this.disabled) {
        const index = [...this._slots.children].findIndex(digit => {
          const box = digit.getBoundingClientRect();
          return event.clientX >= box.left && event.clientX < box.right && event.clientY >= box.top && event.clientY < box.bottom;
        });
        if (index >= 0) this.anchor.setSelectionRange(index, index + 1);
      }
      this._renderDigits();
    });
    for (const event of ['keyup', 'select', 'focus', 'blur']) this.anchor.addEventListener(event, () => this._renderDigits());
  }
  get length(): number {
    const length = Number(this.getAttribute('length'));
    return Number.isSafeInteger(length) && length > 0 ? Math.min(length, 32) : 6;
  }
  set length(value: number) { this.setAttribute('length', String(value)); }
  get alphanumeric(): boolean { return this.hasAttribute('alphanumeric'); }
  set alphanumeric(value: boolean) { this.toggleAttribute('alphanumeric', value); }
  get mask(): boolean { return this.hasAttribute('mask'); }
  set mask(value: boolean) { this.toggleAttribute('mask', value); }
  protected decode(value: string): string {
    return value.replace(this.alphanumeric ? /[^a-z\d]/giu : /[^\d]/gu, '').slice(0, this.length);
  }
  protected encode(value: string): string { return this.decode(value); }
  private _onInput(): void {
    const position = this.decode(this.anchor.value.slice(0, this.anchor.selectionEnd ?? this.anchor.value.length)).length;
    const next = this.decode(this.anchor.value);
    const changed = next !== this.value;
    this.commit(next);
    this.renderValue();
    this.anchor.setSelectionRange(position, position);
    this._renderDigits();
    if (changed && this.value === next && next.length === this.length) {
      this.dispatchEvent(new CustomEvent<HYInputOTPChangeDetail>('complete', { detail: { value: next }, bubbles: true, composed: true }));
    }
  }
  private _renderDigits(): void {
    const value = this.value;
    const position = Math.min(this.anchor.selectionStart ?? 0, this.length - 1);
    if (this._slots.children.length !== this.length) {
      this._slots.replaceChildren(...Array.from({ length: this.length }, () => {
        const digit = document.createElement('span');
        digit.part.add('digit');
        return digit;
      }));
    }
    [...this._slots.children].forEach((digit, index) => {
      digit.textContent = value[index] ? (this.mask ? '•' : value[index]!) : '';
      digit.toggleAttribute('data-active', position === index);
    });
  }
  protected renderValue(): void {
    const value = this.value;
    this.anchor.type = this.mask ? 'password' : 'text';
    this.anchor.inputMode = this.alphanumeric ? 'text' : 'numeric';
    this.anchor.disabled = this.disabled;
    this.anchor.readOnly = this.readOnly;
    if (this.anchor.value !== value) this.anchor.value = value;
    this.anchor.setAttribute('aria-label', this.getAttribute('aria-label') ?? hyText(this, 'Verification code'));
    this._renderDigits();
    this.syncValue(value, !value, value && value.length !== this.length ? hyText(this, 'Enter {0} characters.', this.length) : '');
  }
}

export function defineInputOTPComponents(): void {
  if (!customElements.get('hy-input-otp')) customElements.define('hy-input-otp', HYInputOTP);
}
