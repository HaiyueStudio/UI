import { syncLayoutLength } from './internal/layout.js';

export type HYSpaceDirection = 'row' | 'column';
export type HYSpaceAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
export type HYSpaceJustify = 'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly';

export class HYSpace extends HTMLElement {
  static readonly observedAttributes = ['align', 'justify', 'gap'];
  constructor() {
    super();
    const style = document.createElement('style');
    style.textContent = `
      :host {
        --_hy-space-align: center;
        --_hy-space-justify: start;
        --_hy-layout-gap: var(--hy-space-4, 8px);
        display: flex; align-items: var(--_hy-space-align, center); justify-content: var(--_hy-space-justify, start);
        gap: var(--_hy-layout-gap, var(--hy-space-4, 8px)); min-inline-size: 0;
      }
      :host([direction="column"]) { flex-direction: column; }
      :host([wrap]) { flex-wrap: wrap; }
      :host([inline]) { display: inline-flex; }
      :host([hidden]) { display: none; }
    `;
    this.attachShadow({ mode: 'open' }).append(style, document.createElement('slot'));
  }
  get direction(): HYSpaceDirection { return this.getAttribute('direction') === 'column' ? 'column' : 'row'; }
  set direction(value: HYSpaceDirection) { this.setAttribute('direction', value); }
  get align(): HYSpaceAlign {
    const value = this.getAttribute('align');
    return value === 'start' || value === 'end' || value === 'stretch' || value === 'baseline' ? value : 'center';
  }
  set align(value: HYSpaceAlign) { this.setAttribute('align', value); }
  get justify(): HYSpaceJustify {
    const value = this.getAttribute('justify');
    return value === 'center' || value === 'end' || value === 'space-between' || value === 'space-around' || value === 'space-evenly' ? value : 'start';
  }
  set justify(value: HYSpaceJustify) { this.setAttribute('justify', value); }
  get wrap(): boolean { return this.hasAttribute('wrap'); }
  set wrap(value: boolean) { this.toggleAttribute('wrap', Boolean(value)); }
  get gap(): string { return this.getAttribute('gap') ?? ''; }
  set gap(value: string | number) { this.setAttribute('gap', String(value)); }
  attributeChangedCallback(name: string): void {
    if (name === 'gap') syncLayoutLength(this, name);
    else this.style.setProperty(`--_hy-space-${name}`, name === 'align' ? this.align : this.justify);
  }
}

export function defineSpaceComponents(): void {
  if (!customElements.get('hy-space')) customElements.define('hy-space', HYSpace);
}
