import { hyText, watchLocale } from './locale.js';
import { focusableElements, focusedElement } from './focus.js';
import { dragTargetAllowed, HYPointerDrag } from './pointer-drag.js';
import { finiteNumber } from './numbers.js';
import { enterModal } from './modal-stack.js';
export { topModal } from './modal-stack.js';
export type HYModalCloseReason = 'ok' | 'cancel' | 'close-button' | 'mask' | 'escape' | 'drag' | 'popstate' | 'programmatic';
export interface HYModalActionDetail { readonly reason: Exclude<HYModalCloseReason, 'programmatic'>; }
export interface HYModalCloseDetail { readonly reason: HYModalCloseReason | string; }

/** A native modal with default actions, async confirmation support and slotted content. */
export class HYModal extends HTMLElement {
  private readonly _dialog = document.createElement('dialog');
  private readonly _headingSlot = document.createElement('slot');
  private readonly _titleText = document.createElement('span');
  private readonly _closeButton = document.createElement('button');
  private readonly _footer = document.createElement('footer');
  private readonly _cancelButton = document.createElement('button');
  private readonly _okButton = document.createElement('button');
  private readonly _okLabel = document.createElement('span');
  private readonly _spinner = document.createElement('span');
  private readonly _detachedContent = document.createDocumentFragment();
  private readonly _contentObserver = new MutationObserver(() => {
    if (this.isConnected && !this._shown && this.destroyOnHidden) this._stashContent();
  });
  private _returnFocus: HTMLElement | null = null;
  private _shown = false;
  private _leaveModal: (() => void) | undefined;
  private _session = 0;
  private _closeReason: HYModalCloseDetail['reason'] = 'programmatic';
  private _closeAnimation: Animation | undefined;
  private _closeTimer: ReturnType<typeof setTimeout> | undefined;
  private _pointerDownOutside = false;
  private readonly _drag = new HYPointerDrag();
  private _dragX = 0;
  private _dragY = 0;

