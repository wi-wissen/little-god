// What a god takes along into the next land (docs/SPIELREGELN.md, sections 11 and 12): tribute, what is unlocked,
// alignment, the flags of the story (friend, vassal, petal …), the creature.

import { currentPlan } from '../../saveVersion.js';
import { idiv } from '../../fixed.js';
import { heedOf } from './actions.js';
import { view } from './world.js';

const BODY = ['species', 'name', 'grow', 'align', 'lean', 'habit', 'sway', 'muscle', 'fat', 'dull', 'plump', 'way', 'pet',
  // what has grown between it and its god (creature/bond.js, creature/vices.js)
  'trust', 'skills', 'deals', 'why', 'vices', 'helper', 'fit'];

/** @returns {any} plain object for new Sim({ land, options: { story: 1, from } }) */
export function carryOver(sim, god = 0) {
  const g = sim.gods[god], heed = heedOf(view(sim, god));
  let creature = null;
  for (const c of sim.all('creature')) if (c.god === god) { creature = { age: sim.tick - c.born }; for (const k of BODY) if (c[k] !== undefined) creature[k] = c[k]; break; }
  // a new land is a new beginning: only half of its bad habits comes along
  if (creature?.vices) creature.vices = Object.fromEntries(Object.entries(creature.vices).map(([k, n]) => [k, idiv(/** @type {number} */ (n), 2)]));
  return structuredClone({ land: sim.land, tribute: g.tribute, unlocked: g.unlocked, alignment: g.alignment, flags: { ...g.flags, ...(heed || g.flags?.heed ? { heed } : {}) }, creature });
}

/** Fields of a god that comes from another land. */
export const godFrom = (from) => (from ? structuredClone({ tribute: from.tribute ?? 0, unlocked: (from.unlocked ?? []).map(currentPlan), alignment: from.alignment ?? 0, flags: from.flags ?? {} }) : {});

/** Give a new creature the body and character of the old one. */
export function creatureFrom(sim, c, from) {
  if (!from) return c;
  for (const k of BODY) if (from[k] !== undefined) c[k] = structuredClone(from[k]);
  c.born = sim.tick - (from.age ?? 0);
  return c;
}
