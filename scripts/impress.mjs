// How impressive does a town of a good player get, and when? Builds the towns of lands 2 to 6 with commands only: starting means and income
// as in docs/kampagne, no miracles; the creature builds. node scripts/impress.mjs [land …] [seed=1] [plan=greedy|test] [list]
// greedy: spends material, tribute and time where they impress most, a villa where people need one; test: the plan of the test players (town.js).

import { pathToFileURL } from 'node:url';
import { BUILDINGS } from '../src/sim/data/buildings.js';
import { M, idiv } from '../src/sim/fixed.js';
import { Sim } from '../src/sim/sim.js';
import { plantRock } from '../src/sim/systems/flora.js';
import { impressOf } from '../src/sim/systems/impress.js';
import { addBuilding, addPerson } from '../src/sim/town.js';
import { Architect } from './play/architect.js';
import { Player } from './play/player.js';
import { Mayor } from './play/town.js';

const MIN = 600;
/** ground: the land it is played on (5 and 6 do not exist yet), start and tribute of docs/kampagne, silver: [minute, amount], people who join:
 *  [minute, number]; aims: [minute, impress] that docs/kampagne asks for, thresholds with half of the possible favour */
export const LANDS = {
  2: { ore: 5000, ground: 'cove', people: 24, stock: [2500, 4000, 500], tribute: 17500, own: [], silver: [[8, 15000], [14, 10000], [20, 15000], [30, 10000]], joins: [[22, 6], [30, 10], [38, 12]], until: 45, aims: [[18, 4500], [28, 8500]] },
  3: { ore: 7000, ground: 'fjell', people: 30, stock: [3000, 5000, 1000], tribute: 72500, own: ['temple', 'well'], silver: [[8, 20000], [14, 20000], [24, 20000], [32, 20000]], joins: [[22, 8], [30, 16], [38, 16]], until: 65, aims: [[20, 7000], [28, 10000], [38, 14000]] },
  4: { ore: 14000, ground: 'highfjell', people: 36, stock: [4000, 6000, 2000], tribute: 102500, own: ['temple', 'well', 'cottage', 'nursery'], silver: [[14, 40000], [24, 40000], [34, 40000], [46, 40000]], joins: [[14, 10], [20, 10], [32, 12], [40, 14], [50, 14]], more: ['pen', 'villa'], until: 80, aims: [[12, 6000], [25, 12000], [40, 15000]] },
  5: { ore: 12000, ground: 'cove', people: 36, stock: [4000, 8000, 2500], tribute: 132500, own: ['temple', 'well', 'cottage', 'nursery', 'university', 'manor'], silver: [[14, 40000], [24, 40000], [34, 40000], [46, 40000]], joins: [[18, 12], [24, 12], [30, 14], [36, 12], [45, 15], [55, 15]], more: ['pen', 'villa', 'potteryMarket'], until: 80, aims: [[20, 12000], [28, 15000], [35, 27000]] },
  6: { ore: 20000, ground: 'fjell', people: 40, stock: [6000, 12000, 3000], tribute: 142500, own: ['temple', 'well', 'cottage', 'nursery', 'university', 'manor', 'baths', 'potteryMarket', 'siren'], silver: [[14, 40000], [24, 40000], [34, 40000], [46, 50000]], joins: [[16, 9], [22, 9], [28, 11], [33, 25], [41, 25], [49, 25], [57, 15]], more: ['pen', 'villa', 'temple'], until: 85, aims: [[15, 15000], [30, 20000], [42, 28000]] },
};

