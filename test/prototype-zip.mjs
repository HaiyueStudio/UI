import assert from 'node:assert/strict';

export function zipEntries(bytes) {
  const files = new Map();
  const directoryOffset = bytes.readUInt32LE(bytes.length - 6);
  let offset = 0;
  while (offset < directoryOffset) {
    assert.equal(bytes.readUInt32LE(offset), 0x04034b50);
    assert.equal(bytes.readUInt16LE(offset + 8), 0);
    const size = bytes.readUInt32LE(offset + 18);
    const nameLength = bytes.readUInt16LE(offset + 26);
    const headerEnd = offset + 30 + nameLength + bytes.readUInt16LE(offset + 28);
    const name = bytes.toString('utf8', offset + 30, offset + 30 + nameLength);
    files.set(name, bytes.subarray(headerEnd, headerEnd + size));
    offset = headerEnd + size;
  }
  assert.equal(bytes.readUInt32LE(directoryOffset), 0x02014b50);
  assert.equal(bytes.readUInt32LE(bytes.length - 22), 0x06054b50);
  assert.equal(bytes.readUInt16LE(bytes.length - 12), files.size);
  return files;
}
