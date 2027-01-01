import { selectionEntries } from './internal/form-control.js';
import { addCalendarMonths, addDays, addMonths, calendarDays, parseISODate, toISODate, toISOWeek } from './internal/date-grid.js';
import { decodeStringList, encodeStringList, HYEditableValue, HY_EDITOR_STYLES, HY_VALUE_ATTRIBUTES } from './internal/editable-value.js';
import { hyLocale, hyText } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYCalendarCell {
  readonly date: string;
  readonly selected: boolean;
  readonly today: boolean;
  readonly outside: boolean;
}
export interface HYCalendarChangeDetail { readonly value: string; readonly values?: readonly string[]; }
export interface HYCalendarSelectionDetail { readonly values: readonly string[]; }
export type HYCalendarMode = 'month' | 'year';
export interface HYCalendarViewChangeDetail { readonly date: string; }
export interface HYCalendarModeChangeDetail { readonly mode: HYCalendarMode; }

export class HYCalendar extends HYEditableValue<string, HTMLButtonElement> {
  static get observedAttributes(): string[] { return [...HY_VALUE_ATTRIBUTES, 'view-date', 'week-start', 'mode', 'show-week', 'min', 'max', 'months', 'multiple', 'range']; }
  private readonly _next = document.createElement('button');
  private readonly _today = document.createElement('button');
  private readonly _modeToggle = document.createElement('button');
  private readonly _heading = document.createElement('div');
  private readonly _weekdays = document.createElement('div');
  private readonly _days = document.createElement('div');
  private _selectionView: string | undefined;
  private _renderCell: ((cell: HYCalendarCell) => Node | string | null) | null = null;
  private _disabledDate: ((date: string) => boolean) | null = null;

  constructor() {
    super(document.createElement('button'));
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = HY_EDITOR_STYLES + `
      :host { display: block; }
      header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--hy-space-3, 6px); margin-block-end: var(--hy-space-3, 6px); }
      .navigation { display: flex; gap: var(--hy-space-2, 4px); }
      :host(:dir(rtl)) :is([part="previous"], [part="next"]) { transform: scaleX(-1); }
      .row { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: var(--hy-space-1, 2px); }
      :host([show-week]) .row:not(.months) { grid-template-columns: minmax(2ch, 2.5rem) repeat(7, minmax(0, 1fr)); }
      [part="week-number"] { align-self:center; text-align:center; color:var(--hy-secondary-text-color,#9badc3); }
      .months { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      [part="month"] { min-block-size: var(--hy-calendar-cell-height, 3rem); }
      [part="month"][aria-selected="true"] { background: var(--hy-selected-bg-color, #255a91); color: var(--hy-selected-text-color, #fff); }
      [part="weekday"] { text-align: center; color: var(--hy-secondary-text-color, #9badc3); }
      [part="day"] { display: grid; gap: var(--hy-space-2, 4px); align-content: start; text-align: start; min-inline-size: 0; min-block-size: var(--hy-calendar-cell-height, 3rem); overflow-wrap: anywhere; }
      [part="day"][data-outside] { color: var(--hy-muted-text-color, #8290a3); }
      [part="day"][aria-selected="true"] { background: var(--hy-selected-bg-color, #255a91); color: var(--hy-selected-text-color, #fff); }
      :host([data-multi-month]) [part="days"] { max-block-size: var(--hy-calendar-scroll-height, 380px); overflow-y: auto; overscroll-behavior-block: contain; }
      [part="month-heading"] { display: block; padding-block: var(--hy-space-4, 8px); font-weight: 600; }
      [part="day"][aria-current] { border-color: var(--hy-accent-color, #79a8ff); }
    `;
    const head = document.createElement('header');
    head.part.add('header');
    const header = document.createElement('slot'); header.name = 'header'; header.append(head);
    const navigation = document.createElement('div'); navigation.className = 'navigation';
    this.anchor.type = this._next.type = this._today.type = this._modeToggle.type = 'button';
    this.anchor.textContent = '‹'; this._next.textContent = '›';
    this.anchor.part.add('previous'); this._next.part.add('next'); this._today.part.add('today');
    this._heading.part.add('heading'); this._heading.setAttribute('aria-live', 'polite');
    this._modeToggle.part.add('mode-toggle');
    navigation.append(this.anchor, this._today, this._next, this._modeToggle);
    head.append(this._heading, navigation);
    this._weekdays.className = 'row'; this._weekdays.part.add('weekdays'); this._weekdays.setAttribute('aria-hidden', 'true');
    this._days.part.add('days'); this._days.setAttribute('role', 'grid');
    root.append(style, header, this._weekdays, this._days);
    this.anchor.addEventListener('click', () => this.goToDate(toISODate(addMonths(this._view, this.mode === 'year' ? -12 : -1))));
    this._next.addEventListener('click', () => this.goToDate(toISODate(addMonths(this._view, this.mode === 'year' ? 12 : 1))));
    this._today.addEventListener('click', () => this.goToDate(toISODate(new Date())));
    this._modeToggle.addEventListener('click', () => this._changeMode(this.mode === 'year' ? 'month' : 'year'));
  }
  override connectedCallback(): void {
    upgradeProperties(this, 'months', 'multiple', 'range', 'multipleValues', 'values');
    super.connectedCallback();
  }

