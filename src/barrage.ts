import { finiteNumber } from './internal/numbers.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export interface HYBarrageItem {
  readonly text: string;
  readonly color?: string;
  readonly fontSize?: number;
}

function bounded(value: unknown, fallback: number, max: number): number {
  return Math.min(max, Math.max(1, finiteNumber(value, fallback)));
}

/** A transparent, non-interactive layer of continuously scrolling text. */
export class HYBarrage extends HTMLElement {
  static readonly observedAttributes = ['rows', 'color', 'font-size', 'duration'];
  private readonly _stage: HTMLElement;
  private _items: HYBarrageItem[] = [];

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      :host { display:block; min-width:0; overflow:hidden; pointer-events:none; }
      :host([hidden]) { display:none; }
      .stage {
        display:grid; direction:ltr; grid-template-columns:minmax(0,1fr); row-gap:var(--hy-barrage-row-gap, .5em);
        font: 500 16px/1.5 var(--hy-font-family, system-ui, sans-serif);
        color:var(--hy-barrage-color, var(--hy-text-color, currentColor));
      }
      .track {
        display:flex; direction:ltr; width:max-content; min-width:200%;
        animation: scroll var(--_duration, 12s) linear infinite;
      }
      .group {
        display:flex; align-items:center; justify-content:space-around; flex:1 0 auto;
        gap:var(--hy-barrage-gap, 2em); padding-inline-end:var(--hy-barrage-gap, 2em);
      }
      [part=item] { white-space:nowrap; }
      :host([paused]) .track { animation-play-state:paused; }
      @keyframes scroll { to { transform:translateX(-50%); } }
      @media (prefers-reduced-motion: reduce) {
        .track { animation:none; width:auto; min-width:0; }
        .group { flex:1 1 auto; flex-wrap:wrap; padding:0; row-gap:.25em; min-width:0; }
        .group[aria-hidden] { display:none; }
        [part=item] { white-space:normal; overflow-wrap:anywhere; min-width:0; }
      }
    </style><div class="stage" part="stage"></div>`;
    this._stage = root.querySelector('.stage')!;
  }

  connectedCallback(): void {
    upgradeProperties(this, 'rows', 'fontSize', 'color', 'duration', 'paused', 'items');
  }

  attributeChangedCallback(name: string): void {
    if (name === 'rows') this._render();
    else if (name === 'duration') this._stage.style.setProperty('--_duration', this.duration + 'ms');
    else if (name === 'font-size') this._stage.style.fontSize = this.fontSize + 'px';
    else this._stage.style.color = CSS.supports('color', this.color) ? this.color : '';
  }

  get items(): HYBarrageItem[] { return this._items.map(item => ({ ...item })); }
  set items(values: readonly (string | HYBarrageItem)[]) {
    this._items = [];
    for (const entry of values) {
      const item = typeof entry === 'string' ? { text: entry } : entry;
      if (typeof item?.text !== 'string' || !item.text.trim()) continue;
      this._items.push({ ...item });
    }
    this._render();
  }

  get rows(): number { return Math.floor(bounded(this.getAttribute('rows'), 3, 20)); }
  set rows(value: number) { this.setAttribute('rows', String(value)); }
  get fontSize(): number { return bounded(this.getAttribute('font-size'), 16, 128); }
  set fontSize(value: number) { this.setAttribute('font-size', String(value)); }
  get color(): string { return this.getAttribute('color') ?? ''; }
  set color(value: string) { this.setAttribute('color', value); }
  /** Milliseconds per pass. */
  get duration(): number { return Math.max(500, bounded(this.getAttribute('duration'), 12000, 600000)); }
  set duration(value: number) { this.setAttribute('duration', String(value)); }
  get paused(): boolean { return this.hasAttribute('paused'); }
  set paused(value: boolean) { this.toggleAttribute('paused', value); }

  play(): void { this.paused = false; }
  pause(): void { this.paused = true; }
  clear(): void { this.items = []; }

  private _render(): void {
    const count = Math.min(this.rows, this._items.length);
    const doc = this.ownerDocument;
    const tracks = doc.createDocumentFragment();
    for (let row = 0; row < count; row++) {
      const track = doc.createElement('div');
      track.className = 'track';
      track.part.add('track');
      const group = doc.createElement('div');
      group.className = 'group';
      for (let index = row; index < this._items.length; index += count) {
        const item = this._items[index]!;
        const label = doc.createElement('span');
        label.part.add('item');
        label.dir = 'auto';
        label.textContent = item.text;
        if (item.color) label.style.color = item.color;
        if (item.fontSize !== undefined) label.style.fontSize = bounded(item.fontSize, this.fontSize, 128) + 'px';
        group.append(label);
      }
      // Two equally sized groups fill the viewport even for a single short message.
      const repeat = group.cloneNode(true) as HTMLElement;
      repeat.setAttribute('aria-hidden', 'true');
      track.append(group, repeat);
      tracks.append(track);
    }
    this._stage.replaceChildren(tracks);
  }
}

export function defineBarrageComponents(): void {
  if (!customElements.get('hy-barrage')) customElements.define('hy-barrage', HYBarrage);
}
