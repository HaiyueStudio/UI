import type { HYIconName as HYPortableIconName } from './core/types.js';
import { upgradeProperties } from './internal/upgrade-properties.js';
import { previewPaths } from './internal/preview-icons.js';
import { HY_ICONS } from './portable/icons.js';

const svgNamespace = 'http://www.w3.org/2000/svg';

const sharedNames = {
  back: 'back', check: 'check', 'chevron-down': 'chevronDown', close: 'close',
  export: 'export', pause: 'pause', play: 'play', plus: 'add', reset: 'reset', save: 'save', settings: 'settings', step: 'step',
} as const satisfies Record<string, HYPortableIconName>;

// Outline drawings share a 24-unit grid with the portable glyphs.
const paths = {
  ...previewPaths,
  'arrow-down': 'M12 4v16m-6-6 6 6 6-6',
  'arrow-left': 'M20 12H4m6-6-6 6 6 6',
  'arrow-right': 'M4 12h16m-6-6 6 6-6 6',
  'arrow-up': 'M12 20V4m-6 6 6-6 6 6',
  'arrow-up-right': 'M6 18 18 6M8 6h10v10',
  'chevron-up': 'm6 15 6-6 6 6',
  'chevrons-left': 'm12 7-5 5 5 5m6-10-5 5 5 5',
  'chevrons-right': 'm6 7 5 5-5 5m6-10 5 5-5 5',
  'chevrons-up-down': 'm8 9 4-4 4 4m-8 6 4 4 4-4',
  'sort-asc': 'M4 19V5m-2 2 2-2 2 2m4 1h10m-10 4h7m-7 4h4',
  'sort-desc': 'M4 5v14m-2-2 2 2 2-2m4-9h10m-10 4h7m-7 4h4',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  collapse: 'M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5',
  fullscreen: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5M8 8h8v8H8z',
  'fullscreen-exit': 'M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5',
  'external-link': 'M13 4h7v7m0-7-9 9m7 0v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5',
  menu: 'M4 6h16M4 12h16M4 18h16',

  minus: 'M5 12h14',
  search: 'M16.5 10.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.8 4.2L20 20',
  edit: 'm4 16-1 5 5-1L20 8a2.8 2.8 0 0 0-4-4L4 16ZM14 6l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13m-8 3v7m4-7v7',
  copy: 'M9 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Zm-5 8V5a2 2 0 0 1 2-2h9',
  clipboard: 'M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M8 3h8v5H8zM8 12h8m-8 4h5',
  cut: 'M8 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm0 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM7.5 8.5 20 19M7.5 15.5 20 5',
  undo: 'M9 5 4 10l5 5m-5-5h10a6 6 0 0 1 6 6v3',
  redo: 'm15 5 5 5-5 5m5-5H10a6 6 0 0 0-6 6v3',
  refresh: 'M19.5 8A8.5 8.5 0 1 0 20 15m0-11v5h-5',
  filter: 'M4 5h16l-6 7v6l-4 2v-8L4 5Z',
  params: 'M3 5h3m4 0h11M3 12h11m4 0h3M3 19h3m4 0h11M10 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM10 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  upload: 'M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5',
  download: 'M12 4v12m-5-5 5 5 5-5M4 16v4h16v-4',
  cloud: 'M7 18h11a4 4 0 0 0 0-8h-1a5.5 5.5 0 0 0-10.6 1A3.5 3.5 0 0 0 7 18Z',
  share: 'M8 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm13-7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm0 14a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM8 11l8-5m-8 7 8 5',
  link: 'm10 8 3-3a4.2 4.2 0 0 1 6 6l-3 3m-2 2-3 3a4.2 4.2 0 0 1-6-6l3-3m1 5 6-6',
  eye: 'M2.5 12c2.8-4.1 5.9-6.2 9.5-6.2s6.7 2.1 9.5 6.2c-2.8 4.1-5.9 6.2-9.5 6.2S5.3 16.1 2.5 12Zm12.2 0a2.7 2.7 0 1 1-5.4 0 2.7 2.7 0 0 1 5.4 0Z',
  'eye-off': 'm4 4 16 16M6.5 7.5A15 15 0 0 0 2.5 12c2.8 4 6 6.2 9.5 6.2 1.7 0 3.4-.5 5-1.5M9.5 6.2c4.5-1.4 8.7.7 12 5.8-.8 1.2-1.5 2-2.3 2.8',
  lock: 'M7 10V8a5 5 0 0 1 10 0v2M5 10h14v10H5zM12 14v2',
  unlock: 'M7 10V8a5 5 0 0 1 9.4-2.4M5 10h14v10H5zM12 14v2',
  'more-horizontal': 'M5 12h.01M12 12h.01M19 12h.01',
  'more-vertical': 'M12 5h.01M12 12h.01M12 19h.01',
  'log-out': 'M10 4H5v16h5m-1-8h11m-4-4 4 4-4 4',
  grip: 'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',

  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-8h.01',
  warning: 'M10.5 4.8a1.7 1.7 0 0 1 3 0L21 18a1.5 1.5 0 0 1-1.3 2.2H4.3A1.5 1.5 0 0 1 3 18l7.5-13.2ZM12 9.5V13m0 3.3h.01',
  error: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-12-3 6 6m0-6-6 6',
  success: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l2.6 2.6L16 9',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.5 9.5a2.5 2.5 0 1 1 4 2c-.8.5-1.5 1-1.5 2m0 3h.01',
  loading: 'M12 3.5a8.5 8.5 0 1 1-8.5 8.5',
  star: 'm12 3 2.8 5.7 6.3.9-4.5 4.4 1.1 6.2-5.7-3-5.7 3 1.1-6.2L3 9.6l6.2-.9L12 3Z',
  heart: 'M12 20.5 5 14a5.1 5.1 0 0 1 7-7.4 5.1 5.1 0 0 1 7 7.4l-7 6.5Z',
  bell: 'M5 16h14l-2-3V9a5 5 0 0 0-10 0v4l-2 3Zm5 3a2.2 2.2 0 0 0 4 0',
  flag: 'M5 21V4c5-4 9 4 14 0v10c-5 4-9-4-14 0',

  file: 'M6 3h8l5 5v13H6zM14 3v6h5',
  'file-text': 'M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h5',
  folder: 'M4 6h6l2 3h8v10H4z',
  'folder-open': 'M5 18 8 9h13l-3 10H4V5h6l2 2h6',
  image: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm-2 13 5-5 4 4 4-5 5 6M10 8h.01',
  archive: 'M4 4h16v5H4zM6 9v11h12V9m-8 4h4',
  paperclip: 'm9 15 6.5-6.5a2 2 0 0 1 2.8 2.8l-7.7 7.7a4.1 4.1 0 0 1-5.8-5.8l8.3-8.3',
  printer: 'M7 8V4h10v4m-10 9H4V8h16v9h-3M7 14h10v6H7zM7 11h.01',
  bookmark: 'M6 4h12v16l-6-4-6 4z',

  home: 'm3 11 9-8 9 8M5 9v11h14V9m-9 11v-6h4v6',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 20v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
  users: 'M13.5 7A3.5 3.5 0 1 1 6.5 7a3.5 3.5 0 0 1 7 0ZM3 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m0-16a3.5 3.5 0 0 1 0 7m2 3a4 4 0 0 1 3 4v2',
  mail: 'M4 5h16v14H4zM4 7l8 6 8-6',
  message: 'M4 5h16v12H10l-5 3v-3H4zM8 11h.01M12 11h.01M16 11h.01',
  calendar: 'M4 6h16v14H4zM8 4v4m8-4v4M4 10h16m-12 4h.01m4 0h.01m4 0h.01m-8 3h.01m4 0h.01',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5v5l3 2',
  history: 'M3.5 9a9 9 0 1 1 0 6M3.5 4.5V9H8M12 7v5l3.5 2',
  location: 'M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 0 1 14 0Zm-4.6 0a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0Z',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  list: 'M4 6h.01M4 12h.01M4 18h.01M8 6h12M8 12h12M8 18h12',
  options: 'M11 5h10M11 12h10M11 19h10M7 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM2.5 12l1.75 1.75L8 10M7 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  table: 'M4 5h16v14H4zM4 10h16M4 14.5h16M11 10v9',
  'chart-bar': 'M4 4v16h16M8 17v-4m5 4V9m5 8V6',
  'chart-line': 'M4 4v16h16M7 15l4-5 4 2 5-6',
  'chart-pie': 'M11 4v9h9A8 8 0 1 1 11 4Zm3-1v7h7a8 8 0 0 0-7-7Z',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c2.5 3 3.5 6 3.5 9s-1 6-3.5 9c-2.5-3-3.5-6-3.5-9s1-6 3.5-9Z',
  'shopping-cart': 'M3 4h3l2 11h10l2-8H7m2 12h.01m8 0h.01',
  camera: 'M4 7h4l2-3h4l2 3h4v13H4zM15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  monitor: 'M3 4h18v13H3zM12 17v3m-4 0h8',
  gamepad: 'M7 6h10a4 4 0 0 1 3.9 3.2l1.1 5.6a2.8 2.8 0 0 1-4.7 2.6L14 14h-4l-3.3 3.4A2.8 2.8 0 0 1 2 14.8l1.1-5.6A4 4 0 0 1 7 6Zm.8 2.8v4m-2-2h4m5.3.9h.01m2.6-2.2h.01',
  apple: 'M19.6 13.6c-2.5-1.1-3-4.3-.9-6.1-1-1-2.3-1.5-3.7-1.4-1.4.1-2.3.9-3.2.9-.9 0-2-.9-3.5-.9C5.8 6.1 4 8 4 11c0 3.6 2.6 8.9 5 8.9 1 0 1.6-.7 2.9-.7s1.9.7 3 .7c1.9 0 3.6-3.2 4.7-6.3ZM12.2 5.2c.3-1.7 1.6-3 3.4-3.2-.2 1.8-1.6 3.2-3.4 3.2Z',
  android: 'M3 17a9 9 0 0 1 18 0H3Zm3.1-6.8L4.7 7.6m13.2 2.6 1.4-2.6M8.6 13.5h.01m6.8 0h.01',
  wifi: 'M3 9a14 14 0 0 1 18 0m-15 3.2a9.4 9.4 0 0 1 12 0m-9 3.1a4.7 4.7 0 0 1 6 0M12 19h.01',
  volume: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10',
  code: 'm8 7-5 5 5 5m8-10 5 5-5 5m-2-13-4 16',
  command: 'M9 9H6a3 3 0 1 1 3-3v12a3 3 0 1 1-3-3h12a3 3 0 1 1-3 3V6a3 3 0 1 1 3 3Z',
  'panel-left': 'M4 5h16v14H4zM10 5v14',
  columns: 'M4 5h16v14H4zM12 5v14',
  tag: 'M4 4h8l8 8-8 8-8-8zM8 8h.01',
};

