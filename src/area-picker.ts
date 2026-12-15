import { HYCascader } from './cascader.js';
import { hyText } from './internal/locale.js';

/** Consumer-supplied area data and lazy children use the Cascader contract. */
export class HYAreaPicker extends HYCascader {
  override get placeholder(): string { return this.getAttribute('placeholder') ?? hyText(this, 'Region'); }
  override set placeholder(value: string) { this.setAttribute('placeholder', value); }
}

export function defineAreaPickerComponents(): void {
  if (!customElements.get('hy-area-picker')) customElements.define('hy-area-picker', HYAreaPicker);
}
