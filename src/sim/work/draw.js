// Sources of the land as the hand draws from them: ripe fields, trees, ore rocks and mines.

import { WORK } from '../data/resources.js';
import { reap } from './fields.js';
import { woodLeft } from './places.js';

const RES = { building: 'food', tree: 'wood', rock: 'ore', mine: 'ore' };

/** What can be drawn from it now: { res, left } or null. Trees must be as large as for foresters. */
export function contents(e) {
  const res = RES[e?.kind];
  if (!res || e.vines || (res === 'food' && (e.type !== 'field' || e.site)) || (res === 'wood' && !e.uprooted && e.size < WORK.matureTree)) return null;
  const left = res === 'food' ? e.crop ?? 0 : res === 'wood' ? woodLeft(e) : e.ore;
  return left > 0 ? { res, left } : null;
}

/** Draw n units (no more than are left). A tree falls as it does under the axe; what is empty vanishes, only a field stays.
 *  @returns {boolean} did a standing tree fall? */
export function draw(sim, e, n, god) {
  if (e.kind === 'building') { reap(sim, e, n); return false; }
  let fell = false;
  if (e.kind === 'tree') {
    e.cut = (e.cut ?? 0) + n;
    if (!e.uprooted && e.cut * 1000 >= WORK.fellAt * (e.cut + woodLeft(e))) {
      fell = true;
      e.uprooted = 1; e.stump = 1;
      sim.emit('treeFelled', { id: e.id, by: 0, x: e.x, z: e.z, dir: e.rot, god });
    }
  } else e.ore -= n;
  if (!contents(e)) { sim.remove(e); if (e.kind !== 'tree') sim.emit('exhausted', { id: e.id, x: e.x, z: e.z }); }
  return fell;
}
