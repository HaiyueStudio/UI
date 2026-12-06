import { hyText, watchLocale } from './internal/locale.js';

export class HYPageHeader extends HTMLElement {
  static get observedAttributes(): string[] { return ['heading', 'subtitle', 'back-label', 'hide-back']; }
  private readonly _heading = document.createTextNode('');
  private readonly _subtitle = document.createTextNode('');
  private readonly _back = document.createElement('button');
  private _stopLocale: (() => void) | undefined;
  constructor() {
    super(); const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display:block; min-inline-size:0; color:var(--hy-text-color,#eef3ff); font-family:var(--hy-font-family,system-ui,sans-serif); }
      header { display:grid; gap:var(--hy-space-4,8px); }
      .row { display:flex; flex-wrap:wrap; align-items:center; gap:var(--hy-space-4,8px); }
      .copy { flex:1; min-inline-size:0; }
      h1, p { margin:0; overflow-wrap:anywhere; } h1 { font-size:var(--hy-font-size-xl,20px); }
      p { color:var(--hy-secondary-text-color,#aebbd0); font-size:var(--hy-font-size-sm,12px); }
      button { min-block-size:var(--hy-default-control-height,32px); border:1px solid var(--hy-border-color,#3d4654); border-radius:var(--hy-radius-sm,4px); color:inherit; background:var(--hy-surface-color,#171d27); cursor:pointer; }
      button:focus-visible { outline:2px solid var(--hy-focus-border-color,#79a8ff); }
      [hidden] { display:none !important; }
    `;
    const header = document.createElement('header'); header.part.add('header');
    const row = document.createElement('div'); row.className = 'row';
    const copy = document.createElement('div'); copy.className = 'copy';
    const h1 = document.createElement('h1'); h1.part.add('heading');
    const subtitle = document.createElement('p'); subtitle.part.add('subtitle');
    const slot = (name: string, fallback?: Node) => {
      const slot = document.createElement('slot'); slot.name = name;
      if (fallback) slot.append(fallback);
      return slot;
    };
    h1.append(slot('heading', this._heading)); subtitle.append(slot('subtitle', this._subtitle));
    copy.append(h1, subtitle);
    this._back.type = 'button'; this._back.part.add('back');
    const arrow = document.createElement('span'); arrow.textContent = '‹'; arrow.setAttribute('aria-hidden', 'true');
    this._back.append(slot('back-icon', arrow));
    this._back.addEventListener('click', () => this.dispatchEvent(new Event('back', { bubbles: true, composed: true })));
    row.append(this._back, copy, slot('extra'));
    header.append(slot('breadcrumb'), row, document.createElement('slot'));
    root.append(style, header);
  }
  connectedCallback(): void { this._stopLocale = watchLocale(this, this._sync); this._sync(); }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = undefined; }
  attributeChangedCallback(): void { this._sync(); }
  get heading(): string { return this.getAttribute('heading') ?? ''; }
  set heading(value: string) { this.setAttribute('heading', value); }
  get subtitle(): string { return this.getAttribute('subtitle') ?? ''; }
  set subtitle(value: string) { this.setAttribute('subtitle', value); }
  get hideBack(): boolean { return this.hasAttribute('hide-back'); }
  set hideBack(value: boolean) { this.toggleAttribute('hide-back', value); }
  private _sync = (): void => {
    this._heading.data = this.heading;
    this._subtitle.data = this.subtitle;
    this._back.hidden = this.hideBack;
    this._back.setAttribute('aria-label', this.getAttribute('back-label') || hyText(this, 'Back'));
  };
}
export function definePageHeaderComponents(): void { if (!customElements.get('hy-page-header')) customElements.define('hy-page-header', HYPageHeader); }
