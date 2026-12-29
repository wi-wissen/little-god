// Work of people. people.js decides when somebody works, this file and work/*.js decide what and do it.

import { WORK } from './data/resources.js';
import { dist } from './fixed.js';
import { makeDiscipleOf } from './work/choose.js';
import { edgeDist } from './work/shape.js';

/** chooseWork(sim, p) → boolean: choose or renew job and place for a free person by the town's largest need; disciples keep
 *  theirs. false: nothing to do right now (a disciple may still keep the job). */
export { chooseWork } from './work/choose.js';
/** workTick(sim, p) → 'busy' | 'pause' | 'none': one tick of work while p.act === 'work'; walks, sets anim, carry.
 *  pause: a good moment to stop (hands empty); none: nothing to do. */
export { workTick } from './work/jobs.js';
/** dropWork(sim, p): stop at once. Job and place stay, what is carried is put down as a pile. */
export { dropWork } from './work/drop.js';

/** release(sim, p): no longer a disciple (shaken, or set down at the centre). */
export { release } from './work/choose.js';
/** fertility(sim, x, z) → permille for the preview of a field. */
export { fertility } from './work/fields.js';

/** Somebody was set down by the hand: make them a disciple of what is near. @returns {string} job or '' */
export function makeDisciple(sim, p, x, z) {
  const r = WORK.discipleNear, near = [];
  // Footprints reach up to 24 m from their middle
  for (const e of sim.near(x, z, r + 24000)) {
    const d = e.kind === 'building' ? edgeDist(e, x, z) : dist(e.x, e.z, x, z);
    if (d <= r && e !== p) near.push({ e, d });
  }
  return makeDiscipleOf(sim, p, near);
}
