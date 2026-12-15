import { upgradeProperties } from './internal/upgrade-properties.js';

/** Applies native safe-area padding through overridable theme custom properties. */
export class HYSafeArea extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; box-sizing: border-box; }
      :host([hidden]) { display: none; }
      :host(:not([edges])), :host([edges~="bottom"]), :host([edges~="all"]) {
        padding-bottom: var(--hy-safe-area-bottom, env(safe-area-inset-bottom, 0px));
      }
      :host([edges~="top"]), :host([edges~="all"]) {
        padding-top: var(--hy-safe-area-top, env(safe-area-inset-top, 0px));
      }
      :host([edges~="left"]), :host([edges~="all"]) {
        padding-left: var(--hy-safe-area-left, env(safe-area-inset-left, 0px));
      }
      :host([edges~="right"]), :host([edges~="all"]) {
        padding-right: var(--hy-safe-area-right, env(safe-area-inset-right, 0px));
      }
      :host([consume]:is(:not([edges]), [edges~="bottom"], [edges~="all"])) slot { --hy-safe-area-bottom: 0px; }
      :host([consume]:is([edges~="top"], [edges~="all"])) slot { --hy-safe-area-top: 0px; }
      :host([consume]:is([edges~="left"], [edges~="all"])) slot { --hy-safe-area-left: 0px; }
      :host([consume]:is([edges~="right"], [edges~="all"])) slot { --hy-safe-area-right: 0px; }
    `;
    root.append(style, document.createElement('slot'));
  }

  connectedCallback(): void { upgradeProperties(this, 'edges', 'consume'); }

  get consume(): boolean { return this.hasAttribute('consume'); }
  set consume(value: boolean) { this.toggleAttribute('consume', value); }
  get edges(): string { return this.getAttribute('edges') ?? 'bottom'; }
  set edges(value: string) { this.setAttribute('edges', value); }
}

export function defineSafeAreaComponents(): void {
  if (!customElements.get('hy-safe-area')) customElements.define('hy-safe-area', HYSafeArea);
}
