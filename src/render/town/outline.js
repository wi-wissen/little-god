// Where the walls of a building really stand: the outline of its model near the ground, and how far away a place is from it.
// The data come from scripts/ground/outlines.mjs. All in metres, seen from the building: x to the side, z to the front.

import { DOORS, OUTLINES } from './outlines.data.js';

/** Metres per cell of an outline */
export const CELL = 0.4;
/** Metres around an outline for which the distance is known; farther away it is this */
export const FAR = 6;
const PEOPLES = ['lindra', 'fjell', 'seidin', 'ash'];

/** Runs of empty and full cells in turn, base 36. @param {{ n: number, cells: ArrayLike<number> }} o */
export function pack({ n, cells }) { const runs = []; let v = 0, len = 0; for (let k = 0; k < cells.length; k++) if (cells[k] === v) len++; else { runs.push(len); v = cells[k]; len = 1; } runs.push(len); return [n, ...runs].map((r) => r.toString(36)).join(' '); }
export function unpack(text) { const [n, ...runs] = text.split(' ').map((r) => parseInt(r, 36)), cells = new Uint8Array(n * n); let k = 0; runs.forEach((r, i) => { if (i % 2) cells.fill(1, k, k + r); k += r; }); return { n, cells }; }

const INF = 1e9;
/** Squared distance to the next zero along a line (Felzenszwalb), in place. */
function sweep(f, n) {
  const v = new Int32Array(n), z = new Float64Array(n + 1), d = new Float64Array(n); let k = 0; z[0] = -INF; z[1] = INF;
  for (let q = 1; q < n; q++) { let s = 0; for (;;) { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p)); if (s > z[k] || !k) break; k--; } if (s <= z[k]) { v[k] = q; } else { k++; v[k] = q; z[k] = s; } z[k + 1] = INF; }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; }
  f.set(d);
}
function away(cells, n, full) {
  const g = new Float64Array(n * n), line = new Float64Array(n); for (let k = 0; k < g.length; k++) g[k] = !!cells[k] === full ? 0 : INF;
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) line[j] = g[j * n + i]; sweep(line, n); for (let j = 0; j < n; j++) g[j * n + i] = line[j]; }
  for (let j = 0; j < n; j++) { line.set(g.subarray(j * n, j * n + n)); sweep(line, n); g.set(line, j * n); }
  return g;
}
/** Side place of the door of a kind, metres from the middle. @param {string} type */
export const doorAt = (type) => DOORS[type]?.[0] ?? 0;
/** @type {Map<string, { reach: number, at: (x: number, z: number) => number }>} */
const known = new Map();
/**
 * at(x, z): metres to the wall, below 0 inside; reach: beyond this many metres from the middle nothing is near. Null for kinds without an outline.
 * @param {string} type @param {string} people
 */
export function outline(type, people) {
  const list = OUTLINES[type]; if (!list) return null;
  let i = Math.max(0, PEOPLES.indexOf(people)); if (typeof list[i] === 'number') i = list[i];
  const key = `${type}|${i}`; let o = known.get(key);
  if (!o) {
    const { n, cells } = unpack(list[i]), pad = Math.ceil(FAR / CELL), m = n + 2 * pad, wide = new Uint8Array(m * m);
    for (let j = 0; j < n; j++) wide.set(cells.subarray(j * n, j * n + n), (j + pad) * m + pad);
    const out = away(wide, m, true), into = away(wide, m, false), field = new Float32Array(m * m);
    for (let k = 0; k < field.length; k++) field[k] = Math.max(-FAR, Math.min(FAR, (Math.sqrt(out[k]) - Math.sqrt(into[k]) + (wide[k] ? 0.5 : -0.5)) * CELL));
    known.set(key, (o = { reach: (m / 2) * CELL, at(x, z) {
      const u = x / CELL + m / 2 - 0.5, v = z / CELL + m / 2 - 0.5; if (u < 0 || v < 0 || u >= m - 1 || v >= m - 1) return FAR;
      const a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, k = b * m + a; return (field[k] * (1 - p) + field[k + 1] * p) * (1 - q) + (field[k + m] * (1 - p) + field[k + m + 1] * p) * q;
    } }));
  }
  return o;
}
