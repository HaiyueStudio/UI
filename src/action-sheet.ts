import type { HYOption } from './core/types.js';
import { HYModal } from './internal/modal.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYActionSheetItem extends HYOption {
  readonly description?: string;
  readonly danger?: boolean;
}

export interface HYActionSheetSelectDetail {
  readonly action: HYActionSheetItem;
  readonly value: string;
}

/** A bottom-aligned modal list. Modal dismissal, focus and scroll locking are shared with PC. */
export class HYActionSheet extends HYModal {
  private readonly _actions = document.createElement('div');
  private _items: HYActionSheetItem[] = [];
  private _selecting = false;
  private _openRevision = 0;

  constructor() {
    super();
    const root = this.shadowRoot!;
    const style = document.createElement('style');
    style.textContent = `
      :host dialog, :host([centered="false"]) dialog { inset: auto 0 0; margin: 0 auto; width: min(100%, var(--_hy-modal-width, var(--hy-action-sheet-max-width, 520px))); max-width: 100%; max-height: 88vh; max-height: 88dvh; border-radius: var(--hy-action-sheet-radius, var(--hy-radius-xl, 12px)) var(--hy-action-sheet-radius, var(--hy-radius-xl, 12px)) 0 0; }
      :host dialog[open] { animation: hy-action-sheet-enter var(--hy-modal-duration, 160ms) ease-out; }
      @keyframes hy-action-sheet-enter { from { transform: translateY(100%); } to { transform: none; } }
      [part="body"] { padding: var(--hy-space-2, 4px) 0; }
      :host([hide-cancel]) [part="body"], :host([show-footer="false"]) [part="body"] { padding-block-end: max(var(--hy-space-3, 6px), env(safe-area-inset-bottom, 0px)); }
      :host([hide-cancel]) [part="footer"], [part="ok-button"] { display: none; }
      [part="footer"] { padding: 0 0 env(safe-area-inset-bottom, 0px); }
      [part="close-button"] { min-width: var(--hy-mobile-target-size, 44px); min-height: var(--hy-mobile-target-size, 44px); }
      .sheet-actions { display: grid; }
      .sheet-action, [part="cancel-button"] { display: grid; justify-content: stretch; align-content: center; gap: var(--hy-space-1, 2px); width: 100%; min-height: max(48px, var(--hy-mobile-target-size, 44px)); border: 0; border-radius: 0; background: transparent; text-align: center; overflow-wrap: anywhere; }
      .sheet-action + .sheet-action { border-block-start: 1px solid var(--hy-border-color, #343765); }
      .sheet-action[data-danger] { color: var(--hy-danger-color, #e46b80); }
      .sheet-action small { color: var(--hy-secondary-text-color, #a9add4); }
      @media (prefers-reduced-motion: reduce) { :host dialog[open] { animation: none; } }
    `;
    this._actions.className = 'sheet-actions'; this._actions.part.add('action-list');
    root.querySelector('[part="body"]')!.append(this._actions);
    root.append(style);
  }

  override connectedCallback(): void {
    upgradeProperties(this, 'actions', 'open');
    super.connectedCallback();
  }

  override attributeChangedCallback(name: string, before: string | null, value: string | null): void {
    if (name === 'open' && before !== value) this._openRevision++;
    super.attributeChangedCallback(name, before, value);
  }

  get actions(): readonly HYActionSheetItem[] { return this._items.map(item => ({ ...item })); }
  set actions(items: readonly HYActionSheetItem[]) {
    this._items = items.map(item => ({ ...item }));
    const active = this.shadowRoot?.activeElement;
    const focus = active instanceof HTMLButtonElement && this._actions.contains(active) ? active.value : null;
    this._actions.replaceChildren(...this._items.map(action => {
      const button = document.createElement('button');
      button.type = 'button'; button.value = action.value; button.className = 'sheet-action';
      button.disabled = Boolean(action.disabled); button.part.add('action'); button.textContent = action.label;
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
      const fallback = this.shadowRoot?.querySelector<HTMLButtonElement>('[part="cancel-button"]');
      (enabled.find(button => button.value === focus) ?? enabled[0] ?? fallback)?.focus({ preventScroll: true });
    }
  }

  select(value: string): boolean {
    const action = this._items.find(item => item.value === value);
    if (!this.open || !action || action.disabled || this._selecting || this.confirmLoading) return false;
    this._selecting = true;
    const revision = this._openRevision;
    try {
      const detail: HYActionSheetSelectDetail = { value, action: { ...action } };
      const accepted = this.dispatchEvent(new CustomEvent('action-select', { detail, bubbles: true, composed: true, cancelable: true }));
      if (accepted && revision === this._openRevision && this.open && !this.controlled && !this.confirmLoading) this.close('select');
      return accepted;
    } finally { this._selecting = false; }
  }

}

export function defineActionSheetComponents(): void {
  if (!customElements.get('hy-action-sheet')) customElements.define('hy-action-sheet', HYActionSheet);
}
