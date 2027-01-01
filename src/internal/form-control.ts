type NativeControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type ControlHost = HTMLElement & { value: string; checked?: boolean; indeterminate?: boolean };

type Field = HTMLElement & { value?: unknown; checked?: boolean; fileList?: unknown; disabled?: boolean };
export const validateFormItem = Symbol('validateFormItem');
export const captureFormValidation = Symbol('captureFormValidation');
export const formNormalizerChanged = Symbol('formNormalizerChanged');
export type FormValues = Record<string, FormDataEntryValue | FormDataEntryValue[]>;
export interface FormValidation {
  readonly values: FormValues;
  readonly current: () => boolean;
  readonly signal?: AbortSignal;
  readonly only?: boolean;
  readonly normalized?: ReadonlyMap<HTMLElement, { value: unknown } | { error: unknown }>;
}

export function isCheckable(field: Field): boolean {
  return field instanceof HTMLInputElement
    ? field.type === 'checkbox' || field.type === 'radio'
    : typeof field.checked === 'boolean';
}

// Keep the actual successful values separate from the editable selection.
export const selectionEntries = new WeakMap<HTMLElement, { values: string[]; error?: string }>();

/** Keep disabled choices for editing but exclude them from validation and normalization. */
export function submissionValue(field: HTMLElement, raw: unknown): unknown {
  const selection = selectionEntries.get(field);
  if (!selection || field.tagName !== 'HY-SELECTOR') return raw;
  return Array.isArray(raw) ? [...selection.values] : selection.values[0] ?? '';
}

export function usesPluralValue(field: HTMLElement): boolean {
  return (field.matches('hy-select,hy-cascader,hy-area-picker,hy-selector') && Reflect.get(field, 'multiple') === true)
    || (field.matches('hy-date-picker,hy-date-picker-panel,hy-time-picker,hy-range,hy-calendar') && Reflect.get(field, 'range') === true);
}

export function readFieldValue(field: Field | null): unknown {
  if (!field) return undefined;
  if (field.tagName === 'HY-UPLOAD') return field.fileList;
  if (isCheckable(field)) return field.checked;
  if (field instanceof HTMLInputElement) {
    if (field.type === 'file') return [...(field.files ?? [])];
    if (field.type === 'number' && Number.isFinite(field.valueAsNumber)) return field.valueAsNumber;
  }
  if (field instanceof HTMLSelectElement && field.multiple) return [...field.selectedOptions].map(option => option.value);
  if (usesMultipleDates(field)) return Reflect.get(field, 'multipleValues');
  return usesPluralValue(field) ? Reflect.get(field, 'values') : field.value;
}

export function usesMultipleDates(field: HTMLElement): boolean {
  return field.matches(':is(hy-date-picker,hy-date-picker-panel,hy-calendar)[multiple]:not([range]):not([picker="datetime"])');
}

export function equalFieldValue(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((value, index) => equalFieldValue(value, right[index]));
  }
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object'
    || Object.getPrototypeOf(left) !== Object.prototype || Object.getPrototypeOf(right) !== Object.prototype) return false;
  const record = right as Record<string, unknown>;
  const entries = Object.entries(left);
  return entries.length === Object.keys(record).length && entries.every(([key, value]) =>
    Object.hasOwn(record, key) && Object.is(value, record[key]));
}

function comparableValue(field: Field | null, value: unknown): unknown {
  if (field?.tagName !== 'HY-UPLOAD' || !Array.isArray(value)) return value;
  // Progress, status and transport responses don't change the submitted file list.
  return value.map(({ uid, file, name, url }) => [uid, file, name, url]);
}

export function equalControlValue(field: Field | null, left: unknown, right: unknown): boolean {
  return equalFieldValue(comparableValue(field, left), comparableValue(field, right));
}

export function readFormValues(data: FormData): FormValues {
  const values: FormValues = Object.create(null);
  for (const [name, value] of data) {
    const previous = values[name];
    if (Array.isArray(previous)) previous.push(value);
    else values[name] = previous === undefined ? value : [previous, value];
  }
  return values;
}

