import { hyText, watchLocale } from './internal/locale.js';
import { finiteNumber } from './internal/numbers.js';
import { captureFormValidation, captureScopedFormFields, equalControlValue, formNormalizerChanged, readFieldValue, readFormValues, submissionValue, usesCommittedValueEvents, validateFormItem, type FormValidation } from './internal/form-control.js';

export type HYFormItemStatus = '' | 'validating' | 'success' | 'error';
export type HYFormValidateTrigger = 'blur' | 'change' | 'submit';
export type HYFormValueNormalizer = (value: unknown) => FormDataEntryValue | readonly FormDataEntryValue[] | undefined;
export interface HYFormRuleContext { readonly values: Readonly<Record<string, FormDataEntryValue | FormDataEntryValue[]>>; }
export interface HYFormRule {
  required?: boolean;
  min?: number;
  max?: number;
  pattern?: RegExp;
  message?: string;
  validator?: (value: unknown, signal: AbortSignal, context: HYFormRuleContext) => void | string | Promise<void | string>;
}
export interface HYFormItemValidateDetail { name: string; valid: boolean; error: string; }
type Field = HTMLElement & { value?: unknown; checked?: boolean; files?: unknown; fileList?: unknown; disabled?: boolean; validationMessage?: string; checkValidity?: () => boolean };

export class HYFormItem extends HTMLElement {
  private readonly _label = document.createElement('label');
  private readonly _labelText = document.createElement('span');
  private readonly _labelHint = document.createElement('slot');
  private readonly _helpSlot = document.createElement('slot');
  private readonly _helpText = document.createElement('span');
  private readonly _slot = document.createElement('slot');
  private readonly _help = document.createElement('div');
  private readonly _error = document.createElement('div');
  private readonly _pending = document.createElement('div');
  private _rules: HYFormRule[] = [];
  private _status: HYFormItemStatus = '';
  private _serverError = '';
  private _rejectedValue: unknown;
  private _touched = false;
  private _initialValue: unknown;
  private _hasInitialValue = false;
  private _validation: AbortController | null = null;
  private readonly _validations = new Map<AbortController, { only: boolean; current: () => boolean }>();
  private readonly _validationObserver = new MutationObserver(() => this._cancelStaleValidations());
  private _validationTimer: ReturnType<typeof setTimeout> | undefined;
  private _normalizeValue: HYFormValueNormalizer | null = null;
  private _listeners: AbortController | null = null;
  private _observer: MutationObserver | null = null;
  private _managed = new Map<HTMLElement, Map<string, string | null>>();
  static get observedAttributes(): string[] { return ['label', 'name', 'required', 'help', 'error', 'dependencies', 'validate-trigger', 'validate-debounce', 'validate-first']; }

