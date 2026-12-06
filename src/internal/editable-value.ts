import { watchLocale } from './locale.js';
import { HYValueField } from './value-field.js';

export const HY_VALUE_ATTRIBUTES = ['value', 'name', 'disabled', 'readonly', 'required', 'aria-label'];

export const HY_EDITOR_STYLES = `
  :host { display: inline-block; min-inline-size: 0; color: var(--hy-text-color, #e5eaf3); font: var(--hy-font-size-sm, 12px)/1.5 var(--hy-font-family, system-ui, sans-serif); }
  button, input, select { box-sizing: border-box; font: inherit; color: inherit; }
  button, input, select { border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-radius-sm, 4px); background: var(--hy-input-bg-color, #171d27); padding: var(--hy-space-2, 4px) var(--hy-space-3, 6px); }
  button:not(:disabled) { cursor: pointer; }
  button:not(:disabled):hover { background: var(--hy-hover-bg-color, #293447); }
  :focus-visible { outline: 2px solid var(--hy-focus-border-color, #79a8ff); outline-offset: 2px; }
  :disabled { opacity: .55; }
  [hidden] { display: none !important; }
`;

/** Common form lifecycle for independent Web Components with a reflected value. */
export abstract class HYEditableValue<T, A extends HTMLElement> extends HTMLElement {
  static readonly formAssociated = true;
  protected readonly field: HYValueField;
  private _stopLocale?: () => void;
  private _customError = '';

  protected constructor(protected readonly anchor: A) {
    super();
    this.field = new HYValueField(this, anchor, () => this.getAttribute('value') ?? '', state => {
      if (state) this.setAttribute('value', state);
      else this.removeAttribute('value');
      this.renderValue();
    });
  }
  get value(): T { return this.decode(this.getAttribute('value') ?? ''); }
  set value(value: T) {
    const text = this.encode(value);
    if (text) this.setAttribute('value', text);
    else this.removeAttribute('value');
  }
  get name(): string { return this.getAttribute('name') ?? ''; }
  set name(value: string) { this.setAttribute('name', value); }
  get disabled(): boolean { return this.hasAttribute('disabled') || this.field.disabled; }
  set disabled(value: boolean) { this.toggleAttribute('disabled', value); }
  get readOnly(): boolean { return this.hasAttribute('readonly'); }
  set readOnly(value: boolean) { this.toggleAttribute('readonly', value); }
  get required(): boolean { return this.hasAttribute('required'); }
  set required(value: boolean) { this.toggleAttribute('required', value); }
  get form(): HTMLFormElement | null { return this.field.internals.form; }
  get validity(): ValidityState { return this.field.internals.validity; }
  get validationMessage(): string { return this.field.internals.validationMessage; }
  checkValidity(): boolean { return this.field.internals.checkValidity(); }
  reportValidity(): boolean { return this.field.internals.reportValidity(); }
  setCustomValidity(message: string): void { this._customError = message; this.renderValue(); }
  connectedCallback(): void {
    this._stopLocale = watchLocale(this, () => this.renderValue());
    this.field.connect();
    this.renderValue();
  }
  disconnectedCallback(): void { this._stopLocale?.(); }
  attributeChangedCallback(_name: string, previous: string | null, next: string | null): void { if (previous !== next) this.renderValue(); }
  formDisabledCallback(disabled: boolean): void { this.field.disabled = disabled; this.renderValue(); }
  formResetCallback(): void { this._customError = ''; this.field.reset(); this.renderValue(); }
  formStateRestoreCallback(state: string | File | FormData | null): void { this.field.restore(state); }
  override focus(options?: FocusOptions): void { this.anchor.focus(options); }

  protected commit(value: T): void {
    if (this.disabled || this.readOnly || this.encode(value) === this.encode(this.value)) return;
    this.value = value;
    this.dispatchEvent(new CustomEvent('value-change', { detail: { value: this.value }, bubbles: true, composed: true }));
  }
  protected syncValue(value: string | FormData, empty: boolean, error = ''): void {
    this.field.setError(this._customError || error);
    this.field.sync(value, empty);
  }
  protected syncList(values: readonly string[]): void {
    const data = new FormData();
    if (this.name) for (const value of values) data.append(this.name, value);
    this.syncValue(data, values.length === 0);
  }
  protected abstract decode(value: string): T;
  protected abstract encode(value: T): string;
  protected abstract renderValue(): void;
}

export function decodeStringList(raw: string): string[] {
  try {
    const values: unknown = JSON.parse(raw);
    return Array.isArray(values) ? [...new Set(values.filter((value): value is string => typeof value === 'string' && !!value))] : [];
  } catch { return []; }
}

export function encodeStringList(values: readonly string[]): string {
  return JSON.stringify([...new Set(values.filter(Boolean))]);
}
