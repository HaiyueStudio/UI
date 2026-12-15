import { HYBarPlaceholder, pageURL } from './internal/mobile-navigation.js';
import { HYSelectionController } from './core/selection.js';
import type { HYOption, HYSelectionEvent } from './core/types.js';
import { boundedMilliseconds, finiteNumber } from './internal/numbers.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYTabBarItem extends HYOption {
  readonly badge?: string;
  readonly dot?: boolean;
  readonly href?: string;
  readonly replace?: boolean;
}

export interface HYTabBarChangeDetail {
  readonly value: string;
  readonly previousValue: string;
}

/** Bottom navigation with optional guarded page links and a fixed or inline layout. */
export class HYTabBar extends HTMLElement {
  private readonly _navigation = document.createElement('nav');
  private readonly _indicator = document.createElement('span');
  private _items: HYTabBarItem[] = [];
  private _selection: HYSelectionController | undefined;
  private _revision = 0;
  private _guard: ((detail: HYTabBarChangeDetail) => boolean | Promise<boolean>) | null = null;
  get beforeChange() { return this._guard; }
  set beforeChange(value: ((detail: HYTabBarChangeDetail) => boolean | Promise<boolean>) | null) {
    this._revision++;
    this._guard = value;
  }

  private readonly _onSelection = (event: HYSelectionEvent): void => {
    if (event.type === 'valueChange') void this._change(event.value);
  };

  private async _change(value: string): Promise<void> {
    const revision = ++this._revision;
    const detail = { value, previousValue: this.value };
    if (!this.dispatchEvent(new CustomEvent('before-change', { detail: { ...detail }, bubbles: true, composed: true, cancelable: true }))) return;
    if (revision !== this._revision) return;
    try {
      if (this._guard && !await this._guard({ ...detail })) return;
    } catch (error) {
      if (revision === this._revision) this.dispatchEvent(new CustomEvent('change-error', { detail: { ...detail, error }, bubbles: true, composed: true }));
      return;
    }
    const item = this._items.find(option => option.value === value);
    if (revision !== this._revision || !this.isConnected || this.disabled || !item || item.disabled) return;
    this.value = value;
    const current = this._revision;
    this.dispatchEvent(new CustomEvent('value-change', { detail, bubbles: true, composed: true }));
    if (current !== this._revision || !this.isConnected || !this.hasAttribute('route')) return;
    const url = pageURL(this, item.href);
    if (!url || !this.dispatchEvent(new CustomEvent('navigate', { detail: { value, url }, cancelable: true, bubbles: true, composed: true }))) return;
    if (current !== this._revision || !this.isConnected) return;
    const location = this.ownerDocument.defaultView?.location;
    if (item.replace) location?.replace(url);
    else location?.assign(url);
  }

  private readonly _placeholder: HYBarPlaceholder;
  get fixed(): boolean { return this.hasAttribute('fixed'); }
  set fixed(value: boolean) { this.toggleAttribute('fixed', value); }
  get placeholder(): boolean { return this.hasAttribute('placeholder'); }
  set placeholder(value: boolean) { this.toggleAttribute('placeholder', value); }

