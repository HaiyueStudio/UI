import { constrainPopup, placePopup, popupBounds, resolvePopupContainer, type HYFloatingPlacement } from './popup-position.js';

export const HY_ANCHORED_POPUP_STYLES = `
  .panel { position: fixed; inset: auto; margin: 0; box-sizing: border-box; max-width: var(--_hy-popup-width, calc(100vw - 16px)); max-height: min(var(--_hy-popup-height, calc(100dvh - 16px)), var(--hy-popup-max-height, 280px)); overflow: auto; padding: var(--hy-space-2, 4px); border: 1px solid var(--hy-border-color, #303746); border-radius: var(--hy-radius-sm, 4px); color: var(--hy-text-color, #d8e2f2); background: var(--hy-menu-bg-color, var(--hy-surface-elevated-color, #1b2230)); box-shadow: var(--hy-popup-shadow, 0 8px 24px rgba(0,0,0,.24)); font: inherit; z-index: var(--hy-popup-z-index, 1050); }
`;

export const HY_COMBOBOX_STYLES = `
  :host { display: block; min-width: 0; color: var(--hy-text-color, #d8e2f2); font: var(--hy-font-size-sm, 12px)/1.5 var(--hy-font-family, system-ui, sans-serif); }
  .control { display: flex; align-items: center; gap: var(--hy-space-2, 4px); min-height: var(--hy-default-control-height, var(--hy-control-height-sm, 28px)); box-sizing: border-box; padding: 0 var(--hy-space-4, 8px); border: 1px solid var(--hy-border-color, #303746); border-radius: var(--hy-radius-sm, 4px); background: var(--hy-input-bg-color, var(--hy-surface-color, #121822)); }
  .control:focus-within { border-color: var(--hy-focus-border-color, #79a8ff); box-shadow: 0 0 0 2px var(--hy-focus-ring-color, rgba(61,111,168,.24)); }
  .control.disabled { opacity: .55; } input { flex: 1; width: 0; min-width: 30px; min-height: inherit; box-sizing: border-box; padding: 3px 0; border: 0; outline: 0; color: inherit; background: transparent; font: inherit; }
  input::placeholder { color: var(--hy-muted-text-color, #8290a3); } input:disabled { cursor: not-allowed; }
  .clear { flex: 0 0 auto; padding: 0 3px; border: 0; color: var(--hy-muted-text-color, #8290a3); background: transparent; font: inherit; cursor: pointer; }
  .clear:focus-visible { outline: 2px solid var(--hy-focus-border-color, #79a8ff); } button:disabled { cursor: not-allowed; }
  ${HY_ANCHORED_POPUP_STYLES}
  .option { padding: var(--hy-space-3, 6px) var(--hy-space-4, 8px); border-radius: var(--hy-radius-xs, 2px); overflow-wrap: anywhere; cursor: pointer; }
  .option.active { color: var(--hy-selected-text-color, #fff); background: var(--hy-selected-bg-color, #255a91); }
  .option[aria-disabled="true"] { color: var(--hy-disabled-text-color, #65738a); cursor: not-allowed; }
  .status { padding: var(--hy-space-3, 6px) var(--hy-space-4, 8px); color: var(--hy-muted-text-color, #8290a3); } [hidden] { display: none !important; }
`;

export function footerContains(slot: HTMLSlotElement, target: EventTarget | null): boolean {
  return target instanceof Node && slot.assignedElements({ flatten: true }).some(element => element.contains(target));
}

/** Preserve the search input during pointer activation, including browsers that do not focus buttons on click. */
export function keepComboboxFocus(event: PointerEvent): void {
  if (event.button === 0 && event.target instanceof Element && event.target.closest('button,hy-button,a[href]')) event.preventDefault();
}

export function focusComboboxFooter(slot: HTMLSlotElement): boolean {
  const selector = 'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';
  for (const element of slot.assignedElements({ flatten: true })) {
    const candidate = element.matches(selector) ? element : element.querySelector(selector);
    if (candidate instanceof HTMLElement && candidate.getClientRects().length) {
      candidate.focus();
      return true;
    }
  }
  return false;
}

export function readSearchDebounce(host: HTMLElement, fallback: number): number {
  const value = Number(host.getAttribute('search-debounce') ?? fallback);
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback;
}

export interface HYPopupAnimationOptions { duration: number; easing: string; }

