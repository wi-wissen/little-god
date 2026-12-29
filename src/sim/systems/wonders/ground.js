// Moving the ground. The height map is saved as a whole; renderer and path finding notice its version. Points that carry a
// building keep their height. All changes are steps on top of what is there, so building in between does no harm.

import { M, clamp, idiv } from '../../fixed.js';
import { GRID, HIGHEST, LOWEST, STEP } from '../../terrain.js';
import { edgeDist } from '../../work/shape.js';

/** Farthest wall from the middle of a building */
const FAR = 33 * M;

/** Points of the height map in a square around a place that carry no building: fn(k, x, z) */
export function eachPoint(sim, x, z, r, fn) {
  const to = (v) => clamp(idiv(v, STEP), 1, GRID - 2), all = sim.near(x, z, r + FAR + STEP, 'building');
  for (let j = to(z - r); j <= to(z + r); j++) for (let i = to(x - r); i <= to(x + r); i++) {
    const px = i * STEP, pz = j * STEP;
    if (!all.some((b) => edgeDist(b, px, pz) <= idiv(STEP * 1415, 1000))) fn(j * GRID + i, px, pz);
  }
}
/** Raise (or lower) points: [k, mm, …] by a share in permille. */
export function shift(sim, list, share = 1000) {
  const h = sim.terrain.heights;
  for (let n = 0; n < list.length; n += 2) h[list[n]] = clamp(h[list[n]] + idiv(list[n + 1] * share, 1000), LOWEST, HIGHEST);
  if (list.length) sim.terrain.version++;
}