  static get observedAttributes(): string[] {
    return ['fixed', 'placeholder', 'route', 'value', 'aria-label', 'disabled', 'indicator-width', 'indicator-height', 'indicator-color', 'indicator-duration'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; color: var(--hy-tab-bar-inactive-color, var(--hy-secondary-text-color, #a9add4)); background: var(--hy-tab-bar-bg-color, var(--hy-surface-elevated-color, #181a40)); font: var(--hy-font-size-sm, 12px)/1.3 var(--hy-font-family, system-ui, sans-serif); }
      :host([fixed][placeholder]) { block-size: var(--_reserved, 0px); }
      :host([fixed]) nav { position: fixed; inset-inline: 0; inset-block-end: var(--hy-tab-bar-offset, 0px); z-index: var(--hy-tab-bar-z-index, 1); background: inherit; }
      :host([sticky]:not([fixed])) { position: sticky; inset-block-end: var(--hy-tab-bar-offset, 0px); z-index: var(--hy-tab-bar-z-index, 1); }
      :host([border="false"]) nav::before { display: none; }
      :host([layout="horizontal"]) button.with-icon { display: flex; align-items: center; justify-content: center; gap: 6px; }
      :host([layout="icon"]) button.with-icon .label { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; }
      nav { display: flex; position: relative; --_thickness: var(--_line-height, var(--hy-tab-bar-indicator-height, 3px)); }
      nav::before, .indicator { position: absolute; inset-block-start: 0; pointer-events: none; }
      nav::before { content: ""; inset-inline: 0; block-size: 1px; background: var(--hy-border-color, #343765); }
      :host([indicator][indicator-position="bottom"]) nav::before, :host([indicator][indicator-position="bottom"]) .indicator { inset-block-start: auto; inset-block-end: var(--_safe, 0px); }
      .indicator {
        --_width: min(var(--_line-width, var(--hy-tab-bar-indicator-width, 28px)), var(--_item-width));
        inset-inline-start: calc(var(--_center) - var(--_width) / 2);
        inline-size: var(--_width);
        block-size: var(--_thickness);
        border-radius: var(--hy-tab-bar-indicator-radius, 999px);
        background-color: var(--_line-color, var(--hy-tab-bar-indicator-color, var(--hy-tab-bar-active-color, var(--hy-accent-color, #8177f2))));
      }
      :host(:not([indicator])) .indicator { display: none; }
      @media (prefers-reduced-motion: no-preference) {
        :host(:not([indicator-animated="false"])) .indicator {
          transition: inset-inline-start var(--_duration, var(--hy-tab-bar-indicator-duration, 220ms)) cubic-bezier(.2, .7, .3, 1);
        }
      }
      :host([safe-area-bottom]) nav { --_safe: var(--hy-safe-area-bottom, env(safe-area-inset-bottom, 0px)); padding-block-end: var(--_safe); }
      button { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); flex: 1 1 0; min-inline-size: 0; align-content: center; justify-items: center; gap: 1px; min-block-size: var(--hy-tab-bar-height, var(--hy-mobile-target-size, 40px)); padding: 4px 2px; border: 0; color: inherit; background: transparent; font: inherit; cursor: pointer; }
      button.with-icon { min-block-size: var(--hy-tab-bar-height, var(--hy-mobile-target-size, 44px)); }
      :host([indicator]:not([indicator-position="bottom"])) button { padding-block-start: max(4px, calc(var(--_thickness) + 1px)); }
      :host([indicator][indicator-position="bottom"]) button { padding-block-end: max(4px, calc(var(--_thickness) + 1px)); }
      button[aria-current="page"] { color: var(--hy-tab-bar-active-color, var(--hy-accent-color, #8177f2)); font-weight: var(--hy-font-weight-semibold, 600); }
      button:disabled { opacity: .45; cursor: default; }
      button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
      .label { max-inline-size: 100%; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; }
      .icon { position: relative; display: grid; place-items: center; min-inline-size: 18px; min-block-size: 18px; }
      button:not(.with-icon) .icon { position: absolute; inset-inline-end: 18px; inset-block-start: 6px; min-inline-size: 0; min-block-size: 0; }
      .marker { position: absolute; box-sizing: border-box; inset-block-start: -1px; inset-inline-start: 80%; min-inline-size: 14px; padding-inline: 3px; border-radius: 999px; color: var(--hy-selected-text-color, #fff); background: var(--hy-danger-color, #bc324c); font-size: var(--hy-font-size-xs, 10px); font-weight: 600; white-space: nowrap; }
      .dot { min-inline-size: 7px; block-size: 7px; padding: 0; }
    `;
    this._navigation.part.add('navigation');
    this._navigation.addEventListener('keydown', this._handleKey);
    this._indicator.className = 'indicator';
    this._indicator.part.add('indicator');
    this._indicator.setAttribute('aria-hidden', 'true');
    root.append(style, this._navigation);
    this._placeholder = new HYBarPlaceholder(this, root.querySelector('nav')!);
  }

  connectedCallback(): void {
    this._placeholder.sync();
    upgradeProperties(this, 'beforeChange', 'fixed', 'placeholder', 'items', 'value', 'disabled', 'indicator', 'indicatorPosition', 'indicatorWidth',
      'indicatorHeight', 'indicatorColor', 'indicatorAnimated', 'indicatorDuration');
    this._sync();
  }
  disconnectedCallback(): void { this._placeholder.sync(); this._revision++; }
  attributeChangedCallback(name: string, _old: string | null, next: string | null): void {
    if (name === 'value' || name === 'disabled' || name === 'route') this._revision++;
    const style = this._navigation.style;
    switch (name) {
      case 'fixed': case 'placeholder': this._placeholder.sync(); break;
      case 'indicator-width': style.setProperty('--_line-width', next ? this.indicatorWidth + 'px' : ''); break;
      case 'indicator-height': style.setProperty('--_line-height', next ? this.indicatorHeight + 'px' : ''); break;
      case 'indicator-color': style.setProperty('--_line-color', this.indicatorColor); break;
      case 'indicator-duration': style.setProperty('--_duration', next ? this.indicatorDuration + 'ms' : ''); break;
      default: this._sync();
    }
  }

  get indicator(): boolean { return this.hasAttribute('indicator'); }
  set indicator(value: boolean) { this.toggleAttribute('indicator', value); }
  get indicatorPosition(): 'top' | 'bottom' { return this.getAttribute('indicator-position') === 'bottom' ? 'bottom' : 'top'; }
  set indicatorPosition(value: 'top' | 'bottom') { this.setAttribute('indicator-position', value); }
  get indicatorWidth(): number { return Math.max(1, finiteNumber(this.getAttribute('indicator-width'), 28)); }
  set indicatorWidth(value: number) { this.setAttribute('indicator-width', String(value)); }
  get indicatorHeight(): number { return Math.min(8, Math.max(1, finiteNumber(this.getAttribute('indicator-height'), 3))); }
  set indicatorHeight(value: number) { this.setAttribute('indicator-height', String(value)); }
  get indicatorColor(): string {
    const color = this.getAttribute('indicator-color') ?? '';
    return CSS.supports('color', color) ? color : '';
  }
  set indicatorColor(value: string) { this.setAttribute('indicator-color', value); }
  get indicatorAnimated(): boolean { return this.getAttribute('indicator-animated') !== 'false'; }
  set indicatorAnimated(value: boolean) { this.setAttribute('indicator-animated', String(Boolean(value))); }
  get indicatorDuration(): number { return boundedMilliseconds(this.getAttribute('indicator-duration'), 220); }
  set indicatorDuration(value: number) { this.setAttribute('indicator-duration', String(value)); }

  get value(): string {
    const requested = this.getAttribute('value');
    return this._items.find(item => item.value === requested && !item.disabled)?.value ?? this._items.find(item => !item.disabled)?.value ?? '';
  }
  set value(value: string) { this.setAttribute('value', value); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', value); }
  get items(): readonly HYTabBarItem[] { return this._items.map(item => ({ ...item })); }
  set items(items: readonly HYTabBarItem[]) {
    this._revision++;
    const known = new Set<string>();
    const focused = (this.shadowRoot?.activeElement as HTMLButtonElement | null)?.value;
    this._items = items.filter(item => {
      if (!item.value || known.has(item.value)) return false;
      known.add(item.value);
      return true;
    }).map(item => ({ ...item }));
    this._navigation.replaceChildren(...this._items.map(item => this._button(item)), this._indicator);
    this._sync();
    if (focused) {
      const buttons = [...this._navigation.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
      (buttons.find(button => button.value === focused) ?? buttons.find(button => button.value === this.value))?.focus({ preventScroll: true });
    }
  }

  private _button(item: HYTabBarItem): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button'; button.value = item.value; button.part.add('item');
    const icon = document.createElement('span'); icon.className = 'icon'; icon.part.add('icon');
    const slot = document.createElement('slot'); slot.name = `icon-${item.value}`; slot.setAttribute('aria-hidden', 'true');
    slot.addEventListener('slotchange', () => button.classList.toggle('with-icon', slot.assignedNodes({ flatten: true }).length > 0));
    icon.append(slot);
    if (item.badge || item.dot) {
      const marker = document.createElement('span');
      marker.className = item.badge ? 'marker' : 'marker dot';
      marker.part.add('badge'); marker.textContent = item.badge ?? '';
      icon.append(marker);
    }
    const label = document.createElement('span'); label.className = 'label'; label.textContent = item.label;
    button.append(icon, label);
    button.addEventListener('click', event => {
      if (button.disabled) return;
      if (item.value === this.value) {
        this._revision++;
        this.dispatchEvent(new CustomEvent('reselect', { detail: { value: item.value }, bubbles: true, composed: true }));
      }
      else this._selection?.choose(item.value, event.detail === 0 ? 'keyboard' : 'pointer');
    });
    return button;
  }

  private _sync(): void {
    const label = this.getAttribute('aria-label');
    if (label) this._navigation.setAttribute('aria-label', label);
    else this._navigation.removeAttribute('aria-label');
    const value = this.value;
    // Equal flex shares keep the line centered through resizes and direction changes.
    const active = this._items.findIndex(item => item.value === value);
    this._indicator.hidden = active < 0;
    if (active >= 0) {
      const width = 100 / this._items.length;
      this._indicator.style.setProperty('--_item-width', width + '%');
      this._indicator.style.setProperty('--_center', (active + .5) * width + '%');
    }
    if (value) {
      const props = { value, options: this._items.map(({ value, label, disabled }) => ({ value, label, disabled: Boolean(disabled) })), disabled: this.disabled };
      if (this._selection) this._selection.update(props);
      else this._selection = new HYSelectionController('tab-bar', props, this._onSelection);
    } else {
      this._selection?.dispose();
      this._selection = undefined;
    }
    [...this._navigation.querySelectorAll('button')].forEach((button, index) => {
      button.disabled = this.disabled || Boolean(this._items[index]?.disabled);
      if (button.value === value) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }

  private _handleKey = (event: KeyboardEvent): void => {
    const buttons = [...this._navigation.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const direction = getComputedStyle(this).direction === 'rtl' ? -1 : 1;
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : event.key === 'ArrowRight' ? index + direction : event.key === 'ArrowLeft' ? index - direction : null;
    if (target === null) return;
    event.preventDefault();
    buttons[(target + buttons.length) % buttons.length]?.focus();
  };
}

export function defineTabBarComponents(): void {
  if (!customElements.get('hy-tab-bar')) customElements.define('hy-tab-bar', HYTabBar);
}
