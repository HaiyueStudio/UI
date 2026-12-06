import { hyText, watchLocale } from './internal/locale.js';
import { HYImageViewer } from './internal/image-viewer.js';
export type HYUploadStatus = 'ready' | 'uploading' | 'done' | 'error';
export type HYUploadChangeReason = 'select' | 'remove' | 'start' | 'progress' | 'success' | 'error' | 'abort';
export type HYUploadRejectReason = 'type' | 'size' | 'count' | 'before-upload' | 'error';
export interface HYUploadFile {
  uid: string;
  name: string;
  status: HYUploadStatus;
  percent?: number;
  size?: number;
  type?: string;
  file?: File;
  response?: unknown;
  error?: string;
  url?: string;
  thumbnailUrl?: string;
}
export interface HYUploadChangeDetail { file: HYUploadFile; fileList: HYUploadFile[]; reason: HYUploadChangeReason; }
export interface HYUploadRejectDetail { file: File; reason: HYUploadRejectReason; message: string; }
export interface HYUploadRemoveDetail { file: HYUploadFile; }
export interface HYUploadRequestOptions { file: File; signal: AbortSignal; onProgress: (percent: number) => void; }
export type HYUploadRequest = (options: HYUploadRequestOptions) => Promise<unknown>;
export type HYUploadBeforeUpload = (file: File, files: readonly File[]) => boolean | Promise<boolean>;
let uploadFileId = 0;

export class HYUpload extends HTMLElement {
  static readonly formAssociated = true;
  private readonly _internals = this.attachInternals();
  private readonly _input = document.createElement('input');
  private readonly _zone = document.createElement('div');
  private readonly _button = document.createElement('button');
  private readonly _slot = document.createElement('slot');
  private readonly _list = document.createElement('ul');
  private readonly _message = document.createElement('div');
  private _files: HYUploadFile[] = [];
  private _initialFiles: HYUploadFile[] | null = null;
  private _request: HYUploadRequest | null = null;
  private _beforeUpload: HYUploadBeforeUpload | null = null;
  private _requests = new Map<string, AbortController>();
  private readonly _jobs = new Map<string, { promise: Promise<void>; finish: () => void }>();
  private readonly _queue = new Set<string>();
  private _activeUploads = 0;
  private _rows = new Map<string, { row: HTMLLIElement; name: HTMLElement; status: HTMLElement; progress: HTMLProgressElement; remove: HTMLButtonElement; retry: HTMLButtonElement }>();
  private readonly _thumbnails = new Map<string, { file: File; url: string }>();
  private _viewer: HYImageViewer | null = null;
  private _previewUid: string | null = null;
  private _renderFile: ((file: HYUploadFile) => Node | string) | null = null;
  private _listeners: AbortController | null = null;
  private _formDisabled = false;
  private _selection = 0;
  private _dragDepth = 0;
  static get observedAttributes(): string[] { return ['name', 'accept', 'multiple', 'disabled', 'drag', 'required', 'max-count', 'max-size', 'auto-upload', 'max-concurrent', 'label', 'aria-label', 'show-file-list', 'list-type']; }

