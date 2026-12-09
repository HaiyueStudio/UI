import { containsComposed, focusedElement } from './internal/focus.js';
import { HYHeader } from './internal/header.js';
import { hyText, watchLocale } from './internal/locale.js';
import { finiteNumber } from './internal/numbers.js';
import { dragTargetAllowed } from './internal/pointer-drag.js';
import { HYResizable, type HYResizableChangeDetail, type HYResizableRect } from './internal/resizable.js';

export type HYWindowRect = HYResizableRect;
export type HYWindowRectChangeDetail = HYResizableChangeDetail;
export interface HYWindowStateDetail { readonly open: boolean; readonly maximized: boolean; }
export interface HYWindowCloseDetail { readonly source: 'button' | 'api'; }

interface Workspace {
  active: HYWindow | null;
  top: number;
}
const workspaces = new WeakMap<Node, Workspace>();
const geometryAttributes = ['x', 'y', 'width', 'height', 'min-width', 'min-height'];
const defaults = { x: 16, y: 16, width: 320, height: 220 };
const controls = 'input,textarea,select,button,a,summary,[role="button"],[contenteditable],[data-no-move]';

function setAttributeIfChanged(element: HTMLElement, name: string, value: string): void {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}

/** Non-modal floating surface inside a positioned workspace. */
export class HYWindow extends HTMLElement {
  static readonly observedAttributes = [...geometryAttributes, 'open', 'maximized', 'heading', 'aria-label', 'closable', 'maximizable', 'movable', 'resizable'];
  private readonly _frame = document.createElement('hy-resizable') as HYResizable;
  private readonly _panel = document.createElement('section');
  private readonly _titlebar = document.createElement('hy-header');
  private readonly _titleText = document.createElement('span');
  private readonly _closeButton = document.createElement('button');
  private readonly _maximizeButton = document.createElement('button');
  private readonly _observer = new ResizeObserver(() => this._layout());
  private _workspace: Workspace | null = null;
  private _returnFocus: HTMLElement | null = null;
  private _stopLocale: (() => void) | null = null;
  private _applying = false;
  private _reflecting = false;
  private _openSession = 0;
  private _requestingClose: number | null = null;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { position: absolute; inset: 0; display: block; pointer-events: none; z-index: calc(var(--hy-window-base-z-index, 10) + var(--_hy-window-z, 0)); }
      :host(:not([open])), :host([hidden]) { display: none; }
      hy-resizable { pointer-events: auto;
        --hy-resizable-border-color: var(--hy-window-border-color, var(--hy-border-color, #3d4654));
        --hy-resizable-handle-color: transparent; --hy-resizable-handle-border-color: transparent;
        --hy-resizable-radius: var(--hy-window-radius, var(--hy-radius-md, 6px));
        border-radius: var(--hy-resizable-radius); box-shadow: var(--hy-window-shadow, var(--hy-popup-shadow, 0 8px 24px rgba(0,0,0,.24))); }
      hy-resizable::part(handle):focus-visible { outline: 2px solid var(--hy-focus-border-color, #79a8ff); }
      :host([maximized]) hy-resizable { border-radius: 0; box-shadow: none; --hy-resizable-radius: 0px; }
      .panel { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; height: 100%; overflow: hidden;
        color: var(--hy-text-color, #eef3ff); background: var(--hy-window-bg-color, var(--hy-surface-color, #121822));
        font: var(--hy-font-size-sm, 12px)/var(--hy-line-height-snug, 1.4) var(--hy-font-family, system-ui, sans-serif); }
      .titlebar { cursor: move; touch-action: none; user-select: none;
        --hy-header-height: var(--hy-window-title-height, var(--hy-control-height-md, 34px));
        --hy-header-bg-color: var(--hy-window-title-bg-color, var(--hy-surface-elevated-color, #171d27));
        --hy-header-padding-block: var(--hy-space-1, 2px); --hy-header-padding-inline: var(--hy-space-4, 8px); }
      :host([maximized]) .titlebar, :host([movable="false"]) .titlebar { cursor: default; }
      .titlebar:focus-visible { outline: 2px solid var(--hy-focus-border-color, #79a8ff); outline-offset: -2px; }
      .title { font-weight: 600; }
      .body { min-block-size: 0; overflow: auto; }
      .footer { display: block; }
      .footer[hidden], button[hidden] { display: none; }
      button { display: inline-grid; place-items: center; box-sizing: border-box; inline-size: var(--hy-control-height-xs, 24px);
        block-size: var(--hy-control-height-xs, 24px); border: 0; border-radius: var(--hy-radius-sm, 4px);
        color: inherit; background: transparent; font: inherit; font-size: var(--hy-font-size-md, 14px); cursor: pointer; }
      button:hover { background: var(--hy-hover-bg-color, #273241); }
      button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #79a8ff); }
    `;
    this._frame.setAttribute('move-handle', '[data-window-title]');
    this._frame.setAttribute('cancel', controls);
    this._frame.setAttribute('exportparts', 'frame:resize-frame,handle:resize-handle');
    this._panel.className = 'panel';
    this._panel.part.add('panel');
    this._panel.setAttribute('role', 'dialog');
    this._titlebar.className = 'titlebar';
    this._titlebar.part.add('titlebar');
    this._titlebar.tabIndex = 0;
    this._titlebar.dataset.windowTitle = '';

    const title = document.createElement('slot');
    title.name = 'title';
    title.slot = 'brand';
    title.part.add('title');
    this._titleText.className = 'title';
    title.append(this._titleText);
    title.addEventListener('slotchange', () => this._updateLabels());
    const actions = document.createElement('slot');
    actions.name = actions.slot = 'actions';
    actions.part.add('actions');
    this._closeButton.type = this._maximizeButton.type = 'button';
    this._closeButton.slot = this._maximizeButton.slot = 'actions';
    this._closeButton.part.add('close');
    this._maximizeButton.part.add('maximize');
    this._closeButton.textContent = '×';
    this._titlebar.append(title, actions, this._maximizeButton, this._closeButton);

    const body = document.createElement('div');
    body.className = 'body';
    body.part.add('body');
    body.append(document.createElement('slot'));
    const footer = document.createElement('slot');
    footer.name = 'footer';
    footer.className = 'footer';
    footer.part.add('footer');
    footer.hidden = true;
    footer.addEventListener('slotchange', () => { footer.hidden = !footer.assignedNodes().length; });
    this._panel.append(this._titlebar, body, footer);
    this._frame.append(this._panel);
    root.append(style, this._frame);

    this._closeButton.addEventListener('click', () => this._requestClose('button'));
    this._maximizeButton.addEventListener('click', () => this._toggleMaximize());
    this._titlebar.addEventListener('dblclick', event => {
      if (!event.defaultPrevented && dragTargetAllowed(event, this._titlebar, '', controls)) this._toggleMaximize();
    });
    this.addEventListener('pointerdown', this._activateOnInteraction);
    this.addEventListener('focusin', this._activateOnInteraction);
    this._frame.addEventListener('resize', this._frameChanged);
    for (const type of ['resize-start', 'resize-end']) {
      this._frame.addEventListener(type, event => { if (event.composedPath()[0] === this._frame) event.stopPropagation(); });
    }
  }

  connectedCallback(): void {
    this._stopLocale = watchLocale(this, () => this._updateLabels());
    this._observer.observe(this);
    this._syncPresentation();
    if (this.open) this.activate();
  }

  disconnectedCallback(): void {
    this._openSession++;
    this._releaseWorkspace();
    this._observer.disconnect();
    this._stopLocale?.();
    this._stopLocale = null;
    this._returnFocus = null;
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null): void {
    if (previous === next || this._reflecting) return;
    if (name === 'open' && previous === null) this._openSession++;
    this._syncPresentation();
    if (!this.isConnected || name !== 'open' && name !== 'maximized') return;
    if (name === 'open') {
      if (this.open) this.activate();
      else this._releaseWorkspace();
    }
    const detail = { open: this.open, maximized: this.maximized };
    this.dispatchEvent(new CustomEvent<HYWindowStateDetail>('window-state-change', { detail, bubbles: true, composed: true }));
  }

  get open(): boolean { return this.hasAttribute('open'); }
  set open(value: boolean) { this.toggleAttribute('open', Boolean(value)); }
  get heading(): string { return this.getAttribute('heading') ?? ''; }
  set heading(value: string) { this.setAttribute('heading', value); }
  get maximized(): boolean { return this.hasAttribute('maximized'); }
  set maximized(value: boolean) { this.toggleAttribute('maximized', Boolean(value)); }
  get maximizable(): boolean { return this.getAttribute('maximizable') !== 'false'; }
  set maximizable(value: boolean) { this.setAttribute('maximizable', String(Boolean(value))); }
  get closable(): boolean { return this.getAttribute('closable') !== 'false'; }
  set closable(value: boolean) { this.setAttribute('closable', String(Boolean(value))); }
  get movable(): boolean { return this.getAttribute('movable') !== 'false'; }
  set movable(value: boolean) { this.setAttribute('movable', String(Boolean(value))); }
  get resizable(): boolean { return this.getAttribute('resizable') !== 'false'; }
  set resizable(value: boolean) { this.setAttribute('resizable', String(Boolean(value))); }
  /** Live visible rectangle. The geometry attributes retain the normal rectangle while maximized. */
  get rect(): HYWindowRect { return this.open && this.isConnected && this.clientWidth ? this._frame.rect : this._normalRect(); }
  set rect(rect: HYWindowRect) {
    const fallback = this._normalRect();
    this._writeNormalRect({
      x: finiteNumber(rect.x, fallback.x), y: finiteNumber(rect.y, fallback.y),
      width: Math.max(0, finiteNumber(rect.width, fallback.width)), height: Math.max(0, finiteNumber(rect.height, fallback.height)),
    });
    this._layout();
  }

  show(): void {
    const active = focusedElement(this.ownerDocument);
    if (!this.open && !containsComposed(this, active)) this._returnFocus = active;
    this.open = true;
    if (!this.open || !this.isConnected) return;
    this.activate();
    this._titlebar.focus({ preventScroll: true });
  }

  close(): boolean { return this._requestClose('api'); }
  maximize(): void { if (this.maximizable) this.maximized = true; }
  restore(): void { this.maximized = false; }

  activate(): void {
    const scope = this.offsetParent ?? this.parentNode;
    if (!this.open || !this.isConnected || !scope) return;
    let workspace = workspaces.get(scope);
    if (!workspace) { workspace = { active: null, top: 0 }; workspaces.set(scope, workspace); }
    if (workspace.active === this) return;
    this._releaseWorkspace();
    workspace.active?.removeAttribute('data-active');
    this._workspace = workspace;
    workspace.active = this;
    this.style.setProperty('--_hy-window-z', String(++workspace.top));
    this.toggleAttribute('data-active', true);
    this.dispatchEvent(new Event('window-activate', { bubbles: true, composed: true }));
  }

  private _activateOnInteraction = (event: Event): void => {
    if (event.composedPath().find(node => node instanceof HYWindow) === this) this.activate();
  };

  private _releaseWorkspace(): void {
    if (this._workspace?.active === this) this._workspace.active = null;
    this._workspace = null;
    this.removeAttribute('data-active');
  }

  private _requestClose(source: HYWindowCloseDetail['source']): boolean {
    const session = this._openSession;
    if (!this.open || this._requestingClose === session || source === 'button' && !this.closable) return false;
    const detail = { source };
    const request = new CustomEvent<HYWindowCloseDetail>('window-close-request', { detail, bubbles: true, composed: true, cancelable: true });
    const previousRequest = this._requestingClose;
    this._requestingClose = session;
    try {
      if (!this.dispatchEvent(request) || this._openSession !== session) return false;
    } finally { this._requestingClose = previousRequest; }
    const restore = containsComposed(this, focusedElement(this.ownerDocument)) ? this._returnFocus : null;
    this._returnFocus = null;
    this.open = false;
    if (this._openSession !== session) return false;
    if (restore?.isConnected) restore.focus({ preventScroll: true });
    if (this._openSession !== session) return false;
    this.dispatchEvent(new CustomEvent<HYWindowCloseDetail>('window-close', { detail, bubbles: true, composed: true }));
    return !this.open;
  }

  private _toggleMaximize(): void { if (this.maximized) this.restore(); else this.maximize(); }

  private _normalRect(): HYWindowRect {
    return {
      x: finiteNumber(this.getAttribute('x'), defaults.x), y: finiteNumber(this.getAttribute('y'), defaults.y),
      width: Math.max(0, finiteNumber(this.getAttribute('width'), defaults.width)),
      height: Math.max(0, finiteNumber(this.getAttribute('height'), defaults.height)),
    };
  }

  private _writeNormalRect(rect: HYWindowRect): void {
    this._reflecting = true;
    try {
      for (const [key, value] of Object.entries(rect)) setAttributeIfChanged(this, key, String(value));
    } finally { this._reflecting = false; }
  }

  private _layout(): void {
    const { clientWidth: width, clientHeight: height } = this;
    if (!this.open || !this.isConnected || !width || !height) return;
    const previous = this._frame.rect;
    const requested = this.maximized ? { x: 0, y: 0, width, height } : this._normalRect();
    this._applying = true;
    let rect: HYWindowRect;
    try {
      if (this._frame.bounds !== this) this._frame.bounds = this;
      rect = this._frame.setRect(requested);
    } finally { this._applying = false; }
    if (rect.x !== previous.x || rect.y !== previous.y || rect.width !== previous.width || rect.height !== previous.height) {
      this._emitRect({ ...rect, handle: 'move', source: 'api' });
    }
  }

  private _frameChanged = (event: Event): void => {
    if (event.composedPath()[0] !== this._frame) return;
    event.stopPropagation();
    if (this._applying || !this.open) return;
    const detail = (event as CustomEvent<HYWindowRectChangeDetail>).detail;
    if (!this.maximized) this._writeNormalRect(this._frame.rect);
    this._emitRect(detail);
  };

  private _emitRect(detail: HYWindowRectChangeDetail): void {
    this.dispatchEvent(new CustomEvent<HYWindowRectChangeDetail>('window-rect-change', { detail, bubbles: true, composed: true }));
  }

  private _syncPresentation(): void {
    this._frame.movable = this.open && !this.maximized && this.movable;
    this._frame.resizable = this.open && !this.maximized && this.resizable;
    this._frame.minWidth = Math.max(0, finiteNumber(this.getAttribute('min-width'), 160));
    this._frame.minHeight = Math.max(0, finiteNumber(this.getAttribute('min-height'), 96));
    this._closeButton.hidden = !this.closable;
    this._maximizeButton.hidden = !this.maximizable && !this.maximized;
    this._updateLabels();
    this._layout();
  }

  private _updateLabels(): void {
    const fallback = this.heading || hyText(this, 'Window');
    this._titleText.textContent = fallback;
    const slot = this._titleText.parentElement as HTMLSlotElement;
    const title = slot.assignedNodes({ flatten: true }).map(node => node.textContent?.trim()).filter(Boolean).join(' ');
    const label = this.getAttribute('aria-label')?.trim() || title || fallback;
    const maximize = hyText(this, this.maximized ? 'Restore window' : 'Maximize window');
    this._panel.setAttribute('aria-label', label);
    this._titlebar.setAttribute('aria-label', label);
    this._maximizeButton.textContent = this.maximized ? '❐' : '□';
    this._maximizeButton.setAttribute('aria-label', maximize);
    this._maximizeButton.title = maximize;
    const close = hyText(this, 'Close window');
    this._closeButton.setAttribute('aria-label', close);
    this._closeButton.title = close;
  }
}

export function defineWindowComponents(): void {
  if (!customElements.get('hy-header')) customElements.define('hy-header', HYHeader);
  if (!customElements.get('hy-resizable')) customElements.define('hy-resizable', HYResizable);
  if (!customElements.get('hy-window')) customElements.define('hy-window', HYWindow);
}
