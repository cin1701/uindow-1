import { GeneratedFile } from '../types/rom';

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = crcTable[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeUint16LE(view: DataView, offset: number, value: number) {
  view.setUint16(offset, value & 0xffff, true);
}

function writeUint32LE(view: DataView, offset: number, value: number) {
  view.setUint32(offset, value >>> 0, true);
}

/**
 * Builds a standards-compliant uncompressed (STORE) PKZIP archive in memory.
 * Works cleanly in both browser and Node.js without external dependencies.
 */
export function buildZipArchive(files: GeneratedFile[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const cleanPath = file.path.replace(/^\/+/, '');
    const nameBytes = encoder.encode(cleanPath);
    const dataBytes = encoder.encode(file.content);
    const crc = computeCrc32(dataBytes);
    const size = dataBytes.length;

    // Local file header: 30 bytes + filename length
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    writeUint32LE(lv, 0, 0x04034b50); // Local file header signature
    writeUint16LE(lv, 4, 20); // Version needed to extract (2.0)
    writeUint16LE(lv, 6, 0x0800); // UTF-8 filename flag
    writeUint16LE(lv, 8, 0); // Compression method 0 (STORE)
    writeUint16LE(lv, 10, 0); // Mod time
    writeUint16LE(lv, 12, 0x5421); // Mod date
    writeUint32LE(lv, 14, crc);
    writeUint32LE(lv, 18, size); // Compressed size
    writeUint32LE(lv, 22, size); // Uncompressed size
    writeUint16LE(lv, 26, nameBytes.length);
    writeUint16LE(lv, 28, 0); // Extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central directory header: 46 bytes + filename length
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    writeUint32LE(cv, 0, 0x02014b50); // Central directory signature
    writeUint16LE(cv, 4, 0x031e); // Version made by (Unix, 3.0)
    writeUint16LE(cv, 6, 20); // Version needed
    writeUint16LE(cv, 8, 0x0800); // UTF-8 flag
    writeUint16LE(cv, 10, 0); // STORE
    writeUint16LE(cv, 12, 0); // Mod time
    writeUint16LE(cv, 14, 0x5421); // Mod date
    writeUint32LE(cv, 16, crc);
    writeUint32LE(cv, 20, size);
    writeUint32LE(cv, 24, size);
    writeUint16LE(cv, 28, nameBytes.length);
    writeUint16LE(cv, 30, 0); // Extra length
    writeUint16LE(cv, 32, 0); // Comment length
    writeUint16LE(cv, 34, 0); // Disk number start
    writeUint16LE(cv, 36, 0); // Internal attributes
    const unixPerms = file.executable ? 0o100755 : 0o100644;
    writeUint32LE(cv, 38, (unixPerms << 16) >>> 0); // External attributes
    writeUint32LE(cv, 42, offset); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) {
    centralSize += part.length;
  }

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  writeUint32LE(ev, 0, 0x06054b50); // End of central directory signature
  writeUint16LE(ev, 4, 0);
  writeUint16LE(ev, 6, 0);
  writeUint16LE(ev, 8, files.length);
  writeUint16LE(ev, 10, files.length);
  writeUint32LE(ev, 12, centralSize);
  writeUint32LE(ev, 16, offset);
  writeUint16LE(ev, 20, 0);

  const totalLength = offset + centralSize + eocd.length;
  const archive = new Uint8Array(totalLength);
  let cursor = 0;
  for (const part of localParts) {
    archive.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    archive.set(part, cursor);
    cursor += part.length;
  }
  archive.set(eocd, cursor);

  return archive;
}
