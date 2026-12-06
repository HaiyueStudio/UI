import { HY_TOKEN_SEPARATORS, matchToken, readTokenSeparators, splitTokens } from './internal/selection-tokens.js';
import { hyText, watchLocale } from './internal/locale.js';
import { HYValueField } from './internal/value-field.js';
import { focusComboboxFooter, footerContains, HYAnchoredPopup, HY_ANCHORED_POPUP_STYLES, keepComboboxFocus, readSearchDebounce } from './internal/anchored-popup.js';
import { calculateVirtualListRange } from './internal/virtual-range.js';
import { foldTags, readVisibleTagCount } from './internal/tag-overflow.js';

export interface HYSelectOption {
  label: string;
  value: string;
  disabled?: boolean;
  group?: string;
}

export interface HYSelectChangeDetail {
  value: string;
  option: HYSelectOption | null;
}
export interface HYSelectMultipleChangeDetail {
  value: string[];
  values: string[];
  option: HYSelectOption | null;
  options: HYSelectOption[];
}
export type HYSelectSearchProvider = (query: string, signal: AbortSignal) => Promise<readonly HYSelectOption[]>;
export interface HYSelectEndReachedDetail {
  readonly query: string;
  readonly count: number;
  readonly signal: AbortSignal;
  retry(): void;
}

interface TokenBatch {
  controller: AbortController;
  tokens: string[];
  draft: number;
  found?: (HYSelectOption | undefined)[];
}
let selectId = 0;
const VIRTUAL_ROW_HEIGHT = 32;

export class HYSelect extends HTMLElement {
  static readonly formAssociated = true;
  private readonly _wrap = document.createElement('div');
  private readonly _search = document.createElement('input');
  private readonly _select = document.createElement('select');
  private readonly _tags = document.createElement('div');
  private readonly _actions = document.createElement('div');
  private readonly _clear = document.createElement('button');
  private readonly _status = document.createElement('span');
  private readonly _panel = document.createElement('div');
  private readonly _popupShell = document.createElement('div');
  private readonly _footer = document.createElement('slot');
  private readonly _spacer = document.createElement('div');
  private readonly _popup = new HYAnchoredPopup(this, this._search, this._popupShell, () => this._setVirtualOpen(false));
  private _visibleOptions: HYSelectOption[] = [];
  private _active = -1;
  private _virtualOpen = false;
  private _options: HYSelectOption[] = [];
  private readonly _selectedOptions = new Map<string, HYSelectOption>();
  private _tagsExpanded = false;
  private _tagSignature = '';
  private _renderOption: ((option: HYSelectOption) => Node | string) | null = null;
  private _renderTag: ((option: HYSelectOption) => Node | string) | null = null;
  private _renderSelectedLabel: ((option: HYSelectOption) => string) | null = null;
  private _filterText = '';
  private _filterOption: ((query: string, option: HYSelectOption) => boolean) | null = null;
  private _filterSort: ((left: HYSelectOption, right: HYSelectOption, query: string) => number) | null = null;
  private _searchProvider: HYSelectSearchProvider | null = null;
  private _request: AbortController | null = null;
  private _endRequest: AbortController | null = null;
  private _endCount = -1;
  private _tokenBatches: TokenBatch[] = [];
  private _draftRevision = 0;
  private _searchTimer: ReturnType<typeof setTimeout> | undefined;
  private _searchFailed = false;
  private _hasSearchFallback = false;
  private _composing = false;
  private _resetting = false;
  private readonly _formControl = new HYValueField(this, this._select, () => JSON.stringify(this.values), state => {
    this._resetting = true;
    this._cancelSearch();
    this._cancelTokenBatches();
    this._virtualOpen = false;
    this._search.value = this._filterText = '';
    try { this.values = JSON.parse(state) as string[]; }
    catch { this.value = state; }
    this._resetting = false;
    this._render();
  });

