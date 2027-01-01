import { defineTabsComponents, type HYTabs } from './tabs.js';
import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

type PickerScalar = string | number;
export type HYPickableValue = PickerScalar | boolean | null | readonly PickerScalar[] | readonly (readonly PickerScalar[])[];
export interface HYPickerGroupTab {
  /** Matches the slot name of an inline picker. */
  readonly key: string;
  readonly label: string;
  readonly valueProperty?: 'value' | 'values' | 'multipleValues';
}
export interface HYPickerGroupDetail {
  readonly values: Readonly<Record<string, HYPickableValue>>;
}

type Binding = { key: string; element: HTMLElement; property: string };
type Snapshot = { binding: Binding; value: HYPickableValue };

interface GroupWheel extends HTMLElement {
  readonly canSettleSelection: boolean;
  settleSelection(): boolean;
}

function isWheel(element: HTMLElement): element is GroupWheel {
  return 'canSettleSelection' in element && 'settleSelection' in element && typeof element.settleSelection === 'function';
}

function isScalarArray(value: unknown): value is readonly PickerScalar[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string' || typeof item === 'number');
}

function copyValue(value: HYPickableValue): HYPickableValue {
  if (isScalarArray(value)) return [...value];
  if (Array.isArray(value)) return value.map(path => [...path]);
  return value;
}

