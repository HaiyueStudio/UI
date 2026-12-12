import { HYSelectionController } from './core/selection.js';
import type { HYOption, HYSelectionEvent } from './core/types.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYTabBarItem extends HYOption {
  readonly badge?: string;
  readonly dot?: boolean;
}

export interface HYTabBarChangeDetail {
  readonly value: string;
  readonly previousValue: string;
}

/** Bottom page navigation. The application owns routing and bar placement. */
export class HYTabBar extends HTMLElement {
  private readonly _navigation = document.createElement('nav');
  private _items: HYTabBarItem[] = [];
  private _selection: HYSelectionController | undefined;
  private readonly _onSelection = (event: HYSelectionEvent): void => {
    if (event.type !== 'valueChange') return;
    const detail: HYTabBarChangeDetail = { value: event.value, previousValue: this.value };
    this.value = event.value;
    this.dispatchEvent(new CustomEvent('value-change', { detail, bubbles: true, composed: true }));
  };

  static get observedAttributes(): string[] { return ['value', 'aria-label', 'disabled']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; color: var(--hy-secondary-text-color, #a9add4); background: var(--hy-tab-bar-bg-color, var(--hy-surface-elevated-color, #181a40)); font: var(--hy-font-size-sm, 12px)/1.3 var(--hy-font-family, system-ui, sans-serif); }
      nav { display: flex; border-block-start: 1px solid var(--hy-border-color, #343765); }
      :host([safe-area-bottom]) nav { padding-block-end: env(safe-area-inset-bottom, 0px); }
      button { display: grid; flex: 1 1 0; min-inline-size: 0; align-content: center; justify-items: center; gap: var(--hy-space-2, 4px); min-block-size: max(52px, var(--hy-mobile-target-size, 44px)); padding: var(--hy-space-2, 4px); border: 0; color: inherit; background: transparent; font: inherit; cursor: pointer; }
      button[aria-current="page"] { color: var(--hy-tab-bar-active-color, var(--hy-accent-color, #8177f2)); font-weight: var(--hy-font-weight-semibold, 600); }
      button:disabled { opacity: .45; cursor: default; }
      button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
      .label { max-inline-size: 100%; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; }
      .icon { position: relative; display: grid; place-items: center; min-inline-size: 20px; min-block-size: 20px; }
      .marker { position: absolute; inset-block-start: -3px; inset-inline-start: 80%; min-inline-size: 14px; padding-inline: 3px; border-radius: 999px; color: var(--hy-selected-text-color, #fff); background: var(--hy-danger-color, #bc324c); font-size: var(--hy-font-size-xs, 10px); font-weight: 600; white-space: nowrap; }
      .dot { min-inline-size: 7px; block-size: 7px; padding: 0; }
    `;
    this._navigation.part.add('navigation');
    this._navigation.addEventListener('keydown', this._handleKey);
    root.append(style, this._navigation);
  }

  connectedCallback(): void { upgradeProperties(this, 'items', 'value', 'disabled'); this._sync(); }
  attributeChangedCallback(): void { this._sync(); }

  get value(): string {
    const requested = this.getAttribute('value');
    return this._items.find(item => item.value === requested)?.value ?? this._items.find(item => !item.disabled)?.value ?? '';
  }
  set value(value: string) { this.setAttribute('value', value); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', value); }
  get items(): readonly HYTabBarItem[] { return this._items.map(item => ({ ...item })); }
  set items(items: readonly HYTabBarItem[]) {
    const known = new Set<string>();
    const focused = (this.shadowRoot?.activeElement as HTMLButtonElement | null)?.value;
    this._items = items.filter(item => {
      if (!item.value || known.has(item.value)) return false;
      known.add(item.value);
      return true;
    }).map(item => ({ ...item }));
    this._navigation.replaceChildren(...this._items.map(item => this._button(item)));
    this._sync();
    if (focused) [...this._navigation.querySelectorAll('button')].find(button => button.value === focused)?.focus({ preventScroll: true });
  }

  private _button(item: HYTabBarItem): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button'; button.value = item.value; button.part.add('item');
    const icon = document.createElement('span'); icon.className = 'icon'; icon.part.add('icon');
    const slot = document.createElement('slot'); slot.name = `icon-${item.value}`; slot.setAttribute('aria-hidden', 'true');
    icon.append(slot);
    if (item.badge || item.dot) {
      const marker = document.createElement('span');
      marker.className = item.badge ? 'marker' : 'marker dot';
      marker.part.add('badge'); marker.textContent = item.badge ?? '';
      icon.append(marker);
    }
    const label = document.createElement('span'); label.className = 'label'; label.textContent = item.label;
    button.append(icon, label);
    button.addEventListener('click', event => this._selection?.choose(item.value, event.detail === 0 ? 'keyboard' : 'pointer'));
    return button;
  }

  private _sync(): void {
    const label = this.getAttribute('aria-label');
    if (label) this._navigation.setAttribute('aria-label', label);
    else this._navigation.removeAttribute('aria-label');
    const value = this.value;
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
