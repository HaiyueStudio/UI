const encoder = new TextEncoder();
const utf8 = 0x800;
const minVersion = 20;
const archiveLimit = 0xffffffff;
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  return value;
});

function checksum(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}

export function createPrototypeZip(files) {
  if (files.size > 0xffff) throw new RangeError('交付文件数量过多，请缩小导出范围');
  const local = [];
  const directory = [];
  let offset = 0;
  let directorySize = 0;
  for (const [path, content] of files) {
    const name = encoder.encode(path);
    const bytes = typeof content === 'string' ? encoder.encode(content) : content;
    if (offset + 30 + name.length + bytes.length > archiveLimit || name.length > 0xffff) {
      throw new RangeError('交付文件超出 ZIP 容量，请缩小导出范围');
    }
    const crc = checksum(bytes);
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, minVersion, true);
    header.setUint16(6, utf8, true);
    header.setUint16(12, 33, true);
    header.setUint32(14, crc, true);
    header.setUint32(18, bytes.length, true);
    header.setUint32(22, bytes.length, true);
    header.setUint16(26, name.length, true);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, minVersion, true);
    entry.setUint16(6, minVersion, true);
    entry.setUint16(8, utf8, true);
    entry.setUint16(14, 33, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, bytes.length, true);
    entry.setUint32(24, bytes.length, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true);

    local.push(header.buffer, name, bytes);
    directory.push(entry.buffer, name);
    offset += header.byteLength + name.length + bytes.length;
    directorySize += entry.byteLength + name.length;
  }
  if (offset + directorySize + 22 > archiveLimit) throw new RangeError('交付文件超出 ZIP 容量，请缩小导出范围');
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.size, true);
  end.setUint16(10, files.size, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new Blob([...local, ...directory, end.buffer], { type: 'application/zip' });
}
