import { hyText, watchLocale } from './internal/locale.js';
import { finiteNumber } from './internal/numbers.js';
import { HYPointerDrag } from './internal/pointer-drag.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

type Point = { x: number; y: number };
type Stroke = { points: Point[]; width: number; color: string };
export interface HYSignatureChangeDetail {
  readonly action: 'draw' | 'undo' | 'redo' | 'clear';
  readonly strokeCount: number;
}
export interface HYSignatureSubmitDetail {
  readonly dataURL: string;
}

/** Responsive handwriting pad. Coordinates are relative to the canvas, never the viewport. */
export class HYSignature extends HTMLElement {
  static readonly observedAttributes = ['disabled', 'placeholder', 'pen-color', 'background-color', 'aria-label'];
  private readonly _canvas: HTMLCanvasElement;
  private readonly _hint: HTMLElement;
  private readonly _undo: HTMLButtonElement;
  private readonly _redo: HTMLButtonElement;
  private readonly _clear: HTMLButtonElement;
  private readonly _submit: HTMLButtonElement;
  private readonly _drag = new HYPointerDrag();
  private readonly _strokes: Stroke[] = [];
  private readonly _future: Stroke[] = [];
  private _current: Stroke | null = null;
  private _observer?: ResizeObserver;
  private _resizeWindow: Window | null = null;
  private _paperColor = 'transparent';
  private _stopLocale?: () => void;
  private _scale = 1;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; min-width: 0; color: var(--hy-text-color, #182438); font: var(--hy-font-size-md, 14px)/1.4 var(--hy-font-family, system-ui, sans-serif); }
        :host([hidden]), [hidden], :host([hide-toolbar]) .tools { display: none; }
        .paper { position: relative; overflow: hidden; border: 1px solid var(--hy-border-strong-color, #adbace); border-radius: var(--hy-radius-lg, 8px); background: var(--hy-surface-elevated-color, white); }
        canvas { display: block; width: 100%; height: var(--hy-signature-height, 200px); color: var(--hy-signature-pen-color, inherit); background-color: var(--hy-signature-bg-color, transparent); touch-action: none; cursor: crosshair; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
        :host([disabled]) canvas { touch-action: auto; cursor: default; }
        .hint { position: absolute; inset: 50% 8px auto; transform: translateY(-50%); text-align: center; color: var(--hy-secondary-text-color, #67778c); overflow-wrap: anywhere; pointer-events: none; user-select: none; }
        .tools { display: flex; gap: var(--hy-space-3, 6px); flex-wrap: wrap; margin-top: var(--hy-space-4, 8px); }
        button { padding: 0 var(--hy-space-5, 10px); min-height: var(--hy-control-height-md, 36px); min-width: 44px; border-radius: var(--hy-radius-md, 6px); border: 1px solid var(--hy-border-color, #adbace); background: var(--hy-surface-elevated-color, white); color: inherit; font: inherit; cursor: pointer; }
        button:last-child { margin-inline-start: auto; background: var(--hy-accent-color, #55b4da); color: var(--hy-on-accent-color, #102e40); border-color: transparent; }
        button:disabled { opacity: .5; cursor: default; }
        button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #318ab4); outline-offset: 2px; }
        @media (pointer: coarse) { button { min-height: var(--hy-mobile-target-size, 44px); } }
      </style>
      <div class="paper" part="paper"><canvas part="canvas" role="img" data-no-drag data-no-pull data-no-panel-drag data-no-swipe></canvas><span class="hint" aria-hidden="true" part="placeholder"></span></div>
      <div class="tools" part="toolbar">
        <button type="button" part="undo"></button><button type="button" part="redo"></button>
        <button type="button" part="clear"></button><button type="button" part="submit"></button>
      </div>`;
    this._canvas = root.querySelector('canvas')!;
    this._hint = root.querySelector('.hint')!;
    this._undo = root.querySelector('[part=undo]')!;
    this._redo = root.querySelector('[part=redo]')!;
    this._clear = root.querySelector('[part=clear]')!;
    this._submit = root.querySelector('[part=submit]')!;
    this._undo.onclick = () => this.undo();
    this._redo.onclick = () => this.redo();
    this._clear.onclick = () => this.clear();
    this._submit.onclick = () => this.submit();
    this._canvas.addEventListener('pointerdown', this._begin);
  }

  connectedCallback(): void {
    upgradeProperties(this, 'lineWidth', 'penColor', 'backgroundColor', 'placeholder', 'disabled', 'hideToolbar');
    this._stopLocale = watchLocale(this, () => this._sync());
    this._observer = new ResizeObserver(this._resize);
    this._observer.observe(this._canvas);
    this._resizeWindow = this.ownerDocument.defaultView;
    this._resizeWindow?.addEventListener('resize', this._resize);
    this._sync();
    this._resize();
  }

  disconnectedCallback(): void {
    this._drag.cancel();
    this._observer?.disconnect();
    this._resizeWindow?.removeEventListener('resize', this._resize);
    this._resizeWindow = null;
    this._stopLocale?.();
  }

  attributeChangedCallback(): void {
    if (this.disabled) this._drag.cancel();
    this._sync();
  }

  get lineWidth(): number { return Math.max(0.5, Math.min(64, finiteNumber(this.getAttribute('line-width'), 3))); }
  set lineWidth(value: number) { this.setAttribute('line-width', String(value)); }
  get penColor(): string { return this.getAttribute('pen-color') ?? ''; }
  set penColor(value: string) { this.setAttribute('pen-color', value); }
  get backgroundColor(): string { return this.getAttribute('background-color') ?? ''; }
  set backgroundColor(value: string) { this.setAttribute('background-color', value); }
  get placeholder(): string { return this.getAttribute('placeholder') ?? hyText(this, 'Sign here'); }
  set placeholder(value: string) { this.setAttribute('placeholder', value); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', Boolean(value)); }
  get hideToolbar(): boolean { return this.hasAttribute('hide-toolbar'); }
  set hideToolbar(value: boolean) { this.toggleAttribute('hide-toolbar', Boolean(value)); }
  get canUndo(): boolean { return this._strokes.length > 0; }
  get canRedo(): boolean { return this._future.length > 0; }
  isEmpty(): boolean { return !this.canUndo; }

  undo(): void { this._transfer(this._strokes, this._future, 'undo'); }
  redo(): void { this._transfer(this._future, this._strokes, 'redo'); }
  clear(): void {
    this._drag.cancel();
    if (!this.canUndo && !this.canRedo) return;
    this._strokes.length = this._future.length = 0;
    this._redraw();
    this._changed('clear');
  }

  /** Export only completed strokes, without the placeholder, frame or toolbar. */
  toDataURL(): string {
    const output = this.ownerDocument.createElement('canvas');
    output.width = this._canvas.width;
    output.height = this._canvas.height;
    const ctx = output.getContext('2d')!;
    this._rememberPaperColor();
    ctx.fillStyle = this._paperColor;
    ctx.fillRect(0, 0, output.width, output.height);
    for (const stroke of this._strokes) this._paint(ctx, stroke);
    return output.toDataURL('image/png');
  }

  submit(): void {
    if (this.disabled || this.isEmpty() || this._current) return;
    this.dispatchEvent(new CustomEvent<HYSignatureSubmitDetail>('signature-submit', {
      detail: { dataURL: this.toDataURL() }, bubbles: true, composed: true,
    }));
  }

  private _rememberPaperColor(): void {
    // Detached elements no longer resolve theme variables. Assigning an empty
    // fillStyle would leave the canvas default of opaque black in place.
    if (this.isConnected) this._paperColor = getComputedStyle(this._canvas).backgroundColor || this._paperColor;
  }

  private _sync(): void {
    this._canvas.style.color = CSS.supports('color', this.penColor) ? this.penColor : '';
    this._canvas.style.backgroundColor = CSS.supports('color', this.backgroundColor) ? this.backgroundColor : '';
    this._rememberPaperColor();
    this._canvas.setAttribute('aria-label', this.getAttribute('aria-label') || this.placeholder || hyText(this, 'Sign here'));
    this._hint.textContent = this.placeholder;
    this._undo.textContent = hyText(this, 'Undo');
    this._redo.textContent = hyText(this, 'Redo');
    this._clear.textContent = hyText(this, 'Clear');
    this._submit.textContent = hyText(this, 'Confirm');
    this._updateButtons();
  }

  private _updateButtons(): void {
    const busy = this.disabled || !!this._current;
    this._hint.hidden = !!this._current || this.canUndo;
    this._undo.disabled = this._submit.disabled = busy || !this.canUndo;
    this._redo.disabled = busy || !this.canRedo;
    this._clear.disabled = busy || (!this.canUndo && !this.canRedo);
  }

  private _transfer(from: Stroke[], to: Stroke[], action: 'undo' | 'redo'): void {
    this._drag.cancel();
    const stroke = from.pop();
    if (!stroke) return;
    to.push(stroke);
    this._redraw();
    this._changed(action);
  }

  private _changed(action: HYSignatureChangeDetail['action']): void {
    this._rememberPaperColor();
    this._updateButtons();
    this.dispatchEvent(new CustomEvent<HYSignatureChangeDetail>('signature-change', {
      detail: { action, strokeCount: this._strokes.length }, bubbles: true, composed: true,
    }));
  }

  private _resize = (): void => {
    const { clientWidth, clientHeight } = this._canvas;
    if (!clientWidth || !clientHeight) return;
    const scale = Math.min(this.ownerDocument.defaultView?.devicePixelRatio || 1, 4096 / Math.max(clientWidth, clientHeight));
    const width = Math.max(1, Math.round(clientWidth * scale));
    const height = Math.max(1, Math.round(clientHeight * scale));
    if (width === this._canvas.width && height === this._canvas.height && scale === this._scale) return;
    this._scale = scale;
    this._canvas.width = width;
    this._canvas.height = height;
    this._redraw();
  };

  private _begin = (event: PointerEvent): void => {
    if (this.disabled || !this.isConnected) return;
    this._drag.start(event, this._canvas, {
      start: down => {
        this._resize();
        this._current = { points: [], width: this.lineWidth, color: getComputedStyle(this._canvas).color };
        this._append(down);
        this._updateButtons();
        return true;
      },
      move: move => this._append(move),
      end: (up, cancelled) => {
        if (!cancelled) this._append(up);
        const stroke = this._current;
        this._current = null;
        if (cancelled || !stroke?.points.length) {
          this._redraw();
          this._updateButtons();
          return;
        }
        this._strokes.push(stroke);
        this._future.length = 0;
        this._changed('draw');
      },
    });
  };

  private _append(event: PointerEvent): void {
    const stroke = this._current;
    const rect = this._canvas.getBoundingClientRect();
    if (!stroke || !rect.width || !rect.height) return;
    const events = event.getCoalescedEvents?.() ?? [];
    const first = stroke.points.length;
    for (const sample of [...events, event]) {
      const x = (sample.clientX - rect.left) / rect.width;
      const y = (sample.clientY - rect.top) / rect.height;
      const last = stroke.points.at(-1);
      if (last?.x !== x || last.y !== y) stroke.points.push({ x, y });
    }
    this._paint(this._canvas.getContext('2d')!, stroke, first);
  }

  private _redraw(): void {
    const ctx = this._canvas.getContext('2d')!;
    ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);
    for (const stroke of this._strokes) this._paint(ctx, stroke);
    if (this._current) this._paint(ctx, this._current);
  }

  private _paint(ctx: CanvasRenderingContext2D, stroke: Stroke, first = 0): void {
    const { width, height } = ctx.canvas;
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width * this._scale;
    ctx.lineCap = 'round';
    for (let i = first; i < stroke.points.length; i++) {
      const point = stroke.points[i]!;
      const previous = stroke.points[i - 1];
      ctx.beginPath();
      if (!previous) {
        ctx.fillStyle = stroke.color;
        ctx.arc(point.x * width, point.y * height, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.moveTo(previous.x * width, previous.y * height);
      ctx.lineTo(point.x * width, point.y * height);
      ctx.stroke();
    }
  }
}

export function defineSignatureComponents(): void {
  if (!customElements.get('hy-signature')) customElements.define('hy-signature', HYSignature);
}
