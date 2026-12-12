import { hyText, watchLocale } from './internal/locale.js';
import { HYPointerDrag } from './internal/pointer-drag.js';
import { scrollToSection, sectionAtOffset } from './internal/scroll-sections.js';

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
  private readonly _drag = new HYPointerDrag();
  private readonly _resize = new ResizeObserver(() => this._layout());
  private readonly _observer = new MutationObserver(() => this._readSections());
  private _sections: Section[] = [];
  private _activeIndex = '';
  private _frame = 0;
  private _visible = false;
  private _stopLocale: (() => void) | undefined;

  static get observedAttributes(): string[] { return ['aria-label']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; min-inline-size: 0; color: var(--hy-text-color, #eef0ff); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
        .layout { display: grid; grid-template-columns: minmax(0, 1fr) var(--hy-index-bar-rail-width, var(--hy-mobile-target-size, 44px)); position: relative; background: var(--hy-index-bar-bg-color, var(--hy-surface-elevated-color, #181a40)); }
        .layout:has(.rail[hidden]) { grid-template-columns: minmax(0, 1fr); }
        .viewport { block-size: var(--hy-index-bar-height, 20rem); min-inline-size: 0; overflow: auto; overscroll-behavior: contain; scroll-behavior: auto; overflow-anchor: none; }
        .rail { display: flex; flex-direction: column; justify-content: center; min-block-size: 0; min-inline-size: 0; block-size: var(--hy-index-bar-height, 20rem); padding: var(--hy-space-2, 4px); touch-action: none; user-select: none; }
        button { flex: 1; min-block-size: 0; max-block-size: 36px; min-inline-size: 0; padding: 0; border: 0; border-radius: var(--hy-radius-sm, 4px); color: var(--hy-secondary-text-color, #a9add4); background: transparent; font: var(--hy-font-size-sm, 12px)/1 var(--hy-font-family, system-ui, sans-serif); overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
        button[aria-current="location"] { color: var(--hy-selected-text-color, #fff); background: var(--hy-accent-strong-color, #554cc6); }
        :is(button, .viewport):focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -2px; }
        .indicator { position: absolute; z-index: 1; inset-block-start: 50%; inset-inline-end: calc(var(--hy-index-bar-rail-width, var(--hy-mobile-target-size, 44px)) + 8px); transform: translateY(-50%); display: grid; place-items: center; min-inline-size: 48px; min-block-size: 48px; padding-inline: 8px; border-radius: var(--hy-radius-lg, 8px); color: var(--hy-selected-text-color, #fff); background: var(--hy-accent-strong-color, #554cc6); font-size: var(--hy-font-size-xl, 20px); pointer-events: none; }
        [hidden] { display: none; }
      </style>
      <div class="layout" part="layout">
        <div class="viewport" part="viewport" role="region" tabindex="0"><slot></slot><div class="spacer" aria-hidden="true"></div></div>
        <nav class="rail" part="rail"></nav>
        <span part="indicator" class="indicator" hidden aria-hidden="true"></span>
      </div>`;
    this._viewport = root.querySelector('.viewport')!;
    this._rail = root.querySelector('.rail')!;
    this._slot = root.querySelector('slot')!;
    this._spacer = root.querySelector('.spacer')!;
    this._indicator = root.querySelector('.indicator')!;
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
    this._stopLocale = watchLocale(this, () => this._label());
    this._observer.observe(this, { subtree: true, attributes: true, attributeFilter: ['data-index', 'data-index-label'] });
    this._label();
    this._readSections();
  }

  disconnectedCallback(): void {
    this._drag.cancel(); this._resize.disconnect(); this._observer.disconnect();
    this.ownerDocument.defaultView?.cancelAnimationFrame(this._frame);
    this._frame = 0; this._visible = false;
    this._stopLocale?.(); this._stopLocale = undefined;
  }

  attributeChangedCallback(): void { this._label(); }

  get activeIndex(): string { return this._activeIndex; }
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
      if (selected) scrollToSection(selected.target, this._viewport);
    }
    this._syncFromScroll();
  }

  private _syncFromScroll(): void {
    if (!this._visible || !this._indicator.hidden) return;
    const section = sectionAtOffset(this._sections, this._viewport.getBoundingClientRect().top + 2);
    if (section) this._setActive(section.index, 'scroll');
  }

  private _setActive(index: string, source?: HYIndexBarChangeDetail['source']): void {
    const previousIndex = this._activeIndex;
    this._activeIndex = index;
    for (const section of this._sections) {
      const active = index === section.index;
      section.button.tabIndex = active ? 0 : -1;
      if (active) section.button.setAttribute('aria-current', 'location');
      else section.button.removeAttribute('aria-current');
    }
    if (!source || previousIndex === index) return;
    const detail: HYIndexBarChangeDetail = { index, previousIndex, source };
    this.dispatchEvent(new CustomEvent('index-change', { detail, bubbles: true, composed: true }));
  }

  private _go(index: string, source: HYIndexBarChangeDetail['source']): boolean {
    const section = this._sections.find(item => item.index === index);
    if (!section) return false;
    if (this._viewport.clientHeight) scrollToSection(section.target, this._viewport);
    this._setActive(index, source);
    return true;
  }

  private _begin = (origin: PointerEvent): void => {
    if (origin.defaultPrevented || !this._sections.length) return;
    const scrub = (event: PointerEvent) => {
      let nearest = this._sections[0]!;
      let distance = Infinity;
      for (const section of this._sections) {
        const rect = section.button.getBoundingClientRect();
        const difference = Math.abs(event.clientY - rect.top - rect.height / 2);
        if (difference < distance) { nearest = section; distance = difference; }
      }
      if (this._indicator.textContent !== nearest.index) this._indicator.textContent = nearest.index;
      if (this._activeIndex !== nearest.index || event === origin) this._go(nearest.index, 'pointer');
    };
    this._drag.start(origin, this._rail, {
      start: () => {
        this._indicator.hidden = false; scrub(origin); return true;
      },
      move: scrub,
      end: () => {
        this._indicator.hidden = true;
        this._syncFromScroll();
      },
    });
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
