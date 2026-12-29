// Where outlines like to lie: with the door towards a road, fields side by side, roads joined to roads.

import { rotate } from '../../sim/fixed.js';
import { overlaps } from '../../sim/work/shape.js';
import { roadCells } from '../../sim/nav.js';
import { N } from '../../sim/navgrid.js';
import { ROAD } from '../../sim/data/nav.js';

/** Farthest gap between house front and road that still attracts (mm), gap that is left, radius in which the road's direction is measured (cells) */
const PULL = 6000, GAP = 900, LOOK = 5;
const at = (i) => i * 1000 + 500;
const cellsAround = (road, x, z, r) => {
  const out = [], ci = Math.floor(x / 1000), cj = Math.floor(z / 1000);
  for (let j = Math.max(0, cj - r); j <= Math.min(N - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(N - 1, ci + r); i++) if (road[j * N + i]) out.push([at(i), at(j)]);
  return out;
};
function nearest(cells, x, z) {
  let best = null, bd = Infinity;
  for (const c of cells) { const d = Math.hypot(c[0] - x, c[1] - z); if (d < bd) { bd = d; best = c; } }
  return { cell: best, dist: bd };
}
/** Angle in 1/4096 turn whose forward direction points along dx, dz. */
export const angleOf = (dx, dz) => ((Math.round((Math.atan2(dx, dz) * 2048) / Math.PI) % 4096) + 4096) % 4096;

/**
 * Place for a building whose door faces a near road, or null.
 * @param {number} x @param {number} z mm @param {number} d depth in mm @returns {{ x: number, z: number, rot: number }|null}
 */
export function snapToRoad(sim, x, z, d) {
  const road = roadCells(sim), reach = d / 2 + ROAD.half + PULL, hit = nearest(cellsAround(road, x, z, Math.ceil(reach / 1000)), x, z);
  if (!hit.cell || hit.dist > reach) return null;
  // middle and direction of the piece of road there (principal axis)
  const near = cellsAround(road, ...hit.cell, LOOK), n = near.length;
  let mx = 0, mz = 0, a = 0, b = 0, c = 0;
  for (const [px, pz] of near) { mx += px / n; mz += pz / n; }
  for (const [px, pz] of near) { a += (px - mx) ** 2; b += (px - mx) * (pz - mz); c += (pz - mz) ** 2; }
  const spread = Math.hypot(a - c, 2 * b);
  if (n < 6 || spread < (a + c) * 0.3) return null; // a crossing or a blot has no direction
  const dir = Math.atan2(2 * b, a - c) / 2, tx = Math.cos(dir), tz = Math.sin(dir);
  let nx = -tz, nz = tx, off = (x - mx) * nx + (z - mz) * nz;
  if (off < 0) { nx = -nx; nz = -nz; off = -off; }
  const along = (x - mx) * tx + (z - mz) * tz, want = ROAD.half + GAP + d / 2;
  return { x: Math.round(mx + tx * along + nx * want), z: Math.round(mz + tz * along + nz * want), rot: angleOf(-nx, -nz) };
}

/** Ends of roads join existing roads. */
export function snapToRoadEnd(sim, x, z, r = 2500) {
  const hit = nearest(cellsAround(roadCells(sim), x, z, Math.ceil(r / 1000)), x, z);
  return hit.cell && hit.dist <= r ? { x: hit.cell[0], z: hit.cell[1] } : { x, z };
}

/** Direction of a new field: like a field nearby, turned so that it fits the view. */
export function fieldRot(sim, x, z, view) {
  const f = sim.nearest(x, z, 40000, 'building', (b) => b.type === 'field');
  if (!f) return view;
  const turn = Math.round((view - f.rot) / 1024);
  return (((f.rot + turn * 1024) % 4096) + 4096) % 4096;
}

/** Join parallel fields along a side, lining up nearby ends too. Keep the chosen size and allow partial joins. */
export function snapToField(sim, at) {
  const pull = 1200;
  let best = null, distance = Infinity;
  for (const b of sim.near(at.x, at.z, 50000, 'building')) {
    if (b.type !== 'field' || (b.rot - at.rot) % 1024) continue;
    const p = rotate(at.x - b.x, at.z - b.z, -at.rot), across = (b.rot - at.rot) % 2048 !== 0;
    const w = across ? b.d : b.w, d = across ? b.w : b.d;
    for (const side of ['x', 'z']) {
      const along = side === 'x' ? 'z' : 'x', reach = (side === 'x' ? w + at.w : d + at.d) / 2;
      const gap = Math.abs(Math.abs(p[side]) - reach);
      if (gap > pull || gap >= distance || Math.abs(p[along]) >= (side === 'x' ? d + at.d : w + at.w) / 2) continue;
      const end = Math.abs(side === 'x' ? d - at.d : w - at.w) / 2;
      const q = { ...p };
      if (Math.abs(Math.abs(p[along]) - end) <= pull) q[along] = Math.sign(p[along] || 1) * end;
      // Rounding a rotated offset to millimetres can put it a little inside the neighbour.
      for (let pad = 0; pad <= 4; pad++) {
        q[side] = Math.sign(p[side]) * (reach + pad);
        const o = rotate(q.x, q.z, at.rot), pos = { x: b.x + o.x, z: b.z + o.z };
        if (!overlaps({ ...at, ...pos }, b)) { best = pos; distance = gap; break; }
      }
    }
  }
  return best;
}
