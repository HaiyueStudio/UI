/** A mobile list row with slots for an icon, label, detail and trailing content. */
export class HYCell extends HTMLElement {
  private _row?: HTMLElement;
  private readonly _label = document.createElement('span');
  private readonly _labelSlot = document.createElement('slot');
  private readonly _value = document.createElement('span');
  private readonly _description = document.createElement('span');
  private readonly _arrow = document.createElement('span');
  private readonly _content = document.createDocumentFragment();

  static get observedAttributes(): string[] { return ['label', 'value', 'description', 'arrow', 'clickable', 'disabled']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; color: var(--hy-text-color, #eef0ff); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
      .row { box-sizing: border-box; inline-size: 100%; min-block-size: var(--hy-mobile-target-size, 44px); display: flex; align-items: center; gap: var(--hy-space-5, 10px); padding: var(--hy-space-4, 8px) var(--hy-space-7, 14px); border: 0; border-block-end: 1px solid var(--hy-border-color, #343765); background: var(--hy-cell-bg-color, var(--hy-surface-elevated-color, #181a40)); color: inherit; font: inherit; text-align: start; }
      button { cursor: pointer; }
      button:active:not(:disabled) { background: var(--hy-hover-bg-color, #242752); }
      button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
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
    this._content.append(icon, main, value, this._arrow);
    root.append(style);
  }

  connectedCallback(): void { this._sync(); }
  attributeChangedCallback(): void { this._sync(); }

  private _sync(): void {
    const clickable = this.hasAttribute('clickable');
    if (!this._row || (this._row instanceof HTMLButtonElement) !== clickable) {
      const row = document.createElement(clickable ? 'button' : 'div');
      row.className = 'row'; row.part.add('row');
      if (row instanceof HTMLButtonElement) {
        row.type = 'button';
        row.addEventListener('click', () => {
          if (!row.disabled) this.dispatchEvent(new CustomEvent('cell-activate', { bubbles: true, composed: true }));
        });
      }
      row.append(...(this._row ?? this._content).childNodes);
      if (this._row) this._row.replaceWith(row);
      else this.shadowRoot!.append(row);
      this._row = row;
    }
    if (this._row instanceof HTMLButtonElement) this._row.disabled = this.hasAttribute('disabled');
    this._label.textContent = this.getAttribute('label') ?? '';
    this._label.hidden = !this.hasAttribute('label');
    this._labelSlot.hidden = !this._label.hidden;
    this._description.textContent = this.getAttribute('description') ?? '';
    this._value.textContent = this.getAttribute('value') ?? '';
    this._arrow.hidden = !this.hasAttribute('arrow');
  }
}

export function defineCellComponents(): void {
  if (!customElements.get('hy-cell')) customElements.define('hy-cell', HYCell);
}
