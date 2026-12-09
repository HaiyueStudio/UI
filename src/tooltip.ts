import { finiteNumber } from './internal/numbers.js';
import { constrainPopup, popupBounds, readPopupOffset, watchPopupBoundary } from './internal/popup-position.js';

export type HYTooltipTrigger = 'hover' | 'focus' | 'click' | 'manual';

export type HYTooltipPlacement =
  | 'top'
  | 'topLeft'
  | 'topRight'
  | 'bottom'
  | 'bottomLeft'
  | 'bottomRight'
  | 'left'
  | 'leftTop'
  | 'leftBottom'
  | 'right'
  | 'rightTop'
  | 'rightBottom';

const DEFAULT_DELAY = 1000;
const VIEWPORT_PADDING = 8;
const TRIGGER_GAP = 8;
const ARROW_SIZE = 8;
const ARROW_OFFSET = 16;
const TOOLTIP_PLACEMENTS = new Set<HYTooltipPlacement>([
  'top',
  'topLeft',
  'topRight',
  'bottom',
  'bottomLeft',
  'bottomRight',
  'left',
  'leftTop',
  'leftBottom',
  'right',
  'rightTop',
  'rightBottom',
]);

export class HYTooltip extends HTMLElement {
  private static _descriptionSequence = 0;
  private readonly _root: ShadowRoot;
  private readonly _style = document.createElement('style');
  private readonly _slot = document.createElement('slot');
  private readonly _tooltip = document.createElement('div');
  private readonly _content = document.createElement('div');
  private readonly _arrow = document.createElement('span');
  private _showTimer: number | null = null;
  private _visible = false;
  private _hovered = false;
  private _focused = false;
  private _positionListeners: AbortController | null = null;
  private readonly _descriptions = new Map<HTMLElement, { node: HTMLElement; id: string }>();
  private readonly _observer = new MutationObserver(() => this._syncDescriptions());

  static get observedAttributes(): string[] {
    return ['label', 'placement', 'delay', 'disabled', 'arrow', 'no-arrow', 'open', 'trigger', 'controlled', 'offset', 'fallback-placements'];
  }

  constructor() {
    super();
    this._root = this.attachShadow({ mode: 'open' });
    this._style.textContent = `
      :host {
        display: inline-block;
        width: max-content;
        min-width: 0;
      }
      .tooltip {
        position: fixed;
        inset: auto;
        margin: 0;
        overflow: visible;
        z-index: var(--hy-popup-z-index, 10001);
        box-sizing: border-box;
        max-width: min(280px, var(--_hy-popup-width, calc(100vw - 16px)));
        max-height: var(--_hy-popup-height, calc(100dvh - 16px));
        padding: calc(var(--hy-space-2, 4px) + 1px) var(--hy-space-4, 8px);
        border-radius: var(--hy-radius-sm, 4px);
        color: var(--hy-tooltip-text-color, #f4f7fb);
        background: var(--hy-tooltip-bg-color, #0f141c);
        border: 1px solid var(--hy-tooltip-border-color, rgba(255, 255, 255, 0.08));
        box-shadow: 0 8px 24px var(--hy-tooltip-shadow-color, rgba(0, 0, 0, 0.35));
        font: var(--hy-font-size-sm, 12px) var(--hy-font-family, system-ui, sans-serif);
        line-height: calc(var(--hy-line-height-snug, 1.4) - 0.05);
        width: max-content;
        white-space: normal;
        overflow-wrap: anywhere;
        pointer-events: none;
        opacity: 0;
        visibility: hidden;
        transform: translate3d(0, -2px, 0);
        transition: opacity 0.12s ease, transform 0.12s ease;
      }
      .arrow {
        position: absolute;
        width: ${ARROW_SIZE}px;
        height: ${ARROW_SIZE}px;
        background: var(--hy-tooltip-bg-color, #0f141c);
        border: solid var(--hy-tooltip-border-color, rgba(255, 255, 255, 0.08));
        border-width: 0 1px 1px 0;
        transform: rotate(45deg);
      }
      .tooltip.no-arrow .arrow {
        display: none;
      }
      .tooltip.visible {
        opacity: 1;
        visibility: visible;
        transform: translate3d(0, 0, 0);
      }
    `;
    this._tooltip.className = 'tooltip';
    this._tooltip.setAttribute('popover', 'manual');
    this._tooltip.setAttribute('role', 'tooltip');
    this._tooltip.setAttribute('aria-hidden', 'true');
    this._content.className = 'content';
    this._arrow.className = 'arrow';
    this._tooltip.append(this._content, this._arrow);
    this._root.append(this._style, this._slot, this._tooltip);
    this._slot.addEventListener('slotchange', () => this._syncDescriptions());
  }

