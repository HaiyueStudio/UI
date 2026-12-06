import type { HYCapabilities, HYComponentKind, HYComponentProps, HYDiagnosticCode, HYDiagnosticContext, HYFeature, HYNode, HYSourceLocation } from './types.js';
import { isSnapshot, snapshot } from './data.js';

export class HYUIError extends Error {
  readonly code: HYDiagnosticCode;
  readonly context: Readonly<HYDiagnosticContext>;
  constructor(code: HYDiagnosticCode, message: string, context: HYDiagnosticContext = {}, cause?: unknown) {
    const place = [context.source && `${context.source.file}:${context.source.line ?? 1}`, context.key, context.property,
      context.operation, context.revision === undefined ? undefined : `revision=${context.revision}`].filter(Boolean).join(' ');
    super(`${message}${place ? ` [${place}]` : ''}`, cause === undefined ? undefined : { cause });
    this.name = 'HYUIError'; this.code = code; this.context = Object.freeze({ ...context });
  }
}

export const HY_FEATURES: readonly HYFeature[] = Object.freeze([
  'text.composition', 'text.selection', 'text.secure', 'accessibility', 'icons.system', 'layout.rtl', 'theme.highContrast', 'motion.reduced',
]);
type Check = (value: unknown, context: HYDiagnosticContext) => void;
const fail = (message: string, context: HYDiagnosticContext): never => { throw new HYUIError('invalid-props', message, context); };
const field = (context: HYDiagnosticContext, key: string): HYDiagnosticContext => ({ ...context, property: context.property ? `${context.property}.${key}` : key });
function check(test: (value: unknown) => boolean, message: string): Check {
  return (value, context) => { if (!test(value)) fail(message, context); };
}
const string = check(v => typeof v === 'string', 'Expected string');
const name = check(v => typeof v === 'string' && v.trim().length > 0, 'Expected non-empty identifier');
const boolean = check(v => typeof v === 'boolean', 'Expected boolean');
const number = check(v => typeof v === 'number' && Number.isFinite(v), 'Expected finite number');
const positive = check(v => typeof v === 'number' && Number.isFinite(v) && v > 0, 'Expected positive finite number');
const size = check(v => typeof v === 'number' && Number.isFinite(v) && v >= 0, 'Expected non-negative finite number');
const integer = check(v => Number.isSafeInteger(v) && (v as number) >= 0, 'Expected non-negative integer');
const choice = (...values: readonly unknown[]): Check => check(v => values.includes(v), `Expected one of ${values.join(', ')}`);
const length: Check = (v, c) => { if (v !== 'auto') size(v, c); };
function record(value: unknown, context: HYDiagnosticContext): Record<string, unknown> {
  if (!value || typeof value !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail('Expected plain data object', context);
  return value as Record<string, unknown>;
}
function dataProperties(object: object, context: HYDiagnosticContext): string[] {
  const keys = Object.getOwnPropertyNames(object);
  if (Object.getOwnPropertySymbols(object).length) fail('Symbol properties are not protocol data', context);
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(object, key)!;
    if (!('value' in descriptor)) fail('Accessors are not protocol data', field(context, key));
    if (!descriptor.enumerable) fail('Expected an enumerable data property', field(context, key));
  }
  return keys;
}
function shape(fields: Record<string, Check>, required: readonly string[] = []): Check {
  return (v, c) => {
    const obj = record(v, c);
    for (const key of required) if (!Object.hasOwn(obj, key)) fail('Missing required property', field(c, key));
    for (const key of dataProperties(obj, c)) {
      if (!Object.hasOwn(fields, key)) fail('Unknown property', field(c, key));
      fields[key]!(obj[key], field(c, key));
    }
  };
}
const list = (item: Check): Check => (v, c) => {
  if (!Array.isArray(v)) fail('Expected array', c);
  const array = v as unknown[];
  if (Reflect.ownKeys(array).length !== array.length + 1) fail('Expected a dense array of protocol data', c);
  for (let i = 0; i < array.length; i++) {
    const ctx = field(c, String(i));
    const property = Object.getOwnPropertyDescriptor(array, i);
    if (!property?.enumerable || !('value' in property)) return fail('Expected an enumerable data property', ctx);
    item(property.value, ctx);
  }
};
const track: Check = (v, c) => typeof v === 'object' && v !== null ? shape({ grow: positive }, ['grow'])(v, c) : length(v, c);
const layout: Check = (v, c) => {
  shape({ width: length, height: length, minWidth: size, maxWidth: size, minHeight: size, maxHeight: size,
    padding: (p, ctx) => { list(size)(p, ctx); if ((p as unknown[]).length !== 4) fail('Expected four padding values', ctx); },
    gap: size, grow: size, align: choice('start', 'center', 'end', 'stretch'), columns: list(track), rows: list(track),
    row: integer, column: integer, clip: boolean })(v, c);
  const p = v as Record<string, number>;
  for (const dimension of ['Width', 'Height']) if (p[`min${dimension}`]! > p[`max${dimension}`]!) fail('Minimum exceeds maximum', c);
};
const common = {
  visible: boolean, layout,
  a11y: shape({ label: string, description: string, error: string,
    role: choice('button','text','textbox','checkbox','tab','dialog','image','slider','list','tree') }, ['label']),
};
const resource = shape({ id: name, alt: string }, ['id', 'alt']);
const selection = { value: string, options: list(shape({ value: string, label: string, disabled: boolean }, ['value', 'label'])), disabled: boolean };
const text = { value: string, disabled: boolean, readOnly: boolean, placeholder: string };
const schemas: Record<HYComponentKind, Check> = {
  Row: shape(common), Column: shape(common), Grid: shape(common), Overlay: shape(common),
  Scroll: shape({ ...common, axis: choice('horizontal', 'vertical') }, ['axis']),
  Text: shape({ ...common, text: string, wrap: boolean, textStyle: choice('title','body','caption'), tone: choice('default','muted','danger') }, ['text']),
  Image: shape({ ...common, resource, fit: choice('contain','cover') }, ['resource']),
  Icon: shape({ ...common, resource, systemName: name }, ['resource']),
  Button: shape({ ...common, text: string, disabled: boolean, busy: boolean, icon: choice('save','export','play','pause','reset','step','settings','back','chevronDown','check','close','add'), variant: choice('primary','secondary','quiet','danger'), size: choice('regular','compact') }, ['text']),
  Checkbox: shape({ ...common, checked: boolean, disabled: boolean, text: string }, ['checked','text']),
  RadioGroup: shape({ ...common, ...selection }, ['value','options']),
  Rate: shape({ ...common, value: integer, count: check(v => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 10, 'Expected count 1–10'), disabled: boolean, readOnly: boolean }, ['value','count']),
  Badge: shape({ ...common, text: string }, ['text']), Divider: shape({ ...common, text: string }),
  Toggle: shape({ ...common, checked: boolean, disabled: boolean }, ['checked']),
  Select: shape({ ...common, ...selection, presentation: choice('auto','popover','sheet') }, ['value','options']), Tabs: shape({ ...common, ...selection, variant: choice('underline','segmented') }, ['value','options']),
  TextInput: shape({ ...common, ...text, secure: boolean }, ['value']), TextArea: shape({ ...common, ...text }, ['value']),
  Slider: shape({ ...common, value: number, min: number, max: number, step: positive, disabled: boolean }, ['value','min','max','step']),
  Dialog: shape({ ...common, open: boolean, title: string, dismissible: boolean }, ['open','title']),
  FormGroup: shape({ ...common, label: string, description: string, error: string }, ['label']),
  PlatformView: shape({ ...common, slot: name, resourceId: name }, ['slot','resourceId']),
};
export const HY_COMPONENTS: readonly HYComponentKind[] = Object.freeze(Object.keys(schemas) as HYComponentKind[]);
const validatedCapabilities = new WeakSet<object>();