  constructor() {
    super(); const root = this.attachShadow({ mode: 'open' }); const style = document.createElement('style');
    style.textContent = `
      :host { display: block; min-width: 0; color: var(--hy-text-color, #d8e2f2); font: var(--hy-font-size-sm, 12px)/1.5 var(--hy-font-family, system-ui, sans-serif); }
      .field { display: grid; grid-template-columns: var(--hy-form-item-columns, minmax(0,1fr)); gap: var(--hy-space-3, 6px) var(--hy-space-6, 12px); align-items: start; } label { font-weight: 500; cursor: pointer; text-align: var(--hy-form-label-align, start); }
      .control, .help, .error, .pending { grid-column: var(--hy-form-control-column, 1); }
      :host([required]) label::before { content: var(--hy-form-required-mark, '* '); color: var(--hy-error-color, #d95d72); }
      .help { color: var(--hy-secondary-text-color, #aebbd0); } .error { color: var(--hy-error-color, #d95d72); white-space: pre-line; } .pending { color: var(--hy-muted-text-color, #8290a3); }
      [hidden] { display: none !important; } ::slotted(*) { min-width: 0; }
    `;
    const field = document.createElement('div'); field.className = 'field'; field.part.add('field');
    this._label.part.add('label'); this._help.className = 'help'; this._help.part.add('help');
    this._labelHint.name = 'label-hint'; this._labelHint.part.add('label-hint'); this._label.append(this._labelText, this._labelHint);
    this._helpSlot.name = 'help'; this._helpSlot.append(this._helpText); this._help.append(this._helpSlot);
    this._error.className = 'error'; this._error.part.add('error'); this._error.setAttribute('role', 'alert');
    this._pending.className = 'pending'; this._pending.part.add('pending'); this._pending.setAttribute('role', 'status'); this._pending.textContent = 'Validating…';
    const control = document.createElement('div'); control.className = 'control'; control.part.add('control'); control.append(this._slot);
    field.append(this._label, control, this._help, this._error, this._pending); root.append(style, field);
  }
  private _stopLocale: (() => void) | null = null;
  connectedCallback(): void {
    this._stopLocale?.();
    this._stopLocale = watchLocale(this, () => this._sync());
    if (!this._hasInitialValue && this._field()) {
      this._initialValue = this.value;
      this._hasInitialValue = true;
    }
    this._listeners?.abort(); this._listeners = new AbortController(); const { signal } = this._listeners;
    this._label.addEventListener('click', () => this.focus(), { signal });
    this.addEventListener('input', this._onInput, { signal }); this.addEventListener('change', this._onChange, { signal }); this.addEventListener('focusout', this._onBlur, { signal });
    this.addEventListener('value-change', event => {
      const field = event.target as HTMLElement | null;
      if (usesCommittedValueEvents(field) || field && ['HY-SELECT', 'HY-DATE-PICKER', 'HY-TIME-PICKER', 'HY-CASCADER', 'HY-AREA-PICKER', 'HY-RANGE', 'HY-INPUT-NUMBER'].includes(field.tagName)) this._onInput(event);
    }, { signal });
    this._slot.addEventListener('slotchange', this._sync, { signal });
    this._labelHint.addEventListener('slotchange', this._sync, { signal });
    this._helpSlot.addEventListener('slotchange', this._sync, { signal });
    const form = this.closest('form');
    for (const type of ['input', 'change', 'value-change']) form?.addEventListener(type, this._cancelStaleValidations, { signal });
    this._observer = new MutationObserver(this._sync); this._observer.observe(this, { childList: true, characterData: true, subtree: true }); this._sync();
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null; clearTimeout(this._validationTimer); this._abortValidations(); this._validationObserver.disconnect(); this._listeners?.abort(); this._observer?.disconnect(); this._observer = null; this._restoreManaged(); }
  attributeChangedCallback(name: string): void {
    if (name.startsWith('validate-')) clearTimeout(this._validationTimer);
    if (['name', 'required', 'dependencies', 'validate-first'].includes(name)) this._abortValidations();
    this._sync();
  }
  get label(): string { return this.getAttribute('label') ?? ''; }
  set label(value: string) { this.setAttribute('label', value); }
  get name(): string { return this.getAttribute('name') ?? this._field()?.getAttribute('name') ?? ''; }
  set name(value: string) { this.setAttribute('name', value); }
  get required(): boolean { return this.hasAttribute('required'); }
  set required(value: boolean) { this.toggleAttribute('required', value); }
  get help(): string { return this.getAttribute('help') ?? ''; }
  set help(value: string) { this.setAttribute('help', value); }
  get error(): string { return this.getAttribute('error') ?? ''; }
  set error(value: string) { if (value) this.setAttribute('error', value); else this.removeAttribute('error'); }
  get status(): HYFormItemStatus { return this.error ? 'error' : this._status; }
  get touched(): boolean { return this._touched; }
  get dirty(): boolean { return !equalControlValue(this._field(), this._initialValue, this.value); }
  get dependencies(): string[] { return (this.getAttribute('dependencies') ?? '').split(/\s*,\s*/u).filter(Boolean); }
  set dependencies(value: readonly string[]) { this.setAttribute('dependencies', value.join(',')); }
  setServerError(message: string): void {
    this.clearValidation();
    this._serverError = message;
    if (message) this._rejectedValue = this.value;
    this.error = message;
  }
  resetFieldState(rebase = false): void {
    if (rebase) this._initialValue = this.value;
    this._touched = false;
    this.clearValidation();
  }
  get rules(): HYFormRule[] { return this._rules.map(rule => ({ ...rule })); }
  set rules(value: HYFormRule[]) { this._validation?.abort(); this._rules = Array.isArray(value) ? value.map(rule => ({ ...rule })) : []; this.clearValidation(); }
  get validateTrigger(): HYFormValidateTrigger { return this.validateTriggers[0] ?? 'blur'; }
  set validateTrigger(value: HYFormValidateTrigger) { this.setAttribute('validate-trigger', value); }
  get validateTriggers(): readonly HYFormValidateTrigger[] {
    const triggers = (this.getAttribute('validate-trigger') ?? '').split(/[\s,]+/).filter((value): value is HYFormValidateTrigger => value === 'blur' || value === 'change' || value === 'submit');
    return triggers.length ? [...new Set(triggers)] : ['blur'];
  }
  set validateTriggers(value: readonly HYFormValidateTrigger[]) { this.setAttribute('validate-trigger', value.length ? value.join(' ') : 'submit'); }
  get validateDebounce(): number { return Math.max(0, Math.min(60_000, finiteNumber(this.getAttribute('validate-debounce'), 0))); }
  set validateDebounce(value: number) { this.setAttribute('validate-debounce', String(value)); }
  get validateFirst(): boolean { return this.getAttribute('validate-first') !== 'false'; }
  set validateFirst(value: boolean) { this.setAttribute('validate-first', String(Boolean(value))); }
  get value(): unknown {
    return readFieldValue(this._field());
  }
  get normalizeValue(): HYFormValueNormalizer | null { return this._normalizeValue; }
  set normalizeValue(value: HYFormValueNormalizer | null) {
    const next = typeof value === 'function' ? value : null;
    if (next === this._normalizeValue) return;
    this._abortValidations();
    this._normalizeValue = next;
    this.toggleAttribute('data-hy-form-normalize', Boolean(this._normalizeValue));
    const owner = this.closest<HTMLElement & { [formNormalizerChanged]?: (item: HYFormItem) => void }>('hy-form');
    owner?.[formNormalizerChanged]?.(this);
  }
  get preserve(): boolean | undefined { return this.hasAttribute('preserve') ? this.getAttribute('preserve') !== 'false' : undefined; }
  set preserve(value: boolean | undefined) { if (value === undefined) this.removeAttribute('preserve'); else this.setAttribute('preserve', String(value)); }
  override focus(options?: FocusOptions): void { this._field()?.focus(options); }
  private _abortValidations(): void { for (const validation of this._validations.keys()) validation.abort(); }
  private _cancelStaleValidations = (): void => {
    for (const [validation, task] of this._validations) if (!task.current()) validation.abort();
  };
  clearValidation(): void { clearTimeout(this._validationTimer); this._abortValidations(); this._validation?.abort(); this._validation = null; this._status = ''; this._serverError = ''; this._rejectedValue = undefined; this.error = ''; this._sync(); }

