// What lies under the pointer? Pure maths without Three.js. Lengths in metres, a ray has a unit direction.

import { TRIFLES } from '../sim/data/trifles.js';
import { shown } from '../render/near/shown.js';

/** @typedef {{ ox: number, oy: number, oz: number, dx: number, dy: number, dz: number }} Ray */
/** @typedef {{ x: number, y: number, z: number, s: number }} Point s: distance from the start of the ray */

/** Farthest ground that can be hit */
const FAR = 2400;
/** The highest thing that stands on the ground: above it a ray cannot touch anything but buildings */
const TALLEST = 16;
/** Widest thing that is found through the spatial index */
const WIDEST = 5;
const NEAR_STEP = 8;

/** One looks into these and people are always about in them; a building site is one of them too. What is seen inside or behind wins over the building,
 *  which is meant when nothing else lies under the pointer. low: a flat square, its box ends here (m), the mast does not count */
const OPEN = { centre: { low: 1.6 }, altar: {}, graveyard: {}, pen: {}, amphitheatre: {} };
/** Metres behind the ground under the pointer: whoever is only touched beside the body, further than this, leaves the building to the pointer */
const YIELD = 1.5;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Visible surface: ground or water. @param {import('../sim/terrain.js').Terrain} terrain */
export const surfaceAt = (terrain, x, z) => Math.max(0, terrain.heightAt(x * 1000, z * 1000) / 1000);

/**
 * First point of ground or water on the ray. The land goes on as sea outside its borders.
 * @param {Ray} ray @param {import('../sim/terrain.js').Terrain} terrain @param {number} [far] @returns {Point|null}
 */
export function pickGround(ray, terrain, far = FAR) {
  const above = (s) => ray.oy + ray.dy * s - surfaceAt(terrain, ray.ox + ray.dx * s, ray.oz + ray.dz * s);
  let a = 0, h = above(0);
  if (h < 0) return null;
  while (a < far) {
    // long steps high above the ground, short ones close to it; far away details get coarser
    const b = a + clamp(h * 0.4, 0.25 + a * 0.002, 12);
    h = above(b);
    if (h <= 0) {
      let lo = a, hi = b;
      for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (above(m) > 0) lo = m; else hi = m; }
      const x = ray.ox + ray.dx * hi, z = ray.oz + ray.dz * hi;
      return { x, y: surfaceAt(terrain, x, z), z, s: hi };
    }
    if (ray.dy >= 0 && h > 300) return null;
    a = b;
  }
  return null;
}

/** Size of an entity for picking and gripping: radius and height in metres. */
const SIZES = {
  wonder: () => ({ r: 2.4, h: 17 }), // Only the trunk intercepts orders.
  tree: (e) => { const k = (e.size ?? 1000) / 1000; return { r: 0.5 + 1.3 * k, h: 1 + 7 * k }; },
  rock: (e) => { const k = (e.size ?? 1000) / 1000; return { r: k, h: 1.6 * k }; },
  pile: (e) => { const k = Math.cbrt(clamp(e.amount ?? 500, 50, 5000) / 1000); return { r: 0.5 + k, h: 0.4 + k }; },
  person: () => ({ r: 0.6, h: 1.8 }),
  group: () => ({ r: 1.4, h: 4.6 }),
  platoon: () => ({ r: 1.2, h: 4 }),
  toy: () => ({ r: 0.9, h: 1.6 }),
  engine: () => ({ r: 2, h: 3.5 }),
  animal: () => ({ r: 0.8, h: 1.3 }),
  creature: (e) => { const h = e.h ? e.h / 1000 : 4 + (8 * (e.size ?? 300)) / 1000; return { r: h * 0.32, h }; },
};
const OTHER = { r: 1, h: 2 };
/** People stand half a metre apart (render/near/apart.js), closer than they are easy to hit: whose body lies under the pointer wins over somebody a little in front. Metres of the body; how far back at most who is only touched beside it */
const BODY = 0.24, BESIDE = 1;
/** A finger only close to a tree means whatever else it touches, even if the tree stands in front (metres) */
const LEAVES = 1000;
export const sizeOf = (e) => SIZES[e.kind]?.(e) ?? OTHER;

