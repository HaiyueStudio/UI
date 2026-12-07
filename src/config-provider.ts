import { hyLocale, inheritedMessages, setScopedMessages, watchLocale } from './internal/locale.js';
import { HYModal, type HYModalCloseDetail } from './internal/modal.js';
import { HYNotification } from './internal/notification.js';
import { HYToast } from './internal/toast.js';
import { finiteNumber } from './internal/numbers.js';
import { resolvePopupContainer, setPopupContainer, type HYPopupContainer } from './internal/popup-position.js';
export type { HYPopupContainer } from './internal/popup-position.js';

export type HYControlSize = 'small' | 'medium' | 'large';
export type HYDirection = 'ltr' | 'rtl' | 'auto';
export type HYLocaleMessages = Readonly<Record<string, string>>;
export type HYComponentTokens = Readonly<Record<`--hy-${string}`, string>>;
export interface HYConfirmOptions {
  readonly heading?: string;
  readonly content: string | Node;
  readonly okText?: string;
  readonly cancelText?: string;
  readonly maskClosable?: boolean;
  readonly signal?: AbortSignal;
}
export interface HYPromptOptions extends Omit<HYConfirmOptions, 'content'> {
  readonly content?: string | Node;
  readonly inputLabel?: string;
  readonly initialValue?: string;
  readonly placeholder?: string;
  readonly required?: boolean;
  readonly validate?: (value: string, signal: AbortSignal) => string | void | Promise<string | void>;
}
export type HYPromptResult = { readonly accepted: true; readonly value: string } | { readonly accepted: false };
export interface HYFeedback {
  readonly toast: HYToast;
  readonly notification: HYNotification;
  confirm(options: HYConfirmOptions): Promise<boolean>;
}
export interface HYScopedFeedback extends HYFeedback {
  prompt(options?: HYPromptOptions): Promise<HYPromptResult>;
}
const feedbackHosts = new WeakMap<HTMLElement, HYScopedFeedback>();

/** Resolve the nearest provider from a control, including controls in slots and shadow roots. */
export function getHYFeedback(origin: Node): HYScopedFeedback | undefined {
  for (let node: Node | null = origin; node;) {
    if (node instanceof HYConfigProvider) return node.feedback;
    if (node instanceof HTMLElement) {
      const feedback = feedbackHosts.get(node);
      if (feedback) return feedback;
    }
    node = (node instanceof Element ? node.assignedSlot : null) ?? node.parentNode
      ?? (node instanceof ShadowRoot ? node.host : null);
  }
  return undefined;
}

export class HYConfigProvider extends HTMLElement {
  static readonly observedAttributes = ['locale', 'popup-z-index', 'dir', 'size'];
  private _messages: HYLocaleMessages = {};
  private _tokens: HYComponentTokens = {};
  private _toast: HYToast | null = null;
  private _notification: HYNotification | null = null;
  private readonly _confirmations = new Set<() => void>();
  private readonly _feedbackHosts = new Map<HTMLElement, HTMLElement>();
  private _stopFeedbackLocale: (() => void) | null = null;
  private readonly _feedbackStyleObserver = new MutationObserver(() => {
    for (const host of this._feedbackHosts.values()) this._syncFeedbackHost(host);
  });
  private _previousPopupZIndex: string | null = null;
  private _popupContainer: HYPopupContainer = null;
  readonly feedback: HYScopedFeedback;

