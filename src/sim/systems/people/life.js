// Damage, death, corpses, leaving a town.

import { shields } from '../feelings.js';
import { BUILDINGS } from '../../data/buildings.js';
import { PEOPLE as P } from '../../data/people.js';
import { dist2, idiv } from '../../fixed.js';
import { allied } from '../../relations.js';
import { isFree } from '../../town.js';
import { dropWork } from '../../work.js';
import { townInfo } from './cache.js';

const GRAVE = BUILDINGS.graveyard;

/** Stop whatever the person does; whoever slept indoors stands in front of the door. */
export function interrupt(sim, p) {
  if (p.act === 'work' || p.carry) dropWork(sim, p);
  p.door = undefined;
  p.path = null; p.step = 0; p.aim = 0; p.until = 0;
  p.act = 'idle'; p.anim = 'stand';
}
/** Asleep inside the house? Hidden and safe; the place on the map stays in front of the door, so nobody ever stands in a wall. */
export const indoors = (p) => p.door !== undefined;

/** Flat on the ground for a moment, longer when dazed. */
export function lieDown(sim, p) { interrupt(sim, p); p.act = 'down'; p.anim = 'sleep'; p.until = Math.max(sim.tick + P.downTicks, p.dazed ?? 0); }
/** Named people never die: they lie dazed, and nothing harms them until they get up. */
function daze(sim, p) {
  p.hp = P.dazedHp;
  p.dazed = sim.tick + P.dazedTicks;
  if (isFree(p)) lieDown(sim, p);
  sim.emit('dazed', { who: p.named, id: p.id, x: p.x, z: p.z });
}

/** @returns {boolean} dead? @param {number} [by] god to blame, −1 for none */
export function hurt(sim, p, damage, cause, by = -1) {
  const n = Math.trunc(damage);
  if (n <= 0 || !(p.hp > 0) || sim.get(p.id) !== p || p.dazed > sim.tick || allied(sim, by, sim.get(p.town)?.god)) return false;
  if (sim.cache.shields && shields(sim, p, n, by)) return false;
  p.hp = Math.max(0, p.hp - n);
  sim.emit('hurt', { id: p.id, damage: n, cause, by, x: p.x, z: p.z, town: p.town });
  if (p.hp > 0) return false;
  return die(sim, p, cause, by);
}

/** @returns {boolean} false for named people, who are only dazed */
export function die(sim, p, cause, by = -1) {
  if (p.named) { daze(sim, p); return false; }
  interrupt(sim, p);
  sim.remove(p);
  if (!sim.terrain.isWater(p.x, p.z)) sim.add({ kind: 'corpse', town: p.town, x: p.x, z: p.z, rot: p.rot, sex: p.sex, until: sim.tick + P.corpseTicks });
  sim.emit('died', { id: p.id, cause, by, x: p.x, z: p.z, town: p.town });
  return true;
}

/** Damage of an impact, speed in mm per tick. */
export const impactDamage = (speed) => Math.max(0, idiv((speed - P.impactFrom) * P.impactPerMs, 100));

/** Corpses vanish after a day; a graveyard of their town near by takes them soon, as long as it has places (building.dead). */
export function tendCorpses(sim) {
  const soon = sim.tick + P.buriedAfter;
  for (const c of sim.all('corpse')) {
    const grave = townInfo(sim, c.town)?.graves.find((g) => (g.dead ?? 0) < GRAVE.places && dist2(g.x, g.z, c.x, c.z) <= GRAVE.r * GRAVE.r);
    if (grave && c.until > soon) c.until = soon;
    if (sim.tick < c.until) continue;
    if (grave) grave.dead = (grave.dead ?? 0) + 1;
    sim.remove(c);
  }
}

/** Dismiss a disciple. @returns {boolean} was it one? */
export function shake(sim, p) {
  if (!p.disciple) return false;
  interrupt(sim, p);
  Object.assign(p, { job: '', disciple: 0, place: 0, goal: 0 });
  sim.emit('dismissed', { id: p.id, town: p.town, x: p.x, z: p.z });
  return true;
}

/** Give up home and work and belong to another town (0 = none); named people stay true to theirs. */
export function leaveTown(sim, p, to = 0) {
  if (p.named) return;
  interrupt(sim, p);
  Object.assign(p, { town: to, home: 0, job: '', disciple: 0, place: 0, goal: 0 });
  if (to && p.sparedBy !== undefined) p.sparedBy = undefined; // he has moved, that is settled
}
