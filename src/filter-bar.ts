import { defineBottomPanelComponents, type HYBottomPanel } from './bottom-panel.js';
import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYFilterBarItem {
  /** Matches the slot name for this filter's editor. */
  readonly key: string;
  readonly label: string;
  readonly count?: number;
  readonly disabled?: boolean;
}
export interface HYFilterBarDetail { readonly key: string; }

export class HYFilterBar extends HTMLElement {
  private readonly _bar = document.createElement('div');
  private readonly _panel = document.createElement('hy-bottom-panel') as HYBottomPanel;
  private readonly _content = document.createElement('slot');
  private readonly _apply = document.createElement('button');
  private readonly _reset = document.createElement('button');
  private _items: readonly HYFilterBarItem[] = [];
  private _active: { key: string } | undefined;
  private _stopLocale: (() => void) | undefined;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; font: inherit; }
      :host([hidden]) { display: none; }
      .bar { display: flex; flex-wrap: wrap; gap: var(--hy-space-2, 4px); }
      .controls { display: flex; justify-content: end; gap: var(--hy-space-4, 8px); padding-inline: var(--hy-space-6, 12px); }
      button { font: inherit; color: var(--hy-text-color, #eef3ff); background: var(--hy-surface-color, #171d27);
        border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-radius-md, 6px); min-block-size: var(--hy-mobile-target-size, 44px);
        padding-inline: var(--hy-space-6, 12px); cursor: pointer; }
      button[aria-expanded="true"], button[data-count] { border-color: var(--hy-accent-color, #79a8ff); }
      button:disabled { opacity: .55; cursor: default; }
    `;
    this._bar.className = 'bar'; this._bar.part.add('bar'); this._bar.setAttribute('role', 'group');
    const actions = document.createElement('div');
    actions.className = 'controls'; actions.slot = 'footer';
    this._reset.type = this._apply.type = 'button';
    this._reset.part.add('reset'); this._apply.part.add('apply');
    actions.append(this._reset, this._apply);
    this._panel.setAttribute('initial-height', '320');
    this._panel.append(this._content, actions);
    root.append(style, this._bar, this._panel);
    this._reset.addEventListener('click', () => this._emit('filter-reset'));
    this._apply.addEventListener('click', () => {
      const session = this._active;
      if (session && this._emit('filter-apply', true) && this._active === session) this._panel.close('ok');
    });
    this._panel.addEventListener('modal-close', event => {
      if (event.target !== this._panel) return;
      const key = this._active?.key;
      this._active = undefined; this._syncButtons();
      if (key) this._emit('filter-close', false, key);
    });
  }

  connectedCallback(): void {
    upgradeProperties(this, 'items');
    this._stopLocale = watchLocale(this, () => this._render());
    this._render();
  }
  disconnectedCallback(): void {
    this._stopLocale?.(); this._stopLocale = undefined;
    this._active = undefined; this._panel.close();
  }

  get items(): readonly HYFilterBarItem[] { return this._items.map(item => ({ ...item })); }
  set items(value: readonly HYFilterBarItem[]) {
    const items = new Map<string, HYFilterBarItem>();
    for (const item of value) if (item.key && !items.has(item.key)) items.set(item.key, { ...item });
    this._items = [...items.values()];
    const active = this._active && items.get(this._active.key);
    if (this._active && (!active || active.disabled)) this.close();
    else if (active) this._panel.heading = active.label;
    this._render();
  }

  open(key: string): boolean {
    const item = this._items.find(item => item.key === key);
    if (!item || item.disabled || !this.isConnected || this._active || this._panel.open) return false;
    const session = this._active = { key };
    const accepted = this._emit('filter-open', true);
    const current = this._items.find(item => item.key === key && !item.disabled);
    if (!accepted || !this.isConnected || this._active !== session || !current) {
      if (this._active === session) this._active = undefined;
      return false;
    }
    this._content.name = key; this._panel.heading = current.label; this._panel.showModal();
    this._syncButtons();
    return true;
  }
  close(): void { this._panel.close(); }

  private _render(): void {
    this._bar.setAttribute('aria-label', hyText(this, 'Filters'));
    this._apply.textContent = hyText(this, 'Apply');
    this._reset.textContent = hyText(this, 'Reset');
    const current = new Map([...this._bar.querySelectorAll('button')].map(button => [button.dataset.key, button]));
    let cursor = this._bar.firstElementChild;
    for (const item of this._items) {
      const button = current.get(item.key) ?? document.createElement('button');
      if (!current.has(item.key)) {
        button.type = 'button'; button.dataset.key = item.key; button.part.add('filter');
        button.setAttribute('aria-haspopup', 'dialog');
        button.addEventListener('click', () => {
          button.focus({ preventScroll: true }); this.open(item.key);
        });
      }
      current.delete(item.key);
      const count = item.count && Number.isFinite(item.count) && item.count > 0 ? Math.floor(item.count) : 0;
      button.textContent = count ? `${item.label} (${count})` : item.label;
      button.toggleAttribute('data-count', count > 0);
      button.disabled = Boolean(item.disabled);
      if (cursor !== button) this._bar.insertBefore(button, cursor);
      cursor = button.nextElementSibling;
    }
    for (const button of current.values()) button.remove();
    this._syncButtons();
  }

  private _syncButtons(): void {
    for (const button of this._bar.querySelectorAll('button')) {
      button.setAttribute('aria-expanded', String(button.dataset.key === this._active?.key && this._panel.open));
    }
  }

  private _emit(name: string, cancelable = false, key = this._active?.key ?? ''): boolean {
    return this.dispatchEvent(new CustomEvent<HYFilterBarDetail>(name, {
      detail: { key }, bubbles: true, composed: true, cancelable,
    }));
  }
}

export function defineFilterBarComponents(): void {
  defineBottomPanelComponents();
  if (!customElements.get('hy-filter-bar')) customElements.define('hy-filter-bar', HYFilterBar);
}
