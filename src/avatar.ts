import { HYAvatar, HYAvatarGroup } from './internal/avatar.js';

export { HYAvatar, HYAvatarGroup };
export type { HYAvatarShape, HYAvatarSize, HYAvatarStatus, HYAvatarFit, HYAvatarLoadDetail, HYAvatarErrorDetail } from './internal/avatar.js';

export function defineAvatarComponents(): void {
  if (!customElements.get('hy-avatar')) customElements.define('hy-avatar', HYAvatar);
  if (!customElements.get('hy-avatar-group')) customElements.define('hy-avatar-group', HYAvatarGroup);
}
