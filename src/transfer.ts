import { HYEditableValue, HY_EDITOR_STYLES, HY_VALUE_ATTRIBUTES, decodeStringList, encodeStringList } from './internal/editable-value.js';
import { hyText } from './internal/locale.js';
import { finiteNumber } from './internal/numbers.js';

export interface HYTransferOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}
export interface HYTransferChangeDetail { readonly value: readonly string[]; }
export type HYTransferSide = 'source' | 'target';
export type HYTransferTargetOrder = 'original' | 'append' | 'prepend';
export interface HYTransferCheckedKeys {
  readonly source: readonly string[];
  readonly target: readonly string[];
}
export interface HYTransferCheckedChangeDetail extends HYTransferCheckedKeys { readonly side: HYTransferSide; }

interface TransferPanel {
  readonly heading: HTMLElement;
  readonly filter: HTMLInputElement;
  readonly toggle: HTMLInputElement;
  readonly bulkLabel: HTMLLabelElement;
  readonly list: HTMLUListElement;
  readonly status: HTMLElement;
  readonly picked: Set<string>;
  readonly pagination: HTMLElement;
  readonly previous: HTMLButtonElement;
  readonly next: HTMLButtonElement;
  readonly pageLabel: HTMLElement;
  page: number;
  visible: HYTransferOption[];
}

export class HYTransfer extends HYEditableValue<string[], HTMLButtonElement> {
  static get observedAttributes(): string[] { return [...HY_VALUE_ATTRIBUTES, 'searchable', 'source-label', 'target-label', 'target-order', 'one-way', 'page-size']; }
  private _options: HYTransferOption[] = [];
  private readonly _remove = document.createElement('button');
  private readonly _panels: Record<HYTransferSide, TransferPanel>;
  private _filterMethod: ((query: string, option: HYTransferOption, side: HYTransferSide) => boolean) | null = null;
  private _renderItem: ((option: HYTransferOption, side: HYTransferSide) => Node | string) | null = null;
  private _checkedKeys: HYTransferCheckedKeys | null = null;

