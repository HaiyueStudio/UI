import { setScopedMessages } from './internal/locale.js';
import { HYModal, type HYModalCloseDetail } from './internal/modal.js';
import { HYNotification } from './internal/notification.js';
import { HYToast } from './internal/toast.js';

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
export interface HYFeedback {
  readonly toast: HYToast;
  readonly notification: HYNotification;
  confirm(options: HYConfirmOptions): Promise<boolean>;
}

/** Resolve the nearest provider from a control, including controls in slots and shadow roots. */
export function getHYFeedback(origin: Node): HYFeedback | undefined {
  for (let node: Node | null = origin; node;) {
    if (node instanceof HYConfigProvider) return node.feedback;
    node = (node instanceof Element ? node.assignedSlot : null) ?? node.parentNode
      ?? (node instanceof ShadowRoot ? node.host : null);
  }
  return undefined;
}

export class HYConfigProvider extends HTMLElement {
  static readonly observedAttributes = ['locale'];
  private _messages: HYLocaleMessages = {};
  private _tokens: HYComponentTokens = {};
  private _toast: HYToast | null = null;
  private _notification: HYNotification | null = null;
  private readonly _confirmations = new Set<() => void>();
  readonly feedback: HYFeedback;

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
        if (!provider._toast) {
          provider._toast = provider._feedbackElement('hy-toast', HYToast);
          root.append(provider._toast);
        }
        return provider._toast;
      },
      get notification() {
        if (!provider._notification) {
          provider._notification = provider._feedbackElement('hy-notification', HYNotification);
          root.append(provider._notification);
        }
        return provider._notification;
      },
      confirm: options => this._confirm(options),
    };
  }

  disconnectedCallback(): void { for (const cancel of [...this._confirmations]) cancel(); }

  private _feedbackElement<T extends HTMLElement>(tag: string, constructor: new () => T): T {
    if (!customElements.get(tag)) customElements.define(tag, constructor);
    return this.ownerDocument.createElement(tag) as T;
  }

  private _confirm(options: HYConfirmOptions): Promise<boolean> {
    if (!this.isConnected || options.signal?.aborted) return Promise.resolve(false);
    const modal = this._feedbackElement('hy-modal', HYModal);
    if (options.heading !== undefined) modal.heading = options.heading;
    if (options.okText !== undefined) modal.okText = options.okText;
    if (options.cancelText !== undefined) modal.cancelText = options.cancelText;
    modal.maskClosable = options.maskClosable ?? false;
    modal.append(options.content);
    return new Promise(resolve => {
      const listeners = new AbortController();
      const finish = (accepted: boolean) => {
        listeners.abort();
        this._confirmations.delete(cancel);
        modal.remove();
        resolve(accepted);
      };
      const cancel = () => {
        if (modal.open) modal.close();
        if (!listeners.signal.aborted) finish(false);
      };
      this._confirmations.add(cancel);
      options.signal?.addEventListener('abort', cancel, { once: true, signal: listeners.signal });
      modal.addEventListener('modal-close', event => finish((event as CustomEvent<HYModalCloseDetail>).detail.reason === 'ok'), { signal: listeners.signal });
      this.shadowRoot!.append(modal);
      modal.showModal();
    });
  }
  attributeChangedCallback(): void {
    if (this.locale) this.setAttribute('data-hy-locale', this.locale);
    else this.removeAttribute('data-hy-locale');
  }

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
  }
  get componentTokens(): HYComponentTokens { return { ...this._tokens }; }
  set componentTokens(value: HYComponentTokens) {
    for (const key of Object.keys(this._tokens)) this.style.removeProperty(key);
    this._tokens = { ...value };
    for (const [key, token] of Object.entries(value)) if (key.startsWith('--hy-')) this.style.setProperty(key, token);
  }
}

export function defineConfigProviderComponents(): void {
  if (!customElements.get('hy-config-provider')) customElements.define('hy-config-provider', HYConfigProvider);
}
