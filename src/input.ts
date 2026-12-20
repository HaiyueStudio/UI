import { HYFormControl } from './internal/form-control.js';
import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export type HYInputType = 'text' | 'number' | 'color' | 'search' | 'password' | 'textarea';
export type HYInputSearchSource = 'enter' | 'button' | 'api';

export interface HYInputChangeDetail {
  value: string;
  valueAsNumber: number | null;
  valid: boolean;
}

export interface HYInputSearchDetail {
  value: string;
  valid: boolean;
  source: HYInputSearchSource;
}

export interface HYInputSearchCancelDetail { readonly value: string; readonly previousValue: string; }

export class HYInput extends HTMLElement {
  static readonly formAssociated = true;
  private readonly _control = document.createElement('div');
  private readonly _prefix = document.createElement('span');
  private readonly _prefixSlot = document.createElement('slot');
  private readonly _prefixText = document.createElement('span');
  private readonly _input = document.createElement('input');
  private readonly _textarea = document.createElement('textarea');
  private readonly _clearButton = document.createElement('button');
  private readonly _count = document.createElement('span');
  private readonly _suffix = document.createElement('span');
  private readonly _suffixSlot = document.createElement('slot');
  private readonly _suffixText = document.createElement('span');
  private readonly _searchCancelButton = document.createElement('button');
  private _stopLocale: (() => void) | undefined;
  private readonly _searchButton = document.createElement('button');
  private readonly _formControl = new HYFormControl(this, this._input);
  private _autosizeObserver: ResizeObserver | null = null;
  private _measuredWidth = -1;