  constructor() {
    super(); const root = this.attachShadow({ mode: 'open' }); const style = document.createElement('style');
    style.textContent = `
      :host { display: block; min-width: 0; color: var(--hy-text-color, #d8e2f2); font: var(--hy-font-size-sm, 12px)/1.5 var(--hy-font-family, system-ui, sans-serif); }
      input { display: none; } .zone { display: flex; align-items: center; gap: var(--hy-space-4, 8px); }
      :host([drag]) .zone { flex-direction: column; padding: var(--hy-space-12, 24px); border: 1px dashed var(--hy-border-color, #303746); border-radius: var(--hy-radius-md, 6px); background: var(--hy-surface-color, #121822); }
      :host([drag]) .zone.dragover { border-color: var(--hy-accent-color, #8177f2); background: var(--hy-hover-bg-color, #273241); }
      button { min-height: var(--hy-control-height-sm, 28px); padding: 0 var(--hy-space-5, 10px); border: 1px solid var(--hy-border-color, #303746); border-radius: var(--hy-radius-sm, 4px); color: inherit; background: var(--hy-surface-elevated-color, #202733); font: inherit; cursor: pointer; }
      button:hover:not(:disabled) { background: var(--hy-hover-bg-color, #273241); } button:focus-visible { outline: 2px solid var(--hy-focus-border-color, #79a8ff); outline-offset: 2px; }
      button:disabled { opacity: .55; cursor: not-allowed; } ul { list-style: none; margin: var(--hy-space-4, 8px) 0 0; padding: 0; }
      li { display: grid; grid-template-columns: minmax(0,1fr) auto auto auto; align-items: center; gap: var(--hy-space-3, 6px); padding: var(--hy-space-3, 6px) 0; border-bottom: 1px solid var(--hy-border-color, #303746); }
      .name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; } .status { color: var(--hy-muted-text-color, #8290a3); } li.error .status { color: var(--hy-error-color, #d95d72); }
      [part~="file-presentation"] { min-width: 0; display: flex; align-items: center; gap: var(--hy-space-3, 6px); }
      [part~="file-thumbnail"] { display: block; width: 42px; height: 42px; object-fit: cover; }
      :host([list-type="picture-card"]) ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: var(--hy-space-4, 8px); }
      :host([list-type="picture-card"]) li { padding: var(--hy-space-4, 8px); border: 1px solid var(--hy-border-color, #303746); }
      :host([list-type="picture-card"]) [part~="file-presentation"] { grid-column: 1 / -1; flex-direction: column; align-items: stretch; }
      :host([list-type="picture-card"]) [part~="file-thumbnail"] { width: 100%; height: 96px; }
      :host([list-type="picture-card"]) [part~="file-preview"] { padding: 0; overflow: hidden; }
      progress { grid-column: 1 / -1; width: 100%; height: 5px; accent-color: var(--hy-accent-color, #8177f2); }
      .message { margin-top: var(--hy-space-3, 6px); color: var(--hy-error-color, #d95d72); } [hidden] { display: none !important; }
    `;
    this._input.type = 'file'; this._input.tabIndex = -1; this._input.part.add('input');
    this._zone.className = 'zone'; this._zone.part.add('dropzone'); this._button.type = 'button'; this._button.part.add('trigger');
    this._list.part.add('list'); this._list.setAttribute('aria-label', hyText(this, 'Selected files'));
    this._message.className = 'message'; this._message.part.add('message'); this._message.setAttribute('role', 'status');
    this._zone.append(this._button, this._slot); root.append(style, this._input, this._zone, this._list, this._message);
  }
  private _stopLocale: (() => void) | null = null;
  connectedCallback(): void {
    this._stopLocale?.();
    this._stopLocale = watchLocale(this, () => this._sync());
    this._initialFiles ??= this.fileList;
    this._listeners?.abort(); this._listeners = new AbortController(); const { signal } = this._listeners;
    this._button.addEventListener('click', () => this.openFileDialog(), { signal });
    this._input.addEventListener('change', () => { const files = [...(this._input.files ?? [])]; this._input.value = ''; void this.selectFiles(files); }, { signal });
    this._zone.addEventListener('dragenter', this._onDragEnter, { signal }); this._zone.addEventListener('dragleave', this._onDragLeave, { signal });
    this._zone.addEventListener('dragover', this._onDragOver, { signal }); this._zone.addEventListener('drop', this._onDrop, { signal });
    this._list.addEventListener('click', this._onListClick, { signal }); this._sync();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null;
    this._listeners?.abort(); this._listeners = null; this._selection++; this.abort(); this._dragDepth = 0; this._zone.classList.remove('dragover');
    this._viewer?.dispose();
    this._previewUid = null;
    for (const thumbnail of this._thumbnails.values()) URL.revokeObjectURL(thumbnail.url);
    this._thumbnails.clear();
  }
  attributeChangedCallback(name: string, previous: string | null, next: string | null): void {
    if (previous === next) return;
    if (name === 'disabled' && this.disabled) { this._selection++; this.abort(); }
    if (name === 'max-concurrent') this._pumpUploads();
    this._sync();
  }
  get fileList(): HYUploadFile[] { return this._files.map(file => ({ ...file })); }
  set fileList(value: HYUploadFile[]) {
    const seen = new Set<string>();
    const files = (Array.isArray(value) ? value : []).filter(file => file && typeof file.uid === 'string' && file.uid && typeof file.name === 'string' && !seen.has(file.uid) && Boolean(seen.add(file.uid)))
      .map(file => ({ ...file, status: file.status === 'uploading' || file.status === 'done' || file.status === 'error' ? file.status : 'ready' } as HYUploadFile));
    this.abort(); this._selection++; this._files = files; this._sync();
  }
  get files(): File[] { return this._files.flatMap(file => file.file ? [file.file] : []); }
  get request(): HYUploadRequest | null { return this._request; }
  set request(value: HYUploadRequest | null) { this.abort(); this._request = typeof value === 'function' ? value : null; }
  get beforeUpload(): HYUploadBeforeUpload | null { return this._beforeUpload; }
  set beforeUpload(value: HYUploadBeforeUpload | null) { this._selection++; this._beforeUpload = typeof value === 'function' ? value : null; }
  get name(): string { return this.getAttribute('name') ?? ''; }
  set name(value: string) { this.setAttribute('name', value); }
  get accept(): string { return this.getAttribute('accept') ?? ''; }
  set accept(value: string) { this.setAttribute('accept', value); }
  get multiple(): boolean { return this.hasAttribute('multiple'); }
  set multiple(value: boolean) { this.toggleAttribute('multiple', value); }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', value); }
  get drag(): boolean { return this.hasAttribute('drag'); }
  set drag(value: boolean) { this.toggleAttribute('drag', value); }
  get maxCount(): number { return nonnegative(this.getAttribute('max-count')); }
  set maxCount(value: number) { this.setAttribute('max-count', String(value)); }
  get maxSize(): number { return nonnegative(this.getAttribute('max-size')); }
  set maxSize(value: number) { this.setAttribute('max-size', String(value)); }
  get autoUpload(): boolean { return this.getAttribute('auto-upload') !== 'false'; }
  set autoUpload(value: boolean) { this.setAttribute('auto-upload', String(value)); }
  get maxConcurrent(): number { return Math.floor(nonnegative(this.getAttribute('max-concurrent'))); }
  set maxConcurrent(value: number) { this.setAttribute('max-concurrent', String(value)); }
  get showFileList(): boolean { return this.getAttribute('show-file-list') !== 'false'; }
  set showFileList(value: boolean) { this.setAttribute('show-file-list', String(value)); }
  get listType(): 'text' | 'picture' | 'picture-card' {
    const type = this.getAttribute('list-type');
    return type === 'picture' || type === 'picture-card' ? type : 'text';
  }
  set listType(value: 'text' | 'picture' | 'picture-card') { this.setAttribute('list-type', value); }
  get renderFile(): ((file: HYUploadFile) => Node | string) | null { return this._renderFile; }
  set renderFile(value: ((file: HYUploadFile) => Node | string) | null) { this._renderFile = value; this._sync(); }
  previewFile(uid: string): boolean {
    const file = this._files.find(item => item.uid === uid);
    if (!file || !this.isConnected || !this.dispatchEvent(new CustomEvent('file-preview', { detail: { file: { ...file } }, cancelable: true, bubbles: true, composed: true }))) return false;
    const current = this._files.find(item => item.uid === uid);
    const src = current && this._pictureSource(current, false);
    if (!current || !src || !this.isConnected) return false;
    this._viewer ??= new HYImageViewer(this, this.shadowRoot!, detail => { if (!detail.open) this._previewUid = null; }, () => {});
    this._previewUid = uid;
    this._viewer.setItems([{ src, alt: current.name }], 0);
    this._viewer.show();
    return true;
  }
  get form(): HTMLFormElement | null { return this._internals.form; }
  get validity(): ValidityState { return this._internals.validity; }
  get validationMessage(): string { return this._internals.validationMessage; }
  checkValidity(): boolean { return this._internals.checkValidity(); }
  reportValidity(): boolean { return this._internals.reportValidity(); }
  formDisabledCallback(disabled: boolean): void { this._formDisabled = disabled; if (disabled) { this._selection++; this.abort(); } this._sync(); }
  formResetCallback(): void { this.fileList = this._initialFiles ?? []; this._message.textContent = ''; }
  override focus(options?: FocusOptions): void { this._button.focus(options); }
  openFileDialog(): void { if (!this.disabled && !this._formDisabled) this._input.click(); }

