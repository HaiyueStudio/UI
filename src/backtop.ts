import { HYFloatActionBase, type HYFloatAction } from './internal/float-action.js';

export class HYBacktop extends HYFloatActionBase {
  protected override get _defaultAction(): HYFloatAction { return 'backtop'; }
}
export function defineBacktopComponents(): void { if (!customElements.get('hy-backtop')) customElements.define('hy-backtop', HYBacktop); }
