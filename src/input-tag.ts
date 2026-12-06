import { decodeStringList, encodeStringList, HYEditableValue, HY_EDITOR_STYLES, HY_VALUE_ATTRIBUTES } from './internal/editable-value.js';
import { HY_TOKEN_SEPARATORS, readTokenSeparators, splitTokens } from './internal/selection-tokens.js';
import { hyText } from './internal/locale.js';

export interface HYInputTagChangeDetail { readonly value: readonly string[]; }

export class HYInputTag extends HYEditableValue<string[], HTMLInputElement> {
  static get observedAttributes(): string[] { return [...HY_VALUE_ATTRIBUTES, 'placeholder', 'max-count', 'token-separators']; }
  private readonly _tags = document.createElement('span');
  private _composing = false;
  private _signature = '';

  constructor() {
    super(document.createElement('input'));
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = HY_EDITOR_STYLES + `
      :host { min-inline-size: 12rem; }
      [part="control"] { display: flex; box-sizing: border-box; min-block-size: var(--hy-default-control-height, var(--hy-control-height-sm, 28px)); align-items: center; flex-wrap: wrap; gap: var(--hy-space-2, 4px); padding: var(--hy-space-2, 4px); border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-radius-sm, 4px); background: var(--hy-input-bg-color, #171d27); }
      [part="tags"] { display: contents; }
      [part="tag"] { display: inline-flex; align-items: center; gap: var(--hy-space-2, 4px); padding-inline: var(--hy-space-3, 6px); background: var(--hy-hover-bg-color, #293447); border-radius: var(--hy-radius-xs, 2px); overflow-wrap: anywhere; }
      [part="remove"], input { border: 0; background: transparent; }
      input { flex: 1; min-inline-size: 5em; inline-size: 8em; }
    `;
    const control = document.createElement('div');
    control.part.add('control');
    this._tags.part.add('tags');
    this.anchor.part.add('input');
    this.anchor.autocomplete = 'off';
    control.append(this._tags, this.anchor);
    root.append(style, control);
    this.anchor.addEventListener('compositionstart', () => { this._composing = true; });
    this.anchor.addEventListener('compositionend', () => { this._composing = false; this._readTokens(false); });
    this.anchor.addEventListener('input', () => { if (!this._composing) this._readTokens(false); });
    this.anchor.addEventListener('paste', event => {
      if (this.readOnly || this.disabled || this._composing) return;
      const pasted = event.clipboardData?.getData('text/plain') ?? '';
      if (splitTokens(pasted, this.tokenSeparators).length < 2) return;
      const before = this.anchor.value.slice(0, this.anchor.selectionStart ?? 0);
      const after = this.anchor.value.slice(this.anchor.selectionEnd ?? this.anchor.value.length);
      event.preventDefault();
      this.anchor.value = before + pasted + after;
      this._readTokens(true);
    });
    this.anchor.addEventListener('keydown', event => {
      if (this.disabled || this.readOnly || event.isComposing || this._composing) return;
      if (event.key === 'Enter' && this.anchor.value.trim()) {
        event.preventDefault();
        this._readTokens(true);
      } else if (event.key === 'Backspace' && !this.anchor.value && this.value.length) {
        event.preventDefault();
        this.commit(this.value.slice(0, -1));
      }
    });
  }
  get values(): string[] { return this.value; }
  set values(value: readonly string[]) { this.value = [...value]; }
  get maxCount(): number {
    const value = Number(this.getAttribute('max-count'));
    return Number.isInteger(value) && value > 0 ? value : Infinity;
  }
  set maxCount(value: number) { if (Number.isSafeInteger(value) && value > 0) this.setAttribute('max-count', String(value)); else this.removeAttribute('max-count'); }
  get tokenSeparators(): string[] { return readTokenSeparators(this, HY_TOKEN_SEPARATORS); }
  set tokenSeparators(value: readonly string[]) { this.setAttribute('token-separators', JSON.stringify(value)); }
  protected decode(value: string): string[] { return decodeStringList(value).slice(0, this.maxCount); }
  protected encode(value: string[]): string { return encodeStringList(value.map(tag => tag.trim())); }
  override formResetCallback(): void { this.anchor.value = ''; super.formResetCallback(); }
  private _readTokens(all: boolean): void {
    if (this.disabled || this.readOnly) return;
    const items = splitTokens(this.anchor.value, this.tokenSeparators);
    if (!all && items.length < 2) return;
    this.anchor.value = all ? '' : items.pop() ?? '';
    this.commit([...new Set([...this.value, ...items.map(value => value.trim()).filter(Boolean)])].slice(0, this.maxCount));
  }
  protected renderValue(): void {
    const values = this.value;
    const signature = JSON.stringify([values, this.disabled, this.readOnly, hyText(this, 'Remove {0}')]);
    if (signature !== this._signature) {
      this._signature = signature;
      this._tags.replaceChildren(...values.map(value => {
        const tag = document.createElement('span');
        tag.part.add('tag');
        tag.textContent = value;
        const button = document.createElement('button');
        button.type = 'button'; button.part.add('remove'); button.textContent = '×';
        button.setAttribute('aria-label', hyText(this, 'Remove {0}', value));
        button.disabled = this.disabled || this.readOnly;
        button.addEventListener('click', () => { this.commit(this.value.filter(item => item !== value)); this.focus(); });
        tag.append(button);
        return tag;
      }));
    }
    this.anchor.disabled = this.disabled;
    this.anchor.readOnly = this.readOnly;
    this.anchor.placeholder = this.getAttribute('placeholder') ?? hyText(this, 'Add a tag');
    this.anchor.setAttribute('aria-label', this.getAttribute('aria-label') ?? hyText(this, 'Tags'));
    this.syncList(values);
  }
}

export function defineInputTagComponents(): void {
  if (!customElements.get('hy-input-tag')) customElements.define('hy-input-tag', HYInputTag);
}
