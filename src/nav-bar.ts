import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

/** Mobile page header with a centered heading and leading/trailing actions. */
export class HYNavBar extends HTMLElement {
  private readonly _heading = document.createElement('span');
  private readonly _back = document.createElement('button');
  private _stopLocale: (() => void) | undefined;

  static get observedAttributes(): string[] { return ['heading', 'back', 'back-label']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; color: var(--hy-text-color, #eef0ff); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
        header { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr); align-items: center; gap: var(--hy-space-2, 4px); padding-inline: var(--hy-space-4, 8px); border-block-end: 1px solid var(--hy-border-color, #343765); background: var(--hy-nav-bar-bg-color, var(--hy-surface-elevated-color, #181a40)); }
        :host([safe-area-top]) header { padding-block-start: env(safe-area-inset-top, 0px); }
        .heading { display: block; text-align: center; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; font-weight: var(--hy-font-weight-semibold, 600); }
        .side { display: flex; align-items: center; min-inline-size: 0; min-block-size: var(--hy-mobile-target-size, 44px); }
        .end { justify-content: end; }
        button { display: inline-grid; place-items: center; inline-size: var(--hy-mobile-target-size, 44px); block-size: var(--hy-mobile-target-size, 44px); border: 0; background: transparent; color: inherit; cursor: pointer; }
        button[hidden] { display: none; }
        button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
        svg { width: 20px; height: 20px; }
        button:dir(rtl) svg { transform: scaleX(-1); }
      </style>
      <header part="bar">
        <div class="side" part="start"><slot name="start"></slot></div>
        <span class="heading" part="heading"><slot name="heading"></slot></span>
        <div class="side end" part="end"><slot name="end"></slot></div>
      </header>`;
    root.querySelector('slot[name="heading"]')!.append(this._heading);
    this._back.type = 'button';
    this._back.part.add('back');
    this._back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    root.querySelector('slot[name="start"]')!.append(this._back);
    this._back.addEventListener('click', () => {
      if (this.back) this.dispatchEvent(new CustomEvent('back-request', { bubbles: true, composed: true }));
    });
  }

  connectedCallback(): void {
    upgradeProperties(this, 'heading', 'back');
    this._stopLocale = watchLocale(this, () => this._sync());
    this._sync();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = undefined; }
  attributeChangedCallback(): void { this._sync(); }

  get heading(): string { return this.getAttribute('heading') ?? ''; }
  set heading(value: string) { this.setAttribute('heading', value); }
  get back(): boolean { return this.hasAttribute('back'); }
  set back(value: boolean) { this.toggleAttribute('back', value); }

  private _sync(): void {
    this._heading.textContent = this.heading;
    this._back.hidden = !this.back;
    this._back.setAttribute('aria-label', this.getAttribute('back-label') || hyText(this, 'Back'));
  }
}

export function defineNavBarComponents(): void {
  if (!customElements.get('hy-nav-bar')) customElements.define('hy-nav-bar', HYNavBar);
}