  async selectFiles(value: readonly File[] | FileList): Promise<void> {
    if (this.disabled || this._formDisabled || !this.isConnected) return;
    const selection = ++this._selection; const files = [...value].filter(file => file instanceof File); const accepted: HYUploadFile[] = [];
    this._message.textContent = '';
    for (const file of files) {
      if (this.maxSize && file.size > this.maxSize) { this._reject(file, 'size', 'File exceeds the size limit'); continue; }
      if (!matchesAccept(file, this.accept)) { this._reject(file, 'type', 'File type is not accepted'); continue; }
      const limit = this.multiple ? this.maxCount : 1;
      if (limit && (this.multiple ? this._files.length : 0) + accepted.length >= limit) { this._reject(file, 'count', 'Too many files'); continue; }
      try {
        if (this._beforeUpload && !await this._beforeUpload(file, files)) { if (selection !== this._selection) return; this._reject(file, 'before-upload', 'File was rejected'); continue; }
      } catch (cause) { if (selection !== this._selection) return; this._reject(file, 'error', cause instanceof Error ? cause.message : 'File validation failed'); continue; }
      if (selection !== this._selection || !this.isConnected || this.disabled || this._formDisabled) return;
      accepted.push({ uid: `hy-upload-${++uploadFileId}`, name: file.name, size: file.size, type: file.type, file, status: 'ready', percent: 0 });
    }
    if (selection !== this._selection || !this.isConnected || !accepted.length) return;
    if (!this.multiple) { this.abort(); this._files = []; }
    this._files.push(...accepted); this._sync();
    for (const file of accepted) this._emit(file, 'select');
    if (this.autoUpload && this._request) await this._enqueueUploads(accepted);
  }

