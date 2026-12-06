import { containsComposed, focusableElements, focusedElement } from './internal/focus.js';

export type HYDrawerPlacement = 'top' | 'right' | 'bottom' | 'left';
export type HYDrawerCloseReason = 'action' | 'mask' | 'escape' | 'programmatic';
export type HYDrawerBeforeClose = (reason: HYDrawerCloseDetail['reason'], signal: AbortSignal) => boolean | void | Promise<boolean | void>;

export interface HYDrawerCloseDetail {
  readonly reason: HYDrawerCloseReason | string;
}

const CONTENT_DESTROY_DELAY = 220;
const openDrawers = new WeakMap<Document, HYDrawer[]>();

const DRAWER_STYLES = `
      :host {
        position: fixed;
        z-index: var(--_drawer-stack-z, var(--hy-drawer-z-index, 1000));
        inset: 0;
        display: block;
        pointer-events: none;
        color: var(--hy-text-color, #e6edf7);
        font: calc(var(--hy-font-size-sm, 12px) + 1px)/var(--hy-line-height-relaxed, 1.5) var(--hy-font-family, system-ui, sans-serif);
        --_duration: var(--hy-drawer-duration, 200ms);
      }
      .root {
        position: absolute;
        inset: 0;
        visibility: hidden;
        transition: visibility 0s linear var(--_duration);
      }
      :host([open]) .root {
        visibility: visible;
        transition-delay: 0s;
      }
      .mask {
        position: absolute;
        inset: 0;
        opacity: 0;
        pointer-events: none;
        background: var(--hy-drawer-mask-color, var(--hy-dialog-backdrop-color, rgba(3, 7, 18, 0.58)));
        backdrop-filter: blur(var(--hy-drawer-mask-blur, 1px));
        transition: opacity var(--_duration) ease;
      }
      :host([open]) .mask { opacity: 1; pointer-events: auto; }
      :host([mask="false"]) .mask { display: none; }
      .panel {
        position: absolute;
        display: flex;
        flex-direction: column;
        width: min(var(--hy-drawer-width, 378px), calc(100vw - 24px));
        height: 100%;
        max-width: 100vw;
        max-height: 100vh;
        overflow: hidden;
        pointer-events: auto;
        outline: none;
        color: inherit;
        background: var(--hy-drawer-bg-color, var(--hy-surface-elevated-color, #171e2a));
        box-shadow: 0 0 54px var(--hy-drawer-shadow-color, var(--hy-dialog-shadow-color, rgba(0, 0, 0, 0.42)));
        transition: transform var(--_duration) cubic-bezier(0.22, 1, 0.36, 1);
        box-sizing: border-box;
      }
      :host(:not([placement])) .panel, :host([placement="right"]) .panel {
        inset: 0 0 0 auto;
        border-left: 1px solid var(--hy-border-color, #303746);
        transform: translateX(100%);
      }
      :host([placement="left"]) .panel {
        inset: 0 auto 0 0;
        border-right: 1px solid var(--hy-border-color, #303746);
        transform: translateX(-100%);
      }
      :host([placement="top"]) .panel,
      :host([placement="bottom"]) .panel {
        width: 100%;
        height: min(var(--hy-drawer-height, 320px), calc(100vh - 24px));
      }
      :host([placement="top"]) .panel {
        inset: 0 0 auto;
        border-bottom: 1px solid var(--hy-border-color, #303746);
        transform: translateY(-100%);
      }
      :host([placement="bottom"]) .panel {
        inset: auto 0 0;
        border-top: 1px solid var(--hy-border-color, #303746);
        transform: translateY(100%);
      }
      :host([open]) .panel { transform: translate(0); }
      .header {
        display: flex;
        flex: 0 0 auto;
        align-items: center;
        min-height: 52px;
        padding: 0 var(--hy-space-6, 12px) 0 calc(var(--hy-space-8, 16px) + 2px);
        border-bottom: 1px solid var(--hy-border-color, #303746);
      }
      h2 {
        flex: 1;
        min-width: 0;
        margin: 0;
        overflow: hidden;
        font-size: var(--hy-font-size-md, 14px);
        font-weight: calc(var(--hy-font-weight-semibold, 600) + 50);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .close {
        display: grid;
        width: 30px;
        height: 30px;
        padding: 0;
        border: 0;
        border-radius: calc(var(--hy-radius-sm, 4px) + 1px);
        place-items: center;
        color: var(--hy-secondary-text-color, #8b99ad);
        background: transparent;
        cursor: pointer;
        font: var(--hy-font-size-xl, 20px)/var(--hy-line-height-tight, 1) var(--hy-font-family, system-ui, sans-serif);
      }
      .close:hover { color: inherit; background: var(--hy-hover-bg-color, #242d3b); }
      .close:focus-visible, .panel:focus-visible {
        outline: 2px solid var(--hy-focus-border-color, #79a8ff);
        outline-offset: -2px;
      }
      .body {
        flex: 1 1 auto;
        min-height: 0;
        overflow: auto;
        padding: var(--hy-drawer-body-padding, calc(var(--hy-space-8, 16px) + 2px));
        color: var(--hy-secondary-text-color, #a8b4c5);
      }
      .footer {
        display: flex;
        flex: 0 0 auto;
        justify-content: flex-end;
        gap: var(--hy-space-4, 8px);
        min-height: 56px;
        padding: var(--hy-space-5, 10px) var(--hy-space-8, 16px);
        border-top: 1px solid var(--hy-border-color, #303746);
        background: var(--hy-drawer-footer-bg-color, var(--hy-dialog-footer-bg-color, rgba(9, 13, 19, 0.22)));
        box-sizing: border-box;
      }
      .footer[hidden] { display: none; }
      slot[name="footer"]::slotted(*) { margin: 0; }
      @media (prefers-reduced-motion: reduce) {
        :host { --_duration: 1ms; }
      }
    `;

