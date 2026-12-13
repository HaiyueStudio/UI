import { HYPointerDrag } from './internal/pointer-drag.js';
import { HYValueField } from './internal/value-field.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export type HYRangeHandle = 'single' | 'lower' | 'upper';
export type HYRangeValue = number | readonly [number, number];

export interface HYRangeChangeDetail {
  readonly value: HYRangeValue;
  readonly lowerValue: number;
  readonly upperValue: number;
  readonly handle: HYRangeHandle;
}

const DEFAULT_MIN = 0;
const DEFAULT_MAX = 100;
const DEFAULT_STEP = 1;

/** Accessible single-value or two-handle numeric range control. */
export class HYRange extends HTMLElement {
  static readonly formAssociated = true;
  private readonly _stage = document.createElement('div');
  private readonly _track = document.createElement('div');
  private readonly _lowerHandle = document.createElement('button');
  private readonly _upperHandle = document.createElement('button');
  private readonly _lowerBubble = document.createElement('span');
  private readonly _upperBubble = document.createElement('span');
  private readonly _marksElement = document.createElement('div');
  private _marks: Readonly<Record<number, string>> = {};
  private _formatter: ((value: number) => string) | null = null;
  private readonly _drag = new HYPointerDrag();
  private _dragSession: object | null = null;
  private _connected = false;
  private readonly _field = new HYValueField(this, this._upperHandle, () => this.range ? JSON.stringify(this.values) : String(this.value), state => {
    this._stopDrag();
    try { const value: unknown = JSON.parse(state); if (Array.isArray(value)) this.values = [Number(value[0]), Number(value[1])]; else this.value = Number(value); } catch { /* Ignore invalid restored state. */ }
    this._render();
  });

