import { upgradeProperties } from './internal/upgrade-properties.js';

export type HYTabIconRenderer = (option: Readonly<HYTabOption>) => Node | null | undefined;

export interface HYTabOption {
  label: string;
  value: string;
  disabled?: boolean;
  icon?: string;
  closable?: boolean;
}

export interface HYTabChangeDetail {
  value: string;
  option: HYTabOption | null;
}
export interface HYTabCloseDetail { value: string; option: HYTabOption; }

interface TabElements {
  button: HTMLButtonElement;
  panel: HTMLDivElement;
  icon: HTMLSpanElement;
  close?: HTMLButtonElement;
}

export class HYTabs extends HTMLElement {
  private readonly _style = document.createElement('style');
  private readonly _tabs = document.createElement('div');
  private readonly _panels = document.createElement('div');
  private readonly _bar = document.createElement('div');
  private readonly _overflow = document.createElement('select');
  private readonly _add = document.createElement('button');
  private _resize: ResizeObserver | null = null;
  private _switchRequest: AbortController | null = null;
  beforeChange: ((next: string, previous: string, signal: AbortSignal) => boolean | void | Promise<boolean | void>) | null = null;
  private readonly _instanceId = `hy-tabs-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
  private _options: HYTabOption[] = [];
  private readonly _elements = new Map<string, TabElements>();
  private _renderIcon: HYTabIconRenderer | null = null;
  private _reflecting = false;

  static get observedAttributes(): string[] {
    return ['options', 'value', 'aria-label', 'controlled', 'closable', 'placement', 'overflow-menu', 'addable'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    this._style.textContent = `
      :host {
        box-sizing: border-box;
        display: grid;
        grid-template-rows: calc(var(--hy-control-height-sm, 28px) + var(--hy-space-2, 4px)) minmax(0, 1fr);
        width: 100%;
        height: 100%;
        min-width: 0;
        min-height: 0;
        color: var(--hy-text-color, #d8e2f2);
        background: var(--hy-panel-bg-color, #171d28);
        font: var(--hy-font-size-sm, 12px) var(--hy-font-family, system-ui, sans-serif);
      }
      .bar { display: flex; min-width: 0; min-height: 0; }
      .bar > select, .bar > button { flex: none; color: inherit; background: var(--hy-tabs-bar-bg-color, #1b2230); }
      .bar > select { min-inline-size: 0; max-inline-size: min(12ch, 30%); }
      .tab-icon { margin-inline-end: var(--hy-space-2, 4px); }
      .bar > slot { display:block; flex: 0 1 auto; align-self: center; min-inline-size: min(40%, var(--hy-space-8, 16px)); max-inline-size: 40%; overflow-wrap:anywhere; }
      .bar > slot::slotted(*) { box-sizing: border-box; min-inline-size: 0; max-inline-size: 100%; white-space: normal; }
      [hidden] { display: none !important; }
      :host([placement="bottom"]) { grid-template-rows: minmax(0, 1fr) auto; }
      :host([placement="bottom"]) .bar { grid-row: 2; }
      :host([placement="start"]), :host([placement="end"]) { grid-template-rows: minmax(0, 1fr); grid-template-columns: auto minmax(0, 1fr); }
      :host([placement="end"]) { grid-template-columns: minmax(0, 1fr) auto; }
      :host([placement="end"]) .bar { grid-column: 2; grid-row: 1; }
      :host([placement="end"]) .panels, :host([placement="bottom"]) .panels { grid-row: 1; grid-column: 1; }
      :host([placement="start"]) .bar, :host([placement="end"]) .bar { flex-direction: column; }
      :host([placement="start"]) .bar > slot, :host([placement="end"]) .bar > slot { flex-basis: auto; max-inline-size: 100%; max-block-size: 40%; overflow: auto; }
      :host([placement="start"]) .bar > select, :host([placement="end"]) .bar > select { max-inline-size: 12ch; }
      :host([placement="start"]) .tabs, :host([placement="end"]) .tabs { flex-direction: column; align-items: stretch; overflow-y: auto; }
      .tabs {
        flex: 1;
        display: flex;
        align-items: end;
        gap: var(--hy-space-1, 2px);
        min-width: 0;
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
        padding: var(--hy-space-2, 4px) var(--hy-space-3, 6px) 0;
        border-bottom: 1px solid var(--hy-border-color, #303746);
        background: var(--hy-tabs-bar-bg-color, var(--hy-menu-bg-color, var(--hy-surface-elevated-color, #1b2230)));
      }
      button {
        height: var(--hy-control-height-sm, 28px);
        min-width: 0;
        flex-shrink: 0;
        white-space: nowrap;
        padding: 0 var(--hy-space-5, 10px);
        border: 1px solid transparent;
        border-bottom: 0;
        border-radius: var(--hy-radius-sm, 4px) var(--hy-radius-sm, 4px) 0 0;
        color: var(--hy-secondary-text-color, #8fa7c8);
        background: transparent;
        font: inherit;
        cursor: pointer;
      }
      button:hover {
        color: var(--hy-text-color, #d8e2f2);
        background: var(--hy-hover-bg-color, #222b3a);
      }
      button.active {
        color: var(--hy-active-text-color, #eef3ff);
        border-color: var(--hy-border-color, #303746);
        background: var(--hy-panel-bg-color, #171d28);
      }
      button:disabled {
        opacity: 0.45;
        cursor: default;
      }
      .tab-entry { display: flex; flex: 0 0 auto; align-items: center; }
      .tab-entry .close { padding-inline: var(--hy-space-3, 6px); }
      .panels {
        min-width: 0;
        min-height: 0;
        overflow: auto;
      }
      .panels > [role="tabpanel"] {
        height: 100%;
        min-width: 0;
        min-height: 0;
      }
      ::slotted(*) {
        box-sizing: border-box;
      }
    `;
    this._tabs.className = 'tabs';
    this._tabs.setAttribute('role', 'tablist');
    this._panels.className = 'panels';
    this._bar.className = 'bar'; this._bar.part.add('bar');
    this._overflow.part.add('overflow-menu'); this._overflow.setAttribute('aria-label', 'Jump to tab'); this._overflow.hidden = true;
    this._overflow.addEventListener('change', () => this._select(this._overflow.value));
    this._add.type = 'button'; this._add.textContent = '+'; this._add.part.add('add-button'); this._add.setAttribute('aria-label', 'Add tab');
    this._add.addEventListener('click', () => this.dispatchEvent(new Event('tab-add', { bubbles: true, composed: true })));
    const start = document.createElement('slot'); start.name = 'bar-start'; start.part.add('bar-start');
    const end = document.createElement('slot'); end.name = 'bar-end'; end.part.add('bar-end');
    for (const slot of [start, end]) slot.addEventListener('slotchange', () => { this._syncBarSlots(); this._syncOverflow(); });
    this._bar.append(start, this._tabs, this._overflow, this._add, end);
    root.append(this._style, this._bar, this._panels);
  }

  connectedCallback(): void {
    this._resize?.disconnect();
    this._resize = new ResizeObserver(this._syncOverflow);
    this._resize.observe(this._bar);
    this._resize.observe(this._tabs);
    this._syncFromAttributes();
    upgradeProperties(this, 'renderIcon', 'options', 'value');
    this._syncBarSlots();
    this._render();
  }

  disconnectedCallback(): void { this._resize?.disconnect(); this._resize = null; this._cancelSwitch(); }

  attributeChangedCallback(name: string, _oldValue: string | null, newValue: string | null): void {
    if (_oldValue === newValue || this._reflecting) return;
    if (name === 'options' || name === 'value' || name === 'controlled') this._cancelSwitch();
    if (name === 'value' || name === 'controlled') { this._syncSelection(); return; }
    if (name === 'options') this._readOptionsAttribute();
    this._render();
  }

  get options(): HYTabOption[] {
    return this._options.map(option => ({ ...option }));
  }

  set options(value: HYTabOption[]) {
    this._cancelSwitch();
    this._options = this._normalizeOptions(value);
    this._render();
  }

  get renderIcon(): HYTabIconRenderer | null { return this._renderIcon; }
  set renderIcon(value: HYTabIconRenderer | null) {
    this._renderIcon = typeof value === 'function' ? value : null;
    this._syncIcons();
    this._syncOverflow();
  }

  get value(): string {
    return this.getAttribute('value') ?? '';
  }

  set value(value: string) {
    this._cancelSwitch();
    this.setAttribute('value', value);
  }

  /** Opt-in application ownership, including a disabled authoritative selection. */
  get controlled(): boolean { return this.hasAttribute('controlled'); }
  set controlled(value: boolean) { this.toggleAttribute('controlled', value); }
  get closable(): boolean { return this.hasAttribute('closable'); }
  set closable(value: boolean) { this.toggleAttribute('closable', value); }

  get placement(): 'top' | 'bottom' | 'start' | 'end' {
    const value = this.getAttribute('placement');
    return value === 'bottom' || value === 'start' || value === 'end' ? value : 'top';
  }
  set placement(value: 'top' | 'bottom' | 'start' | 'end') { this.setAttribute('placement', value); }
  get overflowMenu(): boolean { return this.hasAttribute('overflow-menu'); }
  set overflowMenu(value: boolean) { this.toggleAttribute('overflow-menu', value); }
  get addable(): boolean { return this.hasAttribute('addable'); }
  set addable(value: boolean) { this.toggleAttribute('addable', value); }
  private get _vertical(): boolean { return this.placement === 'start' || this.placement === 'end'; }
  private _syncBarSlots(): void {
    for (const slot of this._bar.querySelectorAll('slot')) slot.hidden = !slot.assignedNodes({ flatten: true }).length;
  }
  private _syncOverflow = (): void => {
    if (!this.overflowMenu || !this.isConnected) { this._overflow.hidden = true; return; }
    const extent = this._vertical ? this._tabs.scrollHeight : this._tabs.scrollWidth;
    const space = this._vertical ? this._tabs.clientHeight + this._overflow.offsetHeight : this._tabs.clientWidth + this._overflow.offsetWidth;
    this._overflow.hidden = extent <= space;
  };

  private _syncFromAttributes(): void {
    if (this.hasAttribute('options')) this._readOptionsAttribute();
  }

  private _readOptionsAttribute(): void {
    const raw = this.getAttribute('options');
    if (!raw) {
      this._options = [];
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      this._options = this._normalizeOptions(parsed);
    } catch (error) {
      console.warn('Invalid hy-tabs options attribute.', error);
    }
  }

  private _normalizeOptions(options: unknown): HYTabOption[] {
    if (!Array.isArray(options)) return [];
    const seen = new Set<string>();
    return options.flatMap(item => {
      if (!item || typeof item !== 'object') return [];
      const value = String(item.value ?? item.label ?? '');
      if (!value.trim() || seen.has(value)) return [];
      seen.add(value);
      return [{
        value,
        label: String(item.label ?? value),
        ...('disabled' in item ? { disabled: Boolean(item.disabled) } : {}),
        ...(typeof item.closable === 'boolean' ? { closable: item.closable } : {}),
        ...(typeof item.icon === 'string' ? { icon: item.icon } : {}),
      }];
    });
  }

  private _render(focus?: string): void {
    const active = this.shadowRoot?.activeElement;
    const closeValue = active && [...this._elements.entries()].find(([, elements]) => elements.close === active)?.[0];
    const focusedValue = focus ?? closeValue ?? (active as HTMLElement | null)?.dataset.value;
    this._tabs.replaceChildren();
    this._panels.replaceChildren();
    this._elements.clear();
    this._tabs.setAttribute('aria-label', this.getAttribute('aria-label') ?? 'Tabs');

    this._tabs.setAttribute('aria-orientation', this._vertical ? 'vertical' : 'horizontal');
    this._add.hidden = !this.addable;
    const enabled = this._options.filter(option => !option.disabled);
    this._options.forEach((option, index) => {
      const button = document.createElement('button');
      const panel = document.createElement('div');
      const icon = document.createElement('span');
      icon.className = 'tab-icon'; icon.part.add('icon'); icon.inert = true; icon.setAttribute('aria-hidden', 'true');
      const elements: TabElements = { button, panel, icon };
      this._elements.set(option.value, elements);
      button.type = 'button';
      button.id = `${this._instanceId}-tab-${index}`;
      button.dataset.value = option.value;
      button.setAttribute('role', 'tab');
      panel.id = `${this._instanceId}-panel-${index}`;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', button.id);
      button.setAttribute('aria-controls', panel.id);
      button.append(icon, option.label);
      button.disabled = Boolean(option.disabled);
      button.addEventListener('click', () => this._select(option.value));
      button.addEventListener('keydown', event => {
        if (event.key === 'Delete' && (option.closable ?? this.closable)) {
          event.preventDefault();
          this._requestClose(option);
          return;
        }
        const previous = this._vertical ? 'ArrowUp' : 'ArrowLeft';
        const nextKey = this._vertical ? 'ArrowDown' : 'ArrowRight';
        if (![previous, nextKey, 'Home', 'End'].includes(event.key) || !enabled.length) return;
        event.preventDefault();
        const position = enabled.findIndex(item => item.value === option.value);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1
          : (position + (event.key === previous ? -1 : 1) + enabled.length) % enabled.length;
        const nextValue = enabled[next]!.value;
        this._select(nextValue, nextValue);
      });
      const slot = document.createElement('slot');
      slot.name = option.value;
      panel.append(slot);
      if ((option.closable ?? this.closable) && !option.disabled) {
        const entry = document.createElement('div');
        entry.className = 'tab-entry'; entry.setAttribute('role', 'presentation');
        const close = document.createElement('button');
        close.type = 'button'; close.className = 'close'; close.part.add('close-button');
        close.setAttribute('aria-label', `Close ${option.label}`); close.textContent = '×';
        close.addEventListener('click', () => this._requestClose(option));
        elements.close = close;
        entry.append(button, close); this._tabs.append(entry);
      } else this._tabs.append(button);
      this._panels.append(panel);
    });
    this._overflow.replaceChildren(...this._options.map(item => {
      const option = new Option(item.label, item.value);
      option.disabled = Boolean(item.disabled);
      return option;
    }));
    const focusValue = this._syncSelection(enabled);
    this._syncIcons();
    this._syncOverflow();
    if (focusedValue) {
      const restoreValue = enabled.some(option => option.value === focusedValue) ? focusedValue : focusValue;
      const elements = restoreValue ? this._elements.get(restoreValue) : undefined;
      const close = !focus && closeValue === restoreValue ? elements?.close : undefined;
      (close ?? elements?.button)?.focus({ preventScroll: true });
    }
  }

  private _syncIcons(): void {
    for (const option of this._options) {
      const icon = this._elements.get(option.value)?.icon;
      if (!icon) continue;
      const glyph = this._renderIcon?.(option) ?? option.icon;
      icon.replaceChildren(...(glyph ? [glyph] : []));
      icon.hidden = !glyph;
    }
  }

  private _syncSelection(enabled = this._options.filter(option => !option.disabled)): string | undefined {
    const value = this._resolveValue(enabled);
    if (value !== this.value) this._reflectValue(value);
    const focusValue = enabled.some(option => option.value === value) ? value : enabled[0]?.value;
    for (const [key, { button, panel }] of this._elements) {
      const selected = key === value;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = key === focusValue ? 0 : -1;
      panel.hidden = !selected;
    }
    this._overflow.value = value;
    return focusValue;
  }

  private _focusTab(value: string): void {
    this._tab(value)?.focus({ preventScroll: true });
  }

  private _tab(value: string): HTMLButtonElement | undefined {
    return this._elements.get(value)?.button;
  }

  private _revealTab(value: string): void {
    const tab = this._tab(value);
    if (!tab || !this.isConnected) return;
    const strip = this._tabs.getBoundingClientRect();
    const rect = tab.getBoundingClientRect();
    const [start, end, min, max] = this._vertical
      ? [rect.top, rect.bottom, strip.top, strip.bottom]
      : [rect.left, rect.right, strip.left, strip.right];
    const offset = start < min ? start - min : end > max ? end - max : 0;
    if (offset) this._tabs.scrollBy(this._vertical ? { top: offset } : { left: offset });
  }

  private _requestClose(option: HYTabOption): void {
    const event = new CustomEvent<HYTabCloseDetail>('tab-close', {
      detail: { value: option.value, option }, bubbles: true, composed: true, cancelable: true,
    });
    if (!this.dispatchEvent(event) || this.controlled || !this._options.includes(option)) return;
    const index = this._options.indexOf(option);
    const remaining = this._options.filter(item => item !== option);
    const next = remaining.slice(index).find(item => !item.disabled) ?? remaining.slice(0, index).reverse().find(item => !item.disabled);
    const wasActive = this.value === option.value;
    const close = (restoreFocus: boolean): void => {
      this._options = remaining;
      if (this.hasAttribute('options')) {
        this._reflecting = true;
        this.setAttribute('options', JSON.stringify(remaining));
        this._reflecting = false;
      }
      if (wasActive) {
        const value = next?.value ?? '';
        this._reflectValue(value);
        this._render(restoreFocus ? next?.value : undefined);
        this._revealTab(value);
        this._dispatchChange(value);
      } else this._render(this.value);
    };
    if (wasActive && next) this._requestSwitch(next.value, close);
    else { this._cancelSwitch(); close(true); }
  }

  private _resolveValue(enabled = this._options.filter(option => !option.disabled)): string {
    if (this.controlled && this._options.some(option => option.value === this.value)) return this.value;
    if (enabled.some(option => option.value === this.value)) return this.value;
    if (enabled[0]) return enabled[0].value;
    return '';
  }

  private _select(value: string, focus?: string): void {
    if (value === this.value) { this._cancelSwitch(); return; }
    if (!this._options.some(option => option.value === value && !option.disabled)) return;
    this._requestSwitch(value, restoreFocus => this._activate(value, restoreFocus ? focus : undefined));
  }

  private _cancelSwitch(): void {
    this._switchRequest?.abort();
    this._switchRequest = null;
  }

  private _requestSwitch(value: string, commit: (restoreFocus: boolean) => void): void {
    this._cancelSwitch();
    const beforeChange = this.beforeChange;
    if (beforeChange) {
      const previous = this.value;
      const request = this._switchRequest = new AbortController();
      const { signal } = request;
      const root = this.getRootNode() as Document | ShadowRoot;
      const outerFocus = root.activeElement;
      const innerFocus = this.shadowRoot?.activeElement;
      this._overflow.value = previous;
      void Promise.resolve().then(() => signal.aborted ? false : beforeChange(value, previous, signal)).then(allowed => {
        if (this._switchRequest !== request) return;
        this._switchRequest = null;
        if (allowed !== false) commit(root.activeElement === outerFocus && this.shadowRoot?.activeElement === innerFocus);
      }).catch(error => {
        if (signal.aborted) return;
        if (this._switchRequest === request) this._switchRequest = null;
        this.dispatchEvent(new CustomEvent('tab-change-error', { detail: { value, error }, bubbles: true, composed: true }));
      });
      return;
    }
    commit(true);
  }

  private _reflectValue(value: string): void {
    this._reflecting = true;
    this.setAttribute('value', value);
    this._reflecting = false;
  }
  private _activate(value: string, focus?: string): void {
    this._reflectValue(value);
    this._syncSelection();
    if (focus) this._focusTab(focus);
    this._revealTab(value);
    this._dispatchChange(value);
  }
  private _dispatchChange(value: string): void {
    const option = this._options.find(item => item.value === value) ?? null;
    this.dispatchEvent(new CustomEvent<HYTabChangeDetail>('tab-change', {
      detail: { value, option },
      bubbles: true,
      composed: true,
    }));
  }
}

export function defineTabsComponents(): void {
  if (!customElements.get('hy-tabs')) {
    customElements.define('hy-tabs', HYTabs);
  }
}
