import { HYToast } from './internal/toast.js';

export { HYToast };
export type { HYToastType, HYToastPlacement, HYToastCloseReason, HYToastOptions, HYToastMethodOptions, HYToastOpenDetail, HYToastCloseDetail } from './internal/toast.js';

export function defineToastComponents(): void {
  if (!customElements.get('hy-toast')) customElements.define('hy-toast', HYToast);
}
