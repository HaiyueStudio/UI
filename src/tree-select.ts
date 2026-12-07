import { HY_TOKEN_SEPARATORS, matchToken, readTokenSeparators, splitTokens } from './internal/selection-tokens.js';
import { hyText, watchLocale } from './internal/locale.js';
import { foldTags, readVisibleTagCount } from './internal/tag-overflow.js';
import { calculateVirtualListRange } from './internal/virtual-range.js';
import { focusComboboxFooter, footerContains, HYAnchoredPopup, HY_COMBOBOX_STYLES, keepComboboxFocus, readSearchDebounce } from './internal/anchored-popup.js';
export interface HYTreeSelectOption { value: string; label: string; disabled?: boolean; selectable?: boolean; expanded?: boolean; hasChildren?: boolean; children?: HYTreeSelectOption[]; }
export type HYTreeSelectLoadChildren = (option: HYTreeSelectOption, signal: AbortSignal) => Promise<readonly HYTreeSelectOption[]>;
export type HYTreeSelectSearchProvider = (query: string, signal: AbortSignal) => Promise<readonly HYTreeSelectOption[]>;
export interface HYTreeSelectChangeDetail { value: string | string[]; values: string[]; options: HYTreeSelectOption[]; }
export interface HYTreeSelectExpandDetail { expandedKeys: string[]; }
interface TreeRow { row: HTMLElement; toggle: HTMLButtonElement; check: HTMLElement; }
interface TreeEntry {
  option: HYTreeSelectOption;
  parent: string | null;
  depth: number;
  disabled: boolean;
  id: string;
  position: number;
  siblings: number;
  ui?: TreeRow;
}
let treeSelectId = 0;
const TREE_SELECT_ROW_HEIGHT = 32;