  override attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (before !== after && (name === 'view-date' || (name === 'months' && this.months === 1))) this._selectionView = undefined;
    super.attributeChangedCallback(name, before, after);
  }

  get months(): number {
    const count = Number(this.getAttribute('months') ?? 1);
    return Number.isFinite(count) ? Math.min(24, Math.max(1, Math.floor(count))) : 1;
  }
  set months(value: number) { this.setAttribute('months', String(value)); }
  get multiple(): boolean { return this.hasAttribute('multiple'); }
  set multiple(value: boolean) { this.toggleAttribute('multiple', value); }
  get range(): boolean { return this.hasAttribute('range'); }
  set range(value: boolean) { this.toggleAttribute('range', value); }
  get multipleValues(): string[] { return this._selection; }
  set multipleValues(value: readonly string[]) { this._setSelection(value); }
  get values(): [string, string] | null {
    const values = this._selection;
    return this.range && values.length === 2 ? [values[0]!, values[1]!] : null;
  }
  set values(value: readonly [string, string] | null) { this._setSelection(value ?? []); }

  get mode(): HYCalendarMode { return this.getAttribute('mode') === 'year' ? 'year' : 'month'; }
  set mode(value: HYCalendarMode) { this.setAttribute('mode', value); }
  get viewDate(): string { return toISODate(this._view); }
  set viewDate(value: string) {
    if (parseISODate(value)) this.setAttribute('view-date', value);
    else this.removeAttribute('view-date');
  }
  get weekStart(): 0 | 1 { return this.getAttribute('week-start') === '0' ? 0 : 1; }
  set weekStart(value: 0 | 1) { this.setAttribute('week-start', String(value)); }
  get showWeek(): boolean { return this.hasAttribute('show-week'); }
  set showWeek(value: boolean) { this.toggleAttribute('show-week', value); }
  get validRange(): readonly [string, string] | null {
    const min = this.getAttribute('min') ?? '';
    const max = this.getAttribute('max') ?? '';
    return parseISODate(min) && parseISODate(max) && min <= max ? [min, max] : null;
  }
  set validRange(value: readonly [string, string] | null) {
    if (value && parseISODate(value[0]) && parseISODate(value[1]) && value[0] <= value[1]) { this.setAttribute('min', value[0]); this.setAttribute('max', value[1]); }
    else { this.removeAttribute('min'); this.removeAttribute('max'); }
  }
  get renderCell(): ((cell: HYCalendarCell) => Node | string | null) | null { return this._renderCell; }
  set renderCell(value: ((cell: HYCalendarCell) => Node | string | null) | null) { this._renderCell = value; this.renderValue(); }
  get disabledDate(): ((date: string) => boolean) | null { return this._disabledDate; }
  set disabledDate(value: ((date: string) => boolean) | null) { this._disabledDate = value; this.renderValue(); }
  protected decode(value: string): string {
    return parseISODate(value) ? value : decodeStringList(value).find(day => parseISODate(day)) ?? '';
  }
  protected encode(value: string): string { return parseISODate(value) ? value : ''; }

  private get _selection(): string[] {
    const raw = this.getAttribute('value') ?? '';
    const values = parseISODate(raw) ? [raw] : this.range ? this._decodeRange(raw) : decodeStringList(raw).filter(day => parseISODate(day));
    return this.range ? values.slice(0, 2).sort() : this.multiple ? values : values.slice(0, 1);
  }
  private _decodeRange(raw: string): string[] {
    try {
      const values: unknown = JSON.parse(raw);
      return Array.isArray(values) ? values.filter((day): day is string => typeof day === 'string' && Boolean(parseISODate(day))) : [];
    } catch { return []; }
  }
  private _setSelection(values: readonly string[]): void {
    const valid = values.filter(day => parseISODate(day));
    const next = this.range ? valid.slice(0, 2).sort() : this.multiple ? valid : valid.slice(0, 1);
    if (next.length) this.setAttribute('value', this.range ? JSON.stringify(next) : this.multiple ? encodeStringList(next) : next[0]!);
    else this.removeAttribute('value');
  }
  private _choose(day: string): void {
    if (this.readOnly || this.disabled || !this._available(day)) return;
    if (this.months > 1 && !this._selectionView && !parseISODate(this.getAttribute('view-date') ?? '')) this._selectionView = this.viewDate;
    if (!this.range && !this.multiple) { this.commit(day); return; }
    const selected = this._selection;
    if (this.range) this._setSelection(selected.length === 1 ? [selected[0]!, day] : [day]);
    else this._setSelection(selected.includes(day) ? selected.filter(value => value !== day) : [...selected, day]);
    const values = this._selection;
    const eventName = this.range ? 'range-change' : 'multiple-change';
    this.dispatchEvent(new CustomEvent<HYCalendarChangeDetail>('value-change', {
      detail: { value: this.value, values: [...values] }, bubbles: true, composed: true,
    }));
    this.dispatchEvent(new CustomEvent<HYCalendarSelectionDetail>(eventName, {
      detail: { values }, bubbles: true, composed: true,
    }));
  }
  goToDate(value: string): void { const date = parseISODate(value); if (date) this._navigate(date); }
  private get _view(): Date {
    return addMonths(this._clampDate(parseISODate(this.getAttribute('view-date')) ?? parseISODate(this._selectionView) ?? parseISODate(this.value) ?? new Date()), 0);
  }
  private _navigate(date: Date): void {
    const view = toISODate(addMonths(this._clampDate(date), 0));
    if (view === this.viewDate || !parseISODate(view)) return;
    this.viewDate = view;
    this._days.scrollTop = 0;
    this.dispatchEvent(new CustomEvent<HYCalendarViewChangeDetail>('view-change', { detail: { date: view }, bubbles: true, composed: true }));
  }
  private _clampDate(date: Date): Date {
    const range = this.validRange;
    if (!range) return date;
    const day = toISODate(date);
    return day < range[0] ? parseISODate(range[0])! : day > range[1] ? parseISODate(range[1])! : date;
  }
  private _available(date: string): boolean {
    const range = this.validRange;
    return (!range || date >= range[0] && date <= range[1]) && !this._disabledDate?.(date);
  }
  private _availableMonth(date: Date): boolean {
    const range = this.validRange;
    const month = toISODate(date).slice(0, 7);
    return !range || month >= range[0].slice(0, 7) && month <= range[1].slice(0, 7);
  }
  private _changeMode(mode: HYCalendarMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.dispatchEvent(new CustomEvent<HYCalendarModeChangeDetail>('mode-change', { detail: { mode }, bubbles: true, composed: true }));
  }
  private _renderYear(view: Date, locale: string | undefined): void {
    const months = new Intl.DateTimeFormat(locale, { month: 'long' });
    const year = view.getFullYear();
    const active = this.shadowRoot?.activeElement as HTMLElement | null;
    const selected = this._selection;
    const activeMonth = active?.dataset.month === undefined ? null : Number(active.dataset.month);
    const availableMonths: HTMLButtonElement[] = [];
    const rows = Array.from({ length: 4 }, () => {
      const row = document.createElement('div'); row.className = 'row months'; row.setAttribute('role', 'row'); return row;
    });
    for (let month = 0; month < 12; month++) {
      const date = addMonths(view, month - view.getMonth());
      const button = document.createElement('button');
      button.type = 'button'; button.part.add('month'); button.dataset.month = String(month);
      button.disabled = this.disabled || !this._availableMonth(date);
      button.textContent = months.format(date); button.setAttribute('role', 'gridcell');
      const yearMonth = toISODate(date).slice(0, 7);
      const chosen = this.range && selected.length === 2
        ? yearMonth >= selected[0]!.slice(0, 7) && yearMonth <= selected[1]!.slice(0, 7)
        : selected.some(day => day.startsWith(yearMonth));
      button.setAttribute('aria-selected', String(chosen));
      button.tabIndex = -1;
      if (!button.disabled) availableMonths.push(button);
      button.addEventListener('click', () => {
        this._navigate(date);
        this._changeMode('month');
        this._focusDay(this.value.startsWith(toISODate(date).slice(0, 7)) ? this.value : toISODate(date));
      });
      button.addEventListener('keydown', event => {
        const sign = this.matches(':dir(rtl)') ? -1 : 1;
        const offsets: Record<string, number> = { ArrowLeft: -sign, ArrowRight: sign, ArrowUp: -3, ArrowDown: 3 };
        const offset = offsets[event.key] ?? 0;
        const candidates = [...this._days.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')].map(button => Number(button.dataset.month));
        const target = event.key === 'Home' ? candidates[0] ?? month : event.key === 'End' ? candidates.at(-1) ?? month
          : offset < 0 ? candidates.filter(index => index <= month + offset).at(-1) ?? month : offset > 0 ? candidates.find(index => index >= month + offset) ?? month : month;
        if (target === month || target < 0 || target > 11) return;
        event.preventDefault(); button.tabIndex = -1;
        const next = this._days.querySelector<HTMLButtonElement>(`[data-month="${target}"]`);
        if (next) { next.tabIndex = 0; next.focus(); }
      });
      rows[Math.floor(month / 3)]!.append(button);
    }
    this._days.replaceChildren(...rows);
    const preferred = activeMonth ?? view.getMonth();
    const nearest = availableMonths.reduce<HTMLButtonElement | null>((best, month) =>
      !best || Math.abs(Number(month.dataset.month) - preferred) < Math.abs(Number(best.dataset.month) - preferred) ? month : best, null);
    if (nearest) nearest.tabIndex = 0;
    if (activeMonth !== null) (nearest ?? this._modeToggle).focus({ preventScroll: true });
    this._heading.textContent = new Intl.NumberFormat(locale, { useGrouping: false }).format(year);
    this._days.setAttribute('aria-label', this.getAttribute('aria-label') ?? this._heading.textContent);
  }
  private _moveFocus(event: KeyboardEvent, date: Date): void {
    const horizontal = this.matches(':dir(rtl)') ? -1 : 1;
    const offsets: Record<string, number> = { ArrowLeft: -horizontal, ArrowRight: horizontal, ArrowUp: -7, ArrowDown: 7 };
    const offset = offsets[event.key];
    let target = offset ? addDays(date, offset)
      : event.key === 'PageUp' ? addCalendarMonths(date, -1) : event.key === 'PageDown' ? addCalendarMonths(date, 1) : null;
    if (!target) return;
    event.preventDefault();
    const direction = target < date ? -1 : 1;
    for (let count = 0; count < 366; count++) {
      const value = toISODate(target);
      if (!parseISODate(value)) return;
      if (this._available(value)) {
        if (!this._dayButton(value)) this._navigate(target);
        this._focusDay(value);
        return;
      }
      target = addDays(target, direction);
    }
  }
  private _dayButton(day: string): HTMLButtonElement | undefined {
    return [...this._days.querySelectorAll<HTMLButtonElement>('button[data-date]:not(:disabled)')]
      .find(button => button.dataset.date === day);
  }
  private _focusDay(day: string): void {
    const target = [...this._days.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const focused = target.find(button => button.dataset.date === day) ?? target.find(button => !button.hasAttribute('data-outside')) ?? target[0];
    for (const button of target) button.tabIndex = button === focused ? 0 : -1;
    focused?.focus({ preventScroll: true });
    if (this.months > 1 && focused) {
      const bounds = this._days.getBoundingClientRect();
      const button = focused.getBoundingClientRect();
      if (button.top < bounds.top) this._days.scrollTop += button.top - bounds.top;
      if (button.bottom > bounds.bottom) this._days.scrollTop += button.bottom - bounds.bottom;
    }
  }
  protected renderValue(): void {
    const view = this._view;
    const selection = this._selection;
    const active = (this.shadowRoot?.activeElement as HTMLElement | null)?.dataset.date;
    const today = toISODate(new Date());
    const locale = hyLocale(this) ?? (this.ownerDocument.documentElement.lang || undefined);
    const monthFormat = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
    const monthLabel = monthFormat.format(view);
    const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    const yearly = this.mode === 'year';
    this._heading.textContent = monthLabel;
    this._days.setAttribute('aria-label', this.getAttribute('aria-label') ?? monthLabel);
    this.anchor.setAttribute('aria-label', hyText(this, yearly ? 'Previous year' : 'Previous month'));
    this._next.setAttribute('aria-label', hyText(this, yearly ? 'Next year' : 'Next month'));
    this._today.textContent = hyText(this, 'Today');
    this._modeToggle.textContent = hyText(this, yearly ? 'Month view' : 'Year view');
    this.anchor.disabled = this._next.disabled = this._today.disabled = this._modeToggle.disabled = this.disabled;
    const range = this.validRange;
    if (range) {
      const precision = yearly ? 4 : 7;
      const current = toISODate(view).slice(0, precision);
      this.anchor.disabled ||= current <= range[0].slice(0, precision);
      this._next.disabled ||= current >= range[1].slice(0, precision);
      this._today.disabled ||= today < range[0] || today > range[1];
    }
    this._weekdays.hidden = yearly;
    this.toggleAttribute('data-multi-month', !yearly && this.months > 1);
    this._days.setAttribute('aria-multiselectable', String(this.range || this.multiple));
    const invalid = selection.some(day => !this._available(day)) || this.range && selection.length === 1;
    if (this.range || this.multiple) {
      const data = new FormData();
      const values = invalid ? [] : [...selection];
      const error = invalid ? hyText(this, 'Enter an available date.') : '';
      selectionEntries.set(this, { values, ...(error && { error }) });
      if (this.name) for (const day of values) data.append(this.name, day);
      this.syncValue(data, !selection.length, error);
    } else {
      selectionEntries.delete(this);
      this.syncValue(selection[0] ?? '', !selection.length, invalid ? hyText(this, 'Enter an available date.') : '');
    }
    if (yearly) { this._renderYear(view, locale); return; }
    const dates = calendarDays(view, this.weekStart);
    this._weekdays.replaceChildren(...dates.slice(0, 7).map(date => {
      const label = document.createElement('span'); label.part.add('weekday'); label.textContent = weekday.format(date); return label;
    }));
    if (this.showWeek) {
      const week = document.createElement('span'); week.part.add('weekday'); week.textContent = hyText(this, 'Week');
      this._weekdays.prepend(week);
    }
    const continuous = this.months > 1;
    const children: HTMLElement[] = [];
    for (let offset = 0; offset < this.months; offset++) {
      const month = addMonths(view, offset);
      if (!this._availableMonth(month) || !parseISODate(toISODate(month))) break;
      if (continuous) {
        const heading = document.createElement('div'); heading.part.add('month-heading'); heading.setAttribute('role', 'presentation');
        heading.textContent = monthFormat.format(month);
        children.push(heading);
      }
      children.push(...this._renderMonth(month, selection, today, fullDate, continuous));
    }
    const scrollTop = this._days.scrollTop;
    this._days.replaceChildren(...children);
    this._days.scrollTop = scrollTop;
    if (active) this._focusDay(active);
    else {
      const choices = [...this._days.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
      const preferred = choices.find(button => button.getAttribute('aria-selected') === 'true' && !button.hasAttribute('data-outside'))
        ?? choices.find(button => !button.hasAttribute('data-outside')) ?? choices[0];
      if (preferred) preferred.tabIndex = 0;
    }
  }

  private _renderMonth(view: Date, selection: readonly string[], today: string, fullDate: Intl.DateTimeFormat, continuous: boolean): HTMLElement[] {
    const dates = calendarDays(view, this.weekStart);
    const rows = Array.from({ length: 6 }, () => {
      const row = document.createElement('div'); row.className = 'row'; row.setAttribute('role', 'row'); return row;
    });
    if (this.showWeek) rows.forEach((row, index) => {
      const first = dates[index * 7]!;
      const thursday = addDays(first, (4 - first.getDay() + 7) % 7);
      const week = document.createElement('span'); week.part.add('week-number'); week.setAttribute('role', 'rowheader');
      week.textContent = toISOWeek(thursday).slice(-2);
      row.append(week);
    });
    dates.forEach((date, index) => {
      const day = toISODate(date);
      const outside = date.getMonth() !== view.getMonth();
      if (continuous && outside) {
        const spacer = document.createElement('span'); spacer.setAttribute('aria-hidden', 'true');
        rows[Math.floor(index / 7)]!.append(spacer); return;
      }
      const selected = this.range && selection.length === 2 ? day >= selection[0]! && day <= selection[1]! : selection.includes(day);
      const cell: HYCalendarCell = { date: day, selected, today: day === today, outside };
      const button = document.createElement('button');
      button.type = 'button'; button.part.add('day'); button.dataset.date = day; button.tabIndex = -1;
      button.setAttribute('role', 'gridcell'); button.setAttribute('aria-label', fullDate.format(date)); button.setAttribute('aria-selected', String(cell.selected));
      button.toggleAttribute('data-outside', cell.outside);
      if (cell.today) button.setAttribute('aria-current', 'date');
      button.disabled = this.disabled || !this._available(day);
      const content = this._renderCell?.(cell);
      button.append(String(date.getDate()));
      if (content != null) button.append(content);
      button.addEventListener('click', () => {
        if (!continuous) this._navigate(date);
        this._choose(day);
        this._focusDay(day);
      });
      button.addEventListener('keydown', event => this._moveFocus(event, date));
      rows[Math.floor(index / 7)]!.append(button);
    });
    return continuous ? rows.filter(row => row.querySelector('button')) : rows;
  }
}

export function defineCalendarComponents(): void {
  if (!customElements.get('hy-calendar')) customElements.define('hy-calendar', HYCalendar);
}
