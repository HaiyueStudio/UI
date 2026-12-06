import { HYColorEditor } from './internal/color-editor.js';
export type { HYColorFormat, HYColorDisplayFormat, HYColorPickerChangeDetail, HYColorMode, HYColorGradientStop, HYColorChannels } from './internal/color-editor.js';

export class HYColorPicker extends HYColorEditor {
  constructor() { super(false); }
}

export function defineColorPickerComponents(): void {
  if (!customElements.get('hy-color-picker')) customElements.define('hy-color-picker', HYColorPicker);
}
