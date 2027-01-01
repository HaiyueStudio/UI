import { hyText, watchLocale } from './internal/locale.js';
import { captureFormFields, captureFormValidation, captureScopedFormFields, equalFieldValue, fieldPath, formNormalizerChanged, isCheckable, readFieldValue, readFormValues, resolveFieldName, selectionEntries, submissionValue, usesCommittedValueEvents, usesMultipleDates, usesPluralValue, validateFormItem, type FormValidation } from './internal/form-control.js';

export type HYFormValue = FormDataEntryValue | FormDataEntryValue[];
type SettableFormValue = string | number | boolean | readonly (string | number)[] | readonly (readonly (string | number)[])[];
export type HYFormInitialValues = Readonly<Record<string, SettableFormValue>>;
export interface HYFormSubmitDetail { values: Record<string, HYFormValue>; formData: FormData; }
export interface HYFormInvalidDetail { errors: Record<string, string>; }
export type HYFormLayout = 'vertical' | 'horizontal' | 'inline';
export type HYFormPath = string | readonly (string | number)[];
export interface HYFormValidateOptions {
  readonly validateOnly?: boolean;
  readonly dirty?: boolean;
  readonly recursive?: boolean;
}
export interface HYFormFieldState { readonly touched: boolean; readonly dirty: boolean; readonly status: string; readonly error: string; }
export interface HYFormFieldSnapshot {
  readonly value: HYFormValue | undefined;
  readonly state: HYFormFieldState | undefined;
}
export interface HYFormListRow { readonly key: string; }
export interface HYFormFieldList {
  readonly path: string;
  readonly keys: readonly string[];
  readonly error: string;
  add(defaults?: HYFormInitialValues, index?: number): string;
  remove(index: number): void;
  move(from: number, to: number): void;
  setError(message: string): void;
  reset(): void;
  dispose(): void;
}
interface FieldSubscription {
  name: string;
  snapshot: HYFormFieldSnapshot;
  listener: (snapshot: HYFormFieldSnapshot) => void;
}
interface ListRow extends HYFormListRow { defaults: HYFormInitialValues; }
type FormField = HTMLElement & { value?: unknown; checked?: boolean; fileList?: unknown; disabled?: boolean };
type PreservedField = { name: string; item: FormItem; normalizer?: FormItem['normalizeValue']; context: readonly Element[] };
type DetachedField = {
  source: WeakRef<FormField>;
  kind: string;
  choice?: unknown;
  raw: unknown;
  entries: FormDataEntryValue[];
  error?: string;
};
type FormSnapshot = { normalized: NonNullable<FormValidation['normalized']>; formData: FormData; detachedErrors: Record<string, string> };
interface FormItem extends HTMLElement {
  name: string;
  readonly value?: unknown;
  readonly preserve?: boolean;
  normalizeValue?: ((value: unknown) => FormDataEntryValue | readonly FormDataEntryValue[] | undefined) | null;
  error: string;
  validate(): Promise<boolean>;
  clearValidation(): void;
  readonly dependencies?: readonly string[];
  readonly touched?: boolean;
  readonly dirty?: boolean;
  readonly status?: string;
  setServerError?(error: string): void;
  resetFieldState?(rebase?: boolean): void;
  [validateFormItem]?(validation: FormValidation): Promise<boolean>;
}

function indexFields<T>(entries: Iterable<readonly [string, T]>): (name: string) => T | undefined {
  const exact = new Map<string, T>();
  const paths = new Map<string, T>();
  for (const [name, value] of entries) {
    const path = fieldPath(name);
    if (!exact.has(name)) exact.set(name, value);
    if (!paths.has(path)) paths.set(path, value);
  }
  return name => exact.get(name) ?? paths.get(fieldPath(name));
}

function isEmptyFile(value: unknown): boolean {
  return value instanceof File && value.name === '' && value.size === 0 && value.type === 'application/octet-stream';
}

function equalSubscribedValue(left: HYFormValue | undefined, right: HYFormValue | undefined): boolean {
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((value, i) => value === right[i] || isEmptyFile(value) && isEmptyFile(right[i]));
  }
  return left === right || isEmptyFile(left) && isEmptyFile(right);
}