/** Height of the foot of an entity in metres. */
export const footOf = (e, terrain) => (e.y ?? terrain.heightAt(e.x, e.z)) / 1000;

/** Closest approach of the ray (0 … end) to an upright capsule. @returns {{ s: number, gap: number }} gap ≤ 0: touched */
export function capsule(ray, x, y, z, { r, h }, end) {
  const bottom = y + Math.min(r, h / 2), len = Math.max(0, y + h - r - bottom);
  const wx = ray.ox - x, wy = ray.oy - bottom, wz = ray.oz - z, along = ray.dx * wx + ray.dy * wy + ray.dz * wz;
  const den = 1 - ray.dy * ray.dy;
  let t = clamp(den > 1e-6 ? (wy - ray.dy * along) / den : 0, 0, len);
  const s = clamp(ray.dy * t - along, 0, end);
  t = clamp(wy + ray.dy * s, 0, len);
  return { s, gap: Math.hypot(wx + ray.dx * s, wy + ray.dy * s - t, wz + ray.dz * s) - r };
}

/** Flat stones that lie on each other (systems/trifles.js): radius of each, metres. The one that is seen under the pointer is meant, not the closest middle. */
const PILE = TRIFLES.pile.high, STONES = { stone1: 1.35, stone2: 1.2, stone3: 1.06, stone4: 0.92, stone5: 0.78, stone6: 0.62 };
/** Distance at which the ray enters an upright drum, or −1. */
function drum(ray, x, y, z, r, h) {
  const wx = ray.ox - x, wz = ray.oz - z, a = ray.dx * ray.dx + ray.dz * ray.dz, b = wx * ray.dx + wz * ray.dz, c = wx * wx + wz * wz - r * r, root = b * b - a * c;
  if (a < 1e-9 || root < 0) return -1;
  const q = Math.sqrt(root), up = Math.abs(ray.dy) < 1e-9 ? [-Infinity, Infinity] : [(y - ray.oy) / ray.dy, (y + h - ray.oy) / ray.dy].sort((p, k) => p - k), near = Math.max((-b - q) / a, up[0], 0);
  return near <= Math.min((-b + q) / a, up[1]) ? near : -1;
}

/** Distance at which the ray enters the rotated box of a building (w, d, h in mm, rot in 1/4096 turn), or −1. */
function box(ray, e, y, high = (e.h ?? 5000) / 1000) {
  const a = ((e.rot ?? 0) * Math.PI) / 2048, c = Math.cos(a), n = Math.sin(a), wx = ray.ox - e.x / 1000, wz = ray.oz - e.z / 1000;
  const o = [wx * c - wz * n, ray.oy - y, wx * n + wz * c], d = [ray.dx * c - ray.dz * n, ray.dy, ray.dx * n + ray.dz * c];
  const w = (e.w ?? 6000) / 2000, l = (e.d ?? 6000) / 2000, lo = [-w, -1, -l], hi = [w, high, l];
  let near = 0, far = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return -1; continue; }
    const p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i];
    near = Math.max(near, Math.min(p, q));
    far = Math.min(far, Math.max(p, q));
  }
  return near <= far ? near : -1;
}

/**
 * The entity under the pointer.
 * @param {Ray} ray @param {import('../sim/sim.js').Sim} sim
 * @param {{ ground?: Point|null, slack?: number, kinds?: string[]|null, skip?: number, fits?: ((e: any) => boolean)|null, open?: boolean }} [opts]
 *   ground: result of pickGround (computed if missing); slack: how far beside a thing still counts, in metres per metre of
 *   distance (radius in px × size of a pixel); kinds: only these; skip: id that is ignored;
 *   fits: of everything but buildings only what it says yes to;
 *   open: a free hand sees into open buildings; whoever aims at the building itself (orders, things to be put down) does not
 * @returns {(Point & { entity: any, id: number })|null}
 */
