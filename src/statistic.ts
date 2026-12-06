import { hyLocale, watchLocale } from './internal/locale.js';
import { buildStatistic } from './internal/statistic.js';

export class HYStatistic extends HTMLElement {
  static readonly observedAttributes = ['value', 'label', 'prefix', 'suffix', 'locale', 'precision'];
  private readonly _output = document.createElement('span');
  private readonly _slots = buildStatistic(this, this._output);
  private _formatOptions: Intl.NumberFormatOptions = {};
  private _stopLocale: (() => void) | null = null;

  connectedCallback(): void { this._stopLocale = watchLocale(this, () => this._render()); this._render(); }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null; }
  attributeChangedCallback(): void { this._render(); }
  get value(): number | null {
    const value = this.getAttribute('value');
    return value?.trim() && Number.isFinite(Number(value)) ? Number(value) : null;
  }
  set value(value: number | null) { if (value === null) this.removeAttribute('value'); else this.setAttribute('value', String(value)); }
  get precision(): number | null {
    const value = this.getAttribute('precision');
    return value !== null && Number.isInteger(Number(value)) ? Math.max(0, Math.min(20, Number(value))) : null;
  }
  set precision(value: number | null) { if (value === null) this.removeAttribute('precision'); else this.setAttribute('precision', String(value)); }
  get formatOptions(): Intl.NumberFormatOptions { return { ...this._formatOptions }; }
  set formatOptions(options: Intl.NumberFormatOptions) {
    new Intl.NumberFormat(undefined, options);
    this._formatOptions = { ...options };
    this._render();
  }
  private _render(): void {
    const value = this.value;
    for (const name of ['label', 'prefix', 'suffix'] as const) this._slots[name].textContent = this.getAttribute(name) ?? '';
    if (value === null) { this._output.textContent = '—'; return; }
    const precision = this.precision;
    const options = precision === null ? this._formatOptions
      : { ...this._formatOptions, minimumFractionDigits: precision, maximumFractionDigits: precision };
    const locale = this.getAttribute('locale') || hyLocale(this);
    let formatter: Intl.NumberFormat;
    try { formatter = new Intl.NumberFormat(locale, options); }
    catch { formatter = new Intl.NumberFormat(undefined, options); }
    this._output.textContent = formatter.format(value);
  }
}

export function defineStatisticComponents(): void {
  if (!customElements.get('hy-statistic')) customElements.define('hy-statistic', HYStatistic);
}
