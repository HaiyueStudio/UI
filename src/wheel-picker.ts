import { HYSelectionController } from './core/selection.js';
import type { HYOption, HYReason } from './core/types.js';
import { HYPointerDrag, dragViewportGeometry } from './internal/pointer-drag.js';
import { boundedMilliseconds, finiteNumber } from './internal/numbers.js';
import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYWheelPickerOption extends HYOption {
  readonly children?: readonly HYWheelPickerOption[];
}

function copyColumns(columns: readonly (readonly HYWheelPickerOption[])[]): HYWheelPickerOption[][] {
  if (typeof structuredClone === 'function') return structuredClone(columns.map(column => [...column]));
  // Preserve shared branches when copying the supported option tree on older WebViews.
  const copies = new Map<readonly HYWheelPickerOption[], HYWheelPickerOption[]>();
  function copy(items: readonly HYWheelPickerOption[]): HYWheelPickerOption[] {
    const existing = copies.get(items);
    if (existing) return existing;
    const result: HYWheelPickerOption[] = [];
    copies.set(items, result);
    for (const item of items) result.push(item.children ? { ...item, children: copy(item.children) } : { ...item });
    return result;
  }
  return columns.map(copy);
}

export interface HYWheelPickerFieldNames {
  readonly value?: string;
  readonly label?: string;
  readonly disabled?: string;
  readonly children?: string;
}

/** Return a fresh non-interactive node or plain text. Null falls back to the option label. */
export type HYWheelPickerOptionRenderer = (option: HYWheelPickerOption, index: number, column: number) => Node | string | null;

export interface HYWheelPickerValuesDetail {
  readonly values: readonly string[];
  readonly column: number;
}

export interface HYWheelPickerChangeDetail {
  readonly value: string;
  readonly previousValue: string;
  readonly option: HYWheelPickerOption;
}

/** A single wheel or a group of independent or cascading wheels. */
export class HYWheelPicker extends HTMLElement {
  private readonly _viewport: HTMLElement;
  private readonly _list: HTMLElement;
  private readonly _columnsView: HTMLElement;
  private readonly _toolbar: HTMLElement;
  private readonly _status: HTMLElement;
  private _columns: HYWheelPickerOption[][] = [];
  private _values: string[] = [];
  private _baseline: string[] = [];
  private readonly _drag = new HYPointerDrag();
  private readonly _resize = new ResizeObserver(() => this._resizeWheel());
  private _options: HYWheelPickerOption[] = [];
  private _optionRenderer: HYWheelPickerOptionRenderer | null = null;
  private _column = 0;
  private _columnOptions?: readonly HYWheelPickerOption[];
  private _renderRevision = 0;
  private _columnsRevision = 0;
  private _selection: HYSelectionController | undefined;
  private _settleTimer = 0;
  private _inertiaFrame = 0;
  private _rowHeight = 0;
  private _stopLocale: (() => void) | undefined;
  private _suppressClick = false;
  private readonly _touches = new Set<number>();
  private get _touching(): boolean { return this._touches.size > 0; }
  private _pressed = false;