  constructor() {
    super();
    const style = document.createElement('style');
    style.textContent = `
      :host { display: contents; }
      :host([hidden]) { display: none; }
      :host([size="small"]) { --hy-default-control-height: var(--hy-control-height-sm, 28px); }
      :host([size="medium"]) { --hy-default-control-height: var(--hy-control-height-md, 34px); }
      :host([size="large"]) { --hy-default-control-height: var(--hy-control-height-lg, 44px); }
    `;
    const root = this.attachShadow({ mode: 'open' });
    root.append(style, document.createElement('slot'));
    const provider = this;
    this.feedback = {
      get toast() {
        provider._toast ??= provider._feedbackElement('hy-toast', HYToast);
        const host = provider._feedbackHost();
        if (provider._toast.parentNode !== host) host.append(provider._toast);
        provider._pruneFeedbackHosts();
        return provider._toast;
      },
      get notification() {
        provider._notification ??= provider._feedbackElement('hy-notification', HYNotification);
        const host = provider._feedbackHost();
        if (provider._notification.parentNode !== host) host.append(provider._notification);
        provider._pruneFeedbackHosts();
        return provider._notification;
      },
      confirm: options => this._confirm(options),
      prompt: options => this._prompt(options ?? {}),
    };
  }

  connectedCallback(): void {
    if (this._toast) this._feedbackHost().append(this._toast);
    if (this._notification) this._feedbackHost().append(this._notification);
  }
  disconnectedCallback(): void {
    for (const cancel of [...this._confirmations]) cancel();
    for (const host of this._feedbackHosts.values()) host.remove();
    this._feedbackHosts.clear();
    this._feedbackStyleObserver.disconnect();
    this._stopFeedbackLocale?.(); this._stopFeedbackLocale = null;
  }

  private _pruneFeedbackHosts(includeEmpty = true): void {
    for (const [container, host] of this._feedbackHosts) {
      if (!host.isConnected || host.parentNode !== container || includeEmpty && !host.childNodes.length) {
        this._feedbackHosts.delete(container);
        feedbackHosts.delete(host);
        setPopupContainer(host, null);
        host.remove();
      }
    }
    if (!this._feedbackHosts.size) {
      this._feedbackStyleObserver.disconnect();
      this._stopFeedbackLocale?.(); this._stopFeedbackLocale = null;
    }
  }

  private _feedbackHost(): ShadowRoot | HTMLElement {
    this._pruneFeedbackHosts(false);
    const container = resolvePopupContainer(this);
    if (!container || !this.isConnected) return this.shadowRoot!;
    let host = this._feedbackHosts.get(container);
    if (!host) {
      host = this.ownerDocument.createElement('div');
      host.style.display = 'contents';
      this._feedbackHosts.set(container, host);
      this._stopFeedbackLocale ??= watchLocale(this, () => {
        for (const bridge of this._feedbackHosts.values()) this._syncFeedbackHost(bridge);
      });
      feedbackHosts.set(host, this.feedback);
      setPopupContainer(host, container);
      container.append(host);
      for (let node: Node | null = this; node; node = (node instanceof Element ? node.assignedSlot : null) ?? node.parentNode ?? (node instanceof ShadowRoot ? node.host : null)) {
        if (node instanceof Element) this._feedbackStyleObserver.observe(node, { attributes: true });
      }
    }
    this._syncFeedbackHost(host);
    return host;
  }
  private _syncFeedbackHost(host: HTMLElement): void {
    const style = this.ownerDocument.defaultView?.getComputedStyle(this);
    if (style) {
      const tokens = new Set([...Array.from(style), ...Array.from(host.style)].filter(name => name.startsWith('--hy-')));
      for (const name of tokens) host.style.setProperty(name, style.getPropertyValue(name));
    }
    host.dir = this.direction || style?.direction || '';
    const locale = hyLocale(this);
    if (locale) host.setAttribute('data-hy-locale', locale); else host.removeAttribute('data-hy-locale');
    setScopedMessages(host, inheritedMessages(this));
  }

  private _feedbackElement<T extends HTMLElement>(tag: string, constructor: new () => T): T {
    if (!customElements.get(tag)) customElements.define(tag, constructor);
    return this.ownerDocument.createElement(tag) as T;
  }

  private _confirm(options: HYConfirmOptions): Promise<boolean> {
    return this._openFeedback(options, options.content);
  }