export function captureFormFields(form: HTMLFormElement, includes: (field: HTMLElement) => boolean = () => true): () => boolean {
  const readFields = () => [...form.elements].filter((field): field is Field => field instanceof HTMLElement && includes(field));
  const fields = readFields();
  const read = (field: Field): unknown[] => [
    field.getAttribute('name'), field.matches(':disabled'), field.disabled, field.getAttribute('type'),
    isCheckable(field) ? field.value : undefined, comparableValue(field, readFieldValue(field)),
    selectionEntries.get(field)?.values, selectionEntries.get(field)?.error,
  ];
  const values = fields.map(read);
  return () => {
    const current = readFields();
    return fields.length === current.length && fields.every((field, index) =>
      field === current[index] && equalFieldValue(values[index], read(field)));
  };
}

export const fieldPath = (name: string): string => name.replace(/\[(\d+)\]/gu, '.$1');

export function resolveFieldName(present: readonly string[], name: string): string | undefined {
  return present.includes(name) ? name : present.find(candidate => fieldPath(candidate) === fieldPath(name));
}

export function usesCommittedValueEvents(target: EventTarget | null): boolean {
  return target instanceof Element && target.matches('hy-calendar,hy-color-picker,hy-color-picker-panel,hy-date-picker-panel,hy-input-otp,hy-input-tag,hy-selector,hy-time-select,hy-transfer');
}

export function captureScopedFormFields(form: HTMLFormElement, scope: () => readonly string[]): () => boolean {
  const resolve = (names: readonly string[]): Set<string> => {
    const present = [...form.elements].map(field => field.getAttribute('name') ?? '');
    return new Set(names.map(name => resolveFieldName(present, name) ?? name));
  };
  const names = scope().filter(Boolean);
  const resolved = resolve(names);
  const fieldsCurrent = captureFormFields(form, field => resolved.has(field.getAttribute('name') ?? ''));
  return () => {
    if (!equalFieldValue(names, scope().filter(Boolean))) return false;
    const next = resolve(names);
    return next.size === resolved.size && [...next].every(name => resolved.has(name)) && fieldsCurrent();
  };
}

/** Shared native form participation; never registers a component or imports a public entry. */
export class HYFormControl {
  readonly internals: ElementInternals;
  disabled = false;
  private _initial: { value: string; checked?: boolean } | null = null;

  constructor(private readonly _host: ControlHost, private _control: NativeControl) {
    this.internals = _host.attachInternals();
  }

  useControl(control: NativeControl): void {
    if (control === this._control) return;
    control.setCustomValidity(this._control.validity.customError ? this._control.validationMessage : '');
    this._control = control;
  }

  connect(): void {
    this._initial ??= { value: this._host.value, ...('checked' in this._host ? { checked: Boolean(this._host.checked) } : {}) };
    this.sync();
  }

  sync(): void {
    const control = this._control;
    const checkable = control instanceof HTMLInputElement && ['checkbox', 'radio'].includes(control.type);
    this.internals.setFormValue(control.disabled || (checkable && !control.checked) ? null : control.value,
      JSON.stringify({ value: this._host.value, ...(checkable ? { checked: control.checked } : {}) }));
    this.internals.setValidity(control.disabled ? {} : control.validity, control.disabled ? '' : control.validationMessage, control);
  }

  reset(): void {
    if (!this._initial) return;
    this._restore(this._initial);
    this._control.setCustomValidity('');
    this.sync();
  }

  restore(state: string | File | FormData | null): void {
    if (typeof state !== 'string') return;
    try {
      const parsed: unknown = JSON.parse(state);
      if (parsed && typeof parsed === 'object' && 'value' in parsed && typeof parsed.value === 'string') this._restore(parsed as { value: string; checked?: boolean });
    } catch { this._host.value = state; }
    this.sync();
  }

  setCustomValidity(message: string): void { this._control.setCustomValidity(message); this.sync(); }

  private _restore(state: { value: string; checked?: boolean }): void {
    this._host.value = state.value;
    if (state.checked !== undefined) this._host.checked = state.checked;
    if ('indeterminate' in this._host) this._host.indeterminate = false;
  }
}