  static get observedAttributes(): string[] {
    return [
      'type', 'value', 'min', 'max', 'step', 'placeholder', 'disabled', 'readonly',
      'required', 'name', 'autocomplete', 'aria-label', 'title', 'prefix', 'suffix', 'minlength', 'maxlength', 'pattern',
      'search-label', 'search-shape', 'search-cancel', 'search-cancel-label', 'clear-on-search-cancel', 'allow-clear', 'show-count', 'rows', 'autosize', 'max-rows',
    ];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; width: 100%; min-width: 0; }
      .control {
        display: flex;
        width: 100%;
        min-width: 0;
        height: var(--hy-input-height, var(--hy-default-control-height, var(--hy-control-height-sm, 28px)));
        box-sizing: border-box;
        align-items: stretch;
        overflow: hidden;
        border: 1px solid var(--hy-border-color, #303746);
        border-radius: var(--hy-input-radius, var(--hy-radius-sm, 4px));
        color: var(--hy-text-color, #d8e2f2);
        background: var(--hy-input-bg-color, var(--hy-surface-color, #121822));
        transition: border-color 120ms ease, box-shadow 120ms ease;
      }
      .control:hover:not(.disabled):not(.readonly) { border-color: var(--hy-hover-border-color, #435268); }
      .control:focus-within { border-color: var(--hy-focus-border-color, #3d6fa8); box-shadow: 0 0 0 2px var(--hy-focus-ring-color, rgba(61, 111, 168, 0.24)); }
      .control.invalid { border-color: var(--hy-invalid-border-color, #b64f62); }
      .control.disabled, .control.readonly { opacity: 0.55; }
      input, textarea {
        flex: 1 1 auto;
        width: 0;
        min-width: 0;
        box-sizing: border-box;
        padding: 0 var(--hy-input-padding-inline, var(--hy-space-4, 8px));
        border: 0;
        outline: none;
        color: inherit;
        background: transparent;
        font: var(--hy-input-font, var(--hy-font-size-sm, 12px) var(--hy-font-family, system-ui, sans-serif));
        color-scheme: inherit;
      }
      .control.multiline { height: auto; }
      textarea { padding-block: var(--hy-space-3, 6px); line-height: 1.5; resize: vertical; }
      :host([autosize]) textarea { field-sizing: content; resize: none; min-height: calc(var(--_rows, 2) * 1lh + var(--hy-space-3, 6px) * 2); max-height: calc(var(--_max-rows, 8) * 1lh + var(--hy-space-3, 6px) * 2); }
      .clear { flex: 0 0 auto; align-self: center; margin-inline: 3px; background: transparent; border: 0; color: inherit; cursor: pointer; }
      :host([allow-clear]) input[type="search"]::-webkit-search-cancel-button { display: none; }
      [hidden] { display: none !important; }
      input:disabled, input:read-only { cursor: default; }
      input[type="color"] { min-width: 42px; padding: calc(var(--hy-space-1, 2px) + 1px); cursor: pointer; }
      input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; }
      input[type="color"]::-webkit-color-swatch { border: 0; border-radius: var(--hy-radius-xs, 2px); }
      input[type="search"]::-webkit-search-cancel-button { cursor: pointer; }
      .affix {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        max-width: 42%;
        padding-inline: var(--hy-input-affix-padding, var(--hy-space-4, 8px));
        overflow: hidden;
        color: var(--hy-input-affix-color, var(--hy-muted-text-color, var(--hy-muted-color, #8290a3)));
        font: var(--hy-input-affix-font, var(--hy-font-size-sm, 12px) var(--hy-font-family, system-ui, sans-serif));
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .prefix { padding-right: 0; }
      .suffix { padding-left: 0; }
      .affix[hidden], .search-button[hidden] { display: none; }
      .search-button {
        display: grid;
        flex: 0 0 var(--hy-input-search-button-width, 32px);
        width: var(--hy-input-search-button-width, 32px);
        padding: 0;
        place-items: center;
        border: 0;
        border-left: 1px solid var(--hy-border-color, #303746);
        color: var(--hy-input-search-color, var(--hy-accent-color, #79a8ff));
        background: var(--hy-input-search-bg, color-mix(in srgb, var(--hy-accent-color, #79a8ff) 11%, transparent));
        cursor: pointer;
        font: var(--hy-font-size-lg, 16px)/var(--hy-line-height-tight, 1) var(--hy-font-family, system-ui, sans-serif);
      }
      .search-button:hover:not(:disabled) { background: var(--hy-input-search-hover-bg, color-mix(in srgb, var(--hy-accent-color, #79a8ff) 20%, transparent)); }
      .search-button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #3d6fa8); outline-offset: -3px; }
      .search-button:disabled { cursor: default; }
      :host([type="search"]:is([search-shape="round"], [search-shape="square"])) {
        box-sizing: border-box;
        padding: var(--hy-input-search-padding, var(--hy-space-5, 10px) var(--hy-space-6, 12px));
        background: var(--hy-input-search-bar-bg, var(--hy-surface-elevated-color, #181a40));
      }
      .search-bar {
        height: var(--hy-input-height, var(--hy-mobile-target-size, 44px));
        border-color: transparent;
        background: var(--hy-input-search-field-bg, var(--hy-canvas-color, #080b21));
        color: var(--hy-input-search-text-color, var(--hy-text-color, #d8e2f2));
      }
      :host([search-shape="round"]) .search-bar { border-radius: var(--hy-radius-full, 999px); }
      .search-bar .search-button {
        width: var(--hy-input-search-button-width, var(--hy-mobile-target-size, 44px));
        flex-basis: var(--hy-input-search-button-width, var(--hy-mobile-target-size, 44px));
        background: transparent;
        border: 0;
        border-radius: inherit;
        color: var(--hy-input-search-color, var(--hy-secondary-text-color, #a9add4));
      }
      .search-bar .prefix[hidden] + input { padding-inline-start: 0; }
      .search-bar input { appearance: none; font-size: max(16px, var(--hy-font-size-md, 14px)); }
      .search-bar input::placeholder { color: currentColor; opacity: .6; }
      .search-bar .clear { min-width: var(--hy-mobile-target-size, 44px); height: 100%; margin: 0; font-size: 20px; }
      .search-cancel { align-self: stretch; min-block-size: var(--hy-mobile-target-size, 44px); font: inherit; border: 0;
        background: transparent; color: var(--hy-accent-color, #79a8ff); padding-inline: var(--hy-space-4, 8px); cursor: pointer; }
      .search-cancel[hidden] { display: none; }
      @media (prefers-reduced-motion: reduce) { .control { transition: none; } }
    `;

    this._control.className = 'control';
    this._control.part.add('control');
    this._prefix.className = 'affix prefix';
    this._prefix.part.add('prefix');
    this._prefixSlot.name = 'prefix';
    this._prefixText.className = 'affix-text';
    this._prefix.append(this._prefixSlot, this._prefixText);
    this._input.part.add('input');
    this._textarea.part.add('input', 'textarea');
    this._clearButton.className = 'clear'; this._clearButton.type = 'button'; this._clearButton.part.add('clear-button');
    this._clearButton.textContent = '×'; this._clearButton.setAttribute('aria-label', 'Clear input');
    this._count.className = 'affix'; this._count.part.add('count'); this._count.setAttribute('aria-hidden', 'true');
    this._suffix.className = 'affix suffix';
    this._suffix.part.add('suffix');
    this._suffixSlot.name = 'suffix';
    this._suffixText.className = 'affix-text';
    this._suffix.append(this._suffixSlot, this._suffixText);
    this._searchButton.className = 'search-button';
    this._searchButton.type = 'button';
    this._searchButton.part.add('search-button');
    this._searchButton.textContent = '⌕';
    this._control.append(this._prefix, this._input, this._textarea, this._suffix, this._count, this._clearButton, this._searchButton);
    this._searchCancelButton.type = 'button'; this._searchCancelButton.className = 'search-cancel'; this._searchCancelButton.part.add('search-cancel-button');
    this._searchCancelButton.hidden = true; this._control.append(this._searchCancelButton);
    this._searchCancelButton.addEventListener('pointerdown', event => event.preventDefault());
    this._searchCancelButton.addEventListener('click', () => this.cancelSearch());
    this._control.addEventListener('focusin', () => this._syncSearchCancel());
    this._control.addEventListener('focusout', () => queueMicrotask(() => this._syncSearchCancel()));
    root.append(style, this._control);
  }

  connectedCallback(): void {
    upgradeProperties(this, 'searchShape', 'searchCancel', 'clearOnSearchCancel');
    this._stopLocale = watchLocale(this, () => this._syncSearchCancel());
    this._input.addEventListener('input', this._onInput);
    this._input.addEventListener('change', this._onChange);
    this._input.addEventListener('keydown', this._onKeydown);
    this._textarea.addEventListener('input', this._onInput);
    this._textarea.addEventListener('change', this._onChange);
    this._clearButton.addEventListener('click', this._onClear);
    this._searchButton.addEventListener('click', this._onSearchClick);
    this._prefixSlot.addEventListener('slotchange', this._onSlotChange);
    this._suffixSlot.addEventListener('slotchange', this._onSlotChange);
    this._sync();
    this._formControl.connect();
  }

  disconnectedCallback(): void {
    this._stopLocale?.(); this._stopLocale = undefined;
    this._autosizeObserver?.disconnect();
    this._autosizeObserver = null;
    this._textarea.style.removeProperty('height');
    this._input.removeEventListener('input', this._onInput);
    this._input.removeEventListener('change', this._onChange);
    this._input.removeEventListener('keydown', this._onKeydown);
    this._textarea.removeEventListener('input', this._onInput);
    this._textarea.removeEventListener('change', this._onChange);
    this._clearButton.removeEventListener('click', this._onClear);
    this._searchButton.removeEventListener('click', this._onSearchClick);
    this._prefixSlot.removeEventListener('slotchange', this._onSlotChange);
    this._suffixSlot.removeEventListener('slotchange', this._onSlotChange);
  }

  attributeChangedCallback(): void { this._sync(); }

  get type(): HYInputType { return normalizedType(this.getAttribute('type')); }
  set type(value: HYInputType) { this.setAttribute('type', normalizedType(value)); }

  get value(): string { return this.getAttribute('value') ?? ''; }
  set value(value: string) {
    const text = String(value);
    if (this.getAttribute('value') !== text) this.setAttribute('value', text);
    if (this._editor.value !== text) this._editor.value = text;
    this._syncValidity();
  }

  get valueAsNumber(): number { return this._input.valueAsNumber; }
  private get _editor(): HTMLInputElement | HTMLTextAreaElement { return this.type === 'textarea' ? this._textarea : this._input; }
  get allowClear(): boolean { return this.hasAttribute('allow-clear'); }
  set allowClear(value: boolean) { this.toggleAttribute('allow-clear', value); }
  get showCount(): boolean { return this.hasAttribute('show-count'); }
  set showCount(value: boolean) { this.toggleAttribute('show-count', value); }
  get rows(): number { return this._rowCount('rows', 2); }
  set rows(value: number) { this.setAttribute('rows', String(value)); }
  get maxRows(): number { return Math.max(this.rows, this._rowCount('max-rows', 8)); }
  set maxRows(value: number) { this.setAttribute('max-rows', String(value)); }
  get autosize(): boolean { return this.hasAttribute('autosize'); }
  set autosize(value: boolean) { this.toggleAttribute('autosize', value); }
  private _rowCount(name: string, fallback: number): number {
    const value = Number(this.getAttribute(name) ?? fallback);
    return Number.isFinite(value) ? Math.max(1, Math.floor(value)) : fallback;
  }

  get prefix(): string { return this.getAttribute('prefix') ?? ''; }
  set prefix(value: string) { this._setOptionalAttribute('prefix', value); }

  get suffix(): string { return this.getAttribute('suffix') ?? ''; }
  set suffix(value: string) { this._setOptionalAttribute('suffix', value); }

  get searchLabel(): string { return this.getAttribute('search-label')?.trim() || 'Search'; }
  set searchLabel(value: string) { this._setOptionalAttribute('search-label', value); }

  /** A mobile search bar with a leading action, or the default trailing action when unset. */
  get searchShape(): 'round' | 'square' | '' {
    const shape = this.getAttribute('search-shape');
    return shape === 'round' || shape === 'square' ? shape : '';
  }
  set searchShape(value: 'round' | 'square' | '') { this._setOptionalAttribute('search-shape', value); }

  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', value); }

  get readOnly(): boolean { return this.hasAttribute('readonly'); }
  set readOnly(value: boolean) { this.toggleAttribute('readonly', value); }

  get valid(): boolean { return this._editor.validity.valid; }
  get form(): HTMLFormElement | null { return this._formControl.internals.form; }
  get validity(): ValidityState { return this._formControl.internals.validity; }
  get validationMessage(): string { return this._formControl.internals.validationMessage; }
  checkValidity(): boolean { return this._formControl.internals.checkValidity(); }
  reportValidity(): boolean { return this._formControl.internals.reportValidity(); }
  setCustomValidity(message: string): void { this._formControl.setCustomValidity(message); this._syncValidity(); }
  formDisabledCallback(disabled: boolean): void { this._formControl.disabled = disabled; this._sync(); }
  formResetCallback(): void { this._formControl.reset(); this._syncValidity(); }
  formStateRestoreCallback(state: string | File | FormData | null): void { this._formControl.restore(state); }

  override focus(options?: FocusOptions): void { this._editor.focus(options); }
  select(): void { this._editor.select(); }
  get searchCancel(): boolean { return this.hasAttribute('search-cancel'); }
  set searchCancel(value: boolean) { this.toggleAttribute('search-cancel', value); }
  get clearOnSearchCancel(): boolean { return this.getAttribute('clear-on-search-cancel') !== 'false'; }
  set clearOnSearchCancel(value: boolean) { this.setAttribute('clear-on-search-cancel', String(value)); }

  cancelSearch(): boolean {
    if (this.type !== 'search' || this.disabled || this._formControl.disabled) return false;
    const previousValue = this.value;
    if (previousValue && this.clearOnSearchCancel && !this.readOnly) {
      this.value = '';
      this._input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this._onChange();
      this.dispatchEvent(new Event('clear', { bubbles: true, composed: true }));
    }
    this._input.blur(); this._searchCancelButton.blur();
    this._syncSearchCancel();
    this.dispatchEvent(new CustomEvent<HYInputSearchCancelDetail>('search-cancel', {
      detail: { value: this.value, previousValue }, bubbles: true, composed: true,
    }));
    return true;
  }

  search(): boolean { return this._emitSearch('api'); }

  private _sync(): void {
    const type = this.type;
    const multiline = type === 'textarea';
    const editor = this._editor;
    this._formControl.useControl(editor);
    this._input.hidden = multiline; this._textarea.hidden = !multiline;
    this._control.classList.toggle('multiline', multiline);
    if (!multiline && this._input.type !== type) this._input.type = type;
    if (multiline && this._textarea.rows !== this.rows) this._textarea.rows = this.rows;
    if (multiline) {
      this._textarea.style.setProperty('--_rows', String(this.rows));
      this._textarea.style.setProperty('--_max-rows', String(this.maxRows));
    }
    const value = this.value;
    if (editor.value !== value) editor.value = type === 'color' && !/^#[0-9a-f]{6}$/iu.test(value) ? '#000000' : value;
    for (const name of ['min', 'max', 'step', 'placeholder', 'name', 'autocomplete', 'aria-label', 'title', 'minlength', 'maxlength', 'pattern']) {
      const attribute = this.getAttribute(name);
      if (attribute === null) {
        if (editor.hasAttribute(name)) editor.removeAttribute(name);
      } else if (editor.getAttribute(name) !== attribute) editor.setAttribute(name, attribute);
    }
    // Reassigning even an unchanged placeholder or state can split Chromium's undo group.
    const disabled = this.disabled || this._formControl.disabled;
    if (editor.disabled !== disabled) editor.disabled = disabled;
    if (editor.readOnly !== this.readOnly) editor.readOnly = this.readOnly;
    if (editor.required !== this.hasAttribute('required')) editor.required = this.hasAttribute('required');
    const leading = type === 'search' && Boolean(this.searchShape);
    if (leading !== this._control.classList.contains('search-bar')) {
      this._control.classList.toggle('search-bar', leading);
      if (leading) {
        this._searchButton.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5 5"/></svg>';
        this._control.prepend(this._searchButton);
      } else {
        this._searchButton.textContent = '⌕';
        this._control.insertBefore(this._searchButton, this._searchCancelButton);
      }
    }
    this._searchButton.hidden = type !== 'search';
    this._searchButton.disabled = disabled;
    this._searchButton.setAttribute('aria-label', this.searchLabel);
    this._syncSearchCancel();
    this._control.classList.toggle('disabled', disabled);
    this._control.classList.toggle('readonly', this.readOnly);
    this._syncAffixes();
    this._syncValidity();
  }

  private _syncAffixes(): void {
    this._syncAffix(this._prefix, this._prefixSlot, this._prefixText, this.prefix);
    this._syncAffix(this._suffix, this._suffixSlot, this._suffixText, this.suffix);
  }

  private _syncAffix(container: HTMLElement, slot: HTMLSlotElement, fallback: HTMLElement, text: string): void {
    const hasAssignedContent = slot.assignedNodes({ flatten: true }).some(node => node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim()));
    fallback.textContent = hasAssignedContent ? '' : text;
    fallback.hidden = hasAssignedContent || !text;
    container.hidden = !hasAssignedContent && !text;
  }

  private _syncValidity(): void {
    this._control.classList.toggle('invalid', !this.valid);
    this._formControl.sync();
    const editor = this._editor;
    this._clearButton.hidden = !this.allowClear || !editor.value || this.type === 'color' || editor.disabled || editor.readOnly;
    this._count.hidden = !this.showCount;
    if (this.showCount) this._count.textContent = editor.maxLength >= 0 ? `${editor.value.length} / ${editor.maxLength}` : String(editor.value.length);
    this._syncAutosize();
  }
  private _syncAutosize(): void {
    if (this.type !== 'textarea' || !this.autosize || CSS.supports('field-sizing', 'content')) {
      if (this._autosizeObserver) {
        this._autosizeObserver.disconnect();
        this._autosizeObserver = null;
        this._textarea.style.removeProperty('height');
      }
      return;
    }
    if (!this.isConnected) return;
    if (!this._autosizeObserver) {
      this._measuredWidth = -1;
      this._autosizeObserver = new ResizeObserver(entries => {
        const width = entries[0]?.contentRect.width ?? 0;
        if (this._measuredWidth === width) return;
        this._measuredWidth = width;
        this._measureTextarea();
      });
      this._autosizeObserver.observe(this._textarea);
    }
    this._measureTextarea();
  }
  private _measureTextarea(): void {
    if (!this._textarea.clientWidth) return;
    const scrollTop = this._textarea.scrollTop;
    this._textarea.style.height = '0px';
    this._textarea.style.height = `${this._textarea.scrollHeight}px`;
    this._textarea.scrollTop = scrollTop;
  }
  private _onClear = (): void => {
    if (this._clearButton.hidden) return;
    this.value = '';
    this.focus();
    this._editor.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this._onChange();
    this.dispatchEvent(new Event('clear', { bubbles: true, composed: true }));
  };

  private _setOptionalAttribute(name: string, value: string): void {
    const normalized = String(value ?? '').trim();
    if (normalized) this.setAttribute(name, normalized);
    else this.removeAttribute(name);
  }

  private _onSlotChange = (): void => { this._syncAffixes(); };

  private _onInput = (): void => {
    this.setAttribute('value', this._editor.value);
    this._syncValidity();
  };

  private _onChange = (): void => {
    this.setAttribute('value', this._editor.value);
    const number = this.type === 'number' && Number.isFinite(this._input.valueAsNumber) ? this._input.valueAsNumber : null;
    this.dispatchEvent(new CustomEvent<HYInputChangeDetail>('value-change', {
      detail: { value: this._editor.value, valueAsNumber: number, valid: this.valid },
      bubbles: true,
      composed: true,
    }));
  };

  private _syncSearchCancel(): void {
    // Replacing even a hidden text node splits Chromium's native undo group while typing.
    const label = this.getAttribute('search-cancel-label') ?? hyText(this, 'Cancel');
    if (this._searchCancelButton.textContent !== label) this._searchCancelButton.textContent = label;
    this._searchCancelButton.hidden = this.type !== 'search' || !this.searchCancel || this.disabled || this._formControl.disabled
      || this.getAttribute('search-cancel') !== 'always' && !this._control.matches(':focus-within');
  }

  private _onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing && this.searchCancel && this.cancelSearch()) { event.preventDefault(); return; }
    if (event.key === 'Enter' && this.type === 'search' && !event.isComposing) this._emitSearch('enter');
  };

  private _onSearchClick = (): void => { this._emitSearch('button'); };

  private _emitSearch(source: HYInputSearchSource): boolean {
    if (this.disabled || this._formControl.disabled || this.type !== 'search') return false;
    return this.dispatchEvent(new CustomEvent<HYInputSearchDetail>('search', {
      detail: { value: this._input.value, valid: this.valid, source },
      bubbles: true,
      composed: true,
      cancelable: true,
    }));
  }
}

export function defineInputComponents(): void {
  if (!customElements.get('hy-input')) customElements.define('hy-input', HYInput);
}

function normalizedType(value: string | null): HYInputType {
  return value === 'number' || value === 'color' || value === 'search' || value === 'password' || value === 'textarea' ? value : 'text';
}
