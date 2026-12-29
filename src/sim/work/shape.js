// Rotated rectangles { x, z, w, d, rot } in whole numbers.

import { TRIG, icos, idiv, isin, isqrt, rotate } from '../fixed.js';

/** Distance (mm) from a place to the footprint, 0 inside. */
export function edgeDist(b, x, z) {
  const l = rotate(x - b.x, z - b.z, -b.rot), ox = Math.max(0, Math.abs(l.x) - idiv(b.w, 2)), oz = Math.max(0, Math.abs(l.z) - idiv(b.d, 2));
  return isqrt(ox * ox + oz * oz);
}

/** Are two footprints closer than gap mm? Separating axes: along one of the four walls there must be room. */
export function overlaps(a, b, gap = 0) {
  const dx = b.x - a.x, dz = b.z - a.z, reach = a.w + a.d + b.w + b.d + 2 * gap;
  if (Math.abs(dx) * 2 > reach || Math.abs(dz) * 2 > reach) return false;
  const c = icos(b.rot - a.rot), s = isin(b.rot - a.rot), C = Math.abs(c), S = Math.abs(s);
  // Everything doubled and × TRIG
  const apart = (o, w, d, W, D) => {
    const os = isin(o.rot), oc = icos(o.rot);
    return Math.abs(dx * oc - dz * os) * 2 >= (w + 2 * gap) * TRIG + W * C + D * S || Math.abs(dx * os + dz * oc) * 2 >= (d + 2 * gap) * TRIG + W * S + D * C;
  };
  return !apart(a, a.w, a.d, b.w, b.d) && !apart(b, b.w, b.d, a.w, a.d);
}

/** World place of a local offset. */
export function placeOn(b, lx, lz) { const o = rotate(lx, lz, b.rot); return { x: b.x + o.x, z: b.z + o.z }; }

/** Eight places around the walls, k = 0 is the door. */
export function around(b, k) {
  const X = idiv(b.w, 2) + 800, Z = idiv(b.d, 2) + 800, q = idiv(b.w, 3), r = idiv(b.d, 3);
  const [x, z] = [[0, Z], [q, Z], [X, r], [-q, Z], [-X, r], [X, -r], [-X, -r], [0, -Z]][k % 8];
  return placeOn(b, x, z);
}
