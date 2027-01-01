import { hyText, watchLocale } from './internal/locale.js';
import { HYValueField } from './internal/value-field.js';
import { HYAnchoredPopup } from './internal/anchored-popup.js';

export type HYCascaderValue = string | number;

export interface HYCascaderOption {
  readonly label: string;
  readonly value: HYCascaderValue;
  readonly disabled?: boolean;
  readonly hasChildren?: boolean;
  readonly children?: readonly HYCascaderOption[];
}

export interface HYCascaderChangeDetail {
  readonly value: readonly HYCascaderValue[];
  readonly options: readonly HYCascaderOption[];
}

export interface HYCascaderOpenChangeDetail {
  readonly open: boolean;
}
export interface HYCascaderMultipleChangeDetail { readonly values: readonly (readonly HYCascaderValue[])[]; }
export type HYCascaderLoadChildren = (path: readonly HYCascaderOption[], signal: AbortSignal) => Promise<readonly HYCascaderOption[]>;

const PANEL_ID_PREFIX = 'hy-cascader-panel';

function sameValue(left: HYCascaderValue, right: HYCascaderValue): boolean {
  return left === right;
}

function normalizeOptions(value: unknown): HYCascaderOption[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => {
    if (!item || typeof item !== 'object') return [];
    const record = item as Record<string, unknown>;
    if (record.value == null || (typeof record.value !== 'string' && typeof record.value !== 'number')) return [];
    const children = normalizeOptions(record.children);
    return [{
      label: String(record.label ?? record.value),
      value: record.value,
      disabled: Boolean(record.disabled),
      ...(record.hasChildren ? { hasChildren: true } : {}),
      ...(children.length ? { children } : {}),
    }];
  });
}