/** Sliding dialog surface with optional mask and hidden-content unmounting. */
export class HYDrawer extends HTMLElement {
  private readonly _panel = document.createElement('section');
  private readonly _title = document.createElement('h2');
  private readonly _closeButton = document.createElement('button');
  private readonly _footer = document.createElement('footer');
  private readonly _footerSlot = document.createElement('slot');
  private readonly _detachedContent = document.createDocumentFragment();
  private _documentListenerAbort: AbortController | null = null;
  private _destroyTimer: number | null = null;
  private _returnFocus: HTMLElement | null = null;
  private _closeReason: HYDrawerCloseDetail['reason'] = 'programmatic';
  private _wasOpen = false;

  static get observedAttributes(): string[] {
    return ['open', 'heading', 'placement', 'mask', 'destroy-on-hidden'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = DRAWER_STYLES;

    const container = document.createElement('div');
    container.className = 'root';
    const mask = document.createElement('div');
    mask.className = 'mask';
    mask.part.add('mask');
    mask.setAttribute('aria-hidden', 'true');

    this._panel.className = 'panel';
    this._panel.part.add('panel');
    this._panel.setAttribute('role', 'dialog');
    this._panel.setAttribute('aria-labelledby', 'drawer-title');
    this._panel.setAttribute('aria-hidden', 'true');
    this._panel.tabIndex = -1;

    const header = document.createElement('header');
    header.className = 'header';
    header.part.add('header');
    this._title.id = 'drawer-title';
    this._closeButton.className = 'close';
    this._closeButton.part.add('close-button');
    this._closeButton.type = 'button';
    this._closeButton.setAttribute('aria-label', 'Close drawer');
    this._closeButton.textContent = '×';
    header.append(this._title, this._closeButton);

    const body = document.createElement('div');
    body.className = 'body';
    body.part.add('body');
    body.append(document.createElement('slot'));
    this._footer.className = 'footer';
    this._footer.part.add('footer');
    this._footerSlot.name = 'footer';
    this._footer.append(this._footerSlot);
    this._panel.append(header, body, this._footer);
    container.append(mask, this._panel);
    root.append(style, container);

    mask.addEventListener('click', () => this.close('mask'));
    this._closeButton.addEventListener('click', () => this.close('action'));
    this._footerSlot.addEventListener('slotchange', () => this._syncFooter());
  }

  connectedCallback(): void {
    this._syncPlacement();
    this._syncHeading();
    this._syncFooter();
    this._syncOpen();
  }

  disconnectedCallback(): void {
    this._cancelClose();
    const wasTop = this._detachDocumentListener();
    if (wasTop) this._restoreStackFocus(this._returnFocus);
    this._cancelContentDestroy();
    this._returnFocus = null;
    this._wasOpen = false;
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null): void {
    if (name === 'heading') this._syncHeading();
    if (name === 'placement') this._syncPlacement();
    if (name === 'mask') { this._syncPanelSemantics(); this._syncStack(); }
    if (name === 'open' && (previous === null) !== (next === null)) {
      this._cancelClose();
      if (this.isConnected) this._syncOpen();
    }
    if (name === 'destroy-on-hidden' && this.isConnected && !this.open) {
      if (this.destroyOnHidden) this._scheduleContentDestroy(0);
      else this._restoreContent();
    }
  }

  get open(): boolean { return this.hasAttribute('open'); }
  set open(value: boolean) { this.toggleAttribute('open', Boolean(value)); }

  get heading(): string { return this.getAttribute('heading') ?? ''; }
  set heading(value: string) { this.setAttribute('heading', String(value)); }

  get placement(): HYDrawerPlacement {
    const value = this.getAttribute('placement');
    return value === 'top' || value === 'bottom' || value === 'left' ? value : 'right';
  }
  set placement(value: HYDrawerPlacement) {
    this.setAttribute('placement', value === 'top' || value === 'bottom' || value === 'left' ? value : 'right');
  }

  /** The mask defaults to true; use mask="false" or set the property to false to disable it. */
  get mask(): boolean { return this.getAttribute('mask') !== 'false'; }
  set mask(value: boolean) { this.setAttribute('mask', String(Boolean(value))); }

  get destroyOnHidden(): boolean { return this.hasAttribute('destroy-on-hidden'); }
  set destroyOnHidden(value: boolean) { this.toggleAttribute('destroy-on-hidden', Boolean(value)); }

  show(): void {
    if (this.open) return;
    this._closeReason = 'programmatic';
    this.open = true;
  }

  private _beforeClose: HYDrawerBeforeClose | null = null;
  private _closeRequest: AbortController | null = null;

  get beforeClose(): HYDrawerBeforeClose | null { return this._beforeClose; }
  set beforeClose(value: HYDrawerBeforeClose | null) {
    this._cancelClose();
    this._beforeClose = value;
  }

  close(reason: HYDrawerCloseDetail['reason'] = 'programmatic'): void {
    if (!this.open || this._closeRequest) return;
    if (!this._beforeClose) { this._finishClose(reason); return; }
    const request = new AbortController();
    this._closeRequest = request;
    this._panel.setAttribute('aria-busy', 'true');
    const finish = (approved: boolean | void): void => {
      if (this._closeRequest !== request) return;
      this._closeRequest = null;
      this._panel.removeAttribute('aria-busy');
      if (approved !== false) this._finishClose(reason);
    };
    const fail = (error: unknown): void => {
      if (this._closeRequest !== request) return;
      finish(false);
      this.dispatchEvent(new CustomEvent('drawer-close-error', { detail: { reason, error }, bubbles: true, composed: true }));
    };
    try {
      const result = this._beforeClose(reason, request.signal);
      if (typeof result === 'object') void Promise.resolve(result).then(finish, fail);
      else finish(result);
    } catch (error) { fail(error); }
  }

  private _cancelClose(): void {
    const request = this._closeRequest;
    this._closeRequest = null;
    this._panel.removeAttribute('aria-busy');
    request?.abort();
  }

  private _finishClose(reason: HYDrawerCloseDetail['reason']): void {
    this._closeReason = reason;
    this.open = false;
  }

  private _syncHeading(): void {
    this._title.textContent = this.heading || 'Drawer';
  }

  private _syncPlacement(): void {
    const value = this.getAttribute('placement');
    if (value !== null && value !== 'top' && value !== 'right' && value !== 'bottom' && value !== 'left') {
      this.setAttribute('placement', 'right');
    }
  }

  private _syncFooter(): void {
    this._footer.hidden = this._footerSlot.assignedElements().length === 0;
  }

  private _syncPanelSemantics(): void {
    if (this.open && this.mask) this._panel.setAttribute('aria-modal', 'true');
    else this._panel.removeAttribute('aria-modal');
  }

  private _syncOpen(): void {
    if (this.open) {
      this._cancelContentDestroy();
      this._restoreContent();
      this._returnFocus ??= focusedElement(this.ownerDocument);
      this._panel.setAttribute('aria-hidden', 'false');
      this._syncPanelSemantics();
      this._attachDocumentListener();
      this._wasOpen = true;
      queueMicrotask(() => {
        if (this.open && this.isConnected && openDrawers.get(this.ownerDocument)?.at(-1) === this) this._closeButton.focus();
      });
      return;
    }

    this._panel.setAttribute('aria-hidden', 'true');
    this._syncPanelSemantics();
    const wasTop = this._detachDocumentListener();
    this._scheduleContentDestroy(this._wasOpen ? CONTENT_DESTROY_DELAY : 0);
    if (!this._wasOpen) return;

    this._wasOpen = false;
    const reason = this._closeReason;
    const opener = this._returnFocus;
    this._returnFocus = null;
    this._closeReason = 'programmatic';
    this.dispatchEvent(new CustomEvent<HYDrawerCloseDetail>('drawer-close', {
      detail: { reason },
      bubbles: true,
      composed: true,
    }));
    if (wasTop && !this.open) this._restoreStackFocus(opener);
  }

  private _attachDocumentListener(): void {
    if (this._documentListenerAbort) return;
    const document = this.ownerDocument;
    const stack = openDrawers.get(document) ?? [];
    stack.push(this);
    openDrawers.set(document, stack);
    this._syncStack();
    this._documentListenerAbort = new AbortController();
    document.addEventListener('keydown', this._onDocumentKeyDown, {
      signal: this._documentListenerAbort.signal,
    });
  }

  private _detachDocumentListener(): boolean {
    this._documentListenerAbort?.abort();
    this._documentListenerAbort = null;
    const stack = openDrawers.get(this.ownerDocument);
    const index = stack?.indexOf(this) ?? -1;
    if (!stack || index < 0) return false;
    const wasTop = index === stack.length - 1;
    stack.splice(index, 1);
    for (const drawer of stack) {
      if (containsComposed(this._panel, drawer._returnFocus)) drawer._returnFocus = this._returnFocus;
    }
    this.style.removeProperty('--_drawer-stack-z');
    this._panel.inert = false;
    this._syncStack();
    return wasTop;
  }

  private _syncStack(): void {
    const stack = openDrawers.get(this.ownerDocument) ?? [];
    if (!stack.length) return;
    for (const drawer of stack) drawer.style.removeProperty('--_drawer-stack-z');
    const base = stack.length > 1 ? Math.max(...stack.map(drawer => Number(getComputedStyle(drawer).zIndex) || 0)) : 0;
    for (const [index, drawer] of stack.entries()) {
      if (stack.length > 1) drawer.style.setProperty('--_drawer-stack-z', String(base + index));
      drawer._panel.inert = stack.slice(index + 1).some(upper => upper.mask && !containsComposed(drawer._panel, upper));
    }
  }

  private _restoreStackFocus(opener: HTMLElement | null): void {
    const top = openDrawers.get(this.ownerDocument)?.at(-1);
    const active = focusedElement(this.ownerDocument);
    if (top && containsComposed(top._panel, active)) return;
    if (active && active !== this.ownerDocument.body && !containsComposed(this._panel, active)) return;
    if (top && (top.mask || !opener?.isConnected)) {
      (opener?.isConnected && containsComposed(top._panel, opener) ? opener : top._closeButton).focus();
    } else if (opener?.isConnected) opener.focus();
  }

  private _onDocumentKeyDown = (event: KeyboardEvent): void => {
    if (!this.open || event.defaultPrevented || openDrawers.get(this.ownerDocument)?.at(-1) !== this) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close('escape');
      return;
    }
    if (event.key !== 'Tab' || !this.mask) return;

    const focusable = focusableElements(this._panel);
    if (focusable.length === 0) {
      event.preventDefault();
      this._panel.focus();
      return;
    }
    const active = focusedElement(this.ownerDocument);
    const index = active ? focusable.indexOf(active) : -1;
    // Handle the same Tab order on platforms with different native button tab preferences.
    event.preventDefault();
    if (event.shiftKey && index <= 0) {
      focusable[focusable.length - 1]?.focus();
    } else focusable[(index + (event.shiftKey ? -1 : 1)) % focusable.length]?.focus();
  };

  private _scheduleContentDestroy(delay: number): void {
    this._cancelContentDestroy();
    if (!this.destroyOnHidden || this.open) return;
    this._destroyTimer = window.setTimeout(() => {
      this._destroyTimer = null;
      if (!this.open && this.destroyOnHidden) this._detachedContent.append(...Array.from(this.childNodes));
    }, delay);
  }

  private _cancelContentDestroy(): void {
    if (this._destroyTimer === null) return;
    window.clearTimeout(this._destroyTimer);
    this._destroyTimer = null;
  }

  private _restoreContent(): void {
    if (!this._detachedContent.hasChildNodes()) return;
    this.insertBefore(this._detachedContent, this.firstChild);
    this._syncFooter();
  }
}

export function defineDrawerComponents(): void {
  if (!customElements.get('hy-drawer')) customElements.define('hy-drawer', HYDrawer);
}