/** Internal descriptor-safe handoff: validation and consumers see the same immutable values. */
export function snapshotProtocolData<T>(value: T, context: HYDiagnosticContext = {}): T {
  return snapshot(value, (message, property) => fail(message, property ? field(context, property) : context));
}
export function hyValidateCapabilities(capabilities: HYCapabilities): void {
  const context = { property: 'capabilities' };
  capabilities = snapshotProtocolData(capabilities, context);
  if (validatedCapabilities.has(capabilities)) return;
  shape({ contract: choice(1), backend: choice('web','nativescript','desktop'), components: list(choice(...HY_COMPONENTS)),
    features: list((v, c) => { if (!HY_FEATURES.includes(v as HYFeature)) throw new HYUIError('capability', 'Unknown capability', c); }) },
  ['contract','backend','components','features'])(capabilities, context);
  if (new Set(capabilities.components).size !== capabilities.components.length || new Set(capabilities.features).size !== capabilities.features.length) {
    throw new HYUIError('capability', 'Duplicate capability declaration', context);
  }
  validatedCapabilities.add(capabilities);
}
export function hySupports(capabilities: HYCapabilities, feature: HYFeature): boolean {
  capabilities = snapshotProtocolData(capabilities, { property: 'capabilities' });
  hyValidateCapabilities(capabilities);
  if (!HY_FEATURES.includes(feature)) throw new HYUIError('capability', 'Unknown capability', { property: feature });
  return capabilities.features.includes(feature);
}
const validatedSnapshots = new WeakMap<object, Set<HYComponentKind>>();
function remember(props:object,kind:HYComponentKind):void {
  let kinds=validatedSnapshots.get(props);if(!kinds){kinds=new Set();validatedSnapshots.set(props,kinds);}kinds.add(kind);
}
/** Internal immutable hand-off. Mutable and merely shallow-frozen inputs are always validated. */
export function snapshotValidatedProps<K extends HYComponentKind>(kind:K,props:HYComponentProps[K],context:HYDiagnosticContext,capabilities?:HYCapabilities):HYComponentProps[K] {
  props = snapshotProtocolData(props, context);
  hyValidateProps(kind,props,context,capabilities);
  remember(props,kind);return props;
}
export function hyValidateProps<K extends HYComponentKind>(kind: K, props: HYComponentProps[K], context: HYDiagnosticContext = {}, capabilities?: HYCapabilities): void {
  props = snapshotProtocolData(props, context);
  if (capabilities) { capabilities = snapshotProtocolData(capabilities, { property: 'capabilities' }); hyValidateCapabilities(capabilities); }
  if (!Object.hasOwn(schemas, kind)) fail('Unknown component kind', context);
  if (!validatedSnapshots.get(props)?.has(kind)) {
  schemas[kind](props, context);
  if (kind === 'Select' || kind === 'Tabs' || kind === 'RadioGroup') {
    const p = props as HYComponentProps['Select'];
    if (new Set(p.options.map(o => o.value)).size !== p.options.length) fail('Duplicate option value', field(context, 'options'));
    if (!p.options.some(o => o.value === p.value)) fail('Unknown controlled value', field(context, 'value'));
  }
  if (kind === 'Button') { const p = props as HYComponentProps['Button']; if (p.icon && !p.text.trim() && !p.a11y?.label.trim()) fail('Icon-only button needs an accessible label', field(context, 'a11y.label')); }
  if (kind === 'Rate' && (props as HYComponentProps['Rate']).value > (props as HYComponentProps['Rate']).count) fail('Rating exceeds count', context);
  if (kind === 'Slider') {
    const p = props as HYComponentProps['Slider'];
    if (p.min > p.max || p.value < p.min || p.value > p.max) fail('Slider value/range is invalid', context);
  }
  if (kind !== 'Grid' && (props.layout?.rows || props.layout?.columns)) fail('Track definitions require Grid', field(context, 'layout'));
  if (isSnapshot(props)) remember(props,kind);
  }
  if (capabilities) {
    if (!capabilities.components.includes(kind)) throw new HYUIError('capability', `Unsupported component ${kind}`, context);
    const needs: HYFeature[] = [];
    if (props.a11y) needs.push('accessibility');
    if (kind === 'TextInput' && (props as HYComponentProps['TextInput']).secure) needs.push('text.secure');
    if (kind === 'Icon' && (props as HYComponentProps['Icon']).systemName) needs.push('icons.system');
    for (const feature of needs) if (!capabilities.features.includes(feature)) throw new HYUIError('capability', `Missing capability ${feature}`, context);
  }
}

