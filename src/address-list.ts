import type { HYAddress } from './address-edit.js';
import { defineCellComponents, type HYCell } from './cell.js';
import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYAddressListItem extends HYAddress {
  readonly id: string;
  readonly disabled?: boolean;
}

export class HYAddressList extends HTMLElement {
  private readonly _rows = document.createElement('div');
  private readonly _empty = document.createElement('slot');
  private _items: readonly HYAddressListItem[] = [];
  private _stopLocale: (() => void) | undefined;

  static get observedAttributes(): string[] { return ['value', 'disabled']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; }
      :host([hidden]), [hidden] { display: none; }
      .row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: stretch; }
      .row[data-selected] { background: var(--hy-selected-bg-color, #273650); }
      button { font: inherit; color: var(--hy-accent-color, #79a8ff); background: transparent; border: 0;
        min-block-size: var(--hy-mobile-target-size, 44px); padding-inline: var(--hy-space-6, 12px); cursor: pointer; }
    `;
    this._rows.part.add('rows'); this._rows.setAttribute('role', 'list');
    this._empty.name = 'empty';
    root.append(style, this._rows, this._empty);
  }

  connectedCallback(): void {
    upgradeProperties(this, 'items', 'value');
    this._stopLocale = watchLocale(this, () => this._render());
    this._render();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = undefined; }
  attributeChangedCallback(name: string): void {
    if (name === 'value') this._syncSelection(); else this._render();
  }

  get value(): string { return this.getAttribute('value') ?? ''; }
  set value(value: string) { if (value) this.setAttribute('value', value); else this.removeAttribute('value'); }
  get items(): readonly HYAddressListItem[] { return this._items.map(item => ({ ...item, region: [...item.region] })); }
  set items(value: readonly HYAddressListItem[]) {
    const items = new Map<string, HYAddressListItem>();
    for (const item of value) if (item.id && !items.has(item.id)) items.set(item.id, { ...item, region: [...item.region] });
    this._items = [...items.values()]; this._render();
  }

  private _syncSelection(): void {
    for (const row of this._rows.children) {
      const selected = (row as HTMLElement).dataset.id === this.value;
      row.toggleAttribute('data-selected', selected);
      if (selected) row.firstElementChild?.setAttribute('aria-current', 'true');
      else row.firstElementChild?.removeAttribute('aria-current');
    }
  }

  private _render(): void {
    const disabled = this.hasAttribute('disabled');
    this._empty.hidden = Boolean(this._items.length);
    this._empty.textContent = hyText(this, 'No data');
    this._rows.replaceChildren(...this._items.map(item => {
      const row = document.createElement('div'); row.className = 'row'; row.dataset.id = item.id; row.setAttribute('role', 'listitem');
      const cell = document.createElement('hy-cell') as HYCell;
      cell.toggleAttribute('clickable', true); cell.toggleAttribute('disabled', disabled || Boolean(item.disabled));
      cell.setAttribute('label', [item.recipient, item.phone, item.isDefault ? hyText(this, 'Default address') : ''].filter(Boolean).join(' · '));
      cell.setAttribute('description', [item.regionLabel?.trim() || item.region.join(' '), item.street].filter(Boolean).join(' '));
      cell.addEventListener('cell-activate', () => {
        if (disabled || item.disabled || item.id === this.value) return;
        if (this._emit('address-select', item, true)) this.value = item.id;
      });
      const edit = document.createElement('button'); edit.type = 'button'; edit.disabled = disabled;
      edit.part.add('edit'); edit.textContent = hyText(this, 'Edit'); edit.setAttribute('aria-label', `${edit.textContent} ${item.recipient}`);
      edit.addEventListener('click', () => this._emit('address-edit', item));
      row.append(cell, edit);
      return row;
    }));
    this._syncSelection();
  }

  private _emit(name: string, item: HYAddressListItem, cancelable = false): boolean {
    return this.dispatchEvent(new CustomEvent<HYAddressListItem>(name, {
      detail: { ...item, region: [...item.region] }, bubbles: true, composed: true, cancelable,
    }));
  }
}

export function defineAddressListComponents(): void {
  defineCellComponents();
  if (!customElements.get('hy-address-list')) customElements.define('hy-address-list', HYAddressList);
}