export class HYTreeSelect extends HTMLElement {
  static readonly formAssociated = true;
  private readonly _internals = this.attachInternals();
  private readonly _control = document.createElement('div');
  private readonly _tags = document.createElement('span');
  private _tagsExpanded = false;
  private readonly _input = document.createElement('input');
  private readonly _clear = document.createElement('button');
  private readonly _panel = document.createElement('div');
  private readonly _tree = document.createElement('div');
  private readonly _virtualTop = document.createElement('div');
  private readonly _virtualBottom = document.createElement('div');
  private _windowSignature = '';
  private _renderedEntries: TreeEntry[] = [];
  private _selectedKeys = new Set<string>();
  private _searchExpands = false;
  private readonly _status = document.createElement('div');
  private readonly _footer = document.createElement('slot');
  private readonly _id = `hy-tree-select-${++treeSelectId}`;
  private readonly _popup = new HYAnchoredPopup(this, this._control, this._panel, () => this._setOpen(false));
  private _options: HYTreeSelectOption[] = [];
  private _entries = new Map<string, TreeEntry>();
  private _expanded = new Set<string>();
  private _visible: TreeEntry[] = [];
  private _active = '';
  private _pendingReveal: string | null = null;
  private _query = '';
  private _filterOption: ((query: string, option: HYTreeSelectOption) => boolean) | null = null;
  private _searchProvider: HYTreeSelectSearchProvider | null = null;
  private _searchTimer: ReturnType<typeof setTimeout> | undefined;
  private _searchRequest: AbortController | null = null;
  private _searchError = false;
  private _baseOptions: HYTreeSelectOption[] | null = null;
  private readonly _selectedOptions = new Map<string, HYTreeSelectOption>();
  private _composing = false;
  private _formDisabled = false;
  private _initialValues: string[] | null = null;
  private _listeners: AbortController | null = null;
  private _customError = '';
  private _loadChildren: HYTreeSelectLoadChildren | null = null;
  private readonly _requests = new Map<string, AbortController>();
  static get observedAttributes(): string[] { return ['options', 'value', 'multiple', 'check-linked', 'expanded-keys', 'open', 'disabled', 'readonly', 'searchable', 'clearable', 'required', 'loading', 'name', 'placeholder', 'aria-label', 'not-found-content', 'visible-tag-count', 'virtual']; }
  constructor() {
    super(); const root = this.attachShadow({ mode: 'open' }); const style = document.createElement('style');
    style.textContent = HY_COMBOBOX_STYLES + `
      .control { flex-wrap: wrap; cursor: text; } .tags { display: contents; } .tag { display: inline-flex; align-items: center; gap: 3px; max-width: 100%; margin-block: 3px; padding-inline: 5px; border-radius: var(--hy-radius-xs, 2px); background: var(--hy-hover-bg-color, #273241); }
      .tag-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .tag button { border: 0; background: transparent; color: inherit; cursor: pointer; font: inherit; }
      .option { display: flex; align-items: center; gap: 4px; padding-inline-start: calc(var(--_depth, 0) * 16px + 4px); }
      :host([virtual]) [part="tree"] { max-height: min(240px, 45vh); overflow: auto; }
      :host([virtual]) .option { box-sizing: border-box; height: ${TREE_SELECT_ROW_HEIGHT}px; }
      .toggle { width: 22px; flex: 0 0 22px; height: 24px; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }
      .check { flex: 0 0 14px; width: 14px; height: 14px; display: grid; place-items: center; border: 1px solid var(--hy-border-color, #303746); border-radius: 2px; }
      [aria-checked="true"] .check { background: var(--hy-accent-strong-color, #554cc6); color: var(--hy-selected-text-color, #fff); } .label { min-width: 0; overflow-wrap: anywhere; }
    `;
    this._control.className = 'control'; this._control.part.add('control'); this._tags.className = 'tags'; this._tags.part.add('tags');
    this._input.type = 'text'; this._input.autocomplete = 'off'; this._input.part.add('input'); this._input.setAttribute('role', 'combobox'); this._input.setAttribute('aria-haspopup', 'tree'); this._input.setAttribute('aria-controls', this._id); this._input.setAttribute('aria-autocomplete', 'list');
    this._clear.type = 'button'; this._clear.className = 'clear'; this._clear.textContent = '×'; this._clear.part.add('clear'); this._clear.setAttribute('aria-label', hyText(this, 'Clear selection'));
    this._panel.className = 'panel'; this._panel.part.add('panel'); this._tree.id = this._id; this._tree.setAttribute('role', 'tree'); this._tree.part.add('tree');
    for (const spacer of [this._virtualTop, this._virtualBottom]) spacer.setAttribute('aria-hidden', 'true');
    this._tree.addEventListener('scroll', () => this._renderWindow(), { passive: true });
    this._status.className = 'status'; this._status.part.add('status'); this._status.setAttribute('role', 'status');
    this._footer.name = 'popup-footer'; this._footer.part.add('popup-footer');
    this._panel.append(this._tree, this._status, this._footer); this._control.append(this._tags, this._input, this._clear); root.append(style, this._control, this._panel);
  }
  private _stopLocale: (() => void) | null = null;
  connectedCallback(): void {
    this._stopLocale?.();
    this._stopLocale = watchLocale(this, () => this._sync());
    this._initialValues ??= this.values;
    this._listeners?.abort(); this._listeners = new AbortController(); const { signal } = this._listeners;
    this._input.addEventListener('focus', () => this._setOpen(true), { signal }); this._input.addEventListener('click', () => this._setOpen(true), { signal });
    this._input.addEventListener('blur', event => { if (!footerContains(this._footer, event.relatedTarget)) this._setOpen(false); }, { signal });
    this._input.addEventListener('keydown', this._onKeydown, { signal });
    this._input.addEventListener('input', this._onSearchInput, { signal });
    this._input.addEventListener('compositionstart', () => { this._composing = true; this._cancelSearch(); }, { signal });
    this._input.addEventListener('compositionend', () => { this._composing = false; this._onSearchInput(); }, { signal });
    this._input.addEventListener('paste', event => {
      if (!this._canSelectTokens || this._composing) return;
      const paste = event.clipboardData?.getData('text/plain') ?? '';
      const value = this._input.value;
      const text = value.slice(0, this._input.selectionStart ?? 0) + paste + value.slice(this._input.selectionEnd ?? value.length);
      const tokens = splitTokens(text, this.hasAttribute('token-separators') ? this.tokenSeparators : HY_TOKEN_SEPARATORS);
      if (tokens.length < 2) return;
      event.preventDefault();
      this._selectTokens(tokens);
    }, { signal });
    this._tree.addEventListener('pointerdown', event => event.preventDefault(), { signal });
    this._tree.addEventListener('click', this._onTreeClick, { signal });
    this._footer.addEventListener('pointerdown', keepComboboxFocus, { signal });
    this._footer.addEventListener('focusout', event => {
      if (event.relatedTarget !== this._input && !footerContains(this._footer, event.relatedTarget)) this._setOpen(false);
    }, { signal });
    this._footer.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.preventDefault(); event.stopPropagation();
      this._input.focus(); this._setOpen(false);
    }, { signal });
    this._clear.addEventListener('click', () => { if (this._disabled || this.readOnly) return; this._query = ''; this._commit([]); this._input.focus(); this._setOpen(false); this.dispatchEvent(new Event('clear', { bubbles: true, composed: true })); }, { signal });
    this._tags.addEventListener('click', event => {
      const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[data-remove]') : null;
      const key = button?.dataset.remove;
      if (key !== undefined) this._deselect(key);
    }, { signal });
    this._sync();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null; this._listeners?.abort(); this._listeners = null; this._popup.dispose(); this._composing = false; this._cancelLoads(); this._query = ''; this._cancelSearch(); this._restoreSearchOptions(); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null): void {
    if (previous === next) return;
    if (name === 'options') { let value: unknown = []; try { value = JSON.parse(next ?? '[]'); } catch { /* Invalid options are empty. */ } this._replaceOptions(value); }
    if (name === 'open' && next === null) { this._query = ''; this._cancelSearch(); this._restoreSearchOptions(); }
    if (name === 'expanded-keys') { try { const value: unknown = JSON.parse(next ?? '[]'); this._expanded = new Set(Array.isArray(value) ? value.filter((key): key is string => typeof key === 'string') : []); } catch { this._expanded.clear(); } }
    this._sync(); if (this._disabled || this.readOnly) { this._cancelLoads(); this._setOpen(false); }
  }
  get options(): HYTreeSelectOption[] { return this._options.map(cloneOption); }
  set options(value: HYTreeSelectOption[]) { this._replaceOptions(value); this._sync(); }
  get filterOption(): ((query: string, option: HYTreeSelectOption) => boolean) | null { return this._filterOption; }
  set filterOption(value: ((query: string, option: HYTreeSelectOption) => boolean) | null) { this._filterOption = value; this._render(); }
  get searchDebounce(): number { return readSearchDebounce(this, 0); }
  set searchDebounce(value: number) { this.setAttribute('search-debounce', String(value)); }
  get searchProvider(): HYTreeSelectSearchProvider | null { return this._searchProvider; }
  set searchProvider(value: HYTreeSelectSearchProvider | null) {
    if (value === this._searchProvider) return;
    this._cancelSearch();
    this._restoreSearchOptions();
    this._searchProvider = value;
    if (value && this.open && this._query) this._emitSearch();
    this._sync();
  }
  retrySearch(): void { if (this.open && !this._disabled && !this.readOnly) this._emitSearch(); }
  get values(): string[] {
    const raw = this.getAttribute('value') ?? '';
    if (!this.multiple) return raw ? [raw] : [];
    let values: string[];
    try {
      const value: unknown = JSON.parse(raw || '[]');
      values = Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.length > 0) : raw ? [raw] : [];
    } catch { values = raw ? [raw] : []; }
    if (!this.checkLinked) return [...new Set(values)];
    return [...new Set(values.flatMap(value => {
      const entry = this._entries.get(value);
      return entry ? this._checkKeys(entry) : [value];
    }))];
  }
  set values(value: string[]) { this.value = this.multiple ? value : value[0] ?? ''; }
  get value(): string | string[] { return this.multiple ? this.values : this.values[0] ?? ''; }
  set value(value: string | readonly string[]) { const values = Array.isArray(value) ? value : value ? [String(value)] : []; this.setAttribute('value', this.multiple ? JSON.stringify([...new Set(values)]) : values[0] ?? ''); }
  get multiple(): boolean { return this.hasAttribute('multiple'); }
  get visibleTagCount(): number { return readVisibleTagCount(this); }
  private _renderTag: ((option: HYTreeSelectOption) => Node | string) | null = null;
  private _renderSelectedLabel: ((option: HYTreeSelectOption) => string) | null = null;
  get renderTag(): ((option: HYTreeSelectOption) => Node | string) | null { return this._renderTag; }
  set renderTag(value: ((option: HYTreeSelectOption) => Node | string) | null) { this._renderTag = value; delete this._tags.dataset.values; this._sync(); }
  get renderSelectedLabel(): ((option: HYTreeSelectOption) => string) | null { return this._renderSelectedLabel; }
  set renderSelectedLabel(value: ((option: HYTreeSelectOption) => string) | null) { this._renderSelectedLabel = value; this._sync(); }
  get tokenSeparators(): string[] { return readTokenSeparators(this); }
  set tokenSeparators(value: readonly string[]) { this.setAttribute('token-separators', JSON.stringify(value)); }
  set visibleTagCount(value: number) { if (Number.isSafeInteger(value) && value >= 0) this.setAttribute('visible-tag-count', String(value)); else this.removeAttribute('visible-tag-count'); }
  set multiple(value: boolean) { const values = this.values; this.toggleAttribute('multiple', value); this.values = values; }
  get checkLinked(): boolean { return this.hasAttribute('check-linked'); }
  set checkLinked(value: boolean) { this.toggleAttribute('check-linked', value); }
  get loadChildren(): HYTreeSelectLoadChildren | null { return this._loadChildren; }
  set loadChildren(value: HYTreeSelectLoadChildren | null) { this._cancelLoads(); this._loadChildren = value; this._buildRows(); this._sync(); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', value); }
  get readOnly(): boolean { return this.hasAttribute('readonly'); }
  set readOnly(value: boolean) { this.toggleAttribute('readonly', value); }
  get searchable(): boolean { return this.getAttribute('searchable') !== 'false'; }
  set searchable(value: boolean) { this.setAttribute('searchable', String(value)); }
  get clearable(): boolean { return this.getAttribute('clearable') !== 'false'; }
  set clearable(value: boolean) { this.setAttribute('clearable', String(value)); }
  get loading(): boolean { return this.hasAttribute('loading'); }
  set loading(value: boolean) { this.toggleAttribute('loading', value); }
  get open(): boolean { return this.hasAttribute('open'); }
  set open(value: boolean) { this._setOpen(value); }
  get expandedKeys(): string[] { return [...this._expanded]; }
  get virtual(): boolean { return this.hasAttribute('virtual'); }
  set virtual(value: boolean) { this.toggleAttribute('virtual', value); }
  reveal(value: string): boolean {
    const entry = this._entries.get(value);
    if (!entry || entry.disabled) return false;
    if (!this._query) {
      const keys = new Set(this._expanded);
      for (let parent = entry.parent; parent; parent = this._entries.get(parent)?.parent ?? null) keys.add(parent);
      this.expandedKeys = [...keys];
    }
    const index = this._visible.indexOf(entry);
    if (index < 0) return false;
    this._active = entry.option.value;
    if (this.open) this._scrollActive(entry, index);
    else this._pendingReveal = value;
    return true;
  }
  set expandedKeys(value: string[]) { this.setAttribute('expanded-keys', JSON.stringify(value)); }
  get placeholder(): string { return this.getAttribute('placeholder') ?? hyText(this, 'Select an item'); }
  set placeholder(value: string) { this.setAttribute('placeholder', value); }
  get form(): HTMLFormElement | null { return this._internals.form; }
  get validity(): ValidityState { return this._internals.validity; }
  get validationMessage(): string { return this._internals.validationMessage; }
  checkValidity(): boolean { return this._internals.checkValidity(); }
  reportValidity(): boolean { return this._internals.reportValidity(); }
  setCustomValidity(message: string): void { this._customError = message; this._syncForm(); }
  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    if (disabled) { this._cancelLoads(); this._setOpen(false); }
    this._sync();
  }
  formResetCallback(): void { this.values = this._initialValues ?? []; this._query = ''; this._customError = ''; this._setOpen(false); this._sync(); }
  formStateRestoreCallback(state: string | File | FormData | null): void { if (typeof state === 'string') { try { const values: unknown = JSON.parse(state); if (Array.isArray(values)) this.values = values.filter((value): value is string => typeof value === 'string'); } catch { this.value = state; } } }
  override focus(options?: FocusOptions): void { this._input.focus(options); }
  override blur(): void { this._input.blur(); }
  private get _disabled(): boolean { return this.disabled || this._formDisabled; }
  private _setOptions(value: unknown): void {
    this._cancelLoads();
    this._options = normalizeTree(value);
    this._buildRows(true);
  }
  private _replaceOptions(value: unknown): void {
    if (this._baseOptions) this._baseOptions = normalizeTree(value);
    this._setOptions(value);
  }
  private _canExpand(option: HYTreeSelectOption): boolean { return Boolean(option.children?.length || option.hasChildren && this._loadChildren); }
  private _buildRows(applyDefaults = false): void {
    this._entries.clear();
    this._renderedEntries = [];
    this._windowSignature = '';
    const build = (options: readonly HYTreeSelectOption[], parent: string | null, depth: number, disabled: boolean): void => {
      for (const [position, option] of options.entries()) {
        const entry: TreeEntry = { option, parent, depth, disabled: disabled || Boolean(option.disabled),
          id: `${this._id}-${this._entries.size}`, position: position + 1, siblings: options.length };
        this._entries.set(option.value, entry);
        if (applyDefaults && option.expanded) this._expanded.add(option.value);
        if (option.children?.length) build(option.children, option.value, depth + 1, entry.disabled);
      }
    };
    build(this._options, null, 0, false);
  }
  private _createTreeRow(entry: TreeEntry): TreeRow {
    const row = document.createElement('div'); row.className = 'option'; row.part.add('option'); row.id = entry.id;
    row.dataset.value = entry.option.value; row.setAttribute('role', 'treeitem'); row.setAttribute('aria-label', entry.option.label);
    row.style.setProperty('--_depth', String(entry.depth)); row.setAttribute('aria-level', String(entry.depth + 1));
    row.setAttribute('aria-posinset', String(entry.position)); row.setAttribute('aria-setsize', String(entry.siblings));
    const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'toggle'; toggle.part.add('toggle');
    toggle.tabIndex = -1; toggle.dataset.toggle = entry.option.value;
    const check = document.createElement('span'); check.className = 'check'; check.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span'); label.className = 'label'; label.textContent = entry.option.label;
    row.append(toggle, check, label);
    return { row, toggle, check };
  }
  private _syncTreeRow(entry: TreeEntry, ui: TreeRow): void {
    const { row, toggle, check } = ui;
    const expandable = this._canExpand(entry.option);
    const expanded = this._searchExpands || this._expanded.has(entry.option.value);
    const loading = this._requests.has(entry.option.value);
    row.setAttribute('aria-disabled', String(entry.disabled || entry.option.selectable === false && !expandable));
    const checkState = this.multiple && this.checkLinked ? this._checkState(entry, this._selectedKeys) : String(this._selectedKeys.has(entry.option.value));
    row.setAttribute(this.multiple ? 'aria-checked' : 'aria-selected', checkState);
    row.removeAttribute(this.multiple ? 'aria-selected' : 'aria-checked');
    check.hidden = !this.multiple;
    check.textContent = checkState === 'true' ? '✓' : checkState === 'mixed' ? '−' : '';
    if (expandable) row.setAttribute('aria-expanded', String(expanded)); else row.removeAttribute('aria-expanded');
    row.setAttribute('aria-busy', String(loading));
    toggle.disabled = !expandable || entry.disabled;
    toggle.setAttribute('aria-hidden', String(!expandable));
    toggle.textContent = loading ? '…' : expandable ? expanded ? '⌄' : '›' : '';
    toggle.setAttribute('aria-label', `${expanded ? 'Collapse' : 'Expand'} ${entry.option.label}`);
  }
  private _sync(): void {
    if (this._input.disabled !== this._disabled) this._input.disabled = this._disabled;
    this._input.readOnly = !this.searchable || this.readOnly; this._control.classList.toggle('disabled', this._disabled);
    const values = this.values;
    for (const key of this._selectedOptions.keys()) if (!values.includes(key)) this._selectedOptions.delete(key);
    for (const value of values) {
      const option = this._entries.get(value)?.option;
      if (option) this._selectedOptions.set(value, option);
    }
    const selected = !this.multiple ? values[0] : undefined;
    const option = selected ? this._selectedOption(selected) : undefined;
    const text = this.open ? this._query : option ? this._renderSelectedLabel?.(cloneOption(option)) ?? option.label : '';
    if (this._input.value !== text) this._input.value = text;
    if (this._input.placeholder !== this.placeholder) this._input.placeholder = this.placeholder;
    this._input.setAttribute('aria-label', this.getAttribute('aria-label') || 'Tree selection');
    this._clear.hidden = !this.clearable || !this.values.length || this.readOnly; this._clear.disabled = this._disabled;
    const options = this.multiple ? values.map(value => this._selectedOption(value)) : [];
    const tagKey = JSON.stringify([this.visibleTagCount, this._renderTag ? options : options.map(({ value, label }) => [value, label])]);
    if (this._tags.dataset.values !== tagKey) {
      const active = this.shadowRoot?.activeElement as HTMLElement | null;
      const removed = active?.dataset.remove;
      const focusedSummary = active?.localName === 'summary' && this._tags.contains(active);
      this._tags.dataset.values = tagKey;
      const tags = options.map(option => {
        const tag = document.createElement('span'); tag.className = 'tag'; tag.part.add('tag');
        const label = document.createElement('span'); label.className = 'tag-label';
        label.append(this._renderTag?.(cloneOption(option)) ?? option.label);
        const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = '×';
        remove.dataset.remove = option.value; remove.setAttribute('aria-label', `Remove ${option.label}`);
        tag.append(label, remove);
        return tag;
      });
      this._tags.replaceChildren(...foldTags(tags, this.visibleTagCount, this._tagsExpanded, open => { this._tagsExpanded = open; }));
      if (focusedSummary) (this._tags.querySelector('summary') ?? this._input).focus({ preventScroll: true });
      if (removed !== undefined && !this._disabled && !this.readOnly) {
        ([...this._tags.querySelectorAll('button')].find(button => button.dataset.remove === removed) ?? this._input).focus({ preventScroll: true });
      }
    }
    for (const button of this._tags.querySelectorAll('button')) button.disabled = this._disabled || this.readOnly;
    this._syncForm(); this._render();
  }
  private _selectedOption(value: string): HYTreeSelectOption {
    return this._entries.get(value)?.option ?? this._selectedOptions.get(value) ?? { value, label: value };
  }
  private _syncForm(): void {
    const name = this.getAttribute('name') ?? ''; const values = this.values;
    if (this._disabled) this._internals.setFormValue(null, JSON.stringify(values));
    else if (this.multiple) { const data = new FormData(); for (const value of values) if (name) data.append(name, value); this._internals.setFormValue(data, JSON.stringify(values)); }
    else this._internals.setFormValue(values[0] ?? '', JSON.stringify(values));
    const missing = !this._disabled && this.hasAttribute('required') && !values.length;
    this._internals.setValidity(this._disabled ? {} : this._customError ? { customError: true } : missing ? { valueMissing: true } : {}, this._disabled ? '' : this._customError || (missing ? hyText(this, 'Select an item') : ''), this._input);
  }
  private _render(): void {
    const query = this._searchProvider ? '' : this._query.toLocaleLowerCase(); const matches = new Set<string>();
    this._selectedKeys = new Set(this.values);
    const searching = Boolean(this._searchProvider && this._query);
    this._searchExpands = Boolean(query) || searching;
    const waiting = this.loading || searching && (this._searchTimer !== undefined || this._searchRequest !== null);
    if (query) for (const entry of this._entries.values()) if (this._filterOption?.(this._query, cloneOption(entry.option))
      ?? (entry.option.label.toLocaleLowerCase().includes(query) || entry.option.value.toLocaleLowerCase().includes(query))) {
      let key: string | null = entry.option.value;
      while (key) { matches.add(key); key = this._entries.get(key)?.parent ?? null; }
    }
    const visible = new Set<string>(); this._visible = [];
    for (const entry of this._entries.values()) {
      const show = !waiting && !this._searchError && (query ? matches.has(entry.option.value) : !entry.parent || visible.has(entry.parent) && (searching || this._expanded.has(entry.parent)));
      if (show) { visible.add(entry.option.value); this._visible.push(entry); }
    }
    if (!this._visible.some(entry => entry.option.value === this._active && !entry.disabled)) this._active = this._visible.find(entry => !entry.disabled)?.option.value ?? '';
    const message = waiting ? hyText(this, 'Loading…') : this._searchError ? hyText(this, 'Could not load data') : this.getAttribute('not-found-content') ?? 'No results'; if (this._status.textContent !== message) this._status.textContent = message; this._status.hidden = this._visible.length > 0;
    this._tree.setAttribute('aria-label', this.getAttribute('aria-label') || 'Options'); this._tree.setAttribute('aria-multiselectable', String(this.multiple)); this._tree.setAttribute('aria-busy', String(waiting));
    const show = this.open && !this._disabled && !this.readOnly && this.isConnected; this._input.setAttribute('aria-expanded', String(show)); if (show) this._popup.show(); else this._popup.hide();
    this._renderWindow(true);
    if (show && this._pendingReveal !== null) {
      const entry = this._entries.get(this._pendingReveal);
      this._pendingReveal = null;
      if (entry && !entry.disabled && this._visible.includes(entry)) {
        this._active = entry.option.value;
        this._scrollActive(entry);
      }
    }
  }
  private _renderWindow(sync = false): void {
    const count = this._visible.length;
    const { startIndex, endIndex } = this.virtual
      ? calculateVirtualListRange(count, TREE_SELECT_ROW_HEIGHT, this._tree.clientHeight || 240, this._tree.scrollTop, 4)
      : { startIndex: 0, endIndex: count };
    const entries = this._visible.slice(startIndex, endIndex);
    const signature = `${this.virtual}:${startIndex}:${endIndex}:${count}:${entries.map(entry => entry.id).join(',')}`;
    const changed = signature !== this._windowSignature;
    if (changed || sync) {
      const rows = entries.map(entry => {
        const ui = entry.ui ??= this._createTreeRow(entry);
        this._syncTreeRow(entry, ui);
        return ui.row;
      });
      if (changed) {
        if (this.virtual) {
          const visible = new Set(entries);
          for (const entry of this._renderedEntries) if (!visible.has(entry)) delete entry.ui;
          this._virtualTop.style.height = `${startIndex * TREE_SELECT_ROW_HEIGHT}px`;
          this._virtualBottom.style.height = `${(count - endIndex) * TREE_SELECT_ROW_HEIGHT}px`;
          this._tree.replaceChildren(this._virtualTop, ...rows, this._virtualBottom);
        } else this._tree.replaceChildren(...rows);
        this._renderedEntries = entries;
        this._windowSignature = signature;
      }
    }
    this._syncActive();
  }
  private _syncActive(): void {
    this._tree.querySelector('.active')?.classList.remove('active');
    const active = this._entries.get(this._active)?.ui?.row;
    if (this.open && active?.parentNode === this._tree && !active.hidden) {
      active.classList.add('active'); this._input.setAttribute('aria-activedescendant', active.id);
    } else this._input.removeAttribute('aria-activedescendant');
  }
  private _scrollActive(entry: TreeEntry, index = this._visible.indexOf(entry)): void {
    if (this.virtual) {
      if (index < 0 || !this.open) return;
      const start = index * TREE_SELECT_ROW_HEIGHT;
      const end = start + TREE_SELECT_ROW_HEIGHT;
      if (start < this._tree.scrollTop) this._tree.scrollTop = start;
      else if (end > this._tree.scrollTop + this._tree.clientHeight) this._tree.scrollTop = end - this._tree.clientHeight;
      this._renderWindow();
    } else { this._syncActive(); entry.ui?.row.scrollIntoView({ block: 'nearest' }); }
  }
  private _setOpen(open: boolean): void {
    if (open && (this._disabled || this.readOnly) || this.open === open) return;
    this.toggleAttribute('open', open);
    this.dispatchEvent(new CustomEvent('open-change', { detail: { open }, bubbles: true, composed: true }));
  }
  private _cancelSearch(): void {
    clearTimeout(this._searchTimer); this._searchTimer = undefined;
    this._searchRequest?.abort(); this._searchRequest = null; this._searchError = false;
  }
  private _restoreSearchOptions(): void {
    if (this._baseOptions) { this._setOptions(this._baseOptions); this._baseOptions = null; }
  }
  private _emitSearch(): void {
    this._cancelSearch();
    const query = this._query;
    const provider = this._searchProvider;
    if (!query) this._restoreSearchOptions();
    const search = async () => {
      this._searchTimer = undefined;
      if (!this.isConnected || !this.open || this._query !== query) return;
      this.dispatchEvent(new CustomEvent('search', { detail: { text: query }, bubbles: true, composed: true }));
      if (!provider || !query || !this.open || this._query !== query || this._searchProvider !== provider) { this._render(); return; }
      const request = new AbortController(); this._searchRequest = request; this._render();
      try {
        const options = await provider(query, request.signal);
        if (this._searchRequest !== request) return;
        this._baseOptions ??= this.options;
        this._setOptions(options);
      } catch (error) {
        if (this._searchRequest !== request) return;
        this._searchError = true;
        this.dispatchEvent(new CustomEvent('search-error', { detail: { query, error }, bubbles: true, composed: true }));
      } finally {
        if (this._searchRequest === request) { this._searchRequest = null; this._sync(); }
      }
    };
    if (this.searchDebounce) this._searchTimer = setTimeout(() => void search(), this.searchDebounce);
    else void search();
    this._render();
  }
  private _commit(values: string[]): void {
    if (this._disabled || this.readOnly) return;
    this.values = values;
    this._notifyValue();
  }
  private _notifyValue(): void {
    const values = this.values;
    const options = values.flatMap(value => {
      const option = this._entries.get(value)?.option;
      return option ? [cloneOption(option)] : [];
    });
    this.dispatchEvent(new CustomEvent<HYTreeSelectChangeDetail>('value-change', { detail: { value: this.multiple ? [...values] : values[0] ?? '', values, options }, bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }
  private _checkKeys(entry: TreeEntry): string[] {
    if (entry.disabled) return [];
    if (entry.option.children?.length) {
      return entry.option.children.flatMap(option => {
        const child = this._entries.get(option.value);
        return child ? this._checkKeys(child) : [];
      });
    }
    return entry.option.selectable === false ? [] : [entry.option.value];
  }
  private _checkState(entry: TreeEntry, selected: Set<string>): 'true' | 'false' | 'mixed' {
    const keys = this._checkKeys(entry);
    const count = keys.filter(key => selected.has(key)).length;
    return !count ? 'false' : count === keys.length ? 'true' : 'mixed';
  }
  private _deselect(key: string): void {
    const entry = this._entries.get(key);
    const remove = new Set(this.checkLinked && entry ? this._checkKeys(entry) : [key]);
    this._commit(this.values.filter(value => !remove.has(value)));
    this._input.focus();
  }
  private _select(key: string): void {
    const entry = this._entries.get(key);
    if (!entry || entry.disabled || this.loading) return;
    if (!this.multiple) {
      if (entry.option.selectable !== false) { this._commit([key]); this._setOpen(false); }
      return;
    }
    const keys = this.checkLinked ? this._checkKeys(entry) : entry.option.selectable === false ? [] : [key];
    if (!keys.length) return;
    const selected = new Set(this.values);
    const remove = keys.every(key => selected.has(key));
    for (const key of keys) {
      if (remove) selected.delete(key);
      else selected.add(key);
    }
    this._commit([...selected]);
  }
  private _toggle(key: string, open?: boolean): void {
    const entry = this._entries.get(key);
    if (!entry || !this._canExpand(entry.option) || entry.disabled || this._disabled || this.readOnly) return;
    const keys = new Set(this._expanded);
    if (open ?? !keys.has(key)) keys.add(key); else keys.delete(key);
    this.expandedKeys = [...keys];
    if (keys.has(key)) void this._load(entry.option);
    this.dispatchEvent(new CustomEvent<HYTreeSelectExpandDetail>('expand-change', { detail: { expandedKeys: this.expandedKeys }, bubbles: true, composed: true }));
  }
  private async _load(option: HYTreeSelectOption): Promise<void> {
    const provider = this._loadChildren;
    if (!provider || !option.hasChildren || option.children?.length || this._requests.has(option.value)) return;
    const request = new AbortController();
    this._requests.set(option.value, request);
    this._render();
    try {
      const children = await provider(cloneOption(option), request.signal);
      if (request.signal.aborted || !this.isConnected || this._disabled || this._requests.get(option.value) !== request) return;
      if (!Array.isArray(children)) throw new TypeError('Expected child options');
      const previous = this.values;
      const target = this._entries.get(option.value)?.option;
      if (!target) return;
      target.children = [...children]; delete target.hasChildren;
      this._options = normalizeTree(this._options);
      this._buildRows();
      const next = this.values;
      if (next.length !== previous.length || next.some((value, index) => value !== previous[index])) {
        this.values = next;
        this._sync();
        this._notifyValue();
      }
    } catch (error) {
      if (!request.signal.aborted) {
        this._expanded.delete(option.value);
        this.expandedKeys = [...this._expanded];
        this.dispatchEvent(new CustomEvent('load-error', { detail: { value: option.value, error }, bubbles: true, composed: true }));
      }
    } finally {
      if (this._requests.get(option.value) === request) { this._requests.delete(option.value); this._sync(); }
    }
  }
  private _cancelLoads(): void {
    for (const request of this._requests.values()) request.abort();
    this._requests.clear();
  }
  private _onSearchInput = (): void => {
    this._query = this._input.value;
    this._active = '';
    this._setOpen(true);
    const tokens = !this._composing && this._canSelectTokens ? splitTokens(this._query, this.tokenSeparators) : [];
    if (tokens.length > 1) { this._selectTokens(tokens); return; }
    this._render();
    if (!this._composing) this._emitSearch();
  };
  private get _canSelectTokens(): boolean {
    return this.multiple && this.searchable && !this.readOnly && !this._disabled && !this.loading && !this._searchError
      && !(this._searchProvider && (this._searchTimer !== undefined || this._searchRequest));
  }
  private _selectTokens(parts: readonly string[]): void {
    if (!this._canSelectTokens) return;
    const options = [...this._entries.values()].map(entry => entry.option);
    const previous = this.values;
    const selected = new Set(previous);
    const rejected: string[] = [];
    for (const token of new Set(parts.map(part => part.trim()).filter(Boolean))) {
      const option = matchToken(options, token);
      const entry = option && this._entries.get(option.value);
      if (!entry || entry.disabled || entry.option.selectable === false) { rejected.push(token); continue; }
      if (this.checkLinked) this._checkKeys(entry).forEach(value => selected.add(value));
      else selected.add(entry.option.value);
    }
    this._query = rejected.join(', ');
    this._setOpen(true);
    if (selected.size !== previous.length) { this.values = [...selected]; this._notifyValue(); }
    else this._sync();
  }
  private _onTreeClick = (event: MouseEvent): void => { const target = event.target instanceof Element ? event.target : null; const toggle = target?.closest<HTMLElement>('[data-toggle]'); if (toggle) this._toggle(toggle.dataset.toggle!); else { const row = target?.closest<HTMLElement>('[data-value]'); if (row) { this._active = row.dataset.value!; this._select(this._active); } } };
  private _onKeydown = (event: KeyboardEvent): void => {
    if (event.isComposing || this._composing || event.keyCode === 229 || this._disabled || this.readOnly) return;
    if (event.key === 'Tab' && !event.shiftKey && this.open && focusComboboxFooter(this._footer)) { event.preventDefault(); return; }
    if (event.key === 'Escape' || event.key === 'Tab') { if (this.open && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); } this._setOpen(false); return; }
    const wasOpen = this.open; if (['ArrowDown', 'ArrowUp'].includes(event.key)) this._setOpen(true); if (!this.open) return;
    const entries = this._visible.filter(entry => !entry.disabled); const index = entries.findIndex(entry => entry.option.value === this._active); const current = this._entries.get(this._active); let target: TreeEntry | undefined;
    if (event.key === 'ArrowDown') target = entries[wasOpen ? (index + 1) % entries.length : 0];
    else if (event.key === 'ArrowUp') target = entries[wasOpen ? (index - 1 + entries.length) % entries.length : entries.length - 1];
    else if (event.key === 'Home' && !this._query) target = entries[0]; else if (event.key === 'End' && !this._query) target = entries.at(-1);
    else if (event.key === 'ArrowRight' && !this._query && current && this._canExpand(current.option)) { event.preventDefault(); if (!this._expanded.has(current.option.value) || current.option.hasChildren) this._toggle(current.option.value, true); else target = entries.find(entry => entry.parent === current.option.value); }
    else if (event.key === 'ArrowLeft' && !this._query && current) { event.preventDefault(); if (this._expanded.has(current.option.value)) this._toggle(current.option.value, false); else if (current.parent) target = this._entries.get(current.parent); }
    else if (event.key === 'Enter' && current && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) { event.preventDefault(); event.stopPropagation(); if (current.option.selectable === false && !this.checkLinked) this._toggle(current.option.value); else this._select(current.option.value); }
    if (target) { event.preventDefault(); this._active = target.option.value; this._scrollActive(target); }
  };
}
function cloneOption(option: HYTreeSelectOption): HYTreeSelectOption { return { ...option, ...(option.children ? { children: option.children.map(cloneOption) } : {}) }; }
function normalizeTree(value: unknown): HYTreeSelectOption[] {
  const keys = new Set<string>(); const visiting = new Set<unknown>();
  const visit = (items: unknown, depth: number): HYTreeSelectOption[] => !Array.isArray(items) || depth > 64 ? [] : items.flatMap(item => { if (!item || typeof item !== 'object' || typeof item.value !== 'string' || !item.value || keys.has(item.value) || visiting.has(item)) return []; keys.add(item.value); visiting.add(item); const children = visit(item.children, depth + 1); visiting.delete(item); return [{ value: item.value, label: typeof item.label === 'string' ? item.label : item.value, ...(item.disabled ? { disabled: true } : {}), ...(item.selectable === false ? { selectable: false } : {}), ...(item.expanded ? { expanded: true } : {}), ...(item.hasChildren ? { hasChildren: true } : {}), ...(children.length ? { children } : {}) }]; }); return visit(value, 0);
}
export function defineTreeSelectComponents(): void { if (!customElements.get('hy-tree-select')) customElements.define('hy-tree-select', HYTreeSelect); }
