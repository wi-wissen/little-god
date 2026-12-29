// Things that hang in the air and can be touched though the simulation does not know them: the building wish over the own centre
// (views/wish.js) and the orbs of the altar (views/buildings.js). The views put them into world.floats and world.orbs:
//   { id, kind: 'wish'|'orb', x, y, z, r (metres), type? (building), miracle?, on? (id of the building it belongs to) }

import { hint } from './hud.js';

/** Radius around the pointer that still counts (px), and how large a thing must look to be touched at all */
const REACH = { mouse: 5, touch: 14 }, LEAST_PX = 3.5;
const NONE = [];

/**
 * The floating thing under the pointer or null.
 * @param {import('./pick.js').Ray} ray @param {any} world with floats and orbs
 * @param {{ pixel: number, touch?: boolean, end?: number, entity?: any }} o pixel: metres per pixel at one metre; end: distance of the
 *   ground; entity: what pickEntity found, it may stand in front
 */
export function pickFloat(ray, world, { pixel, touch = false, end = Infinity, entity = null }) {
  const slack = REACH[touch ? 'touch' : 'mouse'];
  let best = null, least = Infinity;
  const look = (f) => {
    const x = f.x - ray.ox, y = f.y - ray.oy, z = f.z - ray.oz, s = x * ray.dx + y * ray.dy + z * ray.dz;
    if (s <= 0 || s - f.r > end || f.r < LEAST_PX * pixel * s) return;
    if (entity && entity.id !== f.on && entity.s < s - f.r) return;
    const gap = Math.sqrt(Math.max(0, x * x + y * y + z * z - s * s)) - f.r;
    if (gap <= slack * pixel * s && gap < least) { least = gap; best = f; }
  };
  for (const f of world.floats ?? NONE) look(f);
  for (const f of world.orbs ?? NONE) look(f);
  return best;
}

/** A tap: begin to build what is wished, or take the miracle, just like the buttons of the UI. */
export function tapFloat(engine, f, touch) {
  if (f.kind === 'wish') { engine.tools?.place(f.type, { touch }); return; }
  const code = engine.sim.check({ type: 'prepare', god: engine.god, miracle: f.miracle });
  if (code) hint(engine, code); else engine.tools?.prepare(f.miracle);
}
