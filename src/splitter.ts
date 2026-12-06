import { HYPointerDrag } from './internal/pointer-drag.js';
import { finiteNumber } from './internal/numbers.js';

export interface HYSplitterResizeDetail { readonly sizes: readonly number[]; readonly divider: number; }
interface Pane { node: HTMLElement; min: number; max: number; preferred: number; declaredCollapsed: boolean; }

/** Multi-pane splitter. Each child can specify size, min-size, max-size and collapsible. */
export class HYSplitter extends HTMLElement {
  static get observedAttributes(): string[] { return ['vertical', 'bar-size']; }
  private readonly _layout = document.createElement('div');
  private readonly _measure = new ResizeObserver(() => this._apply());
  private readonly _mutations = new MutationObserver(records => {
    if (records.some(record => record.type === 'childList' && record.target === this || record.type === 'attributes' && (record.target as Node).parentNode === this)) this._rebuild();
  });
  private readonly _pointer = new HYPointerDrag();
  private readonly _collapsed = new Set<HTMLElement>();
  private readonly _restored = new Map<HTMLElement, number>();
  private readonly _slots = new Map<HTMLElement, { original: string | null; generated: string }>();
  private _panes: Pane[] = [];
  private _bars: HTMLElement[] = [];
  private _sizes: number[] = [];
  private _preferred: number[] = [];
  private _nextId = 0;

