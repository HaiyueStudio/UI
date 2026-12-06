import { HYNotification } from './internal/notification.js';

export { HYNotification };
export type { HYNotificationType, HYNotificationPlacement, HYNotificationCloseReason, HYNotificationOptions, HYNotificationMethodOptions, HYNotificationOpenDetail, HYNotificationCloseDetail } from './internal/notification.js';

export function defineNotificationComponents(): void {
  if (!customElements.get('hy-notification')) customElements.define('hy-notification', HYNotification);
}
