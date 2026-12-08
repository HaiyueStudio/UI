import { HYHeader } from './internal/header.js';

export { HYHeader };

export function defineHeaderComponents(): void {
  if (!customElements.get('hy-header')) customElements.define('hy-header', HYHeader);
}
