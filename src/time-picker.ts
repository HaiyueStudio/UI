import { hyText, watchLocale } from './internal/locale.js';
import { HYValueField } from './internal/value-field.js';
import { HYAnchoredPopup } from './internal/anchored-popup.js';
import { normalizePickerRange, readPickerRange } from './internal/picker-range.js';

export interface HYTimePickerRangeChangeDetail { values: [string, string] | null; }

export interface HYTimePickerChangeDetail {
  readonly value: string;
  readonly hour: number | null;
  readonly minute: number | null;
  readonly second: number | null;
}

export interface HYTimePickerOpenChangeDetail {
  readonly open: boolean;
}

interface TimeParts { hour: number; minute: number; second: number; }

function parseTime(value: unknown): TimeParts | null {
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/u.exec(String(value ?? ''));
  if (!match) return null;
  const hour = Number(match[1]); const minute = Number(match[2]); const second = Number(match[3] ?? 0);
  return hour < 24 && minute < 60 && second < 60 ? { hour, minute, second } : null;
}

function pad(value: number): string { return String(value).padStart(2, '0'); }

function formatTime(parts: TimeParts, showSeconds: boolean): string {
  return `${pad(parts.hour)}:${pad(parts.minute)}${showSeconds ? `:${pad(parts.second)}` : ''}`;
}

function timeNumber(parts: TimeParts): number { return parts.hour * 3600 + parts.minute * 60 + parts.second; }

function normalizeStep(value: unknown): number {
  const number = Math.floor(Number(value)); return Number.isFinite(number) && number > 0 && number < 60 ? number : 1;
}

