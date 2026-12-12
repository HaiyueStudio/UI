import { HYModal } from './internal/modal.js';
import { HYPointerDrag } from './internal/pointer-drag.js';
import { finiteNumber } from './internal/numbers.js';
import { hyText, watchLocale } from './internal/locale.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYBottomPanelSnapDetail {
  readonly index: number;
  readonly previousIndex: number;
  readonly height: number;
  readonly source: 'drag' | 'keyboard';
}

const defaultPoints = [240, 440, 640];

/** Modal bottom panel with a dedicated resize handle and independently scrolling content. */
export class HYBottomPanel extends HYModal {
  private readonly _surface: HTMLDialogElement;
  private readonly _handle = document.createElement('div');
  private readonly _resizeDrag = new HYPointerDrag();
  private _points = [...defaultPoints];
  private _listeners: AbortController | undefined;
  private _stopResizeLocale: (() => void) | undefined;

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'snap-index', 'resize-label', 'resize-disabled'];
  }

  constructor() {
    super();
    const root = this.shadowRoot!;
    this._surface = root.querySelector('dialog')!;
    const style = document.createElement('style');
    style.textContent = `
      :host dialog, :host([centered="false"]) dialog { inset: auto 0 0; margin: 0 auto; width: min(100%, var(--_hy-modal-width, var(--hy-bottom-panel-max-width, 560px))); max-width: 100%; height: var(--_hy-bottom-panel-height); max-height: calc(100vh - 16px); max-height: calc(100dvh - 16px); border-radius: var(--hy-bottom-panel-radius, var(--hy-radius-xl, 12px)) var(--hy-bottom-panel-radius, var(--hy-radius-xl, 12px)) 0 0; transition: height var(--hy-bottom-panel-duration, 180ms) ease; }
      :host dialog[open] { animation: hy-bottom-panel-enter var(--hy-bottom-panel-duration, 180ms) ease-out; }
      :host dialog[data-resizing] { transition: none; }
      @keyframes hy-bottom-panel-enter { from { transform: translateY(100%); } to { transform: none; } }
      .resize-handle { display: grid; place-items: center; flex: 0 0 auto; min-block-size: var(--hy-mobile-target-size, 44px); touch-action: none; user-select: none; cursor: ns-resize; }
      .resize-handle::after { content: ""; inline-size: 44px; block-size: 4px; border-radius: 999px; background: var(--hy-bottom-panel-handle-color, var(--hy-border-strong-color, #484b84)); }
      .resize-handle[aria-disabled="true"] { cursor: default; }
      .resize-handle:focus-visible { outline: 2px solid var(--hy-focus-border-color, #799cff); outline-offset: -3px; }
      [part="header"] { min-height: max(44px, var(--hy-mobile-target-size, 44px)); }
      [part="close-button"] { min-width: var(--hy-mobile-target-size, 44px); min-height: var(--hy-mobile-target-size, 44px); }
      [part="body"] { overscroll-behavior-y: contain; padding-block-end: max(var(--hy-space-7, 14px), env(safe-area-inset-bottom, 0px)); }
      [part="footer"] { padding-block-end: max(var(--hy-space-6, 12px), env(safe-area-inset-bottom, 0px)); }
      @media (prefers-reduced-motion: reduce) { :host dialog[open] { animation: none; transition: none; } }
    `;
    this._handle.className = 'resize-handle'; this._handle.part.add('handle');
    this._handle.setAttribute('role', 'slider');
    this._handle.setAttribute('aria-orientation', 'vertical');
    this._handle.addEventListener('pointerdown', this._beginResize);
    this._handle.addEventListener('keydown', this._keydown);
    this._surface.addEventListener('cancel', event => {
      if (!this._surface.hasAttribute('data-resizing')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this._resizeDrag.cancel();
    }, { capture: true });
    this._surface.prepend(this._handle);
    root.append(style);
  }

  override connectedCallback(): void {
    upgradeProperties(this, 'snapPoints', 'snapIndex', 'resizeDisabled', 'open');
    this._stopResizeLocale = watchLocale(this, () => this._sync());
    this._listeners = new AbortController();
    const view = this.ownerDocument.defaultView;
    const resize = () => { this._resizeDrag.cancel(); this._sync(); };
    view?.addEventListener('resize', resize, { signal: this._listeners.signal });
    view?.visualViewport?.addEventListener('resize', resize, { signal: this._listeners.signal });
    this.ownerDocument.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !this._surface.hasAttribute('data-resizing')) return;
      event.preventDefault();
      event.stopPropagation();
      this._resizeDrag.cancel();
    }, { capture: true, signal: this._listeners.signal });
    this._sync();
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    this._resizeDrag.cancel(); this._listeners?.abort(); this._listeners = undefined;
    this._stopResizeLocale?.(); this._stopResizeLocale = undefined;
    super.disconnectedCallback();
  }

  override attributeChangedCallback(name: string, before: string | null, value: string | null): void {
    if (before !== value && ['open', 'snap-index', 'resize-disabled', 'max-height'].includes(name)) this._resizeDrag.cancel();
    this._sync();
    super.attributeChangedCallback(name, before, value);
  }

  get snapPoints(): readonly number[] { return [...this._points]; }
  set snapPoints(points: readonly number[]) {
    const normalized = [...new Set(points.filter(Number.isFinite).map(Math.round).filter(point => point > 0))].sort((a, b) => a - b);
    this._resizeDrag.cancel();
    this._points = normalized.length ? normalized : [...defaultPoints];
    this._sync();
  }

  get snapIndex(): number {
    return Math.max(0, Math.min(this._points.length - 1, Math.trunc(finiteNumber(this.getAttribute('snap-index'), 0))));
  }
  set snapIndex(value: number) { this.setAttribute('snap-index', String(value)); }
  get resizeDisabled(): boolean { return this.hasAttribute('resize-disabled'); }
  set resizeDisabled(disabled: boolean) { this.toggleAttribute('resize-disabled', Boolean(disabled)); }

  private _heights(): number[] {
    const view = this.ownerDocument.defaultView;
    const viewport = view ? Math.min(view.innerHeight, view.visualViewport?.height ?? Infinity) : Infinity;
    const limit = Math.max(1, viewport - (this.maxHeight ? 32 : 16));
    return this._points.map(point => Math.min(Math.max(96, point), this.maxHeight || Infinity, limit));
  }

  private _paint(height: number): void {
    this._surface.style.setProperty('--_hy-bottom-panel-height', `${height}px`);
  }

  private _sync(): void {
    const height = this._heights()[this.snapIndex]!;
    const disabled = this.resizeDisabled || this._points.length < 2;
    this._paint(height);
    this._handle.tabIndex = disabled ? -1 : 0;
    this._handle.setAttribute('aria-disabled', String(disabled));
    this._handle.setAttribute('aria-label', this.getAttribute('resize-label') ?? hyText(this, 'Panel height'));
    this._handle.setAttribute('aria-valuemin', '1');
    this._handle.setAttribute('aria-valuemax', String(this._points.length));
    this._handle.setAttribute('aria-valuenow', String(this.snapIndex + 1));
    this._handle.setAttribute('aria-valuetext', hyText(this, '{0} pixels', Math.round(height)));
  }

  private _change(index: number, source: HYBottomPanelSnapDetail['source']): void {
    const previousIndex = this.snapIndex;
    if (index !== previousIndex) this.snapIndex = index;
    else this._sync();
    if (index === previousIndex) return;
    const detail: HYBottomPanelSnapDetail = { index, previousIndex, height: this._heights()[index]!, source };
    this.dispatchEvent(new CustomEvent('snap-change', { detail, bubbles: true, composed: true }));
  }

  private _beginResize = (origin: PointerEvent): void => {
    if (origin.defaultPrevented || !this.open || this.resizeDisabled || this._points.length < 2) return;
    const heights = this._heights();
    const initial = this._surface.getBoundingClientRect().height;
    const heightAt = (event: PointerEvent) => Math.max(heights[0]!, Math.min(heights.at(-1)!, initial + origin.clientY - event.clientY));
    this._resizeDrag.start(origin, this._handle, {
      start: () => { this._surface.setAttribute('data-resizing', ''); return true; },
      move: event => this._paint(heightAt(event)),
      end: (event, cancelled) => {
        this._surface.removeAttribute('data-resizing');
        if (cancelled || !this.open) { this._sync(); return; }
        const height = heightAt(event);
        let nearest = this.snapIndex;
        for (const [index, point] of heights.entries()) {
          if (Math.abs(point - height) < Math.abs(heights[nearest]! - height)) nearest = index;
        }
        this._change(nearest, 'drag');
      },
    }, 5);
  };

  private _keydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || this.resizeDisabled || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const current = this.snapIndex;
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? this._points.length - 1
      : event.key === 'ArrowUp' || event.key === 'ArrowRight' ? current + 1
        : event.key === 'ArrowDown' || event.key === 'ArrowLeft' ? current - 1 : null;
    if (index === null) return;
    event.preventDefault();
    this._change(Math.max(0, Math.min(this._points.length - 1, index)), 'keyboard');
  };
}

export function defineBottomPanelComponents(): void {
  if (!customElements.get('hy-bottom-panel')) customElements.define('hy-bottom-panel', HYBottomPanel);
}
