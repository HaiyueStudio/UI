import { HYEditableValue, HY_EDITOR_STYLES, HY_VALUE_ATTRIBUTES } from './internal/editable-value.js';
import { formatTime, parseTime, timeNumber } from './internal/time-value.js';
import { hyText } from './internal/locale.js';

export type HYTimeSelectDisabledTime = (time: string) => boolean;

/** A form-associated list of discrete times with optional seconds. */
export class HYTimeSelect extends HYEditableValue<string, HTMLSelectElement> {
  static get observedAttributes(): string[] { return [...HY_VALUE_ATTRIBUTES, 'start', 'end', 'step', 'min-time', 'max-time', 'placeholder']; }
  private _disabledTime: HYTimeSelectDisabledTime | null = null;
  private _optionsSignature = '';

  constructor() {
    super(document.createElement('select'));
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = HY_EDITOR_STYLES + 'select { min-block-size: var(--hy-default-control-height, 32px); inline-size: 100%; }';
    this.anchor.part.add('select');
    root.append(style, this.anchor);
    this.anchor.addEventListener('input', event => event.stopPropagation());
    this.anchor.addEventListener('change', event => {
      event.stopPropagation();
      this.commit(this.anchor.value);
      this.renderValue();
    });
  }
  get start(): string { return this.getAttribute('start') ?? '09:00'; }
  set start(value: string) { this.setAttribute('start', value); }
  get end(): string { return this.getAttribute('end') ?? '18:00'; }
  set end(value: string) { this.setAttribute('end', value); }
  get step(): string { return this.getAttribute('step') ?? '00:30'; }
  set step(value: string | number) { this.setAttribute('step', String(value)); }
  get minTime(): string { return this.getAttribute('min-time') ?? ''; }
  set minTime(value: string) { this.setAttribute('min-time', value); }
  get maxTime(): string { return this.getAttribute('max-time') ?? ''; }
  set maxTime(value: string) { this.setAttribute('max-time', value); }
  get disabledTime(): HYTimeSelectDisabledTime | null { return this._disabledTime; }
  set disabledTime(value: HYTimeSelectDisabledTime | null) { this._disabledTime = value; this._optionsSignature = ''; this.renderValue(); }

  protected decode(value: string): string {
    const parsed = parseTime(value);
    return parsed ? formatTime(parsed, parsed.second !== 0) : '';
  }
  protected encode(value: string): string { return this.decode(value); }
  protected renderValue(): void {
    const start = parseTime(this.start);
    const end = parseTime(this.end);
    const increment = parseTime(this.step);
    const numeric = Number(this.step);
    const stepSeconds = increment ? timeNumber(increment) : Number.isSafeInteger(numeric) ? numeric * 60 : 0;
    const placeholder = this.getAttribute('placeholder') ?? hyText(this, 'Select time');
    const signature = JSON.stringify([this.start, this.end, this.step, this.minTime, this.maxTime, placeholder]);
    if (signature !== this._optionsSignature) {
      this._optionsSignature = signature;
      const minimum = parseTime(this.minTime);
      const maximum = parseTime(this.maxTime);
      const options = [new Option(placeholder, '')];
      if (start && end && stepSeconds > 0) {
        const last = timeNumber(end);
        for (let seconds = timeNumber(start); seconds <= last; seconds += stepSeconds) {
          const second = seconds % 60;
          const value = formatTime({ hour: Math.floor(seconds / 3600), minute: Math.floor(seconds / 60) % 60, second }, second !== 0);
          const option = new Option(value, value);
          option.disabled = Boolean(minimum && seconds < timeNumber(minimum) || maximum && seconds > timeNumber(maximum) || this._disabledTime?.(value));
          options.push(option);
        }
      }
      this.anchor.replaceChildren();
      const fragment = document.createDocumentFragment();
      for (const option of options) fragment.append(option);
      this.anchor.append(fragment);
    }
    const requested = this.value;
    const value = [...this.anchor.options].some(option => !option.disabled && option.value === requested) ? requested : '';
    if (this.isConnected && requested && !value) { this.value = ''; return; }
    this.anchor.value = value;
    this.anchor.disabled = this.disabled || this.readOnly;
    this.anchor.setAttribute('aria-label', this.getAttribute('aria-label') ?? placeholder);
    this.syncValue(value, !value);
  }
}

export function defineTimeSelectComponents(): void {
  if (!customElements.get('hy-time-select')) customElements.define('hy-time-select', HYTimeSelect);
}