export class HYPickerGroup extends HTMLElement {
  private readonly _tabs = document.createElement('hy-tabs') as HYTabs;
  private _noticeObserver: MutationObserver | undefined;
  private readonly _notice = document.createElement('div');
  private readonly _confirm = document.createElement('button');
  private readonly _cancel = document.createElement('button');
  private readonly _slots = new Map<string, HTMLSlotElement>();
  private _items: readonly HYPickerGroupTab[] = [];
  private _baseline = new Map<string, Snapshot>();
  private _stopLocale: (() => void) | undefined;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; font: inherit; }
      :host([hidden]) { display: none; }
      .actions { display: flex; justify-content: space-between; gap: var(--hy-space-4, 8px); margin-block: var(--hy-space-4, 8px); }
      button { min-block-size: var(--hy-mobile-target-size, 44px); padding-inline: var(--hy-space-6, 12px); background: var(--hy-surface-color, #171d27);
        border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-radius-md, 6px); color: var(--hy-text-color, #eef3ff); font: inherit; cursor: pointer; }
    `;
    const actions = document.createElement('div'); actions.className = 'actions'; actions.part.add('actions');
    this._confirm.type = this._cancel.type = 'button';
    this._confirm.part.add('confirm'); this._cancel.part.add('cancel');
    this._confirm.addEventListener('click', () => this.confirm());
    this._cancel.addEventListener('click', () => this.cancel());
    this._notice.setAttribute('role', 'status');
    this._notice.part.add('status');
    actions.append(this._cancel, this._confirm); root.append(style, this._tabs, this._notice, actions);
  }

  connectedCallback(): void {
    upgradeProperties(this, 'tabs');
    this._stopLocale = watchLocale(this, () => this._syncLabels());
    this._syncLabels();
    queueMicrotask(() => { if (this.isConnected) this._capture(true); });
  }
  disconnectedCallback(): void { this._clearNotice(); this._stopLocale?.(); this._stopLocale = undefined; }

  get tabs(): readonly HYPickerGroupTab[] { return this._items.map(item => ({ ...item })); }
  set tabs(value: readonly HYPickerGroupTab[]) {
    this._clearNotice();
    const items = new Map<string, HYPickerGroupTab>();
    for (const item of value) if (item.key && !items.has(item.key)) items.set(item.key, { ...item });
    this._items = [...items.values()];
    for (const [key, slot] of this._slots) {
      if (items.has(key)) continue;
      slot.remove(); this._slots.delete(key);
    }
    for (const key of items.keys()) {
      if (this._slots.has(key)) continue;
      const slot = document.createElement('slot'); slot.name = slot.slot = key;
      slot.addEventListener('slotchange', event => { if (event.target === slot) this._capture(true); });
      this._slots.set(key, slot); this._tabs.append(slot);
    }
    this._tabs.options = this._items.map(tab => ({ value: tab.key, label: tab.label }));
    this._capture(true);
  }

  /** Start an editing session with the values currently in the pickers. */
  begin(): void { this._clearNotice(); this._capture(false); }

  private _clearNotice(): void {
    this._noticeObserver?.disconnect();
    this._noticeObserver = undefined;
    this._notice.textContent = '';
  }

  private _capture(preserve: boolean): void {
    const next = new Map<string, Snapshot>();
    for (const binding of this._bindings()) {
      const previous = preserve ? this._baseline.get(binding.key) : undefined;
      if (previous?.binding.element === binding.element && previous.binding.property === binding.property) {
        next.set(binding.key, previous);
        continue;
      }
      const snapshot = binding.property === 'values' && binding.element.matches('hy-calendar[range]')
        ? { ...binding, property: 'multipleValues' } : binding;
      const value = this._read(snapshot);
      if (value !== undefined) next.set(binding.key, { binding, value });
    }
    this._baseline = next;
  }

  confirm(): boolean {
    const bindings = this._bindings();
    this._clearNotice();
    // A wheel may still be under a finger. Preflight all tabs before settling any.
    for (const preflight of [true, false]) {
      for (const { element, key } of bindings) {
        if (!isWheel(element) || (preflight ? element.canSettleSelection : element.settleSelection())) continue;
        this._tabs.value = key;
        this._notice.textContent = hyText(this, element.hasAttribute('loading') ? 'Loading…' : 'Please choose a value.');
        const observer = this._noticeObserver = new MutationObserver(() => {
          if (!this.contains(element) || !element.hasAttribute('loading')) this._clearNotice();
        });
        observer.observe(element, { attributes:true, attributeFilter:['loading','disabled','slot'] });
        observer.observe(this, { childList:true });
        if (element.shadowRoot) observer.observe(element.shadowRoot, { childList:true, subtree:true });
        return false;
      }
    }
    const data: Record<string, HYPickableValue> = Object.create(null);
    for (const binding of bindings) {
      const field = binding.element as HTMLElement & { checkValidity?(): boolean; reportValidity?(): boolean };
      if (field.checkValidity?.() === false) {
        this._tabs.value = binding.key;
        field.reportValidity?.();
        return false;
      }
      const value = this._read(binding);
      if (value !== undefined) data[binding.key] = value;
    }
    if (!Object.keys(data).length) return false;
    if (!this._emit('picker-confirm', data, true)) return false;
    this.begin();
    return true;
  }

  cancel(): void {
    this._clearNotice();
    this._capture(true);
    for (const { binding, value } of this._baseline.values()) {
      const property = binding.property === 'values' && binding.element.matches('hy-calendar[range]') ? 'multipleValues' : binding.property;
      Reflect.set(binding.element, property, copyValue(value));
    }
    const data: Record<string, HYPickableValue> = Object.create(null);
    for (const binding of this._bindings()) {
      const value = this._read(binding);
      if (value !== undefined) data[binding.key] = value;
    }
    this._emit('picker-cancel', data);
  }

  private _bindings(): Binding[] {
    return this._items.flatMap(tab => {
      const element = this._slots.get(tab.key)?.assignedElements({ flatten: true }).find(element => element instanceof HTMLElement) as HTMLElement | undefined;
      if (!element) return [];
      const range = element.hasAttribute('range') && 'values' in element;
      const multiple = element.hasAttribute('multiple');
      const property = tab.valueProperty ?? (isWheel(element) || range ? 'values'
        : multiple && 'multipleValues' in element ? 'multipleValues'
        : multiple && 'values' in element ? 'values' : 'value');
      return [{ key: tab.key, element, property }];
    });
  }

  private _read(binding: Binding): HYPickableValue | undefined {
    const value: unknown = Reflect.get(binding.element, binding.property);
    if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
    if (isScalarArray(value)) return [...value];
    if (Array.isArray(value) && value.every(isScalarArray)) return value.map(path => [...path]);
    return undefined;
  }

  private _emit(name: string, values: Readonly<Record<string, HYPickableValue>>, cancelable = false): boolean {
    return this.dispatchEvent(new CustomEvent<HYPickerGroupDetail>(name, { detail: { values }, cancelable, bubbles: true, composed: true }));
  }

  private _syncLabels(): void {
    this._confirm.textContent = hyText(this, 'Confirm'); this._cancel.textContent = hyText(this, 'Cancel');
  }
}

export function definePickerGroupComponents(): void {
  defineTabsComponents();
  if (!customElements.get('hy-picker-group')) customElements.define('hy-picker-group', HYPickerGroup);
}