/** Escaped, stable backend key. Author keys are unique across all slots of one parent. */
export function hyKey(...parts: readonly string[]): string {
  for (const key of parts) name(key, { key });
  if (!parts.length) throw new HYUIError('invalid-props', 'A node path needs at least one key');
  return '/' + parts.map(key => key.replace(/~/g, '~0').replace(/\//g, '~1')).join('/');
}

export function hyValidateNode(node: HYNode, capabilities?: HYCapabilities): HYNode {
  if (capabilities) { capabilities = snapshotProtocolData(capabilities, { property: 'capabilities' }); hyValidateCapabilities(capabilities); }
  node = snapshotProtocolData(node, { property: 'node' });
  const ancestors = new Set<unknown>();
  const walk = (value: HYNode, parent: readonly string[]): void => {
    const raw = record(value, { property: 'node' });
    const keys = dataProperties(raw, { property: 'node' });
    name(raw.key, { property: 'key' });
    const path = [...parent, raw.key as string];
    const context: HYDiagnosticContext = { key: hyKey(...path), ...(value.source ? { source: value.source } : {}) };
    if (ancestors.has(value)) fail('Cyclic node tree', context);
    ancestors.add(value);
    for (const key of keys) if (!['key','kind','props','children','slots','source','requires'].includes(key)) fail('Unknown node property', field(context,key));
    if (value.source !== undefined) shape({ file: name, line: check(v => Number.isSafeInteger(v) && (v as number) > 0, 'Expected positive line number') }, ['file'])(value.source, field(context, 'source'));
    hyValidateProps(value.kind, value.props, context, capabilities);
    if (value.requires !== undefined) {
      list((v, c) => { if (!HY_FEATURES.includes(v as HYFeature)) throw new HYUIError('capability', 'Unknown capability', c); })(value.requires, field(context, 'requires'));
      for (let index = 0; index < value.requires.length; index++) {
        const feature = value.requires[index]!;
        if (capabilities && !capabilities.features.includes(feature)) throw new HYUIError('capability', `Missing capability ${feature}`, context);
      }
    }
    const siblings = new Set<string>();
    const visit = (children: readonly HYNode[], property: string): void => {
      list((item, childContext) => {
        const child = record(item, childContext);
        const key = Object.getOwnPropertyDescriptor(child, 'key')?.value;
        name(key, field(childContext, 'key'));
        if (siblings.has(key)) throw new HYUIError('duplicate-key', `Duplicate key ${key}`, { ...context, property });
        siblings.add(key); walk(child as unknown as HYNode, path);
      })(children, field(context, property));
    };
    if (value.children !== undefined) visit(value.children, 'children');
    if (value.slots !== undefined) {
      const slotsContext = field(context,'slots');
      const slots = record(value.slots, slotsContext);
      for (const slot of dataProperties(slots, slotsContext)) { name(slot, context); visit(value.slots[slot]!, `slots.${slot}`); }
    }
    if ((value.children?.length || Object.values(value.slots ?? {}).some(a => a.length))
        && !['Row','Column','Grid','Overlay','Scroll','Dialog','FormGroup','Tabs','Button'].includes(value.kind)) fail('Leaf component cannot contain children; use a container or PlatformView', context);
    ancestors.delete(value);
  };
  walk(node, []);
  return snapshot(node);
}

export function hyNode<K extends HYComponentKind>(kind: K, key: string, props: HYComponentProps[K],
  content: { readonly children?: readonly HYNode[]; readonly slots?: Readonly<Record<string, readonly HYNode[]>>; readonly source?: HYSourceLocation; readonly requires?: readonly HYFeature[] } = {}): Extract<HYNode, { kind: K }> {
  const context = { key, property: 'content' };
  const data = record(content, context);
  for (const property of dataProperties(data, context)) {
    if (!['children','slots','source','requires'].includes(property)) fail('Unknown node content property', field(context, property));
  }
  return hyValidateNode({ kind, key, props, ...snapshotProtocolData(data, context) } as HYNode) as Extract<HYNode, { kind: K }>;
}
