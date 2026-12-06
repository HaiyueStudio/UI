import { HYDatePicker } from './internal/date-picker.js';

/** Inline calendar with the same value formats, rules and keyboard interaction as HYDatePicker. */
export class HYDatePickerPanel extends HYDatePicker {
  protected override get inlinePanel(): boolean { return true; }
}

export function defineDatePickerPanelComponents(): void {
  if (!customElements.get('hy-date-picker-panel')) customElements.define('hy-date-picker-panel', HYDatePickerPanel);
}