  async validate(): Promise<boolean> {
    const form = this.closest('form');
    const current = form ? captureScopedFormFields(form, () => [this._field()?.getAttribute('name') ?? this.name, ...this.dependencies]) : () => true;
    if (!this._rules.some(rule => rule.validator)) return this[validateFormItem]({ values: Object.create(null), current });
    const owner = this.closest<HTMLElement & { [captureFormValidation]?: (current: () => boolean) => FormValidation }>('hy-form');
    const run = owner?.[captureFormValidation]?.(current);
    if (run) return this[validateFormItem](run);
    const values = form ? readFormValues(new FormData(form)) : Object.create(null);
    return this[validateFormItem]({ values, current });
  }

  async [validateFormItem](run: FormValidation): Promise<boolean> {
    const validation = new AbortController();
    const { signal } = validation;
    for (const [previous, task] of this._validations) if (!run.only || task.only) previous.abort();
    if (!run.only) { clearTimeout(this._validationTimer); this._validation?.abort(); this._validation = validation; }
    const field = this._field(); const rawValue = this.value;
    if (!field || field.disabled || field.matches(':disabled')) { if (!run.only) this.clearValidation(); return true; }
    if (this._serverError) return false;
    this._validations.set(validation, { only: Boolean(run.only), current: () => this.isConnected && run.current()
      && field === this._field() && !field.disabled && !field.matches(':disabled') && equalControlValue(field, rawValue, this.value) });
    this._validationObserver.observe(this.closest('form') ?? this, { childList: true, subtree: true, attributes: true });
    if (!run.only) { this._status = 'validating'; this.error = ''; this._sync(); }
    const errors: string[] = [];
    const rules = this.required ? [{ required: true, message: hyText(this, '{0} is required', this.label || this.name || 'This field') }, ...this._rules] : this._rules;
    const context: HYFormRuleContext = { values: run.values };
    const invalidate = () => validation.abort();
    if (run.signal?.aborted) invalidate();
    else run.signal?.addEventListener('abort', invalidate, { once: true, signal });
    try {
      const normalized = run.normalized?.get(this);
      if (normalized && 'error' in normalized) throw normalized.error;
      const submitted = submissionValue(field, rawValue);
      const value = normalized ? normalized.value : this.normalizeValue ? this.normalizeValue(submitted) : submitted;
      for (const rule of rules) {
        let error = '';
        const empty = value === undefined || value === null || value === false || typeof value === 'string' && !value.trim() || Array.isArray(value) && value.length === 0;
        const length = typeof value === 'number' ? value : typeof value === 'string' || Array.isArray(value) ? value.length : 0;
        if (rule.required && empty) error = rule.message || hyText(this, 'This field is required');
        else if (!empty && rule.min !== undefined && length < rule.min) error = rule.message || hyText(this, 'Minimum: {0}', rule.min);
        else if (!empty && rule.max !== undefined && length > rule.max) error = rule.message || hyText(this, 'Maximum: {0}', rule.max);
        else if (!empty && rule.pattern) { rule.pattern.lastIndex = 0; if (!rule.pattern.test(String(value))) error = rule.message || hyText(this, 'Invalid format'); }
        if (!error && rule.validator) {
          if (signal.aborted) break;
          let stop!: () => void;
          const stopped = new Promise<void>(resolve => { stop = resolve; });
          signal.addEventListener('abort', stop, { once: true });
          try { error = await Promise.race([rule.validator(value, signal, context), stopped]) || ''; }
          catch (cause) { error = cause instanceof Error ? cause.message : hyText(this, 'Validation failed'); }
          finally { signal.removeEventListener('abort', stop); }
          if (!run.current()) break;
        }
        if (signal.aborted || !this.isConnected) break;
        if (error) {
          errors.push(error);
          if (this.validateFirst) break;
        }
      }
      if (!signal.aborted && !errors.length && (run.only && 'validity' in field ? !(field.validity as ValidityState).valid : field.checkValidity && !field.checkValidity())) {
        errors.push(field.validationMessage || hyText(this, 'Invalid value'));
      }
    } catch (cause) { if (!signal.aborted) errors.push(cause instanceof Error ? cause.message : hyText(this, 'Validation failed')); }
    finally {
      run.signal?.removeEventListener('abort', invalidate);
      this._validations.delete(validation);
      if (!this._validations.size) this._validationObserver.disconnect();
    }
    if (signal.aborted || !this.isConnected) {
      if (this._validation === validation && this._status === 'validating') { this._validation = null; this._status = ''; this._sync(); }
      return false;
    }
    if (!run.current() || field !== this._field() || field.disabled || field.matches(':disabled') || !equalControlValue(field, rawValue, this.value)) {
      if (!run.only) this.clearValidation();
      return false;
    }
    const error = errors.join('\n');
    if (run.only) return !error;
    this._status = error ? 'error' : 'success'; this.error = error; this._sync();
    this.dispatchEvent(new CustomEvent<HYFormItemValidateDetail>('field-validate', { detail: { name: this.name, valid: !error, error }, bubbles: true, composed: true }));
    return !error;
  }

