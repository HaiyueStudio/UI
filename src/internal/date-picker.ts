import { hyLocale, hyText, watchLocale } from './locale.js';
import { HYValueField } from './value-field.js';
import { upgradeProperties } from './upgrade-properties.js';
import { HYAnchoredPopup } from './anchored-popup.js';
import { normalizePickerRange, readPickerRange } from './picker-range.js';
import { addCalendarMonths, addDays, addMonths, calendarDays, localDate, parseISODate, parseISOWeek, toISODate, toISOWeek } from './date-grid.js';
import { decodeStringList } from './editable-value.js';

export interface HYDatePickerPreset {
  label: string;
  values: readonly [string, string];
}
export type HYDatePickerMode = 'date' | 'month' | 'year' | 'datetime' | 'week' | 'quarter';
export interface HYDatePickerConstraintContext {
  readonly picker: HYDatePickerMode;
  readonly phase: 'single' | 'start' | 'end';
  readonly from: string | null;
}
export type HYDatePickerDisabledDate = (date: string, context: HYDatePickerConstraintContext) => boolean;
export type HYDatePickerDisabledTime = (dateTime: string, context: HYDatePickerConstraintContext) => boolean;
export interface HYDatePickerRangeChangeDetail { values: [string, string] | null; }
export interface HYDatePickerMultipleChangeDetail { values: string[]; }

export interface HYDatePickerChangeDetail {
  readonly value: string;
  readonly date: Date | null;
}

export interface HYDatePickerOpenChangeDetail {
  readonly open: boolean;
}
export interface HYDatePickerCellContext {
  readonly date: Date;
  readonly value: string;
  readonly text: string;
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly outside: boolean;
  readonly endPanel: boolean;
}
export type HYDatePickerCellRenderer = (context: HYDatePickerCellContext) => Node | string | null | undefined;

function parseWallTime(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/u.test(value)) return null;
  const date = new Date(value + ':00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 16) === value ? date : null;
}

