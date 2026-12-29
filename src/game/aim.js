// What gets the thing in the hand when it is set down now? The one place that names the target under a carrying hand.
//
// Two lines are followed from the eye: the one through the pointer, and the one through the middle of the carried thing, which hangs above
// the pointer: what it covers on the screen is what the player takes for its target. Heights thereby cost nothing, however slanted the view is.
// The bowl of the own altar comes first on both lines (it is small, and mostly larger buildings stand around it), then the pointer, then the
// thing. Only what would take the thing in counts, everything else is just ground or wall as before. The simulation alone decides
// what comes of it (setDown in sim/systems); `takes` only says where it is worth asking, and must not promise anything else.

import { BUILDINGS } from '../sim/data/buildings.js';
import { CREATURE } from '../sim/data/creature.js';
import { SACRIFICE } from '../sim/data/miracles.js';
import { isAdult } from '../sim/town.js';
import { isDamaged } from '../sim/work/sites.js';
import { capsule, footOf, pickEntity, pickGround, sizeOf, surfaceAt } from './pick.js';

/** The bowl of the altar as it is drawn (render/models/buildings/sacred.js): radius and height of the rim in m; `body` with its foot and flowers; `floor`, the
 *  round floor it stands on. The steps around that are free: who is set down there prays */
export const BOWL = { r: 1.8, rim: 2.65, body: { r: 1.9, h: 3.4 }, floor: { r: 4.1, y: 0.9 } };
/** The thing hangs this far above the rim (m): the hand does not hide the bowl */
const ABOVE = 1.3;
/** Room between the thing and a body beside which it is set down (m) */
const BESIDE = 0.4;
const LOADS = ['pile', 'tree', 'rock'];

const isVictim = (e) => !!SACRIFICE[e.kind] && !e.named;
/** Would this altar burn it for the god? */
const burns = (sim, god, thing, b) => b.type === 'altar' && !b.site && isVictim(thing) && sim.get(b.town)?.god === god;
/** Altar in whose basin a thing set down at this place (mm) is sacrificed, or null: the condition of sim/systems/miracles.js */
export const altarAt = (sim, god, thing, x, z) => (isVictim(thing) ? sim.nearest(x, z, SACRIFICE.basin, 'building', (b) => burns(sim, god, thing, b)) : null);

/** Is e something that takes the thing in or gives the person work? */
export function takes(sim, god, thing, e) {
  const { kind } = thing;
  if (e.kind === 'building') {
    const def = BUILDINGS[e.type], open = e.site || e.grow, own = sim.get(e.town)?.god === god;
    if (burns(sim, god, thing, e)) return true;
    // Food may also be laid before a foreign store
    if (LOADS.includes(kind)) return own ? !!(open || e.repair || def.store) : !!def.store && thing.res === 'food';
    if (!own) return false;
    return kind === 'animal' ? !!def.store && !e.site : kind === 'person' && !!(open || isDamaged(e) || e.type === 'field' || e.type === 'centre' || def.prayers || def.boosts);
  }
  if (e.kind === 'creature') return e.god === god && kind !== 'person' && !!CREATURE.gift[kind] && (kind !== 'pile' || thing.res === 'food');
  if (kind !== 'person' || e.heldBy !== undefined) return false;
  if (e.kind === 'person') return e.town === thing.town && e.sex !== thing.sex && isAdult(sim, e) && isAdult(sim, thing);
  return (e.kind === 'tree' && !e.uprooted) || e.kind === 'rock' || e.kind === 'mine';
}

/** Does the line meet the bowl, or (floor) also the floor around it? The box of the building is mostly air. */
function onBowl(ray, b, y, slack, floor) {
  const x = b.x / 1000, z = b.z / 1000, { s, gap } = capsule(ray, x, y, z, BOWL.body, 1e4);
  if (gap <= slack * s) return true;
  const t = floor && ray.dy < 0 ? (y + BOWL.floor.y - ray.oy) / ray.dy : -1;
  return t > 0 && Math.hypot(ray.ox + ray.dx * t - x, ray.oz + ray.dz * t - z) <= BOWL.floor.r;
}

/**
 * @param {import('./pick.js').Ray} ray through the pointer @param {import('../sim/sim.js').Sim} sim @param {number} god @param {any} thing first thing in the hand
 * @param {{ ground: import('./pick.js').Point|null, wall: any, slack: number, clear: (s: number) => number, lifted?: boolean }} o ground and building under the pointer; slack: see pickEntity;
 *   clear: how high the thing hangs above a place at this distance (m); lifted: it was only just taken here, somebody who prays before the bowl is not thrown into it
 * @returns {{ x: number, y: number, z: number, id: number, altar: number }|null} foot of the thing where it hangs now (m), set down it comes to rest below; id: who takes it, altar: whose
 *   bowl burns it (0: none)
 */
export function aimAt(ray, sim, god, thing, { ground, wall, slack, clear, lifted = false }) {
  const fits = (e) => takes(sim, god, thing, e), { h } = sizeOf(thing);
  const meet = (line, end, floor) => {
    const hit = pickEntity(line, sim, { ground: end, slack, skip: thing.id, fits }), e = hit?.entity;
    if (!e || !fits(e)) return null;
    const y = footOf(e, sim.terrain);
    if (!burns(sim, god, thing, e)) {
      if (e.kind === 'building') return { x: hit.x, y: hit.y, z: hit.z, s: hit.s, id: e.id, altar: 0 };
      // beside a body or a trunk, on this side of it, even if a finger only came near it
      const size = sizeOf(e), away = (size.r + BESIDE) / Math.max(1e-6, Math.hypot(line.dx, line.dz));
      return { x: e.x / 1000 - line.dx * away, y: Math.min(y + size.h, Math.max(y, hit.y)), z: e.z / 1000 - line.dz * away, s: hit.s, id: e.id, altar: 0 };
    }
    return !lifted && onBowl(line, e, y, slack, floor) ? { x: e.x / 1000, y: y + BOWL.rim + ABOVE, z: e.z / 1000, s: hit.s, id: e.id, altar: e.id } : null;
  };
  const pointed = meet(ray, ground, true);
  if (pointed?.altar) return pointed;
  // Beside the bowl the box of the altar is air: what counts is the ground under the pointer
  const free = wall && !burns(sim, god, thing, wall.entity) ? wall : ground, near = pointed ?? free;
  if (!near) return null;
  const hangs = { x: near.x, y: near.y + clear(near.s), z: near.z, id: pointed?.id ?? 0, altar: 0 };
  const dx = hangs.x - ray.ox, dy = hangs.y + h / 2 - ray.oy, dz = hangs.z - ray.oz, l = Math.hypot(dx, dy, dz), line = { ...ray, dx: dx / l, dy: dy / l, dz: dz / l };
  const covered = meet(line, pickGround(line, sim.terrain), false);
  if (covered?.altar) return covered;
  // It stays where it is on the screen, only as far away as what it covers
  if (covered && !pointed) Object.assign(hangs, { x: covered.x, y: Math.max(surfaceAt(sim.terrain, covered.x, covered.z), covered.y - h / 2), z: covered.z, id: covered.id });
  return { ...hangs, altar: altarAt(sim, god, thing, Math.round(hangs.x * 1000), Math.round(hangs.z * 1000))?.id ?? 0 };
}