/** @param {number|string} land @param {{ seed?: number, plan?: string }} [o] @returns {{ curve: any[], player: Player }} impress once a minute */
export function grow(land, { seed = 1, plan = 'greedy' } = {}) {
  const L = LANDS[land], sim = new Sim({ land: L.ground, seed, options: { story: 1, from: { land: 'beach', tribute: L.tribute, unlocked: L.own, alignment: 100 } } });
  const p = new Player(sim, { limit: L.until * MIN }), home = p.town, folk = [...sim.all('person')].filter((q) => q.town === home.id);
  // Only the own town: others would change the figures from land to land
  for (const t of [...sim.all('town')]) if (t !== home) { for (const k of ['person', 'building']) for (const e of [...sim.all(k)]) if (e.town === t.id) sim.remove(e); sim.remove(t); }
  Object.assign(home.stock, { food: L.stock[0], wood: L.stock[1], ore: L.stock[2] });
  const arrive = (k) => { for (let i = 0; i < k; i++) addPerson(sim, home, home.x + ((i % 6) - 3) * M, home.z + (11 + idiv(i, 6)) * M, { sex: i % 2, days: 5 + (i % 6) }); };
  // The ore of docs/kampagne
  for (let left = L.ore - [...sim.all('rock')].reduce((n, r) => n + r.ore, 0), i = 0; left > 0; i++) {
    const a = i * 2.4, r = (70 + (i % 9) * 5) * M, x = home.x + Math.round(Math.cos(a) * r), z = home.z + Math.round(Math.sin(a) * r);
    if (i > 400) break;
    if (sim.terrain.inside(x, z) && sim.terrain.heightAt(x, z) > 500) left -= plantRock(sim, x, z, { size: 1100 }).ore;
  }
  arrive(Math.max(0, L.people - folk.length));
  const mayor = plan === 'greedy' ? new Architect(p) : new Mayor(p, { plan: ['altar', 'altar', 'pen', 'temple', 'well', 'nursery', 'altar', 'well', 'meadow', 'graveyard', 'well', 'retirement', 'pen', 'university', 'storehouse', 'meadow', 'altar', 'well'], shop: ['temple', 'well', 'nursery', 'graveyard', 'meadow', 'retirement', 'university'] });
  for (const type of L.more ?? []) for (const [x, z] of p.rings(16, 60)) if (p.can('build', { building: type, x, z, rot: 0 }) || (BUILDINGS[type].tribute && p.can('build', { building: 'altar', x, z, rot: 0 }) && p.can('build', { building: 'pen', x, z, rot: 0 }))) { addBuilding(sim, home, type, x, z, 0); break; }
  p.send('creatureRole', { role: 'build' });
  p.send('creatureLeash', { x: home.x + 4 * M, z: home.z + 14 * M });
  const curve = [];
  p.onStep = () => {
    if (sim.tick % MIN) return;
    const m = sim.tick / MIN;
    for (const [at, k] of L.silver) if (at === m) sim.gods[0].tribute += k;
    for (const [at, k] of L.joins) if (at === m) arrive(k);
    curve.push({ m, ...impressOf(sim, home), people: p.numbers().total, wood: home.stock.wood, ore: home.stock.ore, tribute: sim.gods[0].tribute, buildings: p.buildings().filter((b) => !b.site).length });
  };
  while (sim.tick < p.limit) mayor.act();
  return { curve, player: p };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2), opt = (k, d) => args.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1) ?? d, lands = args.filter((a) => LANDS[a]);
  for (const land of lands.length ? lands : Object.keys(LANDS)) {
    const L = LANDS[land], { curve, player: p } = grow(land, { seed: Number(opt('seed', 1)), plan: opt('plan', 'greedy') });
    console.log(`\nland ${land}`);
    for (const c of curve) if (c.m % 5 === 0) console.log(`${String(c.m).padStart(3)} min ${String(c.total).padStart(6)}  buildings ${c.parts.buildings} place ${c.parts.place} roads ${c.parts.roads} trees ${c.parts.trees} places ${c.parts.people} homeless ${c.parts.homeless} | people ${c.people} houses ${c.buildings} wood ${c.wood} ore ${c.ore} tribute ${c.tribute}`);
    for (const [m, goal] of L.aims) console.log(`goal ${goal} at ${m} min: ${curve[m - 1].total}, reached ${curve.find((c) => c.total >= goal)?.m ?? 'never'}`);
    if (args.includes('list')) { const all = {}; for (const b of p.buildings()) all[b.type] = (all[b.type] ?? 0) + 1; console.log(JSON.stringify(all), 'open', p.sites().length, JSON.stringify(p.rejects), 'unlocked', p.sim.gods[0].unlocked.join(' ')); }
  }
}
