import { hyText, watchLocale } from './internal/locale.js';
import { HYValueField } from './internal/value-field.js';

export interface HYInputNumberChangeDetail {
  readonly value: number | null;
}

const numberSyntax = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/iu;

export class HYInputNumber extends HTMLElement {
  static readonly formAssociated = true;
  static get observedAttributes(): string[] {
    return ['value', 'min', 'max', 'step', 'precision', 'step-strict', 'unit', 'disabled', 'readonly', 'required', 'aria-label'];
  }

  private readonly _input = document.createElement('input');
  private readonly _decrease = document.createElement('button');
  private readonly _increase = document.createElement('button');
  private readonly _unit = document.createElement('span');
  private readonly _field = new HYValueField(this, this._input, () => this.getAttribute('value') ?? '', value => { this.value = value; });
  private _formatter: ((value: number) => string) | null = null;
  private _parser: ((text: string) => number | null) | null = null;
  private _customError = '';
  private _draftError = '';
  private _editing = false;
  private _editStart: number | null = null;
  private _reflectingValue = false;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: inline-block; color: var(--hy-text-color, #d8e2f2); font: var(--hy-font-size-sm, 12px) var(--hy-font-family, system-ui); }
      .control { display: flex; align-items: stretch; min-height: var(--hy-default-control-height, var(--hy-control-height-sm, 28px)); border: 1px solid var(--hy-border-color, #303746); border-radius: var(--hy-radius-sm, 4px); background: var(--hy-input-bg-color, #121822); }
      input, button { background: transparent; color: inherit; border: 0; font: inherit; }
      input { width: 8em; min-width: 0; padding-inline: var(--hy-space-3, 6px); }
      button { min-width: 32px; cursor: pointer; }
      button:disabled { opacity: .55; cursor: default; }
      [part="unit"] { align-self: center; color: var(--hy-muted-text-color, #8290a3); }
      :focus-visible { outline: 2px solid var(--hy-focus-border-color, #79a8ff); outline-offset: -2px; }
    `;
    const control = document.createElement('div');
    control.className = 'control';
    control.part.add('control');
    this._input.inputMode = 'decimal';
    this._input.setAttribute('role', 'spinbutton');
    this._input.part.add('input');
    this._decrease.type = this._increase.type = 'button';
    this._decrease.part.add('decrease');
    this._increase.part.add('increase');
    this._decrease.textContent = '−';
    this._increase.textContent = '+';
    this._decrease.setAttribute('aria-label', hyText(this, 'Decrease'));
    this._increase.setAttribute('aria-label', hyText(this, 'Increase'));
    this._unit.part.add('unit');
    this._unit.setAttribute('aria-hidden', 'true');
    control.append(this._decrease, this._input, this._unit, this._increase);
    root.append(style, control);

    this._input.addEventListener('focus', () => {
      this._editing = true;
      this._editStart = this.value;
      if (!this._draftError) this._input.value = this.value === null ? '' : String(this.value);
    });
    this._input.addEventListener('blur', () => {
      if (this._editing && !this._draftError) this._commitText();
      this._editing = false;
      this._sync();
    });
    this._input.addEventListener('input', () => {
      const text = this._input.value.trim();
      const value = this._parse(text);
      const normalized = value === null ? null : this._normalized(value);
      if (value === null && text || normalized !== null && !Number.isFinite(normalized)) {
        this._draftError = hyText(this, value === null ? 'Enter a valid number.' : 'Value is outside the allowed range.');
        this._sync();
        return;
      }
      this._setValue(normalized, true);
    });
    this._input.addEventListener('keydown', event => {
      if (event.isComposing || this.disabled || this.readOnly) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        this._stepBy(event.key === 'ArrowUp' ? 1 : -1);
      } else if (event.key === 'Enter') {
        event.preventDefault();
        this._commitText();
      } else if (event.key === 'Escape' && this._draftError) {
        this._draftError = '';
        this._input.value = nullValue(this.value);
        this._sync();
      }
    });
    for (const [button, delta] of [[this._decrease, -1], [this._increase, 1]] as const) {
      button.addEventListener('pointerdown', event => event.preventDefault());
      button.addEventListener('click', () => this._stepBy(delta));
    }
  }

  private _stopLocale: (() => void) | null = null;
  connectedCallback(): void { this._stopLocale?.(); this._stopLocale = watchLocale(this, () => this._sync()); this._field.connect(); this._sync(); }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null; this._editing = false; }
  attributeChangedCallback(name: string): void {
    if (this._reflectingValue) return;
    if (name === 'value') this._replaceDraft();
    this._sync();
  }
  get value(): number | null { return this._finite(this.getAttribute('value')); }
  set value(value: number | string | null) { this._setValue(this._finite(value)); }
  get min(): number { return this._finite(this.getAttribute('min')) ?? -Infinity; }
  set min(value: number) { this.setAttribute('min', String(value)); }
  get max(): number { return this._finite(this.getAttribute('max')) ?? Infinity; }
  set max(value: number) { this.setAttribute('max', String(value)); }
  get step(): number { const value = this._finite(this.getAttribute('step')); return value && value > 0 ? value : 1; }
  set step(value: number) { this.setAttribute('step', String(value)); }
  get precision(): number | null {
    const value = this._finite(this.getAttribute('precision'));
    return value !== null ? Math.max(0, Math.min(15, Math.floor(value))) : null;
  }
  set precision(value: number | null) { if (value === null) this.removeAttribute('precision'); else this.setAttribute('precision', String(value)); }
  get stepStrict(): boolean { return this.hasAttribute('step-strict'); }
  set stepStrict(value: boolean) { this.toggleAttribute('step-strict', value); }
  get unit(): string { return this.getAttribute('unit') ?? ''; }
  set unit(value: string) { this.setAttribute('unit', value); }
  get disabled(): boolean { return this.hasAttribute('disabled') || this._field.disabled; }
  set disabled(value: boolean) { this.toggleAttribute('disabled', value); }
  get readOnly(): boolean { return this.hasAttribute('readonly'); }
  set readOnly(value: boolean) { this.toggleAttribute('readonly', value); }
  get formatter(): ((value: number) => string) | null { return this._formatter; }
  set formatter(value: ((value: number) => string) | null) { this._formatter = value; this._sync(); }
  get parser(): ((text: string) => number | null) | null { return this._parser; }
  set parser(value: ((text: string) => number | null) | null) { this._parser = value; }
  get form(): HTMLFormElement | null { return this._field.internals.form; }
  get validity(): ValidityState { return this._field.internals.validity; }
  get validationMessage(): string { return this._field.internals.validationMessage; }
  checkValidity(): boolean { return this._field.internals.checkValidity(); }
  reportValidity(): boolean { return this._field.internals.reportValidity(); }
  setCustomValidity(message: string): void { this._customError = message; this._sync(); }
  formDisabledCallback(disabled: boolean): void { this._field.disabled = disabled; this._sync(); }
  formResetCallback(): void { this._customError = ''; this._editing = false; this._field.reset(); this._sync(); }
  formStateRestoreCallback(state: string | File | FormData | null): void { this._field.restore(state); }
  override focus(options?: FocusOptions): void { this._input.focus(options); }

  private _finite(value: number | string | null): number | null {
    if (value === null || typeof value === 'string' && !numberSyntax.test(value.trim())) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }
  private _parse(text: string): number | null {
    if (!text) return null;
    if (!this._parser) return this._finite(text);
    try { return this._finite(this._parser(text)); } catch { return null; }
  }
  private _replaceDraft(): void {
    this._draftError = '';
    this._editStart = this.value;
    if (this._editing) this._input.value = nullValue(this.value);
  }
  private _setValue(value: number | null, keepDraft = false): void {
    this._draftError = '';
    this._reflectingValue = true;
    if (value === null || !Number.isFinite(value)) this.removeAttribute('value');
    else this.setAttribute('value', String(value));
    this._reflectingValue = false;
    if (!keepDraft) this._replaceDraft();
    this._sync();
  }
  private _normalized(value: number): number {
    const precision = this.precision;
    if (this.stepStrict) return this._strictValue(Math.round(this._stepIndex(value)));
    if (precision === null) return Math.min(this.max, Math.max(this.min, Number(value.toPrecision(15))));
    const unit = 10 ** -precision;
    let min = Number(this.min.toFixed(precision));
    let max = Number(this.max.toFixed(precision));
    if (min < this.min) min = Number((min + unit).toFixed(precision));
    if (max > this.max) max = Number((max - unit).toFixed(precision));
    return min <= max ? Math.min(max, Math.max(min, Number(value.toFixed(precision)))) : NaN;
  }
  private get _origin(): number { return Number.isFinite(this.min) ? this.min : 0; }
  private _gridValue(index: number): number {
    const origin = this._origin;
    const step = this.step;
    const places = Math.max(0, decimalPlaces(step), decimalPlaces(origin));
    const value = origin + index * step;
    return places <= 100 ? Number(value.toFixed(places)) : value;
  }
  private _stepIndex(value: number): number {
    const index = (value - this._origin) / this.step;
    if (!Number.isFinite(index)) return index;
    const nearest = Math.round(index);
    const onGrid = this._gridValue(nearest);
    const tolerance = Math.min(this.step / 4, Number.EPSILON * Math.max(Math.abs(onGrid), Math.abs(value)) * 2);
    return Math.abs(onGrid - value) <= tolerance ? nearest : index;
  }
  private _strictValue(index: number): number {
    let last = Math.floor(this._stepIndex(this.max));
    if (this._gridValue(last) > this.max) last--;
    const first = Number.isFinite(this.min) ? 0 : -Infinity;
    return first <= last ? this._gridValue(Math.min(last, Math.max(first, index))) : NaN;
  }
  private _stepped(delta: number): number {
    const base = this.value ?? this._origin;
    if (!this.stepStrict) return this._normalized(base + delta * this.step);
    const ratio = this._stepIndex(base);
    return this._strictValue(delta > 0 ? Math.floor(ratio) + 1 : Math.ceil(ratio) - 1);
  }
  private _stepBy(delta: number): void {
    if (this.disabled || this.readOnly) return;
    const next = this._stepped(delta);
    if (!Number.isFinite(next) || this.value !== null && (next - this.value) * delta <= 0) return;
    this._setValue(next);
    this._emit();
  }
  private _commitText(): void {
    if (this._draftError) { this.reportValidity(); return; }
    const changed = this.value !== this._editStart;
    this._replaceDraft();
    if (changed) this._emit();
  }
  private _sync(): void {
    this._decrease.setAttribute('aria-label', hyText(this, 'Decrease'));
    this._increase.setAttribute('aria-label', hyText(this, 'Increase'));
    const value = this.value;
    const text = nullValue(value);
    this._input.disabled = this.disabled;
    this._input.readOnly = this.readOnly;
    this._input.setAttribute('aria-label', this.getAttribute('aria-label') ?? hyText(this, 'Number'));
    this._unit.textContent = this.unit;
    this._unit.hidden = !this.unit;
    if (!this._editing && !this._draftError) {
      const fixed = value !== null && this.precision !== null ? value.toFixed(this.precision) : text;
      this._input.value = value === null ? '' : this._formatter?.(value) ?? (Number(fixed) !== value ? text : fixed);
    }
    for (const [key, number] of [['min', this.min], ['max', this.max], ['now', value]] as const) {
      if (number !== null && Number.isFinite(number)) this._input.setAttribute('aria-value' + key, String(number));
      else this._input.removeAttribute('aria-value' + key);
    }
    const lower = this._stepped(-1);
    const upper = this._stepped(1);
    this._decrease.disabled = this.disabled || this.readOnly || !Number.isFinite(lower) || value !== null && lower >= value;
    this._increase.disabled = this.disabled || this.readOnly || !Number.isFinite(upper) || value !== null && upper <= value;
    const steps = value === null || !this.stepStrict ? 0 : this._stepIndex(value);
    const error = value !== null && (value < this.min || value > this.max) ? hyText(this, 'Value is outside the allowed range.')
      : !Number.isInteger(steps) ? hyText(this, 'Value does not match the step.') : '';
    this._field.setError(this._customError || this._draftError || error);
    this._field.sync(text, value === null);
  }

  private _emit(): void {
    this.dispatchEvent(new CustomEvent<HYInputNumberChangeDetail>('value-change', { detail: { value: this.value }, bubbles: true, composed: true }));
  }
}

function nullValue(value: number | null): string { return value === null ? '' : String(value); }
function decimalPlaces(value: number): number {
  const [mantissa, exponent = '0'] = String(value).split('e');
  return (mantissa?.split('.')[1]?.length ?? 0) - Number(exponent);
}

export function defineInputNumberComponents(): void {
  if (!customElements.get('hy-input-number')) customElements.define('hy-input-number', HYInputNumber);
}
