// The signs at the edge of the screen: one for each own town, and for one that was just lost. Plain values, nothing is changed.

import { SIGNS } from '../sim/data/signs.js';
import { stateOf } from '../sim/readings.js';

/** Icon of each state */
export const SIGN_ICON = { calm: 'centre', food: 'food', wood: 'wood', ore: 'ore', attacked: 'fight', gate: 'gate', taken: 'flag' };

/** @param {any} sim @param {number} god @param {Map<number, { gate?: number, taken?: number }>} [news] views/centre.js
 *  @returns {{ id: number, name: string, state: string, x: number, z: number }[]} in the order of founding; places in metres */
export function townSigns(sim, god, news) {
  const out = [], fresh = (t, what) => t !== undefined && sim.tick - t <= SIGNS.news[what];
  for (const t of sim.list('town')) {
    const n = news?.get(t.id), lost = t.god !== god;
    if (lost && !fresh(n?.taken, 'taken')) continue;
    out.push({ id: t.id, name: t.name, state: lost ? 'taken' : fresh(n?.gate, 'gate') ? 'gate' : stateOf(sim, t), x: t.x / 1000, z: t.z / 1000 });
  }
  return out;
}
