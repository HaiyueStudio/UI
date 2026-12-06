import { finiteNumber } from './internal/numbers.js';
import { hyText } from './internal/locale.js';

export type HYTypographyTag = 'span' | 'p' | 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
export interface HYTypographyEditDetail { readonly value: string; readonly previous: string; }

export class HYTypography extends HTMLElement {
  static get observedAttributes(): string[] { return ['value', 'as', 'lines', 'editable', 'copyable', 'expanded', 'tone']; }
  private _content: HTMLElement = document.createElement('span');
  private readonly _slot = document.createElement('slot');
  private readonly _value = document.createElement('span');
  private readonly _editor = document.createElement('textarea');
  private readonly _copy = document.createElement('button');
  private readonly _edit = document.createElement('button');
  private readonly _expand = document.createElement('button');
  private readonly _save = document.createElement('button');
  private readonly _cancel = document.createElement('button');
  private readonly _status = document.createElement('span');
  private readonly _observer = new ResizeObserver(() => this._syncExpand());
  private readonly _contentObserver = new MutationObserver(() => this._sync());
  private _editing = false;
  private _editSession = 0;
  private _original = '';

  constructor() {
    super(); const root = this.attachShadow({ mode: 'open' }); const style = document.createElement('style');
    style.textContent = `
      :host { display:block; min-inline-size:0; color:var(--hy-text-color,#eef3ff); font:inherit; line-height:var(--hy-line-height-relaxed,1.5); }
      :host([tone="muted"]) { color:var(--hy-muted-text-color,#8290a3); } :host([tone="danger"]) { color:var(--hy-error-color,#d95d72); }
      .text { display:block; margin:0; white-space:pre-wrap; overflow-wrap:anywhere; }
      .text[data-clamp] { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:var(--_lines); overflow:hidden; }
      .actions { display:flex; flex-wrap:wrap; gap:var(--hy-space-2,4px); }
      button, textarea { color:inherit; font:inherit; border:1px solid var(--hy-border-color,#3d4654); border-radius:var(--hy-radius-sm,4px); background:var(--hy-surface-color,#171d27); }
      button { cursor:pointer; } textarea { box-sizing:border-box; inline-size:100%; resize:vertical; }
      :focus-visible { outline:2px solid var(--hy-focus-border-color,#79a8ff); } [hidden] { display:none !important; }
    `;
    this._content.className = 'text'; this._content.part.add('text'); this._content.append(this._slot, this._value);
    this._editor.part.add('editor');
    this._status.setAttribute('role', 'status');
    const actions = document.createElement('div'); actions.className = 'actions'; actions.part.add('actions');
    for (const [button, part] of [[this._copy, 'copy'], [this._edit, 'edit'], [this._expand, 'expand'], [this._save, 'save'], [this._cancel, 'cancel']] as const) {
      button.type = 'button'; button.part.add(part); actions.append(button);
    }
    root.append(style, this._content, this._editor, actions, this._status);
    this._slot.addEventListener('slotchange', this._sync);
    this._copy.addEventListener('click', () => { void this.copy(); });
    this._edit.addEventListener('click', () => this.beginEdit());
    this._expand.addEventListener('click', () => { this.expanded = !this.expanded; this.dispatchEvent(new CustomEvent('expand-change', { detail: { expanded: this.expanded }, bubbles: true, composed: true })); });
    this._save.addEventListener('click', () => this.commitEdit());
    this._cancel.addEventListener('click', () => this.cancelEdit());
    this._editor.addEventListener('keydown', event => {
      if (event.isComposing) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); this.cancelEdit(); }
      else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); this.commitEdit(); }
    });
  }
  connectedCallback(): void {
    this._observer.observe(this._content);
    this._contentObserver.observe(this, { subtree: true, childList: true, characterData: true, attributes: true });
    this._sync();
  }
  disconnectedCallback(): void { this._observer.disconnect(); this._contentObserver.disconnect(); this._editing = false; }
  attributeChangedCallback(): void { if (!this.editable) this._editing = false; this._sync(); }
  get value(): string {
    const explicit = this.getAttribute('value');
    if (explicit !== null) return explicit;
    let text = '';
    let blockEnd = false;
    const append = (value: string) => {
      if (!value) return;
      if (blockEnd && text && !text.endsWith('\n') && !value.startsWith('\n')) text += '\n';
      blockEnd = false;
      text += value;
    };
    const read = (node: Node, visible: boolean): void => {
      if (node instanceof Text) { if (visible) append(node.data); return; }
      if (!(node instanceof Element)) return;
      const { display, visibility } = getComputedStyle(node);
      if (display === 'none') return;
      const shown = visibility === 'visible';
      if (node.matches('br')) { if (shown) append('\n'); return; }
      const block = /^(block|flow-root|list-item|flex|grid|table)/u.test(display);
      const start = text.length;
      const previousEnd = blockEnd;
      if (block && text) blockEnd = true;
      for (const child of node.childNodes) read(child, shown);
      if (block) blockEnd = text.length > start || previousEnd;
    };
    const visible = getComputedStyle(this).visibility === 'visible';
    for (const node of this._slot.assignedNodes({ flatten: true })) read(node, visible);
    return text;
  }
  set value(value: string) { this.setAttribute('value', value); }
  get as(): HYTypographyTag { const tag = this.getAttribute('as') ?? 'span'; return /^(span|p|div|h[1-6])$/u.test(tag) ? tag as HYTypographyTag : 'span'; }
  set as(value: HYTypographyTag) { this.setAttribute('as', value); }
  get lines(): number { return Math.max(0, Math.min(30, Math.floor(finiteNumber(this.getAttribute('lines'), 0)))); }
  set lines(value: number) { this.setAttribute('lines', String(value)); }
  get editable(): boolean { return this.hasAttribute('editable'); }
  set editable(value: boolean) { this.toggleAttribute('editable', value); }
  get copyable(): boolean { return this.hasAttribute('copyable'); }
  set copyable(value: boolean) { this.toggleAttribute('copyable', value); }
  get expanded(): boolean { return this.hasAttribute('expanded'); }
  set expanded(value: boolean) { this.toggleAttribute('expanded', value); }
  beginEdit(): boolean {
    if (!this.editable || this._editing || !this.isConnected) return false;
    this._editSession++; this._editing = true; this._original = this.value; this._editor.value = this._original;
    this._sync(); this._editor.focus(); this._editor.select(); return true;
  }
  commitEdit(): boolean {
    if (!this._editing) return false;
    const session = this._editSession;
    const current = this.value;
    const detail = { value: this._editor.value, previous: this._original };
    if (!this.dispatchEvent(new CustomEvent<HYTypographyEditDetail>('before-edit-commit', { detail, bubbles: true, composed: true, cancelable: true }))) return false;
    if (!this._editing || !this.isConnected || session !== this._editSession || current !== this.value) return false;
    this._editing = false; this.value = detail.value; this._sync(); this._edit.focus();
    if (detail.value !== detail.previous) this.dispatchEvent(new CustomEvent<HYTypographyEditDetail>('edit-change', { detail, bubbles: true, composed: true }));
    return true;
  }
  cancelEdit(): void { if (this._editing) { this._editing = false; this._sync(); this._edit.focus(); } }
  async copy(): Promise<boolean> {
    const value = this.value;
    if (!this.copyable || !value.trim() || !this.isConnected) return false;
    try {
      await this.ownerDocument.defaultView!.navigator.clipboard.writeText(value);
      this._status.textContent = hyText(this, 'Copied');
      this.dispatchEvent(new CustomEvent('copy-success', { detail: { value }, bubbles: true, composed: true }));
      return true;
    } catch (error) {
      this._status.textContent = hyText(this, 'Copy failed');
      this.dispatchEvent(new CustomEvent('copy-error', { detail: { error }, bubbles: true, composed: true }));
      return false;
    }
  }
  private _sync = (): void => {
    if (this._content.localName !== this.as) {
      const replacement = this.ownerDocument.createElement(this.as);
      replacement.className = 'text'; replacement.part.add('text');
      this._observer.unobserve(this._content);
      replacement.append(this._slot, this._value);
      this._content.replaceWith(replacement);
      this._content = replacement;
      if (this.isConnected) this._observer.observe(replacement);
    }
    this._value.textContent = this.getAttribute('value') ?? '';
    this._slot.hidden = this.hasAttribute('value');
    this._value.hidden = !this._slot.hidden;
    const heading = /^h([1-6])$/u.exec(this.as)?.[1];
    this._content.style.fontSize = heading ? 'var(--hy-font-size-xl,20px)' : '';
    this._content.style.fontWeight = heading ? 'var(--hy-font-weight-semibold,600)' : '';
    this._content.hidden = this._editing; this._editor.hidden = !this._editing;
    this._content.toggleAttribute('data-clamp', this.lines > 0 && !this.expanded);
    this._content.style.setProperty('--_lines', String(this.lines));
    this._editor.setAttribute('aria-label', hyText(this, 'Edit text'));
    this._copy.textContent = hyText(this, 'Copy'); this._copy.hidden = !this.copyable || this._editing || !this.value.trim();
    this._edit.textContent = hyText(this, 'Edit'); this._edit.hidden = !this.editable || this._editing;
    this._save.textContent = hyText(this, 'Save'); this._cancel.textContent = hyText(this, 'Cancel');
    this._save.hidden = this._cancel.hidden = !this._editing;
    this._syncExpand();
  };
  private _syncExpand(): void {
    const lineHeight = Number.parseFloat(getComputedStyle(this._content).lineHeight);
    const overflows = this.expanded ? this._content.scrollHeight > lineHeight * this.lines + 1 : this._content.scrollHeight > this._content.clientHeight + 1;
    this._expand.hidden = !this.lines || this._editing || !overflows;
    this._expand.textContent = hyText(this, this.expanded ? 'Collapse' : 'Expand');
    this._expand.setAttribute('aria-expanded', String(this.expanded));
  }
}
export function defineTypographyComponents(): void { if (!customElements.get('hy-typography')) customElements.define('hy-typography', HYTypography); }
