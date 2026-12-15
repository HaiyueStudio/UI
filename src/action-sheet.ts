import type { HYOption } from './core/types.js';
import { HYModal, topModal } from './internal/modal.js';
import { upgradeProperties } from './internal/upgrade-properties.js';
import { focusableElements } from './internal/focus.js';

export interface HYActionSheetItem extends HYOption {
  readonly description?: string;
  readonly danger?: boolean;
  readonly loading?: boolean;
  readonly color?: string;
}

export interface HYActionSheetSelectDetail {
  readonly action: HYActionSheetItem;
  readonly value: string;
}

// One browser navigation can dismiss at most the last sheet opened in this window.
const openSheets = new WeakMap<Window, Set<() => void>>();
function onHistory(this: Window): void {
  [...(openSheets.get(this) ?? [])].at(-1)?.();
}

/** A bottom-aligned modal list. Modal dismissal, focus and scroll locking are shared with PC. */
export class HYActionSheet extends HYModal {
  private readonly _actions = document.createElement('div');
  private _items: HYActionSheetItem[] = [];
  private _selecting = false;
  private _openRevision = 0;
  private _historyWindow: Window | null = null;
  private readonly _description = document.createElement('div');

  static override get observedAttributes(): string[] { return [...super.observedAttributes, 'description']; }

  constructor() {
    super();
    const root = this.shadowRoot!;
    const style = document.createElement('style');
    style.textContent = `
      :host dialog, :host([centered="false"]) dialog { inset: auto 0 0; margin: 0 auto; width: min(100%, var(--_hy-modal-width, var(--hy-action-sheet-max-width, 520px))); max-width: 100%; max-height: 88vh; max-height: 88dvh; border-radius: var(--hy-action-sheet-radius, var(--hy-radius-xl, 12px)) var(--hy-action-sheet-radius, var(--hy-radius-xl, 12px)) 0 0; }
      :host dialog[open] { animation: hy-action-sheet-enter var(--hy-modal-duration, 160ms) ease-out; }
      @keyframes hy-action-sheet-enter { from { transform: translateY(100%); } to { transform: none; } }
      [part="body"] { padding: 0; }
      :host([hide-cancel]) [part="body"], :host([show-footer="false"]) [part="body"] { padding-block-end: var(--hy-safe-area-bottom, env(safe-area-inset-bottom, 0px)); }
      :host([hide-cancel]) [part="footer"], [part="ok-button"] { display: none; }
      [part="footer"] { padding: 0 0 var(--hy-safe-area-bottom, env(safe-area-inset-bottom, 0px)); }
      [part="close-button"] { min-width: var(--hy-mobile-target-size, 44px); min-height: var(--hy-mobile-target-size, 44px); }
      :host([round="false"]) dialog { border-radius: 0; }
      [part="description"] { padding: 10px 16px; text-align: center; overflow-wrap: anywhere; border-block-end: 1px solid var(--hy-border-color, #343765); }
      [part="description"]:empty { display: none; }
      .sheet-actions { display: grid; }
      .sheet-action[aria-busy="true"]::before { content: ''; inline-size: 1em; block-size: 1em; justify-self: center; border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%; }
      @media (prefers-reduced-motion: no-preference) { .sheet-action[aria-busy="true"]::before { animation: hy-sheet-loading .8s linear infinite; } }
      @keyframes hy-sheet-loading { to { transform: rotate(360deg); } }
      .sheet-action, [part="cancel-button"] { display: grid; justify-content: stretch; align-content: center; gap: var(--hy-space-1, 2px); width: 100%; min-height: max(48px, var(--hy-mobile-target-size, 44px)); border: 0; border-radius: 0; background: transparent; text-align: center; overflow-wrap: anywhere; }
      .sheet-action + .sheet-action { border-block-start: 1px solid var(--hy-border-color, #343765); }
      .sheet-action .label { display: flex; align-items: center; justify-content: center; min-inline-size: 0; }
      .sheet-action slot::slotted(*) { margin-inline-end: var(--hy-space-3, 6px); flex: none; }
      .sheet-action[data-danger] { color: var(--hy-danger-color, #e46b80); }
      .sheet-action small { color: var(--hy-secondary-text-color, #a9add4); }
      @media (prefers-reduced-motion: reduce) { :host dialog[open] { animation: none; } }
    `;
    this._actions.className = 'sheet-actions'; this._actions.part.add('action-list');
    this._description.part.add('description');
    root.querySelector('[part="body"]')!.append(this._description, this._actions);
    root.append(style);
  }

