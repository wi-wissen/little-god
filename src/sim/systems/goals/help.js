// Who asks for help lets the hand in (R13, docs/KAMPAGNE.md): around the places of an open quest the hand may take and set down and let it
// rain, however far the own border is. Only places of the map: towns, altars and things on the move open nothing.
// Reads the rows and nothing else, because the border itself asks here.

import { GOALS as G } from '../../data/goals.js';
import { isHidden } from '../../data/trifles.js';
import { dist2 } from '../../fixed.js';
import { rowsOf } from './rows.js';

const OPEN = 1, TRIFLE = /^k\d/;

/** Is a god asked for help at this place? A small hidden thing asks for itself alone: it gives no hold on what else stands there.
 *  @param {any} sim @param {number} god @param {number} x @param {number} z mm @param {any} [e] what the hand wants to take @returns {boolean} */
export function asked(sim, god, x, z, e = undefined) {
  const other = !!e && !isHidden(e);
  const state = sim.sys.goals;
  if (!state?.on || state.result === 'lost') return false;
  // Those who play have rows of their own: god 0 in the state itself, the others at the table in state.seats
  const rows = god ? state.seats?.[god]?.rows : state.rows, { table, places = {}, no } = sim.def;
  if (!rows) return false;
  for (const r of rowsOf(table, `l${no}`).rows) {
    if (r.kind !== 'way' || rows[r.id]?.s !== OPEN || (other && TRIFLE.test(r.id))) continue;
    for (const name of r.places) if (Object.hasOwn(places, name) && dist2(places[name].x, places[name].z, x, z) <= G.help * G.help) return true;
  }
  return false;
}
