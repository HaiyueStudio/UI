import { finiteNumber } from './numbers.js';

export type HYFloatingSide = 'top' | 'bottom' | 'left' | 'right';
export type HYFloatingPlacement = HYFloatingSide | `${HYFloatingSide}-${'start' | 'end'}`;
export type HYPopupContainer = HTMLElement | ((trigger: HTMLElement) => HTMLElement | null) | null;
const placements = /^(top|bottom|left|right)(?:-(start|end))?$/u;
const opposites = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;
const scopes = new WeakMap<HTMLElement, HYPopupContainer>();

export function setPopupContainer(provider: HTMLElement, value: HYPopupContainer): void { scopes.set(provider, value); }

export function resolvePopupContainer(origin: HTMLElement): HTMLElement | null {
  for (let node: Node | null = origin; node;) {
    if (node instanceof HTMLElement && scopes.has(node)) {
      const scope = scopes.get(node);
      const result = typeof scope === 'function' ? scope(origin) : scope;
      if (result?.isConnected && result.ownerDocument === origin.ownerDocument) return result;
    }
    node = (node instanceof Element ? node.assignedSlot : null) ?? node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);
  }
  return null;
}

export function popupBounds(origin: HTMLElement): DOMRect {
  const view = origin.ownerDocument.defaultView;
  const visual = view?.visualViewport;
  const left = visual?.offsetLeft ?? 0;
  const top = visual?.offsetTop ?? 0;
  const right = left + (visual?.width ?? view?.innerWidth ?? 0);
  const bottom = top + (visual?.height ?? view?.innerHeight ?? 0);
  const scoped = resolvePopupContainer(origin)?.getBoundingClientRect();
  if (!scoped?.width || !scoped.height) return new DOMRect(left, top, right - left, bottom - top);
  const x = Math.max(left, scoped.left);
  const y = Math.max(top, scoped.top);
  const width = Math.min(right, scoped.right) - x;
  const height = Math.min(bottom, scoped.bottom) - y;
  return width > 0 && height > 0 ? new DOMRect(x, y, width, height) : new DOMRect(left, top, right - left, bottom - top);
}

export function readPopupOffset(host: HTMLElement, fallback: number): number { return Math.max(0, Math.min(1000, finiteNumber(host.getAttribute('offset'), fallback))); }

export function constrainPopup(panel: HTMLElement, bounds: DOMRect): void {
  panel.style.setProperty('--_hy-popup-width', `${Math.max(1, bounds.width - 16)}px`);
  panel.style.setProperty('--_hy-popup-height', `${Math.max(1, bounds.height - 16)}px`);
}

export function parsePopupPlacements(raw: string | null): HYFloatingPlacement[] {
  return (raw ?? '').split(/[,\s]+/).filter((placement): placement is HYFloatingPlacement => placements.test(placement));
}

export function placePopup(rect: DOMRect, panel: DOMRect, bounds: DOMRect, preferred: HYFloatingPlacement,
  offset: number, fallbacks?: readonly HYFloatingPlacement[], rtl = false): { x: number; y: number; side: HYFloatingSide } {
  const [side, alignment] = preferred.split('-') as [HYFloatingSide, 'start' | 'end' | undefined];
  const opposite = `${opposites[side]}${alignment ? `-${alignment}` : ''}` as HYFloatingPlacement;
  const margin = 8;
  const options = [preferred, ...(fallbacks ?? [opposite])].map(placement => {
    const [side, alignment] = placement.split('-') as [HYFloatingSide, 'start' | 'end' | undefined];
    const inlineStart = rtl ? rect.right - panel.width : rect.left;
    const inlineEnd = rtl ? rect.left : rect.right - panel.width;
    let x = alignment === 'start' ? inlineStart : alignment === 'end' ? inlineEnd : rect.left + (rect.width - panel.width) / 2;
    let y = alignment === 'start' ? rect.top : alignment === 'end' ? rect.bottom - panel.height : rect.top + (rect.height - panel.height) / 2;
    if (side === 'top' || side === 'bottom') y = side === 'top' ? rect.top - panel.height - offset : rect.bottom + offset;
    else x = side === 'left' ? rect.left - panel.width - offset : rect.right + offset;
    const overflow = Math.max(0, bounds.left + margin - x) + Math.max(0, x + panel.width + margin - bounds.right)
      + Math.max(0, bounds.top + margin - y) + Math.max(0, y + panel.height + margin - bounds.bottom);
    return { x, y, side, overflow };
  });
  const best = options.reduce((best, option) => option.overflow < best.overflow ? option : best);
  return { side: best.side, x: Math.max(bounds.left + margin, Math.min(best.x, bounds.right - panel.width - margin)),
    y: Math.max(bounds.top + margin, Math.min(best.y, bounds.bottom - panel.height - margin)) };
}