  static get observedAttributes(): string[] {
    return ['options', 'value', 'values', 'multiple', 'max-count', 'allow-clear', 'loading', 'remote', 'placeholder', 'disabled', 'searchable', 'aria-label', 'label', 'name', 'required', 'virtual', 'visible-tag-count', 'allow-create', 'search-value'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host {
        display: block;
        width: 100%;
        min-width: 0;
      }
      .wrap {
        display: grid;
        gap: var(--hy-space-2, 4px);
        width: 100%;
        min-width: 0;
      }
      input,
      select {
        box-sizing: border-box;
        width: 100%;
        height: var(--hy-default-control-height, var(--hy-control-height-sm, 28px));
        min-width: 0;
        padding: 0 calc(var(--hy-space-12, 24px) + 4px) 0 var(--hy-space-4, 8px);
        border: 1px solid var(--hy-border-color, #303746);
        border-radius: var(--hy-radius-sm, 4px);
        color: var(--hy-text-color, #d8e2f2);
        background-color: var(--hy-input-bg-color, var(--hy-surface-color, #121822));
        font: var(--hy-font-size-sm, 12px) var(--hy-font-family, system-ui, sans-serif);
        outline: none;
        color-scheme: inherit;
      }
      select {
        appearance: none;
        cursor: pointer;
        background-image:
          linear-gradient(45deg, transparent 50%, var(--hy-select-arrow-color, var(--hy-secondary-text-color, #8fa7c8)) 50%),
          linear-gradient(135deg, var(--hy-select-arrow-color, var(--hy-secondary-text-color, #8fa7c8)) 50%, transparent 50%);
        background-position:
          calc(100% - var(--hy-space-5, 10px) - 5px) center,
          calc(100% - var(--hy-space-5, 10px)) center;
        background-size: 5px 5px, 5px 5px;
        background-repeat: no-repeat;
      }
      select:hover:not(:disabled) {
        border-color: var(--hy-hover-border-color, #435268);
        background-color: var(--hy-select-hover-bg-color, var(--hy-input-bg-color, #151d2a));
      }
      option {
        min-height: var(--hy-default-control-height, var(--hy-control-height-sm, 28px));
        padding: var(--hy-space-3, 6px) var(--hy-space-4, 8px);
        color: var(--hy-select-option-text-color, var(--hy-text-color, #d8e2f2));
        background: var(--hy-select-option-bg-color, var(--hy-menu-bg-color, #1b2230));
        font: var(--hy-font-size-sm, 12px) var(--hy-font-family, system-ui, sans-serif);
      }
      option:checked {
        color: var(--hy-select-option-selected-text-color, var(--hy-selected-text-color, #ffffff));
        background: var(--hy-select-option-selected-bg-color, var(--hy-selected-bg-color, #255a91));
      }
      option:disabled {
        color: var(--hy-disabled-text-color, #65738a);
        background: var(--hy-select-option-bg-color, var(--hy-menu-bg-color, #1b2230));
      }
      input {
        display: none;
      }
      :host([searchable]) input, :host([remote]) input {
        display: block;
      }
      input:focus,
      select:focus {
        border-color: var(--hy-focus-border-color, #3d6fa8);
        box-shadow: 0 0 0 2px var(--hy-focus-ring-color, rgba(61, 111, 168, 0.24));
      }
      input:disabled,
      select:disabled {
        opacity: 0.55;
        cursor: default;
        background-image: none;
      }
      .actions { display: flex; align-items: center; gap: var(--hy-space-2, 4px); }
      .wrap[data-inline-actions] { grid-template-columns: minmax(0, 1fr) auto; }
      .wrap[data-inline-actions] > :is(.tags, .status) { grid-column: 1 / -1; }
      .tags { display: flex; flex-wrap: wrap; gap: var(--hy-space-2, 4px); }
      .tags button, .clear { padding: var(--hy-space-2, 4px); border: 1px solid var(--hy-border-color, #303746);
        border-radius: var(--hy-radius-sm, 4px); background: var(--hy-hover-bg-color, #242752);
        color: var(--hy-text-color, #d8e2f2); font: inherit; cursor: pointer; }
      .status { color: var(--hy-secondary-text-color, #a9add4); font-size: var(--hy-font-size-sm, 12px); }
      .clear:disabled, .tags button:disabled { opacity: .55; cursor: default; }
      [hidden] { display: none !important; }
      ${HY_ANCHORED_POPUP_STYLES}
      .panel { padding: 0; display: flex; flex-direction: column; overflow: hidden; }
      .options { overflow: auto; min-block-size: 0; }
      slot[name="popup-footer"] { display: block; flex: none; }
      .spacer { position: relative; }
      .virtual-option { box-sizing: border-box; position: absolute; inset-inline: 0; padding-inline: 8px; line-height: ${VIRTUAL_ROW_HEIGHT}px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
      .virtual-option.active { color: var(--hy-selected-text-color, #fff); background: var(--hy-selected-bg-color, #255a91); }
      .virtual-option[aria-disabled="true"] { color: var(--hy-disabled-text-color, #65738a); cursor: not-allowed; }
    `;
    this._wrap.className = 'wrap';
    this._search.type = 'search';
    this._search.placeholder = 'Search...';
    this._tags.className = 'tags'; this._tags.part.add('tags');
    this._actions.className = 'actions';
    this._clear.className = 'clear'; this._clear.part.add('clear-button'); this._clear.type = 'button';
    this._clear.textContent = '×'; this._clear.setAttribute('aria-label', hyText(this, 'Clear selection'));
    this._clear.addEventListener('click', () => {
      this._cancelSearch();
      this._cancelTokenBatches();
      this._filterText = this._search.value = '';
      this.values = [];
      this._render();
      this._emitChange(null);
      this.focus();
    });
    this._status.className = 'status'; this._status.part.add('status'); this._status.setAttribute('role', 'status');
    this._popupShell.className = 'panel'; this._popupShell.part.add('panel');
    this._panel.className = 'options'; this._panel.id = `hy-select-options-${++selectId}`; this._panel.part.add('options');
    this._panel.setAttribute('role', 'listbox'); this._panel.setAttribute('aria-label', 'Options');
    this._spacer.className = 'spacer'; this._panel.append(this._spacer);
    this._footer.name = 'popup-footer'; this._footer.part.add('popup-footer');
    this._footer.addEventListener('slotchange', () => this._render());
    this._footer.addEventListener('pointerdown', keepComboboxFocus);
    this._footer.addEventListener('focusout', event => {
      if (event.relatedTarget !== this._search && !footerContains(this._footer, event.relatedTarget)) this._setVirtualOpen(false);
    });
    this._footer.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.preventDefault(); event.stopPropagation();
      this._search.focus(); this._setVirtualOpen(false);
    });
    this._popupShell.append(this._panel, this._footer);
    this._panel.addEventListener('scroll', () => { this._renderWindow(); this._checkEndReached(); }, { passive: true });
    this._panel.addEventListener('wheel', event => { if (event.deltaY > 0) this._checkEndReached(); }, { passive: true });
    this._panel.addEventListener('pointerdown', event => { if (event.target instanceof Element && event.target.closest('[role="option"]')) event.preventDefault(); });
    this._search.addEventListener('click', () => this._setVirtualOpen(true));
    this._search.addEventListener('blur', event => { if (!footerContains(this._footer, event.relatedTarget)) this._setVirtualOpen(false); });
    this._search.addEventListener('keydown', this._onVirtualKey);
    this._search.addEventListener('compositionstart', () => { this._composing = true; this._cancelSearch(); });
    this._search.addEventListener('compositionend', () => { this._composing = false; this._onSearchInput(); });
    this._search.addEventListener('paste', event => {
      if (!this.multiple || this._search.disabled || this._search.readOnly || this._composing) return;
      const paste = event.clipboardData?.getData('text/plain') ?? '';
      const value = this._search.value;
      const text = value.slice(0, this._search.selectionStart ?? 0) + paste + value.slice(this._search.selectionEnd ?? value.length);
      const tokens = splitTokens(text, this.hasAttribute('token-separators') ? this.tokenSeparators : HY_TOKEN_SEPARATORS);
      if (tokens.length < 2) return;
      event.preventDefault();
      this._selectTokens(tokens);
    });
    this._actions.append(this._select, this._clear);
    this._wrap.append(this._tags, this._search, this._actions, this._status);
    root.append(style, this._wrap, this._popupShell);
  }

  private _stopLocale: (() => void) | null = null;
  connectedCallback(): void {
    this._stopLocale?.();
    this._stopLocale = watchLocale(this, () => this._render());
    this._select.addEventListener('change', this._onChange);
    this._search.addEventListener('input', this._onSearchInput);
    this._syncFromAttributes();
    if (this.hasAttribute('search-value')) this._applySearch(this.getAttribute('search-value') ?? '', false);
    this._render();
    this._formControl.connect();
  }

  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null;
    this._select.removeEventListener('change', this._onChange);
    this._search.removeEventListener('input', this._onSearchInput);
    this._filterText = '';
    this._search.value = '';
    this._composing = false;
    this._virtualOpen = false;
    this._popup.dispose();
    this._cancelSearch();
    this._cancelTokenBatches();
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (oldValue === newValue || this._resetting) return;
    if (name === 'options') {
      this._readOptionsAttribute();
      this._hasSearchFallback = this._searchFailed;
    }
    if (name === 'disabled' && this.disabled) { this._cancelSearch(); this._cancelTokenBatches(); }
    if (name === 'multiple' && !this.multiple) this._cancelTokenBatches();
    if (name === 'values' && this.multiple && !this.values.length) this._cancelTokenBatches();
    if (name === 'virtual' && !this.virtual) this._setVirtualOpen(false);
    if (name === 'search-value') { this._applySearch(newValue ?? '', false); return; }
    if (name === 'aria-label' || name === 'label') this._syncAriaLabel();
    this._render();
  }

  get options(): HYSelectOption[] {
    return this._options;
  }

  get searchValue(): string { return this._filterText; }
  set searchValue(value: string) {
    if (this.getAttribute('search-value') !== value) this.setAttribute('search-value', value);
    else if (this._filterText !== value) this._applySearch(value, false);
  }
  get filterSort(): typeof this._filterSort { return this._filterSort; }
  set filterSort(value: typeof this._filterSort) { this._filterSort = value; this._render(); }

  set options(value: HYSelectOption[]) {
    this._options = Array.isArray(value) ? value : [];
    this._hasSearchFallback = this._searchFailed;
    this._render();
  }

  get value(): string {
    return this.multiple ? this.values[0] ?? '' : this.getAttribute('value') ?? '';
  }

  set value(value: string) {
    if (this.multiple) this.values = value ? [value] : [];
    else this.setAttribute('value', value);
  }

  get values(): string[] {
    const value = this.getAttribute('value') ?? '';
    if (!this.multiple || !this.hasAttribute('values')) return value ? [value] : [];
    try {
      const items: unknown = JSON.parse(this.getAttribute('values') ?? '[]');
      if (Array.isArray(items)) return [...new Set(items.filter((item): item is string => typeof item === 'string' && item !== ''))].slice(0, this.maxCount);
    } catch { /* Malformed attributes represent no selection. */ }
    return [];
  }
  set values(values: readonly string[]) {
    if (this.multiple) this.setAttribute('values', JSON.stringify([...new Set(values.filter(value => value !== ''))].slice(0, this.maxCount)));
    else this.value = values[0] ?? '';
  }
  get multiple(): boolean { return this.hasAttribute('multiple'); }
  set multiple(value: boolean) {
    const previous = this.values;
    this.toggleAttribute('multiple', value);
    this.values = previous;
    if (!value) this.removeAttribute('values');
  }
  get maxCount(): number { const n = Number(this.getAttribute('max-count')); return n > 0 && Number.isFinite(n) ? Math.max(1, Math.floor(n)) : Infinity; }
  set maxCount(value: number) { if (Number.isFinite(value) && value > 0) this.setAttribute('max-count', String(value)); else this.removeAttribute('max-count'); }
  get allowClear(): boolean { return this.hasAttribute('allow-clear'); }
  set allowClear(value: boolean) { this.toggleAttribute('allow-clear', value); }
  get loading(): boolean { return this.hasAttribute('loading'); }
  set loading(value: boolean) { this.toggleAttribute('loading', value); }
  get remote(): boolean { return this.hasAttribute('remote') || this._searchProvider !== null; }
  set remote(value: boolean) { this.toggleAttribute('remote', value); }
  get virtual(): boolean { return this.hasAttribute('virtual') || this.allowCreate || this._footer.assignedElements().length > 0; }
  get visibleTagCount(): number { return readVisibleTagCount(this); }
  set visibleTagCount(value: number) { if (Number.isSafeInteger(value) && value >= 0) this.setAttribute('visible-tag-count', String(value)); else this.removeAttribute('visible-tag-count'); }
  get allowCreate(): boolean { return this.hasAttribute('allow-create'); }
  set allowCreate(value: boolean) { this.toggleAttribute('allow-create', value); }
  get renderOption(): ((option: HYSelectOption) => Node | string) | null { return this._renderOption; }
  set renderOption(value: ((option: HYSelectOption) => Node | string) | null) { this._renderOption = value; this._renderWindow(); }
  get renderTag(): ((option: HYSelectOption) => Node | string) | null { return this._renderTag; }
  set renderTag(value: ((option: HYSelectOption) => Node | string) | null) { this._renderTag = value; this._tagSignature = ''; this._render(); }
  get renderSelectedLabel(): ((option: HYSelectOption) => string) | null { return this._renderSelectedLabel; }
  set renderSelectedLabel(value: ((option: HYSelectOption) => string) | null) { this._renderSelectedLabel = value; this._render(); }
  get tokenSeparators(): string[] { return readTokenSeparators(this); }
  set tokenSeparators(value: readonly string[]) { this.setAttribute('token-separators', JSON.stringify(value)); }
  set virtual(value: boolean) { this.toggleAttribute('virtual', value); }
  get searchProvider(): HYSelectSearchProvider | null { return this._searchProvider; }
  get filterOption(): ((query: string, option: HYSelectOption) => boolean) | null { return this._filterOption; }
  set filterOption(value: ((query: string, option: HYSelectOption) => boolean) | null) { this._filterOption = value; this._render(); }
  get searchDebounce(): number { return readSearchDebounce(this, 150); }
  set searchDebounce(value: number) { this.setAttribute('search-debounce', String(value)); }
  retrySearch(): void {
    if (this._searchProvider && this.isConnected && !this._search.disabled) {
      this._cancelSearch();
      this._scheduleSearch(this._filterText, this._searchProvider);
      this._render();
    }
  }
  set searchProvider(value: HYSelectSearchProvider | null) {
    if (value === this._searchProvider) return;
    this._cancelSearch();
    this._cancelTokenBatches();
    this._searchProvider = value;
    if (this._filterText && this.isConnected && !this._search.disabled) {
      if (value) this._scheduleSearch(this._filterText, value);
      else if (this.remote) {
        this._filterText = this._search.value = '';
        this._setVirtualOpen(false);
      }
    }
    this._render();
  }

  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }

  set disabled(value: boolean) {
    if (value) this.setAttribute('disabled', '');
    else this.removeAttribute('disabled');
  }

  get searchable(): boolean {
    return this.hasAttribute('searchable');
  }

  set searchable(value: boolean) {
    if (value) this.setAttribute('searchable', '');
    else this.removeAttribute('searchable');
  }

  get label(): string {
    return this.getAttribute('label') ?? '';
  }

  set label(value: string) {
    if (value) this.setAttribute('label', value);
    else this.removeAttribute('label');
  }

  private _syncFromAttributes(): void {
    // Dynamic consumers commonly assign `options` before appending the element.
    // Do not erase that programmatic state merely because no attribute exists.
    if (this.hasAttribute('options')) this._readOptionsAttribute();
    this._syncAriaLabel();
  }

  private _readOptionsAttribute(): void {
    const raw = this.getAttribute('options');
    if (!raw) {
      this._options = [];
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      this._options = Array.isArray(parsed)
        ? parsed.map((item) => ({
            label: String(item.label ?? item.value ?? ''),
            value: String(item.value ?? item.label ?? ''),
            disabled: Boolean(item.disabled),
            ...(typeof item.group === 'string' ? { group: item.group } : {}),
          }))
        : [];
    } catch (error) {
      console.warn('Invalid hy-select options attribute.', error);
    }
  }

  private _render(): void {
    const values = this.values;
    const selected = new Set(values);
    for (const [key] of this._selectedOptions) if (!selected.has(key)) this._selectedOptions.delete(key);
    for (const item of this._options) if (selected.has(item.value)) this._selectedOptions.set(item.value, item);
    const waiting = this._searchPending;
    const visibleOptions = waiting || this._searchFailed && !this._hasSearchFallback ? [] : (this.searchable || this.allowCreate) && !this.remote && this._filterText
      ? this._options.filter(item => this._matchesFilter(item, this._filterText))
      : this._options;
    const available = this.multiple ? visibleOptions.filter(item => !selected.has(item.value)) : [...visibleOptions];
    const compare = this._filterSort;
    if (compare) available.sort((left, right) => compare({ ...left }, { ...right }, this._filterText));
    const current = !this.multiple && this.value
      ? this._selectedOptions.get(this.value) ?? (this.remote ? { value: this.value, label: this.value } : undefined)
      : undefined;
    if (!this.virtual && current && !available.some(item => item.value === current.value)) {
      available.unshift(current);
    }
    const nativeOptions = (this.virtual ? (current ? [current] : []) : available).map(option =>
      this._renderSelectedLabel && current?.value === option.value ? { ...option, label: this._renderSelectedLabel({ ...option }) } : option,
    );
    if (this.multiple || this.allowClear || this.hasAttribute('placeholder')) {
      this._renderNativeOptions([
        { label: this.getAttribute('placeholder') ?? (this.multiple ? 'Add an option' : hyText(this, 'Select an option')), value: '', disabled: true },
        ...nativeOptions,
      ]);
    } else this._renderNativeOptions(nativeOptions);
    this._select.value = this.multiple ? '' : this.value;
    this._renderTags(this.multiple ? values : []);
    this._search.style.display = this.searchable || this.remote || this.virtual ? 'block' : '';
    this._search.readOnly = this.virtual && !this.searchable && !this.remote && !this.allowCreate;
    this._select.hidden = this.virtual;
    this._formControl.setAnchor(this.virtual ? this._search : this._select);
    this._clear.hidden = !this.allowClear || !values.length && !this._tokenBatches.length;
    this._actions.hidden = this.virtual && this._clear.hidden;
    this._wrap.toggleAttribute('data-inline-actions', this.virtual && !this._clear.hidden);
    this._status.textContent = waiting ? hyText(this, 'Loading…')
      : this.multiple && values.length >= this.maxCount ? hyText(this, 'Selection limit reached')
      : !available.length ? hyText(this, 'No options') : '';
    this._status.hidden = !this._status.textContent;
    this._syncDisabled();
    const active = this._visibleOptions[this._active]?.value;
    this._active = available.findIndex(option => option.value === active && !option.disabled);
    this._visibleOptions = available;
    this._syncVirtual();
  }

  private _renderTags(values: string[]): void {
    this._tags.hidden = values.length === 0;
    const options = values.map(value => this._selectedOptions.get(value) ?? { value, label: value });
    const limit = this.visibleTagCount;
    const disabled = this.disabled || this._formControl.disabled;
    const signature = JSON.stringify([limit, options.map(({ value, label, group, disabled }) => [value, label, group, disabled])]);
    if (signature === this._tagSignature) {
      for (const button of this._tags.querySelectorAll('button')) button.disabled = disabled;
      return;
    }
    this._tagSignature = signature;
    const active = this.shadowRoot?.activeElement as HTMLElement | null;
    const activeTag = active?.dataset.value;
    const focusedSummary = active?.localName === 'summary' && this._tags.contains(active);
    const existing = this._tags.querySelector('details');
    if (existing) this._tagsExpanded = existing.open;
    let restore: HTMLElement | null = null;
    const tags = options.map(option => {
      const { value, label } = option;
      const button = document.createElement('button');
      button.type = 'button'; button.part.add('tag'); button.dataset.value = value;
      button.append(this._renderTag?.({ ...option }) ?? label, ' ×');
      button.setAttribute('aria-label', `Remove ${label}`);
      button.disabled = disabled;
      button.addEventListener('click', () => {
        const option = this._selectedOptions.get(value) ?? null;
        this.values = this.values.filter(item => item !== value);
        this._emitChange(option);
        this.focus();
      });
      if (value === activeTag) restore = button;
      return button;
    });
    this._tags.replaceChildren(...foldTags(tags, limit, this._tagsExpanded, open => { this._tagsExpanded = open; }));
    if (focusedSummary) restore = this._tags.querySelector('summary') ?? tags[0] ?? null;
    (restore as HTMLElement | null)?.focus({ preventScroll: true });
  }

  private _renderNativeOptions(options: readonly HYSelectOption[]): void {
    if (options.some(item => item.group)) {
      const fragment = document.createDocumentFragment();
      let group: HTMLOptGroupElement | null = null;
      for (const item of options) {
        if (!item.group) group = null;
        else if (group?.label !== item.group) {
          group = document.createElement('optgroup');
          group.label = item.group;
          fragment.append(group);
        }
        const option = new Option(item.label, item.value);
        option.disabled = Boolean(item.disabled);
        (group ?? fragment).append(option);
      }
      this._select.replaceChildren(fragment);
      return;
    }
    if (this._select.querySelector('optgroup')) this._select.replaceChildren();
    for (const [index, item] of options.entries()) {
      const option = this._select.options.item(index);
      if (!option) {
        const created = new Option(item.label, item.value);
        created.disabled = Boolean(item.disabled);
        this._select.append(created);
        continue;
      }
      if (option.value !== item.value) option.value = item.value;
      if (option.textContent !== item.label) option.textContent = item.label;
      if (option.disabled !== Boolean(item.disabled)) option.disabled = Boolean(item.disabled);
    }
    if (this._select.length !== options.length) this._select.length = options.length;
  }

  private _syncDisabled(): void {
    const disabled = this.disabled || this._formControl.disabled;
    this._select.disabled = disabled || (this.multiple && this.values.length >= this.maxCount);
    this._select.required = this.hasAttribute('required') && !this.multiple && !this.virtual;
    this._search.disabled = this._clear.disabled = disabled;
    const values = this.multiple ? this.values : this._select.value ? [this._select.value] : [];
    const name = this.getAttribute('name');
    const data = new FormData();
    if (name) for (const value of values) data.append(name, value);
    this._formControl.sync(this.multiple ? data : this._select.value, !values.length);
  }

  get form(): HTMLFormElement | null { return this._formControl.internals.form; }
  get validity(): ValidityState { return this._formControl.internals.validity; }
  get validationMessage(): string { return this._formControl.internals.validationMessage; }
  checkValidity(): boolean { return this._formControl.internals.checkValidity(); }
  reportValidity(): boolean { return this._formControl.internals.reportValidity(); }
  setCustomValidity(message: string): void { this._formControl.setError(message); this._syncDisabled(); }
  formDisabledCallback(disabled: boolean): void {
    this._formControl.disabled = disabled;
    if (disabled) { this._cancelSearch(); this._cancelTokenBatches(); }
    this._render();
  }
  formResetCallback(): void { this._formControl.reset(); }
  formStateRestoreCallback(state: string | File | FormData | null): void { this._formControl.restore(state); }
  override focus(options?: FocusOptions): void {
    const target = this.searchable || this.remote || this.virtual ? this._search : this._select.disabled ? this._tags.querySelector('button:not(:disabled)') : this._select;
    (target as HTMLElement | null)?.focus(options);
  }

  private _syncAriaLabel(): void {
    const label = this.getAttribute('aria-label') ?? this.getAttribute('label') ?? '';
    if (label) {
      this._select.setAttribute('aria-label', label);
      this._search.setAttribute('aria-label', `${label} search`);
    } else {
      this._select.removeAttribute('aria-label');
      this._search.removeAttribute('aria-label');
    }
  }

  private _matchesFilter(option: HYSelectOption, filter: string): boolean {
    if (this._filterOption) return this._filterOption(filter, { ...option });
    const haystack = `${option.label} ${option.value}`.toLowerCase();
    const needle = filter.trim().toLowerCase();
    if (!needle) return true;
    let index = 0;
    for (const char of needle) {
      index = haystack.indexOf(char, index);
      if (index < 0) return false;
      index++;
    }
    return true;
  }

  private _onChange = (): void => {
    this._choose(this._select.value);
  };

  private _choose(value: string): void {
    const option = this._options.find(item => item.value === value) ?? this._selectedOptions.get(value) ?? null;
    if (this.multiple) {
      if (!value || this.values.length >= this.maxCount || this.values.includes(value)) return;
      this.values = [...this.values, value];
    } else this.value = value;
    this._emitChange(option);
  }

  private _emitChange(option: HYSelectOption | null): void {
    const values = this.values;
    const detail = this.multiple
      ? { value: values, values, option, options: values.map(value => this._selectedOptions.get(value) ?? { value, label: value }) }
      : { value: this.value, option };
    this.dispatchEvent(new CustomEvent<HYSelectChangeDetail | HYSelectMultipleChangeDetail>('value-change', {
      detail,
      bubbles: true,
      composed: true,
    }));
  };

  private _onSearchInput = (): void => {
    if (this._composing || this._search.disabled || this._search.readOnly) return;
    const tokens = this.multiple ? splitTokens(this._search.value, this.tokenSeparators) : [];
    if (tokens.length > 1) { this._selectTokens(tokens); return; }
    this._applySearch(this._search.value, true);
  };

  private _applySearch(query: string, user: boolean): void {
    this._draftRevision++;
    this._filterText = this._search.value = query;
    if (this.virtual) { if (user) this._virtualOpen = true; this._active = -1; this._panel.scrollTop = 0; }
    this._cancelSearch();
    if (user) this.dispatchEvent(new CustomEvent('search', { detail: { query }, bubbles: true, composed: true }));
    const provider = this._searchProvider;
    if (provider && query === this._filterText && this.isConnected && !this._search.disabled) this._scheduleSearch(query, provider);
    this._render();
  }

  private _selectTokens(parts: readonly string[]): void {
    this._cancelSearch();
    const tokens = [...new Set(parts.map(value => value.trim()).filter(Boolean))];
    this._filterText = this._search.value = '';
    const draft = ++this._draftRevision;
    if (!tokens.length) { this._render(); return; }
    const controller = new AbortController();
    const batch: TokenBatch = { controller, tokens, draft };
    this._tokenBatches.push(batch);
    const provider = this._searchProvider;
    const resolve = (token: string, options: readonly HYSelectOption[]): HYSelectOption | undefined => {
      const match = matchToken(options, token);
      if (match) return match.disabled ? undefined : match;
      if (match === undefined && this.allowCreate && (!this.remote || provider)) return { value: token, label: token };
      return undefined;
    };
    if (!provider) {
      batch.found = tokens.map(token => resolve(token, this._options));
      this._flushTokenBatches();
      return;
    }
    this._render();
    void Promise.all(tokens.map(async token => {
      if (controller.signal.aborted) return undefined;
      try { return resolve(token, await provider(token, controller.signal)); }
      catch (error) {
        if (!controller.signal.aborted) {
          this.dispatchEvent(new CustomEvent('search-error', { detail: { query: token, error }, bubbles: true, composed: true }));
        }
        return undefined;
      }
    })).then(found => {
      if (controller.signal.aborted) return;
      batch.found = found;
      this._flushTokenBatches();
    });
  }

  private _flushTokenBatches(): void {
    // Fetches can finish in either order, but appending and enforcing maxCount follow input order.
    for (let batch = this._tokenBatches[0]; batch?.found; batch = this._tokenBatches[0]) {
      this._tokenBatches.shift();
      this._commitTokenBatch(batch.tokens, batch.found, batch.draft);
    }
  }

  private _commitTokenBatch(tokens: readonly string[], found: readonly (HYSelectOption | undefined)[], draft: number): void {
    const selected = new Set(this.values);
    const rejected: string[] = [];
    let last: HYSelectOption | null = null;
    found.forEach((option, index) => {
      if (!option || selected.size >= this.maxCount && !selected.has(option.value)) {
        rejected.push(tokens[index]!);
        return;
      }
      if (selected.has(option.value)) return;
      selected.add(option.value);
      last = option;
      this._selectedOptions.set(option.value, option);
      if (this._searchProvider) this._options = this._options.map(item => item.value === option.value ? option : item);
    });
    if (draft === this._draftRevision) {
      this._filterText = this._search.value = rejected.join(', ');
      this._searchFailed = rejected.length > 0 && this.remote;
    }
    if (last) { this.values = [...selected]; this._emitChange(last); }
    else this._render();
  }

  private _cancelTokenBatches(): void {
    const batches = this._tokenBatches;
    this._tokenBatches = [];
    for (const batch of batches) batch.controller.abort();
  }

  private _scheduleSearch(query: string, provider: HYSelectSearchProvider): void {
    clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => {
      this._searchTimer = undefined;
      const request = new AbortController();
      this._request = request;
      this._render();
      void Promise.resolve().then(() => {
        if (!request.signal.aborted) return provider(query, request.signal);
      }).then(options => {
        if (this._request === request && options) this.options = [...options];
      }, (error: unknown) => {
        if (this._request === request) {
          this._searchFailed = true;
          this.dispatchEvent(new CustomEvent('search-error', { detail: { query, error }, bubbles: true, composed: true }));
        }
      }).finally(() => {
        if (this._request === request) { this._request = null; this._render(); }
      });
    }, this.searchDebounce);
  }

  private _cancelSearch(): void {
    this._invalidateEndRequest();
    this._searchFailed = false;
    this._hasSearchFallback = false;
    clearTimeout(this._searchTimer);
    this._searchTimer = undefined;
    this._request?.abort();
    this._request = null;
  }

  private get _searchPending(): boolean { return this.loading || this._request !== null || this._searchTimer !== undefined; }

  private _invalidateEndRequest(): void {
    this._endRequest?.abort();
    this._endRequest = null;
    this._endCount = -1;
  }

  private _checkEndReached(): void {
    const count = this._visibleOptions.length;
    if (!this._virtualOpen || this._popupShell.hidden || this._searchPending || this._endCount === count || !count ||
        this._panel.scrollTop + this._panel.clientHeight < this._panel.scrollHeight - 2) return;
    this._invalidateEndRequest();
    const request = new AbortController();
    this._endRequest = request;
    this._endCount = count;
    this.dispatchEvent(new CustomEvent<HYSelectEndReachedDetail>('end-reached', {
      bubbles: true, composed: true,
      detail: { query: this._filterText, count, signal: request.signal, retry: () => {
        if (this._endRequest === request) this._invalidateEndRequest();
      } },
    }));
  }

  private _setVirtualOpen(open: boolean): void {
    if (open && (!this.virtual || this._search.disabled || this.multiple && this.values.length >= this.maxCount)) return;
    if (this._virtualOpen === open) return;
    this._virtualOpen = open;
    if (!open) this._invalidateEndRequest();
    this._active = -1;
    this._panel.scrollTop = 0;
    if (!open && !this.remote && this._filterText && !this.hasAttribute('search-value')) {
      this._filterText = '';
      this._search.value = '';
      this._render();
      return;
    }
    if (open && !this.multiple) this._search.value = this._filterText;
    this._syncVirtual();
  }
  private _syncVirtual(): void {
    const open = this.virtual && this._virtualOpen && !this._search.disabled && (!this.multiple || this.values.length < this.maxCount);
    if (this._virtualOpen && !open) { this._setVirtualOpen(false); return; }
    if (!this.virtual) {
      for (const name of ['role', 'aria-haspopup', 'aria-expanded', 'aria-controls', 'aria-autocomplete', 'aria-activedescendant', 'aria-required']) this._search.removeAttribute(name);
      if (this._search.value !== this._filterText) this._search.value = this._filterText;
      this._popup.hide();
      return;
    }
    this._search.setAttribute('role', 'combobox');
    this._search.setAttribute('aria-haspopup', 'listbox');
    this._search.setAttribute('aria-controls', this._panel.id);
    this._search.setAttribute('aria-expanded', String(open));
    this._search.setAttribute('aria-required', String(this.hasAttribute('required')));
    this._search.setAttribute('aria-autocomplete', this._search.readOnly ? 'none' : 'list');
    this._search.placeholder = this.getAttribute('placeholder') ?? hyText(this, 'Select an option');
    if (!open) {
      if (!this.multiple) {
        const option = this._selectedOptions.get(this.value) ?? { value: this.value, label: this.value };
        this._search.value = this.value && this._renderSelectedLabel ? this._renderSelectedLabel({ ...option }) : option.label;
      }
      this._search.removeAttribute('aria-activedescendant');
      this._popup.hide();
      return;
    }
    const count = this._visibleOptions.length;
    this._spacer.style.height = `${count * VIRTUAL_ROW_HEIGHT}px`;
    this._panel.style.height = `${Math.min(8, Math.max(1, count)) * VIRTUAL_ROW_HEIGHT}px`;
    this._popup.show();
    this._renderWindow();
  }
  private _renderWindow(): void {
    if (!this._virtualOpen || this._popupShell.hidden) return;
    const { startIndex, endIndex } = calculateVirtualListRange(this._visibleOptions.length, VIRTUAL_ROW_HEIGHT, this._panel.clientHeight, this._panel.scrollTop, 3);
    const fragment = document.createDocumentFragment();
    for (let index = startIndex; index < endIndex; index++) {
      const option = this._visibleOptions[index]!;
      const row = document.createElement('div'); row.className = 'virtual-option'; row.part.add('option');
      row.id = `${this._panel.id}-${index}`; row.setAttribute('role', 'option');
      row.setAttribute('aria-posinset', String(index + 1)); row.setAttribute('aria-setsize', String(this._visibleOptions.length));
      row.setAttribute('aria-selected', String(this.values.includes(option.value)));
      row.setAttribute('aria-disabled', String(Boolean(option.disabled)));
      row.classList.toggle('active', index === this._active);
      const content = this._renderOption?.({ ...option }) ?? option.label;
      if (option.group) row.setAttribute('aria-label', `${option.group}: ${option.label}`);
      if (option.group && !this._renderOption) row.append(`${option.group} · `);
      row.append(content);
      row.style.top = `${index * VIRTUAL_ROW_HEIGHT}px`; row.style.height = `${VIRTUAL_ROW_HEIGHT}px`;
      row.addEventListener('click', () => this._pickVirtual(index));
      fragment.append(row);
    }
    if (!fragment.childElementCount) {
      const status = document.createElement('div'); status.className = 'status'; status.textContent = this._status.textContent || hyText(this, 'No options');
      fragment.append(status);
    }
    this._spacer.replaceChildren(fragment);
    if (this._active >= startIndex && this._active < endIndex) this._search.setAttribute('aria-activedescendant', `${this._panel.id}-${this._active}`);
    else this._search.removeAttribute('aria-activedescendant');
  }
  private _pickVirtual(index: number): void {
    const option = this._visibleOptions[index];
    if (!option || option.disabled) return;
    this._choose(option.value);
    if (!this.multiple) this._setVirtualOpen(false);
  }
  private _onVirtualKey = (event: KeyboardEvent): void => {
    if (!this.virtual || event.isComposing || this._composing) return;
    if (event.key === 'Tab' && !event.shiftKey && this._virtualOpen && focusComboboxFooter(this._footer)) {
      event.preventDefault(); return;
    }
    if (event.key === 'Escape' && this._virtualOpen) {
      event.preventDefault(); event.stopPropagation(); this._setVirtualOpen(false); return;
    }
    if (event.key === 'Enter' && this._virtualOpen && this._active >= 0) {
      event.preventDefault(); this._pickVirtual(this._active); return;
    }
    if (event.key === 'Enter' && this.allowCreate && this._virtualOpen) {
      event.preventDefault();
      const value = this._search.value.trim();
      if (!value || this._search.disabled || this._searchPending || this._tokenBatches.length || this.multiple && this.values.length >= this.maxCount) return;
      const options = this._searchFailed && !this._hasSearchFallback ? [] : this._options;
      const labels = options.filter(item => item.label.trim().toLowerCase() === value.toLowerCase());
      const exact = options.find(item => item.value === value);
      if (!exact && labels.length > 1) return;
      const option = exact ?? labels[0];
      if (option?.disabled) return;
      if (!option) {
        if (this._searchFailed) return;
        this._options = [...this._options, { label: value, value }];
        this._selectedOptions.set(value, { label: value, value });
      }
      this._choose(option?.value ?? value);
      this._setVirtualOpen(false);
      return;
    }
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    this._setVirtualOpen(true);
    if (this._popupShell.hidden) return;
    const count = this._visibleOptions.length;
    const step = event.key === 'ArrowDown' ? 1 : -1;
    if (step > 0 && this._active >= 0 && !this._visibleOptions.slice(this._active + 1).some(option => !option.disabled)) this._checkEndReached();
    let index = this._active < 0 && step < 0 ? 0 : this._active;
    for (let hops = 0; hops < count; hops++) {
      index = (index + step + count) % count;
      if (this._visibleOptions[index]?.disabled) continue;
      this._active = index;
      const top = index * VIRTUAL_ROW_HEIGHT;
      if (top < this._panel.scrollTop) this._panel.scrollTop = top;
      else if (top + VIRTUAL_ROW_HEIGHT > this._panel.scrollTop + this._panel.clientHeight) this._panel.scrollTop = top + VIRTUAL_ROW_HEIGHT - this._panel.clientHeight;
      this._renderWindow();
      return;
    }
  };
}

export function defineSelectComponents(): void {
  if (!customElements.get('hy-select')) {
    customElements.define('hy-select', HYSelect);
  }
}