  override connectedCallback(): void {
    upgradeProperties(this, 'actions', 'open', 'description', 'closeOnSelect', 'closeOnPopstate');
    super.connectedCallback();
    this._syncHistory();
  }

  override disconnectedCallback(): void {
    this._syncHistory();
    super.disconnectedCallback();
  }

  override attributeChangedCallback(name: string, before: string | null, value: string | null): void {
    if (name === 'open' && before !== value) this._openRevision++;
    if (name === 'description') { this._description.textContent = value ?? ''; return; }
    super.attributeChangedCallback(name, before, value);
    if (name === 'open') this._syncHistory();
  }

  private _syncHistory(): void {
    const view = this.open && this.isConnected ? this.ownerDocument.defaultView : null;
    if (view === this._historyWindow) return;
    if (this._historyWindow) {
      const stack = openSheets.get(this._historyWindow)!;
      stack.delete(this._historyClose);
      if (!stack.size) this._historyWindow.removeEventListener('popstate', onHistory);
    }
    this._historyWindow = view;
    if (!view) return;
    const stack = openSheets.get(view) ?? new Set<() => void>();
    if (!stack.size) view.addEventListener('popstate', onHistory);
    stack.add(this._historyClose);
    openSheets.set(view, stack);
  }

  private _historyClose = (): void => { if (this.closeOnPopstate && topModal(this.ownerDocument) === this) this._requestAction('popstate'); };
  get closeOnPopstate(): boolean { return this.hasAttribute('close-on-popstate'); }
  set closeOnPopstate(value: boolean) { this.toggleAttribute('close-on-popstate', Boolean(value)); }
  get description(): string { return this.getAttribute('description') ?? ''; }
  set description(value: string) { this.setAttribute('description', value); }
  get closeOnSelect(): boolean { return this.getAttribute('close-on-select') !== 'false'; }
  set closeOnSelect(value: boolean) { this.setAttribute('close-on-select', String(Boolean(value))); }
  get actions(): readonly HYActionSheetItem[] { return this._items.map(item => ({ ...item })); }
  set actions(items: readonly HYActionSheetItem[]) {
    const known = new Set<string>();
    this._items = items.filter(item => {
      if (!item.value || known.has(item.value)) return false;
      known.add(item.value);
      return true;
    }).map(item => ({ ...item }));
    const active = this.shadowRoot?.activeElement;
    const focus = active instanceof HTMLButtonElement && this._actions.contains(active) ? active.value : null;
    this._actions.replaceChildren(...this._items.map(action => {
      const button = document.createElement('button');
      button.type = 'button'; button.value = action.value; button.className = 'sheet-action';
      button.disabled = Boolean(action.disabled || action.loading); button.part.add('action');
      const label = document.createElement('span');
      label.className = 'label';
      const icon = document.createElement('slot');
      icon.name = 'icon-' + action.value;
      icon.setAttribute('aria-hidden', 'true');
      label.append(icon, action.label);
      button.append(label);
      if (action.loading) button.setAttribute('aria-busy', 'true');
      if (action.color && CSS.supports('color', action.color)) button.style.color = action.color;
      button.toggleAttribute('data-danger', Boolean(action.danger));
      if (action.description) {
        const description = document.createElement('small');
        description.textContent = action.description; button.append(description);
      }
      button.addEventListener('click', () => { this.select(action.value); });
      return button;
    }));
    if (focus !== null && this.open) {
      const enabled = [...this._actions.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
      const dialog = this.shadowRoot!.querySelector('dialog')!;
      (enabled.find(button => button.value === focus) ?? enabled[0] ?? focusableElements(dialog)[0] ?? dialog).focus({ preventScroll: true });
    }
  }

  select(value: string): boolean {
    const action = this._items.find(item => item.value === value);
    if (!this.open || !action || action.disabled || action.loading || this._selecting || this.confirmLoading) return false;
    this._selecting = true;
    const revision = this._openRevision;
    try {
      const detail: HYActionSheetSelectDetail = { value, action: { ...action } };
      const accepted = this.dispatchEvent(new CustomEvent('action-select', { detail, bubbles: true, composed: true, cancelable: true }));
      const current = this._items.find(item => item.value === value);
      if (accepted && current && !current.disabled && !current.loading && this.closeOnSelect &&
          revision === this._openRevision && this.open && !this.controlled && !this.confirmLoading) this.close('select');
      return accepted;
    } finally { this._selecting = false; }
  }

}

export function defineActionSheetComponents(): void {
  if (!customElements.get('hy-action-sheet')) customElements.define('hy-action-sheet', HYActionSheet);
}