  connectedCallback(): void {
    this.addEventListener('pointerenter', this._onEnter);
    this.addEventListener('pointerleave', this._onLeave);
    this.addEventListener('focusin', this._onEnter);
    this.addEventListener('focusout', this._onLeave);
    this.addEventListener('keydown', this._onKeyDown);
    this.addEventListener('click', this._onClick);
    this._observer.observe(this, { childList: true, subtree: true });
    this._syncLabel();
  }

  disconnectedCallback(): void {
    this.removeEventListener('pointerenter', this._onEnter);
    this.removeEventListener('pointerleave', this._onLeave);
    this.removeEventListener('focusin', this._onEnter);
    this.removeEventListener('focusout', this._onLeave);
    this.removeEventListener('keydown', this._onKeyDown);
    this.removeEventListener('click', this._onClick);
    this._hovered = this._focused = false;
    this._clearShowTimer();
    this._hide();
    if (this._transientOpen && !this.controlled) this.open = false;
    this._observer.disconnect();
    this._clearDescriptions();
  }

  attributeChangedCallback(name: string): void {
    if (name === 'trigger') {
      this._hovered = this._focused = false;
      this._clearShowTimer();
      if (this._transientOpen && !this.controlled) this.open = false;
    }
    if (name === 'label') this._syncLabel();
    if (name === 'disabled') { this._clearShowTimer(); if (this.hasAttribute('disabled')) this._hide(); else if (this.open) this._show(); this._syncDescriptions(); }
    if (name === 'arrow' || name === 'no-arrow') this._syncArrow();
    if (name === 'open') { this._clearShowTimer(); if (this.open) this._show(); else this._hide(); }
    if (['placement', 'disabled', 'arrow', 'no-arrow', 'offset', 'fallback-placements'].includes(name) && this._visible) {
      this._syncPosition();
    }
  }

  get label(): string {
    return this.getAttribute('label') ?? '';
  }

  set label(value: string) {
    if (value) this.setAttribute('label', value);
    else this.removeAttribute('label');
  }

  get placement(): HYTooltipPlacement {
    return normalizePlacement(this.getAttribute('placement'));
  }

  set placement(value: HYTooltipPlacement) {
    this.setAttribute('placement', value);
  }
  get open(): boolean { return this.hasAttribute('open'); }
  set open(value: boolean) { this._transientOpen = false; this.toggleAttribute('open', value); }
  get controlled(): boolean { return this.hasAttribute('controlled'); }
  set controlled(value: boolean) { this.toggleAttribute('controlled', value); }
  get triggers(): readonly HYTooltipTrigger[] {
    return (this.getAttribute('trigger') ?? 'hover focus').split(/[,\s]+/).filter((value): value is HYTooltipTrigger => ['hover', 'focus', 'click', 'manual'].includes(value));
  }
  set triggers(value: readonly HYTooltipTrigger[]) { this.setAttribute('trigger', value.join(' ')); }
  get offset(): number { return readPopupOffset(this, TRIGGER_GAP); }
  set offset(value: number) { this.setAttribute('offset', String(value)); }
  get fallbackPlacements(): readonly HYTooltipPlacement[] {
    return (this.getAttribute('fallback-placements') ?? '').split(/[,\s]+/).filter((value): value is HYTooltipPlacement => TOOLTIP_PLACEMENTS.has(value as HYTooltipPlacement));
  }
  set fallbackPlacements(value: readonly HYTooltipPlacement[]) { this.setAttribute('fallback-placements', value.join(',')); }

