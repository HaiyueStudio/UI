import { hyText } from './locale.js';

/** Native form participation for fields with a custom presentation or compound value. */
export class HYValueField {
  readonly internals: ElementInternals;
  disabled = false;
  private _defaultValue: string | undefined;
  private _error = '';

  constructor(
    private readonly host: HTMLElement,
    private anchor: HTMLElement,
    private readonly read: () => string,
    private readonly write: (state: string) => void,
  ) {
    this.internals = host.attachInternals();
  }

  connect(): void {
    this._defaultValue ??= this.read();
    this.sync();
  }

  sync(value: string | FormData = this.read(), empty = value === ''): void {
    const state = this.read();
    const disabled = this.disabled || this.host.hasAttribute('disabled');
    this.internals.setFormValue(disabled ? null : value, state);
    if (!disabled && this._error) {
      this.internals.setValidity({ customError: true }, this._error, this.anchor);
    } else if (!disabled && empty && this.host.hasAttribute('required')) {
      this.internals.setValidity({ valueMissing: true }, hyText(this.host, 'Please choose a value.'), this.anchor);
    } else {
      this.internals.setValidity({});
    }
  }

  setError(message: string): void { this._error = message; }
  setAnchor(anchor: HTMLElement): void { this.anchor = anchor; }

  reset(): void {
    this._error = '';
    if (this._defaultValue !== undefined) this.write(this._defaultValue);
  }

  restore(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.write(state);
  }
}