  static get observedAttributes(): string[] {
    return [
      'min', 'max', 'step', 'value', 'range', 'lower-value', 'upper-value',
      'disabled', 'show-value', 'aria-label', 'controlled', 'name', 'required', 'vertical',
    ];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host {
        display: inline-block;
        width: var(--hy-range-width, 280px);
        min-width: 120px;
        color: var(--hy-text-color, #e8effa);
        font: calc(var(--hy-font-size-xs, 10px) + 1px)/calc(var(--hy-line-height-snug, 1.4) - 0.1) var(--hy-font-family, system-ui, sans-serif);
        --_handle-size: var(--hy-range-handle-size, 18px);
        --_rail-height: var(--hy-range-rail-height, 5px);
      }
      :host([disabled]) { opacity: 0.5; }
      .stage {
        position: relative;
        height: max(var(--_handle-size), 22px);
        margin-inline: calc(var(--_handle-size) / 2);
        touch-action: none;
        user-select: none;
      }
      .rail,
      .track {
        position: absolute;
        top: 50%;
        right: 0;
        left: 0;
        height: var(--_rail-height);
        border-radius: var(--hy-range-rail-radius, var(--hy-radius-full, 999px));
        transform: translateY(-50%);
      }
      .rail {
        border: var(--hy-range-rail-border, 0);
        background: var(--hy-range-rail-color, var(--hy-border-strong-color, #354154));
        box-shadow: var(--hy-range-rail-shadow, none);
      }
      .track {
        right: auto;
        background: var(--hy-range-track-color, var(--hy-accent-color, #69bff4));
        box-shadow: var(--hy-range-track-shadow, 0 0 9px color-mix(in srgb, var(--hy-range-track-color, var(--hy-accent-color, #69bff4)) 24%, transparent));
      }
      .handle {
        position: absolute;
        z-index: 2;
        top: 50%;
        display: grid;
        width: var(--_handle-size);
        height: var(--_handle-size);
        padding: 0;
        border: var(--hy-range-handle-border-width, 2px) solid var(--hy-range-handle-border-color, var(--hy-accent-color, #69bff4));
        border-radius: var(--hy-range-handle-radius, 50%);
        place-items: center;
        outline: none;
        color: var(--hy-text-color, #e8effa);
        background: var(--hy-range-handle-color, var(--hy-surface-elevated-color, #171e2a));
        box-shadow: var(--hy-range-handle-shadow, 0 2px 8px var(--hy-shadow-color, rgba(0, 0, 0, 0.28)));
        cursor: grab;
        transform: translate(-50%, -50%);
        transition: border-color 120ms ease, box-shadow 120ms ease, transform 120ms ease;
        box-sizing: border-box;
      }
      .handle:hover:not(:disabled) {
        border-color: var(--hy-range-handle-hover-border-color, var(--hy-accent-strong-color, #88d8ff));
        transform: translate(-50%, -50%) scale(1.08);
      }
      .handle:focus-visible {
        box-shadow: var(--hy-range-handle-focus-shadow, 0 0 0 4px var(--hy-focus-ring-color, rgba(105, 191, 244, 0.24)));
      }
      .handle[data-active="true"] { z-index: 3; cursor: grabbing; }
      .handle:disabled { cursor: default; }
      :host(:not([range])) .lower { display: none; }
      .bubble {
        position: absolute;
        bottom: calc(100% + 8px);
        display: none;
        min-width: 24px;
        padding: calc(var(--hy-space-1, 2px) + 1px) var(--hy-space-3, 6px);
        border: 1px solid var(--hy-border-color, #303746);
        border-radius: var(--hy-radius-sm, 4px);
        pointer-events: none;
        color: var(--hy-text-color, #e8effa);
        background: var(--hy-surface-elevated-color, #171e2a);
        box-shadow: 0 4px 12px var(--hy-shadow-color, rgba(0, 0, 0, 0.22));
        font: var(--hy-font-size-xs, 10px)/var(--hy-line-height-compact, 1.2) var(--hy-font-family-mono, ui-monospace, monospace);
        white-space: nowrap;
      }
      :host([show-value]:not([show-value-on-drag])) .bubble,
      :host([show-value-on-drag]) .handle[data-active="true"] .bubble { display: block; }
      .marks { position: absolute; inset: 0; pointer-events: none; }
      .mark { position: absolute; top: 100%; left: var(--_mark); transform: translateX(-50%); white-space: nowrap; }
      .mark::before { content: ''; display: block; width: 1px; height: 4px; margin: auto; background: currentColor; }
      :host([vertical]) { width: max-content; min-width: 0; }
      :host([vertical]) .stage { width: max(var(--_handle-size), 22px); height: var(--hy-range-height, 180px); margin: calc(var(--_handle-size) / 2) 0; }
      :host([vertical]) .rail, :host([vertical]) .track { top: auto; right: auto; left: 50%; bottom: 0; height: 100%; width: var(--_rail-height); transform: translateX(-50%); }
      :host([vertical]) .track { bottom: var(--_lower); height: var(--_fill); }
      :host([vertical]) .handle { top: auto; left: 50%; bottom: var(--_position); transform: translate(-50%, 50%); }
      :host([vertical]) .bubble { bottom: auto; right: calc(100% + 8px); }
      :host([vertical]) .mark { top: auto; left: 100%; bottom: var(--_mark); transform: translateY(50%); display: flex; align-items: center; gap: 4px; }
      :host([vertical]) .mark::before { width: 4px; height: 1px; }
    `;

    this._stage.className = 'stage';
    this._stage.part.add('stage');
    // Own the entire rail, including contacts that did not start on a handle.
    this._stage.dataset.noPull = '';
    this._stage.dataset.noPanelDrag = '';
    this._stage.dataset.noSwipe = '';
    const rail = document.createElement('div');
    rail.className = 'rail';
    rail.part.add('rail');
    this._track.className = 'track';
    this._track.part.add('track');
    this._configureHandle(this._lowerHandle, this._lowerBubble, 'lower');
    this._configureHandle(this._upperHandle, this._upperBubble, 'upper');
    this._marksElement.className = 'marks'; this._marksElement.part.add('marks'); this._marksElement.setAttribute('aria-hidden', 'true');
    this._stage.append(rail, this._track, this._marksElement, this._lowerHandle, this._upperHandle);
    root.append(style, this._stage);
  }

  connectedCallback(): void {
    if (this._connected) return;
    this._connected = true;
    upgradeProperties(this, 'showValue', 'showValueOnDrag');
    this._stage.addEventListener('pointerdown', this._onPointerDown);
    this._stage.addEventListener('keydown', this._onKeyDown);
    this._render();
    this._renderMarks();
    this._field.connect();
  }

  disconnectedCallback(): void {
    if (!this._connected) return;
    this._connected = false;
    this._stage.removeEventListener('pointerdown', this._onPointerDown);
    this._stage.removeEventListener('keydown', this._onKeyDown);
    this._stopDrag();
  }

  attributeChangedCallback(name: string): void {
    this._render();
    if (name === 'min' || name === 'max') this._renderMarks();
  }

  get min(): number {
    const value = Number(this.getAttribute('min'));
    return Number.isFinite(value) ? value : DEFAULT_MIN;
  }
  set min(value: number) { this.setAttribute('min', String(finiteOr(value, DEFAULT_MIN))); }

  get max(): number {
    const value = Number(this.getAttribute('max') ?? Number.NaN);
    return Number.isFinite(value) && (value > this.min || (this.controlled && value === this.min)) ? value : Math.max(DEFAULT_MAX, this.min + DEFAULT_MAX);
  }
  set max(value: number) {
    const next = finiteOr(value, DEFAULT_MAX);
    this.setAttribute('max', String(next > this.min || (this.controlled && next === this.min) ? next : this.min + DEFAULT_MAX));
  }

  get step(): number {
    const value = Number(this.getAttribute('step'));
    return Number.isFinite(value) && value > 0 ? value : DEFAULT_STEP;
  }
  set step(value: number) {
    const next = finiteOr(value, DEFAULT_STEP);
    this.setAttribute('step', String(next > 0 ? next : DEFAULT_STEP));
  }

  get value(): number { return this._acceptedValue(Number(this.getAttribute('value') ?? this.min)); }
  set value(value: number) { this.setAttribute('value', String(this._acceptedValue(value))); }

  get controlled(): boolean { return this.hasAttribute('controlled'); }
  set controlled(value: boolean) { this.toggleAttribute('controlled', value); }

  private _acceptedValue(value: number): number {
    return this.controlled ? Math.max(this.min, Math.min(this.max, finiteOr(value, this.min))) : this._normalize(value);
  }

  get range(): boolean { return this.hasAttribute('range'); }
  set range(value: boolean) { this.toggleAttribute('range', Boolean(value)); }

  get lowerValue(): number {
    return Math.min(this._normalize(Number(this.getAttribute('lower-value') ?? this.min)), this.upperValue);
  }
  set lowerValue(value: number) {
    this.setAttribute('lower-value', String(Math.min(this._normalize(value), this.upperValue)));
  }

  get upperValue(): number {
    return Math.max(this._normalize(Number(this.getAttribute('upper-value') ?? this.max)), this._rawLowerValue());
  }
  set upperValue(value: number) {
    this.setAttribute('upper-value', String(Math.max(this._normalize(value), this.lowerValue)));
  }

  get values(): readonly [number, number] { return [this.lowerValue, this.upperValue]; }
  set values(value: readonly [number, number]) {
    const lower = this._normalize(Number(value[0]));
    const upper = this._normalize(Number(value[1] ?? this.max));
    this.setAttribute('lower-value', String(Math.min(lower, upper)));
    this.setAttribute('upper-value', String(Math.max(lower, upper)));
  }

  get form(): HTMLFormElement | null { return this._field.internals.form; }
  get validity(): ValidityState { return this._field.internals.validity; }
  get validationMessage(): string { return this._field.internals.validationMessage; }
  checkValidity(): boolean { return this._field.internals.checkValidity(); }
  reportValidity(): boolean { return this._field.internals.reportValidity(); }
  setCustomValidity(message: string): void { this._field.setError(message); this._render(); }
  formDisabledCallback(disabled: boolean): void {
    this._field.disabled = disabled;
    if (disabled) this._stopDrag();
    this._render();
  }
  formResetCallback(): void { this._field.reset(); this._render(); }
  formStateRestoreCallback(state: string | File | FormData | null): void { this._field.restore(state); }
  get disabled(): boolean { return this.hasAttribute('disabled') || this._field.disabled; }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }

  get showValue(): boolean { return this.hasAttribute('show-value'); }
  set showValue(value: boolean) { this.toggleAttribute('show-value', Boolean(value)); }
  /** Show only the active handle's value during a drag, overriding showValue. */
  get showValueOnDrag(): boolean { return this.hasAttribute('show-value-on-drag'); }
  set showValueOnDrag(value: boolean) { this.toggleAttribute('show-value-on-drag', Boolean(value)); }
  get vertical(): boolean { return this.hasAttribute('vertical'); }
  set vertical(value: boolean) { this.toggleAttribute('vertical', value); }
  get marks(): Readonly<Record<number, string>> { return { ...this._marks }; }
  set marks(value: Readonly<Record<number, string>>) { this._marks = { ...value }; this._renderMarks(); }
  get formatValue(): ((value: number) => string) | null { return this._formatter; }
  set formatValue(value: ((value: number) => string) | null) { this._formatter = value; this._render(); }

  private _renderMarks(): void {
    const marks = Object.entries(this._marks).flatMap(([key, text]) => {
      const value = Number(key);
      if (!Number.isFinite(value) || value < this.min || value > this.max) return [];
      const mark = document.createElement('span');
      mark.className = 'mark'; mark.part.add('mark'); mark.textContent = text;
      mark.style.setProperty('--_mark', `${this._toPercent(value)}%`);
      return [mark];
    });
    this._marksElement.replaceChildren(...marks);
  }

  override focus(options?: FocusOptions): void {
    this._upperHandle.focus(options);
  }

  private _configureHandle(button: HTMLButtonElement, bubble: HTMLElement, handle: 'lower' | 'upper'): void {
    button.className = `handle ${handle}`;
    button.type = 'button';
    button.dataset.handle = handle;
    button.part.add('handle', `handle-${handle}`);
    button.setAttribute('role', 'slider');
    bubble.className = 'bubble';
    bubble.setAttribute('aria-hidden', 'true');
    button.append(bubble);
  }

  private _render(): void {
    this._field.sync(this.range ? JSON.stringify(this.values) : String(this.value));
    const lower = this.range ? this.lowerValue : this.min;
    const upper = this.range ? this.upperValue : this.value;
    const lowerPercent = this._toPercent(lower);
    const upperPercent = this._toPercent(upper);
    this._lowerHandle.style.left = this.vertical ? '' : `${lowerPercent}%`;
    this._upperHandle.style.left = this.vertical ? '' : `${upperPercent}%`;
    this._track.style.left = this.vertical ? '' : `${lowerPercent}%`;
    this._track.style.width = this.vertical ? '' : `${Math.max(0, upperPercent - lowerPercent)}%`;
    this._lowerHandle.style.setProperty('--_position', `${lowerPercent}%`);
    this._upperHandle.style.setProperty('--_position', `${upperPercent}%`);
    this._track.style.setProperty('--_lower', `${lowerPercent}%`);
    this._track.style.setProperty('--_fill', `${Math.max(0, upperPercent - lowerPercent)}%`);
    this._lowerBubble.textContent = this._formatValue(lower);
    this._upperBubble.textContent = this._formatValue(upper);
    const label = this.getAttribute('aria-label');
    this._syncHandle(this._lowerHandle, lower, label ? `${label} minimum` : 'Lower value');
    this._syncHandle(this._upperHandle, upper, this._upperHandleLabel(label));
  }

  private _upperHandleLabel(label: string | null): string {
    if (!this.range) return label ?? 'Range value';
    return label ? `${label} maximum` : 'Upper value';
  }

  private _syncHandle(handle: HTMLButtonElement, value: number, fallbackLabel: string): void {
    handle.disabled = this.disabled;
    handle.setAttribute('aria-orientation', this.vertical ? 'vertical' : 'horizontal');
    handle.setAttribute('aria-valuemin', String(handle === this._upperHandle && this.range ? this.lowerValue : this.min));
    handle.setAttribute('aria-valuemax', String(handle === this._lowerHandle && this.range ? this.upperValue : this.max));
    handle.setAttribute('aria-valuenow', String(value));
    handle.setAttribute('aria-valuetext', this._formatValue(value));
    handle.setAttribute('aria-label', fallbackLabel);
  }

  private _onPointerDown = (event: PointerEvent): void => {
    if (this.disabled || this._dragSession || event.defaultPrevented) return;
    const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('.handle') : null;
    let last = this._valueFromPointer(event);
    const handle = this._resolvePointerHandle(target?.dataset.handle, last);
    const initial = this._serializedValue();
    const session = {};
    if (!this._drag.start(event, this._stage, {
      start: () => true,
      move: move => {
        last = this._valueFromPointer(move);
        this._commitValue(last, handle, true);
      },
      end: (up, cancelled) => {
        this._setActiveHandle(handle, false);
        if (this._dragSession !== session) return;
        if (!cancelled) {
          // Some browsers coalesce the last movement into pointerup.
          const final = this._valueFromPointer(up);
          if (final !== last) {
            const previous = this._serializedValue();
            this._commitValue(final, handle, false);
            if (previous !== this._serializedValue()) this._dispatchValueEvent('value-input', handle);
            if (this._dragSession !== session) return;
          }
        }
        this._dragSession = null;
        if (cancelled && this.controlled) this._dispatchValueEvent('value-cancel', handle);
        else if (initial !== this._serializedValue()) this._dispatchValueEvent('value-change', handle);
      },
    })) return;
    // Focus and value-input can synchronously reset, disable or unmount the control.
    this._dragSession = session;
    this._setActiveHandle(handle, true);
    (handle === 'lower' ? this._lowerHandle : this._upperHandle).focus();
    if (this._dragSession === session) {
      last = this._valueFromPointer(event);
      this._commitValue(last, handle, true);
    }
  };

  private _onKeyDown = (event: KeyboardEvent): void => {
    if (this.disabled || !(event.target instanceof HTMLButtonElement)) return;
    const handle = this._resolveKeyboardHandle(event.target.dataset.handle);
    const next = this._keyboardValue(event.key, this._valueForHandle(handle));
    if (next === null) return;
    event.preventDefault();
    this._stopDrag();
    this._commitValue(next, handle, true);
    this._dispatchValueEvent('value-change', handle);
  };

  private _resolvePointerHandle(rawHandle: string | undefined, pointerValue: number): HYRangeHandle {
    if (rawHandle === 'lower') return 'lower';
    if (rawHandle === 'upper') return this.range ? 'upper' : 'single';
    return this._nearestHandle(pointerValue);
  }

  private _resolveKeyboardHandle(rawHandle: string | undefined): HYRangeHandle {
    if (rawHandle === 'lower') return 'lower';
    return this.range ? 'upper' : 'single';
  }

  private _valueForHandle(handle: HYRangeHandle): number {
    if (handle === 'lower') return this.lowerValue;
    return this.range ? this.upperValue : this.value;
  }

  private _keyboardValue(key: string, current: number): number | null {
    if (key === 'ArrowLeft' || key === 'ArrowDown') return current - this.step;
    if (key === 'ArrowRight' || key === 'ArrowUp') return current + this.step;
    if (key === 'PageDown') return current - this.step * 10;
    if (key === 'PageUp') return current + this.step * 10;
    if (key === 'Home') return this.min;
    if (key === 'End') return this.max;
    return null;
  }

  private _commitValue(value: number, handle: HYRangeHandle, emit: boolean): void {
    const normalized = this._normalize(value);
    if (handle === 'lower') this.setAttribute('lower-value', String(Math.min(normalized, this.upperValue)));
    else if (handle === 'upper') this.setAttribute('upper-value', String(Math.max(normalized, this.lowerValue)));
    else this.setAttribute('value', String(normalized));
    if (emit) this._dispatchValueEvent('value-input', handle);
  }

  private _dispatchValueEvent(type: 'value-input' | 'value-change' | 'value-cancel', handle: HYRangeHandle): void {
    const lowerValue = this.range ? this.lowerValue : this.min;
    const upperValue = this.range ? this.upperValue : this.value;
    this.dispatchEvent(new CustomEvent<HYRangeChangeDetail>(type, {
      detail: {
        value: this.range ? [lowerValue, upperValue] : upperValue,
        lowerValue,
        upperValue,
        handle,
      },
      bubbles: true,
      composed: true,
    }));
  }

  private _nearestHandle(value: number): HYRangeHandle {
    if (!this.range) return 'single';
    return Math.abs(value - this.lowerValue) < Math.abs(value - this.upperValue) ? 'lower' : 'upper';
  }

  private _valueFromPointer(event: PointerEvent): number {
    const rect = this._stage.getBoundingClientRect();
    const percent = this.vertical
      ? rect.height > 0 ? (rect.bottom - event.clientY) / rect.height : 0
      : rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0;
    return this._normalize(this.min + Math.max(0, Math.min(1, percent)) * (this.max - this.min));
  }

  private _normalize(value: number): number {
    const finite = finiteOr(value, this.min);
    const clamped = Math.max(this.min, Math.min(this.max, finite));
    const stepped = this.min + Math.round((clamped - this.min) / this.step) * this.step;
    return Number(Math.max(this.min, Math.min(this.max, stepped)).toFixed(this._precision()));
  }

  private _precision(): number {
    return Math.min(12, Math.max(numberPrecision(this.min), numberPrecision(this.max), numberPrecision(this.step)));
  }

  private _rawLowerValue(): number {
    return this._normalize(Number(this.getAttribute('lower-value') ?? this.min));
  }

  private _toPercent(value: number): number {
    if (this.max === this.min) return 0;
    return this.max === this.min ? 0 : (value - this.min) / (this.max - this.min) * 100;
  }

  private _formatValue(value: number): string {
    return this._formatter ? String(this._formatter(value)) : value.toFixed(this._precision());
  }

  private _serializedValue(): string {
    return this.range ? `${this.lowerValue}:${this.upperValue}` : String(this.value);
  }

  private _setActiveHandle(handle: HYRangeHandle, active: boolean): void {
    this._lowerHandle.dataset.active = String(active && handle === 'lower');
    this._upperHandle.dataset.active = String(active && handle !== 'lower');
  }

  private _stopDrag(): void {
    this._dragSession = null;
    this._drag.cancel();
  }
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

function numberPrecision(value: number): number {
  const [coefficient = '', exponentText = '0'] = String(value).toLowerCase().split('e');
  const decimals = coefficient.includes('.') ? coefficient.length - coefficient.indexOf('.') - 1 : 0;
  return Math.max(0, decimals - Number(exponentText));
}

export function defineRangeComponents(): void {
  if (!customElements.get('hy-range')) customElements.define('hy-range', HYRange);
}
