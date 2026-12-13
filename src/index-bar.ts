import { hyText, watchLocale } from './internal/locale.js';
import { HYPointerDrag, dragViewportGeometry } from './internal/pointer-drag.js';
import { sectionAtOffset } from './internal/scroll-sections.js';
import { upgradeProperties } from './internal/upgrade-properties.js';
import { finiteNumber } from './internal/numbers.js';

export interface HYIndexBarChangeDetail {
  readonly index: string;
  readonly previousIndex: string;
  readonly source: 'pointer' | 'keyboard' | 'scroll' | 'api';
}

interface Section {
  readonly index: string;
  readonly target: HTMLElement;
  readonly button: HTMLButtonElement;
}

/** Finger-scrubbable section navigation for a slotted, independently scrolling list. */
export class HYIndexBar extends HTMLElement {
  private readonly _viewport: HTMLElement;
  private readonly _rail: HTMLElement;
  private readonly _slot: HTMLSlotElement;
  private readonly _spacer: HTMLElement;
  private readonly _indicator: HTMLElement;
  private readonly _caption: HTMLElement;
  private readonly _drag = new HYPointerDrag();
  private readonly _resize = new ResizeObserver(() => this._layout());
  private readonly _observer = new MutationObserver(() => this._readSections());
  private _sections: Section[] = [];
  private _activeIndex = '';
  private _frame = 0;
  private _visible = false;
  private _scrubbing = false;
  private _container: HTMLElement | null = null;
  private _external: HTMLElement | null = null;
  private _tracking: AbortController | undefined;
  private _stopLocale: (() => void) | undefined;