export type HYIconName = keyof typeof paths | keyof typeof sharedNames;
export const HY_ICON_NAMES: readonly HYIconName[] = Object.freeze(
  (Object.keys(paths) as HYIconName[]).concat(Object.keys(sharedNames) as HYIconName[]).sort(),
);

/** An inline icon. An assigned SVG takes precedence over the built-in name. */
export class HYIcon extends HTMLElement {
  private readonly _internals = this.attachInternals();
  private readonly _glyph = document.createElement('span');
  private readonly _svg = document.createElementNS(svgNamespace, 'svg');
  private readonly _slot = document.createElement('slot');

  static get observedAttributes(): string[] {
    return ['name', 'size', 'color', 'rotate', 'aria-label', 'aria-labelledby'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: inline-flex; vertical-align: -.125em; line-height: 1; }
      .glyph {
        display: inline-flex;
        inline-size: 1em;
        block-size: 1em;
        font-size: var(--_size, var(--hy-icon-size, 1em));
        color: var(--_color, var(--hy-icon-color, inherit));
        transform: rotate(var(--_rotation, 0deg));
      }
      svg, ::slotted(svg) { display: block; inline-size: 100%; block-size: 100%; }
      :host([hidden]), [hidden] { display: none; }
      :host([spin]) .glyph { animation: hy-icon-spin var(--hy-icon-spin-duration, 1s) linear infinite; }
      @keyframes hy-icon-spin { from { rotate: 0turn; } to { rotate: 1turn; } }
      @media (prefers-reduced-motion: reduce) { :host([spin]) .glyph { animation: none; } }
    `;
    this._glyph.className = 'glyph';
    this._glyph.part.add('glyph');
    this._glyph.inert = true;
    this._glyph.setAttribute('aria-hidden', 'true');
    for (const [attribute, value] of Object.entries({
      viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', focusable: 'false',
    })) this._svg.setAttribute(attribute, value);
    this._slot.addEventListener('slotchange', this._syncVisibility);
    this._glyph.append(this._svg, this._slot);
    root.append(style, this._glyph);
  }

  connectedCallback(): void {
    upgradeProperties(this, 'name', 'size', 'color', 'spin', 'rotate');
    this._syncVisibility();
  }

  attributeChangedCallback(attribute: string): void {
    if (attribute === 'name') this._render();
    else if (attribute === 'size') {
      const size = this.size.trim();
      const value = /^(?:\d+(?:\.\d+)?|\.\d+)$/u.test(size) ? `${size}px` : size;
      this._glyph.style.setProperty('--_size', CSS.supports('font-size', value) ? value : '');
    } else if (attribute === 'color') {
      this._glyph.style.setProperty('--_color', CSS.supports('color', this.color) ? this.color : '');
    } else if (attribute === 'rotate') this._glyph.style.setProperty('--_rotation', `${this.rotate}deg`);
    else this._syncVisibility();
  }

  get name(): string { return this.getAttribute('name') ?? ''; }
  set name(value: string) { this.setAttribute('name', value); }
  get size(): string { return this.getAttribute('size') ?? ''; }
  set size(value: number | string) { this.setAttribute('size', String(value)); }
  get color(): string { return this.getAttribute('color') ?? ''; }
  set color(value: string) { this.setAttribute('color', value); }
  get spin(): boolean { return this.hasAttribute('spin'); }
  set spin(value: boolean) { this.toggleAttribute('spin', value); }
  get rotate(): number {
    const angle = Number(this.getAttribute('rotate'));
    return Number.isFinite(angle) ? angle : 0;
  }
  set rotate(value: number) { this.setAttribute('rotate', String(value)); }

  private _render(): void {
    const name = this.name.trim();
    this._svg.replaceChildren();
    if (Object.hasOwn(paths, name)) {
      const path = document.createElementNS(svgNamespace, 'path');
      path.setAttribute('d', paths[name as keyof typeof paths]);
      this._svg.append(path);
    } else if (Object.hasOwn(sharedNames, name)) {
      for (const points of HY_ICONS[sharedNames[name as keyof typeof sharedNames]]) {
        const polyline = document.createElementNS(svgNamespace, 'polyline');
        polyline.setAttribute('points', points.map(point => point.join(',')).join(' '));
        this._svg.append(polyline);
      }
    }
    this._syncVisibility();
  }

  private _syncVisibility = (): void => {
    const custom = this._slot.assignedElements().some(element => element.namespaceURI === svgNamespace && element.localName === 'svg');
    const builtin = this._svg.childElementCount > 0;
    this._slot.hidden = !custom;
    this._svg.toggleAttribute('hidden', custom || !builtin);
    this._glyph.hidden = !custom && !builtin;
    const labelled = !this._glyph.hidden && Boolean(this.getAttribute('aria-label')?.trim() || this.getAttribute('aria-labelledby')?.trim());
    this._internals.role = labelled ? 'img' : null;
    this._internals.ariaHidden = labelled ? null : 'true';
  };
}

export function defineIconComponents(): void {
  if (!customElements.get('hy-icon')) customElements.define('hy-icon', HYIcon);
}
