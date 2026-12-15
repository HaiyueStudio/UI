import { HYBarPlaceholder } from './internal/mobile-navigation.js';
import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

/** Mobile page header with a centered heading and leading/trailing actions. */
export class HYNavBar extends HTMLElement {
  private readonly _heading = document.createElement('span');
  private readonly _back = document.createElement('button');
  private _stopLocale: (() => void) | undefined;

  private readonly _placeholder: HYBarPlaceholder;
  get fixed(): boolean { return this.hasAttribute('fixed'); }
  set fixed(value: boolean) { this.toggleAttribute('fixed', value); }
  get placeholder(): boolean { return this.hasAttribute('placeholder'); }
  set placeholder(value: boolean) { this.toggleAttribute('placeholder', value); }

  static get observedAttributes(): string[] { return ['fixed', 'placeholder', 'heading-clickable', 'heading', 'back', 'back-label', 'back-text', 'back-disabled', 'action-text', 'action-disabled']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; color: var(--hy-text-color, #eef0ff); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
        header { --_height: var(--hy-nav-bar-height, var(--hy-mobile-target-size, 40px)); display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr); align-items: center; gap: var(--hy-space-2, 4px); padding-inline: var(--hy-space-4, 8px); box-shadow: inset 0 -1px var(--hy-border-color, #343765); background: var(--hy-nav-bar-bg-color, var(--hy-surface-elevated-color, #181a40)); }
        :host([safe-area-top]) header { padding-block-start: var(--hy-safe-area-top, env(safe-area-inset-top, 0px)); }
        .heading { display: block; text-align: center; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; font-weight: var(--hy-font-weight-semibold, 600); }
        .side { display: flex; align-items: center; min-inline-size: 0; min-block-size: var(--_height); }
        :host([fixed][placeholder]) { block-size: var(--_reserved, 0px); }
      :host([fixed]) header { position: fixed; inset-inline: 0; inset-block-start: var(--hy-nav-bar-offset, 0px); z-index: var(--hy-nav-bar-z-index, 1);  }
      :host([sticky]:not([fixed])) { position: sticky; inset-block-start: var(--hy-nav-bar-offset, 0px); z-index: var(--hy-nav-bar-z-index, 1); }
        :host([border="false"]) header { box-shadow: none; }
        .end { justify-content: end; }
        button { display: inline-flex; align-items: center; justify-content: center; min-inline-size: min(100%, var(--hy-mobile-target-size, 44px)); max-inline-size: 100%; block-size: var(--_height); padding: 0; border: 0; background: transparent; color: inherit; cursor: pointer; }
        [part=heading-button] { display: block; margin-inline: auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: inherit; }
        button span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        button svg { flex: none; }
        button:disabled { opacity: .45; cursor: default; }
        button[hidden] { display: none; }
        button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
        svg { width: 20px; height: 20px; }
        button:dir(rtl) svg { transform: scaleX(-1); }
      </style>
      <header part="bar">
        <div class="side" part="start"><slot name="start"></slot></div>
        <span class="heading" part="heading"><slot name="heading"></slot></span>
        <div class="side end" part="end"><slot name="end"><button type="button" part="action"><span></span></button></slot></div>
      </header>`;
    const title = root.querySelector('slot[name="heading"]')!;
    title.append(this._heading);
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.part.add('heading-button');
    trigger.addEventListener('click', () => this.dispatchEvent(new CustomEvent('heading-request', { bubbles: true, composed: true })));
    title.append(trigger);
    this._back.type = 'button';
    this._back.part.add('back');
    this._back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span>';
    root.querySelector('[part=action]')!.addEventListener('click', () => {
      if (!this.actionDisabled && this.actionText) this.dispatchEvent(new CustomEvent('action-request', { bubbles: true, composed: true }));
    });
    root.querySelector('slot[name="start"]')!.append(this._back);
    this._back.addEventListener('click', () => {
      if (this.back && !this.backDisabled) this.dispatchEvent(new CustomEvent('back-request', { bubbles: true, composed: true }));
    });
    this._placeholder = new HYBarPlaceholder(this, root.querySelector('header')!);
  }

  connectedCallback(): void {
    this._placeholder.sync();
    upgradeProperties(this, 'fixed', 'placeholder', 'heading', 'back', 'actionText', 'backText', 'backDisabled', 'actionDisabled');
    this._stopLocale = watchLocale(this, () => this._sync());
    this._sync();
  }
  disconnectedCallback(): void { this._placeholder.sync(); this._stopLocale?.(); this._stopLocale = undefined; }
  attributeChangedCallback(name: string): void {
    if (name === 'fixed' || name === 'placeholder') this._placeholder.sync();
    else this._sync();
  }

  get heading(): string { return this.getAttribute('heading') ?? ''; }
  set heading(value: string) { this.setAttribute('heading', value); }
  get back(): boolean { return this.hasAttribute('back'); }
  set back(value: boolean) { this.toggleAttribute('back', value); }

  get backText(): string { return this.getAttribute('back-text') ?? ''; }
  set backText(value: string) { this.setAttribute('back-text', value); }
  get actionText(): string { return this.getAttribute('action-text') ?? ''; }
  set actionText(value: string) { this.setAttribute('action-text', value); }
  get backDisabled(): boolean { return this.hasAttribute('back-disabled'); }
  set backDisabled(value: boolean) { this.toggleAttribute('back-disabled', Boolean(value)); }
  get actionDisabled(): boolean { return this.hasAttribute('action-disabled'); }
  set actionDisabled(value: boolean) { this.toggleAttribute('action-disabled', Boolean(value)); }

  private _sync(): void {
    const action = this.shadowRoot!.querySelector<HTMLButtonElement>('[part=action]')!;
    action.hidden = !this.actionText;
    action.disabled = this.actionDisabled;
    action.querySelector('span')!.textContent = this.actionText;
    this._back.disabled = this.backDisabled;
    this._back.querySelector('span')!.textContent = this.backText;
    const trigger = this.shadowRoot!.querySelector<HTMLButtonElement>('[part=heading-button]')!;
    trigger.hidden = !this.hasAttribute('heading-clickable') || !this.heading;
    trigger.textContent = this.heading;
    this._heading.hidden = !trigger.hidden;
    this._heading.textContent = this.heading;
    this._back.hidden = !this.back;
    this._back.setAttribute('aria-label', this.getAttribute('back-label') || this.backText || hyText(this, 'Back'));
  }
}

export function defineNavBarComponents(): void {
  if (!customElements.get('hy-nav-bar')) customElements.define('hy-nav-bar', HYNavBar);
}
