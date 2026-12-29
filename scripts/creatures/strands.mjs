// Strands of hair for the locks of all creatures (step-mane.mjs): locks traced on the drawing of the lion, laid straight, side by side in one small picture.
// above: brightness against the surroundings (128 = 1), below: how much hair there is. The colour comes from the drawing of each species. node scripts/creatures/strands.mjs
import { cut, save } from './look.mjs';
import { clamp, floor, hypot, lerp, max, min, random, smooth, unit } from './math.mjs';
import { pick } from './step-paint.mjs';

const BOX = [1450, 1078, 598, 715], W = 64, H = 256;
/** [half width, points from the root to the tip …] on creature-lion.webp */
const LOCKS = [
  [14, [1778, 1225], [1784, 1180], [1772, 1145], [1745, 1122], [1712, 1115], [1690, 1124]], [15, [1790, 1245], [1812, 1200], [1828, 1165], [1826, 1130], [1812, 1110], [1794, 1099]],
  [14, [1715, 1255], [1690, 1225], [1655, 1210], [1615, 1212], [1600, 1230]], [14, [1750, 1610], [1745, 1650], [1715, 1680], [1680, 1705], [1665, 1735], [1675, 1762]],
  [13, [1810, 1630], [1775, 1668], [1735, 1700], [1700, 1722], [1690, 1745]], [15, [1860, 1590], [1900, 1625], [1925, 1660], [1928, 1700], [1912, 1735]],
  [14, [1920, 1478], [1960, 1502], [2000, 1522], [2013, 1540], [2016, 1558]], [14, [1600, 1525], [1570, 1530], [1540, 1548], [1524, 1575], [1520, 1595]]
];
const at = (P, t) => { const n = P.length - 1, x = min(n - 1e-6, t * n), i = floor(x), u = x - i, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n, i + 2)]; return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3)); };
const pic = cut('creature-lion', BOX), out = new Uint8Array(W * LOCKS.length * H * 2 * 4).fill(255), rnd = random(5);
LOCKS.forEach(([wide, ...P], n) => {
  const L = new Float32Array(W * H), way = [0]; let last = at(P, 0); for (let i = 1; i <= 200; i++) { const q = at(P, i / 200); way.push(way.at(-1) + hypot(q[0] - last[0], q[1] - last[1])); last = q; }
  for (let y = 0; y < H; y++) { const far = (y / (H - 1)) * way[200]; let i = 1; while (i < 200 && way[i] < far) i++; const t = (i - 1 + (far - way[i - 1]) / (way[i] - way[i - 1])) / 200, p = at(P, t), a = at(P, max(0, t - 0.03)), b = at(P, min(1, t + 0.03)), d = unit([b[0] - a[0], b[1] - a[1], 0]), w = wide * lerp(1, 0.35, smooth(0.45, 1, y / H)) * lerp(0.8, 1, smooth(0, 0.3, y / H));
    for (let x = 0; x < W; x++) { const o = (x / (W - 1) * 2 - 1) * w, c = pick(pic, p[0] - d[1] * o - BOX[0], p[1] + d[0] * o - BOX[1]); L[y * W + x] = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; } }
  // against a wide mean, half of the slow change stays
  const mean = L.reduce((s, v) => s + v, 0) / L.length, wideMean = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, q = 0; for (let j = -40; j <= 40; j += 8) for (let i = -32; i <= 32; i += 8) { const Y = clamp(y + j, 0, H - 1), X = clamp(x + i, 0, W - 1); s += L[Y * W + X]; q++; } wideMean[y * W + x] = s / q; }
  // strands run on: what the traced line misses is evened out by following the best shift from row to row, then a mean along the lock; same contrast for all
  const D = L.map((v, i) => v / (wideMean[i] * 0.65 + mean * 0.35)), shift = new Float32Array(H), get = (y, x) => { x = clamp(x, 0, W - 1.001); const i = floor(x), u = x - i; return D[y * W + i] * (1 - u) + D[y * W + i + 1] * u; }; for (let y = 1; y < H; y++) { let b = 0, best = 1e9; for (let s = -1; s <= 1; s += 0.5) { let q = 0; for (let j = 1; j <= 12; j++) for (let x = 6; x < W - 6; x += 2) q += (get(y, x + shift[y - 1] + s) - get(max(0, y - j), x + shift[max(0, y - j)])) ** 2; q *= 1 + 0.06 * Math.abs(s); if (q < best) { best = q; b = s; } } shift[y] = (shift[y - 1] + b) * 0.995; }
  const E = new Float32Array(W * H); let dev = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, q = 0; for (let j = -18; j <= 18; j += 2) { const Y = clamp(y + j, 0, H - 1), g = 1 - Math.abs(j) / 20; s += (get(Y, x + shift[Y]) - 0.75 * (get(Y, x + shift[Y] - 7) + get(Y, x + shift[Y] + 7) + get(Y, x + shift[Y])) / 3) * g; q += g; } E[y * W + x] = s / q; } const m = E.reduce((s, v) => s + v, 0) / E.length; for (const v of E) dev += (v - m) ** 2; dev = Math.sqrt(dev / E.length);
  // every strand (a few columns) ends somewhere else, the outer ones first and thinner
  const ends = []; let e = 0; for (let x = 0; x < W;) { const thick = 2 + floor(rnd() * 5); e = rnd(); for (let k = 0; k < thick && x < W; k++, x++) ends.push([e, 1 - (Math.abs(k - (thick - 1) / 2) / (thick / 2)) ** 2]); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, u = Math.abs(x / (W - 1) * 2 - 1), v = y / (H - 1), [end, core] = ends[x], stop = 1.02 - 0.42 * end * (0.4 + u) - 0.3 * u ** 2, thin = smooth(stop - 0.3, stop, v), hair = v > stop ? 0 : clamp(1.25 - thin * 1.1 + (core - 0.5) * thin * 1.6) * (u > 0.8 ? clamp((core * 1.3 + 0.25 - (u - 0.8) * 4) * 2 - (end > 0.55 ? 1 : 0)) : 1) * smooth(1.0, 0.94, u), k = (y * W * LOCKS.length + n * W + x) * 4, a = clamp(1 + (E[i] - m) / dev * 0.2 + (core - 0.5) * 0.22 + (end - 0.5) * 0.12, 0.2, 1.8) * 128; for (let q = 0; q < 3; q++) { out[k + q] = a; out[k + W * LOCKS.length * H * 4 + q] = hair * 255; } }
});
save(out, W * LOCKS.length, H * 2, 'public/creatures/strands.webp', 92);
