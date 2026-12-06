import { syncLayoutLength } from './internal/layout.js';

export type HYGridBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
export type HYGridSpans = Readonly<Partial<Record<HYGridBreakpoint, number>>>;

const breakpoints = { xs: 0, sm: 576, md: 768, lg: 992, xl: 1200, xxl: 1600 };
const names = Object.keys(breakpoints) as HYGridBreakpoint[];
const columnCount = (value: string | number, fallback: number) =>
  Number.isFinite(Number(value)) ? Math.max(1, Math.min(24, Math.floor(Number(value)))) : fallback;

export class HYGrid extends HTMLElement {
  static readonly observedAttributes = ['columns', 'gap', 'row-gap', 'column-gap'];
  constructor() {
    super();
    const style = document.createElement('style');
    style.textContent = `
      :host {
        --_hy-grid-columns: 12;
        --_hy-layout-gap: var(--hy-space-4, 8px);
        --_hy-layout-row-gap: var(--_hy-layout-gap);
        --_hy-layout-column-gap: var(--_hy-layout-gap);
        display: grid; grid-template-columns: repeat(var(--_hy-grid-columns, 12),minmax(0,1fr));
        row-gap: var(--_hy-layout-row-gap, var(--_hy-layout-gap, var(--hy-space-4, 8px)));
        column-gap: var(--_hy-layout-column-gap, var(--_hy-layout-gap, var(--hy-space-4, 8px)));
      }
      :host([hidden]) { display: none; }
    `;
    this.attachShadow({ mode: 'open' }).append(style, document.createElement('slot'));
  }
  get columns(): number { return columnCount(this.getAttribute('columns') ?? 12, 12); }
  set columns(value: number) { this.setAttribute('columns', String(value)); }
  get gap(): string { return this.getAttribute('gap') ?? ''; }
  set gap(value: string | number) { this.setAttribute('gap', String(value)); }
  get rowGap(): string { return this.getAttribute('row-gap') ?? ''; }
  set rowGap(value: string | number) { this.setAttribute('row-gap', String(value)); }
  get columnGap(): string { return this.getAttribute('column-gap') ?? ''; }
  set columnGap(value: string | number) { this.setAttribute('column-gap', String(value)); }
  attributeChangedCallback(name: string): void {
    if (name === 'columns') this.style.setProperty('--_hy-grid-columns', String(this.columns));
    else syncLayoutLength(this, name, name === 'gap' ? 'row-gap' : name);
  }
}

export class HYGridItem extends HTMLElement {
  static readonly observedAttributes = ['span', ...names.map(name => `span-${name}`)];
  constructor() {
    super();
    const style = document.createElement('style');
    let span = 'var(--_hy-grid-span, 1)';
    const rules = names.map(name => {
      span = `var(--_hy-grid-span-${name}, ${span})`;
      const rule = `:host { grid-column-end: span min(var(--_hy-grid-columns, 12), ${span}); }`;
      return name === 'xs' ? rule : `@media (min-width: ${breakpoints[name]}px) { ${rule} }`;
    });
    const defaults = names.map(name => `--_hy-grid-span-${name}: initial;`).join(' ');
    style.textContent = `
      :host { display: block; min-inline-size: 0; --_hy-grid-span: 1; ${defaults} }
      :host([hidden]) { display: none; }
      ${rules.join('\n')}
    `;
    this.attachShadow({ mode: 'open' }).append(style, document.createElement('slot'));
  }
  get span(): number { return columnCount(this.getAttribute('span') ?? 1, 1); }
  set span(value: number) { this.setAttribute('span', String(value)); }
  get spans(): HYGridSpans {
    return Object.fromEntries(names.flatMap(name => {
      const value = this.getAttribute(`span-${name}`);
      return value === null ? [] : [[name, columnCount(value, this.span)]];
    }));
  }
  set spans(value: HYGridSpans) {
    for (const name of names) {
      const width = value[name];
      if (width === undefined) this.removeAttribute(`span-${name}`);
      else this.setAttribute(`span-${name}`, String(width));
    }
  }
  attributeChangedCallback(name: string, _previous: string | null, value: string | null): void {
    const property = `--_hy-grid-${name}`;
    if (value === null || !value.trim() || !Number.isFinite(Number(value))) this.style.removeProperty(property);
    else this.style.setProperty(property, String(columnCount(value, 1)));
  }
}

export function defineGridComponents(): void {
  if (!customElements.get('hy-grid')) customElements.define('hy-grid', HYGrid);
  if (!customElements.get('hy-grid-item')) customElements.define('hy-grid-item', HYGridItem);
}
