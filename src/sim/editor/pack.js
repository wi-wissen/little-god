// Grids of a world as short text: only what differs from the grid the shapes give, neighbour by neighbour, runs of nothing in one go.
// Bytes: 0 and a length for a run, otherwise the zigzag number of the step from the neighbour to the left; 7 bits per byte.

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const VALUE = new Map([...LETTERS].map((c, i) => [c, i]));

function toText(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0), rest = bytes.length - i;
    out += LETTERS[n >> 18] + LETTERS[(n >> 12) & 63] + (rest > 1 ? LETTERS[(n >> 6) & 63] : '') + (rest > 2 ? LETTERS[n & 63] : '');
  }
  return out;
}
function toBytes(text) {
  if (text.length % 4 === 1) return null;
  const out = new Uint8Array(Math.trunc((text.length * 3) / 4));
  let n = 0, bits = 0, at = 0;
  for (const c of text) {
    const v = VALUE.get(c);
    if (v === undefined) return null;
    n = ((n << 6) | v) & 0xffff; bits += 6;
    if (bits >= 8) { bits -= 8; out[at++] = (n >> bits) & 255; }
  }
  return out;
}

/** @param {ArrayLike<number>} grid @param {ArrayLike<number>} [base] what it is compared with, otherwise zeros @returns {string} '' when they are the same */
export function pack(grid, base) {
  const bytes = [], write = (v) => { while (v > 127) { bytes.push((v & 127) | 128); v = Math.floor(v / 128); } bytes.push(v); };
  let left = 0, run = 0, any = false;
  for (let k = 0; k < grid.length; k++) {
    const d = grid[k] - (base ? base[k] : 0), step = d - left;
    left = d;
    if (!step) { run++; continue; }
    if (run) { write(0); write(run); run = 0; }
    write(step > 0 ? step * 2 : -step * 2 - 1);
    any = true;
  }
  return any ? toText(bytes) : '';
}

/** The other way round. @returns {Int32Array|null} differences, null when the text is damaged */
export function unpack(text, length) {
  const out = new Int32Array(length);
  if (text === '') return out;
  const bytes = toBytes(text);
  if (!bytes) return null;
  let at = 0, k = 0, left = 0, broken = false;
  const read = () => {
    let v = 0, f = 1;
    for (let n = 0; n < 5; n++) { if (at >= bytes.length) break; const b = bytes[at++]; v += (b & 127) * f; f *= 128; if (b < 128) return v; }
    broken = true;
    return 0;
  };
  while (at < bytes.length) {
    const v = read();
    if (v) { left += v % 2 ? -(v + 1) / 2 : v / 2; if (k < length) out[k] = left; k++; } else {
      const n = read();
      if (!n || k + n > length) return null;
      if (left) out.fill(left, k, k + n);
      k += n;
    }
    if (broken || k > length) return null;
  }
  if (left) out.fill(left, k);
  return out;
}
