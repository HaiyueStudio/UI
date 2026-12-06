import { HYColorEditor } from './internal/color-editor.js';
export type { HYColorFormat, HYColorDisplayFormat, HYColorPickerChangeDetail, HYColorMode, HYColorGradientStop, HYColorChannels } from './internal/color-editor.js';

export class HYColorPickerPanel extends HYColorEditor {
  constructor() { super(true); }
}

export function defineColorPickerPanelComponents(): void {
  if (!customElements.get('hy-color-picker-panel')) customElements.define('hy-color-picker-panel', HYColorPickerPanel);
}
