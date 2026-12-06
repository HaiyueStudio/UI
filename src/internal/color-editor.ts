import { HYAnchoredPopup, HY_ANCHORED_POPUP_STYLES } from './anchored-popup.js';
import { HYEditableValue, HY_EDITOR_STYLES, HY_VALUE_ATTRIBUTES } from './editable-value.js';
import { hyText } from './locale.js';
import { finiteNumber } from './numbers.js';

export type HYColorFormat = 'hex' | 'rgb';
export type HYColorDisplayFormat = HYColorFormat | 'hsv';
export type HYColorMode = 'solid' | 'gradient';
export interface HYColorGradientStop { readonly color: string; readonly position: number; }
export interface HYColorChannels { readonly hue: number; readonly saturation: number; readonly brightness: number; readonly alpha: number; }
export interface HYColorPickerChangeDetail { readonly value: string; }
type Color = readonly [number, number, number, number];
const defaultColors = ['#a44932', '#8177f2', '#255a91', '#216c54', '#f5b748', '#171d27', '#ffffff'];
const clamp = (value: number, minimum: number, maximum: number): number => Math.max(minimum, Math.min(value, maximum));
const round = (value: number): number => Number(value.toFixed(2));

function toHSV([r, g, b, alpha]: Color): HYColorChannels {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  const hue = !delta ? 0 : max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
  return { hue: round((hue * 60 + 360) % 360), saturation: round(max ? delta * 100 / max : 0), brightness: round(max * 100 / 255), alpha };
}

function fromHSV({ hue, saturation, brightness, alpha }: HYColorChannels): Color {
  const h = ((finiteNumber(hue, 0) % 360) + 360) % 360 / 60;
  const v = clamp(finiteNumber(brightness, 0), 0, 100) / 100;
  const chroma = v * clamp(finiteNumber(saturation, 0), 0, 100) / 100;
  const x = chroma * (1 - Math.abs(h % 2 - 1));
  const channels = [[chroma, x, 0], [x, chroma, 0], [0, chroma, x], [0, x, chroma], [x, 0, chroma], [chroma, 0, x]][Math.floor(h)]!;
  return [Math.round((channels[0]! + v - chroma) * 255), Math.round((channels[1]! + v - chroma) * 255), Math.round((channels[2]! + v - chroma) * 255), clamp(finiteNumber(alpha, 1), 0, 1)];
}

function parseColor(text: string): Color | null {
  let hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/iu.exec(text.trim())?.[1];
  if (hex) {
    if (hex.length <= 4) hex = [...hex].map(char => char + char).join('');
    const bytes = hex.match(/../gu)!.map(pair => Number.parseInt(pair, 16));
    return [bytes[0]!, bytes[1]!, bytes[2]!, (bytes[3] ?? 255) / 255];
  }
  const hsv = /^hs[vb]\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%(?:\s*[,/]\s*(\d*\.?\d+))?\s*\)$/iu.exec(text.trim());
  if (hsv) {
    const channels = { hue: Number(hsv[1]), saturation: Number(hsv[2]), brightness: Number(hsv[3]), alpha: Number(hsv[4] ?? 1) };
    return Number.isFinite(channels.hue) && channels.saturation <= 100 && channels.brightness <= 100 && channels.alpha <= 1 ? fromHSV(channels) : null;
  }
  const rgb = /^rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})(?:\s*[,/]\s*(\d*\.?\d+)(%)?)?\s*\)$/iu.exec(text.trim());
  if (!rgb) return null;
  const color: Color = [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] ? 100 : 1)];
  return color.slice(0, 3).every(channel => channel <= 255) && color[3] <= 1 ? color : null;
}