/** Shared top-layer positioning and optional reversible reveal motion. */
export class HYAnchoredPopup {
  private _listeners: AbortController | null = null;
  private _observer: ResizeObserver | null = null;
  private _directionObserver: MutationObserver | null = null;
  private _animation: Animation | null = null;
  private _shown = false;
  private _above = false;
  private _opacity = 1;
  private _preference: MediaQueryList | null = null;
  constructor(private readonly _host: HTMLElement, private readonly _anchor: HTMLElement, readonly panel: HTMLElement, private readonly _dismiss: () => void, private readonly _side: 'bottom' | 'right' = 'bottom', private readonly _matchWidth = true, private readonly _motion?: () => HYPopupAnimationOptions,
    private readonly _placement?: () => { placement: HYFloatingPlacement; offset: number }) {
    panel.setAttribute('popover', 'manual'); panel.hidden = true;
  }
  private _observe(): void {
    if (this._listeners) return;
    this._listeners = new AbortController();
    const { signal } = this._listeners;
    const document = this._host.ownerDocument;
    document.addEventListener('pointerdown', this._outside, { capture: true, signal });
    document.addEventListener('scroll', this._scroll, { capture: true, signal });
    const direction = new MutationObserver(this.position);
    this._directionObserver = direction;
    // A slotted host can scroll with a shadow ancestor even though its own
    // root is the document. Follow the same ancestry used by layout.
    let ancestor: Node | null = this._anchor;
    while (ancestor) {
      if (ancestor instanceof ShadowRoot) {
        ancestor.addEventListener('scroll', this._scroll, { capture: true, signal });
        ancestor = ancestor.host;
      } else {
        if (ancestor instanceof Element) direction.observe(ancestor, { attributes: true, attributeFilter: ['dir'] });
        ancestor = (ancestor instanceof Element ? ancestor.assignedSlot : null) ?? ancestor.parentNode;
      }
    }
    document.defaultView?.addEventListener('resize', this.position, { signal });
    if (this._motion) {
      this._preference = document.defaultView?.matchMedia('(prefers-reduced-motion: reduce)') ?? null;
      this._preference?.addEventListener('change', this.finishAnimation, { signal });
    }
    this._observer = new ResizeObserver(this.position); this._observer.observe(this._anchor); this._observer.observe(this.panel);
    const scope = resolvePopupContainer(this._host);
    if (scope) this._observer.observe(scope);
  }
  dispose(): void { this.hide(true); }
  show(): void {
    if (!this._host.isConnected) return;
    if (this._shown) { this.position(); return; }
    const from = this._animation ? this._currentFrame() : null;
    this._shown = true; this._animation?.cancel(); this._animation = null;
    this.panel.hidden = false;
    this.panel.inert = false; this.panel.removeAttribute('aria-hidden');
    if (this.panel.showPopover && !this.panel.matches(':popover-open')) this.panel.showPopover();
    this._observe();
    this.position();
    if (!this._shown) return;
    if (!from) { const opacity = Number.parseFloat(getComputedStyle(this.panel).opacity); this._opacity = Number.isFinite(opacity) ? opacity : 1; }
    this._transition(from ?? { clipPath: this._collapsedClip(), opacity: '0' });
  }
  hide(immediate = false): void {
    if (!immediate && !this._shown && this._animation) return;
    const from = !immediate && this._motion && !this.panel.hidden ? this._currentFrame() : null;
    this._shown = false; this.panel.inert = true; this.panel.setAttribute('aria-hidden', 'true');
    if (immediate || !from) this.finishAnimation(); else this._transition(from);
  }
  finishAnimation = (): void => {
    this._animation?.cancel(); this._animation = null;
    if (!this._shown) {
      this._listeners?.abort(); this._listeners = null;
      this._observer?.disconnect(); this._observer = null;
      this._directionObserver?.disconnect(); this._directionObserver = null;
      this._preference = null;
      if (this.panel.hidePopover && this.panel.matches(':popover-open')) this.panel.hidePopover();
      this.panel.hidden = true;
    }
  };
  private _currentFrame(): { clipPath: string; opacity: string } { const style = getComputedStyle(this.panel); return { clipPath: style.clipPath === 'none' ? 'inset(0% 0% 0% 0%)' : style.clipPath, opacity: style.opacity }; }
  private _collapsedClip(): string { return this._above ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)'; }
  private _transition(from: { clipPath: string; opacity: string }): void {
    this._animation?.cancel(); this._animation = null;
    const settings = this._motion?.(); const duration = this._preference?.matches ? 0 : settings?.duration ?? 0;
    if (!duration) { this.finishAnimation(); return; }
    const to = this._shown ? { clipPath: 'inset(0% 0% 0% 0%)', opacity: String(this._opacity) } : { clipPath: this._collapsedClip(), opacity: '0' };
    const animation = this.panel.animate([from, to], { duration, easing: settings!.easing, fill: 'both' }); this._animation = animation;
    void animation.finished.then(() => { if (this._animation === animation) this.finishAnimation(); }, () => { /* Reversal or disposal cancels the previous reveal. */ });
  }
  position = (): void => {
    if (this.panel.hidden || !this._host.isConnected) return;
    const view = this._host.ownerDocument.defaultView; if (!view) return;
    const anchor = this._anchor.getBoundingClientRect();
    if (anchor.bottom < 0 || anchor.top > view.innerHeight || anchor.right < 0 || anchor.left > view.innerWidth) { this._dismiss(); return; }
    const bounds = popupBounds(this._host);
    constrainPopup(this.panel, bounds);
    const width = Math.min(Math.max(anchor.width, 180), Math.max(1, bounds.width - 16));
    if (this._side === 'bottom' && this._matchWidth) this.panel.style.width = `${width}px`;
    const panel = this.panel.getBoundingClientRect();
    const rtl = view.getComputedStyle(this._anchor).direction === 'rtl';
    const settings = this._placement?.();
    const preferred = settings?.placement ?? (this._side === 'right' ? rtl ? 'left-start' : 'right-start' : 'bottom-start');
    const { x, y, side } = placePopup(anchor, panel, bounds, preferred, settings?.offset ?? 4, undefined, rtl);
    this._above = side === 'top';
    this.panel.style.left = `${x}px`;
    this.panel.style.top = `${y}px`;
  };
  private _outside = (event: PointerEvent): void => { if (!this.panel.hidden && !event.composedPath().includes(this._host)) this._dismiss(); };
  private _scroll = (event: Event): void => { if (!event.composedPath().includes(this.panel)) this.position(); };
}
