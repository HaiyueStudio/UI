import { HYAnchoredPopup, HY_ANCHORED_POPUP_STYLES } from './internal/anchored-popup.js';
import { HYEditableValue, HY_EDITOR_STYLES, HY_VALUE_ATTRIBUTES } from './internal/editable-value.js';
import { hyText } from './internal/locale.js';

export type HYColorFormat = 'hex' | 'rgb';
export interface HYColorPickerChangeDetail { readonly value: string; }
type Color = readonly [number, number, number, number];
const defaultColors = ['#a44932', '#8177f2', '#255a91', '#216c54', '#f5b748', '#171d27', '#ffffff'];

function parseColor(text: string): Color | null {
  let hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/iu.exec(text.trim())?.[1];
  if (hex) {
    if (hex.length <= 4) hex = [...hex].map(char => char + char).join('');
    const bytes = hex.match(/../gu)!.map(pair => Number.parseInt(pair, 16));
    return [bytes[0]!, bytes[1]!, bytes[2]!, (bytes[3] ?? 255) / 255];
  }
  const rgb = /^rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})(?:\s*[,/]\s*(\d*\.?\d+)(%)?)?\s*\)$/iu.exec(text.trim());
  if (!rgb) return null;
  const color: Color = [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] ? 100 : 1)];
  return color.slice(0, 3).every(channel => channel <= 255) && color[3] <= 1 ? color : null;
}