  private async _prompt(options: HYPromptOptions): Promise<HYPromptResult> {
    if (!this.isConnected || options.signal?.aborted) return { accepted: false };
    const form = this.ownerDocument.createElement('form');
    const label = this.ownerDocument.createElement('label');
    const input = this.ownerDocument.createElement('input');
    const error = this.ownerDocument.createElement('div');
    form.noValidate = true;
    if (options.content !== undefined) form.append(options.content);
    label.textContent = options.inputLabel ?? 'Value'; label.style.display = 'grid';
    input.value = options.initialValue ?? ''; input.placeholder = options.placeholder ?? ''; input.required = options.required ?? false;
    error.setAttribute('role', 'alert');
    label.append(input); form.append(label, error);
    let value = input.value;
    const accepted = await this._openFeedback(options, form, (modal, signal) => {
      let pending: AbortController | null = null;
      const validate = async (): Promise<void> => {
        if (pending || signal.aborted) return;
        value = input.value;
        if (!input.checkValidity()) { error.textContent = input.validationMessage; input.focus(); return; }
        const request = new AbortController(); pending = request;
        modal.confirmDisabled = true; input.setAttribute('aria-busy', 'true');
        try {
          const result = await options.validate?.(value, request.signal);
          if (signal.aborted || request.signal.aborted || input.value !== value) return;
          if (result) { error.textContent = result; input.setAttribute('aria-invalid', 'true'); input.focus(); }
          else modal.close('ok');
        } catch (cause) {
          if (!request.signal.aborted) { error.textContent = cause instanceof Error ? cause.message : 'Validation failed'; input.setAttribute('aria-invalid', 'true'); }
        } finally {
          if (pending === request) { pending = null; modal.confirmDisabled = false; input.removeAttribute('aria-busy'); }
        }
      };
      const invalidate = () => { pending?.abort(); pending = null; modal.confirmDisabled = false; input.removeAttribute('aria-busy'); input.removeAttribute('aria-invalid'); error.textContent = ''; };
      signal.addEventListener('abort', () => pending?.abort(), { once: true });
      input.addEventListener('input', invalidate, { signal });
      modal.addEventListener('modal-ok', event => {
        if (event.composedPath()[0] !== modal) return;
        event.preventDefault(); void validate();
      }, { signal });
      form.addEventListener('submit', event => {
        if (event.target !== form) return;
        event.preventDefault(); event.stopPropagation(); void validate();
      }, { signal });
      return () => input.focus({ preventScroll: true });
    });
    return accepted ? { accepted: true, value } : { accepted: false };
  }

  private _openFeedback(options: Omit<HYConfirmOptions, 'content'>, content: string | Node, setup?: (modal: HYModal, signal: AbortSignal) => () => void): Promise<boolean> {
    if (!this.isConnected || options.signal?.aborted) return Promise.resolve(false);
    const host = this._feedbackHost();
    if (!this.isConnected || !host.isConnected || options.signal?.aborted) { this._pruneFeedbackHosts(); return Promise.resolve(false); }
    const modal = this._feedbackElement('hy-modal', HYModal);
    if (options.heading !== undefined) modal.heading = options.heading;
    if (options.okText !== undefined) modal.okText = options.okText;
    if (options.cancelText !== undefined) modal.cancelText = options.cancelText;
    modal.maskClosable = options.maskClosable ?? false;
    modal.append(content);
    if (!this.isConnected || !host.isConnected || options.signal?.aborted) { this._pruneFeedbackHosts(); return Promise.resolve(false); }
    return new Promise(resolve => {
      const listeners = new AbortController();
      const focus = setup?.(modal, listeners.signal);
      const outer = host instanceof HTMLElement ? host.parentNode : null;
      const observer = new MutationObserver(() => {
        if (!modal.isConnected || modal.parentNode !== host || outer && host.parentNode !== outer) cancel();
        else watchHost();
      });
      const watchHost = () => {
        observer.disconnect();
        for (let scope: Node | null = host; scope; scope = scope.parentNode ?? (scope instanceof ShadowRoot ? scope.host : null)) {
          observer.observe(scope, { childList: true });
        }
      };
      const finish = (accepted: boolean) => {
        if (listeners.signal.aborted) return;
        observer.disconnect();
        listeners.abort();
        this._confirmations.delete(cancel);
        modal.remove();
        this._pruneFeedbackHosts();
        resolve(accepted);
      };
      const cancel = () => {
        if (modal.open) modal.close();
        if (!listeners.signal.aborted) finish(false);
      };
      this._confirmations.add(cancel);
      options.signal?.addEventListener('abort', cancel, { once: true, signal: listeners.signal });
      modal.addEventListener('modal-close', event => {
        if (event.composedPath()[0] === modal) finish((event as CustomEvent<HYModalCloseDetail>).detail.reason === 'ok');
      }, { signal: listeners.signal });
      host.append(modal);
      if (!this.isConnected || !modal.isConnected || options.signal?.aborted) { cancel(); return; }
      watchHost();
      modal.showModal();
      focus?.();
    });
  }
  attributeChangedCallback(name: string): void {
    if (this.locale) this.setAttribute('data-hy-locale', this.locale);
    else this.removeAttribute('data-hy-locale');
    if (name === 'popup-z-index') this._syncPopupZIndex();
    for (const host of this._feedbackHosts.values()) this._syncFeedbackHost(host);
  }

