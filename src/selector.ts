import { selectionEntries } from './internal/form-control.js';
import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYSelectorOption {
  readonly label: string;
  readonly value: string;
  readonly description?: string;
  readonly disabled?: boolean;
}
export interface HYSelectorChangeDetail {
  readonly values: readonly string[];
  readonly option: HYSelectorOption;
}

/** Single- and multiple-choice tiles using native radio and checkbox semantics. */
export class HYSelector extends HTMLElement {
  static readonly formAssociated = true;
  static get observedAttributes(): string[] {
    return ['multiple', 'columns', 'disabled', 'name', 'required', 'value', 'aria-label'];
  }

  private readonly _internals = this.attachInternals();
  private readonly _group = document.createElement('div');
  private readonly _inputs = new Map<string, HTMLInputElement>();
  private _options: readonly HYSelectorOption[] = [];
  private _selected = new Set<string>();
  private _initial: string[] | undefined;
  private _formDisabled = false;
  private _stopLocale: (() => void) | undefined;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; font: inherit; color: var(--hy-text-color, #eef3ff); }
      :host([hidden]) { display: none; }
      .group { display: flex; flex-wrap: wrap; gap: var(--hy-selector-gap, var(--hy-space-4, 8px)); }
      :host([columns]) .group { display: grid; grid-template-columns: repeat(var(--_hy-selector-columns), minmax(0, 1fr)); }
      label { position: relative; display: grid; align-content: center; min-inline-size: 0; min-block-size: var(--hy-mobile-target-size, 44px);
        box-sizing: border-box; padding: var(--hy-space-4, 8px) var(--hy-space-6, 12px); border-radius: var(--hy-radius-md, 6px);
        border: 1px solid var(--hy-border-color, #3d4654); background: var(--hy-surface-color, #171d27); cursor: pointer; overflow-wrap: anywhere; }
      label:has(:checked) { color: var(--hy-active-text-color, #eef3ff); border-color: var(--hy-accent-color, #79a8ff); background: var(--hy-selected-bg-color, #273650); }
      label:has(:focus-visible) { outline: 2px solid var(--hy-focus-border-color, #79a8ff); outline-offset: 2px; }
      label:has(:disabled) { opacity: .55; cursor: default; }
      input { position: absolute; inline-size: 1px; block-size: 1px; clip-path: inset(50%); }
      small { color: var(--hy-secondary-text-color, #9aa8ba); font-size: var(--hy-font-size-sm, 12px); }
    `;
    this._group.className = 'group'; this._group.part.add('group'); root.append(style, this._group);
    this._group.addEventListener('input', event => event.stopPropagation());
    this._group.addEventListener('change', this._change);
  }

  connectedCallback(): void {
    upgradeProperties(this, 'multiple', 'options', 'value', 'values', 'disabled', 'columns');
    this._initial ??= [...this._selected];
    this._stopLocale = watchLocale(this, () => this._sync());
    this._render();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = undefined; }
  attributeChangedCallback(name: string, before: string | null, value: string | null): void {
    if (before === value) return;
    if (name === 'value') this._selected = new Set(value ? [value] : []);
    if (name === 'multiple') this._render();
    else this._sync();
  }

  get options(): readonly HYSelectorOption[] { return this._options.map(option => ({ ...option })); }
  set options(value: readonly HYSelectorOption[]) {
    const options = new Map<string, HYSelectorOption>();
    for (const item of value) if (item.value && !options.has(item.value)) options.set(item.value, { ...item });
    this._options = [...options.values()];
    this._render();
  }
  get values(): string[] {
    const selected = this._options.filter(option => this._selected.has(option.value)).map(option => option.value);
    return this.multiple ? selected : selected.slice(0, 1);
  }
  set values(value: readonly string[]) {
    this._selected = new Set(this.multiple ? value : value.slice(0, 1));
    this._sync();
  }
  get value(): string { return this.values[0] ?? ''; }
  set value(value: string) { this.values = value ? [value] : []; }
  get multiple(): boolean { return this.hasAttribute('multiple'); }
  set multiple(value: boolean) { this.toggleAttribute('multiple', value); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', value); }
  get columns(): number {
    const count = Number(this.getAttribute('columns') ?? 1);
    return Number.isFinite(count) ? Math.min(12, Math.max(1, Math.floor(count))) : 1;
  }
  set columns(value: number) { this.setAttribute('columns', String(value)); }

  formDisabledCallback(disabled: boolean): void { this._formDisabled = disabled; this._sync(); }
  formResetCallback(): void { this.values = this._initial ?? []; }
  formStateRestoreCallback(state: string | File | FormData): void {
    if (state instanceof FormData) this.values = [...state.values()].filter(value => typeof value === 'string');
    else if (typeof state === 'string') this.value = state;
  }
  checkValidity(): boolean { return this._internals.checkValidity(); }
  reportValidity(): boolean { return this._internals.reportValidity(); }
  override focus(options?: FocusOptions): void {
    const enabled = [...this._inputs.values()].filter(input => !input.disabled);
    (enabled.find(input => input.checked) ?? enabled[0])?.focus(options);
  }

  private _render(): void {
    const active = this.shadowRoot?.activeElement;
    const focusedValue = active instanceof HTMLInputElement ? active.value : undefined;
    this._inputs.clear();
    const rows = this._options.map(option => {
      const label = document.createElement('label'); label.part.add('option');
      const input = document.createElement('input');
      input.type = this.multiple ? 'checkbox' : 'radio'; input.name = 'selector'; input.value = option.value;
      const text = document.createElement('span'); text.textContent = option.label;
      label.append(input, text);
      if (option.description) {
        const description = document.createElement('small'); description.textContent = option.description; label.append(description);
      }
      this._inputs.set(option.value, input);
      return label;
    });
    this._group.replaceChildren(...rows);
    this._sync();
    if (focusedValue !== undefined) {
      const focused = this._inputs.get(focusedValue);
      if (focused && !focused.disabled) focused.focus({ preventScroll: true });
      else this.focus({ preventScroll: true });
    }
  }

  private _sync(): void {
    const values = new Set(this.values);
    const disabled = this.disabled || this._formDisabled;
    this._group.style.setProperty('--_hy-selector-columns', String(this.columns));
    this._group.setAttribute('role', this.multiple ? 'group' : 'radiogroup');
    this._group.setAttribute('aria-label', this.getAttribute('aria-label') ?? hyText(this, 'Select an option'));
    const name = this.getAttribute('name');
    const data = new FormData();
    const available: string[] = [];
    for (const option of this._options) {
      const input = this._inputs.get(option.value);
      if (!input) continue;
      input.disabled = disabled || Boolean(option.disabled);
      input.checked = values.has(option.value);
      if (input.checked && !input.disabled) {
        available.push(option.value);
        if (name) data.append(name, option.value);
      }
    }
    this._internals.setFormValue(disabled || !name ? null : data);
    const missing = !disabled && this.hasAttribute('required') && !available.length;
    selectionEntries.set(this, { values: available, ...(missing && { error: hyText(this, 'Please choose a value.') }) });
    if (missing) {
      const anchor = [...this._inputs.values()].find(input => !input.disabled);
      this._internals.setValidity({ valueMissing: true }, hyText(this, 'Please choose a value.'), anchor);
    } else this._internals.setValidity({});
  }

  private _change = (event: Event): void => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.disabled) return;
    event.stopPropagation();
    const option = this._options.find(option => option.value === input.value);
    if (!option) return;
    this.values = this.multiple
      ? input.checked ? [...this.values, input.value] : this.values.filter(value => value !== input.value)
      : [input.value];
    const selection = { values: this.values, option: { ...option } };
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new CustomEvent<HYSelectorChangeDetail>('value-change', {
      detail: selection, bubbles: true, composed: true,
    }));
  };
}

export function defineSelectorComponents(): void {
  if (!customElements.get('hy-selector')) customElements.define('hy-selector', HYSelector);
}
