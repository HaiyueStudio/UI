import { buildStatistic } from './internal/statistic.js';

export interface HYCountdownFinishDetail { readonly deadline: number; }

const parseDeadline = (raw: string | null): number | null => raw?.trim() && Number.isFinite(Number(raw)) ? Number(raw) : null;

export class HYCountdown extends HTMLElement {
  static readonly observedAttributes = ['deadline', 'label', 'prefix', 'suffix', 'format'];
  private readonly _output = document.createElement('span');
  private readonly _slots = buildStatistic(this, this._output);
  private _timer: ReturnType<typeof setTimeout> | undefined;
  private _finished: number | null = null;
  private _pausedRemaining: number | null = null;

  constructor() { super(); this._output.setAttribute('role', 'timer'); }
  connectedCallback(): void { this._tick(); }
  disconnectedCallback(): void { clearTimeout(this._timer); }
  attributeChangedCallback(name: string, previous: string | null, value: string | null): void {
    if (name === 'deadline' && parseDeadline(previous) !== parseDeadline(value)) { this._finished = null; this._pausedRemaining = null; }
    this._tick();
  }
  get deadline(): number | null {
    return parseDeadline(this.getAttribute('deadline'));
  }
  set deadline(value: number | null) { if (value === null) this.removeAttribute('deadline'); else this.setAttribute('deadline', String(value)); }
  get remaining(): number { return this._pausedRemaining ?? Math.max(0, (this.deadline ?? Date.now()) - Date.now()); }
  get paused(): boolean { return this._pausedRemaining !== null; }
  pause(): boolean {
    const remaining = this.remaining;
    if (this.paused || remaining <= 0) return false;
    this._pausedRemaining = remaining;
    this._tick();
    this.dispatchEvent(new Event('pause', { bubbles: true, composed: true }));
    return true;
  }
  resume(): boolean {
    if (this._pausedRemaining === null) return false;
    const remaining = this._pausedRemaining;
    this._pausedRemaining = null;
    this.deadline = Date.now() + remaining;
    this._tick();
    this.dispatchEvent(new Event('resume', { bubbles: true, composed: true }));
    return true;
  }
  get format(): string { return this.getAttribute('format') || 'HH:mm:ss'; }
  set format(value: string) { this.setAttribute('format', value); }
  private _tick(): void {
    clearTimeout(this._timer);
    for (const name of ['label', 'prefix', 'suffix'] as const) this._slots[name].textContent = this.getAttribute(name) ?? '';
    const deadline = this.deadline;
    const remaining = this.remaining;
    let seconds = Math.ceil(remaining / 1000);
    const format = this.format;
    const parts: Record<string, number> = {};
    for (const [token, size] of [['D', 86400], ['HH', 3600], ['mm', 60], ['ss', 1]] as const) {
      if (!format.includes(token)) continue;
      parts[token] = Math.floor(seconds / size); seconds %= size;
    }
    this._output.textContent = deadline === null ? '—' : format.replace(/D|HH|mm|ss/gu, token => String(parts[token]).padStart(token.length, '0'));
    if (!this.isConnected || deadline === null || this.paused) return;
    if (remaining > 0) { this._timer = setTimeout(() => this._tick(), remaining % 1000 || 1000); return; }
    if (this._finished === deadline) return;
    queueMicrotask(() => {
      if (!this.isConnected || deadline !== this.deadline || this._finished === deadline || this.remaining > 0) return;
      this._finished = deadline;
      this.dispatchEvent(new CustomEvent<HYCountdownFinishDetail>('finish', { bubbles: true, composed: true, detail: { deadline } }));
    });
  }
}

export function defineCountdownComponents(): void {
  if (!customElements.get('hy-countdown')) customElements.define('hy-countdown', HYCountdown);
}
