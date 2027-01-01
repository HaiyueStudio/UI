import { bindButtonTap } from './internal/button-tap.js';
import { graphemes } from './internal/graphemes.js';
import { hyText, watchLocale } from './internal/locale.js';
import { finiteNumber } from './internal/numbers.js';
import { upgradeProperties } from './internal/upgrade-properties.js';

export type HYTextEllipsisPosition = 'start' | 'middle' | 'end';
export interface HYTextEllipsisChangeDetail { readonly expanded: boolean; }

/** Collapses plain text to a measured number of lines, including the inline action. */
export class HYTextEllipsis extends HTMLElement {
  static readonly observedAttributes = ['content', 'rows', 'position', 'dots', 'expanded', 'expandable', 'expand-text', 'collapse-text'];
  private readonly _line: HTMLElement;
  private readonly _text: HTMLElement;
  private readonly _action: HTMLButtonElement;
  private readonly _cancelTap: () => void;
  private readonly _probe: HTMLElement;
  private readonly _resize = new ResizeObserver(() => this._schedule());
  private readonly _mutation = new MutationObserver(() => this._schedule());
  private _stopLocale?: () => void;
  private _listeners?: AbortController;
  private _pending = false;
  private _overflow = false;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      :host { display:block; min-width:0; line-height:var(--hy-text-ellipsis-line-height, 1.6); }
      :host([hidden]), [hidden] { display:none !important; }
      .line { position:relative; white-space:pre-wrap; overflow-wrap:anywhere; }
      .measure { position:absolute; inset:0 0 auto; height:0; overflow:hidden; visibility:hidden; pointer-events:none; }
      .action {
        display:inline-block; vertical-align:bottom; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
        max-width:100%; box-sizing:border-box; margin:0; padding:0; padding-inline-start:.35em; border:0;
        font:inherit; letter-spacing:inherit; line-height:inherit; cursor:pointer; background:none;
        color:var(--hy-text-ellipsis-action-color, var(--hy-accent-strong-color, #2764bb));
      }
      .action:focus-visible { outline:2px solid currentColor; outline-offset:-2px; }
    </style><div class="line"><span id="text" part="text"></span><button class="action" part="action" type="button" aria-controls="text" hidden></button><div class="measure" aria-hidden="true"><div></div></div></div>`;
    this._line = root.querySelector('.line')!;
    this._text = root.querySelector('#text')!;
    this._action = root.querySelector('button')!;
    this._cancelTap = bindButtonTap(this._action);
    this._probe = root.querySelector('.measure > div')!;
    this._action.addEventListener('click', () => this.toggle());
  }

  connectedCallback(): void {
    upgradeProperties(this, 'content', 'rows', 'position', 'dots', 'expanded', 'expandable', 'expandText', 'collapseText');
    this._resize.observe(this._line);
    this._mutation.observe(this, { childList: true, subtree: true, characterData: true });
    this._listeners = new AbortController();
    this.ownerDocument.fonts?.addEventListener('loadingdone', this._schedule, { signal: this._listeners.signal });
    this._stopLocale = watchLocale(this, this._schedule);
    this._schedule();
  }

  disconnectedCallback(): void {
    this._cancelTap();
    this._resize.disconnect();
    this._mutation.disconnect();
    this._listeners?.abort();
    this._stopLocale?.();
  }

  attributeChangedCallback(): void { this._schedule(); }

  get content(): string { return this.getAttribute('content') ?? this.textContent ?? ''; }
  set content(value: string) { this.setAttribute('content', value); }
  get rows(): number { return Math.max(1, Math.floor(finiteNumber(this.getAttribute('rows'), 1))); }
  set rows(value: number) { this.setAttribute('rows', String(value)); }
  get position(): HYTextEllipsisPosition {
    const value = this.getAttribute('position');
    return value === 'start' || value === 'middle' ? value : 'end';
  }
  set position(value: HYTextEllipsisPosition) { this.setAttribute('position', value); }
  get dots(): string { return this.getAttribute('dots') ?? '…'; }
  set dots(value: string) { this.setAttribute('dots', value); }
  get expanded(): boolean { return this.hasAttribute('expanded'); }
  set expanded(value: boolean) { this.toggleAttribute('expanded', value); }
  get expandable(): boolean { return this.getAttribute('expandable') !== 'false'; }
  set expandable(value: boolean) { this.setAttribute('expandable', String(value)); }
  get expandText(): string { return this.getAttribute('expand-text') || hyText(this, 'Expand'); }
  set expandText(value: string) { this.setAttribute('expand-text', value); }
  get collapseText(): string { return this.getAttribute('collapse-text') || hyText(this, 'Collapse'); }
  set collapseText(value: string) { this.setAttribute('collapse-text', value); }
  get truncated(): boolean { return this._overflow && !this.expanded; }

  toggle(expanded = !this.expanded): void {
    if (expanded === this.expanded || !this._overflow) return;
    this.expanded = expanded;
    this.dispatchEvent(new CustomEvent<HYTextEllipsisChangeDetail>('expand-change', {
      detail: { expanded }, bubbles: true, composed: true,
    }));
  }

  private _schedule = (): void => {
    if (this._pending || !this.isConnected) return;
    this._pending = true;
    queueMicrotask(() => {
      this._pending = false;
      if (this.isConnected) this._render();
    });
  };

  private _render(): void {
    const content = this.content;
    const probe = this._probe;
    let displayed = content;
    this._overflow = false;
    if (content && this._line.clientWidth) {
      probe.textContent = 'M';
      const height = parseFloat(getComputedStyle(probe).lineHeight) || probe.offsetHeight;
      const limit = Math.ceil(height * this.rows);
      const text = this.ownerDocument.createElement('span');
      text.part.add('text');
      text.textContent = content;
      probe.replaceChildren(text);
      this._overflow = probe.offsetHeight > limit || probe.scrollWidth > probe.clientWidth;
      if (this.truncated) displayed = this._fit(content, limit, text);
      probe.replaceChildren();
    }
    if (this._text.textContent !== displayed) this._text.textContent = displayed;
    this._action.hidden = !this.expandable || !this._overflow;
    this._action.textContent = this.expanded ? this.collapseText : this.expandText;
    this._action.setAttribute('aria-expanded', String(this.expanded));
  }

  private _fit(content: string, limit: number, text: HTMLSpanElement): string {
    const probe = this._probe;
    if (this.expandable) {
      const action = this._action.cloneNode(false) as HTMLButtonElement;
      action.hidden = false;
      action.inert = true;
      action.tabIndex = -1;
      action.textContent = this.expandText;
      probe.append(action);
    }
    const positions = Array.from(graphemes(content), part => part.index);
    positions.push(content.length);
    const position = this.position;
    const dots = this.dots;
    const slice = (count: number): string => {
      const left = position === 'end' ? count : position === 'start' ? 0 : Math.ceil(count / 2);
      const right = count - left;
      return content.slice(0, positions[left]) + dots + content.slice(positions[positions.length - 1 - right]);
    };
    // Measure the real label and line wrapping. Slice only at complete grapheme boundaries.
    let low = 0;
    let high = positions.length - 2;
    text.textContent = dots;
    const fits = () => probe.offsetHeight <= limit && probe.scrollWidth <= probe.clientWidth;
    if (!fits()) return '';
    while (low < high) {
      const count = Math.ceil((low + high) / 2);
      text.textContent = slice(count);
      if (fits()) low = count;
      else high = count - 1;
    }
    return slice(low);
  }
}

export function defineTextEllipsisComponents(): void {
  if (!customElements.get('hy-text-ellipsis')) customElements.define('hy-text-ellipsis', HYTextEllipsis);
}
