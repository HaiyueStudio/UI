import { GE_MENU_ITEM_STYLES, createMenuItemButton, createMenuSeparator } from './menu-shared.js';
import { constrainPopup, placePopup, popupBounds, watchPopupBoundary } from './internal/popup-position.js';

export interface HYDropdownItem {
  label?: string;
  value?: string;
  disabled?: boolean;
  separator?: boolean;
  keepOpen?: boolean;
}

export interface HYDropdownSelectDetail {
  value: string;
  item: HYDropdownItem;
}

export type HYDropdownPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';
export type HYDropdownTrigger = 'click' | 'hover' | 'contextmenu' | 'manual';

export class HYDropdown extends HTMLElement {
  private readonly _root: ShadowRoot;
  private readonly _style = document.createElement('style');
  private readonly _triggerSlot = document.createElement('slot');
  private readonly _menu = document.createElement('div');
  private _items: HYDropdownItem[] = [];
  private _documentListenerAbort: AbortController | null = null;
  private _triggerListeners: AbortController | null = null;
  private _hoverTimer: ReturnType<typeof setTimeout> | undefined;
  private _hoverOpening = false;
  private _triggerFocus: HTMLElement | null = null;
  private _point: { x: number; y: number } | null = null;

  static get observedAttributes(): string[] {
    return ['items', 'open', 'disabled', 'placement', 'trigger'];
  }

  constructor() {
    super();
    this._root = this.attachShadow({ mode: 'open' });
    this._style.textContent = `
      :host {
        display: inline-block;
        width: max-content;
        min-width: 0;
        color: var(--hy-text-color, #d8e2f2);
        font: var(--hy-font-size-sm, 12px) var(--hy-font-family, system-ui, sans-serif);
      }
      :host([disabled]) {
        pointer-events: none;
        opacity: 0.55;
      }
      .menu {
        position: fixed;
        z-index: var(--hy-popup-z-index, 10000);
        box-sizing: border-box;
        min-width: 148px;
        max-width: var(--_hy-popup-width, calc(100vw - 16px));
        max-height: min(320px, var(--_hy-popup-height, calc(100vh - 16px)));
        overflow: auto;
        display: none;
        padding: var(--hy-space-2, 4px);
        border: 1px solid var(--hy-border-color, #303746);
        border-radius: var(--hy-radius-sm, 4px);
        color: var(--hy-text-color, #d8e2f2);
        background: var(--hy-menu-bg-color, var(--hy-surface-elevated-color, #1b2230));
        box-shadow: 0 10px 26px var(--hy-menu-shadow-color, rgba(0, 0, 0, 0.36));
      }
      :host([open]) .menu {
        display: block;
      }
${GE_MENU_ITEM_STYLES}
    `;
    this._triggerSlot.name = 'trigger';
    this._menu.className = 'menu';
    this._menu.setAttribute('role', 'menu');
    this._root.append(this._style, this._triggerSlot, this._menu);
  }

  connectedCallback(): void {
    this._render();
    this._triggerListeners?.abort(); this._triggerListeners = new AbortController(); const { signal } = this._triggerListeners;
    this.addEventListener('click', this._onHostClick, { signal });
    this.addEventListener('contextmenu', event => {
      if (!this.triggers.includes('contextmenu') || event.composedPath().includes(this._menu) || this.disabled) return;
      event.preventDefault();
      this._point = { x: event.clientX, y: event.clientY };
      this.show();
    }, { signal });
    this.addEventListener('pointerenter', () => this._hover(true), { signal });
    this.addEventListener('pointerleave', () => this._hover(false), { signal });
    this._menu.addEventListener('pointerenter', () => this._hover(true), { signal });
    this._menu.addEventListener('pointerleave', () => this._hover(false), { signal });
    this.addEventListener('keydown', this._onKeyDown, { signal });
    this._syncDocumentListeners();
  }

  disconnectedCallback(): void {
    this._triggerListeners?.abort(); this._triggerListeners = null;
    clearTimeout(this._hoverTimer);
    this._hoverOpening = false;
    this._triggerFocus = null;
    this._detachDocumentListeners();
  }

  attributeChangedCallback(name: string, _oldValue: string | null, newValue: string | null): void {
    if (name === 'items') {
      this._readItemsAttribute();
      this._render();
    }
    if (name === 'open') {
      clearTimeout(this._hoverTimer);
      this._hoverOpening = false;
      this._syncDocumentListeners();
      if (newValue !== null) { this._rememberTrigger(); this._syncPosition(); }
      else this._point = null;
    }
    if (name === 'disabled' && this.disabled) this.close();
    if (name === 'trigger') { clearTimeout(this._hoverTimer); this._hoverOpening = false; }
    if (name === 'placement' && this.open) this._syncPosition();
  }

