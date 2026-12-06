import { hyText, watchLocale } from './internal/locale.js';

export class HYHeader extends HTMLElement {
  static readonly observedAttributes = ['aria-label', 'navigation-label'];
  private readonly _header = document.createElement('header');
  private readonly _row = document.createElement('div');
  private readonly _brand = this._createRegion(document.createElement('div'), 'brand', 'brand');
  private readonly _navigation = this._createRegion(document.createElement('nav'), 'navigation', 'navigation');
  private readonly _actions = this._createRegion(document.createElement('div'), 'actions', 'actions');
  private readonly _content = this._createRegion(document.createElement('div'), 'content');
  private _stopLocale: (() => void) | null = null;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host {
        display: block; min-inline-size: 0;
        color: var(--hy-header-text-color, var(--hy-text-color, #eef3ff));
        background: var(--hy-header-bg-color, var(--hy-surface-elevated-color, #171d27));
        border-block-end: 1px solid var(--hy-header-border-color, var(--hy-border-color, #3d4654));
        font: var(--hy-font-size-sm, 12px)/var(--hy-line-height-snug, 1.4) var(--hy-font-family, system-ui, sans-serif);
      }
      :host([bordered="false"]) { border-block-end: 0; }
      :host([sticky]) { position: sticky; inset-block-start: var(--hy-header-sticky-offset, 0px); z-index: var(--hy-header-z-index, 10); }
      :host([hidden]), [hidden] { display: none !important; }
      header { container-type: inline-size; }
      .inner { box-sizing: border-box; max-inline-size: var(--hy-header-max-width, 100%); margin-inline: auto; padding-inline: var(--hy-header-padding-inline, var(--hy-space-8, 16px)); }
      .row, .brand, .navigation, .actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--hy-header-gap, var(--hy-space-4, 8px)); }
      .row { box-sizing: border-box; min-block-size: var(--hy-header-height, 56px); padding-block: var(--hy-header-padding-block, var(--hy-space-3, 6px)); }
      .brand, .navigation, .actions, .content { min-inline-size: 0; max-inline-size: 100%; overflow-wrap: anywhere; }
      .navigation { flex: 1 1 auto; justify-content: center; }
      .actions { margin-inline-start: auto; justify-content: end; }
      .content { padding-block-end: var(--hy-header-padding-block, var(--hy-space-3, 6px)); }
      .row[hidden] + .content {
        box-sizing: border-box; display: grid; align-content: center; min-block-size: var(--hy-header-height, 56px);
        padding-block: var(--hy-header-padding-block, var(--hy-space-3, 6px));
      }
      @container (max-width: 32rem) {
        .navigation { flex-basis: 100%; justify-content: start; }
      }
    `;
    this._header.part.add('header');
    const inner = document.createElement('div'); inner.className = 'inner'; inner.part.add('inner');
    this._row.className = 'row'; this._row.part.add('row');
    this._row.append(this._brand.region, this._navigation.region, this._actions.region);
    inner.append(this._row, this._content.region);
    this._header.append(inner);
    root.append(style, this._header);
    root.addEventListener('slotchange', this._syncSlots);
    this._syncSlots();
  }

  connectedCallback(): void {
    this._stopLocale = watchLocale(this, () => this._syncLabels());
    this._syncLabels();
    this._syncSlots();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null; }
  attributeChangedCallback(): void { this._syncLabels(); }

  get sticky(): boolean { return this.hasAttribute('sticky'); }
  set sticky(value: boolean) { this.toggleAttribute('sticky', Boolean(value)); }
  get bordered(): boolean { return this.getAttribute('bordered') !== 'false'; }
  set bordered(value: boolean) { this.setAttribute('bordered', String(Boolean(value))); }
  get navigationLabel(): string { return this.getAttribute('navigation-label')?.trim() || hyText(this, 'Primary navigation'); }
  set navigationLabel(value: string) {
    if (value.trim()) this.setAttribute('navigation-label', value);
    else this.removeAttribute('navigation-label');
  }

  private _createRegion(region: HTMLElement, part: string, name = ''): { region: HTMLElement; slot: HTMLSlotElement } {
    const slot = document.createElement('slot');
    slot.name = name;
    region.className = part;
    region.part.add(part);
    region.append(slot);
    return { region, slot };
  }
  private _syncLabels(): void {
    const name = this.getAttribute('aria-label')?.trim();
    if (name) this._header.setAttribute('aria-label', name);
    else this._header.removeAttribute('aria-label');
    this._navigation.region.setAttribute('aria-label', this.navigationLabel);
  }
  private _syncSlots = (): void => {
    for (const { region, slot } of [this._brand, this._navigation, this._actions, this._content]) {
      region.hidden = !slot.assignedNodes({ flatten: true }).some(node =>
        node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim()));
    }
    this._row.hidden = this._brand.region.hidden && this._navigation.region.hidden && this._actions.region.hidden;
  };
}

export function defineHeaderComponents(): void {
  if (!customElements.get('hy-header')) customElements.define('hy-header', HYHeader);
}
