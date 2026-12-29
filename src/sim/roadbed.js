// The bed of a paved road: it follows the land, but whoever built it levelled the ground between its two edges.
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
 * Lay the beds of roads. A road goes where the land goes, up, down and aslant, but from its left edge to its right edge it is one straight surface without
 * dents and humps: every point of it lies on the plane that fits the ground of the road around it best, near parts count more. The land beside it stays;
 * only the next points give way by half, so that there is no step.
 * @param {import('./terrain.js').Terrain} terrain
 * @param {number[]} runs cells of 1 m with a road as in sim.sys.nav.roads: [first, length, …]
 * @param {Iterable<any>} buildings
 */
export function layBeds(terrain, runs, buildings) {
  if (!runs.length) return;
  const { heights } = terrain, level = new Int32Array(CELLS * CELLS).fill(NONE), stay = carrying(buildings), bed = new Map();
  for (let q = 0; q < runs.length; q += 2) for (let k = runs[q]; k < runs[q] + runs[q + 1]; k++) {
    const i = k % CELLS, j = idiv(k, CELLS), p = idiv(j, 2) * GRID + idiv(i, 2);
    level[k] = terrain.heightAt(i * M + M / 2, j * M + M / 2);
    for (const c of [p, p + 1, p + GRID, p + GRID + 1]) bed.set(c, 0);
  }
  const free = (p) => heights[p] >= 0 && !stay.has(p);
  for (const p of bed.keys()) if (free(p)) bed.set(p, plane(level, p % GRID, idiv(p, GRID), heights[p]));
  const beside = new Map();
  for (const p of bed.keys()) for (const d of ROUND) if (!bed.has(p + d) && p + d >= 0 && p + d < heights.length && free(p + d)) beside.set(p + d, 0);
  for (const p of beside.keys()) { let sum = 0, n = 0; for (const d of ROUND) if (bed.has(p + d)) { sum += bed.get(p + d); n++; } beside.set(p, idiv(sum, 2 * n)); }
  for (const change of [bed, beside]) for (const [p, d] of change) heights[p] += d;
  terrain.version++;
}
const ROUND = [1, -1, GRID, -GRID, GRID + 1, GRID - 1, 1 - GRID, -GRID - 1];

/** How far a point of the height map has to move to lie on the plane through the road around it (weighted least squares; lengths in half metres, all sums whole) */
function plane(level, i, j, old) {
  const { reach } = ROAD.bed, wide = Math.ceil(reach / M), most = idiv(reach * 2, M);
  let n = 0, x = 0, z = 0, xx = 0, zz = 0, xz = 0, y = 0, xy = 0, zy = 0;
  for (let b = Math.max(-wide, -2 * j); b < Math.min(wide, CELLS - 2 * j); b++) for (let a = Math.max(-wide, -2 * i); a < Math.min(wide, CELLS - 2 * i); a++) {
    const h = level[(j * 2 + b) * CELLS + i * 2 + a]; if (h === NONE) continue;
    const u = 2 * a + 1, v = 2 * b + 1, w = most - isqrt(u * u + v * v), d = h - old; if (w <= 0) continue;
    n += w; x += w * u; z += w * v; xx += w * u * u; zz += w * v * v; xz += w * u * v; y += w * d; xy += w * u * d; zy += w * v * d;
  }
  const A = xx * zz - xz * xz, B = xz * z - x * zz, C = x * xz - xx * z, det = n * A + x * B + z * C;
  return det > 0 ? Math.round((y * A + xy * B + zy * C) / det) : 0;
}