  private _field(): Field | null {
    return [...this.querySelectorAll<Field>('input,textarea,select,[name],hy-input,hy-input-number,hy-select,hy-checkbox,hy-radio,hy-switch,hy-mentions,hy-upload,hy-auto-complete,hy-tree-select,hy-date-picker,hy-date-picker-panel,hy-time-picker,hy-time-select,hy-cascader,hy-area-picker,hy-selector,hy-range,hy-calendar,hy-color-picker,hy-color-picker-panel,hy-input-otp,hy-input-tag,hy-transfer')]
      .find(field => field.closest('hy-form-item') === this && field.tagName !== 'HY-FORM-ITEM') ?? null;
  }
  private _manage(node: HTMLElement, name: string, value: string | null): void {
    let attributes = this._managed.get(node);
    if (!attributes) { attributes = new Map(); this._managed.set(node, attributes); }
    if (!attributes.has(name)) attributes.set(name, node.getAttribute(name));
    if (value === null) { if (node.hasAttribute(name)) node.removeAttribute(name); }
    else if (node.getAttribute(name) !== value) node.setAttribute(name, value);
  }
  private _restoreManaged(keep: ReadonlySet<HTMLElement> = new Set()): void {
    for (const [node, attributes] of this._managed) {
      if (keep.has(node)) continue;
      for (const [name, value] of attributes) {
        if (value === null) node.removeAttribute(name);
        else node.setAttribute(name, value);
      }
      this._managed.delete(node);
    }
  }
  private _lastFieldState = '';
  private _notifyState(): void {
    const state = JSON.stringify([this.touched, this.dirty, this.status, this.error]);
    if (state === this._lastFieldState || !this.isConnected) return;
    this._lastFieldState = state;
    this.dispatchEvent(new Event('hy-field-state', { bubbles: true, composed: true }));
  }
  private _sync = (): void => {
    this._notifyState();
    this._labelText.textContent = this.label; this._label.hidden = !this.label && !this._labelHint.assignedNodes().length;
    this._helpText.textContent = this.help; this._help.hidden = (!this.help && !this._helpSlot.assignedNodes().length) || Boolean(this.error);
    this._error.textContent = this.error; this._error.hidden = !this.error;
    this._pending.textContent = hyText(this, 'Validating…');
    this._pending.hidden = this._status !== 'validating';
    const field = this._field();
    if (!field || !this.isConnected) { this._restoreManaged(); return; }
    const root = field.shadowRoot;
    const controls = root ? [...root.querySelectorAll<HTMLElement>(
      'input:not([type="file"]),textarea,select,[part~="trigger"],[part~="handle"]',
    )].filter(control => !control.closest('[part~="panel"],[part~="tag"],[part~="selected-paths"]')) : [field];
    if (!controls.length) controls.push(field);
    this._restoreManaged(new Set([field, ...controls]));
    if (this.hasAttribute('name') && (!field.hasAttribute('name') || this._managed.get(field)?.has('name'))) this._manage(field, 'name', this.getAttribute('name'));
    if (this.label && (!field.hasAttribute('aria-label') || this._managed.get(field)?.has('aria-label'))) this._manage(field, 'aria-label', this.label);
    const help = [this.help, ...this._helpSlot.assignedNodes({ flatten: true }).map(node => node.textContent?.trim())].filter(Boolean).join(' ');
    for (const native of controls) {
      this._manage(native, 'aria-invalid', this.error ? 'true' : null);
      const managed = this._managed.get(native);
      const original = managed?.has('aria-description') ? managed.get('aria-description') : native.getAttribute('aria-description');
      const description = [...new Set([original, this.error, help].filter(Boolean))].join(' ');
      this._manage(native, 'aria-description', description || null);
      this._manage(native, 'aria-busy', this._status === 'validating' ? 'true' : null);
    }
  };
  private _isOwnEvent(event: Event): boolean { return event.target instanceof Element && event.target.closest('hy-form-item') === this; }
  private _scheduleValidation(): void {
    clearTimeout(this._validationTimer);
    const delay = this.validateDebounce;
    if (delay) this._validationTimer = setTimeout(() => { void this.validate(); }, delay);
    else void this.validate();
  }
  private _onInput = (event: Event): void => {
    if (!this._isOwnEvent(event) || event.type !== 'value-change' && usesCommittedValueEvents(event.target)) return;
    this._touched = true;
    if (this._serverError && !equalControlValue(this._field(), this._rejectedValue, this.value)) this.clearValidation();
    this._abortValidations(); this._validation?.abort(); this._validation = null;
    if (this._status === 'validating') { this._status = ''; this._sync(); }
    clearTimeout(this._validationTimer);
    if (this.validateTriggers.includes('change') && !(event instanceof InputEvent && event.isComposing)) this._scheduleValidation();
  };
  private _onChange = (event: Event): void => { this._onInput(event); };
  private _onBlur = (event: FocusEvent): void => {
    if (!this._isOwnEvent(event)) return;
    this._touched = true;
    this._notifyState();
    if (this.validateTriggers.includes('blur')) this._scheduleValidation();
  };
}
export function defineFormItemComponents(): void { if (!customElements.get('hy-form-item')) customElements.define('hy-form-item', HYFormItem); }
