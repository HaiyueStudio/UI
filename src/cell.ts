import { pageURL } from './internal/mobile-navigation.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

/** A mobile list row with slots for an icon, label, detail and trailing content. */
export class HYCell extends HTMLElement {
  private _row?: HTMLElement;
  private readonly _label = document.createElement('span');
  private readonly _labelSlot = document.createElement('slot');
  private readonly _value = document.createElement('span');
  private readonly _description = document.createElement('span');
  private readonly _arrow = document.createElement('span');
  private readonly _content = document.createDocumentFragment();

  static get observedAttributes(): string[] { return ['label', 'value', 'description', 'arrow', 'href', 'clickable', 'disabled']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; color: var(--hy-text-color, #eef0ff); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
      .row { box-sizing: border-box; inline-size: 100%; min-block-size: var(--hy-mobile-target-size, 44px); display: flex; align-items: center; gap: var(--hy-space-5, 10px); padding: var(--hy-space-4, 8px) var(--hy-space-7, 14px); border: 0; border-block-end: var(--hy-cell-divider-width, 1px) solid var(--hy-border-color, #343765); background: var(--hy-cell-bg-color, var(--hy-surface-elevated-color, #181a40)); color: inherit; font: inherit; text-align: start; }
      :host([border="false"]) .row { border: none; }
      :host([size="large"]) .row { min-block-size: 56px; padding-block: var(--hy-space-6, 12px); font-size: var(--hy-font-size-lg, 16px); }
      :host([align="start"]) .row { align-items: flex-start; }
      :host([required]) .main::before { content: "*"; float: inline-start; color: var(--hy-danger-color, #e46b80); margin-inline-end: 4px; }
      :host([ellipsis]) :is(.title,.value,.description) { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      :host([arrow-direction="up"]) .arrow { transform: rotate(-90deg); }
      :host([arrow-direction="down"]) .arrow { transform: rotate(90deg); }
      :host([arrow-direction="left"]) .arrow { transform: rotate(180deg); }
      :host([arrow-direction="right"]) .arrow { transform: none; }
      button, a { cursor: pointer; text-decoration: none; }
      button:active:not(:disabled) { background: var(--hy-hover-bg-color, #242752); }
      :is(button,a):focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
      :host([disabled]) .row { opacity: .55; cursor: default; }
      .main { flex: 1 1 auto; min-inline-size: 0; overflow-wrap: anywhere; }
      .title, .description { display: block; }
      .description, .value, .arrow { color: var(--hy-secondary-text-color, #a9add4); }
      .description { font-size: var(--hy-font-size-sm, 12px); }
      .description:empty { display: none; }
      .value { max-inline-size: 50%; overflow-wrap: anywhere; }
      .arrow { flex: none; }
      .arrow:dir(rtl) { transform: scaleX(-1); }
      [hidden] { display: none; }
    `;
    const icon = document.createElement('slot'); icon.name = 'icon';
    const main = document.createElement('span'); main.className = 'main'; main.part.add('main');
    this._label.className = 'title'; this._label.part.add('label');
    this._description.className = 'description'; this._description.part.add('description');
    const description = document.createElement('slot'); description.name = 'description'; description.append(this._description);
    main.append(this._label, this._labelSlot, description);
    this._value.className = 'value'; this._value.part.add('value');
    const value = document.createElement('slot'); value.name = 'value'; value.append(this._value);
    this._arrow.className = 'arrow'; this._arrow.part.add('arrow'); this._arrow.setAttribute('aria-hidden', 'true'); this._arrow.textContent = '›';
    const extra = document.createElement('slot'); extra.name = 'extra';
    this._content.append(icon, main, value, extra, this._arrow);
    root.append(style);
  }

  connectedCallback(): void {
    upgradeProperties(this, 'href', 'label', 'description', 'value', 'clickable', 'disabled', 'arrow', 'arrowDirection');
    this._sync();
  }
  get label(): string { return this.getAttribute('label') ?? ''; }
  set label(value: string) { this.setAttribute('label', value); }
  get value(): string { return this.getAttribute('value') ?? ''; }
  set value(value: string) { this.setAttribute('value', value); }
  get description(): string { return this.getAttribute('description') ?? ''; }
  set description(value: string) { this.setAttribute('description', value); }
  get href(): string { return this.getAttribute('href') ?? ''; }
  set href(value: string) { this.setAttribute('href', value); }
  get clickable(): boolean { return this.hasAttribute('clickable'); }
  set clickable(value: boolean) { this.toggleAttribute('clickable', Boolean(value)); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }
  get arrow(): boolean { return this.hasAttribute('arrow'); }
  set arrow(value: boolean) { this.toggleAttribute('arrow', Boolean(value)); }
  get arrowDirection(): string { return this.getAttribute('arrow-direction') ?? 'auto'; }
  set arrowDirection(value: string) { this.setAttribute('arrow-direction', value); }
  attributeChangedCallback(): void { this._sync(); }

  private _sync(): void {
    const href = !this.disabled && pageURL(this, this.href);
    const tag = href ? 'a' : this.clickable ? 'button' : 'div';
    if (this._row?.localName !== tag) {
      const row = document.createElement(tag);
      row.className = 'row'; row.part.add('row');
      if (row instanceof HTMLButtonElement) row.type = 'button';
      if (tag !== 'div') row.addEventListener('click', event => {
        if (this.disabled || !this.dispatchEvent(new CustomEvent('cell-activate', { bubbles: true, composed: true, cancelable: true }))) {
          event.preventDefault();
          return;
        }
        if (event instanceof MouseEvent && row instanceof HTMLAnchorElement && this.hasAttribute('replace') && !event.defaultPrevented &&
            !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && this._row === row) {
          event.preventDefault();
          this.ownerDocument.defaultView?.location.replace(row.href);
        }
      });
      row.append(...(this._row ?? this._content).childNodes);
      if (this._row) this._row.replaceWith(row);
      else this.shadowRoot!.append(row);
      this._row = row;
    }
    if (this._row instanceof HTMLAnchorElement && href) this._row.href = href;
    if (this._row instanceof HTMLButtonElement) this._row.disabled = this.hasAttribute('disabled');
    this._label.textContent = this.getAttribute('label') ?? '';
    this._label.hidden = !this.hasAttribute('label');
    this._labelSlot.hidden = !this._label.hidden;
    this._description.textContent = this.getAttribute('description') ?? '';
    this._value.textContent = this.getAttribute('value') ?? '';
    this._arrow.hidden = !this.hasAttribute('arrow');
  }
}

/** A labelled group of cells. No changes are made to the children's own attributes. */
export class HYCellGroup extends HTMLElement {
  static readonly observedAttributes = ['heading'];
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = `
      <style>
        :host { display: block; color: var(--hy-text-color, #eef0ff); }
        :host([hidden]) { display: none; }
        .title { margin-block-end: var(--hy-space-4, 8px); color: var(--hy-secondary-text-color, #a9add4); font: var(--hy-font-size-sm, 12px)/1.5 var(--hy-font-family, system-ui); }
        .title:empty { display: none; }
        .rows { overflow: hidden; border-block: 1px solid var(--hy-border-color, #343765); }
        :host([inset]) .rows { margin-inline: var(--hy-space-6, 12px); border: 1px solid var(--hy-border-color, #343765); border-radius: var(--hy-radius-lg, 10px); }
        :host([border="false"]) .rows { border: none; }
        ::slotted(hy-cell:last-child), :host([divider="false"]) ::slotted(hy-cell) { --hy-cell-divider-width: 0px; }
      </style>
      <div role="group" aria-labelledby="heading"><div id="heading" class="title" part="heading"></div><div class="rows" part="rows"><slot></slot></div></div>`;
  }
  connectedCallback(): void { upgradeProperties(this, 'heading', 'inset'); }
  get heading(): string { return this.getAttribute('heading') ?? ''; }
  set heading(value: string) { this.setAttribute('heading', value); }
  get inset(): boolean { return this.hasAttribute('inset'); }
  set inset(value: boolean) { this.toggleAttribute('inset', value); }
  attributeChangedCallback(): void { this.shadowRoot!.getElementById('heading')!.textContent = this.heading; }
}

export function defineCellComponents(): void {
  if (!customElements.get('hy-cell-group')) customElements.define('hy-cell-group', HYCellGroup);
  if (!customElements.get('hy-cell')) customElements.define('hy-cell', HYCell);
}
