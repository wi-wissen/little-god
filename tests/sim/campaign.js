// Helpers for the tests of single lands.

import { readFileSync, readdirSync } from 'node:fs';
import { M, dist } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { LINES } from '../../src/sim/data/lines.js';
import { reachable } from '../../src/sim/nav.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { startDuel } from '../../src/sim/systems/duel.js';
import { creatureOf } from '../../src/sim/systems/creature.js';
import { checkTable, unspoken } from '../../src/sim/systems/goals/check.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { Player } from '../../scripts/play/player.js';
import { Regent } from '../../scripts/play/regent.js';

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));
const EVENTS = new Set(files('src/sim').flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/emit\(([^{]*)\{/g)].flatMap((m) => [...m[1].matchAll(/'(\w+)'/g)].map((x) => x[1]))));

export const land = (id, options = {}, seed = 1) => new Sim({ land: id, seed, options: { story: 1, ...options } });
/** A land in which nothing happens but the table */
export const story = (id, options) => land(id, options);
export const places = (sim) => sim.def.places;
export const townOf = (sim, name) => [...sim.all('town')].find((t) => t.name === name);
export const heads = (sim, name) => { const t = townOf(sim, name); return t ? [...sim.all('person')].filter((p) => p.town === t.id).length : 0; };
export const way = (sim, a, b) => reachable(sim, a.x, a.z + 9 * M, b.x, b.z + 9 * M);
/** Every gate becomes a piece of wall. */
export function shut(sim) {
  for (const g of [...sim.all('building')].filter((b) => b.type === 'gate')) { const { id: _, ...rest } = g; sim.remove(g); sim.add({ ...rest, type: 'wall' }); }
  sim.cache.buildingsChanged = (sim.cache.buildingsChanged ?? 0) + 1;
}
/** Everybody leaves a town, as if it had been won over. */
export function empty(sim, name) { const t = townOf(sim, name); if (t) for (const p of [...sim.all('person')]) if (p.town === t.id && !p.named) sim.remove(p); }

/** Mistakes in the table, lines nobody speaks */
export const checked = (id) => checkTable(land(id), EVENTS);
export const silent = (id) => unspoken(land(id).def, LINES).filter((l) => !l.endsWith('.name'));

/** A quiet start of so many ticks, saved and loaded in the middle: throws when both do not go on alike. */
export function sameAfterLoading(id, ticks) {
  const a = land(id);
  let died = 0;
  const run = (s, n, count) => { for (let i = 0; i < n; i++) { s.step(); if (count) for (const e of s.events) if (e.type === 'died' && e.cause === 'hunger') died++; } };
  run(a, ticks / 2, true);
  const b = loadGame(JSON.parse(JSON.stringify(saveGame(a))));
  run(a, ticks / 2, true); run(b, ticks / 2);
  if (a.hash() !== b.hash()) throw new Error(`${id} goes on differently after loading`);
  return { died, result: resultOf(a) };
}

/** Plays a single quest, as if so much time had passed. how(player, regent) is called as long as it is open. */
export function quest(id, key, how, { evil = false, at = 0, creature, flags = {}, minutes = 10, unlocked = [], border = 0, prepare } = {}) {
  const sim = land(id, { from: { land: 'cove', tribute: 0, unlocked, alignment: evil ? -200 : 200, flags, creature: { age: 60000, lean: {}, fat: 200, ...creature } } });
  sim.run(1);
  // At most two quests are open at once: the others are out of the way
  const { rows } = sim.sys.goals;
  for (const k in rows) if (/^q\d/.test(k) && k.split('.')[0] !== key) rows[k].s = 3;
  sim.tick = Math.max(sim.tick, at - 20);
  const p = new Player(sim, { evil, limit: sim.tick + minutes * 600 }), r = new Regent(p);
  // A larger town than there is
  if (border) { const { x, z } = p.town; sim.cache.influence = { has: (_, px, pz) => dist(px, pz, x, z) <= border * M }; }
  prepare?.(p);
  while (!p.over && !p.done.some((d) => d[1] === key)) { if (p.quests().some((q) => q.id === key)) how(p, r); p.wait(10); }
  return p;
}

/** Both creatures wrestle at a place from then on. @returns {any} duelEnd */
export function startDuelAt(sim, at, tick) {
  sim.tick = tick - 10; sim.run(40);
  const a = creatureOf(sim, 0), b = creatureOf(sim, 1);
  sim.move(a, at.x, at.z); sim.move(b, at.x + 5 * M, at.z);
  a.path = b.path = null;
  startDuel(sim, a, b);
  for (let i = 0; i < 3000; i++) { sim.step(); const e = sim.events.find((x) => x.type === 'duelEnd'); if (e) { sim.run(20); return e; } }
  return null;
}

/** Raids that begin from a minute on, within so many ticks: [town, arm, men, does it want the town] */
export function raidsAt(sim, minute, ticks = 60) {
  const known = new Set(sim.sys.rival.raids), seen = [], { rows } = sim.sys.goals;
  sim.run(20);
  // No quest brings a truce in between
  for (const k in rows) if (/^q\d/.test(k)) rows[k].s = 3;
  sim.tick = minute * 600 - 10;
  for (let i = 0; i < ticks; i++) { sim.step(); for (const r of sim.sys.rival.raids) if (!known.has(r)) { known.add(r); seen.push([sim.get(r.town).name, r.arm, r.n, r.take]); } }
  return seen;
}