  private _syncPopupZIndex(): void {
    const name = '--hy-popup-z-index';
    if (this.hasAttribute('popup-z-index')) {
      this._previousPopupZIndex ??= this.style.getPropertyValue(name);
      this.style.setProperty(name, String(this.popupZIndex));
    } else if (this._previousPopupZIndex !== null) {
      this.style.setProperty(name, this._tokens[name] ?? this._previousPopupZIndex);
      this._previousPopupZIndex = null;
    }
  }

  get popupContainer(): HYPopupContainer { return this._popupContainer; }
  set popupContainer(value: HYPopupContainer) { this._popupContainer = value; setPopupContainer(this, value); }
  get popupZIndex(): number { return Math.max(0, Math.min(2_147_483_647, Math.floor(finiteNumber(this.getAttribute('popup-z-index'), 1050)))); }
  set popupZIndex(value: number) { this.setAttribute('popup-z-index', String(value)); }

  get locale(): string { return this.getAttribute('locale') ?? ''; }
  set locale(value: string) { if (value) this.setAttribute('locale', value); else this.removeAttribute('locale'); }
  get size(): HYControlSize | '' {
    const value = this.getAttribute('size');
    return value === 'small' || value === 'medium' || value === 'large' ? value : '';
  }
  set size(value: HYControlSize | '') { if (value) this.setAttribute('size', value); else this.removeAttribute('size'); }
  get direction(): HYDirection | '' {
    const value = this.getAttribute('dir');
    return value === 'ltr' || value === 'rtl' || value === 'auto' ? value : '';
  }
  set direction(value: HYDirection | '') { if (value) this.setAttribute('dir', value); else this.removeAttribute('dir'); }
  get messages(): HYLocaleMessages { return { ...this._messages }; }
  set messages(value: HYLocaleMessages) {
    this._messages = { ...value };
    setScopedMessages(this, this._messages);
    for (const host of this._feedbackHosts.values()) this._syncFeedbackHost(host);
  }
  get componentTokens(): HYComponentTokens { return { ...this._tokens }; }
  set componentTokens(value: HYComponentTokens) {
    if (this._previousPopupZIndex !== null && Object.hasOwn(this._tokens, '--hy-popup-z-index')) this._previousPopupZIndex = '';
    for (const key of Object.keys(this._tokens)) {
      this.style.removeProperty(key);
      for (const host of this._feedbackHosts.values()) host.style.removeProperty(key);
    }
    this._tokens = { ...value };
    for (const [key, token] of Object.entries(value)) if (key.startsWith('--hy-')) this.style.setProperty(key, token);
    this._syncPopupZIndex();
    for (const host of this._feedbackHosts.values()) this._syncFeedbackHost(host);
  }
}

export function defineConfigProviderComponents(): void {
  if (!customElements.get('hy-config-provider')) customElements.define('hy-config-provider', HYConfigProvider);
}