function formatColor([r, g, b, a]: Color, format: HYColorFormat): string {
  if (format === 'rgb') return a === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(3))})`;
  const bytes = a === 1 ? [r, g, b] : [r, g, b, Math.round(a * 255)];
  return '#' + bytes.map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export class HYColorPicker extends HYEditableValue<string, HTMLButtonElement> {
  static get observedAttributes(): string[] { return [...HY_VALUE_ATTRIBUTES, 'format', 'alpha', 'open', 'compact']; }
  private readonly _panel = document.createElement('div');
  private readonly _swatch = document.createElement('span');
  private readonly _label = document.createElement('span');
  private readonly _text = document.createElement('input');
  private readonly _native = document.createElement('input');
  private readonly _alpha = document.createElement('input');
  private readonly _clear = document.createElement('button');
  private readonly _palette = document.createElement('div');
  private readonly _popup = new HYAnchoredPopup(this, this.anchor, this._panel, () => { this.open = false; }, 'bottom', false);
  private _presets: readonly string[] = defaultColors;
  private _renderedPresets: readonly string[] | null = null;
  private _invalidDraft = false;

  constructor() {
    super(document.createElement('button'));
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = HY_EDITOR_STYLES + HY_ANCHORED_POPUP_STYLES + `
      [part="trigger"] { display: inline-flex; align-items: center; gap: var(--hy-space-3, 6px); min-height: var(--hy-default-control-height, var(--hy-control-height-sm, 28px)); }
      [part="swatch"] { display: inline-block; inline-size: 1.25rem; aspect-ratio: 1; border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-radius-xs, 2px); }
      :host([compact]) [part="label"] { display: none; }
      .panel { inline-size: 245px; padding: var(--hy-space-4, 8px); }
      .fields { display: grid; grid-template-columns: 2.5rem 1fr; gap: var(--hy-space-3, 6px); align-items: center; }
      .fields input { inline-size: 100%; min-inline-size: 0; }
      .palette { display: flex; flex-wrap: wrap; gap: var(--hy-space-2, 4px); margin-block: var(--hy-space-4, 8px); }
      .palette button { inline-size: 1.6rem; block-size: 1.6rem; }
    `;
    this.anchor.type = this._clear.type = 'button';
    this.anchor.part.add('trigger');
    this.anchor.setAttribute('aria-haspopup', 'dialog');
    this._swatch.part.add('swatch');
    this._label.part.add('label');
    this.anchor.append(this._swatch, this._label);
    this._panel.className = 'panel';
    this._panel.part.add('panel');
    this._panel.setAttribute('role', 'dialog');
    this._native.type = 'color';
    this._native.part.add('native-color');
    this._text.part.add('input');
    this._text.spellcheck = false;
    this._alpha.type = 'range';
    this._alpha.min = '0'; this._alpha.max = '100'; this._alpha.step = '1';
    this._alpha.part.add('alpha');
    this._palette.className = 'palette';
    this._palette.part.add('presets');
    const fields = document.createElement('div');
    fields.className = 'fields';
    fields.append(this._native, this._text);
    this._panel.append(fields, this._alpha, this._palette, this._clear);
    root.append(style, this.anchor, this._panel);
    this.anchor.addEventListener('click', () => { this.open = !this.open; if (this.open) this._text.focus(); });
    this._panel.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); this.open = false; this.focus(); }
    });
    this._text.addEventListener('input', () => this._applyText());
    this._text.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        if (this._applyText()) { this.open = false; this.focus(); }
      }
    });
    this._native.addEventListener('input', () => {
      const color = parseColor(this._native.value);
      if (color) this._apply([color[0], color[1], color[2], this._current()[3]]);
    });
    this._alpha.addEventListener('input', () => {
      const [r, g, b] = this._current();
      this._apply([r, g, b, Number(this._alpha.value) / 100]);
    });
    this._clear.addEventListener('click', () => { this._invalidDraft = false; this.commit(''); this.renderValue(); });
  }
  get format(): HYColorFormat { return this.getAttribute('format') === 'rgb' ? 'rgb' : 'hex'; }
  set format(value: HYColorFormat) { this.setAttribute('format', value); }
  get alpha(): boolean { return this.hasAttribute('alpha'); }
  set alpha(value: boolean) { this.toggleAttribute('alpha', value); }
  get open(): boolean { return this.hasAttribute('open') && !this.disabled && !this.readOnly; }
  set open(value: boolean) { this.toggleAttribute('open', value && !this.disabled && !this.readOnly); }
  get presets(): readonly string[] { return [...this._presets]; }
  set presets(value: readonly string[]) {
    this._presets = [...value].filter(color => parseColor(color));
    if (this.open) this._renderPresets();
  }
  override disconnectedCallback(): void { super.disconnectedCallback(); this._popup.dispose(); }
  override attributeChangedCallback(name: string, previous: string | null, next: string | null): void {
    if (name === 'value' || name === 'open' && next === null) this._invalidDraft = false;
    if ((name === 'disabled' || name === 'readonly') && next !== null) this.open = false;
    super.attributeChangedCallback(name, previous, next);
  }
  override formDisabledCallback(disabled: boolean): void {
    if (disabled) this.open = false;
    super.formDisabledCallback(disabled);
  }
  override formResetCallback(): void { this._invalidDraft = false; super.formResetCallback(); }
  protected decode(text: string): string {
    const color = parseColor(text);
    return color ? formatColor(this._withAlpha(color), this.format) : '';
  }
  protected encode(value: string): string { return this.decode(value); }
  private _current(): Color { return parseColor(this.value) ?? [0, 0, 0, 1]; }
  private _withAlpha([r, g, b, a]: Color): Color { return [r, g, b, this.alpha ? a : 1]; }
  private _apply(color: Color): void { this._invalidDraft = false; this.commit(formatColor(this._withAlpha(color), this.format)); this.renderValue(); }
  private _applyText(): boolean {
    const text = this._text.value.trim();
    const color = parseColor(text);
    if (color) { this._apply(color); return true; }
    this._invalidDraft = Boolean(text);
    if (!text) this.commit('');
    this.renderValue();
    return !text;
  }
  private _renderPresets(): void {
    if (this._renderedPresets === this._presets) return;
    this._renderedPresets = this._presets;
    this._palette.replaceChildren(...this._presets.map(preset => {
      const button = document.createElement('button');
      const color = parseColor(preset)!;
      button.type = 'button';
      button.style.backgroundColor = formatColor(color, 'rgb');
      button.setAttribute('aria-label', preset);
      button.addEventListener('click', () => this._apply(color));
      return button;
    }));
  }
  protected renderValue(): void {
    const value = this.value;
    const [r, g, b, a] = this._current();
    this._label.textContent = value || hyText(this, 'Choose color');
    this._swatch.style.backgroundColor = value;
    this.anchor.disabled = this.disabled;
    this.anchor.setAttribute('aria-expanded', String(this.open));
    this.anchor.setAttribute('aria-label', this.getAttribute('aria-label') ?? hyText(this, 'Choose color'));
    this._panel.setAttribute('aria-label', hyText(this, 'Choose color'));
    this._text.setAttribute('aria-label', hyText(this, 'Color value'));
    this._native.setAttribute('aria-label', hyText(this, 'Color palette'));
    this._alpha.setAttribute('aria-label', hyText(this, 'Opacity'));
    this._alpha.hidden = !this.alpha;
    this._clear.textContent = hyText(this, 'Clear');
    this._clear.disabled = !value;
    if (!this._invalidDraft && (this.shadowRoot?.activeElement !== this._text || !parseColor(this._text.value)
      || this.decode(this._text.value) !== value)) this._text.value = value;
    this._text.setAttribute('aria-invalid', String(this._invalidDraft));
    this._native.value = formatColor([r, g, b, 1], 'hex');
    this._alpha.value = String(Math.round(a * 100));
    this.field.setAnchor(this.open ? this._text : this.anchor);
    this.syncValue(value, !value, this._invalidDraft ? hyText(this, 'Enter a valid color.') : '');
    if (this.open) { this._renderPresets(); this._popup.show(); }
    else this._popup.hide();
  }
}

export function defineColorPickerComponents(): void {
  if (!customElements.get('hy-color-picker')) customElements.define('hy-color-picker', HYColorPicker);
}