  constructor() {
    super(); const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display:block; min-inline-size:0; min-block-size:0; }
      :host([vertical]) { block-size:var(--hy-splitter-height,320px); }
      .layout { display:grid; inline-size:100%; block-size:100%; min-inline-size:0; min-block-size:0; overflow:auto; }
      .pane { min-inline-size:0; min-block-size:0; overflow:auto; }
      .divider { background:var(--hy-border-color,#303746); cursor:col-resize; touch-action:none; }
      :host([vertical]) .divider { cursor:row-resize; }
      .divider:hover, .divider:focus-visible { background:var(--hy-accent-color,#79a8ff); outline:2px solid var(--hy-focus-border-color,#79a8ff); outline-offset:-2px; }
    `;
    this._layout.className = 'layout'; this._layout.part.add('layout'); root.append(style, this._layout);
  }
  connectedCallback(): void {
    this._mutations.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['size', 'min-size', 'max-size', 'collapsible', 'collapsed'] });
    this._measure.observe(this); this._rebuild();
  }
  disconnectedCallback(): void {
    this._measure.disconnect(); this._mutations.disconnect(); this._pointer.cancel();
    for (const node of this._slots.keys()) this._releaseSlot(node);
  }
  attributeChangedCallback(): void { this._pointer.cancel(); this._apply(); }
  get vertical(): boolean { return this.hasAttribute('vertical'); }
  set vertical(value: boolean) { this.toggleAttribute('vertical', value); }
  get barSize(): number { return Math.max(2, Math.min(24, finiteNumber(this.getAttribute('bar-size'), 8))); }
  set barSize(value: number) { this.setAttribute('bar-size', String(value)); }
  get sizes(): readonly number[] { return [...this._sizes]; }
  set sizes(value: readonly number[]) {
    this._preferred = value.map(size => Math.max(0, finiteNumber(size, 0)));
    this._apply();
  }
  get collapsedPanels(): readonly number[] { return this._panes.flatMap((pane, index) => this._collapsed.has(pane.node) ? [index] : []); }

  collapse(index: number): boolean { return this._setCollapsed(index, true); }
  expand(index: number): boolean { return this._setCollapsed(index, false); }
  togglePanel(index: number): boolean { return this._setCollapsed(index, !this.collapsedPanels.includes(index)); }

  private _setCollapsed(index: number, collapsed: boolean): boolean {
    const pane = this._panes[index];
    if (!pane || !pane.node.hasAttribute('collapsible') || collapsed === this._collapsed.has(pane.node) ||
      collapsed && this._collapsed.size + 1 >= this._panes.length) return false;
    this._preferred = [...this._sizes];
    if (collapsed) { this._restored.set(pane.node, this._sizes[index] ?? pane.preferred); this._collapsed.add(pane.node); }
    else {
      this._collapsed.delete(pane.node);
      const restore = Math.max(pane.min, Math.min(pane.max, this._restored.get(pane.node) ?? pane.preferred));
      let remaining = restore;
      for (const [otherIndex, other] of this._panes.entries()) {
        if (otherIndex === index || this._collapsed.has(other.node)) continue;
        const available = Math.max(0, (this._preferred[otherIndex] ?? 0) - other.min);
        const taken = Math.min(remaining, available);
        this._preferred[otherIndex] = (this._preferred[otherIndex] ?? 0) - taken;
        remaining -= taken;
      }
      this._preferred[index] = Math.max(pane.min, restore - remaining);
    }
    this._apply();
    this.dispatchEvent(new CustomEvent('collapse-change', { detail: { index, collapsed, sizes: this.sizes }, bubbles: true, composed: true }));
    return true;
  }

  private _rebuild(): void {
    this._pointer.cancel();
    const focused = this._bars.findIndex(bar => bar === this.shadowRoot?.activeElement);
    const left = this._panes[focused]?.node;
    const right = this._panes[focused + 1]?.node;
    const previous = new Map(this._panes.map((pane, index) => [pane.node, { pane, size: this._preferred[index] }]));
    const nodes = [...this.children].filter((node): node is HTMLElement => node instanceof HTMLElement);
    const current = new Set(nodes);
    for (const node of previous.keys()) {
      if (!current.has(node)) { this._releaseSlot(node); this._collapsed.delete(node); this._restored.delete(node); }
    }
    this._panes = nodes.map(node => {
      const min = Math.max(0, finiteNumber(node.getAttribute('min-size'), 0));
      const max = Math.max(min, finiteNumber(node.getAttribute('max-size'), Infinity));
      return { node, min, max, preferred: Math.max(0, finiteNumber(node.getAttribute('size'), 0)), declaredCollapsed: node.hasAttribute('collapsed') };
    });
    const supplied = previous.size ? [] : this._preferred;
    this._preferred = this._panes.map((pane, index) => {
      const old = previous.get(pane.node);
      if (!pane.node.hasAttribute('collapsible') || old?.pane.declaredCollapsed && !pane.declaredCollapsed) this._collapsed.delete(pane.node);
      else if (pane.declaredCollapsed && !old?.pane.declaredCollapsed) this._collapsed.add(pane.node);
      if (old && old.pane.preferred !== pane.preferred && this._collapsed.has(pane.node)) this._restored.set(pane.node, pane.preferred);
      return old?.pane.preferred === pane.preferred ? old.size ?? pane.preferred : supplied[index] ?? pane.preferred;
    });
    if (this._panes.length && this._collapsed.size === this._panes.length) this._collapsed.delete(this._panes[0]!.node);
    this._bars = [];
    const track: HTMLElement[] = [];
    for (const [index, pane] of this._panes.entries()) {
      if (index) { const bar = this._divider(index - 1); this._bars.push(bar); track.push(bar); }
      this._releaseSlot(pane.node);
      const slot = document.createElement('slot'); slot.name = `panel-${++this._nextId}`;
      this._slots.set(pane.node, { original: pane.node.getAttribute('slot'), generated: slot.name }); pane.node.slot = slot.name;
      const wrapper = document.createElement('div'); wrapper.className = 'pane'; wrapper.part.add('pane'); wrapper.append(slot); track.push(wrapper);
    }
    this._layout.replaceChildren(...track);
    this._apply();
    if (focused >= 0) {
      const pair = this._panes.findIndex((pane, index) => pane.node === left && this._panes[index + 1]?.node === right);
      this._bars[pair >= 0 ? pair : Math.min(focused, this._bars.length - 1)]?.focus({ preventScroll: true });
    }
  }

  private _releaseSlot(node: HTMLElement): void {
    const slot = this._slots.get(node);
    if (!slot) return;
    this._slots.delete(node);
    if (node.slot !== slot.generated) return;
    if (slot.original === null) node.removeAttribute('slot'); else node.setAttribute('slot', slot.original);
  }

  private _apply(): void {
    if (!this._panes.length) { this._sizes = []; return; }
    const length = this.vertical ? this.clientHeight : this.clientWidth;
    const available = Math.max(0, length - this._bars.length * this.barSize);
    const panes = this._panes.map((pane, index) => this._collapsed.has(pane.node) ? { min: 0, max: 0, basis: 0 }
      : { min: pane.min, max: pane.max, basis: this._preferred[index] ?? (pane.preferred || available / this._panes.length) });
    const sizes = panes.map(({ min, max, basis }) => Math.max(min, Math.min(max, basis)));
    let difference = available - sizes.reduce((sum, size) => sum + size, 0);
    for (let attempt = 0; attempt < panes.length && Math.abs(difference) > .01; attempt++) {
      const grow = difference > 0;
      const candidates = panes.flatMap((pane, index) => grow ? sizes[index]! < pane.max ? [index] : [] : sizes[index]! > pane.min ? [index] : []);
      if (!candidates.length) break;
      const share = difference / candidates.length;
      for (const index of candidates) {
        const { min, max } = panes[index]!;
        const next = Math.max(min, Math.min(max, sizes[index]! + share));
        difference -= next - sizes[index]!; sizes[index] = next;
      }
    }
    this._display(sizes);
  }

  private _display(sizes: number[]): void {
    this._sizes = sizes;
    const tracks = sizes.map(size => `${size}px`).join(` ${this.barSize}px `);
    this._layout.style.gridTemplateColumns = this.vertical ? 'minmax(0, 1fr)' : tracks;
    this._layout.style.gridTemplateRows = this.vertical ? tracks : 'minmax(0, 1fr)';
    for (const [index, pane] of this._panes.entries()) (this._layout.children[index * 2] as HTMLElement).inert = this._collapsed.has(pane.node);
    for (const [index, bar] of this._bars.entries()) {
      bar.setAttribute('aria-orientation', this.vertical ? 'horizontal' : 'vertical');
      bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', String(Math.round(sizes[index]! + sizes[index + 1]!)));
      bar.setAttribute('aria-valuenow', String(Math.round(sizes[index]!)));
    }
  }

  private _resizePair(index: number, delta: number, original: readonly number[]): void {
    const first = this._panes[index]!, second = this._panes[index + 1]!;
    if (this._collapsed.has(first.node) || this._collapsed.has(second.node)) return;
    const total = original[index]! + original[index + 1]!;
    const minimum = Math.max(first.min, total - second.max);
    const maximum = Math.min(first.max, total - second.min);
    if (minimum > maximum) return;
    const size = Math.max(minimum, Math.min(maximum, original[index]! + delta));
    const next = [...original]; next[index] = size; next[index + 1] = total - size;
    this._display(next);
  }
  private _commit(index: number): void {
    this._preferred = [...this._sizes];
    this.dispatchEvent(new CustomEvent<HYSplitterResizeDetail>('panel-resize', { detail: { sizes: this.sizes, divider: index }, bubbles: true, composed: true }));
  }
  private _divider(index: number): HTMLElement {
    const bar = document.createElement('div');
    bar.className = 'divider'; bar.part.add('divider'); bar.tabIndex = 0; bar.setAttribute('role', 'separator'); bar.setAttribute('aria-label', `Resize panes ${index + 1} and ${index + 2}`);
    const sign = () => !this.vertical && getComputedStyle(this).direction === 'rtl' ? -1 : 1;
    bar.addEventListener('pointerdown', event => {
      const initial = this.sizes;
      const origin = this.vertical ? event.clientY : event.clientX;
      this._pointer.start(event, bar, {
        start: () => true,
        move: move => this._resizePair(index, ((this.vertical ? move.clientY : move.clientX) - origin) * sign(), initial),
        end: (_event, cancelled) => { if (cancelled) this._display([...initial]); else this._commit(index); },
      });
    });
    bar.addEventListener('dblclick', () => { if (!this.togglePanel(index)) this.togglePanel(index + 1); });
    bar.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (!this.togglePanel(index)) this.togglePanel(index + 1); return; }
      const previous = this.vertical ? 'ArrowUp' : 'ArrowLeft', next = this.vertical ? 'ArrowDown' : 'ArrowRight';
      if (![previous, next, 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const step = event.shiftKey ? 32 : 8;
      const delta = event.key === 'Home' ? -Infinity : event.key === 'End' ? Infinity : (event.key === previous ? -step : step) * sign();
      this._resizePair(index, delta, this._sizes); this._commit(index);
    });
    return bar;
  }
}
export function defineSplitterComponents(): void { if (!customElements.get('hy-splitter')) customElements.define('hy-splitter', HYSplitter); }