  get items(): HYDropdownItem[] {
    return this._items;
  }

  set items(value: HYDropdownItem[]) {
    this._items = Array.isArray(value) ? value : [];
    this._render();
  }

  get open(): boolean {
    return this.hasAttribute('open');
  }

  set open(value: boolean) {
    clearTimeout(this._hoverTimer);
    this._hoverOpening = false;
    this.toggleAttribute('open', value);
  }

  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }

  set disabled(value: boolean) {
    if (value) this.setAttribute('disabled', '');
    else this.removeAttribute('disabled');
  }

  get placement(): HYDropdownPlacement {
    return (this.getAttribute('placement') as HYDropdownPlacement | null) ?? 'bottom-start';
  }

  set placement(value: HYDropdownPlacement) {
    this.setAttribute('placement', value);
  }
  get triggers(): readonly HYDropdownTrigger[] {
    return (this.getAttribute('trigger') ?? 'click').split(/[,\s]+/).filter((value): value is HYDropdownTrigger => ['click', 'hover', 'contextmenu', 'manual'].includes(value));
  }
  set triggers(value: readonly HYDropdownTrigger[]) { this.setAttribute('trigger', value.join(' ')); }

  show(): void {
    if (this.disabled) return;
    this.open = true;
    this._syncPosition();
  }

  close(): void {
    this.open = false;
  }

  toggle(): void {
    if (this.open) this.close();
    else this.show();
  }

  private _readItemsAttribute(): void {
    const raw = this.getAttribute('items');
    if (!raw) {
      this._items = [];
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      this._items = Array.isArray(parsed)
        ? parsed.map(item => ({
            ...(item.separator ? {} : {
              label: String(item.label ?? item.value ?? ''),
              value: String(item.value ?? item.label ?? ''),
            }),
            disabled: Boolean(item.disabled),
            separator: Boolean(item.separator),
            ...(item.keepOpen ? { keepOpen: true } : {}),
          }))
        : [];
    } catch (error) {
      console.warn('Invalid hy-dropdown items attribute.', error);
    }
  }

  private _render(): void {
    const active = this.shadowRoot?.activeElement;
    const focused = active instanceof HTMLButtonElement && this._menu.contains(active) ? active : null;
    this._menu.replaceChildren();
    for (const item of this._items) {
      if (item.separator) {
        this._menu.append(createMenuSeparator());
        continue;
      }
      const button = createMenuItemButton(item);
      button.dataset.value = item.value ?? '';
      button.setAttribute('role', 'menuitem'); button.tabIndex = -1;
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        if (!item.value || item.disabled) return;
        const accepted = this.dispatchEvent(new CustomEvent<HYDropdownSelectDetail>('item-select', {
          detail: { value: item.value, item },
          bubbles: true,
          composed: true, cancelable: true,
        }));
        if (accepted && !item.keepOpen) { this.close(); if (event.detail === 0) this._focusTrigger(); }
      });
      this._menu.append(button);
    }
    if (this.open) {
      this._syncPosition();
      if (focused) {
        const enabled = [...this._menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
        const replacement = enabled.find(button => button.dataset.value === focused.dataset.value) ?? enabled[0];
        if (replacement) replacement.focus({ preventScroll: true }); else this._focusTrigger();
      }
    }
  }

  private _syncPosition(): void {
    if (!this.open) return;
    const hostRect = this.getBoundingClientRect();
    this._menu.style.left = '0px';
    this._menu.style.top = '0px';
    const bounds = popupBounds(this);
    constrainPopup(this._menu, bounds);
    this._menu.style.minWidth = `${Math.min(Math.max(148, hostRect.width), Math.max(1, bounds.width - 16))}px`;
    const menuRect = this._menu.getBoundingClientRect();
    const anchor = this._point ? new DOMRect(this._point.x, this._point.y, 0, 0) : hostRect;
    const { x, y } = placePopup(anchor, menuRect, bounds, this.placement, 4, undefined, getComputedStyle(this).direction === 'rtl');
    this._menu.style.left = `${x}px`;
    this._menu.style.top = `${y}px`;
  }

  private _syncDocumentListeners(): void {
    if (this.open && this.isConnected) this._attachDocumentListeners();
    else this._detachDocumentListeners();
  }

  private _attachDocumentListeners(): void {
    if (this._documentListenerAbort) return;
    this._documentListenerAbort = new AbortController();
    const { signal } = this._documentListenerAbort;
    document.addEventListener('pointerdown', this._onDocumentPointerDown, { capture: true, signal });
    document.addEventListener('keydown', this._onDocumentKeyDown, { capture: true, signal });
    watchPopupBoundary(this, () => this._syncPosition(), signal);
    this.ownerDocument.defaultView?.addEventListener('resize', () => this._syncPosition(), { signal });
  }

  private _detachDocumentListeners(): void {
    this._documentListenerAbort?.abort();
    this._documentListenerAbort = null;
  }

  private _onHostClick = (event: MouseEvent): void => {
    if (event.defaultPrevented || !this.triggers.includes('click') || event.composedPath().includes(this._menu)) return;
    this.toggle();
    if (event.detail === 0 && this.open) this._menu.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  };
  private _hover(open: boolean): void {
    if (!this.triggers.includes('hover')) return;
    clearTimeout(this._hoverTimer);
    this._hoverOpening = open;
    this._hoverTimer = setTimeout(() => {
      this._hoverOpening = false;
      if (open) this.show(); else if (!this._menu.contains(this.shadowRoot?.activeElement ?? null)) this.close();
    }, open ? 100 : 160);
  }
  private _rememberTrigger(): void {
    let active = this.ownerDocument.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    this._triggerFocus = active instanceof HTMLElement && this._containsTrigger(active) ? active : null;
  }
  private _containsTrigger(target: HTMLElement): boolean {
    for (let node: Node | null = target; node; node = node.parentNode ?? (node instanceof ShadowRoot ? node.host : null)) {
      if (node instanceof Element && node.assignedSlot === this._triggerSlot) return true;
    }
    return false;
  }
  private _focusTrigger(): void {
    if (this._triggerFocus?.isConnected && this._containsTrigger(this._triggerFocus) && !this._triggerFocus.matches(':disabled')) {
      this._triggerFocus.focus({ preventScroll: true });
      return;
    }
    const selector = 'button:not(:disabled),a[href],input:not(:disabled),[tabindex]:not([tabindex="-1"])';
    for (const element of this._triggerSlot.assignedElements({ flatten: true })) {
      const candidate = element.matches(selector) ? element : element.querySelector(selector);
      if (candidate instanceof HTMLElement) { candidate.focus({ preventScroll: true }); return; }
    }
  }
  private _onKeyDown = (event: KeyboardEvent): void => {
    if (this.disabled || event.defaultPrevented) return;
    if (event.key === 'Escape' && !this.open && this._hoverOpening) {
      event.preventDefault(); event.stopPropagation(); this.close(); return;
    }
    const menuKey = event.composedPath().includes(this._menu);
    if (!menuKey && event.composedPath().some(node => node instanceof HTMLElement && (node.isContentEditable || node.matches('input:not([type="button"]),textarea,select,[role="textbox"]')))) return;
    if (event.key === 'ContextMenu' || event.shiftKey && event.key === 'F10') {
      if (!this.triggers.includes('contextmenu')) return;
      event.preventDefault(); this.show();
      this._menu.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus(); return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    if (!this.open && !this.triggers.some(trigger => trigger !== 'manual')) return;
    if (!this.open && !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault(); this.show();
    const items = [...this._menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    if (!items.length) return;
    const index = items.indexOf(this.shadowRoot?.activeElement as HTMLButtonElement);
    const target = event.key === 'Home' || index < 0 && event.key === 'ArrowDown' ? 0 : event.key === 'End' || index < 0 ? items.length - 1
      : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[target]?.focus();
  };

  private _onDocumentPointerDown = (event: PointerEvent): void => {
    if (!this.open) return;
    const path = event.composedPath();
    if (!path.includes(this)) this.close();
  };

  private _onDocumentKeyDown = (event: KeyboardEvent): void => {
    if (!this.open || event.defaultPrevented) return;
    const focused = this._menu.contains(this.shadowRoot?.activeElement ?? null);
    if (event.key === 'Escape' && event.composedPath().includes(this) || event.key === 'Tab' && focused) {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); }
      this.close();
      if (focused) this._focusTrigger();
    }
  };
}

export function defineDropdownComponents(): void {
  if (!customElements.get('hy-dropdown')) {
    customElements.define('hy-dropdown', HYDropdown);
  }
}
