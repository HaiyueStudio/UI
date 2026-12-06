import { HYAvatar, HYAvatarGroup } from './internal/avatar.js';

export { HYAvatarGroup };
export type { HYAvatarSize } from './internal/avatar.js';

export function defineAvatarGroupComponents(): void {
  if (!customElements.get('hy-avatar')) customElements.define('hy-avatar', HYAvatar);
  if (!customElements.get('hy-avatar-group')) customElements.define('hy-avatar-group', HYAvatarGroup);
}
