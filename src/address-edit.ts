import { defineAreaPickerComponents, type HYAreaPicker } from './area-picker.js';
import type { HYCascaderLoadChildren, HYCascaderOption, HYCascaderValue } from './cascader.js';
import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYAddress {
  readonly id?: string;
  readonly recipient: string;
  readonly phone: string;
  readonly region: readonly HYCascaderValue[];
  readonly regionLabel?: string;
  readonly street: string;
  readonly isDefault?: boolean;
}

export class HYAddressEdit extends HTMLElement {
  private readonly _form = document.createElement('form');
  private readonly _recipient = document.createElement('input');
  private readonly _phone = document.createElement('input');
  private readonly _region = document.createElement('hy-area-picker') as HYAreaPicker;
  private readonly _regionLabel = document.createElement('span');
  private readonly _street = document.createElement('textarea');
  private readonly _default = document.createElement('input');
  private readonly _save = document.createElement('button');
  private readonly _delete = document.createElement('button');
  private _id: string | undefined;
  private _displayRegion = '';
  private _unresolvedRegion: readonly HYCascaderValue[] | undefined;
  private _initial: HYAddress | undefined;
  private _stopLocale: (() => void) | undefined;
  private readonly _labels = new Map<string, HTMLElement>();

  static get observedAttributes(): string[] { return ['disabled', 'show-delete', 'hide-default']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; color: var(--hy-text-color, #eef3ff); font: inherit; }
      :host([hidden]), [hidden] { display: none; }
      form, label, .region { display: grid; gap: var(--hy-space-3, 6px); min-inline-size: 0; }
      form { gap: var(--hy-space-6, 12px); }
      input:not([type="checkbox"]), textarea, button { box-sizing: border-box; font: inherit; color: inherit; min-block-size: var(--hy-mobile-target-size, 44px);
        background: var(--hy-input-bg-color, #171d27); border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-radius-md, 6px); padding: var(--hy-space-4, 8px); }
      input:not([type="checkbox"]), textarea { inline-size: 100%; font-size: max(16px, 1em); }
      .check, .actions { display: flex; align-items: center; gap: var(--hy-space-4, 8px); }
      :host([hide-default]) .check { display: none; }
      .actions { flex-wrap: wrap; }
    `;
    this._recipient.autocomplete = 'name'; this._phone.type = 'tel'; this._phone.autocomplete = 'tel';
    this._street.autocomplete = 'street-address'; this._street.rows = 2;
    this._recipient.required = this._phone.required = this._street.required = true;
    this._region.setAttribute('required', ''); this._region.part.add('region');
    this._default.type = 'checkbox'; this._save.type = 'submit'; this._delete.type = 'button';
    const region = document.createElement('div'); region.className = 'region'; region.append(this._regionLabel, this._region);
    this._labels.set('Region', this._regionLabel);
    const actions = document.createElement('div'); actions.className = 'actions'; actions.part.add('actions');
    actions.append(this._save, this._delete);
    const defaultRow = this._label('Default address', this._default); defaultRow.className = 'check';
    this._form.append(this._label('Recipient', this._recipient), this._label('Phone', this._phone),
      region, this._label('Street address', this._street), defaultRow, actions);
    root.append(style, this._form);
    this._region.addEventListener('value-change', event => {
      const options = (event as CustomEvent<{ options: readonly HYCascaderOption[] }>).detail.options;
      this._unresolvedRegion = undefined;
      this._displayRegion = options.map(option => option.label).join(' ');
      this._sync();
    });
    this._form.addEventListener('submit', event => { event.preventDefault(); this.save(); });
    this._delete.addEventListener('click', () => this._emit('address-delete'));
  }

  connectedCallback(): void {
    upgradeProperties(this, 'areaOptions', 'loadAreaChildren', 'value');
    this._stopLocale = watchLocale(this, () => this._sync());
    this._sync();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = undefined; }
  attributeChangedCallback(): void { this._sync(); }

  get areaOptions(): readonly HYCascaderOption[] { return this._region.options; }
  set areaOptions(value: readonly HYCascaderOption[]) {
    const region = this._unresolvedRegion ?? this._region.value;
    this._region.options = value;
    this._setRegion(region);
    this._sync();
  }
  get loadAreaChildren(): HYCascaderLoadChildren | null { return this._region.loadChildren; }
  set loadAreaChildren(value: HYCascaderLoadChildren | null) { this._region.loadChildren = value; }

  private _regionName(): string {
    const fallback = this._displayRegion.trim();
    const labels = [];
    let options = this._region.options;
    for (const value of this._unresolvedRegion ?? this._region.value) {
      const option = options.find(item => item.value === value);
      if (!option) return fallback;
      labels.push(option.label);
      options = option.children ?? [];
    }
    return labels.join(' ') || fallback;
  }

  get value(): HYAddress {
    const regionLabel = this._regionName();
    return {
      ...(this._id === undefined ? {} : { id: this._id }),
      recipient: this._recipient.value.trim(), phone: this._phone.value.trim(),
      region: this._unresolvedRegion ? [...this._unresolvedRegion] : this._region.value, ...(regionLabel && { regionLabel }), street: this._street.value.trim(), isDefault: this._default.checked,
    };
  }
  set value(address: HYAddress | null) {
    this._initial = address ? { ...address, region: [...address.region] } : undefined;
    this._display(address);
  }

  reset(): void { this._display(this._initial ?? null); }

  save(): boolean {
    if (this.hasAttribute('disabled')) return false;
    for (const field of [this._recipient, this._phone, this._street]) {
      if (!field.value.trim()) field.value = '';
    }
    return this._form.reportValidity() && this._emit('address-save');
  }

  private _display(address: HYAddress | null): void {
    this._id = address?.id; this._recipient.value = address?.recipient ?? '';
    this._phone.value = address?.phone ?? ''; this._setRegion(address?.region ?? []);
    this._displayRegion = address?.regionLabel ?? ''; this._street.value = address?.street ?? '';
    this._default.checked = Boolean(address?.isDefault); this._sync();
  }

  private _setRegion(path: readonly HYCascaderValue[]): void {
    this._region.value = path;
    this._unresolvedRegion = this._region.value.length === path.length ? undefined : [...path];
  }

  private _label(key: string, field: HTMLInputElement | HTMLTextAreaElement): HTMLLabelElement {
    const label = document.createElement('label');
    const text = document.createElement('span'); this._labels.set(key, text);
    label.append(text, field);
    return label;
  }

  private _sync(): void {
    const disabled = this.hasAttribute('disabled');
    this._recipient.disabled = this._phone.disabled = this._street.disabled = this._default.disabled =
      this._region.disabled = this._save.disabled = this._delete.disabled = disabled;
    this._delete.hidden = !this.hasAttribute('show-delete') || this._id === undefined;
    this._save.textContent = hyText(this, 'Save'); this._delete.textContent = hyText(this, 'Delete');
    this._region.toggleAttribute('required', !this._unresolvedRegion);
    const preserved = this._unresolvedRegion && this._displayRegion;
    this._region.setAttribute('aria-label', preserved ? `${hyText(this, 'Region')}, ${preserved}` : hyText(this, 'Region'));
    if (preserved) this._region.placeholder = preserved;
    else this._region.removeAttribute('placeholder');
    for (const [key, label] of this._labels) label.textContent = hyText(this, key);
  }

  private _emit(name: string): boolean {
    return this.dispatchEvent(new CustomEvent<HYAddress>(name, {
      detail: this.value, bubbles: true, composed: true, cancelable: true,
    }));
  }
}

export function defineAddressEditComponents(): void {
  defineAreaPickerComponents();
  if (!customElements.get('hy-address-edit')) customElements.define('hy-address-edit', HYAddressEdit);
}
