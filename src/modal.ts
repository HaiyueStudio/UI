import { HYModal } from './internal/modal.js';

export { HYModal };
export type { HYModalCloseReason, HYModalActionDetail, HYModalCloseDetail } from './internal/modal.js';

export function defineModalComponents(): void {
  if (!customElements.get('hy-modal')) customElements.define('hy-modal', HYModal);
}