  static get observedAttributes(): string[] {
    return ['open', 'heading', 'width', 'centered', 'closable', 'mask-closable', 'keyboard', 'confirm-loading', 'confirm-disabled', 'ok-text', 'cancel-text', 'show-footer', 'controlled', 'destroy-on-hidden', 'aria-label', 'draggable', 'height', 'max-width', 'max-height'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { color: var(--hy-text-color, #eef0ff); font: calc(var(--hy-font-size-sm, 12px) + 1px)/var(--hy-line-height-relaxed, 1.5) var(--hy-font-family, system-ui, sans-serif); }
      dialog { box-sizing: border-box; flex-direction: column; width: min(var(--_hy-modal-width, var(--hy-modal-width, 520px)), calc(100vw - 32px)); max-width: calc(100vw - 32px); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); margin: auto; padding: 0; overflow: hidden; border: 1px solid var(--hy-border-color, #343765); border-radius: var(--hy-modal-radius, var(--hy-radius-xl, 12px)); color: inherit; background: var(--hy-modal-bg-color, var(--hy-surface-elevated-color, #181a40)); box-shadow: 0 24px 80px var(--hy-modal-shadow-color, var(--hy-dialog-shadow-color, rgba(0,0,0,.45))); }
      dialog:not([open]), [hidden] { display: none !important; }
      dialog[open] { display: flex; animation: hy-modal-enter var(--hy-modal-duration, 160ms) ease-out; }
      dialog::backdrop { background: var(--hy-modal-mask-color, var(--hy-dialog-backdrop-color, rgba(3,7,12,.66))); backdrop-filter: blur(var(--hy-modal-mask-blur, 2px)); }
      :host([centered="false"]) dialog { margin: min(var(--hy-space-32, 64px), 10vh) auto auto; max-height: calc(100vh - 96px); max-height: calc(100dvh - 96px); }
      .header { display: flex; flex: 0 0 auto; align-items: center; gap: var(--hy-space-6, 12px); min-height: 56px; padding: var(--hy-space-6, 12px) var(--hy-space-8, 16px) var(--hy-space-6, 12px) var(--hy-space-10, 20px); box-sizing: border-box; border-bottom: 1px solid var(--hy-border-color, #343765); }
      :host([draggable]:not([draggable="false"])) .header { cursor: move; touch-action: none; user-select: none; }
      dialog { translate: var(--_modal-x, 0px) var(--_modal-y, 0px); z-index: var(--hy-popup-z-index, auto); }
      h2 { flex: 1; min-width: 0; margin: 0; font-size: var(--hy-font-size-lg, 16px); font-weight: calc(var(--hy-font-weight-semibold, 600) + 50); overflow-wrap: anywhere; }
      .body { flex: 1 1 auto; min-height: 0; padding: var(--hy-modal-body-padding, var(--hy-space-10, 20px)); overflow: auto; color: var(--hy-secondary-text-color, #a9add4); }
      .footer { flex: 0 0 auto; padding: var(--hy-space-6, 12px) var(--hy-space-10, 20px); border-top: 1px solid var(--hy-border-color, #343765); background: var(--hy-modal-footer-bg-color, var(--hy-surface-color, #10132f)); }
      .actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--hy-space-4, 8px); }
      button { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: var(--hy-space-4, 8px); min-height: 32px; padding: var(--hy-space-3, 6px) var(--hy-space-7, 14px); border: 1px solid var(--hy-border-strong-color, #484b84); border-radius: var(--hy-modal-button-radius, var(--hy-radius-md, 6px)); color: var(--hy-text-color, #eef0ff); background: var(--hy-surface-elevated-color, #181a40); font: inherit; cursor: pointer; }
      button:hover:not(:disabled) { background: var(--hy-hover-bg-color, #242752); }
      button:disabled { opacity: .5; cursor: default; }
      button:focus-visible, dialog:focus-visible { outline: 2px solid var(--hy-focus-border-color, #9c8fff); outline-offset: -3px; }
      .close { flex: 0 0 auto; width: 30px; height: 30px; min-height: 0; padding: 0; border: 0; background: transparent; color: var(--hy-secondary-text-color, #a9add4); font-size: calc(var(--hy-font-size-xl, 20px) + 2px); }
      .ok { border-color: transparent; color: var(--hy-selected-text-color, #fff); background: var(--hy-accent-strong-color, #554cc6); }
      .ok:hover:not(:disabled) { background: var(--hy-accent-color, #8177f2); }
      .spinner { width: 12px; height: 12px; border: 2px solid currentColor; border-inline-end-color: transparent; border-radius: 50%; animation: hy-modal-spin .7s linear infinite; }
      ::slotted([slot="footer"]) { margin: 0; }
      @keyframes hy-modal-enter { from { opacity: 0; transform: translateY(8px) scale(.98); } to { opacity: 1; transform: none; } }
      @keyframes hy-modal-spin { to { transform: rotate(360deg); } }
      @media (prefers-reduced-motion: reduce) { dialog[open], .spinner { animation: none; } }
    `;
    this._dialog.part.add('panel'); this._dialog.tabIndex = -1; this._dialog.setAttribute('aria-modal', 'true');
    const header = document.createElement('header'); header.className = 'header'; header.part.add('header');
    const title = document.createElement('h2'); title.id = 'modal-heading'; title.part.add('heading');
    this._headingSlot.name = 'heading'; this._headingSlot.append(this._titleText); title.append(this._headingSlot);
    this._closeButton.className = 'close'; this._closeButton.type = 'button'; this._closeButton.part.add('close-button'); this._closeButton.setAttribute('aria-label', hyText(this, 'Close modal')); this._closeButton.textContent = '×';
    header.append(title, this._closeButton);
    const body = document.createElement('div'); body.className = 'body'; body.part.add('body'); body.append(document.createElement('slot'));
    this._footer.className = 'footer'; this._footer.part.add('footer');
    const footerSlot = document.createElement('slot'); footerSlot.name = 'footer';
    const actions = document.createElement('div'); actions.className = 'actions'; actions.part.add('actions');
    this._cancelButton.type = this._okButton.type = 'button';
    this._cancelButton.part.add('cancel-button'); this._okButton.part.add('ok-button'); this._okButton.className = 'ok';
    this._spinner.className = 'spinner'; this._spinner.part.add('spinner'); this._spinner.setAttribute('aria-hidden', 'true');
    this._okButton.append(this._spinner, this._okLabel); actions.append(this._cancelButton, this._okButton); footerSlot.append(actions); this._footer.append(footerSlot);
    this._dialog.append(header, body, this._footer); root.append(style, this._dialog);
    header.addEventListener('dragstart', event => { if (this.draggable) event.preventDefault(); });
    header.addEventListener('pointerdown', event => {
      if (!this.draggable || !this._shown || !dragTargetAllowed(event, header)) return;
      const x = this._dragX; const y = this._dragY;
      this._drag.start(event, header, {
        start: () => this._shown && this.draggable,
        move: move => this._moveTo(x + move.clientX - event.clientX, y + move.clientY - event.clientY),
        end: (_event, cancelled) => { if (cancelled) this._moveTo(x, y); },
      }, 3);
    });
    header.addEventListener('keydown', event => {
      if (!this.draggable || event.target !== header || !event.key.startsWith('Arrow')) return;
      event.preventDefault();
      const step = event.shiftKey ? 24 : 8;
      this._moveTo(this._dragX + (event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0),
        this._dragY + (event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0));
    });
    this._closeButton.addEventListener('click', () => this._requestAction('close-button'));
    this._cancelButton.addEventListener('click', () => this._requestAction('cancel'));
    this._okButton.addEventListener('click', () => this._requestAction('ok'));
    this._dialog.addEventListener('cancel', event => { event.preventDefault(); if (this.keyboard) this._requestAction('escape'); });
    this._dialog.addEventListener('keydown', event => {
      if (event.defaultPrevented) return;
      if (!this._modalSession) {
        if (event.key === 'Escape' && this.keyboard && event.composedPath().find(node => node instanceof HTMLDialogElement) === this._dialog) {
          event.preventDefault(); this._requestAction('escape');
        }
        return;
      }
      if (event.key !== 'Tab' || event.composedPath().find(node => node instanceof HTMLDialogElement) !== this._dialog) return;
      const elements = focusableElements(this._dialog); const active = focusedElement(this.ownerDocument);
      const first = elements[0]; const last = elements.at(-1);
      if (!first || !active || !elements.includes(active) || (event.shiftKey ? active === first : active === last)) {
        event.preventDefault(); (event.shiftKey ? last ?? this._dialog : first ?? this._dialog).focus();
      }
    });
    this._dialog.addEventListener('pointerdown', event => { this._pointerDownOutside = event.target === this._dialog && this._outside(event); });
    this._dialog.addEventListener('pointercancel', () => { this._pointerDownOutside = false; });
    this._dialog.addEventListener('click', event => {
      const outside = this._pointerDownOutside && event.target === this._dialog && this._outside(event); this._pointerDownOutside = false;
      if (outside && this.maskClosable) this._requestAction('mask');
    });
    this._dialog.addEventListener('close', () => {
      // Native close is queued; an old event must not close a newly opened session.
      if (!this.isConnected || this._dialog.open || !this._shown) return;
      this._finalizeClose(this._dialog.returnValue || this._closeReason);
    });
  }

  protected get _modalPresentation(): boolean { return true; }
  private _modalSession = true;

  private _stopLocale: (() => void) | null = null;
  connectedCallback(): void {
    this._stopLocale?.();
    this._stopLocale = watchLocale(this, () => this._syncView());
    this._contentObserver.observe(this, { childList: true });
    this.ownerDocument.defaultView?.addEventListener('resize', this._reposition);
    this._syncView(); this._syncOpen();
    if (!this._shown && this.destroyOnHidden) this._stashContent();
  }

  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null;
    this._drag.cancel();
    this._cancelCloseAnimation();
    this.ownerDocument.defaultView?.removeEventListener('resize', this._reposition);
    this._contentObserver.disconnect(); this._shown = false; this._session++; this._pointerDownOutside = false;
    if (this._dialog.open) this._dialog.close();
    this._unlockScroll();
    if (this._modalSession) this._restoreFocus(); else this._returnFocus = null;
  }

  attributeChangedCallback(name: string, oldValue: string | null, value: string | null): void {
    if (oldValue === value || !this.isConnected) return;
    this._syncView();
    if (name === 'open' || this._modalPresentation !== this._modalSession) this._syncOpen();
    if (name === 'destroy-on-hidden' && !this._shown) {
      if (this.destroyOnHidden) this._stashContent(); else this._restoreContent();
    }
  }

  get open(): boolean { return this.hasAttribute('open'); }
  set open(value: boolean) { this.toggleAttribute('open', Boolean(value)); }
  get heading(): string { return this.getAttribute('heading') ?? ''; }
  set heading(value: string) { this.setAttribute('heading', value); }
  get width(): number { const number = Number(this.getAttribute('width') ?? 520); return Number.isFinite(number) ? Math.max(240, Math.min(2000, number)) : 520; }
  set width(value: number) { this.setAttribute('width', String(Number.isFinite(value) ? Math.max(240, Math.min(2000, value)) : 520)); }
  override get draggable(): boolean { return this.hasAttribute('draggable') && this.getAttribute('draggable') !== 'false'; }
  override set draggable(value: boolean) { this.toggleAttribute('draggable', value); }
  get height(): number { return Math.max(0, finiteNumber(this.getAttribute('height'), 0)); }
  set height(value: number) { this.setAttribute('height', String(value)); }
  get maxWidth(): number { return Math.max(0, finiteNumber(this.getAttribute('max-width'), 0)); }
  set maxWidth(value: number) { this.setAttribute('max-width', String(value)); }
  get maxHeight(): number { return Math.max(0, finiteNumber(this.getAttribute('max-height'), 0)); }
  set maxHeight(value: number) { this.setAttribute('max-height', String(value)); }
  resetPosition(): void { this._drag.cancel(); this._moveTo(0, 0); }
  private _reposition = (): void => { if (this._shown && (this._dragX || this._dragY)) this._moveTo(this._dragX, this._dragY); };

  private _moveTo(x: number, y: number): void {
    const view = this.ownerDocument.defaultView;
    if (!view) return;
    const box = this._dialog.getBoundingClientRect();
    const left = box.left - this._dragX;
    const top = box.top - this._dragY;
    this._dragX = this._shown ? Math.max(8 - left, Math.min(x, view.innerWidth - 8 - left - box.width)) : 0;
    this._dragY = this._shown ? Math.max(8 - top, Math.min(y, view.innerHeight - 8 - top - box.height)) : 0;
    this._dialog.style.setProperty('--_modal-x', `${this._dragX}px`);
    this._dialog.style.setProperty('--_modal-y', `${this._dragY}px`);
  }
  get centered(): boolean { return this.getAttribute('centered') !== 'false'; }
  set centered(value: boolean) { this.setAttribute('centered', String(Boolean(value))); }
  get closable(): boolean { return this.getAttribute('closable') !== 'false'; }
  set closable(value: boolean) { this.setAttribute('closable', String(Boolean(value))); }
  get maskClosable(): boolean { return this.getAttribute('mask-closable') !== 'false'; }
  set maskClosable(value: boolean) { this.setAttribute('mask-closable', String(Boolean(value))); }
  get keyboard(): boolean { return this.getAttribute('keyboard') !== 'false'; }
  set keyboard(value: boolean) { this.setAttribute('keyboard', String(Boolean(value))); }
  get confirmLoading(): boolean { return this.hasAttribute('confirm-loading') && this.getAttribute('confirm-loading') !== 'false'; }
  set confirmLoading(value: boolean) { if (value) this.setAttribute('confirm-loading', ''); else this.removeAttribute('confirm-loading'); }
  get confirmDisabled(): boolean { return this.hasAttribute('confirm-disabled') && this.getAttribute('confirm-disabled') !== 'false'; }
  set confirmDisabled(value: boolean) { if (value) this.setAttribute('confirm-disabled', ''); else this.removeAttribute('confirm-disabled'); }
  get okText(): string { return this.getAttribute('ok-text') ?? hyText(this, 'OK'); }
  set okText(value: string) { this.setAttribute('ok-text', value); }
  get cancelText(): string { return this.getAttribute('cancel-text') ?? hyText(this, 'Cancel'); }
  set cancelText(value: string) { this.setAttribute('cancel-text', value); }
  get showFooter(): boolean { return this.getAttribute('show-footer') !== 'false'; }
  set showFooter(value: boolean) { this.setAttribute('show-footer', String(Boolean(value))); }
  get controlled(): boolean { return this.hasAttribute('controlled'); }
  set controlled(value: boolean) { this.toggleAttribute('controlled', Boolean(value)); }
  get destroyOnHidden(): boolean { return this.hasAttribute('destroy-on-hidden'); }
  set destroyOnHidden(value: boolean) { this.toggleAttribute('destroy-on-hidden', Boolean(value)); }

  showModal(): void { this.open = true; if (this.isConnected) this._syncOpen(); }
  close(reason: HYModalCloseDetail['reason'] = 'programmatic'): void {
    if (this._closeAnimation) return;
    this._closeReason = reason;
    this.open = false;
    if (this.isConnected) this._syncOpen();
  }

  private _syncView(): void {
    this._closeButton.setAttribute('aria-label', hyText(this, 'Close modal'));
    this._titleText.textContent = this.heading || hyText(this, 'Modal');
    const label = this.getAttribute('aria-label');
    if (label) { this._dialog.setAttribute('aria-label', label); this._dialog.removeAttribute('aria-labelledby'); }
    else { this._dialog.removeAttribute('aria-label'); this._dialog.setAttribute('aria-labelledby', 'modal-heading'); }
    if (this.hasAttribute('width')) this._dialog.style.setProperty('--_hy-modal-width', `${this.width}px`); else this._dialog.style.removeProperty('--_hy-modal-width');
    this._dialog.style.maxWidth = this.maxWidth ? `min(${this.maxWidth}px, calc(100vw - 32px))` : '';
    this._syncPanelHeight(this._dialog);
    const header = this._dialog.querySelector('header')!;
    if (this.draggable) header.tabIndex = 0;
    else { header.removeAttribute('tabindex'); this._drag.cancel(); if (this._dragX || this._dragY) this._moveTo(0, 0); }
    if (this._shown && (this._dragX || this._dragY)) this._moveTo(this._dragX, this._dragY);
    this._closeButton.hidden = !this.closable; this._closeButton.disabled = this.confirmLoading;
    this._footer.hidden = !this.showFooter;
    this._cancelButton.textContent = this.cancelText; this._okLabel.textContent = this.okText;
    this._okButton.disabled = this.confirmLoading || this.confirmDisabled; this._cancelButton.disabled = this.confirmLoading;
    this._okButton.setAttribute('aria-busy', String(this.confirmLoading)); this._dialog.setAttribute('aria-busy', String(this.confirmLoading));
    this._spinner.hidden = !this.confirmLoading;
  }

  protected _syncPanelHeight(dialog: HTMLDialogElement): void {
    dialog.style.height = this.height ? `${this.height}px` : '';
    dialog.style.maxHeight = this.maxHeight ? `min(${this.maxHeight}px, calc(100dvh - 32px))` : '';
  }

  protected _animateClose(_dialog: HTMLDialogElement): Animation | undefined { return undefined; }

  private _cancelCloseAnimation(): void {
    const animation = this._closeAnimation;
    clearTimeout(this._closeTimer);
    this._closeTimer = undefined;
    this._closeAnimation = undefined;
    animation?.cancel();
  }

  private _syncOpen(): void {
    if (this.open && this._closeAnimation) {
      this._session++;
      this._closeReason = 'programmatic';
      this._cancelCloseAnimation();
    }
    if (this.open && this._shown && this._modalPresentation !== this._modalSession) {
      if (!this._modalSession) this._returnFocus = focusedElement(this.ownerDocument);
      this._dialog.close(); this._unlockScroll();
      this._showDialog();
    }
    if (this.open && !this._shown) {
      this._restoreContent(); this._syncView();
      this._returnFocus = focusedElement(this.ownerDocument);
      this._dialog.returnValue = ''; this._shown = true; const session = ++this._session; this._closeReason = 'programmatic';
      this._showDialog();
      if (this._shown && session === this._session) this.dispatchEvent(new CustomEvent('modal-open', { bubbles: true, composed: true }));
    } else if (!this.open && this._shown && !this._closeAnimation) {
      const animation = this._dialog.open ? this._animateClose(this._dialog) : undefined;
      if (!animation) { this._completeClose(); return; }
      this._closeAnimation = animation;
      const finish = () => { if (this._closeAnimation === animation) this._completeClose(); };
      // A throttled animation timeline can defer finished and strand modal focus.
      const end = animation.effect?.getComputedTiming().endTime;
      if (typeof end === 'number' && Number.isFinite(end)) this._closeTimer = setTimeout(finish, end + 150);
      void animation.finished.then(finish, finish);
    }
  }

  private _showDialog(): void {
    this._modalSession = this._modalPresentation;
    this._dialog.setAttribute('aria-modal', String(this._modalSession));
    if (!this._modalSession) {
      this._dialog.setAttribute('open', '');
      return;
    }
    this._leaveModal ??= enterModal(this);
    try { this._dialog.showModal(); }
    catch (error) { this._shown = false; this._unlockScroll(); throw error; }
  }

  private _completeClose(): void {
    const reason = this._closeReason; const session = this._session; this._shown = false;
    if (this._dialog.open) this._dialog.close();
    if (session === this._session) this._finalizeClose(reason);
    else this.dispatchEvent(new CustomEvent<HYModalCloseDetail>('modal-close', { detail: { reason }, bubbles: true, composed: true }));
  }

  private _finalizeClose(reason: HYModalCloseDetail['reason']): void {
    this._cancelCloseAnimation();
    this._shown = false; this._closeReason = 'programmatic'; this._pointerDownOutside = false;
    this.resetPosition();
    this.removeAttribute('open'); this._unlockScroll();
    if (this.destroyOnHidden) this._stashContent();
    if (this._modalSession) this._restoreFocus(); else this._returnFocus = null;
    this.dispatchEvent(new CustomEvent<HYModalCloseDetail>('modal-close', { detail: { reason }, bubbles: true, composed: true }));
  }

  protected _requestAction(reason: HYModalActionDetail['reason']): void {
    if (!this.open || !this._shown || this.confirmLoading || (reason === 'ok' && this.confirmDisabled)) return;
    const session = this._session;
    const accepted = this.dispatchEvent(new CustomEvent<HYModalActionDetail>(reason === 'ok' ? 'modal-ok' : 'modal-cancel', {
      detail: { reason }, bubbles: true, composed: true, cancelable: true,
    }));
    if (accepted && !this.controlled && !this.confirmLoading && this._shown && session === this._session) this.close(reason);
  }

  private _outside(event: MouseEvent): boolean {
    const rect = this._dialog.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  }

  private _stashContent(): void { if (this.childNodes.length) this._detachedContent.append(...this.childNodes); }
  private _restoreContent(): void { if (this._detachedContent.childNodes.length) this.prepend(this._detachedContent); }
  private _restoreFocus(): void {
    const element = this._returnFocus; this._returnFocus = null;
    if (element?.isConnected) element.focus({ preventScroll: true });
  }
  private _unlockScroll(): void {
    this._leaveModal?.();
    this._leaveModal = undefined;
  }
}