export function pickEntity(ray, sim, { ground = pickGround(ray, sim.terrain), slack = 0, kinds = null, skip = 0, fits = null, open = false } = {}) {
  const { terrain } = sim, end = ground ? ground.s : 600;
  let best = null, bestS = 0, rank = Infinity;
  const offer = (e, s, r) => { if (r < rank || (r === rank && e.id < best.id)) { rank = r; best = e; bestS = s; } };
  if (!kinds || kinds.includes('building')) {
    for (const e of sim.all('building')) {
      const s = e.id === skip ? -1 : box(ray, e, footOf(e, terrain), open ? OPEN[e.type]?.low : undefined);
      if (s >= 0 && s <= end + 0.5) offer(e, s, s);
    }
    if (open && best && (best.site || OPEN[best.type])) rank = Math.max(rank, end + YIELD);
  }
  const seen = new Set(), touch = (e, x, y, z) => {
    const flat = STONES[e.relic], on = flat ? drum(ray, x, y, z, flat, PILE / 1000) : -1;
    if (on >= 0) { if (on <= end + 0.5) offer(e, on, on); return; }
    const hit = capsule(ray, x, y, z, sizeOf(e), end);
    if (flat) hit.gap = Math.max(hit.gap, 0.6);
    // the crown of a tree is loose: whatever stands below or right behind it wins
    if (hit.gap > slack * hit.s) return;
    // a field is low and wide: a relic or a pile that lies on it is seen, and meant
    if (best?.type === 'field' && (e.kind === 'relic' || e.kind === 'pile')) rank = Infinity;
    offer(e, hit.s, hit.s + (e.kind === 'tree' ? (hit.gap > 0 ? LEAVES : 3) : 0) + Math.max(0, hit.gap) * 1.5 + (e.kind === 'person' ? Math.min(BESIDE, 17 * Math.max(0, hit.gap + sizeOf(e).r - BODY)) : 0));
  };
  // back from the ground towards the eye, as long as the ray is low enough to touch something
  for (let s = end; s > -NEAR_STEP; s -= NEAR_STEP) {
    const at = Math.max(0, s), x = ray.ox + ray.dx * at, z = ray.oz + ray.dz * at;
    if (ray.oy + ray.dy * at - surfaceAt(terrain, x, z) > TALLEST + NEAR_STEP) { if (ground) break; continue; }
    for (const e of sim.near(Math.round(x * 1000), Math.round(z * 1000), Math.round((NEAR_STEP / 2 + WIDEST + slack * at) * 1000))) {
      if (e.kind === 'miracle' && e.type === 'overgrowth') continue; // tap the bound target through its vines
      if ((e.kind === 'wonder' && !(e.type === 'worldtree' && e.hp > 0)) || e.kind === 'building' || e.kind === 'town' || e.id === skip || seen.has(e.id) || (kinds && !kinds.includes(e.kind)) || (fits && !fits(e))) continue;
      seen.add(e.id);
      if (!shown.has(e.id)) touch(e, e.x / 1000, footOf(e, terrain), e.z / 1000);
    }
  }
  // Who plays in a small scene is picked where he is seen
  if (shown.size && (!kinds || kinds.includes('person'))) for (const [id, a] of shown) { const e = id === skip ? null : sim.get(id); if (e?.kind === 'person' && (!fits || fits(e))) touch(e, a.x, surfaceAt(terrain, a.x, a.z), a.z); }
  return best && { entity: best, id: best.id, s: bestS, x: ray.ox + ray.dx * bestS, y: ray.oy + ray.dy * bestS, z: ray.oz + ray.dz * bestS };
}
