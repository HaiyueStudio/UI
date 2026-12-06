/** Internal structural comparison for immutable protocol data; never serializes props. */
export function equalData(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>, right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length
    && keys.every(key => Object.hasOwn(right, key) && equalData(left[key], right[key]));
}

/** Called only after schema validation, so cycles and platform handles are impossible. */
const snapshots = new WeakSet<object>();
export function isSnapshot(value: object): boolean { return snapshots.has(value); }
export function snapshot<T>(value: T): T {
  if (!value || typeof value !== 'object') return value;
  if (snapshots.has(value)) return value;
  const result = Array.isArray(value) ? Object.freeze(Array.from({ length: value.length }, (_, index) => snapshot(value[index])))
    : Object.freeze(Object.fromEntries(Object.entries(value).map(([key, item]) => [key, snapshot(item)])));
  snapshots.add(result); return result as T;
}

/** Existing modals keep their order. Simultaneous openings use scoped keys as a stable tie-break. */
export function reconcileDialogStack(previous: readonly string[], visible: Iterable<string>): string[] {
  const opened = new Set(visible);
  const retained = previous.filter(key => opened.delete(key));
  return retained.concat([...opened].sort());
}
