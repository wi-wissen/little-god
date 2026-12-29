// Harm of miracles and fire to anything.

import { FRIGHT } from '../../data/miracles.js';
import { allied } from '../../relations.js';
import { damage } from '../build.js';
import { hurtCreature } from '../creature.js';
import { hurt, scare } from '../people.js';
import { shielded } from './shield.js';

export const livingTree = (e) => e?.kind === 'wonder' && e.type === 'worldtree' && e.hp > 0;

/** Things that can be harmed; people asleep indoors are safe. */
export const isTarget = (e) => (e.kind === 'person' || e.kind === 'soldier' ? !e.door && e.heldBy === undefined
  : e.kind === 'creature' ? e.act !== 'faint' : livingTree(e) || e.kind === 'building' || (e.kind === 'animal' && e.heldBy === undefined));

/** God a thing belongs to, −1 for none. */
export const ownerOf = (sim, e) => (e.kind === 'creature' ? e.god : e.town ? sim.get(e.town)?.god ?? -1 : e.god ?? -1);

/** @param {string} cause fire lightning overgrowth @param {{ x: number, z: number }|null} [from] @returns {number} harm that got through */
export function harm(sim, e, amount, cause, by = -1, from = null) {
  if (livingTree(e) && allied(sim, by, e.god)) return 0;
  const n = shielded(sim, e.x, e.z, amount, from);
  if (n <= 0) return 0;
  if (e.kind === 'person' || e.kind === 'soldier') hurt(sim, e, n, cause, by);
  else if (e.kind === 'creature') hurtCreature(sim, e, n, by);
  else if (e.kind === 'building') damage(sim, e, n, by);
  else if (livingTree(e)) {
    e.hp = Math.max(0, e.hp - n);
    if (!e.hp) {
      sim.remove(e);
      sim.emit('wonderEnd', { id: e.id, wonder: e.type, god: e.god, x: e.x, z: e.z, by, destroyed: 1 });
    }
  } else if (e.kind === 'animal') {
    e.hp = (e.hp ?? 60) - n;
    if (e.hp <= 0) { sim.remove(e); sim.emit('animalDied', { id: e.id, cause, by, x: e.x, z: e.z }); }
  }
  return n;
}
export const alarm = (sim, x, z, r = FRIGHT) => scare(sim, x, z, r);
