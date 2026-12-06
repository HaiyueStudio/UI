export function normalizePickerRange(value: unknown, normalize: (item: unknown) => string): [string, string] | null {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const first = normalize(value[0]);
  const second = normalize(value[1]);
  if (!first || !second) return null;
  return first <= second ? [first, second] : [second, first];
}

export function readPickerRange(value: string | null, normalize: (item: unknown) => string): [string, string] | null {
  if (!value) return null;
  try { return normalizePickerRange(JSON.parse(value), normalize); }
  catch { return null; }
}