  get delay(): number {
    const value = finiteNumber(this.getAttribute('delay'), DEFAULT_DELAY);
    return Number.isFinite(value) && value >= 0 ? value : DEFAULT_DELAY;
  }

  set delay(value: number) {
    this.setAttribute('delay', String(Math.max(0, value)));
  }

  get arrow(): boolean {
    if (this.hasAttribute('no-arrow')) return false;
    const value = this.getAttribute('arrow');
    return value === null || value !== 'false';
  }

  set arrow(value: boolean) {
    if (value) {
      this.removeAttribute('no-arrow');
      this.setAttribute('arrow', '');
    } else {
      this.setAttribute('arrow', 'false');
    }
  }

  private _onEnter = (event: Event): void => {
    const focus = event.type === 'focusin';
    if (!this.triggers.includes(focus ? 'focus' : 'hover')) return;
    if (this.hasAttribute('disabled') || !this.label) return;
    const active = this._hovered || this._focused;
    if (focus) this._focused = true; else this._hovered = true;
    if (active || this.open) return;
    this._syncDescriptions();
    this._showTimer = window.setTimeout(() => { this._showTimer = null; this._requestOpen(true); }, this.delay);
  };

  private _onLeave = (event: Event): void => {
    const focus = event.type === 'focusout';
    if (!this.triggers.includes(focus ? 'focus' : 'hover')) return;
    const next = (event as FocusEvent).relatedTarget;
    if (focus && next instanceof Node && this.contains(next)) return;
    if (focus) this._focused = false; else this._hovered = false;
    if (this._focused || this._hovered) return;
    this._clearShowTimer();
    this._requestOpen(false);
  };

