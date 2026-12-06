import { HYFloatActionBase } from './internal/float-action.js';
export type { HYFloatAction } from './internal/float-action.js';

export class HYFloatButton extends HYFloatActionBase {}

export class HYFloatButtonGroup extends HTMLElement {
  constructor() {
    super(); const root = this.attachShadow({ mode: 'open' }); const style = document.createElement('style');
    style.textContent = `
      :host { position:fixed; z-index:var(--hy-float-z-index,var(--hy-popup-z-index,20)); inset-inline-end:var(--hy-float-inline-offset,24px); inset-block-end:var(--hy-float-block-offset,24px); display:flex; flex-direction:column; align-items:end; gap:var(--hy-space-3,6px); }
      :host([inline]) { position:static; } :host([hidden]) { display:none; }
      ::slotted(*) { position:static; } ::slotted([hidden]), ::slotted([data-offscreen]) { display:none; }
    `;
    root.append(style, document.createElement('slot'));
  }
}

export function defineFloatButtonComponents(): void {
  if (!customElements.get('hy-float-button')) customElements.define('hy-float-button', HYFloatButton);
  if (!customElements.get('hy-float-button-group')) customElements.define('hy-float-button-group', HYFloatButtonGroup);
}