/** Accessible column-based time picker with stable 24-hour values. */
export class HYTimePicker extends HTMLElement {
  static readonly formAssociated = true;
  private readonly _control = document.createElement('div');
  private readonly _trigger = document.createElement('button');
  private readonly _label = document.createElement('span');
  private readonly _arrow = document.createElement('span');
  private readonly _clear = document.createElement('button');
  private readonly _panel = document.createElement('div');
  private readonly _panelId = `hy-time-picker-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
  private _value = '';
  private _draft: TimeParts = { hour: 0, minute: 0, second: 0 };
  private _editorDraft: string[] = [];
  private _reflecting = false;
  private readonly _popup = new HYAnchoredPopup(this, this._control, this._panel, () => { this.open = false; }, 'bottom', false);
  private _rangeStart = '';
  private _disabledTime: ((time: string) => boolean) | null = null;
  private _panelAllows: ((parts: TimeParts) => boolean) | null = null;
  private readonly _field = new HYValueField(this, this._trigger, () => this.range ? JSON.stringify(this.values) : this.value, state => {
    this.open = false;
    if (this.range) this.values = readPickerRange(state, item => this._normalizeValue(item));
    else this.value = state;
    this._render();
  });

  static get observedAttributes(): string[] {
    return ['value', 'min', 'max', 'placeholder', 'disabled', 'clearable', 'open', 'show-seconds', 'minute-step', 'second-step', 'aria-label', 'name', 'required', 'range', 'range-value', 'editable'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' }); const style = document.createElement('style');
    style.textContent = `
      :host { position: relative; display: inline-block; min-width: 150px; color: var(--hy-text-color, #eef3ff); font: var(--hy-font-size-sm, 12px)/var(--hy-line-height-snug, 1.4) var(--hy-font-family, system-ui, sans-serif); }
      .control { display: grid; grid-template-columns: minmax(0, 1fr) auto; height: var(--hy-time-picker-height, var(--hy-default-control-height, var(--hy-control-height-md, 34px))); box-sizing: border-box; border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-time-picker-radius, var(--hy-radius-md, 6px)); background: var(--hy-input-bg-color, #111722); }
      :host(:not([disabled])) .control:hover { border-color: var(--hy-hover-border-color, #596779); }
      :host(:focus-within) .control, :host([open]) .control { border-color: var(--hy-focus-border-color, #79a8ff); box-shadow: 0 0 0 2px var(--hy-focus-ring-color, rgba(121, 168, 255, .22)); }
      .trigger { display: flex; min-width: 0; align-items: center; gap: var(--hy-space-4, 8px); padding: 0 var(--hy-space-4, 8px) 0 var(--hy-space-5, 10px); overflow: hidden; border: 0; color: inherit; background: transparent; cursor: pointer; font: inherit; text-align: left; }
      .label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .label.placeholder { color: var(--hy-muted-color, #788697); }
      .arrow { color: var(--hy-muted-color, #788697); font-size: var(--hy-font-size-md, 14px); }
      .clear { width: 28px; padding: 0; border: 0; color: var(--hy-muted-color, #788697); background: transparent; cursor: pointer; font: calc(var(--hy-font-size-md, 14px) + 1px)/var(--hy-line-height-tight, 1) var(--hy-font-family, system-ui, sans-serif); }
      .clear:hover { color: var(--hy-text-color, #eef3ff); } .clear[hidden], .panel[hidden] { display: none; }
      .trigger:focus-visible, .clear:focus-visible { outline: none; }
      :host([disabled]) { opacity: .52; } :host([disabled]) .trigger, :host([disabled]) .clear { cursor: not-allowed; }
      .panel { position: fixed; inset: auto; margin: 0; max-height: calc(100dvh - 16px); overflow: auto; z-index: var(--hy-time-picker-z-index, 50); top: calc(100% + 6px); left: 0; width: max-content; min-width: min(230px, calc(100vw - 16px)); max-width: calc(100vw - 16px); box-sizing: border-box; border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-time-picker-panel-radius, var(--hy-radius-lg, 8px)); background: var(--hy-menu-bg-color, var(--hy-surface-elevated-color, #171d27)); box-shadow: 0 12px 32px var(--hy-menu-shadow-color, rgba(0, 0, 0, .36)); }
      .columns { display: flex; height: var(--hy-time-picker-panel-height, 196px); overflow: hidden; }
      .column { width: var(--hy-time-picker-column-width, 58px); margin: 0; padding: var(--hy-space-2, 4px); overflow-y: auto; list-style: none; scrollbar-color: var(--hy-border-strong-color, #596779) transparent; scrollbar-width: thin; }
      .column + .column { border-left: 1px solid var(--hy-border-color, #3d4654); }
      .option { width: 100%; height: 30px; padding: 0; border: 0; border-radius: var(--hy-radius-sm, 4px); color: var(--hy-secondary-text-color, #aebbd0); background: transparent; cursor: pointer; font: inherit; }
      .option:hover, .option:focus-visible { outline: none; color: var(--hy-text-color, #eef3ff); background: var(--hy-hover-bg-color, #273241); }
      .option[aria-selected="true"] { color: var(--hy-selected-text-color, #fff); background: var(--hy-selected-bg-color, #554cc6); }
      .option:disabled, .option:disabled:hover { opacity: .45; cursor: not-allowed; background: transparent; }
      .footer { display: flex; justify-content: space-between; gap: var(--hy-space-4, 8px); padding: calc(var(--hy-space-3, 6px) + 1px) var(--hy-space-4, 8px); border-top: 1px solid var(--hy-border-color, #3d4654); }
      .footer button { min-width: 42px; height: 27px; padding: 0 var(--hy-space-4, 8px); border: 1px solid transparent; border-radius: var(--hy-radius-sm, 4px); color: var(--hy-accent-color, #79a8ff); background: transparent; cursor: pointer; font: inherit; }
      .footer button:hover:not(:disabled) { background: var(--hy-hover-bg-color, #273241); }
      .footer .confirm { color: var(--hy-selected-text-color, #fff); background: var(--hy-selected-bg-color, #554cc6); }
      .footer button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #79a8ff); outline-offset: 1px; }
      .footer button:disabled { cursor: not-allowed; opacity: .35; }
    `;
    this._control.className = 'control'; this._control.part.add('control');
    this._trigger.type = 'button'; this._trigger.className = 'trigger'; this._trigger.part.add('trigger'); this._trigger.setAttribute('aria-haspopup', 'dialog'); this._trigger.setAttribute('aria-controls', this._panelId);
    this._label.className = 'label'; this._label.part.add('label'); this._arrow.className = 'arrow'; this._arrow.part.add('arrow'); this._arrow.setAttribute('aria-hidden', 'true'); this._arrow.textContent = '◷'; this._trigger.append(this._label, this._arrow);
    this._clear.type = 'button'; this._clear.className = 'clear'; this._clear.part.add('clear'); this._clear.setAttribute('aria-label', 'Clear time'); this._clear.textContent = '×';
    this._panel.id = this._panelId; this._panel.className = 'panel'; this._panel.part.add('panel'); this._panel.setAttribute('role', 'dialog'); this._control.append(this._trigger, this._clear); root.append(style, this._control, this._panel);
    this._trigger.addEventListener('click', () => { if (!this.disabled) this.open = !this.open; });
    this._trigger.addEventListener('keydown', event => { if (event.key === 'ArrowDown' && !this.disabled) { event.preventDefault(); this.open = true; queueMicrotask(() => this._focusSelected(0)); } else if (event.key === 'Escape' && this.open) { event.preventDefault(); this.open = false; } });
    this._clear.addEventListener('click', event => { event.stopPropagation(); if (!this.disabled) this._commit(''); });
    this._panel.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault(); this.open = false; this._trigger.focus();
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
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null; this._popup.dispose(); this._panelAllows = null; }
  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (oldValue === newValue || this._reflecting) return;
    if (['min', 'max', 'show-seconds', 'minute-step', 'second-step'].includes(name)) {
      this._panelAllows = null;
      if (this._rangeStart) this._rangeStart = this._normalizeValue(this._rangeStart);
    }
    if (['value', 'min', 'max', 'show-seconds', 'minute-step', 'second-step'].includes(name)) { this._value = this._normalizeValue(this.getAttribute('value') ?? ''); this._reflectValue(); }
    if (['open', 'range', 'value', 'range-value'].includes(name)) {
      this._rangeStart = '';
      this._editorDraft = [];
      if (this.open) this._setDraft();
    }
    this._render();
    if (name === 'open') { this._dispatchOpenChange(); }
  }

  get value(): string { return this._value; }
  set value(value: string) {
    this._value = this._normalizeValue(value);
    if (!this.range) { this._editorDraft = []; if (this.open) this._setDraft(); }
    this._reflectValue();
    this._render();
  }
  get range(): boolean { return this.hasAttribute('range'); }
  get editable(): boolean { return this.hasAttribute('editable'); }
  set editable(value: boolean) { this.toggleAttribute('editable', value); }
  set range(value: boolean) { this.toggleAttribute('range', value); }
  get values(): [string, string] | null { return readPickerRange(this.getAttribute('range-value'), item => this._normalizeValue(item)); }
  set values(value: readonly [string, string] | null) {
    const values = normalizePickerRange(value, item => this._normalizeValue(item));
    if (values) this.setAttribute('range-value', JSON.stringify(values));
    else this.removeAttribute('range-value');
  }
  get disabledTime(): ((time: string) => boolean) | null { return this._disabledTime; }
  set disabledTime(value: ((time: string) => boolean) | null) { this._disabledTime = value; this._panelAllows = null; this._rangeStart = ''; this.value = this._value; }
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
    if (disabled) this.open = false;
    this._render();
  }
  formResetCallback(): void { this._field.reset(); this._render(); }
  formStateRestoreCallback(state: string | File | FormData | null): void { this._field.restore(state); }
  override focus(options?: FocusOptions): void { this._trigger.focus(options); }

  get disabled(): boolean { return this.hasAttribute('disabled') || this._field.disabled; }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }
  get clearable(): boolean { return this.getAttribute('clearable') !== 'false'; }
  set clearable(value: boolean) { this.setAttribute('clearable', String(Boolean(value))); }
  get placeholder(): string { return this.getAttribute('placeholder') ?? hyText(this, 'Select time'); }
  set placeholder(value: string) { this.setAttribute('placeholder', String(value)); }
  get showSeconds(): boolean { return this.hasAttribute('show-seconds'); }
  set showSeconds(value: boolean) { this.toggleAttribute('show-seconds', Boolean(value)); }
  get minuteStep(): number { return normalizeStep(this.getAttribute('minute-step')); }
  set minuteStep(value: number) { this.setAttribute('minute-step', String(normalizeStep(value))); }
  get secondStep(): number { return normalizeStep(this.getAttribute('second-step')); }
  set secondStep(value: number) { this.setAttribute('second-step', String(normalizeStep(value))); }
  get min(): string { return parseTime(this.getAttribute('min')) ? this.getAttribute('min')! : ''; }
  set min(value: string) { if (parseTime(value)) this.setAttribute('min', value); else this.removeAttribute('min'); }
  get max(): string { return parseTime(this.getAttribute('max')) ? this.getAttribute('max')! : ''; }
  set max(value: string) { if (parseTime(value)) this.setAttribute('max', value); else this.removeAttribute('max'); }

  private _syncAttributes(): void { this._value = this._normalizeValue(this.getAttribute('value') ?? ''); this._reflectValue(); this._setDraft(); }
  private _normalizeValue(value: unknown): string {
    const parts = parseTime(value); if (!parts) return ''; const normalized = formatTime(parts, this.showSeconds); return this._isAllowed(parts) ? normalized : '';
  }
  private _reflectValue(): void { if (this.getAttribute('value') === this._value) return; this._reflecting = true; if (this._value) this.setAttribute('value', this._value); else this.removeAttribute('value'); this._reflecting = false; }
  private _isAllowed(parts: TimeParts): boolean {
    return this._timeConstraint()(parts);
  }
  private _timeConstraint(): (parts: TimeParts) => boolean {
    const showSeconds = this.showSeconds;
    const min = parseTime(this.getAttribute('min'));
    const max = parseTime(this.getAttribute('max'));
    const lower = min ? timeNumber(min) : 0;
    const upper = max ? timeNumber(max) : 86399;
    const disabled = this._disabledTime;
    return parts => {
      const value = timeNumber(parts) - (showSeconds ? 0 : parts.second);
      return value >= lower && value <= upper && !disabled?.(formatTime(parts, showSeconds));
    };
  }
  private _candidateConstraint(): (parts: TimeParts) => boolean {
    const allowed = this._timeConstraint();
    const precision = this.showSeconds ? 1 : 60;
    const known = new Uint8Array(86400 / precision);
    return parts => {
      const value = Math.floor(timeNumber(parts) / precision);
      const cached = known[value];
      if (cached) return cached === 1;
      const result = allowed(parts);
      known[value] = result ? 1 : 2;
      return result;
    };
  }
  private _setDraft(index = 0): void {
    const selected = parseTime(this._editorDraft[index] ?? (this.range ? this.values?.[index] : this._value));
    if (selected) { this._draft = selected; return; }
    const now = new Date(); this._draft = { hour: now.getHours(), minute: Math.floor(now.getMinutes() / this.minuteStep) * this.minuteStep, second: Math.floor(now.getSeconds() / this.secondStep) * this.secondStep };
  }
  private _render(): void {
    if (this.disabled && this.open) { this.open = false; return; }
    const values = this.range ? this.values : null;
    this._field.sync(this.range ? JSON.stringify(values) : this.value, this.range ? values === null : this.value === '');
    const display = this.range ? values?.join(' – ') ?? '' : this._value;
    this._label.textContent = display || this.placeholder; this._label.classList.toggle('placeholder', !display);
    this._trigger.disabled = this.disabled; this._trigger.setAttribute('aria-expanded', String(this.open));
    const name = this.getAttribute('aria-label'); if (name) this._trigger.setAttribute('aria-label', name); else this._trigger.removeAttribute('aria-label');
    this._clear.hidden = !this.clearable || !display; this._clear.disabled = this.disabled;
    if (this.open && !this.disabled) {
      this._renderPanel();
      this._popup.show();
    } else {
      this._panelAllows = null;
      this._popup.hide();
      this._panel.replaceChildren();
    }
  }
  private _renderPanel(): void {
    const active = this.shadowRoot?.activeElement;
    const focused = active instanceof HTMLInputElement ? active.dataset.timeEdit : undefined;
    const selection = focused !== undefined && active instanceof HTMLInputElement
      ? [active.selectionStart, active.selectionEnd, active.selectionDirection] as const : null;
    this._panelAllows ??= this._candidateConstraint();
    const columns = document.createElement('div'); columns.className = 'columns'; columns.part.add('columns');
    columns.append(this._createColumn('hour', 24, 1, this._draft.hour, 0), this._createColumn('minute', 60, this.minuteStep, this._draft.minute, 1));
    if (this.showSeconds) columns.append(this._createColumn('second', 60, this.secondStep, this._draft.second, 2));
    const footer = document.createElement('div'); footer.className = 'footer'; footer.part.add('footer'); const now = document.createElement('button'); const confirm = document.createElement('button');
    now.type = confirm.type = 'button';
    now.textContent = hyText(this, 'Now');
    confirm.textContent = this.range ? this._rangeStart ? hyText(this, 'Set end time') : hyText(this, 'Set start time') : hyText(this, 'OK');
    confirm.className = 'confirm'; confirm.part.add('confirm');
    const endpoint = this.range && this._rangeStart ? 1 : 0;
    const columnAllowed = this._panelAllows(this._draft);
    confirm.disabled = (!this.editable || this._editorDraft[endpoint] === undefined) && !columnAllowed;
    const date = new Date();
    const nowParts = { hour: date.getHours(), minute: Math.floor(date.getMinutes() / this.minuteStep) * this.minuteStep, second: Math.floor(date.getSeconds() / this.secondStep) * this.secondStep };
    now.disabled = !this._panelAllows(nowParts);
    now.addEventListener('click', () => this._commit(formatTime(nowParts, this.showSeconds)));
    confirm.addEventListener('click', () => {
      const first = this._readEditorDraft(0);
      const current = endpoint === 0 ? first : this._readEditorDraft(endpoint);
      if (first === '' || current === '') return;
      const value = current ?? formatTime(this._draft, this.showSeconds);
      if (!this._normalizeValue(value)) return;
      if (endpoint === 1) this._rangeStart = first ?? this._rangeStart;
      this._commit(value);
    });
    footer.append(now, confirm);
    this._panel.replaceChildren(columns, footer);
    if (this.editable) {
      const editors = document.createElement('div');
      editors.part.add('edit-values');
      const initial = this.range ? this.values : null;
      const inputs = Array.from({ length: this.range ? 2 : 1 }, (_, index) => {
        const label = document.createElement('label');
        label.textContent = this.range ? index ? hyText(this, 'End time') : hyText(this, 'Start time') : hyText(this, 'Time value');
        const input = document.createElement('input');
        input.dataset.timeEdit = String(index);
        input.value = this._editorDraft[index] ?? (this.range ? initial?.[index] ?? '' : this._value);
        input.placeholder = this.showSeconds ? 'HH:MM:SS' : 'HH:MM';
        input.addEventListener('input', () => {
          this._editorDraft[index] = input.value;
          input.setCustomValidity('');
          if (index === endpoint) confirm.disabled = false;
        });
        label.append(input);
        editors.append(label);
        return input;
      });
      const apply = document.createElement('button');
      apply.type = 'button'; apply.part.add('apply'); apply.textContent = hyText(this, 'Apply');
      apply.addEventListener('click', () => {
        const values = inputs.map(input => this._normalizeValue(input.value));
        const invalid = inputs.find((_, index) => !values[index]);
        if (invalid) { invalid.setCustomValidity(hyText(this, 'Enter an available time.')); invalid.reportValidity(); return; }
        if (this.range) {
          this.values = normalizePickerRange(values, value => this._normalizeValue(value));
          this.open = false;
          this._trigger.focus();
          this.dispatchEvent(new CustomEvent<HYTimePickerRangeChangeDetail>('value-change', { bubbles: true, composed: true, detail: { values: this.values } }));
        } else {
          this._commit(values[0]!);
          this._trigger.focus();
        }
      });
      editors.addEventListener('keydown', event => { if (event.key === 'Enter' && event.target instanceof HTMLInputElement) { event.preventDefault(); apply.click(); } });
      editors.append(apply);
      this._panel.append(editors);
      const next = focused !== undefined ? inputs[Number(focused)] : undefined;
      if (next) {
        next.focus({ preventScroll: true });
        if (selection) next.setSelectionRange(selection[0], selection[1], selection[2] ?? undefined);
      }
    }
  }
  private _readEditorDraft(index: number): string | undefined {
    const draft = this.editable ? this._editorDraft[index] : undefined;
    if (draft === undefined) return undefined;
    const value = this._normalizeValue(draft);
    if (!value) {
      const input = this._panel.querySelector<HTMLInputElement>(`[data-time-edit="${index}"]`);
      input?.setCustomValidity(hyText(this, 'Enter an available time.'));
      input?.reportValidity();
    }
    return value;
  }
  private _createColumn(part: keyof TimeParts, limit: number, step: number, selected: number, columnIndex: number): HTMLUListElement {
    const list = document.createElement('ul');
    list.className = 'column'; list.part.add('column'); list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', part);
    for (let value = 0; value < limit; value += step) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const candidate = this._candidateTime(part, value);
      button.type = 'button'; button.className = 'option'; button.part.add('option'); button.textContent = pad(value);
      button.dataset.column = String(columnIndex); button.dataset.value = String(value);
      button.setAttribute('role', 'option'); button.setAttribute('aria-selected', String(value === selected));
      button.disabled = !candidate;
      button.tabIndex = candidate && value === selected ? 0 : -1;
      button.addEventListener('click', () => {
        if (!candidate) return;
        this._draft = candidate;
        this._renderPanel();
        queueMicrotask(() => this._focusSelected(columnIndex));
      });
      button.addEventListener('keydown', event => this._handleOptionKeydown(event, columnIndex));
      item.append(button); list.append(item);
    }
    if (!list.querySelector('[tabindex="0"]')) {
      const first = list.querySelector<HTMLButtonElement>('button:not(:disabled)');
      if (first) first.tabIndex = 0;
    }
    queueMicrotask(() => list.querySelector<HTMLElement>('[tabindex="0"]')?.scrollIntoView({ block: 'nearest' }));
    return list;
  }
  private _candidateTime(part: keyof TimeParts, value: number): TimeParts | null {
    const allows = this._panelAllows!;
    const candidate = { ...this._draft, [part]: value };
    if (allows(candidate)) return candidate;
    if (part === 'second' || part === 'minute' && !this.showSeconds) return null;
    const firstMinute = part === 'hour' ? 0 : candidate.minute;
    const limit = part === 'hour' ? 60 : candidate.minute + 1;
    for (let minute = firstMinute; minute < limit; minute += this.minuteStep) {
      for (let second = 0; second < (this.showSeconds ? 60 : 1); second += this.secondStep) {
        const adjusted = { ...candidate, minute, second };
        if (allows(adjusted)) return adjusted;
      }
    }
    return null;
  }
  private _handleOptionKeydown(event: KeyboardEvent, columnIndex: number): void {
    const columns = [...this._panel.querySelectorAll<HTMLElement>('.column')]; const column = columns[columnIndex]; if (!column) return; const options = [...column.querySelectorAll<HTMLButtonElement>('.option:not(:disabled)')]; const current = options.indexOf(event.currentTarget as HTMLButtonElement); let target: HTMLButtonElement | undefined;
    if (event.key === 'ArrowDown') target = options[(current + 1) % options.length]; else if (event.key === 'ArrowUp') target = options[(current - 1 + options.length) % options.length]; else if (event.key === 'Home') target = options[0]; else if (event.key === 'End') target = options.at(-1); else if (event.key === 'ArrowRight') { event.preventDefault(); this._focusSelected(Math.min(columnIndex + 1, columns.length - 1)); return; } else if (event.key === 'ArrowLeft') { event.preventDefault(); this._focusSelected(Math.max(columnIndex - 1, 0)); return; } else if (event.key === 'Escape') { event.preventDefault(); this.open = false; this._trigger.focus(); return; }
    if (target) { event.preventDefault(); target.focus(); }
  }
  private _focusSelected(columnIndex: number): void { this._panel.querySelectorAll<HTMLElement>('.column')[columnIndex]?.querySelector<HTMLElement>('[tabindex="0"]')?.focus(); }
  private _commit(value: string): void {
    if (this.disabled) return;
    if (this.range) {
      const normalized = this._normalizeValue(value);
      if (value && !normalized) return;
      const values = normalized && this._rangeStart ? normalizePickerRange([this._rangeStart, normalized], item => this._normalizeValue(item)) : null;
      if (normalized && !values) {
        this._rangeStart = normalized;
        this._editorDraft[0] = normalized;
        this._setDraft(1);
        this._renderPanel();
        this._focusSelected(0);
        return;
      }
      this.open = false;
      this.values = values;
      this._trigger.focus();
      this.dispatchEvent(new CustomEvent<HYTimePickerRangeChangeDetail>('value-change', {
        bubbles: true, composed: true, detail: { values: this.values },
      }));
      return;
    }
    this._value = this._normalizeValue(value); this._reflectValue(); if (this.open) this.open = false; else this._render(); const parts = parseTime(this._value);
    this.dispatchEvent(new CustomEvent<HYTimePickerChangeDetail>('value-change', { bubbles: true, composed: true, detail: { value: this._value, hour: parts?.hour ?? null, minute: parts?.minute ?? null, second: parts && this.showSeconds ? parts.second : null } }));
  }
  private _dispatchOpenChange(): void { this.dispatchEvent(new CustomEvent<HYTimePickerOpenChangeDetail>('open-change', { bubbles: true, composed: true, detail: { open: this.open } })); }
}

export function defineTimePickerComponents(): void {
  if (!customElements.get('hy-time-picker')) customElements.define('hy-time-picker', HYTimePicker);
}
