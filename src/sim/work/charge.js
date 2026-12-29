// Worshippers at a wonder load it. b.charge = units, missing: 0.

import { BUILDINGS } from '../data/buildings.js';
import { CHARGE as C } from '../data/wonders.js';
import { dist2, idiv } from '../fixed.js';

/** Finished wonder that is not full yet? */
export const wantsCharge = (b) => !!BUILDINGS[b.type]?.wonder && !b.site && (b.charge ?? 0) < C.need;

/** One mana's worth of prayer. @returns {boolean} false: the wonder takes nothing */
export function charge(sim, b) {
  if (!wantsCharge(b)) return false;
  let n = 0;
  for (const p of sim.near(b.x, b.z, C.r, 'building')) if (p.type === 'pillory' && !p.site && p.town === b.town) n += C.pillory;
  n = Math.min(n, C.most);
  if (sim.near(b.x, b.z, C.altarR, 'building').some((a) => a.type === 'altar' && !a.site && a.town === b.town)) n += C.altar;
  // Thousandths are kept apart
  const add = C.flow * (1000 + n) + (b.chargeRest ?? 0);
  b.charge = Math.min(C.need, (b.charge ?? 0) + idiv(add, 1000));
  b.chargeRest = add % 1000;
  if (b.charge === C.need) { b.chargeRest = undefined; sim.emit('charged', { id: b.id, building: b.type, town: b.town, god: sim.get(b.town)?.god ?? -1, x: b.x, z: b.z }); }
  return true;
}
