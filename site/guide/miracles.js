// Chapter 10 of the handbook: mana, the six miracles and the four wonders. All of them stand here (tests/guide.test.js).
import { BUILDINGS as B } from '../../src/sim/data/buildings.js';
import { FIRE, MIRACLES as W, ORB, SACRIFICE } from '../../src/sim/data/miracles.js';
import { FEELING } from '../../src/sim/data/impress.js';
import { NATURE } from '../../src/sim/data/nature.js';
import { WORK } from '../../src/sim/data/resources.js';
import { AIMS, PRICES } from '../../src/sim/data/tribute.js';
import { CHARGE, WONDERS as G } from '../../src/sim/data/wonders.js';
import { chapterOf } from './kit.js';
import { de, en } from './text/miracles.js';

export const SMALL = Object.keys(W), GREAT = Object.keys(G);
const numbers = (p) => ({
  W, G, ORB, name: (k) => p.game(`miracle.${k}`), mana: (k) => p.n(W[k].mana), price: (k) => (PRICES[k] ? p.n(PRICES[k]) : ''), r: (k, how) => { const r = W[k][how].r; return Array.isArray(r) ? p.m(r[1]) : p.m(r); }, secs: (t) => p.n(t / 10, 0),
  minute: p.n(600 / WORK.manaTicks), cap: [p.n(WORK.manaCap), p.n(2 * WORK.manaCap), p.n(3 * WORK.manaCap)], town: WORK.townFrom, city: WORK.cityFrom, mood: WORK.manaMood, temples: WORK.temples, flow: WORK.templeFlow / 10, more: WORK.templeCap / 10, altar: B.altar.prayers, temple: B.temple.prayers, first: p.said(W.water.mana * WORK.manaTicks / 10),
  ages: SACRIFICE.ages.map(([from, mana]) => [from, p.n(mana)]), animal: p.n(SACRIFICE.animal), basin: p.m(SACRIFICE.basin), water: W.water.field / 10, tree: NATURE.waterGrowth / 10, creature: W.heal.creature, dome: p.n(W.shield.pour.hp), burns: p.n(FIRE.building.fuel),
  stuff: (k) => `${p.n(B[k].wood)} / ${p.n(B[k].ore)}`, plan: (k) => p.price(k), size: `${p.m(B.siren.w)} × ${p.m(B.siren.d)}`, impress: p.n(B.siren.impress), reach: B.siren.influence, prayers: B.siren.prayers, warn: p.n(G.siren.warn / 10), aim: p.n(AIMS.wonder.tribute), pillory: CHARGE.pillory / 10, most: CHARGE.most / 10, near: p.m(CHARGE.r), altarFast: CHARGE.altar / 10, altarNear: p.m(CHARGE.altarR),
  siren: { r: p.m(G.siren.r), s: p.n(G.siren.ticks / 10), men: G.siren.soldiers, folk: G.siren.people }, quake: { l: p.m(G.earthquake.length), w: p.n((2 * G.earthquake.half) / 1000), c: G.earthquake.creature / 10 }, storm: { s: p.n(G.hurricane.ticks / 10), r: p.m(G.hurricane.r), way: p.n((G.hurricane.speed * G.hurricane.ticks) / 1000), hurt: G.hurricane.damage }, vol: { s: p.n(G.volcano.ticks / 10), h: p.m(G.volcano.height), rain: G.volcano.rain.map((x) => p.m(x)), hurt: G.volcano.damage, cool: p.n(G.volcano.cool / 10), rocks: G.volcano.rocks },
  favour: `${p.n(FEELING.healed.n / 10)} %`, healed: FEELING.healed.per,
});
export default chapterOf({ de, en }, numbers, 'heft-overgrowth');