/** Owns a real light-DOM form so native and form-associated custom controls share one owner. */
export class HYForm extends HTMLElement {
  private readonly _form = document.createElement('form');
  private readonly _disabledFields = document.createElement('fieldset');
  private readonly _observer = new MutationObserver(() => this._adoptChildren());
  private _listeners: AbortController | null = null;
  private _revision = 0;
  private _fieldEpoch = 0;
  private _normalization = new AbortController();
  private _submission = 0;
  private _validatingRevision = -1;
  private readonly _dependencyChanges = new Set<string>();
  private readonly _dependencyRuns = new WeakMap<FormItem, () => boolean>();
  private readonly _fieldRows = new WeakMap<HTMLElement, Map<string, HTMLElement>>();
  private readonly _subscriptions = new Set<FieldSubscription>();
  private readonly _lists = new Map<HTMLElement, HYFormFieldList>();
  private readonly _fieldObserver = new MutationObserver(() => this._scheduleFields());
  private readonly _preserveObserver = new MutationObserver(records => this._updatePreserved(undefined, records));
  private _preserveItems = new Map<FormField, PreservedField>();
  private readonly _preservedValues = new Map<string, DetachedField[]>();
  private _fieldsScheduled = false;
  private _initialValues: HYFormInitialValues = {};
  private _applyInitialOnConnect = false;
  private _hostReset: { event?: Event } | null = null;
  private _formDataCapture: ((event: Event) => void) | null = null;
  private readonly _onFormData = (event: Event): void => {
    if (event.target !== this._form) return;
    const capture = this._formDataCapture;
    this._formDataCapture = null;
    capture?.(event);
  };
  static get observedAttributes(): string[] { return ['layout', 'aria-label', 'autocomplete', 'disabled', 'preserve', 'label-width', 'label-align', 'required-mark']; }
  constructor() {
    super(); const root = this.attachShadow({ mode: 'open' }); const style = document.createElement('style');
    style.textContent = `
      :host { display: block; min-width: 0; color: var(--hy-text-color, #d8e2f2); font: var(--hy-font-size-sm, 12px)/1.5 var(--hy-font-family, system-ui, sans-serif); }
      ::slotted(form) { display: flex; flex-direction: column; gap: var(--hy-form-gap, var(--hy-space-8, 16px)); margin: 0; }
      :host([layout="inline"]) ::slotted(form) { flex-direction: row; flex-wrap: wrap; align-items: flex-start; }
    `;
    this._form.noValidate = true; this._form.setAttribute('part', 'form');
    this._form.addEventListener('formdata', this._onFormData, true);
    this._disabledFields.disabled = true; this._disabledFields.inert = true; this._disabledFields.style.display = 'contents';
    root.append(style, document.createElement('slot'));
  }
  private _stopLocale: (() => void) | null = null;
  connectedCallback(): void {
    this._stopLocale?.();
    this._stopLocale = watchLocale(this, () => this._sync());
    this._adoptChildren(); this._observer.observe(this, { childList: true });
    this._observer.observe(this._form, { childList: true });
    this._preserveObserver.observe(this._form, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['preserve', 'name', 'disabled'] });
    this._listeners?.abort(); this._listeners = new AbortController(); const { signal } = this._listeners;
    const root = this.getRootNode();
    (root instanceof ShadowRoot ? root : this.ownerDocument.defaultView)?.addEventListener('formdata', this._onFormData, { capture: true, signal });
    this._form.addEventListener('submit', this._onSubmit, { signal }); this._form.addEventListener('reset', this._onReset, { signal });
    this._form.addEventListener('input', this._onInput, { signal }); this._form.addEventListener('change', this._onInput, { signal });
    this._form.addEventListener('value-change', this._onInput, { signal });
    this._form.addEventListener('hy-field-state', () => this._scheduleFields(), { signal });
    this._form.addEventListener('click', this._onButtonClick, { signal }); this._form.addEventListener('keydown', this._onKeydown, { signal });
    this._sync();
    if (this._applyInitialOnConnect) {
      this._applyInitialOnConnect = false;
      this.setValues(this._initialValues);
      this._dependencyChanges.clear();
      this._resetInitialFieldStates();
    }
    if (this._subscriptions.size) this._observeFields();
    this._updatePreserved();
    this._scheduleFields();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null; this._observer.disconnect(); this._fieldObserver.disconnect(); this._preserveObserver.disconnect(); this._listeners?.abort(); this._listeners = null; this._submission++; this._revision++; this._fieldEpoch++; }
  attributeChangedCallback(name: string): void {
    if (name === 'disabled') {
      this._revision++;
      this._fieldEpoch++;
      this._syncDisabled();
      if (this.disabled) this.clearValidation();
      this._scheduleFields();
    }
    if (name === 'preserve' && this.isConnected) this._updatePreserved();
    this._sync();
  }
  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(value: boolean) { this.toggleAttribute('disabled', value); }
  get layout(): HYFormLayout { const value = this.getAttribute('layout'); return value === 'horizontal' || value === 'inline' ? value : 'vertical'; }
  set layout(value: HYFormLayout) { this.setAttribute('layout', value); }
  get preserve(): boolean { return this.hasAttribute('preserve') && this.getAttribute('preserve') !== 'false'; }
  set preserve(value: boolean) { if (value) this.setAttribute('preserve', ''); else this.removeAttribute('preserve'); }
  get labelWidth(): string { return this.getAttribute('label-width') ?? ''; }
  set labelWidth(value: string | number) { this.setAttribute('label-width', typeof value === 'number' ? `${value}px` : value); }
  get labelAlign(): 'start' | 'center' | 'end' { const value = this.getAttribute('label-align'); return value === 'end' || value === 'center' ? value : 'start'; }
  set labelAlign(value: 'start' | 'center' | 'end') { this.setAttribute('label-align', value); }
  get requiredMark(): boolean { return this.getAttribute('required-mark') !== 'false'; }
  set requiredMark(value: boolean) { this.setAttribute('required-mark', String(value)); }
  get formElement(): HTMLFormElement { return this._form; }
  get formData(): FormData { return this._captureFormData().formData; }
  get values(): Record<string, HYFormValue> { return readFormValues(this.formData); }
  getFieldValue(path: HYFormPath): HYFormValue | undefined {
    const values = this.values;
    const name = this._pathName(path);
    const key = resolveFieldName(Object.keys(values), name);
    return key === undefined ? undefined : values[key];
  }
  setFieldValue(path: HYFormPath, value: SettableFormValue): void { this.setValues({ [this._pathName(path)]: value }); }
  getFieldState(path: HYFormPath): HYFormFieldState | undefined {
    return this._fieldState(this._findItem(path));
  }
  subscribeField(path: HYFormPath, listener: (snapshot: HYFormFieldSnapshot) => void, immediate = true): () => void {
    const name = this._pathName(path);
    const snapshot = { value: this.getFieldValue(name), state: this.getFieldState(name) };
    const subscription = { name, listener, snapshot };
    this._subscriptions.add(subscription);
    if (this.isConnected) this._observeFields();
    const unsubscribe = (): void => {
      this._subscriptions.delete(subscription);
      if (!this._subscriptions.size) this._fieldObserver.disconnect();
    };
    try { if (immediate) listener(this._copySnapshot(snapshot)); }
    catch (error) { unsubscribe(); throw error; }
    return unsubscribe;
  }
  get initialValues(): HYFormInitialValues { return this._copyValues(this._initialValues); }
  set initialValues(value: HYFormInitialValues) { this.setInitialValues(value); }
  setInitialValues(values: HYFormInitialValues, apply = true): void {
    this._initialValues = this._copyValues(values);
    this._applyInitialOnConnect = apply && !this.isConnected;
    if (apply) {
      this._adoptChildren();
      this.setValues(this._initialValues);
      this._dependencyChanges.clear();
      this._resetInitialFieldStates();
    }
  }
  createFieldList(container: HTMLElement, path: HYFormPath, render: (row: HYFormListRow) => HTMLElement, defaults: readonly HYFormInitialValues[] = []): HYFormFieldList {
    if (this._lists.has(container)) throw new Error('This container already owns a field list.');
    const prefix = this._pathName(path);
    let serial = 0;
    const initial = defaults.map(values => ({ key: String(++serial), defaults: this._copyValues(values) }));
    let rows: readonly ListRow[] = [];
    let updating = false;
    const error = document.createElement('div');
    error.setAttribute('role', 'alert');
    error.hidden = true;
    error.setAttribute('part', 'list-error');
    const update = (next: readonly ListRow[], apply: readonly ListRow[] = [], fresh = false): void => {
      if (updating) throw new Error('Cannot modify a field list while rendering it.');
      this._assertRowContainer(container);
      updating = true;
      try {
        const previous = fresh ? undefined : this._fieldRows.get(container);
        // Render every new row before changing keys, controls, or validation baselines.
        const nodes = new Map(next.map(({ key }) => [key, previous?.get(key) ?? render({ key })]));
        this._reconcileFieldRows(container, nodes);
        rows = next;
        this._applyListDefaults(prefix, rows, nodes, apply);
        if (container.lastChild !== error) container.append(error);
        this._scheduleFields();
      } finally { updating = false; }
    };
    const active = (): void => {
      if (this._lists.get(container) !== list) throw new Error('This field list has been disposed.');
      if (updating) throw new Error('Cannot modify a field list while rendering it.');
    };
    const list: HYFormFieldList = {
      path: prefix,
      get keys() { return rows.map(row => row.key); },
      get error() { return error.textContent ?? ''; },
      add: (values = {}, index = rows.length) => {
        active();
        const row = { key: String(++serial), defaults: this._copyValues(values) };
        const next = [...rows];
        next.splice(Math.min(rows.length, Math.max(0, Math.trunc(index) || 0)), 0, row);
        update(next, [row]);
        return row.key;
      },
      remove: index => {
        active();
        if (!Number.isInteger(index) || index < 0 || index >= rows.length) return;
        update(rows.filter((_, position) => position !== index));
      },
      move: (from, to) => {
        active();
        if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= rows.length || to >= rows.length || from === to) return;
        const next = [...rows];
        next.splice(to, 0, next.splice(from, 1)[0]!);
        update(next);
      },
      setError: message => {
        active();
        if (error.textContent !== message) this._revision++;
        error.textContent = message;
        error.hidden = !message;
      },
      reset: () => {
        active();
        update(initial, initial, true);
        list.setError('');
      },
      dispose: () => {
        if (this._lists.get(container) !== list) return;
        active();
        this._lists.delete(container);
        const nodes = this._fieldRows.get(container);
        this._fieldRows.delete(container);
        for (const row of nodes?.values() ?? []) if (row.parentElement === container) row.remove();
        rows = [];
        error.remove();
        this._revision++;
        this._scheduleFields();
      },
    };
    this._adoptChildren();
    this._lists.set(container, list);
    this._listDefaults.set(list, () => Object.fromEntries(rows.flatMap((row, index) =>
      Object.entries(row.defaults).map(([name, value]) => [`${prefix}[${index}].${name}`, value]))));
    try { update(initial, initial); }
    catch (error) { this._lists.delete(container); throw error; }
    return list;
  }
  private _applyListDefaults(prefix: string, rows: readonly ListRow[], nodes: Map<string, HTMLElement>, apply: readonly ListRow[]): void {
    const initialized = new Set(apply);
    const values: Record<string, SettableFormValue> = Object.create(null);
    rows.forEach((row, index) => {
      const node = nodes.get(row.key)!;
      const fields = [...node.querySelectorAll<HTMLElement>('[data-field]')];
      if (node.hasAttribute('data-field')) fields.unshift(node);
      for (const field of fields) {
        const name = `${prefix}[${index}].${field.dataset.field}`;
        if (field.getAttribute('name') !== name) field.setAttribute('name', name);
      }
      if (initialized.has(row)) {
        for (const [name, value] of Object.entries(row.defaults)) values[`${prefix}[${index}].${name}`] = value;
      }
    });
    if (!apply.length) return;
    if (Object.keys(values).length) this.setValues(values);
    for (const { key } of apply) {
      const row = nodes.get(key)!;
      const items = [...row.querySelectorAll<FormItem>('hy-form-item')];
      if (row.matches('hy-form-item')) items.unshift(row as FormItem);
      for (const item of items) if (item.closest('hy-form') === this) item.resetFieldState?.(true);
    }
  }
  private readonly _listDefaults = new WeakMap<HYFormFieldList, () => HYFormInitialValues>();
  resetFieldStates(paths?: readonly HYFormPath[]): void {
    this._revision++;
    for (const item of this._targetItems(paths?.map(path => this._pathName(path)))) {
      if (item.resetFieldState) item.resetFieldState();
      else item.clearValidation();
    }
  }
  setFieldErrors(errors: Readonly<Record<string, string>>): void {
    this._revision++;
    const items = this._items();
    const normalized = this._resolveValues(errors, items.map(item => item.name));
    for (const item of items) {
      const error = normalized.get(item.name);
      if (error !== undefined) item.setServerError?.(error);
    }
  }
  get structuredValues(): Record<string, unknown> {
    const result: Record<string, unknown> = Object.create(null);
    const containers = new WeakSet<object>([result]);
    for (const [name, value] of Object.entries(this.values)) {
      const path = fieldPath(name).split('.');
      if (path.some(key => !key || ['__proto__', 'constructor', 'prototype', 'length'].includes(key))) continue;
      let target = result;
      for (const [index, key] of path.entries()) {
        if (index === path.length - 1) { target[key] = value; break; }
        const next = path[index + 1]!;
        const existing = target[key];
        if (!existing || typeof existing !== 'object' || !containers.has(existing)) {
          const branch: object = /^\d+$/u.test(next) && Number(next) <= 10000 ? [] : Object.create(null);
          containers.add(branch);
          target[key] = branch;
        }
        target = target[key] as Record<string, unknown>;
      }
    }
    return result;
  }
  setFieldRows(container: HTMLElement, keys: readonly string[], render: (key: string) => HTMLElement): void {
    this._assertRowContainer(container);
    const previous = this._fieldRows.get(container) ?? new Map<string, HTMLElement>();
    const next = new Map([...new Set(keys)].map(key => [key, previous.get(key) ?? render(key)]));
    this._reconcileFieldRows(container, next);
  }
  private _assertRowContainer(container: HTMLElement): void {
    if (!this.contains(container) || container === this._form) throw new Error('Use a dedicated field row container inside the form.');
  }
  private _reconcileFieldRows(container: HTMLElement, next: Map<string, HTMLElement>): void {
    const retained = new Set(next.values());
    for (const row of this._fieldRows.get(container)?.values() ?? []) if (!retained.has(row) && row.parentElement === container) row.remove();
    const rows = [...next.values()];
    const root = container.getRootNode();
    const focus = root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null;
    const pinned = rows.findIndex(row => row.parentElement === container && row.contains(focus));
    // Keep the focused row connected on platforms without state-preserving moves.
    // Rearrange its siblings instead of detaching the live editor.
    let cursor: Node | null = rows[pinned] ?? container.firstChild;
    for (const row of rows.slice(0, Math.max(0, pinned)).reverse()) {
      if (row.parentNode !== container || row.nextSibling !== cursor) this._moveRow(container, row, cursor);
      cursor = row;
    }
    cursor = pinned < 0 ? container.firstChild : rows[pinned]!.nextSibling;
    for (const row of rows.slice(pinned + 1)) {
      if (row !== cursor) this._moveRow(container, row, cursor);
      cursor = row.nextSibling;
    }
    this._fieldRows.set(container, next);
    this._revision++;
  }
  setValues(values: Readonly<Record<string, SettableFormValue>>): void {
    const elements = [...this._form.elements].filter((element): element is HTMLElement => element instanceof HTMLElement);
    const items = this._items();
    const normalized = this._resolveValues(values, [
      ...elements.map(element => element.getAttribute('name') ?? ''), ...items.map(item => item.name),
    ]);
    const before = new Map(items.filter(item => normalized.has(item.name)).map(item => [item, item.value]));
    for (const element of elements) {
      const name = element.getAttribute('name'); if (!name) continue;
      const value = normalized.get(name);
      if (value === undefined) continue;
      const field = element as HTMLElement & { value?: string; checked?: boolean };
      if (isCheckable(field)) {
        field.checked = typeof value === 'boolean' ? value : Array.isArray(value)
          ? value.some(entry => String(entry) === field.value) : String(value) === field.value;
      } else if (field instanceof HTMLInputElement && field.type === 'file') {
        if (value === '') field.value = '';
      } else if (field instanceof HTMLSelectElement && field.multiple && Array.isArray(value)) {
        const selected = new Set(value.map(String));
        for (const option of field.options) option.selected = selected.has(option.value);
      } else if (field.matches('hy-input-tag,hy-transfer') || usesMultipleDates(field)) {
        const values = Array.isArray(value) ? value.map(String) : value === '' ? [] : [String(value)];
        Reflect.set(field, usesMultipleDates(field) ? 'multipleValues' : 'values', values);
      } else if (usesPluralValue(field) && (Array.isArray(value) || value === '')) {
        Reflect.set(field, 'values', value === '' ? [] : [...value]);
      } else if (Array.isArray(value) && (Reflect.get(field, 'multiple') === true || field.matches('hy-cascader,hy-area-picker'))) {
        Reflect.set(field, 'value', [...value]);
      } else if ('value' in field) {
        field.value = String(value ?? '');
      }
    }
    this._revision++;
    this._updatePreserved(new Set(normalized.keys()));
    for (const [item, value] of before) if (!equalFieldValue(value, item.value)) item.setServerError?.('');
    for (const name of normalized.keys()) this._queueDependencies(name);
    this._scheduleFields();
  }
  async validate(): Promise<boolean> {
    return this._validate(this._captureValidation());
  }

  private async _validate(run: FormValidation & FormSnapshot): Promise<boolean> {
    const revision = this._revision;
    this._validatingRevision = revision;
    const items = this._items();
    let results: boolean[];
    try { results = await Promise.all(items.map(item => this._validateItem(item, run))); }
    finally { if (this._validatingRevision === revision) this._validatingRevision = -1; }
    if (!run.current()) return false;
    const listErrors = [...this._lists].filter(([container, list]) => this.contains(container) && list.error);
    const nativeValid = this._form.checkValidity();
    const valid = nativeValid && results.every(Boolean) && !listErrors.length && !Object.keys(run.detachedErrors).length;
    if (!valid) {
      const invalid = items.find(item => item.error);
      if (invalid) {
        if (this.scrollToFirstError) invalid.scrollIntoView({ block: 'nearest' });
        invalid.focus(this.scrollToFirstError ? { preventScroll: true } : undefined);
      } else {
        if (this.scrollToFirstError) {
          const first = this._form.querySelector(':invalid') ?? listErrors[0]?.[0];
          first?.scrollIntoView({ block: 'nearest' });
        }
        this._form.reportValidity();
      }
      const errors: Record<string, string> = Object.create(null) as Record<string, string>;
      Object.assign(errors, run.detachedErrors);
      for (const item of items) if (item.error) errors[item.name] = item.error;
      for (const [, list] of listErrors) errors[list.path] = list.error;
      this.dispatchEvent(new CustomEvent<HYFormInvalidDetail>('form-invalid', { detail: { errors }, bubbles: true, composed: true }));
    }
    return valid;
  }
  async validateFields(paths?: readonly HYFormPath[], options: HYFormValidateOptions = {}): Promise<boolean> {
    const all = this._items();
    const matches = options.recursive && paths ? this._matchPaths(paths, all.map(field => field.name)) : null;
    const items = matches
      ? all.filter(item => matches(item.name))
      : this._targetItems(paths?.map(path => this._pathName(path)));
    return this._validateScoped(
      options.dirty ? items.filter(item => item.dirty) : items, false, options.validateOnly,
    );
  }
  get scrollToFirstError(): boolean { return this.hasAttribute('scroll-to-first-error'); }
  set scrollToFirstError(value: boolean) { this.toggleAttribute('scroll-to-first-error', Boolean(value)); }
  scrollToField(path: HYFormPath, options: ScrollIntoViewOptions = { block: 'nearest' }): boolean {
    const field = this._findItem(path);
    if (!field) return false;
    field.scrollIntoView(options);
    return true;
  }
  async submit(): Promise<boolean> {
    if (this.disabled) return false;
    const submission = ++this._submission;
    const run = this._captureValidation();
    if (!await this._validate(run) || submission !== this._submission || !run.current()) return false;
    const detail = { values: readFormValues(run.formData), formData: run.formData };
    return this.dispatchEvent(new CustomEvent<HYFormSubmitDetail>('form-submit', { detail, bubbles: true, composed: true, cancelable: true }));
  }
  reset(): void {
    if (this._hostReset) return;
    const reset: { event?: Event } = {};
    this._hostReset = reset;
    try { this._form.reset(); }
    finally { this._hostReset = null; }
    if (reset.event && !reset.event.defaultPrevented && this.isConnected) this._finishReset();
  }
  resetFields(paths?: readonly HYFormPath[]): void {
    if (!paths) { this.reset(); return; }
    if (!paths.length) return;
    this._updatePreserved();
    this._revision++;
    this._submission++;
    const elements = [...this._form.elements].filter((element): element is HTMLElement => element instanceof HTMLElement);
    const matches = this._matchPaths(paths, [
      ...elements.map(element => element.getAttribute('name') ?? ''),
      ...this._items().map(item => item.name),
      ...[...this._lists.values()].map(list => list.path),
      ...this._preservedValues.keys(),
    ]);
    for (const name of this._preservedValues.keys()) if (matches(name)) this._preservedValues.delete(name);
    const fields = elements.filter(element => matches(element.getAttribute('name') ?? ''));
    for (const field of fields) {
      const resettable = field as HTMLElement & { formResetCallback?: () => void };
      if (resettable.formResetCallback) resettable.formResetCallback();
      else if (field instanceof HTMLInputElement) {
        if (field.type === 'file') field.value = '';
        else if (isCheckable(field)) field.checked = field.defaultChecked;
        else field.value = field.defaultValue;
      } else if (field instanceof HTMLTextAreaElement) field.value = field.defaultValue;
      else if (field instanceof HTMLSelectElement) {
        for (const option of field.options) option.selected = option.defaultSelected;
        if (!field.multiple && field.selectedIndex < 0) field.selectedIndex = [...field.options].findIndex(option => !option.matches(':disabled'));
      }
    }
    const listDefaults: Record<string, SettableFormValue> = Object.create(null);
    for (const [container, list] of this._lists) {
      if (!this.contains(container)) continue;
      if (matches(list.path)) list.reset();
      Object.assign(listDefaults, this._listDefaults.get(list)?.());
    }
    const names = [...this._form.elements].flatMap(element => {
      const name = element.getAttribute('name') ?? '';
      return matches(name) ? [name] : [];
    });
    const defaults = new Map([...this._resolveValues(listDefaults, names), ...this._resolveValues(this._initialValues, names)]);
    if (defaults.size) this.setValues(Object.fromEntries(defaults));
    for (const name of [...this._dependencyChanges]) if (matches(name)) this._dependencyChanges.delete(name);
    for (const item of this._items()) {
      if (matches(item.name)) item.resetFieldState ? item.resetFieldState(true) : item.clearValidation();
    }
    this._scheduleFields();
  }
  clearValidation(names?: readonly string[]): void {
    for (const item of this._targetItems(names)) item.clearValidation();
  }
  private _items(): FormItem[] { return [...this._form.querySelectorAll<FormItem>('hy-form-item')].filter(item => item.closest('hy-form') === this && typeof item.validate === 'function'); }
  private _resetInitialFieldStates(): void {
    for (const item of this._targetItems(Object.keys(this._initialValues))) {
      if (item.resetFieldState) item.resetFieldState(true);
      else item.clearValidation();
    }
  }
  private _copyValues(values: HYFormInitialValues): HYFormInitialValues {
    return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, Array.isArray(value) ? value.map(item => Array.isArray(item) ? [...item] : item) : value]));
  }
  private _copySnapshot(snapshot: HYFormFieldSnapshot): HYFormFieldSnapshot {
    const { value, state } = snapshot;
    return { value: Array.isArray(value) ? [...value] : value, state: state && { ...state } };
  }
  private _fieldState(item?: FormItem): HYFormFieldState | undefined {
    return item && { touched: item.touched ?? false, dirty: item.dirty ?? false, status: item.status ?? '', error: item.error };
  }
  private _observeFields(): void {
    this._fieldObserver.observe(this._form, { childList: true, subtree: true, attributes: true, attributeFilter: ['name', 'value', 'values', 'checked', 'disabled', 'selected', 'multiple-value', 'range-value'] });
  }
  private _scheduleFields(): void {
    if (!this._subscriptions.size || this._fieldsScheduled) return;
    this._fieldsScheduled = true;
    queueMicrotask(() => {
      this._fieldsScheduled = false;
      if (!this.isConnected || !this._subscriptions.size) return;
      const values = indexFields(Object.entries(this.values));
      const items = indexFields(this._items().map(item => [item.name, item]));
      const states = new Map<FormItem | undefined, HYFormFieldState | undefined>();
      const updates = [...this._subscriptions].map(subscription => {
        const item = items(subscription.name);
        if (!states.has(item)) states.set(item, this._fieldState(item));
        return { subscription, snapshot: { value: values(subscription.name), state: states.get(item) } };
      });
      for (const { subscription, snapshot } of updates) {
        if (!this._subscriptions.has(subscription)) continue;
        const previous = subscription.snapshot;
        if (equalSubscribedValue(snapshot.value, previous.value) && equalFieldValue(snapshot.state, previous.state)) continue;
        subscription.snapshot = snapshot;
        try { subscription.listener(this._copySnapshot(snapshot)); }
        catch (error) { reportError(error); }
      }
    });
  }
  private _pathName(path: HYFormPath): string { return typeof path === 'string' ? path : path.join('.'); }
  private _matchPaths(paths: readonly HYFormPath[], names: readonly string[]): (name: string) => boolean {
    const targets = paths.map(path => {
      const name = this._pathName(path);
      return { exact: resolveFieldName(names, name), prefix: fieldPath(name) };
    });
    return name => Boolean(name) && targets.some(({ exact, prefix }) => name === exact || fieldPath(name).startsWith(prefix + '.'));
  }
  private _findItem(path: HYFormPath): FormItem | undefined {
    return this._targetItems([this._pathName(path)])[0];
  }
  private _targetItems(names?: readonly string[]): FormItem[] {
    const items = this._items();
    if (!names) return items;
    const present = items.map(item => item.name);
    const keys = new Set(names.map(name => resolveFieldName(present, name)));
    return items.filter(item => keys.has(item.name));
  }
  private _resolveValues<T>(values: Readonly<Record<string, T>>, present: readonly string[]): Map<string, T> {
    const result = new Map<string, T>();
    for (const [name, value] of Object.entries(values)) {
      const key = resolveFieldName(present, name);
      if (key !== undefined && (key === name || !Object.hasOwn(values, key))) result.set(key, value);
    }
    return result;
  }
  private _moveRow(container: HTMLElement, row: HTMLElement, before: Node | null): void {
    const movable = container as HTMLElement & { moveBefore?: (node: Node, before: Node | null) => void };
    if (row.parentNode === container && movable.moveBefore) movable.moveBefore(row, before);
    else container.insertBefore(row, before);
  }
  private _captureFormData(): FormSnapshot {
    this._updatePreserved();
    const normalized = new Map<HTMLElement, { value: unknown } | { error: unknown }>();
    const detachedErrors: Record<string, string> = Object.create(null);
    const formData = new FormData();
    if (this.disabled) {
      for (const [name, value] of new FormData(this._form)) formData.append(name, value);
      return { formData, normalized, detachedErrors };
    }

    // Work on the native entry list before ordinary formdata listeners can
    // change its order or replace a name. There is still only one native event.
    const rewrite = (event: Event) => {
      if (event.target !== this._form) return;
      const data = (event as FormDataEvent).formData;
      const counts = new Map<string, number>();
      const contributions = new Map<string, FormDataEntryValue[]>();
      const replacements = new Map<string, Map<number, readonly FormDataEntryValue[]>>();
      for (const field of this._form.elements) {
        if (!(field instanceof HTMLElement)) continue;
        const name = field.getAttribute('name');
        if (!name) continue;
        const count = this._entryCount(field);
        if (!count) continue;
        const index = counts.get(name) ?? 0;
        counts.set(name, index + count);
        const entries = contributions.get(name) ?? [];
        entries.push(...this._detachedEntries(field, readFieldValue(field)));
        contributions.set(name, entries);
        if (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement && ['hidden', 'text', 'search', 'tel', 'url', 'email'].includes(field.type)) {
          const dirname = field.dirName;
          if (dirname) {
            counts.set(dirname, (counts.get(dirname) ?? 0) + 1);
            const entries = contributions.get(dirname) ?? [];
            entries.push(field.matches(':dir(rtl)') ? 'rtl' : 'ltr');
            contributions.set(dirname, entries);
          }
        }
        const item = field.closest<FormItem>('hy-form-item');
        if (!item?.normalizeValue || item.name !== name || item.closest('hy-form') !== this) continue;
        try {
          const value = item.normalizeValue(submissionValue(field, readFieldValue(field)));
          if (!normalized.has(item)) normalized.set(item, { value });
          const at = replacements.get(name) ?? new Map();
          at.set(index, this._normalizeEntries(value));
          for (let offset = 1; offset < count; offset++) at.set(index + offset, []);
          replacements.set(name, at);
        } catch (error) { normalized.set(item, { error }); }
      }

      if (replacements.size) {
        const entries = [...data];
        for (const name of replacements.keys()) {
          const actual = data.getAll(name);
          const expected = contributions.get(name) ?? [];
          // An earlier root capture listener can already have replaced/reordered
          // entries. In that case they no longer belong to these controls.
          if (actual.length !== expected.length || actual.some((value, index) => value !== expected[index] && !(isEmptyFile(value) && isEmptyFile(expected[index])))) replacements.delete(name);
        }
        if (replacements.size) {
          for (const name of new Set(entries.map(([name]) => name))) data.delete(name);
          counts.clear();
          for (const [name, value] of entries) {
            const index = counts.get(name) ?? 0;
            counts.set(name, index + 1);
            for (const entry of replacements.get(name)?.get(index) ?? [value]) data.append(name, entry);
          }
        }
      }
      for (const [name, fields] of this._preservedValues) {
        for (const field of fields) {
          if (field.error !== undefined) detachedErrors[name] = field.error;
          else for (const entry of field.entries) data.append(name, entry);
        }
      }
    };
    const previous = this._formDataCapture;
    this._formDataCapture = rewrite;
    try {
      // Native listeners may retain their FormData instance.
      for (const [name, value] of new FormData(this._form)) formData.append(name, value);
    } finally { this._formDataCapture = previous; }
    return { formData, normalized, detachedErrors };
  }
  private _entryCount(field: FormField): number {
    if (field.disabled || field.matches(':disabled') || field instanceof HTMLFieldSetElement || field instanceof HTMLButtonElement || field instanceof HTMLOutputElement) return 0;
    const selection = selectionEntries.get(field);
    if (selection) return selection.values.length;
    if (isCheckable(field)) return Number(Boolean(field.checked));
    if (field instanceof HTMLInputElement) {
      if (['submit', 'button', 'reset', 'image'].includes(field.type)) return 0;
      if (field.type === 'file') return Math.max(1, field.files?.length ?? 0);
    }
    if (field instanceof HTMLSelectElement) return [...field.selectedOptions].filter(option => !option.matches(':disabled')).length;
    if (field.matches('hy-upload')) return (Reflect.get(field, 'files') as File[] | undefined)?.length ?? 0;
    if (field.matches('hy-select[multiple],hy-tree-select[multiple],hy-transfer,hy-input-tag')) {
      const value = readFieldValue(field);
      return Array.isArray(value) ? value.length : 0;
    }
    return 1;
  }
  private _normalizeEntries(value: ReturnType<NonNullable<FormItem['normalizeValue']>>): readonly FormDataEntryValue[] {
    return value === undefined ? [] : typeof value === 'string' || value instanceof File ? [value] : value;
  }
  [formNormalizerChanged](item: FormItem): void {
    this._revision++;
    this._fieldEpoch++;
    const previous = this._normalization;
    this._normalization = new AbortController();
    for (const field of this._preserveItems.values()) if (field.item === item) field.normalizer = item.normalizeValue;
    previous.abort();
    this._scheduleFields();
  }
  [captureFormValidation](fieldsUnchanged: () => boolean): FormValidation & FormSnapshot {
    const epoch = this._fieldEpoch;
    const { signal } = this._normalization;
    const snapshot = this._captureFormData();
    return {
      ...snapshot,
      signal,
      values: readFormValues(snapshot.formData),
      current: () => this.isConnected && epoch === this._fieldEpoch && fieldsUnchanged(),
    };
  }
  private _captureValidation(): FormValidation & FormSnapshot {
    this._updatePreserved();
    const revision = this._revision;
    const fieldsUnchanged = captureFormFields(this._form);
    return this[captureFormValidation](() => this._revision === revision && fieldsUnchanged());
  }
  private _validateItem(item: FormItem, run: FormValidation): Promise<boolean> {
    return item[validateFormItem]?.(run) ?? item.validate();
  }
  private async _validateScoped(items: FormItem[], automatic = false, validateOnly = false): Promise<boolean> {
    const pending = automatic ? items.filter(item => !this._dependencyRuns.get(item)?.()) : items;
    if (!pending.length) return true;
    const epoch = this._fieldEpoch;
    const { signal } = this._normalization;
    const snapshots = pending.map(item => captureScopedFormFields(this._form, () => [item.name, ...(item.dependencies ?? [])]));
    const { formData, normalized } = this._captureFormData();
    const values = readFormValues(formData);
    const results = await Promise.all(pending.map(async (item, index) => {
      const current = () => this.isConnected && epoch === this._fieldEpoch && snapshots[index]!();
      if (automatic) this._dependencyRuns.set(item, current);
      try {
        return await this._validateItem(item, { values, current, normalized, signal, only: validateOnly }) && current();
      } finally {
        if (this._dependencyRuns.get(item) === current) this._dependencyRuns.delete(item);
      }
    }));
    return results.every(Boolean);
  }
  private _adoptChildren(): void {
    const nodes = [...this.childNodes].filter(node => node !== this._form);
    if (nodes.length) this._form.append(...nodes);
    if (this._form.parentNode !== this) this.append(this._form);
    this._syncDisabled();
  }
  private _updatePreserved(overwritten?: ReadonlySet<string>, records = this._preserveObserver.takeRecords()): void {
    if (this.disabled || !this.isConnected) return;
    if (!this.preserve && !this._preserveItems.size && !this._form.querySelector('hy-form-item[preserve]:not([preserve="false"])')) return;
    const current = new Map<FormField, PreservedField>();
    const mounted = new Map<string, FormField[]>();
    for (const field of this._form.elements) {
      if (!(field instanceof HTMLElement)) continue;
      const item = field.closest<FormItem>('hy-form-item');
      const name = field.getAttribute('name');
      if (!name || item && item.closest('hy-form') !== this) continue;
      if (!mounted.has(name)) mounted.set(name, []);
      mounted.get(name)!.push(field);
      if (item && (item.preserve ?? this.preserve)) {
        const context: Element[] = [];
        for (let node: Element | null = field; node && node !== this._form; node = node.parentElement) context.push(node);
        current.set(field, { name, item, normalizer: item.normalizeValue, context });
      }
    }
    for (const [field, snapshot] of this._preserveItems) {
      if (current.has(field) || this._form.contains(field)) continue;
      const { name, normalizer } = snapshot;
      const raw = field.matches('hy-calendar[range]') ? [...Reflect.get(field, 'multipleValues')] : readFieldValue(field);
      const disabled = this._disabledBeforeRemoval(field, snapshot.context, records);
      const entries = this._detachedEntries(field, raw, disabled);
      let normalized = entries;
      let error = disabled ? undefined : selectionEntries.get(field)?.error;
      if (normalizer && entries.length) {
        try { normalized = [...this._normalizeEntries(normalizer(submissionValue(field, raw)))]; }
        catch (cause) { error = cause instanceof Error && cause.message || hyText(this, 'Validation failed'); }
      }
      const saved = this._preservedValues.get(name) ?? [];
      const kind = field instanceof HTMLInputElement ? `INPUT:${field.type}` : field.tagName;
      saved.push({ source: new WeakRef(field), kind, choice: isCheckable(field) ? field.value : undefined, raw, entries: normalized, ...(error === undefined ? {} : { error }) });
      this._preservedValues.set(name, saved);
    }
    for (const [field, { name }] of current) {
      if (this._preserveItems.has(field)) continue;
      const saved = this._preservedValues.get(name);
      if (!saved) continue;
      const same = saved.findIndex(record => record.source.deref() === field);
      const kind = field instanceof HTMLInputElement ? `INPUT:${field.type}` : field.tagName;
      const choice = isCheckable(field) ? field.value : undefined;
      if (kind === 'INPUT:radio' && mounted.get(name)?.some(other => other !== field && other instanceof HTMLInputElement && other.type === 'radio' && other.checked)) continue;
      const index = same >= 0 ? same : saved.findIndex(record => record.kind === kind && record.choice === choice);
      if (index < 0 || !overwritten?.has(name) && !this._restoreField(field, saved[index]!.raw)) continue;
      saved.splice(index, 1);
      if (!saved.length) this._preservedValues.delete(name);
    }
    for (const [name, saved] of this._preservedValues) {
      const fields = mounted.get(name);
      if (!fields?.length) continue;
      const checkboxes = fields.every(field => field instanceof HTMLInputElement && field.type === 'checkbox' && current.has(field));
      const uncheckedRadios = fields.every(field => field instanceof HTMLInputElement && field.type === 'radio' && !field.checked && current.has(field));
      const remaining = saved.filter(record => checkboxes && record.kind === 'INPUT:checkbox' || uncheckedRadios && record.kind === 'INPUT:radio');
      if (remaining.length) this._preservedValues.set(name, remaining);
      else this._preservedValues.delete(name);
    }
    this._preserveItems = current;
  }
  private _disabledBeforeRemoval(field: FormField, context: readonly Element[], records: readonly MutationRecord[]): boolean {
    // Mutation callbacks run after detachment. Rewind the pending mutations to
    // the last removal, retaining same-turn disabled changes and legend rules.
    const parents = new Map<Node, Node | null>();
    const children = new Map<Node, Node[]>();
    const disabled = new Map<Element, boolean>();
    const ancestry = (): Element[] => {
      const result: Element[] = [];
      for (let node: Node | null = field; node && node !== this._form; node = parents.has(node) ? parents.get(node)! : node.parentNode) {
        if (node instanceof Element) result.push(node);
      }
      return result;
    };
    let previous = [...context];
    for (const record of [...records].reverse()) {
      if (record.type === 'attributes' && record.attributeName === 'disabled' && record.target instanceof Element) {
        disabled.set(record.target, record.oldValue !== null);
      } else if (record.type === 'childList') {
        const list = children.get(record.target) ?? [...record.target.childNodes];
        for (const node of record.addedNodes) {
          const index = list.indexOf(node); if (index >= 0) list.splice(index, 1);
          parents.set(node, null);
        }
        const next = record.nextSibling ? list.indexOf(record.nextSibling) : -1;
        const index = next >= 0 ? next : record.previousSibling ? list.indexOf(record.previousSibling) + 1 : 0;
        list.splice(index, 0, ...record.removedNodes);
        for (const node of record.removedNodes) parents.set(node, record.target);
        children.set(record.target, list);
        const chain = ancestry();
        const last = chain.at(-1);
        if (last && (parents.has(last) ? parents.get(last) : last.parentNode) === this._form) { previous = chain; break; }
      }
    }
    if (disabled.get(field) ?? Boolean(field.disabled || field.hasAttribute('disabled'))) return true;
    return previous.some(ancestor => {
      if (!(ancestor instanceof HTMLFieldSetElement) || !(disabled.get(ancestor) ?? ancestor.disabled)) return false;
      const legend = (children.get(ancestor) ?? [...ancestor.childNodes]).find(node => node instanceof HTMLLegendElement);
      return !legend || !previous.includes(legend as Element);
    });
  }
  private _detachedEntries(field: FormField, raw: unknown, disabled = Boolean(field.disabled || field.matches(':disabled'))): FormDataEntryValue[] {
    if (disabled) return [];
    const selection = selectionEntries.get(field);
    if (selection) return selection.values;
    if (isCheckable(field)) return raw ? [String(field.value ?? 'on')] : [];
    if (field.matches('hy-upload')) return [...(Reflect.get(field, 'files') as File[] ?? [])];
    if (field instanceof HTMLInputElement && field.type === 'file' && Array.isArray(raw) && !raw.length) return [new File([], '', { type: 'application/octet-stream' })];
    if (field.matches('hy-cascader,hy-area-picker,hy-date-picker[range],hy-date-picker-panel[range],hy-time-picker[range],hy-range[range]') || usesMultipleDates(field) && !field.matches('hy-calendar')) return [JSON.stringify(raw)];
    const values = field instanceof HTMLSelectElement ? [...field.selectedOptions].filter(option => !option.matches(':disabled')).map(option => option.value) : raw;
    return (Array.isArray(values) ? values : [values]).flatMap<FormDataEntryValue>(value =>
      value instanceof File ? [value] : typeof value === 'string' || typeof value === 'number' ? [String(value)] : []);
  }
  private _restoreField(field: FormField, raw: unknown): boolean {
    if (field.matches('hy-upload') && Array.isArray(raw)) field.fileList = raw;
    else if (isCheckable(field)) field.checked = Boolean(raw);
    else if (field instanceof HTMLInputElement && field.type === 'file') {
      if (!Array.isArray(raw) || raw.some(file => !(file instanceof File))) return false;
      const transfer = new DataTransfer();
      for (const file of raw) transfer.items.add(file);
      field.files = transfer.files;
    } else if (field instanceof HTMLSelectElement && field.multiple && Array.isArray(raw)) {
      for (const option of field.options) option.selected = raw.includes(option.value);
    } else if (usesMultipleDates(field) || field.matches('hy-calendar[range]')) Reflect.set(field, 'multipleValues', raw);
    else if (usesPluralValue(field) || field.matches('hy-input-tag,hy-transfer,hy-tree-select[multiple]')) {
      Reflect.set(field, 'values', raw);
    } else if ('value' in field && raw !== undefined) field.value = field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement ? String(raw ?? '') : raw;
    else return false;
    return true;
  }
  private _syncDisabled(): void {
    if (this.disabled) {
      const fields = [...this._form.childNodes].filter(node => node !== this._disabledFields);
      if (this._disabledFields.parentNode !== this._form) this._form.append(this._disabledFields);
      if (fields.length) this._disabledFields.append(...fields);
    } else if (this._disabledFields.parentNode === this._form) {
      this._disabledFields.replaceWith(...this._disabledFields.childNodes);
    }
    this._form.setAttribute('aria-disabled', String(this.disabled));
  }
  private _sync(): void {
    this._form.setAttribute('aria-label', this.getAttribute('aria-label') || hyText(this, 'Form'));
    this._form.autocomplete = this.getAttribute('autocomplete') === 'off' ? 'off' : 'on';
    this._form.style.setProperty('--hy-form-item-columns', this.layout === 'horizontal' ? 'var(--hy-form-label-width, 120px) minmax(0,1fr)' : 'minmax(0,1fr)');
    this._form.style.setProperty('--hy-form-control-column', this.layout === 'horizontal' ? '2' : '1');
    this._form.style.setProperty('--hy-form-label-width', CSS.supports('width', this.labelWidth) ? this.labelWidth : '');
    this._form.style.setProperty('--hy-form-label-align', this.labelAlign);
    this._form.style.setProperty('--hy-form-required-mark', this.requiredMark ? '' : 'none');
  }
  private _queueDependencies(name: string): void {
    if (!name) return;
    const scheduled = this._dependencyChanges.size > 0;
    this._dependencyChanges.add(name);
    if (scheduled) return;
    queueMicrotask(() => {
      const names = new Set(this._dependencyChanges);
      this._dependencyChanges.clear();
      if (!this.isConnected || this._validatingRevision === this._revision) return;
      const present = [...this._form.elements].map(field => field.getAttribute('name') ?? '');
      const dependents = this._items().filter(item => item.dependencies?.some(dependency => names.has(resolveFieldName(present, dependency) ?? dependency)));
      void this._validateScoped(dependents, true);
    });
  }
  private _onInput = (event: Event): void => {
    if (event.type !== 'value-change' && usesCommittedValueEvents(event.target)) return;
    this._revision++;
    const name = event.target instanceof HTMLElement ? event.target.getAttribute('name') ?? '' : '';
    this._updatePreserved(name ? new Set([name]) : undefined);
    this._scheduleFields();
    this._queueDependencies(name);
  };
  private _onSubmit = (event: SubmitEvent): void => { event.preventDefault(); void this.submit(); };
  private _onReset = (event: Event): void => {
    if (this._hostReset) { this._hostReset.event = event; return; }
    queueMicrotask(() => {
      if (!event.defaultPrevented && this.isConnected) this._finishReset();
    });
  };
  private _finishReset(): void {
    this._revision++; this._fieldEpoch++; this._submission++;
    this._preservedValues.clear();
    this._preserveItems.clear();
    for (const [container, list] of this._lists) if (this.contains(container)) list.reset();
    if (Object.keys(this._initialValues).length) this.setValues(this._initialValues);
    this._dependencyChanges.clear();
    for (const item of this._items()) item.resetFieldState ? item.resetFieldState(true) : item.clearValidation();
    this._updatePreserved();
    this._scheduleFields();
    this.dispatchEvent(new Event('form-reset', { bubbles: true, composed: true }));
  }
  private _onButtonClick = (event: MouseEvent): void => {
    if (this.disabled) return;
    const button = event.composedPath().find(node => node instanceof HTMLElement && node.tagName === 'HY-BUTTON') as HTMLElement | undefined;
    if (!button || event.defaultPrevented || button.hasAttribute('disabled') || button.hasAttribute('loading')) return;
    if (button.getAttribute('type') === 'submit') { event.preventDefault(); this._form.requestSubmit(); }
    else if (button.getAttribute('type') === 'reset') { event.preventDefault(); this.reset(); }
  };
  private _onKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229 || event.defaultPrevented || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    const target = event.composedPath()[0];
    const root = target instanceof HTMLInputElement ? target.getRootNode() : null;
    if (root instanceof ShadowRoot && root.host.matches('hy-input,hy-input-otp')) { event.preventDefault(); this._form.requestSubmit(); }
  };
}
export function defineFormComponents(): void { if (!customElements.get('hy-form')) customElements.define('hy-form', HYForm); }
