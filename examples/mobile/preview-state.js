// Keep edits in the fragment so requests for the static page never include field values.
const limit = 48 * 1024;
export const qrCapacity = 2300;

async function transform(bytes, stream) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const chunks = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > limit) {
      await reader.cancel();
      throw new RangeError('Preview data too large');
    }
    chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

export async function previewURL(src, key, edits, { skin, overrides }, allowCompression = true) {
  const url = new URL(src);
  url.searchParams.set('demo', key);
  if (skin !== 'light') url.searchParams.set('theme', skin);
  if (!edits.length && !Object.keys(overrides).length) return url.href;
  let bytes = new TextEncoder().encode(JSON.stringify([key, edits, overrides]));
  if (bytes.length > limit) throw new RangeError('Preview data too large');
  let version = 'v1';
  // Prefer a portable fragment whenever it fits the QR, even if this desktop can compress.
  const encodedLength = url.href.length + 4 + Math.ceil(bytes.length * 4 / 3);
  if (allowCompression && encodedLength > qrCapacity && typeof CompressionStream === 'function') {
    const compressed = await transform(bytes, new CompressionStream('deflate'));
    if (compressed.length < bytes.length) {
      bytes = compressed;
      version = 'z1';
    }
  }
  const data = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  url.hash = version + '.' + data;
  return url.href;
}

export async function readPreviewState(hash, key, fields) {
  if (!hash) return { edits: [], overrides: {} };
  if (hash.length > limit * 4 / 3 + 4 || !/^#[vz]1\.[\w-]+$/.test(hash)) throw new Error('Invalid preview format');
  const data = atob(hash.slice(4).replaceAll('-', '+').replaceAll('_', '/'));
  let bytes = Uint8Array.from(data, char => char.charCodeAt(0));
  if (hash.startsWith('#z1.')) {
    if (typeof DecompressionStream !== 'function') throw new DOMException('Compression unavailable', 'NotSupportedError');
    bytes = await transform(bytes, new DecompressionStream('deflate'));
  }
  const [demo, edits, overrides] = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (demo !== key || !Array.isArray(edits) || edits.length > fields.length) throw new Error('Invalid preview');
  const seen = new Set();
  for (const [index, value] of edits) {
    const field = fields[index];
    if (!Number.isInteger(index) || !field || seen.has(index)
      || (typeof value !== typeof field.fallback && !field.acceptsSnapshot?.(value))
      || (typeof value === 'number' && !Number.isFinite(value))
      || (field.choices && !field.choices.includes(value))) throw new Error('Invalid preview field');
    seen.add(index);
  }
  return { edits, overrides };
}