  private _onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') { this._clearShowTimer(); this._requestOpen(false); }
  };

  private _onClick = (event: MouseEvent): void => { if (!event.defaultPrevented && this.triggers.includes('click')) this._requestOpen(!this.open); };
  private _transientOpen = false;
  private _requestOpen(open: boolean): void {
    if (open === this.open || open && (this.hasAttribute('disabled') || !this.label)) return;
    if (!this.controlled) { this.open = open; this._transientOpen = open; }
    this.dispatchEvent(new CustomEvent('open-change', { detail: { open }, bubbles: true, composed: true }));
  }

  private _show(): void {
    this._showTimer = null;
    if (!this.isConnected || this.hasAttribute('disabled') || !this.label) return;
    this._visible = true;
    if (this._tooltip.showPopover && !this._tooltip.matches(':popover-open')) this._tooltip.showPopover();
    this._tooltip.setAttribute('aria-hidden', 'false');
    this._syncArrow();
    this._syncPosition();
    this._tooltip.classList.add('visible');
    if (!this._positionListeners) {
      this._positionListeners = new AbortController();
      const { signal } = this._positionListeners;
      this.ownerDocument.defaultView?.addEventListener('resize', this._onViewportChange, { signal });
      for (let node: Node | null = this; node;) {
        if (node instanceof Document || node instanceof ShadowRoot) {
          node.addEventListener('scroll', this._onViewportChange, { capture: true, passive: true, signal });
        }
        node = node instanceof ShadowRoot ? node.host : (node instanceof Element ? node.assignedSlot : null) ?? node.parentNode;
      }
      watchPopupBoundary(this, this._onViewportChange, signal);
    }
  }

  private _hide(): void {
    this._positionListeners?.abort(); this._positionListeners = null;
    this._tooltip.setAttribute('aria-hidden', 'true');
    if (!this._visible) return;
    this._visible = false;
    this._tooltip.classList.remove('visible');
    if (this._tooltip.hidePopover && this._tooltip.matches(':popover-open')) this._tooltip.hidePopover();
  }

  private _onViewportChange = (): void => {
    if (this._visible) this._syncPosition();
  };

  private _syncLabel(): void {
    this._content.textContent = this.label;
    if (!this.label) { this._clearShowTimer(); this._hide(); }
    else if (this.open) this._show();
    this._syncDescriptions();
  }

  private _removeDescription(target: HTMLElement): void {
    const record = this._descriptions.get(target); if (!record) return;
    const ids = (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(id => id && id !== record.id);
    if (ids.length) target.setAttribute('aria-describedby', ids.join(' ')); else target.removeAttribute('aria-describedby');
    record.node.remove(); this._descriptions.delete(target);
  }

  private _clearDescriptions(): void {
    for (const target of [...this._descriptions.keys()]) this._removeDescription(target);
  }

  private _syncDescriptions(): void {
    if (!this.isConnected || this.hasAttribute('disabled') || !this.label) { this._clearDescriptions(); return; }
    const targets = new Set<HTMLElement>();
    const visit = (element: Element): void => {
      if (element instanceof HTMLElement && (element.hidden || element.inert || element.getAttribute('aria-hidden') === 'true')) return;
      if (element instanceof HTMLSlotElement) {
        for (const child of element.assignedElements({ flatten: true })) visit(child);
      } else if (element.shadowRoot) {
        for (const child of element.shadowRoot.children) visit(child);
      } else {
        if (element instanceof HTMLElement && (element.isContentEditable || element.matches('button,input,select,textarea,a[href],[tabindex],[role="button"],[role="textbox"],[role="slider"]'))) targets.add(element);
        for (const child of element.children) visit(child);
      }
    };
    for (const element of this._slot.assignedElements({ flatten: true })) {
      const before = targets.size; visit(element);
      if (targets.size === before && element instanceof HTMLElement && !element.hidden && !element.inert) targets.add(element);
    }
    for (const target of [...this._descriptions.keys()]) {
      const record = this._descriptions.get(target)!;
      if (!targets.has(target) || record.node.getRootNode() !== target.getRootNode()) this._removeDescription(target);
    }
    for (const target of targets) {
      let record = this._descriptions.get(target);
      if (!record) {
        const node = document.createElement('span'); node.hidden = true;
        const id = `hy-tooltip-description-${++HYTooltip._descriptionSequence}`; node.id = id;
        const scope = target.getRootNode();
        if (scope instanceof ShadowRoot) scope.append(node); else (target.ownerDocument.body ?? target.ownerDocument.documentElement).append(node);
        record = { node, id }; this._descriptions.set(target, record);
      }
      if (record.node.textContent !== this.label) record.node.textContent = this.label;
      const ids = new Set((target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean)); ids.add(record.id);
      const description = [...ids].join(' ');
      if (target.getAttribute('aria-describedby') !== description) target.setAttribute('aria-describedby', description);
    }
  }

  private _syncArrow(): void {
    this._tooltip.classList.toggle('no-arrow', !this.arrow);
  }

  private _syncPosition(): void {
    const hostRect = this.getBoundingClientRect();
    const bounds = popupBounds(this);
    constrainPopup(this._tooltip, bounds);
    const tooltipRect = this._measureTooltip();
    const gap = this.offset;
    const positions = [this.placement, ...this.fallbackPlacements].map(placement => {
      let top = getAlignedTop(hostRect, tooltipRect, placement);
      let left = getAlignedLeft(hostRect, tooltipRect, placement);
      if (placement.startsWith('top')) top = hostRect.top - tooltipRect.height - gap;
      else if (placement.startsWith('bottom')) top = hostRect.bottom + gap;
      else if (placement.startsWith('left')) left = hostRect.left - tooltipRect.width - gap;
      else if (placement.startsWith('right')) left = hostRect.right + gap;
      const overflow = Math.max(0, bounds.top + VIEWPORT_PADDING - top) + Math.max(0, top + tooltipRect.height + VIEWPORT_PADDING - bounds.bottom)
        + Math.max(0, bounds.left + VIEWPORT_PADDING - left) + Math.max(0, left + tooltipRect.width + VIEWPORT_PADDING - bounds.right);
      return { placement, top, left, overflow };
    });
    const best = positions.reduce((best, position) => position.overflow < best.overflow ? position : best);
    const { placement } = best;
    const top = clamp(best.top, bounds.top + VIEWPORT_PADDING, bounds.bottom - tooltipRect.height - VIEWPORT_PADDING);
    const left = clamp(best.left, bounds.left + VIEWPORT_PADDING, bounds.right - tooltipRect.width - VIEWPORT_PADDING);
    this._tooltip.style.top = `${top}px`;
    this._tooltip.style.left = `${left}px`;
    this._syncArrowPosition(hostRect, tooltipRect, top, left, placement);
  }

  private _syncArrowPosition(
    hostRect: DOMRect,
    tooltipRect: DOMRect,
    top: number,
    left: number,
    placement: HYTooltipPlacement,
  ): void {
    const x = clamp(hostRect.left + hostRect.width / 2 - left - ARROW_SIZE / 2, ARROW_OFFSET, tooltipRect.width - ARROW_OFFSET - ARROW_SIZE);
    const y = clamp(hostRect.top + hostRect.height / 2 - top - ARROW_SIZE / 2, ARROW_OFFSET, tooltipRect.height - ARROW_OFFSET - ARROW_SIZE);
    this._arrow.style.inset = 'auto';

    if (placement.startsWith('top')) {
      this._arrow.style.left = `${x}px`;
      this._arrow.style.bottom = `${-ARROW_SIZE / 2}px`;
      this._arrow.style.transform = 'rotate(45deg)';
      return;
    }

    if (placement.startsWith('bottom')) {
      this._arrow.style.left = `${x}px`;
      this._arrow.style.top = `${-ARROW_SIZE / 2}px`;
      this._arrow.style.transform = 'rotate(225deg)';
      return;
    }

    if (placement.startsWith('left')) {
      this._arrow.style.top = `${y}px`;
      this._arrow.style.right = `${-ARROW_SIZE / 2}px`;
      this._arrow.style.transform = 'rotate(315deg)';
      return;
    }

    this._arrow.style.top = `${y}px`;
    this._arrow.style.left = `${-ARROW_SIZE / 2}px`;
    this._arrow.style.transform = 'rotate(135deg)';
  }

  private _measureTooltip(): DOMRect {
    const previousVisibility = this._tooltip.style.visibility;
    const previousOpacity = this._tooltip.style.opacity;
    this._tooltip.style.visibility = 'hidden';
    this._tooltip.style.opacity = '0';
    this._tooltip.classList.add('visible');
    const rect = this._tooltip.getBoundingClientRect();
    this._tooltip.classList.toggle('visible', this._visible);
    this._tooltip.style.visibility = previousVisibility;
    this._tooltip.style.opacity = previousOpacity;
    return rect;
  }

  private _clearShowTimer(): void {
    if (this._showTimer === null) return;
    window.clearTimeout(this._showTimer);
    this._showTimer = null;
  }
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

function normalizePlacement(value: string | null): HYTooltipPlacement {
  return value && TOOLTIP_PLACEMENTS.has(value as HYTooltipPlacement)
    ? value as HYTooltipPlacement
    : 'top';
}

function getAlignedTop(hostRect: DOMRect, tooltipRect: DOMRect, placement: HYTooltipPlacement): number {
  if (placement.endsWith('Top')) return hostRect.top;
  if (placement.endsWith('Bottom')) return hostRect.bottom - tooltipRect.height;
  return hostRect.top + (hostRect.height - tooltipRect.height) / 2;
}

function getAlignedLeft(hostRect: DOMRect, tooltipRect: DOMRect, placement: HYTooltipPlacement): number {
  if (placement.endsWith('Left')) return hostRect.left;
  if (placement.endsWith('Right')) return hostRect.right - tooltipRect.width;
  return hostRect.left + (hostRect.width - tooltipRect.width) / 2;
}

export function defineTooltipComponents(): void {
  if (!customElements.get('hy-tooltip')) {
    customElements.define('hy-tooltip', HYTooltip);
  }
}