  constructor() {
    super(document.createElement('button'));
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = HY_EDITOR_STYLES + `
      :host { display: block; }
      .transfer { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: var(--hy-space-3, 6px); }
      section { display: grid; grid-template-rows: auto auto auto minmax(0, 1fr) auto auto; min-inline-size: 0; padding: var(--hy-space-3, 6px); border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-radius-sm, 4px); }
      h3 { margin: 0; font: inherit; font-weight: 600; }
      [part="search"] { min-inline-size: 0; inline-size: 100%; margin-block: var(--hy-space-2, 4px); }
      .actions { display: grid; align-content: center; gap: var(--hy-space-2, 4px); }
      ul { min-block-size: 4rem; max-block-size: var(--hy-transfer-list-height, 13rem); margin: 0; padding: 0; overflow: auto; list-style: none; }
      label { display: flex; align-items: center; gap: var(--hy-space-2, 4px); overflow-wrap: anywhere; }
      :host(:dir(rtl)) .actions button { transform: scaleX(-1); }
      [part="status"] { color: var(--hy-muted-text-color, #8290a3); }
    `;
    const layout = document.createElement('div'); layout.className = 'transfer';
    const source = document.createElement('section'); source.part.add('source');
    const target = document.createElement('section'); target.part.add('target');
    const actions = document.createElement('div'); actions.className = 'actions';
    this.anchor.type = this._remove.type = 'button';
    this.anchor.textContent = '→'; this.anchor.part.add('move-to-target');
    this._remove.textContent = '←'; this._remove.part.add('move-to-source');
    actions.append(this.anchor, this._remove);
    this._panels = { source: this._panel(source, 'source'), target: this._panel(target, 'target') };
    layout.append(source, actions, target); root.append(style, layout);
    this.anchor.addEventListener('click', () => this._move('source'));
    this._remove.addEventListener('click', () => this._move('target'));
  }
  get options(): HYTransferOption[] { return this._options.map(option => ({ ...option })); }
  set options(value: readonly HYTransferOption[]) {
    const seen = new Set<string>();
    this._options = value.filter(option => option.value && !seen.has(option.value) && seen.add(option.value)).map(option => ({ ...option }));
    this.renderValue();
  }
  get values(): string[] { return this.value; }
  set values(value: readonly string[]) { this.value = [...value]; }
  get targetOrder(): HYTransferTargetOrder {
    const value = this.getAttribute('target-order');
    return value === 'append' || value === 'prepend' ? value : 'original';
  }
  set targetOrder(value: HYTransferTargetOrder) { this.setAttribute('target-order', value); }
  get checkedKeys(): HYTransferCheckedKeys {
    return { source: [...this._panels.source.picked], target: [...this._panels.target.picked] };
  }
  set checkedKeys(value: HYTransferCheckedKeys | null) {
    this._checkedKeys = value ? { source: [...value.source], target: [...value.target] } : null;
    this.renderValue();
  }
  get searchable(): boolean { return this.hasAttribute('searchable'); }
  get oneWay(): boolean { return this.hasAttribute('one-way'); }
  set oneWay(value: boolean) { this.toggleAttribute('one-way', value); }
  get pageSize(): number { return Math.max(0, Math.floor(finiteNumber(this.getAttribute('page-size'), 0))); }
  set pageSize(value: number) { this.setAttribute('page-size', String(value)); }
  set searchable(value: boolean) { this.toggleAttribute('searchable', value); }
  get filterMethod(): ((query: string, option: HYTransferOption, side: HYTransferSide) => boolean) | null { return this._filterMethod; }
  set filterMethod(value: ((query: string, option: HYTransferOption, side: HYTransferSide) => boolean) | null) { this._filterMethod = value; this.renderValue(); }
  get renderItem(): ((option: HYTransferOption, side: HYTransferSide) => Node | string) | null { return this._renderItem; }
  set renderItem(value: ((option: HYTransferOption, side: HYTransferSide) => Node | string) | null) { this._renderItem = value; this.renderValue(); }
  protected decode(value: string): string[] { return decodeStringList(value); }
  protected encode(value: string[]): string { return encodeStringList(value); }
  override focus(options?: FocusOptions): void {
    this._focusPanel(this._panels.source, this.searchable ? undefined : '', options);
  }
  override formResetCallback(): void {
    for (const panel of Object.values(this._panels)) { panel.picked.clear(); panel.filter.value = ''; }
    super.formResetCallback();
    if (this._checkedKeys) this._changeChecked('source', new Set(), true);
  }
  private _panel(section: HTMLElement, side: HYTransferSide): TransferPanel {
    const heading = document.createElement('h3');
    const filter = document.createElement('input'); filter.type = 'search'; filter.part.add('search');
    const toggle = document.createElement('input'); toggle.type = 'checkbox';
    const bulkLabel = document.createElement('label'); bulkLabel.append(toggle, document.createElement('span'));
    const list = document.createElement('ul'); list.part.add('list'); list.tabIndex = -1;
    const status = document.createElement('span'); status.part.add('status'); status.setAttribute('role', 'status');
    const pagination = document.createElement('nav'); pagination.part.add('pagination');
    const previous = document.createElement('button'); const next = document.createElement('button');
    previous.type = next.type = 'button'; previous.textContent = '‹'; next.textContent = '›';
    const pageLabel = document.createElement('span'); pageLabel.setAttribute('aria-live', 'polite');
    pagination.append(previous, pageLabel, next);
    const footer = document.createElement('slot'); footer.name = `${side}-footer`; footer.part.add('footer');
    section.append(heading, filter, bulkLabel, list, pagination, status, footer);
    const panel: TransferPanel = { heading, filter, toggle, bulkLabel, list, status, picked: new Set(), visible: [], pagination, previous, next, pageLabel, page: 1 };
    filter.addEventListener('input', () => { panel.page = 1; this._renderPanel(side); this._syncActions(); });
    previous.addEventListener('click', () => { panel.page--; this._renderPanel(side); });
    next.addEventListener('click', () => { panel.page++; this._renderPanel(side); });
    toggle.addEventListener('change', () => {
      const picked = new Set(panel.picked);
      for (const item of panel.visible) if (!item.disabled) {
        if (toggle.checked) picked.add(item.value); else picked.delete(item.value);
      }
      this._changeChecked(side, picked);
    });
    return panel;
  }
  private _move(side: HYTransferSide): void {
    if (this.disabled || this.readOnly || this.oneWay && side === 'target') return;
    const panel = this._panels[side];
    const selected = new Set(this.value);
    const keys = this._options.filter(item => !item.disabled && panel.picked.has(item.value) && selected.has(item.value) === (side === 'target')).map(item => item.value);
    if (!keys.length) return;
    const values = side === 'target' ? this.value.filter(value => !keys.includes(value))
      : this.targetOrder === 'prepend' ? [...keys, ...selected] : [...selected, ...keys];
    this.commit(values);
    this._changeChecked(side, new Set());
    this._focusPanel(this._panels[side === 'source' ? 'target' : 'source'], '');
  }
  private _changeChecked(side: HYTransferSide, picked: Set<string>, reset = false): void {
    const panel = this._panels[side];
    if (!this._checkedKeys) { panel.picked.clear(); for (const key of picked) panel.picked.add(key); }
    const detail: HYTransferCheckedChangeDetail = reset ? { side, source: [], target: [] } : { ...this.checkedKeys, side, [side]: [...picked] };
    this.dispatchEvent(new CustomEvent('checked-change', { bubbles: true, composed: true, detail }));
    this._renderPanel(side);
    this._syncActions();
  }
  private _focusPanel(panel: TransferPanel, optionKey?: string, options?: FocusOptions): void {
    if (this.disabled) return;
    const row = optionKey === undefined ? undefined : [...panel.list.querySelectorAll<HTMLInputElement>('input:not(:disabled)')]
      .find(input => !optionKey || input.dataset.option === optionKey);
    (row ?? (this.searchable ? panel.filter : panel.list)).focus(options);
  }
  private _syncActions(): void {
    const inactive = this.disabled || this.readOnly;
    this.anchor.disabled = inactive || this._panels.source.picked.size === 0;
    this._remove.disabled = inactive || this.oneWay || this._panels.target.picked.size === 0;
    this._remove.hidden = this.oneWay;
  }
  private _syncPanelState(panel: TransferPanel): void {
    const available = panel.visible.filter(item => !item.disabled);
    const count = available.filter(item => panel.picked.has(item.value)).length;
    panel.toggle.disabled = this.disabled || this.readOnly || !available.length;
    panel.toggle.checked = Boolean(count && count === available.length);
    panel.toggle.indeterminate = count > 0 && count < available.length;
    panel.status.textContent = panel.visible.length ? hyText(this, '{0} selected', panel.picked.size) : hyText(this, 'No options');
  }
  private _renderPanel(side: HYTransferSide): void {
    const panel = this._panels[side];
    const active = this.shadowRoot?.activeElement;
    const focused = active instanceof HTMLInputElement && panel.list.contains(active) ? active.dataset.option : undefined;
    const selected = new Set(this.value);
    const byValue = new Map(this._options.map(option => [option.value, option]));
    const available = side === 'target' && this.targetOrder !== 'original'
      ? this.value.flatMap(key => byValue.get(key) ?? [])
      : this._options.filter(item => selected.has(item.value) === (side === 'target'));
    const keys = new Set(available.filter(option => !option.disabled).map(option => option.value));
    if (this._checkedKeys) { panel.picked.clear(); for (const key of this._checkedKeys[side]) panel.picked.add(key); }
    for (const key of panel.picked) if (!keys.has(key)) panel.picked.delete(key);
    const query = this.searchable ? panel.filter.value.trim() : '';
    const matching = query ? available.filter(item => this._filterMethod?.(query, { ...item }, side)
      ?? `${item.label} ${item.value}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())) : available;
    const size = this.pageSize || Math.max(1, matching.length);
    const pages = Math.max(1, Math.ceil(matching.length / size));
    panel.page = Math.max(1, Math.min(pages, panel.page));
    panel.visible = matching.slice((panel.page - 1) * size, panel.page * size);
    panel.pagination.hidden = pages <= 1;
    panel.previous.setAttribute('aria-label', hyText(this, 'Previous page'));
    panel.next.setAttribute('aria-label', hyText(this, 'Next page'));
    panel.previous.disabled = this.disabled || panel.page <= 1;
    panel.next.disabled = this.disabled || panel.page >= pages;
    panel.pageLabel.textContent = `${panel.page} / ${pages}`;
    const locked = this.oneWay && side === 'target';
    panel.bulkLabel.hidden = locked;
    panel.list.replaceChildren(...panel.visible.map(item => {
      const row = document.createElement('li'); row.part.add('item');
      const label = document.createElement('label');
      const check = document.createElement('input'); check.type = 'checkbox';
      check.dataset.option = item.value;
      check.disabled = this.disabled || this.readOnly || locked || Boolean(item.disabled);
      check.hidden = locked;
      check.checked = panel.picked.has(item.value);
      check.setAttribute('aria-label', item.label);
      check.addEventListener('change', () => {
        const picked = new Set(panel.picked);
        if (check.checked) picked.add(item.value); else picked.delete(item.value);
        this._changeChecked(side, picked);
      });
      label.append(check, this._renderItem?.({ ...item }, side) ?? item.label);
      row.append(label);
      if (locked) {
        const remove = document.createElement('button');
        remove.type = 'button'; remove.part.add('remove-item'); remove.textContent = '×';
        remove.disabled = this.disabled || this.readOnly || Boolean(item.disabled);
        remove.setAttribute('aria-label', hyText(this, 'Remove {0}', item.label));
        remove.addEventListener('click', () => {
          this.commit(this.value.filter(key => key !== item.value));
          this._focusPanel(panel, '');
        });
        row.append(remove);
      }
      return row;
    }));
    this._syncPanelState(panel);
    if (active === panel.previous && (panel.previous.disabled || panel.pagination.hidden) ||
        active === panel.next && (panel.next.disabled || panel.pagination.hidden)) {
      const alternative = active === panel.previous ? panel.next : panel.previous;
      if (!panel.pagination.hidden && !alternative.disabled) alternative.focus({ preventScroll: true });
      else this._focusPanel(panel, '', { preventScroll: true });
    }
    if (focused !== undefined && !this.shadowRoot?.activeElement) this._focusPanel(panel, focused, { preventScroll: true });
  }
  protected renderValue(): void {
    for (const side of ['source', 'target'] as const) {
      const panel = this._panels[side];
      const heading = this.getAttribute(`${side}-label`) ?? hyText(this, side === 'source' ? 'Available items' : 'Selected items');
      panel.heading.textContent = heading;
      panel.filter.hidden = !this.searchable;
      panel.filter.disabled = this.disabled;
      panel.filter.setAttribute('aria-label', hyText(this, 'Search {0}', heading));
      panel.filter.placeholder = hyText(this, 'Search {0}', heading);
      panel.bulkLabel.lastElementChild!.textContent = hyText(this, 'Select all');
      panel.toggle.setAttribute('aria-label', hyText(this, 'Select all in {0}', heading));
      this._renderPanel(side);
    }
    this.anchor.setAttribute('aria-label', hyText(this, 'Move to selected'));
    this._remove.setAttribute('aria-label', hyText(this, 'Move to available'));
    this.field.setAnchor(this.searchable ? this._panels.source.filter : this._panels.source.list);
    this._syncActions();
    this.syncList(this.value);
  }
}

export function defineTransferComponents(): void {
  if (!customElements.get('hy-transfer')) customElements.define('hy-transfer', HYTransfer);
}