function formatColor([r, g, b, a]: Color, format: HYColorDisplayFormat): string {
  if (format === 'rgb') return a === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(3))})`;
  if (format === 'hsv') {
    const { hue, saturation, brightness } = toHSV([r, g, b, a]);
    return `hsv(${hue}, ${saturation}%, ${brightness}%${a === 1 ? '' : `, ${Number(a.toFixed(3))}`})`;
  }
  const bytes = a === 1 ? [r, g, b] : [r, g, b, Math.round(a * 255)];
  return '#' + bytes.map(byte => byte.toString(16).padStart(2, '0')).join('');
}

interface Gradient { angle: number; stops: HYColorGradientStop[]; }
function parseGradient(text: string): Gradient | null {
  const match = /^linear-gradient\(\s*(-?\d+(?:\.\d+)?)deg\s*,\s*(.+)\)$/iu.exec(text.trim());
  if (!match) return null;
  const raw = match[2]!.split(/,(?![^()]*\))/u);
  if (raw.length < 2 || raw.length > 16) return null;
  const stops: HYColorGradientStop[] = [];
  for (const value of raw) {
    const stop = /^(.+?)\s+(\d+(?:\.\d+)?)%$/u.exec(value.trim());
    if (!stop || !parseColor(stop[1]!) || Number(stop[2]) > 100) return null;
    stops.push({ color: stop[1]!, position: Number(stop[2]) });
  }
  return { angle: finiteNumber(match[1], 90), stops: stops.sort((a, b) => a.position - b.position) };
}

export class HYColorEditor extends HYEditableValue<string, HTMLButtonElement> {
  static get observedAttributes(): string[] { return [...HY_VALUE_ATTRIBUTES, 'format', 'alpha', 'open', 'compact', 'mode', 'show-channels']; }
  private readonly _panel = document.createElement('div');
  private readonly _swatch = document.createElement('span');
  private readonly _label = document.createElement('span');
  private readonly _text = document.createElement('input');
  private readonly _native = document.createElement('input');
  private readonly _alpha = document.createElement('input');
  private readonly _clear = document.createElement('button');
  private readonly _palette = document.createElement('div');
  private readonly _channelFields = document.createElement('div');
  private readonly _gradientFields = document.createElement('div');
  private readonly _stop = document.createElement('select');
  private readonly _position = document.createElement('input');
  private readonly _angle = document.createElement('input');
  private readonly _addStop = document.createElement('button');
  private readonly _removeStop = document.createElement('button');
  private readonly _hsvFields = new Map<keyof HYColorChannels, HTMLInputElement>();
  private _activeStop = 0;
  private _channelDraft: HYColorChannels | null = null;
  private readonly _popup = new HYAnchoredPopup(this, this.anchor, this._panel, () => { this.open = false; }, 'bottom', false);
  private _presets: readonly string[] = defaultColors;
  private _renderedPresets: readonly string[] | null = null;
  private _invalidDraft = false;
  private _editingText = false;

  protected constructor(private readonly _inline: boolean) {
    super(document.createElement('button'));
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = HY_EDITOR_STYLES + HY_ANCHORED_POPUP_STYLES + `
      [part="trigger"] { display: inline-flex; align-items: center; gap: var(--hy-space-3, 6px); min-height: var(--hy-default-control-height, var(--hy-control-height-sm, 28px)); }
      [part="swatch"] { display: inline-block; inline-size: 1.25rem; aspect-ratio: 1; border: 1px solid var(--hy-border-color, #3d4654); border-radius: var(--hy-radius-xs, 2px); }
      :host([compact]) [part="label"] { display: none; }
      .panel, .inline-panel { inline-size: min(245px, 100%); padding: var(--hy-space-4, 8px); }
      .fields { display: grid; grid-template-columns: 2.5rem 1fr; gap: var(--hy-space-3, 6px); align-items: center; }
      .fields input { inline-size: 100%; min-inline-size: 0; }
      .palette { display: flex; flex-wrap: wrap; gap: var(--hy-space-2, 4px); margin-block: var(--hy-space-4, 8px); }
      .palette button { inline-size: 1.6rem; block-size: 1.6rem; }
      .numbers { display:flex; flex-wrap:wrap; align-items:center; gap:var(--hy-space-2,4px); margin-block:var(--hy-space-2,4px); }
      .numbers label { display:grid; } .numbers input { inline-size:5.5ch; }
    `;
    this.anchor.hidden = this._inline;
    this.anchor.type = this._clear.type = 'button';
    this.anchor.part.add('trigger');
    this.anchor.setAttribute('aria-haspopup', 'dialog');
    this._swatch.part.add('swatch');
    this._label.part.add('label');
    this.anchor.append(this._swatch, this._label);
    this._panel.className = this._inline ? 'inline-panel' : 'panel';
    if (this._inline) { this._panel.removeAttribute('popover'); this._panel.hidden = false; }
    this._panel.part.add('panel');
    this._panel.setAttribute('role', this._inline ? 'group' : 'dialog');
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
    this._channelFields.className = this._gradientFields.className = 'numbers';
    for (const [name, label, maximum] of [['hue', 'Hue', 360], ['saturation', 'Saturation', 100], ['brightness', 'Brightness', 100]] as const) {
      const input = document.createElement('input'); this._hsvFields.set(name, input);
      this._makeNumber(this._channelFields, input, label, maximum, () => {
        const channels = { ...this._editingChannels(), [name]: clamp(input.valueAsNumber, 0, maximum) };
        this._apply(fromHSV(channels));
        this._channelDraft = channels;
        this.renderValue();
      });
    }
    this._stop.setAttribute('aria-label', 'Gradient stop');
    this._stop.addEventListener('change', () => { this._activeStop = this._stop.selectedIndex; this._channelDraft = null; this.renderValue(); });
    this._gradientFields.append(this._stop);
    this._makeNumber(this._gradientFields, this._position, 'Stop position', 100, () => {
      const gradient = this._gradient(); const index = this._activeStop;
      const current = gradient.stops[index]; if (!current) return;
      gradient.stops[index] = { ...current, position: clamp(this._position.valueAsNumber, gradient.stops[index - 1]?.position ?? 0, gradient.stops[index + 1]?.position ?? 100) };
      this._commitGradient(gradient);
    });
    this._makeNumber(this._gradientFields, this._angle, 'Gradient angle', 360, () => { const gradient = this._gradient(); gradient.angle = this._angle.valueAsNumber; this._commitGradient(gradient); });
    this._addStop.type = this._removeStop.type = 'button';
    this._addStop.textContent = 'Add stop'; this._removeStop.textContent = 'Remove stop';
    this._gradientFields.append(this._addStop, this._removeStop);
    this._addStop.addEventListener('click', () => {
      const gradient = this._gradient();
      if (gradient.stops.length >= 16) return;
      const index = Math.min(this._activeStop, gradient.stops.length - 2);
      const first = gradient.stops[index]!, second = gradient.stops[index + 1]!;
      gradient.stops.splice(index + 1, 0, { color: first.color, position: (first.position + second.position) / 2 });
      this._activeStop = index + 1; this._commitGradient(gradient);
    });
    this._removeStop.addEventListener('click', () => {
      const gradient = this._gradient(); if (gradient.stops.length <= 2) return;
      gradient.stops.splice(this._activeStop, 1); this._activeStop = Math.min(this._activeStop, gradient.stops.length - 1); this._commitGradient(gradient);
    });
    this._panel.append(fields, this._alpha, this._gradientFields, this._channelFields, this._palette, this._clear);
    root.append(style, this.anchor, this._panel);
    this.anchor.addEventListener('click', () => { this.open = !this.open; if (this.open) this._text.focus(); });
    this._panel.addEventListener('keydown', event => {
      if (!this._inline && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); this.open = false; this.focus(); }
    });
    this._text.addEventListener('input', event => {
      if (this.mode === 'gradient' || event instanceof InputEvent && event.isComposing) this._editingText = true;
      else this._applyText();
    });
    this._text.addEventListener('change', () => { if (this._editingText) this._applyText(); });
    this._text.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        if (this._applyText() && !this._inline) { this.open = false; this.focus(); }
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
  private _makeNumber(container: HTMLElement, input: HTMLInputElement, name: string, maximum: number, change: () => void): void {
    const label = document.createElement('label'); label.textContent = name; label.append(input);
    input.type = 'number'; input.min = '0'; input.max = String(maximum);
    input.addEventListener('change', () => { if (Number.isFinite(input.valueAsNumber)) change(); else this.renderValue(); });
    container.append(label);
  }
  get format(): HYColorFormat { return this.displayFormat === 'rgb' ? 'rgb' : 'hex'; }
  set format(value: HYColorDisplayFormat) { this.displayFormat = value; }
  get displayFormat(): HYColorDisplayFormat { const value = this.getAttribute('format'); return value === 'rgb' || value === 'hsv' ? value : 'hex'; }
  set displayFormat(value: HYColorDisplayFormat) { this.setAttribute('format', value); }
  get alpha(): boolean { return this.hasAttribute('alpha'); }
  set alpha(value: boolean) { this.toggleAttribute('alpha', value); }
  get mode(): HYColorMode { return this.getAttribute('mode') === 'gradient' ? 'gradient' : 'solid'; }
  set mode(value: HYColorMode) { this.setAttribute('mode', value); }
  get showChannels(): boolean { return this.hasAttribute('show-channels'); }
  set showChannels(value: boolean) { this.toggleAttribute('show-channels', value); }
  get channels(): HYColorChannels { return toHSV(this._current()); }
  set channels(value: HYColorChannels) {
    const color = formatColor(this._withAlpha(fromHSV(value)), this.mode === 'gradient' ? 'rgb' : this.displayFormat);
    if (this.mode !== 'gradient') { this.value = color; return; }
    const gradient = this._gradient();
    const index = Math.min(this._activeStop, gradient.stops.length - 1);
    gradient.stops[index] = { ...gradient.stops[index]!, color };
    this.value = this._formatGradient(gradient);
  }
  get gradientStops(): readonly HYColorGradientStop[] { return this.mode === 'gradient' ? this._gradient().stops.map(stop => ({ ...stop })) : []; }
  set gradientStops(stops: readonly HYColorGradientStop[]) {
    const accepted = stops.filter(stop => parseColor(stop.color) && Number.isFinite(stop.position)).slice(0, 16)
      .map(stop => ({ color: stop.color, position: clamp(stop.position, 0, 100) })).sort((a, b) => a.position - b.position);
    if (accepted.length < 2) return;
    const angle = this._gradient().angle;
    this.mode = 'gradient'; this.value = this._formatGradient({ angle, stops: accepted });
  }
  get open(): boolean { return this.hasAttribute('open') && !this.disabled && !this.readOnly; }
  set open(value: boolean) { this.toggleAttribute('open', value && !this.disabled && !this.readOnly); }
  get presets(): readonly string[] { return [...this._presets]; }
  set presets(value: readonly string[]) {
    this._presets = [...value].filter(color => parseColor(color));
    if (this.open || this._inline) this._renderPresets();
  }
  override disconnectedCallback(): void { super.disconnectedCallback(); if (!this._inline) this._popup.dispose(); }
  override attributeChangedCallback(name: string, previous: string | null, next: string | null): void {
    if (name === 'value' || name === 'open' && next === null) this._invalidDraft = false;
    if (name === 'value' || name === 'mode' || name === 'open' && next === null) this._editingText = false;
    if (name === 'value' || name === 'mode') this._channelDraft = null;
    if ((name === 'disabled' || name === 'readonly') && next !== null) this.open = false;
    super.attributeChangedCallback(name, previous, next);
  }
  override formDisabledCallback(disabled: boolean): void {
    if (disabled) this.open = false;
    super.formDisabledCallback(disabled);
  }
  override formResetCallback(): void { this._invalidDraft = false; this._editingText = false; super.formResetCallback(); }
  protected decode(text: string): string {
    const gradient = this.mode === 'gradient' ? parseGradient(text) : null;
    if (gradient) return this._formatGradient(gradient);
    const color = parseColor(text);
    if (color && this.mode === 'gradient') return this._formatGradient(this._gradient(text));
    return color ? formatColor(this._withAlpha(color), this.displayFormat) : '';
  }
  protected encode(value: string): string { return this.decode(value); }
  private _gradient(raw = this.getAttribute('value') ?? ''): Gradient {
    const parsed = parseGradient(raw);
    if (parsed) return parsed;
    const color = parseColor(raw);
    return { angle: 90, stops: [{ color: color ? formatColor(color, 'rgb') : '#000000', position: 0 }, { color: color ? formatColor(color, 'rgb') : '#ffffff', position: 100 }] };
  }
  private _formatGradient(gradient: Gradient): string {
    const angle = round((gradient.angle % 360 + 360) % 360);
    return `linear-gradient(${angle}deg, ${gradient.stops.map(stop => `${formatColor(this._withAlpha(parseColor(stop.color)!), 'rgb')} ${round(stop.position)}%`).join(', ')})`;
  }
  private _commitGradient(gradient: Gradient): void { this._invalidDraft = false; this.commit(this._formatGradient(gradient)); this.renderValue(); }
  private _current(): Color {
    if (this.mode !== 'gradient') return parseColor(this.value) ?? [0, 0, 0, 1];
    const gradient = this._gradient();
    return parseColor(gradient.stops[Math.min(this._activeStop, gradient.stops.length - 1)]!.color) ?? [0, 0, 0, 1];
  }
  private _withAlpha([r, g, b, a]: Color): Color { return [r, g, b, this.alpha ? a : 1]; }
  private _apply(color: Color): void {
    if (this.mode === 'gradient') {
      const gradient = this._gradient(); const index = Math.min(this._activeStop, gradient.stops.length - 1);
      gradient.stops[index] = { ...gradient.stops[index]!, color: formatColor(this._withAlpha(color), 'rgb') };
      this._commitGradient(gradient); return;
    }
    this._invalidDraft = false; this.commit(formatColor(this._withAlpha(color), this.displayFormat)); this.renderValue();
  }
  private _applyText(): boolean {
    const text = this._text.value.trim();
    this._editingText = false;
    const color = parseColor(text);
    const gradient = this.mode === 'gradient' ? parseGradient(text) : null;
    if (gradient) { this._commitGradient(gradient); return true; }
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
  override focus(options?: FocusOptions): void {
    if (this._inline) this._text.focus(options);
    else super.focus(options);
  }
  protected renderValue(): void {
    const value = this.value;
    const [r, g, b, a] = this._current();
    this._label.textContent = value || hyText(this, 'Choose color');
    this._swatch.style.background = this.mode === 'gradient' ? value : value ? formatColor([r, g, b, a], 'rgb') : '';
    this.anchor.disabled = this.disabled;
    this.anchor.setAttribute('aria-expanded', String(this.open));
    this.anchor.setAttribute('aria-label', this.getAttribute('aria-label') ?? hyText(this, 'Choose color'));
    this._panel.setAttribute('aria-label', hyText(this, 'Choose color'));
    this._text.setAttribute('aria-label', hyText(this, 'Color value'));
    this._native.setAttribute('aria-label', hyText(this, 'Color palette'));
    this._alpha.setAttribute('aria-label', hyText(this, 'Opacity'));
    this._alpha.hidden = !this.alpha;
    this._clear.textContent = hyText(this, 'Clear');
    const inactive = this.disabled || this.readOnly;
    this._text.readOnly = inactive;
    this._native.disabled = this._alpha.disabled = inactive;
    this._clear.disabled = inactive || !value;
    if (!this._editingText && !this._invalidDraft && (this.shadowRoot?.activeElement !== this._text || this.decode(this._text.value) !== value)) this._text.value = value;
    this._text.setAttribute('aria-invalid', String(this._invalidDraft));
    this._native.value = formatColor([r, g, b, 1], 'hex');
    this._alpha.value = String(Math.round(a * 100));
    this._channelFields.hidden = !this.showChannels && this.displayFormat !== 'hsv';
    const channels = this._editingChannels();
    for (const [name, input] of this._hsvFields) { input.value = String(channels[name]); input.disabled = inactive; }
    this._gradientFields.hidden = this.mode !== 'gradient';
    if (this.mode === 'gradient') {
      const gradient = this._gradient();
      this._activeStop = clamp(this._activeStop, 0, gradient.stops.length - 1);
      if (this._stop.length !== gradient.stops.length) this._stop.replaceChildren(...gradient.stops.map((_, index) => new Option(`Stop ${index + 1}`, String(index))));
      this._stop.selectedIndex = this._activeStop;
      this._angle.value = String(gradient.angle); this._position.value = String(gradient.stops[this._activeStop]!.position);
      this._stop.disabled = this._angle.disabled = this._position.disabled = inactive;
      this._addStop.disabled = inactive || gradient.stops.length >= 16;
      this._removeStop.disabled = inactive || gradient.stops.length <= 2;
    }
    this.field.setAnchor(this.open || this._inline ? this._text : this.anchor);
    this.syncValue(value, !value, this._invalidDraft ? hyText(this, 'Enter a valid color.') : '');
    if (this._inline) this._renderPresets();
    else if (this.open) { this._renderPresets(); this._popup.show(); }
    else this._popup.hide();
    for (const preset of this._palette.querySelectorAll('button')) preset.disabled = inactive;
  }

  private _editingChannels(): HYColorChannels {
    const actual = this.channels;
    const draft = this._channelDraft;
    return draft && (!actual.saturation || !actual.brightness)
      ? { ...actual, hue: draft.hue, saturation: actual.brightness ? actual.saturation : draft.saturation } : actual;
  }
}
