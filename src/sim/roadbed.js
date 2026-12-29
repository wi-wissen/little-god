// The bed of a paved road: whoever built it cut into the slope and filled the hollows, so it lies level from side to side and rises evenly.
// Trodden paths have none, they follow every bump. Used for the roads a land has from the beginning and for those painted in the editor.

import { ROAD } from './data/nav.js';
import { M, idiv, isqrt, rotate } from './fixed.js';
import { GRID, STEP } from './terrain.js';

const CELLS = (GRID - 1) * 2, NONE = -(2 ** 31);
/** Buildings that do not level their own ground; a road may form it */
const LOOSE = new Set(['wall', 'strongWall', 'gate', 'field']);

/** Points of the height map that carry a building: their ground stays as it is. */
function carrying(buildings) {
  const out = new Set();
  for (const b of buildings) {
    if (LOOSE.has(b.type)) continue;
    // One grid cell more on every side: these points still tilt the ground under the walls
    const hw = idiv(b.w, 2) + STEP, hd = idiv(b.d, 2) + STEP, reach = hw + hd;
    for (let j = Math.max(0, Math.ceil((b.z - reach) / STEP)); j <= Math.min(GRID - 1, idiv(b.z + reach, STEP)); j++) for (let i = Math.max(0, Math.ceil((b.x - reach) / STEP)); i <= Math.min(GRID - 1, idiv(b.x + reach, STEP)); i++) {
      const p = rotate(i * STEP - b.x, j * STEP - b.z, -b.rot);
      if (Math.abs(p.x) <= hw && Math.abs(p.z) <= hd) out.add(j * GRID + i);
    }
  }
  return out;
}

/**
 * Lay the beds of roads. Every point gets the mean height of the road around it, near parts count more: as wide as that is, compared with the road,
 * both sides come out alike and bumps along the way disappear, while a long rise stays. Beside the road the ground runs out into what was there.
 * @param {import('./terrain.js').Terrain} terrain
 * @param {number[]} runs cells of 1 m with a road as in sim.sys.nav.roads: [first, length, …]
 * @param {Iterable<any>} buildings
 */
export function layBeds(terrain, runs, buildings) {
  if (!runs.length) return;
  const { heights } = terrain, road = [], level = new Int32Array(CELLS * CELLS).fill(NONE), stay = carrying(buildings), { reach, bank } = ROAD.bed;
  for (let q = 0; q < runs.length; q += 2) for (let k = runs[q]; k < runs[q] + runs[q + 1]; k++) { const i = k % CELLS, j = idiv(k, CELLS); road.push(k); level[k] = terrain.heightAt(i * M + M / 2, j * M + M / 2); }
  // Points around the road and how far it is from there
  const away = new Map(), far = Math.ceil((bank + STEP) / M);
  for (const k of road) {
    const ci = k % CELLS, cj = idiv(k, CELLS);
    for (let j = Math.max(0, Math.ceil((cj - far) / 2)); j <= Math.min(GRID - 1, idiv(cj + far + 1, 2)); j++) for (let i = Math.max(0, Math.ceil((ci - far) / 2)); i <= Math.min(GRID - 1, idiv(ci + far + 1, 2)); i++) {
      const dx = i * STEP - ci * M - M / 2, dz = j * STEP - cj * M - M / 2, d = dx * dx + dz * dz, p = j * GRID + i;
      if (d < (away.get(p) ?? Infinity)) away.set(p, d);
    }
  }
  const wide = Math.ceil(reach / M), next = [];
  for (const [p, d2] of away) {
    // The corners of a cell with a road belong to the road
    const out = Math.max(0, isqrt(d2) - STEP), old = heights[p];
    if (out >= bank || old < 0 || stay.has(p)) continue;
    const i = p % GRID, j = idiv(p, GRID); let sum = 0, all = 0;
    const span = wide + Math.ceil((out + STEP) / M), r = reach + out;
    for (let b = Math.max(-span, -2 * j); b < Math.min(span, CELLS - 2 * j); b++) for (let a = Math.max(-span, -2 * i); a < Math.min(span, CELLS - 2 * i); a++) {
      const y = level[(j * 2 + b) * CELLS + i * 2 + a];
      if (y === NONE) continue;
      const dx = a * M + M / 2, dz = b * M + M / 2, w = idiv(r - isqrt(dx * dx + dz * dz), 100);
      if (w > 0) { sum += y * w; all += w; }
    }
    if (!all) continue;
    const t = idiv(out * 1000, bank), soft = idiv(t * t * (3000 - 2 * t), 1000000), y = Math.round(sum / all);
    next.push(p, y + idiv((old - y) * soft, 1000));
  }
  for (let q = 0; q < next.length; q += 2) heights[next[q]] = next[q + 1];
  terrain.version++;
}