  static get observedAttributes(): string[] {
    return ['value', 'disabled', 'aria-label', 'inertia', 'inertia-duration', 'visible-rows', 'readonly',
      'loading', 'loading-text', 'empty-text', 'show-toolbar', 'heading', 'confirm-label', 'cancel-label', 'three-dimensional'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { --_row: var(--hy-wheel-picker-row-height, var(--hy-mobile-target-size, 44px)); display: block; color: var(--hy-secondary-text-color, #a9add4); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
        .wheel { position: relative; background: var(--hy-wheel-picker-bg-color, var(--hy-surface-elevated-color, #181a40)); }
        [hidden] { display: none !important; }
        .columns, .toolbar { display: flex; align-items: center; }
        .columns > * { flex: 1; min-width: 0; }
        .toolbar { justify-content: space-between; gap: 6px; color: var(--hy-text-color, #eef0ff); }
        .toolbar strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .toolbar button { min-height: 44px; min-width: 44px; border: 0; background: transparent; font: inherit; color: inherit; cursor: pointer; }
        .toolbar button:last-child { color: var(--hy-accent-color, #8177f2); }
        .toolbar button:disabled { opacity: .5; cursor: default; }
        .status { display: grid; place-items: center; min-height: calc(var(--_rows) * var(--_row)); }
        .viewport { position: relative; z-index: 1; block-size: calc(var(--_rows) * var(--_row)); overflow-y: auto; overscroll-behavior-y: contain; scroll-snap-type: y mandatory; scrollbar-width: none; touch-action: pan-y; }
        .viewport::-webkit-scrollbar { display: none; }
        .viewport:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -2px; }
        .viewport[data-dragging] { scroll-snap-type: none; user-select: none; cursor: grabbing; }
        .viewport[data-custom] { touch-action: none; user-select: none; }
        .viewport[data-coasting] { scroll-snap-type: none; }
        .viewport[aria-disabled="true"] { overflow: hidden; opacity: .55; touch-action: pan-y; }
        .viewport[aria-readonly="true"] { overflow: hidden; touch-action: pan-y; }
        .options { box-sizing: content-box; padding-block: var(--_pad); }
        .option { box-sizing: border-box; display: grid; place-items: center; text-align: center; block-size: var(--_row); padding-inline: var(--hy-space-5, 10px); overflow: hidden; cursor: pointer; scroll-snap-align: center; }
        .option[aria-disabled="true"] { opacity: .5; cursor: default; scroll-snap-align: none; }
        .option[aria-selected="true"] { color: var(--hy-text-color, #eef0ff); font-weight: var(--hy-font-weight-semibold, 600); }
        .face { max-inline-size: 100%; pointer-events: none; }
        @media (prefers-reduced-motion: no-preference) {
          :host([three-dimensional]) .face {
            --_distance: calc(var(--_position, 0) - var(--_index));
            transform: perspective(calc(8 * var(--_row))) rotateX(clamp(-68deg, calc(var(--_distance) * 20deg), 68deg));
            opacity: clamp(.35, calc(1 - max(var(--_distance), -1 * var(--_distance)) * .16), 1);
          }
        }
        .guide { position: absolute; inset-inline: var(--hy-space-2, 4px); inset-block-start: var(--_pad); block-size: var(--_row); box-sizing: border-box; border: 1px solid var(--hy-border-color, #343765); border-radius: var(--hy-radius-md, 6px); background: var(--hy-wheel-picker-selection-bg-color, var(--hy-hover-bg-color, #242752)); pointer-events: none; }
      </style>
      <div class="toolbar" part="toolbar" hidden><button type="button" part="cancel"></button><strong></strong><button type="button" part="confirm"></button></div>
      <div class="status" part="status" role="status" hidden></div>
      <div class="columns" part="columns" hidden></div>
      <div class="wheel" part="wheel">
        <div class="guide" part="guide" aria-hidden="true"></div>
        <div class="viewport" part="viewport" role="listbox" tabindex="0"><div class="options" part="options"></div></div>
      </div>`;
    this._viewport = root.querySelector('.viewport')!;
    this._list = root.querySelector('.options')!;
    this._columnsView = root.querySelector('.columns')!;
    this._toolbar = root.querySelector('.toolbar')!;
    this._status = root.querySelector('.status')!;
    this._toolbar.querySelector('[part=cancel]')!.addEventListener('click', () => this.cancel());
    this._toolbar.querySelector('[part=confirm]')!.addEventListener('click', () => this.confirm());
    this._viewport.addEventListener('keydown', this._keydown);
    this._viewport.addEventListener('pointerdown', this._begin);
    this._viewport.addEventListener('wheel', () => this._stopInertia(), { passive: true });
    this._viewport.addEventListener('click', this._click);
    this._viewport.addEventListener('scroll', () => {
      this._updatePerspective();
      this._scheduleSettle();
    }, { passive: true });
    this._viewport.addEventListener('scrollend', () => this._settle());
    this._viewport.addEventListener('touchstart', event => {
      if (this._custom) return;
      // targetTouches excludes fingers on sibling rows. Track touches by column.
      if (event.changedTouches?.length) {
        for (const touch of Array.from(event.changedTouches)) this._touches.add(touch.identifier);
      } else this._touches.add(-1);
      this._clearTimer();
    }, { passive: true });
    const release = (event: TouchEvent) => {
      const cancelled = event.type === 'touchcancel';
      if (this._custom) { if (cancelled) this._drag.cancel(); return; }
      if (event.changedTouches?.length) {
        for (const touch of Array.from(event.changedTouches)) this._touches.delete(touch.identifier);
      } else if (!event.targetTouches?.length) this._touches.clear();
      if (this._touching) return;
      if (cancelled) this._align(); else this._scheduleSettle();
    };
    this._viewport.addEventListener('touchend', release, { passive: true });
    this._viewport.addEventListener('touchcancel', release, { passive: true });
  }

  connectedCallback(): void {
    upgradeProperties(this, 'threeDimensional', 'optionRenderer', 'options', 'value', 'disabled', 'inertia', 'inertiaDuration', 'visibleRows', 'readOnly', 'loading', 'showToolbar', 'columns', 'values');
    this._stopLocale = watchLocale(this, () => this._sync());
    this._resize.observe(this._viewport);
    this._sync();
  }

  disconnectedCallback(): void {
    this._drag.cancel(); this._stopInertia(); this._resize.disconnect(); this._clearTimer(); this._rowHeight = 0; this._touches.clear();
    this._stopLocale?.(); this._stopLocale = undefined;
  }

  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (before === after && name !== 'value') return;
    this._drag.cancel(); this._sync();
    if (name === 'value' && !this._selectionChange && !this._columns.length) this._baseline = this.values;
  }

  get threeDimensional(): boolean { return this.hasAttribute('three-dimensional'); }
  set threeDimensional(value: boolean) { this.toggleAttribute('three-dimensional', Boolean(value)); }
  get optionRenderer(): HYWheelPickerOptionRenderer | null { return this._optionRenderer; }
  set optionRenderer(renderer: HYWheelPickerOptionRenderer | null) {
    this._optionRenderer = typeof renderer === 'function' ? renderer : null;
    this._renderOptions();
    for (const child of this._columnsView.children) (child as HYWheelPicker).optionRenderer = this._optionRenderer;
  }

  /** Normalize custom data once, before replacing the live selection. Flat trees cascade automatically. */
  setData(rows: readonly object[], fields: HYWheelPickerFieldNames = {}): void {
    const { value = 'value', label = 'label', disabled = 'disabled', children = 'children' } = fields;
    const path = new Set<readonly unknown[]>();
    function normalize(items: unknown): HYWheelPickerOption[] {
      if (!Array.isArray(items) || path.has(items)) throw new TypeError('Expected an acyclic wheel option array');
      path.add(items);
      const mapped = items.map((entry: unknown) => {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new TypeError('Expected a wheel option object');
        const item = entry as Record<string, unknown>;
        const key = item[value];
        if ((typeof key !== 'string' || !key) && !Number.isFinite(key)) throw new TypeError('Expected a non-empty wheel value');
        const nested = item[children];
        return {
          value: String(key), label: String(item[label] ?? key), disabled: Boolean(item[disabled]),
          ...(nested == null ? {} : { children: normalize(nested) }),
        };
      });
      path.delete(items);
      return mapped;
    }
    if (Array.isArray(rows[0])) this.columns = rows.map(normalize);
    else {
      const options = normalize(rows);
      if (options.some(item => item.children?.length)) this.columns = [options];
      else this.options = options;
    }
  }

  get options(): readonly HYWheelPickerOption[] { return this._options.map(option => ({ ...option })); }
  set options(options: readonly HYWheelPickerOption[]) {
    this._drag.cancel();
    this._columnsRevision++;
    this._columns = []; this._columnsView.replaceChildren();
    const known = new Set<string>();
    this._options = options.flatMap(({ value, label, disabled }) => {
      if (!value || known.has(value)) return [];
      known.add(value);
      return [{ value, label, disabled: Boolean(disabled) }];
    });
    this._renderOptions();
    this._sync();
    this._baseline = this.values;
  }

  private _renderOptions(): void {
    const revision = ++this._renderRevision;
    const rows: HTMLElement[] = [];
    for (const [index, option] of this._options.entries()) {
      const row = this.ownerDocument.createElement('div');
      row.className = 'option'; row.id = `option-${index}`; row.part.add('option');
      row.setAttribute('role', 'option');
      row.setAttribute('aria-label', option.label);
      row.setAttribute('aria-disabled', String(Boolean(option.disabled)));
      // Keep the hit target and snap geometry flat even when the visible face tilts.
      const face = this.ownerDocument.createElement('span');
      face.className = 'face'; face.part.add('option-content');
      face.style.setProperty('--_index', String(index));
      face.inert = true;
      try {
        face.append(this._optionRenderer?.({ ...option }, index, this._column) ?? option.label);
      } catch (error) {
        if (revision !== this._renderRevision) return;
        face.textContent = option.label;
        const detail = { error, index, column: this._column, value: option.value };
        this.dispatchEvent(new CustomEvent('option-render-error', { detail, bubbles: true, composed: true }));
      }
      // The renderer or its error listener may have synchronously installed a new tree.
      if (revision !== this._renderRevision) return;
      row.append(face);
      rows.push(row);
    }
    // Renderers can change the selection without replacing the option tree.
    const selected = this.value;
    rows.forEach((row, index) => row.setAttribute('aria-selected', String(this._options[index]!.value === selected)));
    // The old rows no longer bubble touchend to the viewport after replacement.
    this._touches.clear();
    this._list.replaceChildren(...rows);
  }

  get columns(): readonly (readonly HYWheelPickerOption[])[] { return copyColumns(this._columns); }
  set columns(columns: readonly (readonly HYWheelPickerOption[])[]) {
    this._drag.cancel();
    this._columns = copyColumns(columns);
    this._columnsRevision++;
    if (!this._columns.length) this._columnsView.replaceChildren();
    this._sync();
    this._baseline = this.values;
  }
  get values(): string[] { return this._columns.length ? [...this._values] : this.value ? [this.value] : []; }
  set values(values: readonly string[]) {
    this._values = [...values];
    if (this._columns.length) this._syncColumns();
    else this.value = values[0] ?? '';
    this._baseline = this.values;
  }
  get visibleRows(): number { return Math.max(3, Math.min(11, Math.floor(finiteNumber(this.getAttribute('visible-rows'), 5) / 2) * 2 + 1)); }
  set visibleRows(value: number) { this.setAttribute('visible-rows', String(value)); }
  get readOnly(): boolean { return this.hasAttribute('readonly'); }
  set readOnly(value: boolean) { this.toggleAttribute('readonly', value); }
  get loading(): boolean { return this.hasAttribute('loading'); }
  set loading(value: boolean) { this.toggleAttribute('loading', value); }
  get showToolbar(): boolean { return this.hasAttribute('show-toolbar'); }
  set showToolbar(value: boolean) { this.toggleAttribute('show-toolbar', value); }
  private get _interacting(): boolean {
    if (this._columns.length) return [...this._columnsView.children].some(child => (child as HYWheelPicker)._interacting);
    return this._touching || this._pressed;
  }
  get canSettleSelection(): boolean { return !this.disabled && !this.loading && !this._interacting; }

  settleSelection(): boolean {
    // Preflight every column before settling any of them. A second finger may press Confirm.
    if (!this.canSettleSelection) return false;
    // Commit the visible row before taking the snapshot, even during momentum.
    if (this._columns.length) {
      for (const child of this._columnsView.children) (child as HYWheelPicker)._finishScroll();
    } else this._finishScroll();
    return this.canSettleSelection && this.values.length > 0 && !this.values.includes('');
  }

  confirm(): boolean {
    if (!this.settleSelection()) return false;
    const values = this.values;
    if (!this.dispatchEvent(new CustomEvent('confirm', { detail: { values: [...values] }, cancelable: true, bubbles: true, composed: true }))) return false;
    // A confirm listener can synchronously replace the data or selection.
    const current = this.values;
    if (current.length === values.length && current.every((value, i) => value === values[i])) this._baseline = values;
    return true;
  }
  cancel(): void {
    if (this.disabled) return;
    this.values = this._baseline;
    this.dispatchEvent(new CustomEvent('cancel', { detail: { values: this.values }, bubbles: true, composed: true }));
  }

  private _syncColumns(changed = -1): void {
    const revision = ++this._columnsRevision;
    const values: string[] = [];
    const seen = new Set<readonly HYWheelPickerOption[]>();
    let choices: readonly HYWheelPickerOption[] | undefined = this._columns[0];
    for (let i = 0; choices && !seen.has(choices); i++) {
      seen.add(choices);
      let wheel = this._columnsView.children[i] as HYWheelPicker | undefined;
      if (!wheel) {
        wheel = this.ownerDocument.createElement('hy-wheel-picker') as HYWheelPicker;
        wheel.part.add('column');
        wheel.addEventListener('value-change', event => {
          event.stopPropagation();
          if (this._columnsView.children[i] !== wheel || event.composedPath()[0] !== wheel || this.loading) return;
          this._values[i] = wheel!.value;
          this._syncColumns(i);
          const detail: HYWheelPickerValuesDetail = { values: this.values, column: i };
          this.dispatchEvent(new CustomEvent('values-change', { detail, bubbles: true, composed: true }));
        });
        this._columnsView.append(wheel);
      }
      if (changed < 0 || i > changed && changed >= this._columns.length - 1) {
        for (const attr of ['inertia', 'inertia-duration', 'visible-rows', 'readonly', 'disabled', 'empty-text', 'three-dimensional']) {
          const value = this.getAttribute(attr);
          if (value === null) wheel.removeAttribute(attr); else wheel.setAttribute(attr, value);
        }
        wheel.setAttribute('aria-label', (this.getAttribute('aria-label') || hyText(this, 'Wheel picker')) + ' ' + (i + 1));
        if (wheel._columnOptions !== choices) {
          wheel._column = i;
          wheel._columnOptions = choices;
          wheel._optionRenderer = this._optionRenderer;
          wheel.options = choices;
          if (revision !== this._columnsRevision) return;
        }
        wheel.value = this._values[i] ?? '';
      }
      const current = wheel.value;
      values.push(current);
      const children: readonly HYWheelPickerOption[] | undefined = choices.find(item => item.value === current)?.children;
      choices = this._columns[i + 1] ?? (children?.length ? children : undefined);
    }
    while (this._columnsView.children.length > values.length) this._columnsView.lastElementChild!.remove();
    this._values = values;
    this._syncToolbar();
  }

  private _syncToolbar(): void {
    this._toolbar.hidden = !this.showToolbar;
    if (!this.showToolbar) return;
    this._toolbar.querySelector('strong')!.textContent = this.getAttribute('heading') ?? '';
    const [cancel, confirm] = this._toolbar.querySelectorAll('button');
    cancel!.textContent = this.getAttribute('cancel-label') || hyText(this, 'Cancel');
    confirm!.textContent = this.getAttribute('confirm-label') || hyText(this, 'Confirm');
    cancel!.disabled = this.disabled;
    confirm!.disabled = this.disabled || this.loading || !this.values.length || this.values.includes('');
  }

  get value(): string {
    const value = this.getAttribute('value');
    return this._options.find(option => option.value === value && !option.disabled)?.value
      ?? this._options.find(option => !option.disabled)?.value ?? '';
  }
  set value(value: string) { this.setAttribute('value', value); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }
  get inertia(): boolean { return this.getAttribute('inertia') !== 'false'; }
  set inertia(value: boolean) { this.setAttribute('inertia', String(Boolean(value))); }
  get inertiaDuration(): number { return boundedMilliseconds(this.getAttribute('inertia-duration'), 320); }
  set inertiaDuration(value: number) { this.setAttribute('inertia-duration', String(value)); }

  // Leave unconfigured wheels on native touch physics and immediate mouse snapping.
  private get _custom(): boolean { return this.hasAttribute('inertia') || this.hasAttribute('inertia-duration'); }

  private _label(): void { this._viewport.setAttribute('aria-label', this.getAttribute('aria-label') ?? hyText(this, 'Wheel picker')); }
  private _selectionChange = false;

  private _sync(): void {
    const multi = this._columns.length > 0;
    this._status.hidden = !this.loading && (multi || this._options.length > 0);
    this._status.textContent = this._status.hidden ? '' : this.loading
      ? this.getAttribute('loading-text') || hyText(this, 'Loading…') : this.getAttribute('empty-text') || hyText(this, 'No options');
    this._columnsView.hidden = !multi || this.loading;
    this._viewport.parentElement!.hidden = multi || !this._status.hidden;
    this.style.setProperty('--_rows', String(this.visibleRows));
    this.style.setProperty('--_pad', 'calc(' + (this.visibleRows - 1) / 2 + ' * var(--_row))');
    this._viewport.setAttribute('aria-readonly', String(this.readOnly));
    if (multi) this._syncColumns(); else this._syncToolbar();
    this._viewport.toggleAttribute('data-custom', this._custom);
    if (this._custom) this._touches.clear();
    this._label();
    const value = this.value;
    const selected = this._options.findIndex(option => option.value === value);
    if (value) {
      const props = { value, options: this._options, disabled: this.disabled };
      if (this._selection) this._selection.update(props);
      else this._selection = new HYSelectionController('wheel-picker', props, event => {
        if (event.type !== 'valueChange') return;
        const option = this._options.find(item => item.value === event.value)!;
        const detail: HYWheelPickerChangeDetail = { value: event.value, previousValue: this.value, option: { ...option } };
        this._selectionChange = true;
        try { this.value = event.value; } finally { this._selectionChange = false; }
        this.dispatchEvent(new CustomEvent('value-change', { detail, bubbles: true, composed: true }));
      });
    } else {
      this._selection?.dispose(); this._selection = undefined;
    }
    this._viewport.setAttribute('aria-disabled', String(this.disabled || !value));
    this._viewport.tabIndex = this.disabled || !value ? -1 : 0;
    if (selected < 0) this._viewport.removeAttribute('aria-activedescendant');
    else this._viewport.setAttribute('aria-activedescendant', `option-${selected}`);
    [...this._list.children].forEach((node, index) => {
      node.setAttribute('aria-selected', String(index === selected));
      node.setAttribute('aria-disabled', String(Boolean(this._options[index]?.disabled)));
    });
    this._align();
  }

  private _measureRow(): number {
    const row = this._list.firstElementChild as HTMLElement | null;
    const height = row ? parseFloat(getComputedStyle(row).height) : 0;
    return Number.isFinite(height) ? height : 0;
  }

  private _resizeWheel(): void {
    if (!this._viewport.clientHeight) {
      this._drag.cancel(); this._stopInertia(); this._rowHeight = 0; this._touches.clear(); return;
    }
    const height = this._measureRow();
    if (height !== this._rowHeight) {
      this._drag.cancel();
      this._align();
    }
  }

  private _align(): void {
    this._stopInertia();
    this._clearTimer();
    const height = this._measureRow();
    if (!height || !this._viewport.clientHeight) { this._rowHeight = 0; return; }
    this._rowHeight = height;
    const selected = this.value;
    const index = this._options.findIndex(option => option.value === selected);
    this._viewport.scrollTop = Math.max(0, index) * height;
    this._updatePerspective();
  }

  private _updatePerspective(): void {
    if (!this.threeDimensional || !this._rowHeight) return;
    this._list.style.setProperty('--_position', String(this._viewport.scrollTop / this._rowHeight));
  }

  private _clearTimer(): void {
    this.ownerDocument.defaultView?.clearTimeout(this._settleTimer);
    this._settleTimer = 0;
  }

  private _scheduleSettle(): void {
    this._clearTimer();
    if (!this._inertiaFrame && !this._interacting && !this.disabled) {
      this._settleTimer = this.ownerDocument.defaultView?.setTimeout(() => this._settle(), 150) ?? 0;
    }
  }

  private _choose(index: number, reason: HYReason): void {
    if (this.readOnly || this.loading || this._columns.length) { this._align(); return; }
    const option = this._options[index];
    if (!option || !this._selection?.choose(option.value, reason)) this._align();
  }

  private _settle(): void {
    this._clearTimer();
    if (this._inertiaFrame || !this._rowHeight || this._interacting || this.disabled || !this._viewport.clientHeight) return;
    this._choose(this._nearest(this._viewport.scrollTop), 'pointer');
  }

  private _nearest(offset: number): number {
    const position = offset / this._rowHeight;
    let nearest = -1;
    for (const [index, option] of this._options.entries()) {
      if (!option.disabled && (nearest < 0 || Math.abs(index - position) < Math.abs(nearest - position))) nearest = index;
    }
    return nearest;
  }

  private _stopInertia(): void {
    if (!this._inertiaFrame) return;
    this.ownerDocument.defaultView?.cancelAnimationFrame(this._inertiaFrame);
    this._inertiaFrame = 0;
    this._viewport.removeAttribute('data-coasting');
  }

  private _finishScroll(): void {
    // A same-frame confirm may precede the first native scroll event.
    this._stopInertia();
    this._settle();
  }

  private _coast(from: number, velocity: number): void {
    const view = this.ownerDocument.defaultView!;
    const duration = this.inertiaDuration;
    if (!this._custom || !this.inertia || !duration || !this._rowHeight || Math.abs(velocity) < .1
      || view.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this._settle();
      return;
    }
    // Constant deceleration to zero, shortened when the wheel hits an end.
    const index = this._nearest(from + velocity * duration / 2);
    const distance = index * this._rowHeight - from;
    if (distance * velocity <= 0) { this._choose(index, 'pointer'); return; }
    const time = Math.min(duration, 2 * distance / velocity);
    // In an iframe the frame timestamp can lag behind the local performance clock.
    const start = view.performance.now();
    const tick = () => {
      const progress = (view.performance.now() - start) / time;
      if (progress >= 1) { this._choose(index, 'pointer'); return; }
      this._viewport.scrollTop = from + distance * progress * (2 - progress);
      this._inertiaFrame = view.requestAnimationFrame(tick);
    };
    this._viewport.setAttribute('data-coasting', '');
    this._inertiaFrame = view.requestAnimationFrame(tick);
  }

  private _chooseRow(row: EventTarget | undefined): void {
    const index = row instanceof Element ? [...this._list.children].indexOf(row) : -1;
    if (index >= 0 && !this._options[index]?.disabled) this._choose(index, 'pointer');
  }
  private _click = (event: MouseEvent): void => {
    if ((this._suppressClick && event.detail) || this.disabled || this._interacting) return;
    this._chooseRow(event.composedPath().find(node => node instanceof Element && node.parentElement === this._list));
  };

  private _begin = (origin: PointerEvent): void => {
    if (!this.isConnected || this._pressed || !origin.isPrimary) return;
    this._suppressClick = false;
    if (origin.defaultPrevented || (origin.pointerType === 'touch' && !this._custom) || this.disabled || this.readOnly || this.loading || !this._selection) return;
    const offset = this._viewport.scrollTop;
    const { scaleY } = dragViewportGeometry(this._viewport);
    const row = origin.composedPath().find(node => node instanceof Element && node.parentElement === this._list);
    let dragging = Boolean(this._inertiaFrame);
    let sample = origin;
    let last = origin;
    const move = (event: PointerEvent) => {
      if (!dragging) {
        if (Math.hypot(event.clientX - origin.clientX, event.clientY - origin.clientY) < 6) return;
        dragging = true;
        this._viewport.setAttribute('data-dragging', '');
      }
      if (event.timeStamp - sample.timeStamp > 100) sample = last;
      last = event;
      this._viewport.scrollTop = offset + (origin.clientY - event.clientY) / scaleY;
    };
    const started = this._drag.start(origin, this._viewport, {
      start: () => {
        // Reserve the gesture immediately. Its first threshold crossing may be on release.
        this._pressed = true;
        this._suppressClick = true;
        this._clearTimer();
        if (dragging) this._viewport.setAttribute('data-dragging', '');
        this._stopInertia();
        return true;
      },
      move,
      end: (event, cancelled) => {
        // A browser may coalesce the final movement into pointerup.
        this._pressed = false;
        if (!cancelled && (event.clientY !== last.clientY || !dragging)) move(event);
        if (!cancelled && !dragging) {
          // Capturing pointerdown can suppress the compatibility click on WebKit.
          this._chooseRow(row);
          return;
        }
        const from = this._viewport.scrollTop;
        this._viewport.removeAttribute('data-dragging');
        if (cancelled) this._align();
        else {
          const elapsed = Math.max(16, event.timeStamp - sample.timeStamp);
          const speed = event.timeStamp - last.timeStamp > 80 ? 0 : (sample.clientY - last.clientY) / scaleY / elapsed;
          this._coast(from, Math.max(-2, Math.min(2, speed)));
        }
      },
    });
    if (started && origin.pointerType === 'mouse') this._viewport.focus({ preventScroll: true });
  };

  private _keydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this._inertiaFrame) { event.preventDefault(); this._align(); return; }
    if (this.disabled || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const indexes = this._options.flatMap((option, index) => option.disabled ? [] : [index]);
    const selected = this.value;
    const current = indexes.indexOf(this._options.findIndex(option => option.value === selected));
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? indexes.length - 1
      : event.key === 'ArrowUp' ? current - 1 : event.key === 'ArrowDown' ? current + 1 : null;
    if (index === null) return;
    event.preventDefault();
    this._choose(indexes[Math.max(0, Math.min(indexes.length - 1, index))] ?? -1, 'keyboard');
  };
}

export function defineWheelPickerComponents(): void {
  if (!customElements.get('hy-wheel-picker')) customElements.define('hy-wheel-picker', HYWheelPicker);
}
