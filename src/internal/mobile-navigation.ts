/** Reserve the rendered height, including safe area and slotted content, only while fixed. */
export class HYBarPlaceholder {
  private readonly _resize = new ResizeObserver(() => this._measure());

  constructor(private readonly _host: HTMLElement, private readonly _bar: HTMLElement) {}

  sync(): void {
    this._resize.disconnect();
    if (this._host.isConnected && this._host.hasAttribute('fixed') && this._host.hasAttribute('placeholder')) {
      this._resize.observe(this._bar, { box: 'border-box' });
      this._measure();
    } else {
      this._host.style.removeProperty('--_reserved');
    }
  }

  private _measure(): void {
    if (this._host.isConnected && this._host.hasAttribute('fixed') && this._host.hasAttribute('placeholder')) {
      this._host.style.setProperty('--_reserved', this._bar.offsetHeight + 'px');
    }
  }
}

export function pageURL(host: HTMLElement, href?: string): string | undefined {
  if (!href?.trim()) return;
  try {
    const url = new URL(href, host.ownerDocument.baseURI);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch { /* A malformed destination does not make a row navigable. */ }
  return;
}