  static get observedAttributes(): string[] { return ['aria-label', 'disabled', 'hide-indicator', 'sticky', 'sticky-offset-top', 'rail-position']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; min-inline-size: 0; color: var(--hy-text-color, #eef0ff); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
        .layout { display: grid; grid-template-columns: minmax(0, 1fr) var(--hy-index-bar-rail-width, var(--hy-mobile-target-size, 44px)); position: relative; background: var(--hy-index-bar-bg-color, var(--hy-surface-elevated-color, #181a40)); }
        :host([rail-position="start"]) .layout { grid-template-columns: var(--hy-index-bar-rail-width, var(--hy-mobile-target-size, 44px)) minmax(0, 1fr); }
        :host([rail-position="start"]) .rail { order: -1; }
        :host([rail-position="start"]) .indicator { inset-inline: calc(var(--hy-index-bar-rail-width, var(--hy-mobile-target-size, 44px)) + 8px) auto; }
        :host .layout:has(.rail[hidden]) { grid-template-columns: minmax(0, 1fr); }
        .caption { position: sticky; z-index: 2; inset-block-start: 0; background: var(--hy-index-bar-bg-color, var(--hy-surface-elevated-color, #181a40)); color: var(--hy-secondary-text-color, #a9add4); padding: 4px 12px; font-weight: var(--hy-font-weight-semibold, 600); }
        button:disabled { opacity: .5; cursor: default; }
        .viewport { block-size: var(--hy-index-bar-height, 20rem); min-inline-size: 0; overflow: auto; overscroll-behavior: contain; scroll-behavior: auto; overflow-anchor: none; }
        .rail { display: flex; flex-direction: column; justify-content: center; min-block-size: 0; min-inline-size: 0; block-size: var(--hy-index-bar-height, 20rem); padding: var(--hy-space-2, 4px); touch-action: none; user-select: none; }
        button { flex: 1; min-block-size: 0; max-block-size: 36px; min-inline-size: 0; padding: 0; border: 0; border-radius: var(--hy-radius-sm, 4px); color: var(--hy-secondary-text-color, #a9add4); background: transparent; font: var(--hy-font-size-sm, 12px)/1 var(--hy-font-family, system-ui, sans-serif); overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
        button[aria-current="location"] { color: var(--hy-selected-text-color, #fff); background: var(--hy-index-bar-highlight-color, var(--hy-accent-strong-color, #554cc6)); }
        :is(button, .viewport):focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -2px; }
        .indicator { position: absolute; z-index: 1; inset-block-start: 50%; inset-inline-end: calc(var(--hy-index-bar-rail-width, var(--hy-mobile-target-size, 44px)) + 8px); transform: translateY(-50%); display: grid; place-items: center; min-inline-size: 48px; min-block-size: 48px; padding-inline: 8px; border-radius: var(--hy-radius-lg, 8px); color: var(--hy-selected-text-color, #fff); background: var(--hy-accent-strong-color, #554cc6); font-size: var(--hy-font-size-xl, 20px); pointer-events: none; }
        [hidden] { display: none; }
      </style>
      <div class="caption" part="caption" hidden></div>
      <div class="layout" part="layout">
        <div class="viewport" part="viewport" role="region" tabindex="0"><slot></slot><div class="spacer" aria-hidden="true"></div></div>
        <nav class="rail" part="rail" data-no-pull data-no-panel-drag></nav>
        <span part="indicator" class="indicator" hidden aria-hidden="true"></span>
      </div>`;
    this._viewport = root.querySelector('.viewport')!;
    this._rail = root.querySelector('.rail')!;
    this._slot = root.querySelector('slot')!;
    this._spacer = root.querySelector('.spacer')!;
    this._indicator = root.querySelector('.indicator')!;
    this._caption = root.querySelector('.caption')!;
    this._slot.addEventListener('slotchange', () => this._readSections());
    this._viewport.addEventListener('scroll', () => {
      const view = this.ownerDocument.defaultView;
      if (!view || this._frame) return;
      this._frame = view.requestAnimationFrame(() => {
        this._frame = 0;
        this._syncFromScroll();
      });
    }, { passive: true });
    this._rail.addEventListener('pointerdown', this._begin);
    this._rail.addEventListener('keydown', this._keydown);
  }

  connectedCallback(): void {
    upgradeProperties(this, 'disabled', 'sticky', 'railPosition', 'stickyOffsetTop', 'indicatorContainer');
    this._stopLocale = watchLocale(this, () => this._label());
    this._observer.observe(this, { subtree: true, attributes: true, attributeFilter: ['data-index', 'data-index-label'] });
    this._label();
    this._readSections();
  }

  disconnectedCallback(): void {
    this._drag.cancel(); this._hideIndicator(); this._resize.disconnect(); this._observer.disconnect();
    this.ownerDocument.defaultView?.cancelAnimationFrame(this._frame);
    this._frame = 0; this._visible = false;
    this._stopLocale?.(); this._stopLocale = undefined;
  }

  attributeChangedCallback(): void {
    this._drag.cancel();
    this._caption.style.insetBlockStart = this.stickyOffsetTop + 'px';
    this._label();
    this._setActive(this._activeIndex);
  }

  get activeIndex(): string { return this._activeIndex; }
  get sticky(): boolean { return this.hasAttribute('sticky'); }
  set sticky(value: boolean) { this.toggleAttribute('sticky', Boolean(value)); }
  get stickyOffsetTop(): number { return Math.max(0, finiteNumber(this.getAttribute('sticky-offset-top'), 0)); }
  set stickyOffsetTop(value: number) { this.setAttribute('sticky-offset-top', String(value)); }
  /** Same-document mount for the transient drag indicator. Falls back to the inline indicator. */
  get indicatorContainer(): HTMLElement | null { return this._container; }
  set indicatorContainer(value: HTMLElement | null) {
    if (value === this._container) return;
    this._drag.cancel();
    this._container = value;
  }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }
  get railPosition(): 'start' | 'end' { return this.getAttribute('rail-position') === 'start' ? 'start' : 'end'; }
  set railPosition(value: 'start' | 'end') { this.setAttribute('rail-position', value); }
  scrollToIndex(index: string): boolean { return this._go(index, 'api'); }

  private _label(): void {
    this._rail.setAttribute('aria-label', this.getAttribute('aria-label') ?? hyText(this, 'Section index'));
    this._viewport.setAttribute('aria-label', hyText(this, 'Indexed content'));
  }

  private _readSections(): void {
    if (!this.isConnected) return;
    this._drag.cancel();
    const focused = this.shadowRoot?.activeElement;
    const activeButton = this._sections.find(section => section.button === focused)?.index;
    const known = new Set<string>();
    this._sections = this._slot.assignedElements({ flatten: true }).flatMap(target => {
      if (!(target instanceof HTMLElement)) return [];
      const index = target.getAttribute('data-index')?.trim();
      if (!index || known.has(index)) return [];
      known.add(index);
      const button = document.createElement('button');
      button.type = 'button'; button.part.add('index');
      button.textContent = index;
      button.setAttribute('aria-label', target.getAttribute('data-index-label') || index);
      button.addEventListener('click', event => this._go(index, event.detail === 0 ? 'keyboard' : 'pointer'));
      return [{ index, target, button }];
    });
    this._rail.replaceChildren(...this._sections.map(section => section.button));
    this._rail.hidden = !this._sections.length;
    this._setActive(known.has(this._activeIndex) ? this._activeIndex : this._sections[0]?.index ?? '');
    if (activeButton) this._sections.find(section => section.index === activeButton)?.button.focus({ preventScroll: true });
    this._resize.disconnect();
    this._resize.observe(this._viewport);
    for (const { target } of this._sections) this._resize.observe(target);
    this._layout();
  }

  private _layout(): void {
    const last = this._sections.at(-1)?.target;
    const height = this._viewport.clientHeight;
    this._spacer.style.height = `${last ? Math.max(0, height - last.offsetHeight) : 0}px`;
    if (!height) { this._visible = false; return; }
    if (!this._visible) {
      this._visible = true;
      const selected = this._sections.find(section => section.index === this._activeIndex);
      if (selected) this._align(selected.target);
    }
    this._syncFromScroll();
  }

  private _syncFromScroll(): void {
    if (!this._visible || this._scrubbing) return;
    const section = sectionAtOffset(this._sections, this._viewport.getBoundingClientRect().top + 2);
    if (section && section.index !== this._activeIndex) this._setActive(section.index, 'scroll');
  }

  private _setActive(index: string, source?: HYIndexBarChangeDetail['source']): void {
    const previousIndex = this._activeIndex;
    this._activeIndex = index;
    this._caption.hidden = !this.sticky || !index;
    this._caption.textContent = this._sections.find(section => section.index === index)?.button.getAttribute('aria-label') ?? index;
    for (const section of this._sections) {
      section.button.disabled = this.disabled;
      const active = index === section.index;
      section.button.tabIndex = active ? 0 : -1;
      if (active) section.button.setAttribute('aria-current', 'location');
      else section.button.removeAttribute('aria-current');
    }
    if (!source || previousIndex === index) return;
    const detail: HYIndexBarChangeDetail = { index, previousIndex, source };
    this.dispatchEvent(new CustomEvent('index-change', { detail, bubbles: true, composed: true }));
  }

  private _align(target: HTMLElement): void {
    const { top, scaleY } = dragViewportGeometry(this._viewport);
    this._viewport.scrollTop += (target.getBoundingClientRect().top - top) / scaleY;
  }
  private _go(index: string, source: HYIndexBarChangeDetail['source']): boolean {
    if (this.disabled && source !== 'api') return false;
    const section = this._sections.find(item => item.index === index);
    if (!section) return false;
    if (this._viewport.clientHeight) this._align(section.target);
    this._setActive(index, source);
    return true;
  }

  private _positionExternal = (): void => {
    if (!this._external) return;
    if (!this._external.isConnected || !this._external.matches(':popover-open')) {
      this._clearExternal();
      return;
    }
    const rect = this._indicator.getBoundingClientRect();
    this._external.style.left = rect.left + rect.width / 2 + 'px';
    this._external.style.top = rect.top + rect.height / 2 + 'px';
  };

  private _showIndicator(): void {
    if (this.hasAttribute('hide-indicator')) return;
    this._indicator.hidden = false;
    const view = this.ownerDocument.defaultView;
    const target = this._container;
    if (!view || !target?.isConnected || target.ownerDocument !== this.ownerDocument || this.contains(target)) return;
    const marker = this.ownerDocument.createElement('span');
    if (!marker.showPopover) return;
    marker.setAttribute('aria-hidden', 'true');
    marker.dataset.hyIndexIndicator = '';
    marker.popover = 'manual';
    marker.style.cssText = 'position:fixed;inset:auto;margin:0;transform:translate(-50%,-50%);border:0;padding:0;pointer-events:none;place-items:center;';
    // Copy resolved tokens from the local shadow tree, including a scoped theme.
    const style = view.getComputedStyle(this._indicator);
    for (const key of ['font', 'font-size', 'color', 'background-color', 'min-width', 'min-height', 'padding-inline', 'border-radius']) {
      marker.style.setProperty(key, style.getPropertyValue(key));
    }
    target.append(marker);
    try { marker.showPopover(); } catch { /* The target may have become detached. */ }
    if (!marker.matches(':popover-open')) { marker.remove(); return; }
    marker.style.display = 'grid';
    this._indicator.style.visibility = 'hidden';
    this._external = marker;
    this._tracking = new AbortController();
    const { signal } = this._tracking;
    view.addEventListener('scroll', this._positionExternal, { capture: true, signal });
    view.addEventListener('resize', this._positionExternal, { signal });
  }

  private _clearExternal(): void {
    this._tracking?.abort();
    this._tracking = undefined;
    this._external?.remove();
    this._external = null;
    this._indicator.style.removeProperty('visibility');
  }

  private _hideIndicator(): void {
    this._clearExternal();
    this._indicator.hidden = true;
    this._scrubbing = false;
  }

  private _begin = (origin: PointerEvent): void => {
    if (origin.defaultPrevented || this.disabled || !this._sections.length) return;
    let lastY = origin.clientY;
    const scrub = (event: PointerEvent) => {
      lastY = event.clientY;
      let nearest = this._sections[0]!;
      let distance = Infinity;
      for (const section of this._sections) {
        const rect = section.button.getBoundingClientRect();
        const difference = Math.abs(event.clientY - rect.top - rect.height / 2);
        if (difference < distance) { nearest = section; distance = difference; }
      }
      if (this._indicator.textContent !== nearest.index) this._indicator.textContent = nearest.index;
      if (this._external) {
        this._external.textContent = nearest.index;
        this._positionExternal();
      }
      if (this._activeIndex !== nearest.index || event === origin) this._go(nearest.index, 'pointer');
    };
    if (!this._drag.start(origin, this._rail, {
      start: () => true,
      move: scrub,
      end: (event, cancelled) => {
        if (!cancelled && event.clientY !== lastY && this._sections.length) scrub(event);
        this._hideIndicator();
        this._syncFromScroll();
      },
    })) return;
    // Install cancellation before publishing index-change, which may synchronously remove this bar.
    this._scrubbing = true;
    this._showIndicator();
    scrub(origin);
  };

  private _keydown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const current = this._sections.findIndex(section => section.button === event.target);
    if (current < 0) return;
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? this._sections.length - 1
      : event.key === 'ArrowUp' ? current - 1 : event.key === 'ArrowDown' ? current + 1 : null;
    if (index === null) return;
    event.preventDefault();
    const section = this._sections[Math.max(0, Math.min(this._sections.length - 1, index))]!;
    this._go(section.index, 'keyboard'); section.button.focus({ preventScroll: true });
  };
}

export function defineIndexBarComponents(): void {
  if (!customElements.get('hy-index-bar')) customElements.define('hy-index-bar', HYIndexBar);
}
