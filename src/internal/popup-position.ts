import { finiteNumber } from './numbers.js';

export type HYFloatingSide = 'top' | 'bottom' | 'left' | 'right';
export type HYFloatingPlacement = HYFloatingSide | `${HYFloatingSide}-${'start' | 'end'}`;
export type HYPopupContainer = HTMLElement | ((trigger: HTMLElement) => HTMLElement | null) | null;
const placements = /^(top|bottom|left|right)(?:-(start|end))?$/u;
const opposites = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;
const scopes = new WeakMap<HTMLElement, HYPopupContainer>();
const scopeChanges = new WeakMap<Node, EventTarget>();

function composedParent(node: Node): Node | null {
  return (node instanceof Element ? node.assignedSlot : null) ?? node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);
}

export function setPopupContainer(provider: HTMLElement, value: HYPopupContainer): void {
  if (value) scopes.set(provider, value); else scopes.delete(provider);
  scopeChanges.get(provider)?.dispatchEvent(new Event('change'));
}

export function watchPopupScope(origin: HTMLElement, update: () => void, signal: AbortSignal): void {
  for (let node: Node | null = origin; node; node = composedParent(node)) {
    if (!(node instanceof HTMLElement)) continue;
    let changes = scopeChanges.get(node);
    if (!changes) { changes = new EventTarget(); scopeChanges.set(node, changes); }
    changes.addEventListener('change', update, { signal });
  }
}

/** Keep an open popup subscribed to its current boundary, including late scope changes. */
export function watchPopupBoundary(origin: HTMLElement, update: () => void, signal: AbortSignal): void {
  if (signal.aborted) return;
  let scope: HTMLElement | null = null;
  const observer = new ResizeObserver(() => refresh());
  const refresh = (): void => {
    if (signal.aborted) return;
    const next = resolvePopupContainer(origin);
    if (next !== scope) {
      observer.disconnect();
      scope = next;
      if (scope) observer.observe(scope);
    }
    update();
  };
  watchPopupScope(origin, refresh, signal);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  refresh();
}

export function resolvePopupContainer(origin: HTMLElement): HTMLElement | null {
  for (let node: Node | null = origin; node;) {
    if (node instanceof HTMLElement && scopes.has(node)) {
      const scope = scopes.get(node);
      const result = typeof scope === 'function' ? scope(origin) : scope;
      if (result?.isConnected && result.ownerDocument === origin.ownerDocument) return result;
    }
    node = composedParent(node);
  }
  return null;
}

export function popupBounds(origin: HTMLElement, scope = resolvePopupContainer(origin)): DOMRect {
  const view = origin.ownerDocument.defaultView;
  const visual = view?.visualViewport;
  const left = visual?.offsetLeft ?? 0;
  const top = visual?.offsetTop ?? 0;
  const right = left + (visual?.width ?? view?.innerWidth ?? 0);
  const bottom = top + (visual?.height ?? view?.innerHeight ?? 0);
  const scoped = scope?.getBoundingClientRect();
  if (!scoped?.width || !scoped.height) return new DOMRect(left, top, right - left, bottom - top);
  const x = Math.max(left, scoped.left);
  const y = Math.max(top, scoped.top);
  const width = Math.min(right, scoped.right) - x;
  const height = Math.min(bottom, scoped.bottom) - y;
  return width > 0 && height > 0 ? new DOMRect(x, y, width, height) : new DOMRect(left, top, right - left, bottom - top);
}

export function readPopupOffset(host: HTMLElement, fallback: number): number { return Math.max(0, Math.min(1000, finiteNumber(host.getAttribute('offset'), fallback))); }

export function constrainPopup(panel: HTMLElement, bounds: DOMRect): void {
  const width = bounds.width - 2 * popupMargin(bounds.width);
  const height = bounds.height - 2 * popupMargin(bounds.height);
  const shortSide = Math.min(width, height);
  panel.style.setProperty('--_hy-popup-width', `${width}px`);
  panel.style.setProperty('--_hy-popup-height', `${height}px`);
  panel.style.setProperty('--_hy-popup-padding', `${shortSide / 4}px`);
  panel.style.setProperty('--_hy-popup-border', shortSide >= 2 ? '1px' : '0px');
}

function popupMargin(size: number): number { return Math.min(8, size / 8); }

export function parsePopupPlacements(raw: string | null): HYFloatingPlacement[] {
  return (raw ?? '').split(/[,\s]+/).filter((placement): placement is HYFloatingPlacement => placements.test(placement));
}

export function placePopup(rect: DOMRect, panel: DOMRect, bounds: DOMRect, preferred: HYFloatingPlacement,
  offset: number, fallbacks?: readonly HYFloatingPlacement[], rtl = false): { x: number; y: number; side: HYFloatingSide } {
  const [side, alignment] = preferred.split('-') as [HYFloatingSide, 'start' | 'end' | undefined];
  const opposite = `${opposites[side]}${alignment ? `-${alignment}` : ''}` as HYFloatingPlacement;
  const inlineMargin = popupMargin(bounds.width);
  const blockMargin = popupMargin(bounds.height);
  const options = [preferred, ...(fallbacks ?? [opposite])].map(placement => {
    const [side, alignment] = placement.split('-') as [HYFloatingSide, 'start' | 'end' | undefined];
    const inlineStart = rtl ? rect.right - panel.width : rect.left;
    const inlineEnd = rtl ? rect.left : rect.right - panel.width;
    let x = alignment === 'start' ? inlineStart : alignment === 'end' ? inlineEnd : rect.left + (rect.width - panel.width) / 2;
    let y = alignment === 'start' ? rect.top : alignment === 'end' ? rect.bottom - panel.height : rect.top + (rect.height - panel.height) / 2;
    if (side === 'top' || side === 'bottom') y = side === 'top' ? rect.top - panel.height - offset : rect.bottom + offset;
    else x = side === 'left' ? rect.left - panel.width - offset : rect.right + offset;
    const overflow = Math.max(0, bounds.left + inlineMargin - x) + Math.max(0, x + panel.width + inlineMargin - bounds.right)
      + Math.max(0, bounds.top + blockMargin - y) + Math.max(0, y + panel.height + blockMargin - bounds.bottom);
    return { x, y, side, overflow };
  });
  const best = options.reduce((best, option) => option.overflow < best.overflow ? option : best);
  return { side: best.side, x: Math.max(bounds.left + inlineMargin, Math.min(best.x, bounds.right - panel.width - inlineMargin)),
    y: Math.max(bounds.top + blockMargin, Math.min(best.y, bounds.bottom - panel.height - blockMargin)) };
}
