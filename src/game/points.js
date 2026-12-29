// What the open requests are about and where that belongs, for the marks and bright circles in the world (render/views/quests.js, cues.js) and for
// the labels and arrows over them (notes.js). The land knows its things (def.guides, see questsOf); only good places for a house are worked out here. Only looks.

import { BUILDINGS } from '../sim/data/buildings.js';
import { questsOf } from '../sim/systems/goals.js';
import { goodSpots } from './spots.js';

/** Good places are looked for anew after this many ticks */
const FRESH = 50;
/** @type {WeakMap<any, { tick: number, god: number, list: any[] }>} */
const PLOTS = new WeakMap();
function plots(sim, god) {
  let p = PLOTS.get(sim);
  if (!p || p.god !== god || sim.tick < p.tick || sim.tick - p.tick >= FRESH) PLOTS.set(sim, p = { tick: sim.tick, god, list: goodSpots(sim, god, 'villa') });
  return p.list;
}

/** Points of one quest in mm. @param {any} sim @param {number} god @param {any} q as questsOf() gives it
 *  @returns {{ id: string, x: number, z: number, to?: 1, r?: number }[]} */
export function pointsOf(sim, god, q) {
  if (q.done || q.state !== 'active') return [];
  // The villa has not been begun yet: the same kind of places that shine while one places it (tools/build.js)
  if (sim.land === 'beach' && q.id === 't3' && !q.points) return plots(sim, god).map(({ x, z }) => ({ id: 'plot', x, z, to: 1, r: Math.min(BUILDINGS.villa.w, BUILDINGS.villa.d) / 2 }));
  return q.points ?? [];
}

/** Points that get a label and an arrow at the edge of the picture: of the lesson that is open, of what was asked for last, without either of all requests.
 *  @param {any} engine sim, god, hud */
export function namedPoints({ sim, god = 0, hud }) {
  // While the outline of a house is in the hand, its own places shine
  const open = questsOf(sim, god).filter((q) => !q.done && !(q.id === 't3' && hud?.tool)), steps = open.filter((q) => q.kind === 'bronze'), asked = open.filter((q) => q.kind === 'silver' && q.id === hud?.asked);
  const list = steps.length || asked.length ? [...steps, ...asked] : open.filter((q) => q.kind === 'silver');
  return list.flatMap((q) => pointsOf(sim, god, q).map((p) => ({ ...p, quest: q.id })));
}
