// Towns, buildings and people: creating and finding them. Used by lands, systems and tests.

import { M, DAY, rotate, headingAgain, dist2 } from './fixed.js';
import { BUILDINGS } from './data/buildings.js';
import { PEOPLE, YEAR } from './data/people.js';

/** Found a town with its centre and the first altar. @returns {any} town */
export function addTown(sim, { god = -1, people = sim.gods[god]?.people ?? 'lindra', name = 'home', x, z, stock = {}, altar = true, ...more }) {
  const town = sim.add({ kind: 'town', god, people, name, x, z, stock: { food: 0, wood: 0, ore: 0, ...stock }, mood: 60, hungry: 0, ...more });
  addBuilding(sim, town, 'centre', x, z, 0);
  if (altar) addBuilding(sim, town, 'altar', x + 16 * M, z - 4 * M, 3072);
  return town;
}

/** Buildings other than fields level their ground. Building sites come from the command 'build'. */
export function addBuilding(sim, town, type, x, z, rot = 0, more = {}) {
  const { w, d, h, hp } = BUILDINGS[type];
  if (type !== 'field') sim.terrain.flatten(x, z, more.w ?? w, more.d ?? d, rot, 1500);
  const b = sim.add({ kind: 'building', type, town: town.id, x, z, rot, w, d, h, hp, variant: sim.rng.int(8), ...(type === 'field' ? { ripe: 0 } : {}), ...(BUILDINGS[type].storeys ? { storeys: 1 } : {}), ...more });
  sim.cache.buildingsChanged = (sim.cache.buildingsChanged ?? 0) + 1;
  return b;
}

/** @param {{ days?: number, sex?: 0|1 }} [o] age in days (default: random adult) */
export function addPerson(sim, town, x, z, { days, sex = sim.rng.int(2), ...more } = {}) {
  const age = days === undefined ? sim.rng.range(PEOPLE.adultAt, 55 * YEAR) : Math.round(days * DAY);
  return sim.add({
    kind: 'person', town: town.id, x, z, rot: sim.rng.int(4096), sex, born: sim.tick - age, hp: PEOPLE.hp, home: 0,
    needs: { food: 800, home: 0, rest: 800, care: 600, fun: 600, faith: 600 }, mood: 60, job: '', disciple: 0, place: 0,
    act: 'idle', step: 0, until: 0, anim: 'stand', carry: null, path: null, ...more,
  });
}

/** First town of a god. */
export function townOf(sim, god) { for (const t of sim.list('town')) if (t.god === god) return t; return null; }
export const ageOf = (sim, p) => sim.tick - p.born;
export const isAdult = (sim, p) => { const a = ageOf(sim, p); return a >= PEOPLE.adultAt && a < PEOPLE.oldAt; };
/** Held, flying or thrown people are not masters of themselves. */
export const isFree = (e) => e.heldBy === undefined && !e.fly;
export const isDone = (b) => !b.site && !b.vines;

/** Finished and unfinished buildings of a town in order of ids; optional type or filter. */
export function buildingsOf(sim, town, type) { const out = []; for (const b of sim.list('building')) if (b.town === town && (!type || b.type === type)) out.push(b); return out; }
export function peopleOf(sim, town) { const out = []; for (const p of sim.list('person')) if (p.town === town) out.push(p); return out; }

/** Place in front of the door. */
export function doorOf(b) { const o = rotate(0, Math.trunc(b.d / 2) + 800, b.rot); return { x: b.x + o.x, z: b.z + o.z }; }
/** Closest finished building of the town that fits. */
export function closest(sim, town, x, z, fits) {
  let best = null, bd = 0;
  for (const b of sim.list('building')) if (b.town === town && isDone(b) && fits(b)) { const d = dist2(x, z, b.x, b.z); if (!best || d < bd) { best = b; bd = d; } }
  return best;
}
/** Capacity per resource. */
export function capacity(sim, town) { let n = 0; for (const b of sim.list('building')) if (b.town === town && isDone(b)) n += BUILDINGS[b.type].store ?? 0; return n; }
/** Put into the stock; returns what fitted. */
export function deposit(sim, town, res, amount) { const n = Math.max(0, Math.min(amount, capacity(sim, town.id) - town.stock[res])); town.stock[res] += n; return n; }
export const face = (e, x, z) => { e.rot = headingAgain(x - e.x, z - e.z, e.rot); };
