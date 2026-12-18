// Height grids (terrain.bin, outer.bin) are 16 bit samples in rows. The build stores them predicted from their left, upper and
// upper-left neighbours, low bytes first and high bytes after, which compresses to less than half of the plain file.
// The game and the server both read either form: the packed one starts with MAGIC.

export const MAGIC = 0x31505755; // 'UWP1'

/** Packs a Uint16Array of rows that are w samples wide. Returns the bytes to write. */
export function packGrid(a, w) {
  const n = a.length, out = new Uint8Array(12 + n * 2), v = new DataView(out.buffer);
  v.setUint32(0, MAGIC, true); v.setUint32(4, w, true); v.setUint32(8, n, true);
  for (let i = 0; i < n; i++) {
    const x = i % w, l = x ? a[i - 1] : 0, u = i >= w ? a[i - w] : 0, ul = x && i >= w ? a[i - w - 1] : 0, r = (a[i] - (l + u - ul)) & 0xffff;
    out[12 + i] = r & 255; out[12 + n + i] = r >> 8;
  }
  return out;
}

/** Reads a grid file into a Uint16Array, packed or plain. */
export function readGrid(buf) {
  const b = buf instanceof ArrayBuffer ? new Uint8Array(buf) : new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.byteLength < 12 || v.getUint32(0, true) !== MAGIC) return b.byteOffset % 2 ? new Uint16Array(b.slice().buffer) : new Uint16Array(b.buffer, b.byteOffset, b.byteLength >> 1);
  const w = v.getUint32(4, true), n = v.getUint32(8, true), a = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const x = i % w, l = x ? a[i - 1] : 0, u = i >= w ? a[i - w] : 0, ul = x && i >= w ? a[i - w - 1] : 0;
    a[i] = (b[12 + i] | b[12 + n + i] << 8) + l + u - ul;
  }
  return a;
}
