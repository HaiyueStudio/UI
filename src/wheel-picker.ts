import { HYSelectionController } from './core/selection.js';
import type { HYOption, HYReason } from './core/types.js';
import { HYPointerDrag, dragViewportGeometry } from './internal/pointer-drag.js';
import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export type HYWheelPickerOption = HYOption;

export interface HYWheelPickerChangeDetail {
  readonly value: string;
  readonly previousValue: string;
  readonly option: HYWheelPickerOption;
}

/** A single wheel with native touch momentum and accessible single selection. */
export class HYWheelPicker extends HTMLElement {
  private readonly _viewport: HTMLElement;
  private readonly _list: HTMLElement;
  private readonly _drag = new HYPointerDrag();
  private readonly _resize = new ResizeObserver(() => this._resizeWheel());
  private _options: HYWheelPickerOption[] = [];
  private _selection: HYSelectionController | undefined;
  private _settleTimer = 0;
  private _rowHeight = 0;
  private _stopLocale: (() => void) | undefined;
  private _suppressClick = false;
  private _touching = false;

  static get observedAttributes(): string[] { return ['value', 'disabled', 'aria-label']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { --_row: var(--hy-wheel-picker-row-height, var(--hy-mobile-target-size, 44px)); display: block; color: var(--hy-secondary-text-color, #a9add4); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
        .wheel { position: relative; background: var(--hy-wheel-picker-bg-color, var(--hy-surface-elevated-color, #181a40)); }
        .viewport { position: relative; z-index: 1; block-size: calc(5 * var(--_row)); overflow-y: auto; overscroll-behavior-y: contain; scroll-snap-type: y mandatory; scrollbar-width: none; touch-action: pan-y; }
        .viewport::-webkit-scrollbar { display: none; }
        .viewport:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -2px; }
        .viewport[data-dragging] { scroll-snap-type: none; user-select: none; cursor: grabbing; }
        .viewport[aria-disabled="true"] { overflow: hidden; opacity: .55; }
        .options { box-sizing: content-box; padding-block: calc(2 * var(--_row)); }
        .option { box-sizing: border-box; display: grid; place-items: center; text-align: center; block-size: var(--_row); padding-inline: var(--hy-space-5, 10px); overflow: hidden; cursor: pointer; scroll-snap-align: center; }
        .option[aria-disabled="true"] { opacity: .5; cursor: default; scroll-snap-align: none; }
        .option[aria-selected="true"] { color: var(--hy-text-color, #eef0ff); font-weight: var(--hy-font-weight-semibold, 600); }
        .guide { position: absolute; inset-inline: var(--hy-space-2, 4px); inset-block-start: calc(2 * var(--_row)); block-size: var(--_row); box-sizing: border-box; border: 1px solid var(--hy-border-color, #343765); border-radius: var(--hy-radius-md, 6px); background: var(--hy-wheel-picker-selection-bg-color, var(--hy-hover-bg-color, #242752)); pointer-events: none; }
      </style>
      <div class="wheel" part="wheel">
        <div class="guide" part="guide" aria-hidden="true"></div>
        <div class="viewport" part="viewport" role="listbox" tabindex="0"><div class="options" part="options"></div></div>
      </div>`;
    this._viewport = root.querySelector('.viewport')!;
    this._list = root.querySelector('.options')!;
    this._viewport.addEventListener('keydown', this._keydown);
    this._viewport.addEventListener('pointerdown', this._begin);
    this._viewport.addEventListener('click', this._click);
    this._viewport.addEventListener('scroll', () => this._scheduleSettle(), { passive: true });
    this._viewport.addEventListener('scrollend', () => this._settle());
    this._viewport.addEventListener('touchstart', () => {
      this._touching = true;
      this._clearTimer();
    }, { passive: true });
    this._viewport.addEventListener('touchend', event => {
      if (event.targetTouches.length) return;
      this._touching = false;
      this._scheduleSettle();
    }, { passive: true });
    this._viewport.addEventListener('touchcancel', () => {
      this._touching = false;
      this._align();
    }, { passive: true });
  }

  connectedCallback(): void {
    upgradeProperties(this, 'options', 'value', 'disabled');
    this._stopLocale = watchLocale(this, () => this._label());
    this._resize.observe(this._viewport);
    this._sync();
  }

  disconnectedCallback(): void {
    this._drag.cancel(); this._resize.disconnect(); this._clearTimer(); this._rowHeight = 0; this._touching = false;
    this._stopLocale?.(); this._stopLocale = undefined;
  }

  attributeChangedCallback(): void { this._drag.cancel(); this._sync(); }

  get options(): readonly HYWheelPickerOption[] { return this._options.map(option => ({ ...option })); }
  set options(options: readonly HYWheelPickerOption[]) {
    this._drag.cancel();
    const known = new Set<string>();
    this._options = options.flatMap(({ value, label, disabled }) => {
      if (!value || known.has(value)) return [];
      known.add(value);
      return [{ value, label, disabled: Boolean(disabled) }];
    });
    this._list.replaceChildren(...this._options.map((option, index) => {
      const row = document.createElement('div');
      row.className = 'option'; row.id = `option-${index}`; row.part.add('option');
      row.setAttribute('role', 'option'); row.textContent = option.label;
      return row;
    }));
    this._sync();
  }

  get value(): string {
    const value = this.getAttribute('value');
    return this._options.find(option => option.value === value && !option.disabled)?.value
      ?? this._options.find(option => !option.disabled)?.value ?? '';
  }
  set value(value: string) { this.setAttribute('value', value); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }

  private _label(): void { this._viewport.setAttribute('aria-label', this.getAttribute('aria-label') ?? hyText(this, 'Wheel picker')); }

  private _sync(): void {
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
        this.value = event.value;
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
    if (!this._viewport.clientHeight) { this._rowHeight = 0; this._touching = false; return; }
    const height = this._measureRow();
    if (height !== this._rowHeight) {
      this._drag.cancel();
      this._align();
    }
  }

  private _align(): void {
    this._clearTimer();
    const height = this._measureRow();
    if (!height || !this._viewport.clientHeight) { this._rowHeight = 0; return; }
    this._rowHeight = height;
    const index = this._options.findIndex(option => option.value === this.value);
    this._viewport.scrollTop = Math.max(0, index) * height;
  }

  private _clearTimer(): void {
    this.ownerDocument.defaultView?.clearTimeout(this._settleTimer);
    this._settleTimer = 0;
  }

  private _scheduleSettle(): void {
    this._clearTimer();
    if (!this._touching && !this._viewport.hasAttribute('data-dragging') && !this.disabled) {
      this._settleTimer = this.ownerDocument.defaultView?.setTimeout(() => this._settle(), 150) ?? 0;
    }
  }

  private _choose(index: number, reason: HYReason): void {
    const option = this._options[index];
    if (!option || !this._selection?.choose(option.value, reason)) this._align();
  }

  private _settle(): void {
    this._clearTimer();
    if (!this._rowHeight || this._touching || this.disabled || !this._viewport.clientHeight || this._viewport.hasAttribute('data-dragging')) return;
    const position = this._viewport.scrollTop / this._rowHeight;
    let nearest = -1;
    for (const [index, option] of this._options.entries()) {
      if (!option.disabled && (nearest < 0 || Math.abs(index - position) < Math.abs(nearest - position))) nearest = index;
    }
    this._choose(nearest, 'pointer');
  }

  private _click = (event: MouseEvent): void => {
    if (this._suppressClick || this.disabled) return;
    const index = [...this._list.children].indexOf(event.target as Element);
    if (index >= 0 && !this._options[index]?.disabled) this._choose(index, 'pointer');
  };

  private _begin = (origin: PointerEvent): void => {
    this._suppressClick = false;
    if (origin.defaultPrevented || origin.pointerType === 'touch' || this.disabled || !this._selection) return;
    const offset = this._viewport.scrollTop;
    const { scaleY } = dragViewportGeometry(this._viewport);
    this._drag.start(origin, this._viewport, {
      start: () => {
        this._suppressClick = true; this._clearTimer(); this._viewport.setAttribute('data-dragging', ''); return true;
      },
      move: event => { this._viewport.scrollTop = offset + (origin.clientY - event.clientY) / scaleY; },
      end: (_event, cancelled) => {
        this._viewport.removeAttribute('data-dragging');
        if (cancelled) this._align();
        else this._settle();
      },
    }, 6);
  };

  private _keydown = (event: KeyboardEvent): void => {
    if (this.disabled || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const indexes = this._options.flatMap((option, index) => option.disabled ? [] : [index]);
    const current = indexes.indexOf(this._options.findIndex(option => option.value === this.value));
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
