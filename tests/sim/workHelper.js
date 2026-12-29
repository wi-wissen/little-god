// Test helpers for work and building: a flat land, a town, and people who work the share of the day that the balance assumes.

import { Sim } from '../../src/sim/sim.js';
import { DAY, M } from '../../src/sim/fixed.js';
import { addTown, addPerson, isFree } from '../../src/sim/town.js';
import { chooseWork, workTick, makeDisciple, dropWork } from '../../src/sim/work.js';
import { WORK } from '../../src/sim/data/resources.js';
import { woodLeft } from '../../src/sim/work/places.js';
import { costOf } from '../../src/sim/work/sites.js';
import { SYSTEMS } from '../../src/sim/systems/index.js';

// The driver below stands in for the needs and habits of people.js
const people = SYSTEMS.find((s) => s.id === 'people'), live = people.tick;
delete people.tick;
/** Run with the real people.js. */
export function withPeople(fn) { people.tick = live; try { fn(); } finally { delete people.tick; } }

export const C = 256 * M;
export function flat({ stock = {}, god = 0, altar = false } = {}) {
  const sim = new Sim();
  for (const e of [...sim.entities.values()]) sim.remove(e);
  sim.terrain.heights.fill(5000);
  sim.terrain.version++;
  const town = addTown(sim, { god, x: C, z: C, stock, altar });
  // Tests of the ground and of work: no border here (tests/sim/influence.test.js)
  sim.cache.influence = null;
  return { sim, town };
}
/** Full-grown trees (which neither grow nor count as new). */
export const tree = (sim, x, z, size = 1000) => sim.add({ kind: 'tree', x, z, rot: 0, species: 'oak', size });
export const rock = (sim, x, z, size = 1000, ore = 600) => sim.add({ kind: 'rock', x, z, rot: 0, size, ore });
export const pile = (sim, x, z, res, amount) => sim.add({ kind: 'pile', x, z, res, amount });
export const person = (sim, town, x, z) => addPerson(sim, town, x, z, { days: 8 });
export function disciple(sim, town, x, z) { const p = person(sim, town, x, z); const job = makeDisciple(sim, p, x, z); return { p, job }; }

/** Send people to work and let them stop at the end of the working day. */
function setFree(sim, daytime) {
  for (const p of [...sim.all('person')]) {
    if (!isFree(p)) { if (p.act === 'work') { dropWork(sim, p); p.act = 'idle'; } continue; }
    if (p.act !== 'work') {
      if (daytime && (sim.tick + p.id) % 10 === 0 && chooseWork(sim, p)) p.act = 'work';
      continue;
    }
    const r = workTick(sim, p);
    if (r === 'none' || (r === 'pause' && !daytime)) { p.act = 'idle'; p.anim = 'stand'; }
  }
}

/** Tick with everybody at work (during the working share of the day when byDay). */
export function work(sim, ticks, { byDay = false, each } = {}) {
  for (let i = 0; i < ticks; i++) {
    sim.step();
    setFree(sim, !byDay || (sim.tick % DAY) * 1000 < DAY * WORK.dayShare);
    each?.(sim);
  }
}
/** Units of a resource that exist: stock, piles, hands, people, sites, finished buildings by cost, rocks, trees that are listed. */
export function units(sim, res, trees = []) {
  let n = sim.gods.reduce((s, g) => s + (g.hand.res === res ? g.hand.amount : 0), 0);
  for (const e of sim.entities.values()) {
    if (e.kind === 'town') n += e.stock[res];
    else if (e.kind === 'pile') n += e.res === res ? e.amount : 0;
    else if (e.kind === 'person') n += e.carry?.res === res ? e.carry.amount : 0;
    else if (e.kind === 'building') { n += e.site ? e.site[res] ?? 0 : res === 'food' ? 0 : costOf(e, res); n += (e.repair?.[res] ?? 0) + (e.grow?.[res] ?? 0); }
    else if (e.kind === 'rock') n += res === 'ore' ? e.ore : 0;
    else if (e.kind === 'tree' && res === 'wood' && trees.includes(e.id)) n += woodLeft(e);
  }
  return n;
}