  async upload(uid?: string): Promise<void> {
    if (!this._request || this.disabled || this._formDisabled || !this.isConnected) return;
    await this._enqueueUploads(this._files.filter(file => (!uid || file.uid === uid) && file.status !== 'done'));
  }
  private async _enqueueUploads(files: readonly HYUploadFile[]): Promise<void> {
    const jobs = files.map(file => this._enqueueUpload(file.uid));
    this._pumpUploads();
    await Promise.all(jobs);
  }
  abort(uid?: string): void {
    for (const [id, job] of this._jobs) {
      if (uid && id !== uid) continue;
      this._queue.delete(id);
      this._jobs.delete(id);
      job.finish();
    }
    for (const [id, controller] of this._requests) {
      if (uid && id !== uid) continue;
      controller.abort(); this._requests.delete(id);
      const file = this._files.find(file => file.uid === id);
      if (file) { file.status = 'ready'; file.percent = 0; this._emit(file, 'abort'); }
    }
    this._sync();
  }
  private _enqueueUpload(uid: string): Promise<void> {
    const current = this._jobs.get(uid);
    if (current) return current.promise;
    let finish!: () => void;
    const promise = new Promise<void>(resolve => { finish = resolve; });
    this._jobs.set(uid, { promise, finish });
    this._queue.add(uid);
    return promise;
  }
  private _pumpUploads(): void {
    if (!this._request || this.disabled || this._formDisabled || !this.isConnected) return;
    while (this._activeUploads < (this.maxConcurrent || Infinity)) {
      const uid = this._queue.values().next().value;
      if (uid === undefined) break;
      const job = this._jobs.get(uid)!;
      this._queue.delete(uid);
      this._activeUploads++;
      const done = () => {
        this._activeUploads--;
        if (this._jobs.get(uid) === job) this._jobs.delete(uid);
        job.finish();
        this._pumpUploads();
      };
      void this._upload(uid).then(done, done);
    }
  }
  removeFile(uid: string): boolean {
    if (this.disabled || this._formDisabled) return false;
    const file = this._files.find(file => file.uid === uid); if (!file) return false;
    if (!this.dispatchEvent(new CustomEvent<HYUploadRemoveDetail>('file-remove', { detail: { file: { ...file } }, bubbles: true, composed: true, cancelable: true }))) return false;
    this.abort(uid); this._files = this._files.filter(file => file.uid !== uid); this._sync(); this._emit(file, 'remove'); return true;
  }
  private async _upload(uid: string): Promise<void> {
    const request = this._request; const file = this._files.find(file => file.uid === uid);
    if (!request || !file?.file || file.status === 'done' || this._requests.has(uid) || !this.isConnected || this.disabled || this._formDisabled) return;
    const controller = new AbortController(); this._requests.set(uid, controller); file.status = 'uploading'; file.percent = 0; delete file.error;
    this._sync(); this._emit(file, 'start');
    if (controller.signal.aborted) return;
    let reason: 'success' | 'error';
    try {
      const response = await request({ file: file.file, signal: controller.signal, onProgress: percent => {
        if (!controller.signal.aborted && this._requests.get(uid) === controller && Number.isFinite(percent)) { file.percent = Math.max(0, Math.min(100, percent)); this._sync(); this._emit(file, 'progress'); }
      } });
      if (controller.signal.aborted || this._requests.get(uid) !== controller) return;
      file.response = response; file.status = 'done'; file.percent = 100; reason = 'success';
    } catch (cause) {
      if (controller.signal.aborted || this._requests.get(uid) !== controller) return;
      file.status = 'error'; file.error = cause instanceof Error ? cause.message : 'Upload failed'; reason = 'error';
    } finally { if (this._requests.get(uid) === controller) this._requests.delete(uid); }
    this._sync();
    this._emit(file, reason);
  }
  private _emit(file: HYUploadFile, reason: HYUploadChangeReason): void { this.dispatchEvent(new CustomEvent<HYUploadChangeDetail>('upload-change', { detail: { file: { ...file }, fileList: this.fileList, reason }, bubbles: true, composed: true })); }
  private _reject(file: File, reason: HYUploadRejectReason, message: string): void { this._message.textContent = `${file.name}: ${message}`; this.dispatchEvent(new CustomEvent<HYUploadRejectDetail>('file-reject', { detail: { file, reason, message }, bubbles: true, composed: true })); }
  private _sync(): void {
    this._list.setAttribute('aria-label', hyText(this, 'Selected files'));
    const disabled = this.disabled || this._formDisabled;
    this._input.disabled = this._button.disabled = disabled; this._input.accept = this.accept; this._input.multiple = this.multiple;
    this._button.textContent = this.getAttribute('label') || hyText(this, 'Choose files'); this._button.setAttribute('aria-label', this.getAttribute('aria-label') || this.getAttribute('label') || hyText(this, 'Choose files'));
    this._zone.setAttribute('aria-disabled', String(disabled)); this._list.hidden = !this.showFileList || !this._files.length;
    for (const [uid, thumbnail] of this._thumbnails) {
      if (this._files.some(file => file.uid === uid && file.file === thumbnail.file)) continue;
      URL.revokeObjectURL(thumbnail.url);
      this._thumbnails.delete(uid);
    }
    for (const [uid, row] of this._rows) if (!this._files.some(file => file.uid === uid)) { row.row.remove(); this._rows.delete(uid); }
    this._files.forEach((file, index) => {
      let record = this._rows.get(file.uid);
      if (!record) {
        const row = document.createElement('li'); row.part.add('file'); const name = document.createElement('span'); name.className = 'name'; name.part.add('file-name');
        const status = document.createElement('span'); status.className = 'status'; status.part.add('file-status');
        const progress = document.createElement('progress'); progress.max = 100; progress.part.add('progress');
        const remove = document.createElement('button'); remove.type = 'button'; remove.dataset.remove = file.uid; remove.textContent = '×'; remove.part.add('remove');
        const retry = document.createElement('button'); retry.type = 'button'; retry.dataset.retry = file.uid; retry.textContent = hyText(this, 'Retry'); retry.part.add('retry');
        const presentation = document.createElement('div'); presentation.part.add('file-presentation');
        const preview = document.createElement('button'); preview.type = 'button'; preview.dataset.preview = file.uid; preview.part.add('file-preview');
        const image = document.createElement('img'); image.alt = ''; image.part.add('file-thumbnail');
        preview.append(image); presentation.append(preview, name);
        row.append(presentation, status, retry, remove, progress); record = { row, name, status, progress, remove, retry }; this._rows.set(file.uid, record);
      }
      record.row.className = file.status;
      record.name.title = file.name; record.status.textContent = file.status === 'uploading' ? `${Math.round(file.percent ?? 0)}%` : file.error || file.status;
      record.progress.hidden = file.status !== 'uploading'; record.progress.value = file.percent ?? 0; record.progress.setAttribute('aria-label', `Upload ${file.name}`);
      record.remove.disabled = disabled; record.remove.setAttribute('aria-label', `Remove ${file.name}`);
      record.retry.hidden = file.status !== 'error' || !this._request; record.retry.disabled = disabled; record.retry.setAttribute('aria-label', `Retry ${file.name}`);
      const preview = record.row.querySelector<HTMLButtonElement>('[part="file-preview"]')!;
      const image = preview.querySelector('img')!;
      const src = this.listType === 'text' ? '' : this._pictureSource(file, true);
      preview.hidden = !src;
      preview.setAttribute('aria-label', `Preview ${file.name}`);
      if (src && image.getAttribute('src') !== src) image.src = src;
      else if (!src) image.removeAttribute('src');
      this._renderName(record.name, file);
      if (this._list.children[index] !== record.row) this._list.insertBefore(record.row, this._list.children[index] ?? null);
    });
    if (this._previewUid !== null && this._viewer?.open) {
      const file = this._files.find(item => item.uid === this._previewUid);
      const src = file && this._pictureSource(file, false);
      if (file && src) this._viewer.setItems([{ src, alt: file.name }], 0);
      else this._viewer.close(true, this._button);
    }
    const data = new FormData(); for (const file of this.files) data.append(this.name, file);
    this._internals.setFormValue(disabled || !this.name ? null : data);
    const missing = !disabled && this.hasAttribute('required') && !this._files.length;
    this._internals.setValidity(missing ? { valueMissing: true } : {}, missing ? 'Choose a file' : '', this._button);
  }
  private _renderName(target: HTMLElement, file: HYUploadFile): void {
    let text = file.name;
    try {
      const content = this._renderFile?.({ ...file });
      if (content instanceof Node) {
        if (target.firstChild !== content || target.childNodes.length !== 1) target.replaceChildren(content);
        return;
      }
      text = content ?? text;
    } catch (error) {
      const detail = { file: { ...file }, error };
      queueMicrotask(() => {
        if (this.isConnected) this.dispatchEvent(new CustomEvent('file-render-error', { detail, bubbles: true, composed: true }));
      });
    }
    if (target.textContent !== text || target.children.length) target.textContent = text;
  }
  private _pictureSource(file: HYUploadFile, thumbnail: boolean): string {
    const url = thumbnail ? file.thumbnailUrl || file.url : file.url || file.thumbnailUrl;
    if (url) {
      try {
        const parsed = new URL(url, this.ownerDocument.baseURI);
        if (['https:', 'http:', 'blob:'].includes(parsed.protocol) || /^data:image\//iu.test(url)) return url;
      } catch { /* Use a local File if the application URL is invalid. */ }
    }
    if (!this.isConnected || !file.file?.type.startsWith('image/')) return '';
    let cached = this._thumbnails.get(file.uid);
    if (!cached) {
      cached = { file: file.file, url: URL.createObjectURL(file.file) };
      this._thumbnails.set(file.uid, cached);
    }
    return cached.url;
  }
  private _onListClick = (event: MouseEvent): void => {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button') : null;
    if (button?.dataset.remove) this.removeFile(button.dataset.remove); else if (button?.dataset.retry) void this.upload(button.dataset.retry); else if (button?.dataset.preview) this.previewFile(button.dataset.preview);
  };
  private _onDragEnter = (event: DragEvent): void => { if (!this.drag) return; event.preventDefault(); if (!this.disabled && !this._formDisabled) { this._dragDepth++; this._zone.classList.add('dragover'); } };
  private _onDragLeave = (event: DragEvent): void => { if (!this.drag) return; event.preventDefault(); if (--this._dragDepth <= 0) { this._dragDepth = 0; this._zone.classList.remove('dragover'); } };
  private _onDragOver = (event: DragEvent): void => { if (this.drag) { event.preventDefault(); if (event.dataTransfer) event.dataTransfer.dropEffect = this.disabled || this._formDisabled ? 'none' : 'copy'; } };
  private _onDrop = (event: DragEvent): void => { if (!this.drag) return; event.preventDefault(); this._dragDepth = 0; this._zone.classList.remove('dragover'); if (event.dataTransfer) void this.selectFiles(event.dataTransfer.files); };
}

function nonnegative(value: string | null): number { const number = Number(value); return Number.isFinite(number) ? Math.max(0, number) : 0; }
function matchesAccept(file: File, accept: string): boolean {
  const tokens = accept.toLowerCase().split(',').map(token => token.trim()).filter(Boolean);
  return !tokens.length || tokens.some(token => token === '*' || token === '*/*' || (token.startsWith('.') ? file.name.toLowerCase().endsWith(token) : token.endsWith('/*') ? file.type.toLowerCase().startsWith(token.slice(0, -1)) : file.type.toLowerCase() === token));
}
export function defineUploadComponents(): void { if (!customElements.get('hy-upload')) customElements.define('hy-upload', HYUpload); }
