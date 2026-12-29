// Balance table of the arms: battles of equal cost on open ground, at close quarters, and across a wall. node scripts/battle.mjs
import { pathToFileURL } from 'node:url';
import { ARMS } from '../src/sim/data/army.js';
import { M } from '../src/sim/fixed.js';
import { addGod } from '../src/sim/gods.js';
import { Sim } from '../src/sim/sim.js';
import { addBuilding, addPerson, addTown } from '../src/sim/town.js';
import { addPlatoon, engineOf, menOf } from '../src/sim/systems/army.js';

const C = 256 * M;
/** Flat land with two towns far away. */
export function field(seed = 1) {
  const sim = new Sim({ seed });
  for (const e of [...sim.entities.values()]) sim.remove(e);
  sim.terrain.heights.fill(5000);
  sim.terrain.version++;
  while (sim.gods.length < 2) addGod(sim);
  const towns = [0, 1].map((god) => addTown(sim, { god, x: C + (god ? 200 : -200) * M, z: C, altar: false, stock: { food: 20000 } }));
  return { sim, towns };
}
/** a and b: [arm, men, level?]; away: metres between the flags; wall: a wall of b between them */
export function battle(a, b, { away = 60, wall = 0, seed = 1, ticks = 3000, swap = 0 } = {}) {
  const { sim, towns } = field(seed), q = [];
  for (const i of swap ? [1, 0] : [0, 1]) {
    const [arm, n, level = 1] = i ? b : a;
    q[i] = addPlatoon(sim, towns[i], arm, n, C + (i ? 1 : -1) * away * M / 2, C, { level, rot: i ? 3072 : 1024 });
  }
  if (wall) for (let k = -12; k <= 12; k++) addBuilding(sim, towns[1], 'wall', C + away * M / 2 - 6 * M, C + k * 10 * M, 1024, { w: 10600 });
  sim.command({ type: 'order', god: 0, target: q[0].id, at: q[1].id });
  if (!wall) sim.command({ type: 'order', god: 1, target: q[1].id, at: q[0].id });
  let t = 0;
  const gone = (o) => sim.get(o.id) !== o || !menOf(sim, o).length || o.order === 'flee' || (o.arm === 'catapult' && !engineOf(sim, o));
  for (; t < ticks && !gone(q[0]) && !gone(q[1]); t++) sim.step();
  return { left: q.map((o) => (sim.get(o.id) === o ? menOf(sim, o).length : 0)), winner: gone(q[0]) === gone(q[1]) ? -1 : gone(q[0]) ? 1 : 0, seconds: Math.round(t / 10) };
}
export const costOf = (arm, n) => (arm === 'catapult' ? ARMS.catapult.cost.wood + ARMS.catapult.cost.ore : n * ARMS[arm].cost.ore);
export const ROWS = [
  // name, a, b, options, expected winner (0 = a, 1 = b)
  ['swords – bows, close (8 m)', ['sword', 50], ['bow', 40], { away: 8 }, 0],
  ['swords – bows, field (90 m)', ['sword', 50], ['bow', 40], { away: 90 }, 1],
  ['swords – bows behind a wall', ['sword', 50], ['bow', 40], { away: 60, wall: 1, ticks: 1200 }, 1],
  ['swords – catapult', ['sword', 75], ['catapult', 10], { away: 90 }, 0],
  ['bows – catapult', ['bow', 60], ['catapult', 10], { away: 90 }, 0],
  ['50 swords – 25 swords', ['sword', 50], ['sword', 25], { away: 60 }, 0],
  ['25 swords level 7 – 40 level 1', ['sword', 25, 7], ['sword', 40], { away: 60 }, 0],
];
export function table(seeds = 3) {
  return ROWS.map(([name, a, b, o, expected]) => {
    const all = Array.from({ length: seeds * 2 }, (_, i) => battle(a, b, { ...o, seed: 1 + (i >> 1), swap: i % 2 })), mean = (f) => Math.round(all.reduce((s, r) => s + f(r), 0) / all.length);
    return { name, cost: `${costOf(...a)} : ${costOf(...b)}`, winsA: all.filter((r) => r.winner === 0).length, winsB: all.filter((r) => r.winner === 1).length, leftA: mean((r) => r.left[0]), leftB: mean((r) => r.left[1]), seconds: mean((r) => r.seconds), ok: all.filter((r) => r.winner === expected).length * 4 >= all.length * 3 ? 'yes' : 'NO' };
  });
}
/** Milliseconds per tick with 2 × 200 soldiers fighting and 300 villagers (goal: below 1.5 on average). */
export function load(ticks = 300) {
  const { sim, towns } = field(), [t] = towns;
  for (let i = 0; i < 30; i++) addBuilding(sim, t, 'villa', t.x - 40 * M + (i % 6) * 14 * M, t.z + 20 * M + Math.trunc(i / 6) * 13 * M);
  for (let i = 0; i < 300; i++) addPerson(sim, t, t.x + (i % 20) * M, t.z + 12 * M + Math.trunc(i / 20) * 400);
  const q = [0, 1].map((g) => Array.from({ length: 5 }, (_, k) => addPlatoon(sim, towns[g], k % 2 ? 'bow' : 'sword', 40, C + (g ? 1 : -1) * 35 * M, C + (k - 2) * 20 * M)));
  sim.run(20);
  for (const g of [0, 1]) q[g].forEach((o, k) => sim.command({ type: 'order', god: g, target: o.id, at: q[1 - g][k].id }));
  const at = (process.cpuUsage().user / 1000);
  sim.run(ticks);
  return ((process.cpuUsage().user / 1000) - at) / ticks;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const t = (process.cpuUsage().user / 1000); console.table(table()); console.log(`${Math.round((process.cpuUsage().user / 1000) - t)} ms; 2 × 200 soldiers and 300 villagers: ${Math.min(load(), load(), load()).toFixed(2)} ms per tick`); }
