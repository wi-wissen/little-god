// Chapter 4 of the handbook: food, wood and ore, and how much of each a town needs.
import { ARMY } from '../../src/sim/data/army.js';
import { ANIMALS, HERD } from '../../src/sim/data/animals.js';
import { BUILD, BUILDINGS as B } from '../../src/sim/data/buildings.js';
import { HAND } from '../../src/sim/data/hand.js';
import { MIRACLES } from '../../src/sim/data/miracles.js';
import { NATURE as N } from '../../src/sim/data/nature.js';
import { JOBS, PEOPLE as P } from '../../src/sim/data/people.js';
import { FERTILITY, WORK as W } from '../../src/sim/data/resources.js';
import { SKIRMISH } from '../../src/sim/data/rival.js';
import { M } from '../../src/sim/fixed.js';
import { chapterOf } from './kit.js';
import { de, en } from './text/goods.js';

const eaten = (heads) => heads * P.foodPerDay, farmers = (heads, more = 1000, pace = 1000) => Math.ceil((eaten(heads) * 1000000) / (JOBS.farmer.perDay * more * pace));
/** Walking there and back with a load, against the distance the daily yields are meant for (permille of the yield); the rest of the time is work at the place */
export const byWay = (job, metres) => { const trip = (m) => (m * M) / P.speed + (m * M * 1000) / (P.speed * W.loadedSpeed) + W.lift, trips = JOBS[job].perDay / W.load[job], budget = 4800 * W.dayShare / 1000, work = budget - trips * trip(W.way / M); return Math.round((1000 * budget) / (work + trips * trip(metres))); };
const numbers = (p) => ({
  N, W, JOBS, days: 4, tree: p.n(N.treeWood[1]), sapling: p.n(N.treeWood[0]), rock: p.n(N.rockOre), mines: Object.values(SKIRMISH.wealth).map((w) => p.n(w.mine)), store: p.n(B.centre.store), load: p.n(HAND.maxLoad), waste: BUILD.pourWaste / 10, grow: N.treeGrowDays, ripe: p.n(((W.matureTree - 100) / 900) * N.treeGrowDays, 0), seed: p.n(N.seedEvery / 4800),
  free: P.freeWork / 10, eats: P.foodPerDay, soldier: p.n(P.foodPerDay * ARMY.eats), reach: p.m(W.reach), next: p.m(W.discipleReach), home: p.m(W.homeNear), homeBoost: (W.homeBoost - 1000) / 10, boost: W.boost / 10, refiner: W.refiner / 10, all: p.n((W.boost + W.refiner * B.granary.workers) / 10), r: p.m(B.granary.r),
  best: (FERTILITY.base + FERTILITY.water + FERTILITY.low + FERTILITY.flat) / 10, worst: FERTILITY.base / 10, water: p.m(FERTILITY.waterReach), mana: p.n(MIRACLES.water.mana), rain: MIRACLES.water.field / 10,
  far: (m) => ['farmer', 'forester', 'miner'].map((j) => `${p.n(byWay(j, m) / 10, 0)} %`), sheep: p.n(ANIMALS.sheep.food), deer: p.n(ANIMALS.deer.food), herd: HERD, field: B.field.workers, fieldWood: p.wood('field'),
  town: [30, 60, 100, 200].map((h) => [p.n(h), p.n(eaten(h)), p.n(farmers(h)), p.n(Math.ceil((eaten(h) * 1000) / (JOBS.farmer.perDay * P.freeWork))), p.n(farmers(h, 1000 + W.boost))]), stock: W.stock, villa: p.wood('villa'), hold: p.n(B.storehouse.store), storehouse: p.wood('storehouse'), cap: p.n(B.centre.store / eaten(100)),
});
export default chapterOf({ de, en }, numbers, 'heft-goods');