/** Tree-backed cascading dropdown that commits a complete value path. */
export class HYCascader extends HTMLElement {
  static readonly formAssociated = true;
  private readonly _control = document.createElement('div');
  private readonly _trigger = document.createElement('button');
  private readonly _label = document.createElement('span');
  private readonly _arrow = document.createElement('span');
  private readonly _clear = document.createElement('button');
  private readonly _panel = document.createElement('div');
  private readonly _search = document.createElement('input');
  private readonly _choices = document.createElement('div');
  private readonly _selectedPaths = document.createElement('div');
  private readonly _panelId = `${PANEL_ID_PREFIX}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
  private _options: readonly HYCascaderOption[] = [];
  private _value: readonly HYCascaderValue[] = [];
  private _pendingPath: readonly HYCascaderValue[] | undefined;
  private _activePath: readonly HYCascaderValue[] = [];
  private _reflecting = false;
  private _loadChildren: HYCascaderLoadChildren | null = null;
  private readonly _requests = new Map<string, AbortController>();
  private readonly _popup = new HYAnchoredPopup(this, this._control, this._panel, () => { this.open = false; }, 'bottom', false);
  private readonly _field = new HYValueField(this, this._trigger, () => JSON.stringify(this.multiple ? this.values : this.value), state => {
    this.open = false;
    try {
      const value: unknown = JSON.parse(state);
      if (Array.isArray(value)) {
        if (this.multiple) this.values = value;
        else this.value = value;
      }
    } catch { /* Ignore invalid restored state. */ }
    this._render();
  });

  static get observedAttributes(): string[] {
    return ['options', 'value', 'placeholder', 'display-separator', 'disabled', 'clearable', 'change-on-select', 'open', 'aria-label', 'name', 'required', 'searchable', 'multiple', 'values'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host {
        position: relative;
        display: inline-block;
        min-width: 180px;
        color: var(--hy-text-color, #eef3ff);
        font: var(--hy-font-size-sm, 12px)/var(--hy-line-height-snug, 1.4) var(--hy-font-family, system-ui, sans-serif);
      }
      .control {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        min-width: 0;
        height: var(--hy-cascader-height, var(--hy-default-control-height, var(--hy-control-height-md, 34px)));
        box-sizing: border-box;
        border: 1px solid var(--hy-border-color, #3d4654);
        border-radius: var(--hy-cascader-radius, var(--hy-radius-md, 6px));
        background: var(--hy-input-bg-color, #111722);
      }
      :host(:not([disabled])) .control:hover { border-color: var(--hy-hover-border-color, #596779); }
      :host(:focus-within) .control, :host([open]) .control {
        border-color: var(--hy-focus-border-color, #79a8ff);
        box-shadow: 0 0 0 2px var(--hy-focus-ring-color, rgba(121, 168, 255, 0.22));
      }
      .trigger {
        display: flex;
        align-items: center;
        min-width: 0;
        gap: var(--hy-space-4, 8px);
        padding: 0 var(--hy-space-4, 8px) 0 var(--hy-space-5, 10px);
        overflow: hidden;
        border: 0;
        color: inherit;
        background: transparent;
        cursor: pointer;
        font: inherit;
        text-align: left;
      }
      .label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .label.placeholder { color: var(--hy-muted-color, #788697); }
      .arrow { flex: 0 0 auto; color: var(--hy-muted-color, #788697); transition: transform 140ms ease; }
      :host([open]) .arrow { transform: rotate(180deg); }
      .clear {
        width: 28px;
        padding: 0;
        border: 0;
        color: var(--hy-muted-color, #788697);
        background: transparent;
        cursor: pointer;
        font: calc(var(--hy-font-size-md, 14px) + 1px)/var(--hy-line-height-tight, 1) var(--hy-font-family, system-ui, sans-serif);
      }
      .clear:hover { color: var(--hy-text-color, #eef3ff); }
      .clear[hidden] { display: none; }
      .trigger:focus-visible, .clear:focus-visible { outline: none; }
      :host([disabled]) { opacity: 0.52; }
      :host([disabled]) .trigger, :host([disabled]) .clear { cursor: not-allowed; }
      .panel {
        position: fixed; inset: auto; margin: 0; max-height: calc(100dvh - 16px); overflow: auto;
        z-index: var(--hy-cascader-z-index, 50);
        top: calc(100% + 6px);
        left: 0;
        display: flex;
        max-width: min(720px, 90vw);
        overflow: auto;
        border: 1px solid var(--hy-border-color, #3d4654);
        border-radius: var(--hy-cascader-panel-radius, calc(var(--hy-radius-md, 6px) + 1px));
        background: var(--hy-menu-bg-color, var(--hy-surface-elevated-color, #171d27));
        box-shadow: 0 12px 32px var(--hy-menu-shadow-color, rgba(0, 0, 0, 0.36));
      }
      .panel[hidden] { display: none; }
      .panel { flex-direction: column; }
      .choices { display: flex; min-width: 0; overflow: auto; }
      .search { box-sizing: border-box; margin: var(--hy-space-4, 8px); padding: var(--hy-space-4, 8px); border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-radius-sm, 4px); color: inherit; background: var(--hy-input-bg-color, #121822); font: inherit; }
      .paths { display: flex; flex-wrap: wrap; gap: var(--hy-space-2, 4px); padding: var(--hy-space-3, 6px); }
      .paths button { border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-radius-sm, 4px); color: inherit; background: var(--hy-hover-bg-color, #242752); font: inherit; cursor: pointer; }
      .results { display: grid; min-width: min(230px, 75vw); }
      [hidden] { display: none !important; }
      .column {
        flex: 0 0 var(--hy-cascader-column-width, 184px);
        min-width: 130px;
        max-height: var(--hy-cascader-panel-height, 260px);
        box-sizing: border-box;
        margin: 0;
        padding: calc(var(--hy-space-2, 4px) + 1px);
        overflow-y: auto;
        list-style: none;
        scrollbar-color: var(--hy-border-strong-color, #596779) transparent;
        scrollbar-width: thin;
      }
      .column + .column { border-left: 1px solid var(--hy-border-color, #3d4654); }
      .option {
        display: flex;
        width: 100%;
        min-height: 32px;
        align-items: center;
        gap: var(--hy-space-4, 8px);
        padding: var(--hy-space-3, 6px) var(--hy-space-4, 8px);
        overflow: hidden;
        border: 0;
        border-radius: var(--hy-radius-sm, 4px);
        color: var(--hy-secondary-text-color, #aebbd0);
        background: transparent;
        cursor: pointer;
        font: inherit;
        text-align: left;
      }
      .option-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .option-arrow { flex: 0 0 auto; color: var(--hy-muted-color, #788697); }
      .option:hover:not(:disabled), .option:focus-visible, .option[aria-selected="true"] {
        outline: none;
        color: var(--hy-text-color, #eef3ff);
        background: var(--hy-hover-bg-color, #273241);
      }
      .option[aria-selected="true"] { color: var(--hy-accent-color, #79a8ff); }
      .option:disabled { cursor: not-allowed; opacity: 0.46; }
      .empty { min-width: 184px; padding: calc(var(--hy-space-12, 24px) + 4px) calc(var(--hy-space-8, 16px) + 2px); color: var(--hy-muted-color, #788697); text-align: center; }
    `;
    this._control.className = 'control';
    this._control.part.add('control');
    this._trigger.type = 'button';
    this._trigger.className = 'trigger';
    this._trigger.part.add('trigger');
    this._trigger.setAttribute('aria-haspopup', 'listbox');
    this._trigger.setAttribute('aria-controls', this._panelId);
    this._label.className = 'label';
    this._label.part.add('label');
    this._arrow.className = 'arrow';
    this._arrow.part.add('arrow');
    this._arrow.setAttribute('aria-hidden', 'true');
    this._arrow.textContent = '⌄';
    this._trigger.append(this._label, this._arrow);
    this._clear.type = 'button';
    this._clear.className = 'clear';
    this._clear.part.add('clear');
    this._clear.setAttribute('aria-label', 'Clear selection');
    this._clear.textContent = '×';
    this._panel.id = this._panelId;
    this._panel.className = 'panel';
    this._panel.part.add('panel');
    this._search.type = 'search'; this._search.className = 'search'; this._search.part.add('search');
    this._search.placeholder = hyText(this, 'Search paths'); this._search.setAttribute('aria-label', hyText(this, 'Search paths'));
    this._search.addEventListener('input', () => this._renderPanel());
    this._search.addEventListener('keydown', event => {
      if (event.isComposing || (event.key !== 'ArrowDown' && event.key !== 'Enter')) return;
      event.preventDefault();
      const choice = this._choices.querySelector<HTMLButtonElement>('button:not(:disabled)');
      if (event.key === 'ArrowDown') choice?.focus();
      else choice?.click();
    });
    this._panel.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
      event.preventDefault(); this.open = false; this._trigger.focus();
    });
    this._choices.className = 'choices';
    this._selectedPaths.className = 'paths'; this._selectedPaths.part.add('selected-paths');
    this._panel.append(this._search, this._selectedPaths, this._choices);
    this._control.append(this._trigger, this._clear);
    root.append(style, this._control, this._panel);
    this._trigger.addEventListener('click', () => { if (!this.disabled) this.open = !this.open; });
    this._trigger.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' && !this.disabled) {
        event.preventDefault();
        this.open = true;
        queueMicrotask(() => this._panel.querySelector<HTMLButtonElement>('.option:not(:disabled)')?.focus());
      } else if (event.key === 'Escape' && this.open) {
        event.preventDefault();
        this.open = false;
      }
    });
    this._clear.addEventListener('click', event => {
      event.stopPropagation();
      if (!this.disabled) this._commit([], true);
    });
  }

  private _stopLocale: (() => void) | null = null;
  connectedCallback(): void {
    this._stopLocale?.();
    this._stopLocale = watchLocale(this, () => this._render());
    this._syncAttributes();
    this._render();
    this._field.connect();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null; this._popup.dispose(); this._cancelLoads(); }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (oldValue === newValue || this._reflecting) return;
    if (name === 'options') { this._cancelLoads(); this._readOptionsAttribute(); this._readValueAttribute(); }
    if (name === 'value') { this._pendingPath = undefined; this._readValueAttribute(); }
    if (name === 'open') {
      if (this.open) this._activePath = [...(this.multiple ? this.values.at(-1) ?? [] : this._value)];
      else this._search.value = '';
    }
    this._render();
    if (name === 'open') {
      this._dispatchOpenChange();
    }
  }

  get options(): readonly HYCascaderOption[] { return this._options; }
  set options(value: readonly HYCascaderOption[]) {
    this._cancelLoads();
    this._options = normalizeOptions(value);
    this._setPath(this._pendingPath ?? this._value);
    this._activePath = this.open ? [...this._value] : [];
    this._reflectValue();
    this._render();
  }

  get value(): readonly HYCascaderValue[] { return [...this._value]; }
  set value(value: readonly HYCascaderValue[]) {
    this._setPath(Array.isArray(value) ? value : []);
    this._activePath = this.open ? [...this._value] : [];
    this._reflectValue();
    this._render();
  }
  get searchable(): boolean { return this.hasAttribute('searchable'); }
  set searchable(value: boolean) { this.toggleAttribute('searchable', value); }
  get multiple(): boolean { return this.hasAttribute('multiple'); }
  set multiple(value: boolean) { this.toggleAttribute('multiple', value); }
  get values(): HYCascaderValue[][] {
    let raw: unknown;
    try { raw = JSON.parse(this.getAttribute('values') ?? '[]'); }
    catch { return []; }
    if (!Array.isArray(raw)) return [];
    const paths = new Map<string, HYCascaderValue[]>();
    for (const path of raw) {
      if (!Array.isArray(path) || !path.length) continue;
      const value = this._normalizePath(path);
      if (value.length === path.length) paths.set(JSON.stringify(value), value);
    }
    return [...paths.values()];
  }
  set values(value: readonly (readonly HYCascaderValue[])[]) { this.setAttribute('values', JSON.stringify(value)); }
  get loadChildren(): HYCascaderLoadChildren | null { return this._loadChildren; }
  set loadChildren(value: HYCascaderLoadChildren | null) { this._cancelLoads(); this._loadChildren = value; this._render(); }

  get open(): boolean { return this.hasAttribute('open'); }
  set open(value: boolean) { this.toggleAttribute('open', Boolean(value) && !this.disabled); }
  get form(): HTMLFormElement | null { return this._field.internals.form; }
  get validity(): ValidityState { return this._field.internals.validity; }
  get validationMessage(): string { return this._field.internals.validationMessage; }
  checkValidity(): boolean { return this._field.internals.checkValidity(); }
  reportValidity(): boolean { return this._field.internals.reportValidity(); }
  setCustomValidity(message: string): void { this._field.setError(message); this._render(); }
  formDisabledCallback(disabled: boolean): void {
    this._field.disabled = disabled;
    if (disabled) { this._cancelLoads(); this.open = false; }
    this._render();
  }
  formResetCallback(): void { this._field.reset(); this._render(); }
  formStateRestoreCallback(state: string | File | FormData | null): void { this._field.restore(state); }
  override focus(options?: FocusOptions): void { this._trigger.focus(options); }

  get disabled(): boolean { return this.hasAttribute('disabled') || this._field.disabled; }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }
  get clearable(): boolean { return this.getAttribute('clearable') !== 'false'; }
  set clearable(value: boolean) { this.setAttribute('clearable', String(Boolean(value))); }
  get changeOnSelect(): boolean { return this.hasAttribute('change-on-select') && this.getAttribute('change-on-select') !== 'false'; }
  set changeOnSelect(value: boolean) { this.toggleAttribute('change-on-select', Boolean(value)); }
  get placeholder(): string { return this.getAttribute('placeholder') ?? 'Please select'; }
  set placeholder(value: string) { this.setAttribute('placeholder', String(value)); }
  get displaySeparator(): string { return this.getAttribute('display-separator') ?? ' / '; }
  set displaySeparator(value: string) { this.setAttribute('display-separator', String(value)); }

  private _syncAttributes(): void {
    if (this.hasAttribute('options')) this._readOptionsAttribute();
    if (this.hasAttribute('value')) this._readValueAttribute();
    if (this.open) this._activePath = [...this._value];
  }

  private _readOptionsAttribute(): void {
    const raw = this.getAttribute('options');
    if (!raw) { this._options = []; return; }
    try { this._options = normalizeOptions(JSON.parse(raw)); }
    catch (error) { console.warn('Invalid hy-cascader options attribute.', error); }
  }

  private _readValueAttribute(): void {
    const raw = this.getAttribute('value');
    if (!raw) { this._setPath(this._pendingPath ?? []); return; }
    try { this._setPath(JSON.parse(raw)); }
    catch (error) { console.warn('Invalid hy-cascader value attribute.', error); }
  }

  private _reflectValue(): void {
    const serialized = JSON.stringify(this._value);
    if (this.getAttribute('value') === serialized) return;
    this._reflecting = true;
    if (this._value.length) this.setAttribute('value', serialized); else this.removeAttribute('value');
    this._reflecting = false;
  }

  private _setPath(path: readonly HYCascaderValue[]): void {
    const value = this._normalizePath(path);
    // A preserved field can be restored before its options arrive.
    this._pendingPath = path.length && !this._options.length ? [...path] : undefined;
    this._value = value.length === path.length ? value : [];
  }

  private _normalizePath(value: readonly HYCascaderValue[]): HYCascaderValue[] {
    const normalized: HYCascaderValue[] = [];
    let options = this._options;
    for (const segment of value) {
      const option = options.find(item => sameValue(item.value, segment));
      if (!option || option.disabled) break;
      normalized.push(option.value);
      options = option.children ? [...option.children] : [];
    }
    return normalized;
  }

  private _resolveOptions(value: readonly HYCascaderValue[]): HYCascaderOption[] {
    const resolved: HYCascaderOption[] = [];
    let options = this._options;
    for (const segment of value) {
      const option = options.find(item => sameValue(item.value, segment));
      if (!option) break;
      resolved.push(option);
      options = option.children ? [...option.children] : [];
    }
    return resolved;
  }

  private _render(): void {
    if (this.disabled && this.open) { this.open = false; return; }
    const selection = this.multiple ? this.values : this.value;
    this._field.sync(JSON.stringify(selection), !selection.length);
    const selectionLabels = this.multiple ? this.values.map(path => this._pathLabel(path)) : [this._pathLabel(this._value)];
    const text = selectionLabels.join(', ');
    this._label.textContent = text || this.placeholder;
    this._label.classList.toggle('placeholder', !text);
    this._trigger.disabled = this.disabled;
    this._trigger.setAttribute('aria-expanded', String(this.open));
    const accessibleName = this.getAttribute('aria-label');
    if (accessibleName) this._trigger.setAttribute('aria-label', accessibleName);
    else this._trigger.removeAttribute('aria-label');
    this._clear.hidden = !this.clearable || !selection.length;
    this._clear.disabled = this.disabled;

    if (this.open && !this.disabled) {
      this._renderPanel();
      this._popup.show();
    } else {
      this._popup.hide();
      this._choices.replaceChildren();
    }
  }

  private _renderPanel(): void {
    this._search.hidden = !this.searchable;
    this._renderSelectedPaths();
    if (this.searchable && this._search.value.trim()) {
      this._renderSearchResults(this._search.value.trim().toLocaleLowerCase());
      return;
    }
    if (!this._options.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.part.add('empty');
      empty.textContent = hyText(this, 'No options');
      this._choices.replaceChildren(empty);
      return;
    }
    const columns: HTMLUListElement[] = [];
    let options = this._options;
    let depth = 0;
    while (options.length) {
      const column = document.createElement('ul');
      column.className = 'column';
      column.part.add('column');
      column.dataset.depth = String(depth);
      column.setAttribute('role', 'listbox');
      column.setAttribute('aria-label', `Level ${depth + 1}`);
      const activeValue = this._activePath[depth];
      for (const option of options) column.append(this._createOption(option, depth, activeValue));
      columns.push(column);
      const active = options.find(option => activeValue !== undefined && sameValue(option.value, activeValue));
      if (!active?.children?.length) break;
      options = active.children;
      depth += 1;
    }
    this._choices.replaceChildren(...columns);
  }

  private _pathLabel(path: readonly HYCascaderValue[]): string { return this._resolveOptions(path).map(option => option.label).join(this.displaySeparator); }
  private _renderSelectedPaths(): void {
    const values = this.multiple ? this.values : [];
    this._selectedPaths.hidden = !values.length;
    this._selectedPaths.replaceChildren(...values.map(path => {
      const button = document.createElement('button'); button.type = 'button';
      const label = this._pathLabel(path);
      button.textContent = `${label} ×`; button.setAttribute('aria-label', `Remove ${label}`);
      button.addEventListener('click', () => { this._commit(path, false); (this.searchable ? this._search : this._trigger).focus(); });
      return button;
    }));
  }
  private _renderSearchResults(query: string): void {
    const results = document.createElement('div'); results.className = 'results'; results.part.add('results');
    const visit = (options: readonly HYCascaderOption[], parent: HYCascaderValue[], labels: string[]): void => {
      for (const option of options) {
        if (option.disabled) continue;
        const path = [...parent, option.value];
        const names = [...labels, option.label];
        const text = names.join(this.displaySeparator);
        if ((this.changeOnSelect || !this._canExpand(option)) && text.toLocaleLowerCase().includes(query)) {
          const button = document.createElement('button'); button.type = 'button'; button.className = 'option';
          button.part.add('search-option'); button.textContent = text;
          if (this.multiple) button.setAttribute('aria-pressed', String(this._isSelected(path)));
          button.addEventListener('click', () => { this._commit(path, !this.multiple); (this.multiple ? this._search : this._trigger).focus(); });
          results.append(button);
        }
        if (option.children?.length) visit(option.children, path, names);
      }
    };
    visit(this._options, [], []);
    if (!results.childElementCount) { results.textContent = hyText(this, 'No matching paths'); results.setAttribute('role', 'status'); }
    this._choices.replaceChildren(results);
  }
  private _canExpand(option: HYCascaderOption): boolean { return Boolean(option.children?.length || option.hasChildren && this._loadChildren); }
  private _isSelected(path: readonly HYCascaderValue[]): boolean {
    const key = JSON.stringify(path);
    return this.values.some(value => JSON.stringify(value) === key);
  }

  private _createOption(option: HYCascaderOption, depth: number, activeValue: HYCascaderValue | undefined): HTMLLIElement {
    const row = document.createElement('li');
    row.part.add('option-item');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'option';
    button.part.add('option');
    button.setAttribute('role', 'option');
    const path = [...this._activePath.slice(0, depth), option.value];
    button.setAttribute('aria-selected', String(this.multiple && !this._canExpand(option) ? this._isSelected(path) : activeValue !== undefined && sameValue(option.value, activeValue)));
    button.disabled = Boolean(option.disabled);
    const label = document.createElement('span');
    label.className = 'option-label';
    label.textContent = option.label;
    button.append(label);
    if (this._canExpand(option)) {
      button.setAttribute('aria-haspopup', 'listbox');
      const arrow = document.createElement('span');
      arrow.className = 'option-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      const busy = this._requests.has(JSON.stringify(path));
      arrow.textContent = busy ? '…' : '›';
      button.setAttribute('aria-busy', String(busy));
      button.append(arrow);
    }
    button.addEventListener('click', () => this._activateOption(option, depth));
    button.addEventListener('keydown', event => this._handleOptionKeydown(event, option, depth, button));
    row.append(button);
    return row;
  }

  private _activateOption(option: HYCascaderOption, depth: number, focusNext = false): void {
    if (this.disabled || option.disabled) return;
    const next = [...this._activePath.slice(0, depth), option.value];
    this._activePath = next;
    if (option.hasChildren && !option.children?.length && this._loadChildren) {
      void this._load(next, focusNext);
      return;
    }
    if (option.children?.length) {
      this._activateBranch(next, focusNext);
      return;
    }
    this._commit(next, !this.multiple);
    if (this.multiple) this._focusOption(next);
  }

  private _activateBranch(path: readonly HYCascaderValue[], focusNext: boolean): void {
    if (this.changeOnSelect) this._commit(path, false);
    else this._renderPanel();
    if (focusNext) queueMicrotask(() => this._choices.querySelector<HTMLButtonElement>(`.column[data-depth="${path.length}"] .option:not(:disabled)`)?.focus());
  }

  private _focusOption(path: readonly HYCascaderValue[]): void {
    const depth = path.length - 1;
    const column = this._choices.querySelector(`.column[data-depth="${depth}"]`);
    const options = depth === 0 ? this._options : this._resolveOptions(path.slice(0, depth)).at(-1)?.children ?? [];
    const index = options.findIndex(option => option.value === path.at(-1));
    column?.querySelectorAll<HTMLButtonElement>('.option')[index]?.focus();
  }
  private async _load(path: readonly HYCascaderValue[], focusNext: boolean): Promise<void> {
    const load = this._loadChildren;
    const key = JSON.stringify(path);
    if (!load || this._requests.has(key)) return;
    const request = new AbortController();
    this._requests.set(key, request);
    this._renderPanel();
    try {
      const options = this._resolveOptions(path);
      const children = await load(options.map(option => ({ ...option })), request.signal);
      if (request.signal.aborted) return;
      if (!Array.isArray(children)) throw new TypeError('Expected child options');
      const current = options.at(-1);
      if (current) Object.assign(current, { children: normalizeOptions(children), hasChildren: false });
      if (this.open && JSON.stringify(this._activePath) === key) this._activateBranch(path, focusNext);
    } catch (error) {
      if (!request.signal.aborted) this.dispatchEvent(new CustomEvent('load-error', { detail: { path, error }, bubbles: true, composed: true }));
    } finally {
      if (this._requests.get(key) === request) { this._requests.delete(key); this._render(); }
    }
  }
  private _cancelLoads(): void {
    for (const request of this._requests.values()) request.abort();
    this._requests.clear();
  }

  private _commit(value: readonly HYCascaderValue[], close: boolean): void {
    if (this.disabled) return;
    if (this.multiple) {
      const key = JSON.stringify(value);
      this.values = !value.length ? [] : this._isSelected(value) ? this.values.filter(path => JSON.stringify(path) !== key) : [...this.values, [...value]];
      if (close) this.open = false;
      this.dispatchEvent(new CustomEvent<HYCascaderMultipleChangeDetail>('value-change', {
        bubbles: true, composed: true, detail: { values: this.values },
      }));
      return;
    }
    this._setPath(value);
    this._activePath = [...this._value];
    this._reflectValue();
    if (close && this.open) this.open = false;
    else this._render();
    this.dispatchEvent(new CustomEvent<HYCascaderChangeDetail>('value-change', {
      bubbles: true,
      composed: true,
      detail: { value: [...this._value], options: this._resolveOptions(this._value) },
    }));
  }

  private _handleOptionKeydown(event: KeyboardEvent, option: HYCascaderOption, depth: number, button: HTMLButtonElement): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.open = false;
      this._trigger.focus();
      return;
    }
    if (event.key === 'ArrowRight' && this._canExpand(option)) {
      event.preventDefault();
      this._activateOption(option, depth, true);
      return;
    }
    if (event.key === 'ArrowLeft' && depth > 0) {
      event.preventDefault();
      const previous = this._panel.querySelector<HTMLUListElement>(`.column[data-depth="${depth - 1}"]`);
      (previous?.querySelector<HTMLButtonElement>('.option[aria-selected="true"]') ?? previous?.querySelector<HTMLButtonElement>('.option:not(:disabled)'))?.focus();
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const buttons = [...button.closest('.column')!.querySelectorAll<HTMLButtonElement>('.option:not(:disabled)')];
    const current = buttons.indexOf(button);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : (current + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next]?.focus();
  }


  private _dispatchOpenChange(): void {
    this.dispatchEvent(new CustomEvent<HYCascaderOpenChangeDetail>('open-change', {
      bubbles: true,
      composed: true,
      detail: { open: this.open },
    }));
  }
}

export function defineCascaderComponents(): void {
  if (!customElements.get('hy-cascader')) customElements.define('hy-cascader', HYCascader);
}
