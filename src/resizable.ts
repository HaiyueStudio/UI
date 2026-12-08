import { HYResizable } from './internal/resizable.js';

export { HYResizable };
export type { HYResizableHandle, HYResizableBoundsMode, HYResizableBounds, HYResizableSource,
  HYResizableRect, HYResizableChangeDetail, HYResizableEndDetail } from './internal/resizable.js';

export function defineResizableComponents(): void {
  if (!customElements.get('hy-resizable')) customElements.define('hy-resizable', HYResizable);
}
