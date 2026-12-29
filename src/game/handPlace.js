// Where the hand is and how large, in plain numbers: always on the line of sight of the pointer, never in the ground, never cut off by
// the edge of the picture. HandControl and EditorHand decide with it, render/views/hand.js draws with the same numbers.

import { surfaceAt } from './pick.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Size of the hand by distance: small up close, still readable from far away. The model is 4.5 m long. */
export const handScale = (dist) => clamp(0.5 * (dist / 32) ** 0.8, 0.15, 2.3);
/** Farthest part of the hand from the place where it grips, in its own metres, all poses */
export const REACH = 2.9;
/** A free hand grips so far above the ground (its own metres), one that holds goods or a miracle a little more: they hang below the palm */
const ABOVE = 0.75, LOADED = 1.3;
/** Smaller than this share of itself the hand gives way to the pointer of the system */
const LEAST = 0.35;
/** A held thing whose pointer has left the picture waits this far inside (−1 … 1); it hangs above its place, so more room at the top */
const INSIDE = { x: 0.85, top: 0.6, bottom: -0.85 };

/** Largest share 1 … 0 of the way from the eye that fits: long steps, then exactly. @param {(k: number) => boolean} fits */
export function farthest(fits, least = 0) {
  if (fits(1)) return 1;
  let bad = 1, good = 0.96;
  while (good > least && !fits(good)) { bad = good; good *= 0.96; }
  if (good <= least) return least;
  for (let i = 0; i < 9; i++) { const m = (bad + good) / 2; if (fits(m)) good = m; else bad = m; }
  return good;
}

/**
 * Place of the free hand on the line of sight, as far along as the ground allows. Whatever its height, on the screen it is under the pointer.
 * @param {import('./pick.js').Ray} ray @param {number} s distance of what lies under the pointer (m) @param {import('../sim/terrain.js').Terrain} terrain
 * @param {{ loaded?: boolean, lift?: number }} [o] lift: metres it is still higher, on its way down
 */
export function restAt(ray, s, terrain, { loaded = false, lift = 0 } = {}) {
  const high = loaded ? LOADED : ABOVE, over = (d, more) => ray.oy + ray.dy * d - surfaceAt(terrain, ray.ox + ray.dx * d, ray.oz + ray.dz * d) >= high * handScale(d) + more;
  let d = s * farthest((k) => over(s * k, 0), 0.02);
  if (lift > 0.01) { const from = d; d = from * farthest((k) => over(from * k, lift), 0.75); }
  return { x: ray.ox + ray.dx * d, y: ray.oy + ray.dy * d, z: ray.oz + ray.dz * d };
}

/**
 * Share of its size at which the whole hand is still inside the picture; 0: no room, the pointer of the system takes over.
 * @param {number} nx @param {number} ny −1 … 1 @param {number} dist from the eye (m) @param {{ fov: number, aspect: number }} camera
 */
export function fitAt(nx, ny, dist, { fov, aspect }) {
  const t = Math.tan((fov * Math.PI) / 360), depth = dist / Math.hypot(1, t * ny, t * aspect * nx), r = REACH * 1.06 * handScale(dist);
  // the nearest part of the hand is seen largest
  const half = r / (Math.max(r * 0.5, depth - r) * t), room = Math.min((1 - Math.abs(nx)) * aspect, 1 - Math.abs(ny)) / half;
  return room < LEAST ? 0 : Math.min(1, room);
}

/** Point of the picture that leads a held thing: the pointer, but never outside. @returns {{ nx: number, ny: number, out: boolean }} */
export function leadOf({ nx, ny, on }) {
  if (on && Math.abs(nx) <= 1 && Math.abs(ny) <= 1) return { nx, ny, out: false };
  return { nx: clamp(nx, -INSIDE.x, INSIDE.x), ny: clamp(ny, INSIDE.bottom, INSIDE.top), out: true };
}
