import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';
import { finiteNumber } from './internal/numbers.js';
import { graphemes } from './internal/graphemes.js';

export type HYNumberKeyboardKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | '00' | 'X' | 'delete' | 'confirm';
export interface HYNumberKeyboardInputDetail { readonly key: HYNumberKeyboardKey; }

const keys: readonly HYNumberKeyboardKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'delete', 'confirm'];

/** A touch numeric keypad that sends key intents to the application. */
export class HYNumberKeyboard extends HTMLElement {
  private readonly _panel = document.createElement('div');
  private readonly _title = document.createElement('div');
  private readonly _keys = new Map<HYNumberKeyboardKey, HTMLButtonElement>();
  private _stopLocale: (() => void) | undefined;
  private _target: HTMLInputElement | HTMLTextAreaElement | null = null;
  private _bindings?: AbortController;
  private _restoringFocus = false;

  static get observedAttributes(): string[] {
    return ['decimal', 'disabled', 'confirm-label', 'delete-label', 'aria-label', 'random', 'extra-key', 'heading', 'hide-delete', 'hide-confirm', 'loading', 'popup', 'open'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; color: var(--hy-text-color, #eef0ff); background: var(--hy-number-keyboard-bg-color, var(--hy-surface-color, #10132f)); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
      :host([popup]) { position: fixed; inset: auto 0 0; z-index: var(--hy-number-keyboard-z-index, 1000); max-height: 100vh; max-height: 100dvh; overflow: auto; overscroll-behavior: contain; }
      :host([hidden]), :host([popup]:not([open])) { display: none; }
      .panel { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--hy-space-3, 6px); padding: var(--hy-space-5, 10px); }
      :host([safe-area-bottom]) .panel { padding-block-end: max(var(--hy-space-5, 10px), var(--hy-safe-area-bottom, env(safe-area-inset-bottom, 0px))); }
      button { min-inline-size: 0; min-block-size: max(48px, var(--hy-mobile-target-size, 44px)); border: 1px solid var(--hy-border-color, #343765); border-radius: var(--hy-radius-lg, 8px); color: inherit; background: var(--hy-surface-elevated-color, #181a40); font: inherit; touch-action: manipulation; cursor: pointer; }
      button[data-digit], button[data-key="."] { font-size: var(--hy-font-size-xl, 20px); font-variant-numeric: tabular-nums; }
      [part=heading] { text-align: center; padding-block-start: 8px; }
      [part=heading]:empty { display: none; }
      button[data-wide] { grid-column: span 2; }
      button[data-full] { grid-column: 1 / -1; }
      button[data-key="confirm"] { grid-column: 1 / -1; color: var(--hy-selected-text-color, #fff); background: var(--hy-accent-strong-color, #554cc6); }
      button:not(:disabled):active { filter: brightness(.9); }
      button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: 1px; }
      button:disabled { opacity: .5; cursor: default; }
      button[hidden] { display: none; }
    `;
    this._panel.className = 'panel'; this._panel.part.add('keys'); this._panel.setAttribute('role', 'group');
    // WebKit suppresses the tap's click when the preceding touch pointerdown is cancelled.
    this._panel.addEventListener('mousedown', event => {
      if (this.target?.matches(':focus') && event.target instanceof HTMLButtonElement) event.preventDefault();
    });
    for (const key of keys) {
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.key = key; button.textContent = key;
      button.toggleAttribute('data-digit', /^\d$/.test(key));
      button.part.add('key');
      if (key === 'delete' || key === 'confirm') button.part.add(key);
      button.addEventListener('click', () => {
        if (!button.disabled && !button.hidden) this._input(button.dataset.key as HYNumberKeyboardKey);
      });
      this._keys.set(key, button); this._panel.append(button);
    }
    this._title.part.add('heading');
    root.append(style, this._title, this._panel);
  }

  connectedCallback(): void {
    upgradeProperties(this, 'decimal', 'disabled', 'random', 'extraKey', 'loading', 'maxLength', 'value',
      'target', 'popup', 'open', 'closeOnOutside', 'closeOnConfirm');
    this._stopLocale = watchLocale(this, () => this._sync());
    this._sync();
    this._connectPopup();
  }
  disconnectedCallback(): void {
    this._bindings?.abort();
    this._stopLocale?.();
    this._stopLocale = undefined;
  }
  attributeChangedCallback(name: string): void {
    if (name === 'random') this.shuffle();
    if (name === 'popup' || name === 'open') this._connectPopup();
    this._sync();
  }

  get popup(): boolean { return this.hasAttribute('popup'); }
  set popup(value: boolean) { this.toggleAttribute('popup', Boolean(value)); }
  get open(): boolean { return this.hasAttribute('open'); }
  set open(value: boolean) { this.toggleAttribute('open', Boolean(value)); }
  get closeOnOutside(): boolean { return this.getAttribute('close-on-outside') !== 'false'; }
  set closeOnOutside(value: boolean) { this.setAttribute('close-on-outside', String(Boolean(value))); }
  get closeOnConfirm(): boolean { return this.getAttribute('close-on-confirm') !== 'false'; }
  set closeOnConfirm(value: boolean) { this.setAttribute('close-on-confirm', String(Boolean(value))); }
  /** The target is the source of truth while assigned. Use inputmode="none" to suppress the system keypad. */
  get target(): HTMLInputElement | HTMLTextAreaElement | null { return this._target; }
  set target(value: HTMLInputElement | HTMLTextAreaElement | null) {
    this._target = value instanceof HTMLInputElement || value instanceof HTMLTextAreaElement ? value : null;
    this._connectPopup();
  }

  private _editable(target: HTMLInputElement | HTMLTextAreaElement): boolean {
    return target.isConnected && target.ownerDocument === this.ownerDocument &&
      !target.matches(':disabled') && !target.readOnly && target.selectionStart !== null;
  }

  private _connectPopup(): void {
    this._bindings?.abort();
    if (!this.popup || !this.isConnected) return;
    this._bindings = new AbortController();
    const { signal } = this._bindings;
    const target = this.target;
    const observe = this.open && target?.isConnected && target.ownerDocument === this.ownerDocument;
    if (target) {
      const show = () => {
        // A pre-bound input may have joined the document while the popup stayed open.
        if (this.open && !observe && target.isConnected && target.ownerDocument === this.ownerDocument) this._connectPopup();
        if (!this._restoringFocus && !this.disabled && this._editable(target)) this._changeOpen(true, 'target');
      };
      target.addEventListener('focus', show, { signal });
      target.addEventListener('click', show, { signal });
    }
    if (!this.open) return;
    if (target && observe) {
      // A field can be unmounted independently of a shared popup, including from a shadow tree.
      const ancestors = new Set<Node>();
      const observer = new MutationObserver(records => {
        if (signal.aborted || this.target !== target) return;
        if (!target.isConnected || target.ownerDocument !== this.ownerDocument) {
          this.target = null;
          this._changeOpen(false, 'target-removed');
        } else if (records.some(record => [...record.removedNodes].some(node => ancestors.has(node)))) {
          watchAncestors();
        }
      });
      const watchAncestors = () => {
        observer.disconnect();
        ancestors.clear();
        for (let node: Node = target; node.parentNode || node instanceof ShadowRoot;) {
          ancestors.add(node);
          if (node instanceof ShadowRoot) node = node.host;
          else {
            node = node.parentNode!;
            observer.observe(node, { childList: true });
          }
        }
      };
      watchAncestors();
      signal.addEventListener('abort', () => observer.disconnect(), { once: true });
    }
    this.ownerDocument.addEventListener('pointerdown', event => {
      if (this.closeOnOutside && !event.composedPath().includes(this) && !(target && event.composedPath().includes(target))) {
        this._changeOpen(false, 'outside');
      }
    }, { capture: true, signal });
    this.ownerDocument.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || this.hidden) return;
      if (target && !event.composedPath().includes(target) && !event.composedPath().includes(this)) return;
      event.preventDefault();
      this._changeOpen(false, 'escape');
    }, { signal });
  }

  private _changeOpen(open: boolean, reason: 'target' | 'target-removed' | 'confirm' | 'outside' | 'escape'): void {
    if (!this.popup || this.open === open) return;
    const restore = !open && reason !== 'outside' && this.matches(':focus-within');
    this.open = open;
    if (restore && this.target?.isConnected) {
      this._restoringFocus = true;
      try { this.target.focus({ preventScroll: true }); } finally { this._restoringFocus = false; }
    }
    this.dispatchEvent(new CustomEvent('open-change', { detail: { open, reason }, bubbles: true, composed: true }));
  }

  get decimal(): boolean { return this.hasAttribute('decimal'); }
  set decimal(value: boolean) { this.toggleAttribute('decimal', Boolean(value)); }
  get value(): string { return this.target?.value ?? this.getAttribute('value') ?? ''; }
  set value(value: string) { if (this.target) this.target.value = value; else this.setAttribute('value', value); }
  get maxLength(): number { return Math.max(0, Math.trunc(finiteNumber(this.getAttribute('maxlength'), 0))); }
  set maxLength(value: number) { this.setAttribute('maxlength', String(value)); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }
  get loading(): boolean { return this.hasAttribute('loading'); }
  set loading(value: boolean) { this.toggleAttribute('loading', Boolean(value)); }
  get random(): boolean { return this.hasAttribute('random'); }
  set random(value: boolean) { this.toggleAttribute('random', Boolean(value)); }
  get extraKey(): 'X' | '00' | '' {
    const key = this.getAttribute('extra-key');
    return key === 'X' || key === '00' ? key : '';
  }
  set extraKey(value: 'X' | '00' | '') { this.setAttribute('extra-key', value); }
  private _input(key: HYNumberKeyboardKey): void {
    if (this.popup && !this.open) return;
    const target = this.target;
    const previousValue = this.value;
    const detail: HYNumberKeyboardInputDetail = { key };
    const bound = target || this.hasAttribute('value') || this.hasAttribute('maxlength');
    if (!this.dispatchEvent(new CustomEvent('key-input', { detail, bubbles: true, composed: true, cancelable: true }))) return;
    const stale = () => !this.isConnected || this.target !== target || this.value !== previousValue ||
      this.disabled || this.loading || (this.popup && !this.open) || (key !== 'confirm' && target && !this._editable(target));
    if (stale()) return;
    if (key === 'confirm') {
      if (this.closeOnConfirm) this._changeOpen(false, 'confirm');
      return;
    }
    if (!bound) return;
    const from = target?.selectionStart ?? previousValue.length;
    const to = target?.selectionEnd ?? from;
    let start = key === 'delete' && from === to ? Math.max(0, from - 1) : from;
    let end = to;
    // Iterate boundaries: WebKit's containing() can include the preceding digit at a surrogate pair.
    if (start < previousValue.length && /[^\x20-\x7e]/u.test(previousValue)) {
      for (const { index, segment } of graphemes(previousValue)) {
        const next = index + segment.length;
        if (start < next && start >= index) {
          if (start === end) end = index;
          start = index;
        }
        if (end <= next) {
          if (end > index) end = next;
          break;
        }
      }
    }
    const insertion = key === 'delete' ? '' : key;
    const value = previousValue.slice(0, start) + insertion + previousValue.slice(end);
    if (key === '.' && value.indexOf('.') !== value.lastIndexOf('.')) return;
    const exceedsLimit = () => key !== 'delete' && value.length >
      Math.min(this.maxLength || Infinity, target && target.maxLength >= 0 ? target.maxLength : Infinity);
    if (exceedsLimit()) return;
    if (target) {
      const options = { inputType: insertion ? 'insertText' : 'deleteContentBackward', data: insertion || null, bubbles: true, composed: true };
      if (start === end && !insertion) return;
      if (!target.dispatchEvent(new InputEvent('beforeinput', { ...options, cancelable: true })) || stale()) return;
      if (target.selectionStart !== from || target.selectionEnd !== to || exceedsLimit()) return;
      target.setRangeText(insertion, start, end, 'end');
      target.dispatchEvent(new InputEvent('input', options));
      if (this.target !== target || target.value !== value) return;
    } else this.value = value;
    if (value === previousValue) return;
    this.dispatchEvent(new CustomEvent('value-change', { detail: { value, previousValue, key }, bubbles: true, composed: true }));
  }
  shuffle(): void {
    const digits = keys.filter(key => /^\d$/.test(key));
    const order = [...digits];
    if (this.random) for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    digits.forEach((digit, i) => {
      const button = this._keys.get(digit)!;
      button.textContent = button.dataset.key = order[i]!;
    });
  }

  private _sync(): void {
    this._panel.setAttribute('aria-label', this.getAttribute('aria-label') ?? hyText(this, 'Number keyboard'));
    this._keys.get('delete')!.textContent = this.getAttribute('delete-label') ?? hyText(this, 'Delete');
    this._keys.get('confirm')!.textContent = this.getAttribute('confirm-label') ?? hyText(this, 'Confirm');
    this._title.textContent = this.getAttribute('heading') ?? '';
    const extra = this._keys.get('.')!;
    extra.hidden = !this.decimal && !this.extraKey;
    extra.textContent = extra.dataset.key = this.extraKey || '.';
    const hideDelete = this.hasAttribute('hide-delete');
    this._keys.get('delete')!.hidden = hideDelete;
    this._keys.get('confirm')!.hidden = this.hasAttribute('hide-confirm');
    this._keys.get('confirm')!.setAttribute('aria-busy', String(this.loading));
    this._keys.get('0')!.toggleAttribute('data-wide', extra.hidden !== hideDelete);
    this._keys.get('0')!.toggleAttribute('data-full', extra.hidden && hideDelete);
    for (const button of this._keys.values()) button.disabled = this.disabled || this.loading;
  }
}

export function defineNumberKeyboardComponents(): void {
  if (!customElements.get('hy-number-keyboard')) customElements.define('hy-number-keyboard', HYNumberKeyboard);
}
