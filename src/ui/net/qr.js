// QR code of a link: bytes, correction level L, versions 1 to 6 (134 bytes). Longer links get none. Written after ISO 18004.

/** Per version: data bytes, correction bytes per block, blocks (all of the same size up to version 6) */
const SIZES = [[19, 7, 1], [34, 10, 1], [55, 15, 1], [80, 20, 1], [108, 26, 1], [136, 18, 2]];
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x & 128 ? (x << 1) ^ 285 : x << 1; }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

/** Correction bytes (Reed–Solomon). @param {number[]} data @param {number} n */
export function correction(data, n) {
  let gen = [1];
  for (let i = 0; i < n; i++) { const next = [...gen, 0]; gen.forEach((g, k) => { next[k + 1] ^= mul(g, EXP[i]); }); gen = next; }
  const rest = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = rest[i]; if (f) gen.forEach((g, k) => { rest[i + k] ^= mul(g, f); }); }
  return rest.slice(data.length);
}
/** Level L and the mask with their check bits. */
export function formatBits(mask) {
  const five = (1 << 3) | mask;
  let r = five << 10;
  for (let i = 14; i >= 10; i--) if ((r >> i) & 1) r ^= 0b10100110111 << (i - 10);
  return ((five << 10) | r) ^ 0b101010000010010;
}
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => ((y >> 1) + Math.floor(x / 3)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];

/** All bytes in their order in the picture. */
function codewords(bytes, [size, ec, blocks]) {
  const bits = [0, 1, 0, 0], put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  put(bytes.length, 8);
  for (const b of bytes) put(b, 8);
  for (let i = 0; i < 4 && bits.length < size * 8; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 236; data.length < size; pad ^= 236 ^ 17) data.push(pad);
  const each = size / blocks, parts = Array.from({ length: blocks }, (_, i) => data.slice(i * each, (i + 1) * each)), checks = parts.map((p) => correction(p, ec));
  const mix = (list) => list[0].flatMap((_, i) => list.map((p) => p[i]));
  return [...mix(parts), ...mix(checks)];
}

/** How hard a picture is to read: long runs, squares, uneven share of dark. */
function trouble(m) {
  const n = m.length;
  let sum = 0, dark = 0;
  for (let a = 0; a < n; a++) for (const at of [(b) => m[a][b], (b) => m[b][a]]) for (let b = 1, run = 1; b <= n; b++) { if (b < n && at(b) === at(b - 1)) run++; else { if (run >= 5) sum += run - 2; run = 1; } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) sum += 3; }
  return sum + Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10;
}

/** @param {string} text @returns {number[][]|null} rows of 0 and 1 without the quiet edge, or null when it is too long */
export function qrOf(text) {
  const bytes = new TextEncoder().encode(text), v = SIZES.findIndex(([size]) => bytes.length + 2 <= size);
  if (v < 0) return null;
  const n = 21 + v * 4, base = Array.from({ length: n }, () => Array(n).fill(0)), fixed = base.map((r) => r.map(() => false));
  const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < n && y < n) { base[y][x] = on ? 1 : 0; fixed[y][x] = true; } };
  for (let i = 0; i < n; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  const eye = (cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, r === 4 ? d !== 2 && d !== 4 : d !== 1); } };
  eye(3, 3, 4); eye(n - 4, 3, 4); eye(3, n - 4, 4);
  if (v) eye(n - 7, n - 7, 2);
  // Places of the format, twice; the lowest bit comes first in each of them
  const near = Array.from({ length: 15 }, (_, i) => (i < 6 ? [8, i] : i < 8 ? [8, i + 1] : i === 8 ? [7, 8] : [14 - i, 8]));
  const far = Array.from({ length: 15 }, (_, i) => (i < 8 ? [n - 1 - i, 8] : [8, n - 15 + i]));
  for (const [x, y] of [...near, ...far]) set(x, y, 0);
  set(8, n - 8, 1);
  const stream = codewords(bytes, SIZES[v]), bit = (i) => (stream[i >> 3] >> (7 - (i & 7))) & 1;
  let i = 0;
  for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let k = 0; k < n; k++) for (const x of [right, right - 1]) { const y = up ? n - 1 - k : k; if (!fixed[y][x]) base[y][x] = i < stream.length * 8 ? bit(i++) : 0; }
  }
  let best = null, least = Infinity;
  MASKS.forEach((mask, id) => {
    const m = base.map((row, y) => row.map((b, x) => (fixed[y][x] ? b : b ^ (mask(x, y) === 0 ? 1 : 0)))), format = formatBits(id);
    for (const list of [near, far]) list.forEach(([x, y], k) => { m[y][x] = (format >> k) & 1; });
    const t = trouble(m);
    if (t < least) { least = t; best = m; }
  });
  return best;
}
/** Path of the dark squares for an SVG. */
export const qrPath = (m) => m.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ''))).join('');
