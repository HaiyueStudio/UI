import { presentationIcon } from './presentation.js';
import { HYAnchoredPopup } from './anchored-popup.js';
import { hyText, watchLocale } from './locale.js';

export type HYAvatarShape = 'circle' | 'square';
export type HYAvatarSize = 'small' | 'default' | 'large' | number;
export type HYAvatarStatus = 'empty' | 'loading' | 'loaded' | 'error';
export type HYAvatarFit = 'cover' | 'contain' | 'fill';
export interface HYAvatarLoadDetail { src: string; naturalWidth: number; naturalHeight: number; }
export interface HYAvatarErrorDetail { src: string; }

function readAvatarSize(value: string | null): HYAvatarSize {
  if (value === 'small' || value === 'large') return value;
  if (value?.trim() && Number.isFinite(Number(value))) return Math.max(16, Math.min(256, Number(value)));
  return 'default';
}

function avatarSizePixels(size: HYAvatarSize): number {
  return typeof size === 'number' ? size : size === 'small' ? 28 : size === 'large' ? 56 : 40;
}

/** Image avatar with text or slotted fallback and stale-request protection. */
export class HYAvatar extends HTMLElement {
  private readonly _frame = document.createElement('span');
  private readonly _imageHost = document.createElement('span');
  private readonly _fallback = document.createElement('slot');
  private readonly _text = document.createElement('span');
  private readonly _icon = presentationIcon('avatar');
  private _image: HTMLImageElement | null = null;
  private _listeners: AbortController | null = null;
  private _key = '';
  private _status: HYAvatarStatus = 'empty';
  static get observedAttributes(): string[] { return ['src', 'srcset', 'sizes', 'alt', 'text', 'shape', 'size', 'fit', 'aria-label']; }
  constructor() {
    super(); const root = this.attachShadow({ mode: 'open' }); const style = document.createElement('style');
    style.textContent = `
      :host { display: inline-block; flex: 0 0 auto; vertical-align: middle; max-width: 100%; color: var(--hy-avatar-text-color, var(--hy-active-text-color, #eef0ff)); font-family: var(--hy-font-family, system-ui, sans-serif); }
      .avatar { --_effective-size: var(--_size, 40px); display: inline-grid; place-items: center; box-sizing: border-box; position: relative; width: var(--hy-avatar-size, var(--_effective-size)); height: var(--hy-avatar-size, var(--_effective-size)); max-width: 100%; overflow: hidden; border-radius: var(--hy-avatar-radius, 50%); background: var(--hy-avatar-bg-color, var(--hy-hover-bg-color, #242752)); line-height: 1; }
      .avatar { box-shadow: var(--_hy-avatar-group-separator, none); }
      :host(:not([size])) .avatar { --_effective-size: var(--_hy-avatar-group-size, var(--_size, 40px)); }
      :host([shape="square"]) .avatar { border-radius: var(--hy-avatar-radius, var(--hy-radius-md, 6px)); }
      .image-host { display: contents; } img { display: block; width: 100%; height: 100%; min-width: 0; min-height: 0; object-fit: var(--_fit, cover); }
      .fallback { display: grid; place-items: center; width: 100%; height: 100%; min-width: 0; min-height: 0; max-height: 100%; font-size: var(--hy-avatar-font-size, max(8px, calc(var(--_effective-size) * var(--_font-scale, .4)))); font-weight: var(--hy-font-weight-semibold, 600); }
      .fallback svg { width: 64%; height: 64%; } .text { max-width: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      .fallback::slotted(*) { max-width: 100%; max-height: 100%; } [hidden] { display: none !important; }
    `;
    this._frame.className = 'avatar'; this._frame.part.add('avatar'); this._imageHost.className = 'image-host';
    this._fallback.className = 'fallback'; this._fallback.part.add('fallback'); this._text.className = 'text'; this._text.part.add('text');
    this._fallback.append(this._text, this._icon); this._frame.append(this._imageHost, this._fallback); root.append(style, this._frame);
    this._fallback.addEventListener('slotchange', this._render);
  }
  connectedCallback(): void { this._syncSource(); this._render(); }
  disconnectedCallback(): void { this._listeners?.abort(); this._listeners = null; this._key = ''; }
  attributeChangedCallback(): void { if (this.isConnected) this._syncSource(); this._render(); }
  get src(): string { return this.getAttribute('src') ?? ''; }
  set src(value: string) { this.setAttribute('src', value); }
  get alt(): string { return this.getAttribute('alt') ?? this.text; }
  set alt(value: string) { this.setAttribute('alt', value); }
  get text(): string { return this.getAttribute('text') ?? ''; }
  set text(value: string) { this.setAttribute('text', value); }
  get shape(): HYAvatarShape { return this.getAttribute('shape') === 'square' ? 'square' : 'circle'; }
  set shape(value: HYAvatarShape) { this.setAttribute('shape', value); }
  get size(): HYAvatarSize { return readAvatarSize(this.getAttribute('size')); }
  set size(value: HYAvatarSize) { this.setAttribute('size', String(value)); }
  get fit(): HYAvatarFit { const value = this.getAttribute('fit'); return value === 'contain' || value === 'fill' ? value : 'cover'; }
  set fit(value: HYAvatarFit) { this.setAttribute('fit', value); }
  get status(): HYAvatarStatus { return this._status; }
  private _syncSource(): void {
    const srcset = this.getAttribute('srcset') ?? ''; const sizes = this.getAttribute('sizes') ?? '';
    const key = JSON.stringify([this.src, srcset, sizes]);
    if (key === this._key) return;
    this._key = key; this._listeners?.abort(); this._listeners = null; this._imageHost.replaceChildren(); this._image = null;
    if (!this.src && !srcset) { this._status = 'empty'; return; }
    const image = document.createElement('img'); this._image = image; this._status = 'loading'; image.alt = ''; image.part.add('image');
    this._listeners = new AbortController(); const signal = this._listeners.signal;
    image.addEventListener('load', () => {
      if (this._image !== image || !this.isConnected) return;
      this._status = 'loaded'; this._render();
      this.dispatchEvent(new CustomEvent<HYAvatarLoadDetail>('avatar-load', { bubbles: true, composed: true, detail: { src: image.currentSrc || this.src, naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight } }));
    }, { signal });
    image.addEventListener('error', () => {
      if (this._image !== image || !this.isConnected) return;
      this._status = 'error'; this._render();
      this.dispatchEvent(new CustomEvent<HYAvatarErrorDetail>('avatar-error', { bubbles: true, composed: true, detail: { src: this.src || srcset } }));
    }, { signal });
    this._imageHost.append(image);
    if (sizes) image.sizes = sizes;
    if (srcset) image.srcset = srcset;
    if (this.src) image.src = this.src;
  }
  private _render = (): void => {
    const size = avatarSizePixels(this.size);
    this._frame.style.setProperty('--_size', `${size}px`); this._frame.style.setProperty('--_fit', this.fit);
    const text = this.text || this._fallback.assignedNodes().map(node => node.textContent ?? '').join('').trim();
    this._frame.style.setProperty('--_font-scale', String(Math.min(.4, .8 / Math.max(1, [...text].length))));
    if (this._text.textContent !== this.text) this._text.textContent = this.text;
    this._text.hidden = !this.text; this._icon.style.display = this.text ? 'none' : '';
    if (this._image) this._image.hidden = this._status !== 'loaded';
    this._fallback.hidden = this._status === 'loaded';
    const decorative = this.hasAttribute('alt') && this.alt === '' && !this.getAttribute('aria-label');
    this._frame.toggleAttribute('aria-hidden', decorative);
    if (decorative) { this._frame.setAttribute('aria-hidden', 'true'); this._frame.removeAttribute('role'); this._frame.removeAttribute('aria-label'); }
    else {
      this._frame.setAttribute('role', 'img');
      this._frame.setAttribute('aria-label', this.getAttribute('aria-label') || this.alt || text || 'Avatar');
    }
  };
}
/** Overlapping avatars with an accessible disclosure for remaining members. */
export class HYAvatarGroup extends HTMLElement {
  private readonly _visible = document.createElement('slot');
  private readonly _overflow = document.createElement('slot');
  private readonly _more = document.createElement('button');
  private readonly _panel = document.createElement('div');
  private readonly _popup = new HYAnchoredPopup(this, this._more, this._panel, () => { this.open = false; }, 'bottom', false);
  private readonly _observer = new MutationObserver(() => this._render());
  private _stopLocale: (() => void) | null = null;
  static get observedAttributes(): string[] { return ['max', 'open', 'size', 'gap']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open', slotAssignment: 'manual' });
    const style = document.createElement('style');
    style.textContent = `
      :host { --_hy-avatar-group-size: initial; --_hy-avatar-group-separator: none; display: inline-flex; max-width: 100%; align-items: center; vertical-align: middle; }
      :host([hidden]) { display: none; }
      .visible {
        --_gap: var(--hy-avatar-group-gap, calc(-1 * var(--hy-avatar-group-overlap, 8px)));
        --_overlap: max(0px, calc(-1 * var(--_gap)));
        display: inline-flex; align-items: center; column-gap: max(0px, var(--_gap));
        padding-inline-start: var(--_overlap);
      }
      .visible::slotted(hy-avatar) {
        margin-inline-start: calc(-1 * var(--_overlap));
        max-width: calc(100% + var(--_overlap));
      }
      :host([separated]) .visible {
        --_hy-avatar-group-separator: 0 0 0 var(--hy-avatar-group-separator-width, 2px)
          var(--hy-avatar-group-separator-color, var(--hy-border-color, #3d4654));
      }
      button { flex: 0 0 auto; min-width: 32px; min-height: 32px; margin-inline-start: var(--hy-space-2, 4px); border: 1px solid var(--hy-border-color, #303746); border-radius: 999px; background: var(--hy-surface-elevated-color, #181a40); color: var(--hy-text-color, #eef0ff); font: inherit; cursor: pointer; }
      .visible[hidden] + button { margin-inline-start: 0; }
      button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #8177f2); }
      .panel { position: fixed; margin: 0; inset: auto; max-width: calc(100vw - 16px); max-height: calc(100dvh - 16px); overflow: auto; box-sizing: border-box; padding: var(--hy-space-4, 8px); border: 1px solid var(--hy-border-color, #303746); border-radius: var(--hy-radius-md, 6px); color: var(--hy-text-color, #eef0ff); background: var(--hy-surface-elevated-color, #181a40); }
      .overflow { display: flex; flex-wrap: wrap; gap: var(--hy-space-2, 4px); }
      [hidden] { display: none !important; }
    `;
    this._visible.className = 'visible'; this._visible.part.add('visible');
    this._overflow.className = 'overflow';
    this._more.type = 'button'; this._more.part.add('more');
    this._more.setAttribute('aria-controls', 'avatar-group-members');
    this._panel.className = 'panel'; this._panel.id = 'avatar-group-members'; this._panel.part.add('panel');
    this._panel.setAttribute('role', 'region');
    this._panel.append(this._overflow); root.append(style, this._visible, this._more, this._panel);
    this._more.addEventListener('click', () => { this.open = !this.open; });
    this.addEventListener('focusout', event => {
      const next = event.relatedTarget;
      if (this.open && next instanceof Node && !this.contains(next) && !root.contains(next)) this.open = false;
    });
    root.addEventListener('keydown', event => {
      if ((event as KeyboardEvent).key !== 'Escape' || !this.open) return;
      event.preventDefault(); event.stopPropagation();
      this.open = false; this._more.focus();
    });
  }
  connectedCallback(): void {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    this._stopLocale = watchLocale(this, () => this._syncLabels());
    this._observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    this._render();
  }
  disconnectedCallback(): void {
    this._stopLocale?.(); this._stopLocale = null;
    this._observer.disconnect(); this._popup.dispose();
  }
  attributeChangedCallback(name: string): void {
    if (name === 'gap') {
      const gap = this.gap;
      if (gap === null) this._visible.style.removeProperty('--_gap');
      else this._visible.style.setProperty('--_gap', `${gap}px`);
      return;
    }
    if (name !== 'size') { this._render(); return; }
    const size = this.size;
    if (size === null) this.style.removeProperty('--_hy-avatar-group-size');
    else this.style.setProperty('--_hy-avatar-group-size', `${avatarSizePixels(size)}px`);
  }
  get max(): number {
    const max = Number(this.getAttribute('max') ?? Infinity);
    return Number.isFinite(max) ? Math.max(0, Math.floor(max)) : Infinity;
  }
  set max(value: number) { if (Number.isFinite(value)) this.setAttribute('max', String(value)); else this.removeAttribute('max'); }
  get size(): HYAvatarSize | null { return this.hasAttribute('size') ? readAvatarSize(this.getAttribute('size')) : null; }
  set size(value: HYAvatarSize | null) { if (value === null) this.removeAttribute('size'); else this.setAttribute('size', String(value)); }
  get gap(): number | null {
    const value = this.getAttribute('gap')?.trim();
    return value && Number.isFinite(Number(value)) ? Number(value) : null;
  }
  set gap(value: number | null) {
    if (value === null || !Number.isFinite(value)) this.removeAttribute('gap');
    else this.setAttribute('gap', String(value));
  }
  get separated(): boolean { return this.hasAttribute('separated'); }
  set separated(value: boolean) { this.toggleAttribute('separated', Boolean(value)); }
  get open(): boolean { return this.hasAttribute('open'); }
  set open(value: boolean) { this.toggleAttribute('open', value); }
  private _render(): void {
    const members = [...this.children].filter(element => element.localName === 'hy-avatar' && !element.hasAttribute('hidden'));
    const visible = members.slice(0, this.max);
    const extra = members.slice(this.max);
    this._visible.assign(...visible);
    this._visible.hidden = !visible.length;
    this._overflow.assign(...extra);
    this._more.hidden = !extra.length;
    this._more.textContent = `+${extra.length}`;
    this._syncLabels();
    this._more.setAttribute('aria-expanded', String(Boolean(extra.length && this.open)));
    if (extra.length && this.open) this._popup.show();
    else {
      this._popup.hide();
      if (this.open) this.open = false;
    }
  }
  private _syncLabels(): void {
    this._more.setAttribute('aria-label', hyText(this, 'Show {0} additional members', this._overflow.assignedElements().length));
    this._panel.setAttribute('aria-label', hyText(this, 'Additional members'));
  }
}
