import { upgradeProperties } from './internal/upgrade-properties.js';

/** Application landmark layout. Supply regions with the named slots and main content with the default slot. */
export class HYLayout extends HTMLElement {
  static get observedAttributes(): string[] { return ['aside-position', 'aside-width', 'sticky-header', 'main-label']; }
  private readonly _main = document.createElement('main');
  constructor() {
    super(); const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: grid; min-inline-size: 0; min-block-size: 0; grid-template: 'header header' auto 'aside main' minmax(0,1fr) 'footer footer' auto / auto minmax(0,1fr); color: var(--hy-text-color, #eef3ff); }
      :host([aside-position="end"]) { grid-template-areas: 'header header' 'main aside' 'footer footer'; grid-template-columns: minmax(0,1fr) auto; }
      header { grid-area: header; } main { grid-area: main; min-inline-size: 0; min-block-size: 0; }
      aside { grid-area: aside; inline-size: var(--hy-layout-aside-width, 15rem); max-inline-size: 45vw; min-inline-size: 0; }
      footer { grid-area: footer; } [hidden] { display: none !important; }
      :host([sticky-header]) header { position: sticky; inset-block-start: 0; z-index: var(--hy-layout-header-z-index, 1); }
      @media (max-width: 540px) {
        :host(:not([responsive="false"])) { grid-template: 'header' auto 'aside' auto 'main' minmax(0,1fr) 'footer' auto / minmax(0,1fr); }
        :host(:not([responsive="false"])) aside { inline-size: auto; max-inline-size: none; }
      }
    `;
    const regions = [['header', document.createElement('header')], ['aside', document.createElement('aside')], ['', this._main], ['footer', document.createElement('footer')]] as const;
    root.append(style);
    for (const [name, region] of regions) {
      const slot = document.createElement('slot'); slot.name = name; region.part.add(name || 'main');
      if (name) {
        const sync = () => { region.hidden = !slot.assignedNodes().some(node => node instanceof Element || Boolean(node.textContent?.trim())); };
        region.hidden = true; slot.addEventListener('slotchange', sync);
      }
      region.append(slot); root.append(region);
    }
  }
  connectedCallback(): void {
    upgradeProperties(this, 'asideWidth', 'asidePosition', 'stickyHeader', 'responsive');
  }
  /** Stack the sidebar above the main content on viewports up to 540px wide. */
  get responsive(): boolean { return this.getAttribute('responsive') !== 'false'; }
  set responsive(value: boolean) { this.setAttribute('responsive', String(Boolean(value))); }
  attributeChangedCallback(): void {
    const label = this.getAttribute('main-label');
    if (label) this._main.setAttribute('aria-label', label); else this._main.removeAttribute('aria-label');
    const width = this.asideWidth;
    this.shadowRoot?.querySelector('aside')?.style.setProperty('--hy-layout-aside-width', width && CSS.supports('width', width) ? width : '');
  }
  get asidePosition(): 'start' | 'end' { return this.getAttribute('aside-position') === 'end' ? 'end' : 'start'; }
  set asidePosition(value: 'start' | 'end') { this.setAttribute('aside-position', value); }
  get asideWidth(): string { return this.getAttribute('aside-width') ?? ''; }
  set asideWidth(value: string | number) { this.setAttribute('aside-width', typeof value === 'number' ? `${value}px` : value); }
  get stickyHeader(): boolean { return this.hasAttribute('sticky-header'); }
  set stickyHeader(value: boolean) { this.toggleAttribute('sticky-header', value); }
}
export function defineLayoutComponents(): void { if (!customElements.get('hy-layout')) customElements.define('hy-layout', HYLayout); }