/** Accessible calendar date picker with stable ISO values. */
export class HYDatePicker extends HTMLElement {
  static readonly formAssociated = true;
  private readonly _control = document.createElement('div');
  private readonly _trigger = document.createElement('button');
  private readonly _label = document.createElement('span');
  private readonly _arrow = document.createElement('span');
  private readonly _clear = document.createElement('button');
  private readonly _panel = document.createElement('div');
  private readonly _panelId = `hy-date-picker-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
  private _value = '';
  private _rangeStart = '';
  private _draft: string[] = [];
  private _pending: string[] | null = null;
  private _confirming = false;
  private _renderCell: HYDatePickerCellRenderer | null = null;
  private _disabledDate: HYDatePickerDisabledDate | null = null;
  private _disabledTime: HYDatePickerDisabledTime | null = null;
  private _presets: readonly HYDatePickerPreset[] = [];
  private _formatOptions: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };
  private _viewDate = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  private _endViewDate = addMonths(this._viewDate, 1);
  private _reflecting = false;
  private readonly _popup = new HYAnchoredPopup(this, this._control, this._panel, () => { this.open = false; }, 'bottom', false);
  private readonly _field = new HYValueField(this, this._trigger, () => this._serializedValue(), state => {
    this.open = false;
    // Inline panels stay open. Restoring the same value won't trigger attribute changes.
    this._discardDraft();
    if (this.range) this.values = this._readRange(state);
    else if (this._multiple) this.multipleValues = decodeStringList(state);
    else this.value = state;
    this._render();
  });

  static get observedAttributes(): string[] {
    return ['value', 'min', 'max', 'placeholder', 'disabled', 'clearable', 'open', 'locale', 'week-start', 'aria-label', 'name', 'required', 'range', 'range-value', 'picker', 'editable', 'dual-panel', 'multiple', 'multiple-value', 'unlink-panels', 'need-confirm', 'view-date'];
  }

  protected get inlinePanel(): boolean { return false; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { position: relative; display: inline-block; min-width: 180px; color: var(--hy-text-color, #eef3ff); font: var(--hy-font-size-sm, 12px)/var(--hy-line-height-snug, 1.4) var(--hy-font-family, system-ui, sans-serif); }
      .control { display: grid; grid-template-columns: minmax(0, 1fr) auto; height: var(--hy-date-picker-height, var(--hy-default-control-height, var(--hy-control-height-md, 34px))); box-sizing: border-box; border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-date-picker-radius, var(--hy-radius-md, 6px)); background: var(--hy-input-bg-color, #111722); }
      :host(:not([disabled])) .control:hover { border-color: var(--hy-hover-border-color, #596779); }
      :host(:focus-within) .control, :host([open]) .control { border-color: var(--hy-focus-border-color, #79a8ff); box-shadow: 0 0 0 2px var(--hy-focus-ring-color, rgba(121, 168, 255, 0.22)); }
      .trigger { display: flex; align-items: center; min-width: 0; gap: var(--hy-space-4, 8px); padding: 0 var(--hy-space-4, 8px) 0 var(--hy-space-5, 10px); overflow: hidden; border: 0; color: inherit; background: transparent; cursor: pointer; font: inherit; text-align: left; }
      .label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .label.placeholder { color: var(--hy-muted-color, #788697); }
      .arrow { flex: 0 0 auto; color: var(--hy-muted-color, #788697); font-size: var(--hy-font-size-md, 14px); }
      .clear { width: 28px; padding: 0; border: 0; color: var(--hy-muted-color, #788697); background: transparent; cursor: pointer; font: calc(var(--hy-font-size-md, 14px) + 1px)/var(--hy-line-height-tight, 1) var(--hy-font-family, system-ui, sans-serif); }
      .clear:hover { color: var(--hy-text-color, #eef3ff); }
      .clear[hidden] { display: none; }
      .trigger:focus-visible, .clear:focus-visible { outline: none; }
      :host([disabled]) { opacity: 0.52; }
      :host([disabled]) .trigger, :host([disabled]) .clear { cursor: not-allowed; }
      .panel { position: fixed; inset: auto; margin: 0; max-height: calc(100dvh - 16px); overflow: auto; z-index: var(--hy-date-picker-z-index, var(--hy-popup-z-index, 50)); top: calc(100% + 6px); left: 0; width: var(--hy-date-picker-panel-width, 286px); max-width: calc(100vw - 16px); box-sizing: border-box; padding: var(--hy-space-5, 10px); border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-date-picker-panel-radius, var(--hy-radius-lg, 8px)); background: var(--hy-menu-bg-color, var(--hy-surface-elevated-color, #171d27)); box-shadow: 0 12px 32px var(--hy-menu-shadow-color, rgba(0, 0, 0, 0.36)); }
      .panel[hidden] { display: none; }
      .panel.inline { position: static; max-width: 100%; max-height: none; z-index: auto; box-shadow: none; width: min(var(--hy-date-picker-panel-width, 286px), 100%); }
      :host([dual-panel][range]) .panel.inline { width: min(520px, 100%); }
      .calendar-header { display: grid; grid-template-columns: 32px minmax(0, 1fr) 32px; align-items: center; margin-bottom: calc(var(--hy-space-3, 6px) + 1px); }
      .calendar-header.with-years { grid-template-columns: 32px 32px minmax(0, 1fr) 32px 32px; }
      .month-label { color: var(--hy-text-color, #eef3ff); font-weight: calc(var(--hy-font-weight-semibold, 600) + 50); text-align: center; }
      .month-button, .footer button { height: var(--hy-control-height-sm, 28px); border: 1px solid transparent; border-radius: var(--hy-radius-sm, 4px); color: var(--hy-secondary-text-color, #aebbd0); background: transparent; cursor: pointer; font: inherit; }
      .month-button:hover:not(:disabled), .footer button:hover:not(:disabled) { color: var(--hy-accent-color, #79a8ff); background: var(--hy-hover-bg-color, #273241); }
      :host(:dir(rtl)) .month-button { transform: scaleX(-1); }
      .month-button:focus-visible, .footer button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #79a8ff); outline-offset: 1px; }
      .month-button:disabled, .footer button:disabled { cursor: not-allowed; opacity: 0.35; }
      .month-button { font-size: var(--hy-font-size-lg, 16px); padding: 0; }
      button.month-label { min-height: 32px; padding: 0; background: transparent; border: 0; font: inherit; font-weight: var(--hy-font-weight-semibold, 600); cursor: pointer; border-radius: var(--hy-radius-sm, 4px); }
      button.month-label:hover:not(:disabled) { color: var(--hy-accent-color, #79a8ff); background: var(--hy-hover-bg-color, #273241); }
      button.month-label:focus-visible, .edit-values button:focus-visible, .time-points button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #79a8ff); }
      .weekdays, .days { display: grid; grid-template-columns: repeat(7, 1fr); gap: var(--hy-space-1, 2px); }
      .calendars { display: flex; flex-wrap: wrap; gap: var(--hy-space-4, 8px); }
      .calendar { flex: 1 1 200px; min-width: 0; }
      .periods { display: grid; width: 100%; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--hy-space-3, 6px); }
      .periods .day { aspect-ratio: auto; min-height: var(--hy-date-picker-period-height, 38px); border-radius: var(--hy-radius-md, 6px); }
      .edit-values, .time-points { display: flex; flex-wrap: wrap; gap: var(--hy-space-3, 6px); align-items: end; margin-top: var(--hy-space-4, 8px); }
      .edit-values label { display: grid; min-width: 0; flex: 1 1 176px; gap: var(--hy-space-1, 2px); }
      .edit-values input, .edit-values button, .time-points button { box-sizing: border-box; min-width: 0; min-height: 34px; border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-radius-md, 6px); padding-inline: var(--hy-space-3, 6px); color: inherit; background: var(--hy-input-bg-color, #111722); font: inherit; }
      .edit-values input { width: 100%; }
      .edit-values button { padding-inline: var(--hy-space-5, 10px); }
      .edit-values button, .time-points button { color: var(--hy-accent-color, #79a8ff); cursor: pointer; }
      .edit-values button:not(:disabled) { background: var(--hy-selected-bg-color, #554cc6); color: var(--hy-selected-text-color, #fff); border-color: transparent; }
      .time-points { max-height: 114px; overflow: auto; }
      .time-points button { flex: 1 0 auto; display: flex; align-items: center; justify-content: space-between; gap: var(--hy-space-4, 8px); }
      :host([dual-panel][range]) .panel { width: min(520px, calc(100vw - 16px)); }
      .weekday { padding: var(--hy-space-2, 4px) 0; color: var(--hy-muted-color, #788697); font-size: var(--hy-font-size-xs, 10px); text-align: center; }
      .day { position: relative; width: 100%; aspect-ratio: 1; min-height: 31px; padding: 0; border: 1px solid transparent; border-radius: var(--hy-date-picker-day-radius, 50%); color: var(--hy-secondary-text-color, #aebbd0); background: transparent; cursor: pointer; font: inherit; }
      .day:hover:not(:disabled), .day:focus-visible { outline: none; color: var(--hy-text-color, #eef3ff); border-color: var(--hy-hover-border-color, #596779); background: var(--hy-hover-bg-color, #273241); }
      .day.outside { color: var(--hy-muted-color, #788697); opacity: 0.6; }
      .day.today::after { position: absolute; right: 50%; bottom: 3px; width: 3px; height: 3px; border-radius: 50%; background: var(--hy-accent-color, #79a8ff); content: ''; transform: translateX(50%); }
      .day:is([aria-selected="true"], [aria-pressed="true"]) { color: var(--hy-selected-text-color, #fff); border-color: var(--hy-selected-bg-color, #554cc6); background: var(--hy-selected-bg-color, #554cc6); }
      .day:disabled { cursor: not-allowed; opacity: 0.24; }
      .footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--hy-space-2, 4px); margin-top: var(--hy-space-4, 8px); padding-top: var(--hy-space-4, 8px); border-top: 1px solid var(--hy-border-color, #3d4654); }
      .footer button { padding: 0 calc(var(--hy-space-4, 8px) + 1px); color: var(--hy-accent-color, #79a8ff); }
    `;
    this._control.className = 'control'; this._control.part.add('control');
    this._trigger.type = 'button'; this._trigger.className = 'trigger'; this._trigger.part.add('trigger');
    this._trigger.setAttribute('aria-haspopup', 'dialog'); this._trigger.setAttribute('aria-controls', this._panelId);
    this._label.className = 'label'; this._label.part.add('label');
    this._arrow.className = 'arrow'; this._arrow.part.add('arrow'); this._arrow.setAttribute('aria-hidden', 'true'); this._arrow.textContent = '▣';
    this._trigger.append(this._label, this._arrow);
    this._clear.type = 'button'; this._clear.className = 'clear'; this._clear.part.add('clear'); this._clear.setAttribute('aria-label', 'Clear date'); this._clear.textContent = '×';
    this._panel.id = this._panelId; this._panel.className = 'panel'; this._panel.part.add('panel'); this._panel.setAttribute('role', 'dialog');
    this._control.append(this._trigger, this._clear);
    if (this.inlinePanel) {
      this._panel.classList.add('inline');
      this._panel.removeAttribute('popover');
      this._panel.setAttribute('role', 'group');
      this._panel.tabIndex = -1;
      this._field.setAnchor(this._panel);
    }
    root.append(style, ...(this.inlinePanel ? [] : [this._control]), this._panel);
    this._trigger.addEventListener('click', () => { if (!this.disabled) this.open = !this.open; });
    this._trigger.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' && !this.disabled) {
        event.preventDefault(); this.open = true; queueMicrotask(() => this._focusPreferredDate());
      } else if (event.key === 'Escape' && this.open) { event.preventDefault(); this.open = false; }
    });
    this._clear.addEventListener('click', event => { event.stopPropagation(); if (!this.disabled) this._commit(''); });
    this._panel.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (this.inlinePanel && !this._pending && !this._rangeStart && !this._draft.length) return;
      event.preventDefault(); this._cancelPanel();
    });
  }

  private _stopLocale: (() => void) | null = null;
  connectedCallback(): void {
    // Replay pre-definition assignments before capturing the default form value.
    upgradeProperties(this, 'picker', 'range', 'multiple', 'needConfirm', 'dualPanel', 'unlinkPanels',
      'editable', 'disabled', 'clearable', 'placeholder', 'locale', 'weekStart', 'min', 'max',
      'value', 'values', 'multipleValues', 'disabledDate', 'disabledTime',
      'formatOptions', 'presets', 'renderCell', 'viewDate', 'open');
    this._stopLocale?.();
    this._stopLocale = watchLocale(this, () => this._render());
    this._syncAttributes();
    this._field.connect();
    // The serialized empty range and empty list are nonempty strings.
    this._render();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null; this._popup.dispose(); }
  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (oldValue === newValue || this._reflecting) return;
    if (name === 'value' || name === 'min' || name === 'max' || name === 'picker') { this._value = this._normalizeValue(this.getAttribute('value') ?? ''); this._reflectValue(); }
    const selection = ['value', 'range-value', 'multiple-value'].includes(name);
    if (selection || ['open', 'range', 'multiple', 'picker', 'need-confirm', 'disabled'].includes(name)) this._discardDraft();
    if ((name === 'min' || name === 'max') && this._pending && !this._validPending(this._pending)) this._pending = null;
    if (this._rangeStart && (name === 'min' || name === 'max') && !this._isAllowed(this._rangeStart)) this._rangeStart = '';
    // Adding a time to a popup's list must not jump back to its initial month.
    if (this.open && (name === 'min' || name === 'max')) {
      this._viewDate = this._boundedView(this._viewDate);
      this._endViewDate = this._boundedView(this._endViewDate);
    } else if (name === 'view-date' || this.open && (['open', 'picker', 'dual-panel', 'unlink-panels', 'value', 'range-value'].includes(name)
      || this.inlinePanel && ['range', 'multiple', 'multiple-value'].includes(name))) this._setViewFromValue();
    this._render();
    if (name === 'open') { this._dispatchOpenChange(); }
  }

  get picker(): HYDatePickerMode {
    const value = this.getAttribute('picker');
    return value === 'month' || value === 'year' || value === 'datetime' || value === 'week' || value === 'quarter' ? value : 'date';
  }
  set picker(value: HYDatePickerMode) { this.setAttribute('picker', value); }
  get dualPanel(): boolean { return this.hasAttribute('dual-panel'); }
  set dualPanel(value: boolean) { this.toggleAttribute('dual-panel', value); }
  get unlinkPanels(): boolean { return this.hasAttribute('unlink-panels'); }
  set unlinkPanels(value: boolean) { this.toggleAttribute('unlink-panels', value); }
  get editable(): boolean { return this.hasAttribute('editable'); }
  set editable(value: boolean) { this.toggleAttribute('editable', value); }
  get needConfirm(): boolean { return this.hasAttribute('need-confirm'); }
  set needConfirm(value: boolean) { this.toggleAttribute('need-confirm', value); }
  get viewDate(): string { return toISODate(this._viewDate); }
  set viewDate(value: string) { if (value) this.setAttribute('view-date', value); else this.removeAttribute('view-date'); }
  get renderCell(): HYDatePickerCellRenderer | null { return this._renderCell; }
  set renderCell(value: HYDatePickerCellRenderer | null) { this._renderCell = value; this._render(); }
  get value(): string { return this._value; }
  set value(value: string) {
    this._discardDraft();
    this._value = this._normalizeValue(value); this._reflectValue();
    if (this.open) this._setViewFromValue();
    this._render();
  }
  get range(): boolean { return this.hasAttribute('range'); }
  set range(value: boolean) { this.toggleAttribute('range', value); }
  get multiple(): boolean { return this.hasAttribute('multiple'); }
  set multiple(value: boolean) { this.toggleAttribute('multiple', value); }
  get multipleValues(): string[] { return this._normalizeMultiple(decodeStringList(this.getAttribute('multiple-value') ?? '')); }
  set multipleValues(value: readonly string[]) {
    const normalized = this._normalizeMultiple(value);
    this._replaceSelection('multiple-value', normalized.length ? normalized : null);
  }
  get values(): [string, string] | null { return this._readRange(this.getAttribute('range-value')); }
  set values(value: readonly [string, string] | null) {
    this._replaceSelection('range-value', this._normalizeRange(value));
  }
  private _discardDraft(): void {
    this._pending = null;
    this._rangeStart = '';
    this._draft = [];
  }
  private _replaceSelection(name: string, values: readonly string[] | null): void {
    const next = values && JSON.stringify(values);
    if (this.getAttribute(name) === next) {
      this._discardDraft();
      this._render();
    } else if (next === null) this.removeAttribute(name);
    else this.setAttribute(name, next);
  }
  get disabledDate(): HYDatePickerDisabledDate | null { return this._disabledDate; }
  set disabledDate(value: HYDatePickerDisabledDate | null) {
    this._disabledDate = value;
    this._rangeStart = '';
    this.value = this._value;
  }
  get disabledTime(): HYDatePickerDisabledTime | null { return this._disabledTime; }
  set disabledTime(value: HYDatePickerDisabledTime | null) { this._disabledTime = value; this.value = this._value; }
  get presets(): readonly HYDatePickerPreset[] { return this._presets; }
  set presets(value: readonly HYDatePickerPreset[]) { this._presets = [...value]; this._render(); }
  get formatOptions(): Intl.DateTimeFormatOptions { return { ...this._formatOptions }; }
  set formatOptions(value: Intl.DateTimeFormatOptions) {
    new Intl.DateTimeFormat(this.locale, value);
    this._formatOptions = { ...value };
    this._render();
  }
  get open(): boolean { return this.inlinePanel || this.hasAttribute('open'); }
  set open(value: boolean) { if (!this.inlinePanel) this.toggleAttribute('open', Boolean(value) && !this.disabled); }
  get form(): HTMLFormElement | null { return this._field.internals.form; }
  get validity(): ValidityState { return this._field.internals.validity; }
  get validationMessage(): string { return this._field.internals.validationMessage; }
  checkValidity(): boolean { return this._field.internals.checkValidity(); }
  reportValidity(): boolean { return this._field.internals.reportValidity(); }
  setCustomValidity(message: string): void { this._field.setError(message); this._render(); }
  formDisabledCallback(disabled: boolean): void {
    this._field.disabled = disabled;
    if (disabled) { this._discardDraft(); this.open = false; }
    this._render();
  }
  formResetCallback(): void { this._field.reset(); this._render(); }
  formStateRestoreCallback(state: string | File | FormData | null): void { this._field.restore(state); }
  override focus(options?: FocusOptions): void {
    if (this.inlinePanel) (this._panel.querySelector<HTMLButtonElement>('.day[aria-selected="true"]:not(:disabled),.day[aria-pressed="true"]:not(:disabled)')
      ?? this._panel.querySelector<HTMLButtonElement>('.day:not(:disabled)') ?? this._panel).focus(options);
    else this._trigger.focus(options);
  }

  get disabled(): boolean { return this.hasAttribute('disabled') || this._field.disabled; }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }
  get clearable(): boolean { return this.getAttribute('clearable') !== 'false'; }
  set clearable(value: boolean) { this.setAttribute('clearable', String(Boolean(value))); }
  get placeholder(): string { return this.getAttribute('placeholder') ?? hyText(this, 'Select date'); }
  set placeholder(value: string) { this.setAttribute('placeholder', String(value)); }
  get min(): string { return this._validBoundary(this.getAttribute('min') ?? ''); }
  set min(value: string) { if (this._validBoundary(value)) this.setAttribute('min', value); else this.removeAttribute('min'); }
  get max(): string { return this._validBoundary(this.getAttribute('max') ?? ''); }
  set max(value: string) { if (this._validBoundary(value)) this.setAttribute('max', value); else this.removeAttribute('max'); }
  get locale(): string { return this.getAttribute('locale') || hyLocale(this) || document.documentElement.lang || navigator.language; }
  set locale(value: string) { this.setAttribute('locale', String(value)); }
  get weekStart(): 0 | 1 { return this.getAttribute('week-start') === '0' ? 0 : 1; }
  set weekStart(value: 0 | 1) { this.setAttribute('week-start', value === 0 ? '0' : '1'); }

  private _syncAttributes(): void { this._value = this._normalizeValue(this.getAttribute('value') ?? ''); this._reflectValue(); if (this.open) this._setViewFromValue(); }
  private get _periods(): boolean { return this.picker === 'month' || this.picker === 'year' || this.picker === 'quarter'; }
  private get _multiple(): boolean { return this.multiple && !this.range; }
  private get _independent(): boolean { return this.range && this.dualPanel && this.unlinkPanels; }
  private get _panelMonths(): number { return this.picker === 'year' ? 144 : this._periods ? 12 : 1; }
  private _normalizeMultiple(values: readonly string[]): string[] {
    return [...new Set(values.map(value => this._normalizeValue(value)).filter(Boolean))].sort();
  }
  private _serializedValue(): string {
    if (this.range) return JSON.stringify(this.values);
    return this._multiple ? JSON.stringify(this.multipleValues) : this.value;
  }
  private _cellValue(date: Date): string {
    const iso = toISODate(date);
    if (this.picker === 'week') return toISOWeek(date);
    if (this.picker === 'quarter') return iso.slice(0, 4) + '-Q' + (Math.floor(date.getMonth() / 3) + 1);
    return iso.slice(0, this.picker === 'year' ? 4 : this.picker === 'month' ? 7 : 10);
  }
  private _selectionPredicate(range: readonly string[] | null, multiple: readonly string[], draftRange: readonly string[] | null): (value: string) => boolean {
    if (this.range) {
      const start = draftRange ? '' : this._rangeStart;
      const span = draftRange ?? this._pending ?? range;
      return value => start ? value === start.slice(0, value.length)
        : Boolean(span?.length === 2 && value >= span[0]!.slice(0, value.length) && value <= span[1]!.slice(0, value.length));
    }
    if (this._multiple) {
      const selected = new Set(this.picker === 'datetime' ? multiple.map(item => item.slice(0, 10)) : multiple);
      return value => selected.has(value);
    }
    const selected = this._pending ? this._pending[0] ?? '' : this._draft[0] ?? this._value;
    return value => selected.slice(0, value.length) === value;
  }
  private _normalizeValue(value: unknown): string {
    const text = String(value ?? '').trim();
    return this._parseValue(text) && this._isAllowed(text) ? text : '';
  }
  private _readRange(serialized: string | null): [string, string] | null {
    const values = readPickerRange(serialized, value => this._parseValue(String(value)) ? String(value) : '');
    return this._normalizeRange(values);
  }
  private _normalizeRange(value: unknown): [string, string] | null {
    const values = normalizePickerRange(value, item => {
      const text = String(item ?? '').trim();
      return this._parseValue(text) ? text : '';
    });
    return values && this._isAllowed(values[0]) && this._isAllowed(values[1], values[0]) ? values : null;
  }
  private _parseValue(value: string | undefined): Date | null {
    if (!value) return null;
    if (this.picker === 'month') return /^\d{4}-\d{2}$/u.test(value) ? parseISODate(value + '-01') : null;
    if (this.picker === 'year') return /^\d{4}$/u.test(value) ? parseISODate(value + '-01-01') : null;
    if (this.picker === 'week') return parseISOWeek(value);
    if (this.picker === 'quarter') {
      const match = /^(\d{4})-Q([1-4])$/u.exec(value);
      return match ? localDate(Number(match[1]), (Number(match[2]) - 1) * 3, 1) : null;
    }
    return this.picker === 'datetime' ? parseWallTime(value) : parseISODate(value);
  }
  private _validBoundary(value: string): string {
    return (parseISODate(value) || this.picker === 'datetime' && parseWallTime(value)) ? value : '';
  }
  private _reflectValue(): void {
    if (this.getAttribute('value') === this._value) return;
    this._reflecting = true; if (this._value) this.setAttribute('value', this._value); else this.removeAttribute('value'); this._reflecting = false;
  }
  private _isAllowed(value: string, from: string | null = null): boolean {
    const context: HYDatePickerConstraintContext = { picker: this.picker, phase: this.range ? from ? 'end' : 'start' : 'single', from };
    if (this.picker === 'week' || this.picker === 'quarter') {
      const start = this._parseValue(value);
      if (!start) return false;
      const first = toISODate(start);
      const last = toISODate(this.picker === 'week' ? addDays(start, 6) : addDays(addMonths(start, 3), -1));
      return (!this.min || last >= this.min) && (!this.max || first <= this.max) && !this._disabledDate?.(first, context);
    }
    const date = value.slice(0, 10);
    const min = this.min;
    const max = this.max;
    // Date-only constraints include the entire edge day. Calendar cells also
    // use day granularity so a bounded day can still be opened for time entry.
    return (!min || value.slice(0, min.length) >= min.slice(0, value.length))
      && (!max || value.slice(0, max.length) <= max.slice(0, value.length)) && !this._disabledDate?.(date, context)
      && !(this.picker === 'datetime' && value.length > 10 && this._disabledTime?.(value, context));
  }
  private _canPick(value: string): boolean {
    if (this.disabled || !this._isAllowed(value, this._rangeStart || null)) return false;
    return this.picker === 'datetime' || !this._rangeStart || value >= this._rangeStart
      || this._normalizeRange([this._rangeStart, value]) !== null;
  }
  private _cancelPanel(): void {
    this._pending = null;
    if (this.inlinePanel) {
      this._rangeStart = ''; this._draft = []; this._render(); this.focus();
    } else { this.open = false; this._trigger.focus(); }
  }
  private _boundedView(source: Date): Date {
    // Bounds are calendar dates even when the selected value uses a period or week token.
    if (source.getFullYear() > 9999) source = localDate(9999, 11, 1);
    const min = parseISODate(this.min.slice(0, 10));
    const max = parseISODate(this.max.slice(0, 10));
    if (min && source < min) source = min;
    if (max && source > max) source = max;
    return this._panelStart(source);
  }
  private _setViewFromValue(): void {
    this._viewDate = this._boundedView(parseISODate(this.getAttribute('view-date') ?? '') ?? this._preferredDate());
    const end = this.range ? this.values?.[1] : undefined;
    const endDate = this.picker === 'datetime' ? parseISODate(end?.slice(0, 10)) : this._parseValue(end);
    this._endViewDate = this._boundedView(endDate && this._panelStart(endDate) > this._viewDate ? endDate : addMonths(this._viewDate, this._panelMonths));
  }
  private _panelStart(date: Date): Date {
    if (this.picker === 'year') return localDate(date.getFullYear() - date.getFullYear() % 12, 0, 1);
    if (this._periods) return localDate(date.getFullYear(), 0, 1);
    return addMonths(date, 0);
  }
  private _preferredDate(): Date {
    const value = this.range ? this.values?.[0] : this._multiple ? this.multipleValues[0] : this._value;
    const selected = this.picker === 'datetime' ? parseISODate(value?.slice(0, 10)) : this._parseValue(value);
    if (selected) return selected;
    const today = new Date();
    const iso = toISODate(today);
    const min = this.min.slice(0, 10);
    const max = this.max.slice(0, 10);
    if (min && iso < min) return parseISODate(min) ?? today;
    if (max && iso > max) return parseISODate(max) ?? today;
    return today;
  }
  private _formatDate(value: string): string {
    const date = this._parseValue(value);
    if (!date) return '';
    if (this.picker === 'week' || this.picker === 'quarter') return value;
    let options = this._formatOptions;
    if (this.picker === 'month') options = { year: 'numeric', month: 'long' };
    else if (this.picker === 'year') options = { year: 'numeric' };
    else if (this.picker === 'datetime') {
      options = options.dateStyle || options.timeStyle
        ? { ...options, timeStyle: options.timeStyle ?? 'short', timeZone: 'UTC' }
        : { ...options, hour: options.hour ?? 'numeric', minute: options.minute ?? '2-digit', timeZone: 'UTC' };
    }
    return new Intl.DateTimeFormat(this.locale, options).format(date);
  }
  private _render(): void {
    if (this.disabled && this.open && !this.inlinePanel) { this.open = false; return; }
    const values = this.range ? this.values : null;
    const selected = this.range ? values : this._multiple ? this.multipleValues : this._value ? [this._value] : null;
    this._field.sync(this.range || this._multiple ? JSON.stringify(selected) : this.value, !selected?.length);
    const text = selected?.map(value => this._formatDate(value)).join(this.range ? ' – ' : ', ') ?? '';
    this._label.textContent = text || this.placeholder; this._label.classList.toggle('placeholder', !text);
    this._trigger.disabled = this.disabled; this._trigger.setAttribute('aria-expanded', String(this.open));
    const name = this.getAttribute('aria-label'); if (name) this._trigger.setAttribute('aria-label', name); else this._trigger.removeAttribute('aria-label');
    this._clear.hidden = !this.clearable || !selected?.length; this._clear.disabled = this.disabled;
    if (this.inlinePanel) {
      this._panel.hidden = false;
      this._panel.setAttribute('aria-label', name || hyText(this, 'Select date'));
      this._renderPanel(values, this._multiple ? selected ?? [] : []);
    } else if (this.open && !this.disabled) {
      this._renderPanel(values, this._multiple ? selected ?? [] : []);
      this._popup.show();
    } else {
      this._popup.hide();
      this._panel.replaceChildren();
    }
  }
  private _renderPanel(values = this.range ? this.values : null, multiple = this._multiple ? this.multipleValues : []): void {
    const points = this._pending ?? multiple;
    const draftRange = this.range && this.picker === 'datetime' ? this._normalizeRange(this._draft) : null;
    const selected = this._selectionPredicate(values, points, draftRange);
    const calendars = document.createElement('div');
    calendars.className = 'calendars';
    if (this._periods && this._independent) {
      for (const end of [false, true]) {
        const view = end ? this._endViewDate : this._viewDate;
        const calendar = document.createElement('section');
        calendar.className = 'calendar'; calendar.part.add('calendar');
        calendar.append(this._calendarHeader(view, end), this._renderPeriods(view, selected, end));
        calendars.append(calendar);
      }
    } else if (this._periods) calendars.append(this._renderPeriods(this._viewDate, selected));
    else {
      calendars.append(this._renderCalendar(this._viewDate, false, selected));
      if (this.range && this.dualPanel) calendars.append(this._renderCalendar(this._independent ? this._endViewDate : addMonths(this._viewDate, 1), true, selected));
    }
    const footer = document.createElement('div'); footer.className = 'footer'; footer.part.add('footer'); const todayButton = document.createElement('button');
    const today = this._cellValue(new Date());
    todayButton.type = 'button'; todayButton.textContent = hyText(this, 'Today'); todayButton.disabled = !this._canPick(today); todayButton.addEventListener('click', () => this._pick(today)); footer.append(todayButton);
    if (this.range) {
      const prompt = document.createElement('span'); prompt.setAttribute('role', 'status');
      prompt.textContent = draftRange ? '' : this._rangeStart ? hyText(this, 'Choose end date') : hyText(this, 'Choose start date');
      footer.prepend(prompt);
      for (const preset of this._presets) {
        const values = this._normalizeRange(preset.values);
        const button = document.createElement('button');
        button.type = 'button'; button.part.add('preset'); button.textContent = preset.label; button.disabled = this.disabled || !values;
        button.addEventListener('click', () => this._commitRange(values));
        footer.append(button);
      }
    }
    if (this.needConfirm) {
      const cancel = document.createElement('button');
      cancel.type = 'button'; cancel.part.add('cancel'); cancel.textContent = hyText(this, 'Cancel'); cancel.addEventListener('click', () => this._cancelPanel());
      const confirm = document.createElement('button');
      confirm.type = 'button'; confirm.part.add('confirm'); confirm.textContent = hyText(this, 'Confirm'); confirm.disabled = !this._pending || this.disabled;
      confirm.addEventListener('click', () => this.confirmSelection());
      footer.append(cancel, confirm);
    } else if (this._multiple && !this.inlinePanel) {
      const done = document.createElement('button');
      done.type = 'button'; done.part.add('done'); done.textContent = hyText(this, 'Done');
      done.addEventListener('click', () => { this.open = false; this._trigger.focus(); });
      footer.append(done);
    }
    if (this.inlinePanel && this.clearable && (values || multiple.length || this.value)) {
      const clear = document.createElement('button');
      clear.type = 'button'; clear.part.add('clear'); clear.textContent = hyText(this, 'Clear'); clear.disabled = this.disabled;
      clear.addEventListener('click', () => { this._commit(''); this.focus(); });
      footer.append(clear);
    }
    this._panel.replaceChildren(...(this._independent ? [] : [this._calendarHeader(this._viewDate)]), calendars);
    if (this.picker === 'datetime' || this.editable && !this._multiple) this._panel.append(this._renderEditors(values));
    if (this.picker === 'datetime' && this._multiple) this._renderTimePoints(points);
    this._panel.append(footer);
  }

  private _calendarHeader(view: Date, end = false): HTMLElement {
    const header = document.createElement('div');
    header.className = 'calendar-header'; header.part.add(end ? 'end-header' : 'header');
    const month = document.createElement(this.picker === 'year' ? 'div' : 'button');
    month.className = 'month-label'; month.part.add(end ? 'end-month-label' : 'month-label'); month.setAttribute('aria-live', 'polite');
    month.textContent = new Intl.DateTimeFormat(this.locale, this._periods ? { year: 'numeric' } : { year: 'numeric', month: 'long' }).format(view);
    if (month instanceof HTMLButtonElement) {
      month.type = 'button';
      month.disabled = this.disabled;
      month.title = hyText(this, 'Choose year');
      month.addEventListener('click', () => this._showYears(view, end));
    }
    header.append(this._navigationButton(-1, view, end), month, this._navigationButton(1, view, end));
    if (!this._periods) {
      header.classList.add('with-years');
      header.prepend(this._navigationButton(-1, view, end, true));
      header.append(this._navigationButton(1, view, end, true));
    }
    return header;
  }

  private _yearTarget(view: Date, year: number): Date | null {
    const min = this.min.slice(0, 10);
    const max = this.max.slice(0, 10);
    if (year < 0 || year > 9999 || (min && year < Number(min.slice(0, 4))) || (max && year > Number(max.slice(0, 4)))) return null;
    let target = localDate(year, view.getMonth(), 1);
    if (min && toISODate(target) < min) target = parseISODate(min)!;
    if (max && toISODate(target) > max) target = parseISODate(max)!;
    return this._panelStart(target);
  }

  // Browsing years changes only the view. Keep any pending range and time edits intact.
  private _showYears(view: Date, end: boolean, first = Math.floor(view.getFullYear() / 12) * 12): void {
    const restore = (target?: Date) => {
      if (target) this._changeView(target, end);
      else this._renderPanel();
      this._panel.querySelector<HTMLButtonElement>(end ? '[part=end-month-label]' : '[part=month-label]')?.focus({ preventScroll: true });
    };
    const header = document.createElement('div');
    header.className = 'calendar-header';
    const title = document.createElement('span');
    title.className = 'month-label';
    title.setAttribute('aria-live', 'polite');
    title.textContent = first + ' – ' + Math.min(9999, first + 11);
    const page = (step: number) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'month-button';
      button.textContent = step < 0 ? '‹' : '›';
      button.part.add(step < 0 ? 'previous' : 'next');
      button.setAttribute('aria-label', hyText(this, step < 0 ? 'Previous 12 years' : 'Next 12 years'));
      button.disabled = !this._yearTarget(view, step < 0 ? first - 1 : first + 12);
      button.addEventListener('click', () => this._showYears(view, end, first + step));
      return button;
    };
    header.append(page(-12), title, page(12));
    const grid = document.createElement('div');
    grid.className = 'periods'; grid.part.add('years');
    grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', hyText(this, 'Choose year'));
    for (let index = 0; index < 12 && first + index <= 9999; index++) {
      const year = first + index;
      const target = this._yearTarget(view, year);
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'day'; button.part.add('year');
      button.textContent = String(year).padStart(4, '0');
      button.setAttribute('aria-pressed', String(year === view.getFullYear()));
      button.disabled = !target;
      button.addEventListener('click', () => { if (target) restore(target); });
      button.addEventListener('keydown', event => {
        if (event.key !== 'Escape') this._handlePeriodKeydown(event, index, false);
      });
      grid.append(button);
    }
    const footer = document.createElement('div'); footer.className = 'footer';
    const back = document.createElement('button'); back.type = 'button'; back.textContent = hyText(this, 'Back');
    back.addEventListener('click', () => restore());
    footer.append(back);
    const chooser = document.createElement('div');
    chooser.append(header, grid, footer);
    chooser.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); restore(); }
    });
    this._panel.replaceChildren(chooser);
    this._focusPreferredPeriod();
  }

  private _renderCalendar(view: Date, title: boolean, selected: (value: string) => boolean): HTMLElement {
    const calendar = document.createElement('section');
    calendar.className = 'calendar';
    calendar.part.add('calendar');
    if (this._independent) calendar.append(this._calendarHeader(view, title));
    else if (title) {
      const heading = document.createElement('div');
      heading.textContent = new Intl.DateTimeFormat(this.locale, { year: 'numeric', month: 'long' }).format(view);
      calendar.append(heading);
    }
    const weekdays = document.createElement('div'); weekdays.className = 'weekdays'; weekdays.part.add('weekdays');
    const weekday = new Intl.DateTimeFormat(this.locale, { weekday: 'short' });
    const fullDate = new Intl.DateTimeFormat(this.locale, { dateStyle: 'full' });
    const sunday = new Date(2024, 0, 7);
    for (let index = 0; index < 7; index += 1) {
      const element = document.createElement('span'); element.className = 'weekday'; element.part.add('weekday');
      element.textContent = weekday.format(addDays(sunday, (index + this.weekStart) % 7)); weekdays.append(element);
    }
    const days = document.createElement('div'); days.className = 'days'; days.part.add('days'); days.setAttribute('role', 'grid');
    const today = toISODate(new Date());
    for (const date of calendarDays(view, this.weekStart)) {
      const iso = toISODate(date); const value = this._cellValue(date); const button = document.createElement('button');
      button.type = 'button'; button.className = 'day'; button.part.add('day'); button.dataset.date = iso; button.setAttribute('role', 'gridcell');
      button.setAttribute('aria-label', fullDate.format(date));
      button.setAttribute('aria-selected', String(selected(value)));
      button.textContent = String(date.getDate()); button.disabled = !this._canPick(value) || this.range && this.dualPanel && date.getMonth() !== view.getMonth(); button.classList.toggle('outside', date.getMonth() !== view.getMonth()); button.classList.toggle('today', iso === today);
      this._decorateCell(button, date, value, selected(value), date.getMonth() !== view.getMonth(), title);
      button.addEventListener('click', () => {
        this._pick(value);
        if (this.open && this.picker !== 'datetime' && (this.inlinePanel || this.range || this._multiple || this.needConfirm)) this._focusDate(date, title);
      });
      button.addEventListener('keydown', event => this._handleDayKeydown(event, date, title)); days.append(button);
    }
    calendar.append(weekdays, days);
    return calendar;
  }

  private _renderPeriods(view: Date, selected: (value: string) => boolean, end = false): HTMLElement {
    const periods = document.createElement('div');
    periods.className = 'periods';
    const year = view.getFullYear();
    const monthMode = this.picker === 'month';
    const quarterMode = this.picker === 'quarter';
    const format = new Intl.DateTimeFormat(this.locale, { month: 'short' });
    const count = quarterMode ? 4 : monthMode ? 12 : Math.min(12, 10000 - year);
    for (let index = 0; index < count; index++) {
      const value = this._cellValue(monthMode || quarterMode
        ? localDate(year, quarterMode ? index * 3 : index, 1)
        : localDate(year - year % 12 + index, 0, 1));
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'day'; button.part.add('period');
      button.textContent = monthMode ? format.format(localDate(year, index, 1)) : quarterMode ? value.slice(5) : value;
      button.disabled = !this._parseValue(value) || !this._canPick(value);
      button.setAttribute('aria-pressed', String(selected(value)));
      this._decorateCell(button, this._parseValue(value) ?? view, value, selected(value), false, end);
      button.addEventListener('click', () => {
        this._commit(value);
        if (this.open) this._focusPreferredPeriod(index, end);
      });
      button.addEventListener('keydown', event => this._handlePeriodKeydown(event, index, end));
      periods.append(button);
    }
    return periods;
  }

  private _decorateCell(button: HTMLButtonElement, date: Date, value: string, selected: boolean, outside: boolean, endPanel: boolean): void {
    const text = button.textContent ?? '';
    const content = this._renderCell?.({ date: new Date(date), value, text, selected, disabled: button.disabled, outside, endPanel });
    if (content == null) return;
    if (!button.hasAttribute('aria-label')) button.setAttribute('aria-label', text);
    const decoration = document.createElement('span'); decoration.inert = true; decoration.append(content);
    button.replaceChildren(decoration);
  }

  private _handlePeriodKeydown(event: KeyboardEvent, index: number, end: boolean): void {
    const key = event.key;
    if (key === 'Escape') {
      if (!this.inlinePanel || this._pending || this._rangeStart || this._draft.length) { event.preventDefault(); this._cancelPanel(); }
      return;
    }
    if (key === 'PageUp' || key === 'PageDown') {
      event.preventDefault();
      const part = (end ? 'end-' : '') + (key === 'PageUp' ? 'previous' : 'next');
      const button = this._panel.querySelector<HTMLButtonElement>('[part="' + part + '"]');
      if (button && !button.disabled) { button.click(); this._focusPreferredPeriod(index, end); }
      return;
    }
    const periods = this._periodButtons(end);
    if (key === 'Home' || key === 'End') {
      event.preventDefault();
      if (key === 'End') periods.reverse();
      periods.find(button => !button.disabled)?.focus();
      return;
    }
    const horizontal = this.matches(':dir(rtl)') ? -1 : 1;
    const step = key === 'ArrowLeft' ? -horizontal : key === 'ArrowRight' ? horizontal : key === 'ArrowUp' ? -3 : key === 'ArrowDown' ? 3 : 0;
    if (!step) return;
    event.preventDefault();
    for (let next = index + step; next >= 0 && next < periods.length; next += step) {
      const button = periods[next]!;
      if (!button.disabled) { button.focus(); return; }
    }
  }

  private _renderEditors(values: [string, string] | null): HTMLElement {
    const group = document.createElement('div');
    group.className = 'edit-values'; group.part.add('edit-values');
    const inputs = Array.from({ length: this.range ? 2 : 1 }, (_, index) => {
      const label = document.createElement('label');
      label.textContent = this.range ? index ? hyText(this, 'End value') : hyText(this, 'Start value')
        : hyText(this, this._multiple ? 'Date and time' : 'Date value');
      const input = document.createElement('input');
      input.type = this.picker === 'datetime' ? 'datetime-local' : 'text';
      input.disabled = this.disabled;
      input.placeholder = this.picker === 'year' ? 'YYYY' : this.picker === 'month' ? 'YYYY-MM' : this.picker === 'week' ? 'YYYY-Www' : this.picker === 'quarter' ? 'YYYY-Qn' : 'YYYY-MM-DD';
      input.value = this._draft[index] ?? (this._multiple ? '' : this._pending?.[index] ?? (this.range ? values?.[index] ?? '' : this.value));
      input.addEventListener('input', () => {
        input.setCustomValidity(''); this._draft[index] = input.value;
        if (this._multiple) return;
        if (this.range && this.picker === 'datetime' && !index) this._rangeStart = this._normalizeValue(input.value);
        this._pending = null;
        const confirm = this._panel.querySelector<HTMLButtonElement>('[part="confirm"]');
        if (confirm) confirm.disabled = true;
      });
      label.append(input); group.append(label);
      return input;
    });
    const apply = document.createElement('button');
    apply.type = 'button'; apply.textContent = hyText(this, this._multiple ? 'Add time' : 'Apply'); apply.part.add('apply');
    apply.disabled = this.disabled;
    apply.addEventListener('click', () => {
      const values = inputs.map(input => input.value.trim());
      const normalized = this.range ? this._normalizeRange(values) : null;
      const invalid = this.range ? normalized ? undefined : inputs[values[0] && this._normalizeValue(values[0]) ? 1 : 0]
        : this._normalizeValue(values[0]) ? undefined : inputs[0];
      if (invalid) { invalid.setCustomValidity(hyText(this, 'Enter an available date.')); invalid.reportValidity(); return; }
      if (this._multiple) {
        const point = values[0]!;
        if ((this._pending ?? this.multipleValues).includes(point)) {
          inputs[0]!.setCustomValidity(hyText(this, 'Time already selected.'));
          inputs[0]!.reportValidity();
          return;
        }
        this._commit(point);
        this._panel.querySelector<HTMLInputElement>('.edit-values input')?.focus({ preventScroll: true });
      } else if (this.range) this._commitRange(normalized);
      else {
        this._commit(values[0]!);
        const confirm = this._panel.querySelector<HTMLElement>('[part="confirm"]:not(:disabled)');
        if (confirm) confirm.focus(); else this.focus();
      }
    });
    group.addEventListener('keydown', event => { if (event.key === 'Enter' && event.target instanceof HTMLInputElement) { event.preventDefault(); apply.click(); } });
    group.append(apply);
    return group;
  }

  private _renderTimePoints(points: readonly string[]): void {
    if (!points.length) return;
    const list = document.createElement('div');
    list.className = 'time-points'; list.part.add('time-points');
    list.setAttribute('role', 'group'); list.setAttribute('aria-label', hyText(this, 'Selected times'));
    for (const point of points) {
      const button = document.createElement('button');
      button.type = 'button'; button.part.add('remove-time'); button.disabled = this.disabled;
      const text = point.replace('T', ' ');
      button.setAttribute('aria-label', hyText(this, 'Remove {0}', text));
      const close = document.createElement('span'); close.textContent = '×'; close.setAttribute('aria-hidden', 'true');
      button.append(text, close);
      button.addEventListener('click', () => {
        this._commit(point);
        (this._panel.querySelector<HTMLButtonElement>('[part=remove-time]') ?? this._panel.querySelector<HTMLInputElement>('.edit-values input'))?.focus();
      });
      list.append(button);
    }
    this._panel.append(list);
  }

  private _pick(value: string): void {
    if (!this._canPick(value)) return;
    if (this.picker !== 'datetime') { this._commit(value); return; }
    const index = this.range && this._rangeStart ? 1 : 0;
    if (!this._multiple) this._pending = null;
    const previous = this._draft[index] ?? (this.range ? this.values?.[index] : this._multiple ? '' : this.value);
    let draft = value + 'T' + (previous?.slice(11, 16) || '00:00');
    if (this.min.length > 10 && this.min.startsWith(value) && draft < this.min) draft = this.min;
    if (this.max.length > 10 && this.max.startsWith(value) && draft > this.max) draft = this.max;
    this._draft[index] = draft;
    if (this.range && index === 0) this._rangeStart = draft;
    this._renderPanel();
    this._panel.querySelectorAll<HTMLInputElement>('.edit-values input')[index]?.focus();
  }
  private _changeView(candidate: Date, end: boolean): void {
    if (end) this._endViewDate = candidate;
    else this._viewDate = candidate;
    this.dispatchEvent(new CustomEvent('view-date-change', { detail: { value: toISODate(candidate), endPanel: end }, bubbles: true, composed: true }));
    if (this.open) this._renderPanel();
  }
  private _navigationButton(direction: -1 | 1, view: Date, end: boolean, yearly = false): HTMLButtonElement {
    const button = document.createElement('button');
    const previous = direction < 0;
    const mode = this.picker;
    const labels = yearly || mode === 'month' || mode === 'quarter' ? ['Previous year', 'Next year']
      : mode === 'year' ? ['Previous 12 years', 'Next 12 years'] : ['Previous month', 'Next month'];
    button.type = 'button';
    button.className = 'month-button';
    const part = (end ? 'end-' : '') + (previous ? 'previous' : 'next') + (yearly ? '-year' : '');
    button.part.add(part);
    button.textContent = yearly ? previous ? '«' : '»' : previous ? '‹' : '›';
    button.setAttribute('aria-label', hyText(this, labels[previous ? 0 : 1]!));
    const candidate = yearly ? this._yearTarget(view, view.getFullYear() + direction) : addMonths(view, direction * this._panelMonths);
    if (!candidate || candidate.getFullYear() < 0 || candidate.getFullYear() > 9999) { button.disabled = true; return button; }
    const first = this._panelStart(candidate);
    const months = this.range && this.dualPanel && !this._independent && !this._periods ? 2 : this._panelMonths;
    const last = addDays(addMonths(first, months), -1);
    button.disabled = this.disabled || Boolean((this.min && toISODate(last) < this.min.slice(0, 10))
      || (this.max && toISODate(first) > this.max.slice(0, 10)));
    button.addEventListener('click', () => {
      this._changeView(candidate, end);
      (this._panel.querySelector<HTMLButtonElement>('[part="' + part + '"]:not(:disabled)')
        ?? this._panel.querySelector<HTMLButtonElement>(end ? '[part=end-month-label]' : '[part=month-label]'))?.focus({ preventScroll: true });
    });
    return button;
  }
  private _handleDayKeydown(event: KeyboardEvent, date: Date, end: boolean): void {
    let target: Date | null = null;
    const horizontal = this.matches(':dir(rtl)') ? -1 : 1;
    if (event.key === 'ArrowLeft') target = addDays(date, -horizontal); else if (event.key === 'ArrowRight') target = addDays(date, horizontal); else if (event.key === 'ArrowUp') target = addDays(date, -7); else if (event.key === 'ArrowDown') target = addDays(date, 7);
    else if (event.key === 'Home') target = addDays(date, -(date.getDay() - this.weekStart + 7) % 7); else if (event.key === 'End') target = addDays(date, 6 - (date.getDay() - this.weekStart + 7) % 7);
    else if (event.key === 'PageUp') target = addCalendarMonths(date, event.shiftKey ? -12 : -1);
    else if (event.key === 'PageDown') target = addCalendarMonths(date, event.shiftKey ? 12 : 1);
    if (!target) return;
    event.preventDefault();
    const direction = target < date ? -1 : 1;
    const min = this.min.slice(0, 10);
    const max = this.max.slice(0, 10);
    for (let count = 0; count < 366; count++) {
      if (this._canPick(this._cellValue(target))) { this._focusDate(target, end); return; }
      const edge = toISODate(this.picker === 'week' ? addDays(target, -direction * 6) : target);
      if (direction < 0 && min && edge < min || direction > 0 && max && edge > max) return;
      target = addDays(target, direction);
    }
  }
  private _focusDate(date: Date, end = false): void {
    const selector = '.day[data-date="' + toISODate(date) + '"]:not(.outside):not(:disabled)';
    const current = (): HTMLButtonElement | null => this._independent
      ? this._panel.querySelectorAll('.calendar')[+end]?.querySelector<HTMLButtonElement>(selector) ?? null
      : this._panel.querySelector<HTMLButtonElement>(selector);
    if (!current()) {
      if (end && this._independent) this._endViewDate = addMonths(date, 0);
      else this._viewDate = addMonths(date, 0);
      this.dispatchEvent(new CustomEvent('view-date-change', { detail: { value: toISODate(addMonths(date, 0)), endPanel: end && this._independent }, bubbles: true, composed: true }));
      this._renderPanel();
    }
    queueMicrotask(() => {
      if (!this.open) return;
      const calendar = this._independent ? this._panel.querySelectorAll('.calendar')[+end] : this._panel;
      (current() ?? calendar?.querySelector<HTMLButtonElement>('.day:not(.outside):not(:disabled)'))?.focus();
    });
  }
  private _focusPreferredDate(): void {
    if (this._periods) { this._focusPreferredPeriod(); return; }
    const preferred = this._preferredDate();
    if (this._canPick(this._cellValue(preferred))) this._focusDate(preferred);
    else this._panel.querySelector<HTMLButtonElement>('.day:not(:disabled)')?.focus();
  }
  private _periodButtons(end: boolean): HTMLButtonElement[] {
    return [...(this._panel.querySelectorAll('.periods')[+end]?.querySelectorAll<HTMLButtonElement>('button.day') ?? [])];
  }
  private _focusPreferredPeriod(index?: number, end = false): void {
    const periods = this._periodButtons(end);
    const current = index === undefined ? periods.find(button => button.getAttribute('aria-pressed') === 'true') : periods[index];
    (current && !current.disabled ? current : periods.find(button => !button.disabled))?.focus();
  }
  private _commit(value: string): void {
    if (this.disabled) return;
    const active = this.shadowRoot?.activeElement;
    const restoreFocus = active === this._clear || this._panel.contains(active ?? null);
    if (this.range) {
      if (!value) { this._commitRange(null); return; }
      const date = this._parseValue(value);
      if (!date || !this._canPick(value)) return;
      if (this._rangeStart) {
        const values = this._normalizeRange([this._rangeStart, value]);
        if (values) this._commitRange(values);
      } else { this._pending = null; this._rangeStart = value; this._renderPanel(); }
      return;
    }
    if (this._multiple) {
      const normalized = this._normalizeValue(value);
      if (value && !normalized) return;
      this._draft = [];
      const values = this._pending ?? this.multipleValues;
      const next = !normalized ? [] : values.includes(normalized) ? values.filter(item => item !== normalized) : [...values, normalized].sort();
      if (this._stageSelection(next)) return;
      this.multipleValues = next;
      if (!normalized && restoreFocus && this.ownerDocument.activeElement === this.ownerDocument.body) this._trigger.focus();
      this.dispatchEvent(new CustomEvent<HYDatePickerMultipleChangeDetail>('value-change', { bubbles: true, composed: true, detail: { values: this.multipleValues } }));
      return;
    }
    if (this._stageSelection(value ? [value] : [])) return;
    this._draft = [];
    this._value = this._normalizeValue(value); this._reflectValue(); if (this.open && !this.inlinePanel) this.open = false; else this._render();
    if (restoreFocus && !this.open && this.ownerDocument.activeElement === this.ownerDocument.body) this._trigger.focus();
    this.dispatchEvent(new CustomEvent<HYDatePickerChangeDetail>('value-change', { bubbles: true, composed: true, detail: { value: this._value, date: this._parseValue(this._value) } }));
  }
  private _commitRange(values: [string, string] | null): void {
    if (this.disabled) return;
    this._rangeStart = '';
    this._draft = [];
    if (this._stageSelection(values ?? [])) return;
    this.open = false;
    this.values = values;
    this.focus();
    this.dispatchEvent(new CustomEvent<HYDatePickerRangeChangeDetail>('value-change', {
      bubbles: true, composed: true, detail: { values: this.values },
    }));
  }
  private _stageSelection(values: string[]): boolean {
    if (!this.needConfirm || this._confirming || !this.open) return false;
    this._pending = values;
    this._renderPanel();
    return true;
  }
  private _validPending(values: readonly string[]): boolean {
    if (!values.length) return true;
    if (this.range) return this._normalizeRange(values) !== null;
    if (this._multiple) return this._normalizeMultiple(values).length === values.length;
    return Boolean(this._normalizeValue(values[0]!));
  }
  confirmSelection(): boolean {
    if (!this._pending || this.disabled) return false;
    const values = this._pending;
    this._pending = null;
    if (!this._validPending(values)) { this._renderPanel(); return false; }
    this._confirming = true;
    try {
      if (this.range) {
        const range = this._normalizeRange(values);
        this._commitRange(range);
      } else if (this._multiple) {
        this._draft = [];
        this.multipleValues = values;
        this.open = false;
        this.focus();
        this.dispatchEvent(new CustomEvent<HYDatePickerMultipleChangeDetail>('value-change', { bubbles: true, composed: true, detail: { values: this.multipleValues } }));
      } else {
        this._commit(values[0] ?? '');
        if (this.inlinePanel) this._focusPreferredDate();
      }
      return true;
    } finally { this._confirming = false; }
  }
  private _dispatchOpenChange(): void { this.dispatchEvent(new CustomEvent<HYDatePickerOpenChangeDetail>('open-change', { bubbles: true, composed: true, detail: { open: this.open } })); }
}
