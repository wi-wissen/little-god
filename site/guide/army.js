// Chapter 9 of the handbook: soldiers, walls and how a town is taken.
import { ALIGN, DEEDS } from '../../src/sim/data/alignment.js';
import { ARMS, ARMY as Y, ARROW, COURAGE as K, GRIEF, SECURITY, SIEGE, STONE, WALLTOP, WARN } from '../../src/sim/data/army.js';
import { BUILDINGS as B } from '../../src/sim/data/buildings.js';
import { WALL } from '../../src/sim/data/influence.js';
import { PEOPLE } from '../../src/sim/data/people.js';
import { AIMS, PRICES } from '../../src/sim/data/tribute.js';
import { chapterOf } from './kit.js';
import { de, en } from './text/army.js';

const s = (p, t) => p.n(t / 10, 1);
/** Seconds until a centre with this impressiveness gives in to so many fresh soldiers (src/sim/systems/army/siege.js) */
export const siege = (impress, men) => Math.min(SIEGE.most, Math.max(SIEGE.least, Math.trunc((SIEGE.middle * impress) / (SIEGE.force * men * 10)))) / 10;
const numbers = (p) => ({
  ALIGN, K, Y, WALLTOP, arm: Object.fromEntries(Object.entries(ARMS).map(([k, a]) => [k, { ...a, ore: p.n(a.cost.ore), wood: p.n(a.cost.wood), range: p.m(a.range), sec: s(p, a.every), pace: p.n(a.speed / 100, 1), price: p.n(PRICES[a.from]), houseWood: p.n(B[a.from].wood), houseOre: p.n(B[a.from].ore) }])),
  size: Y.size, eats: p.n(PEOPLE.foodPerDay * Y.eats), level: Y.perLevel / 10, fire: ARROW.fireFrom, far: ARROW.far / 10, cover: ARROW.cover / 10, near: p.m(STONE.near), leave: s(p, Y.leave), half: Y.raze / 10, grief: GRIEF.points, griefFor: p.said(GRIEF.ticks), least: SIEGE.least / 10, most: SIEGE.most / 10, ring: p.m(SIEGE.near), foes: p.m(SIEGE.r), ahead: p.n(Math.round(WARN.ahead / 100) * 10),
  siege, walls: ['wall', 'strongWall', 'gate'].map((k) => { const b = B[k]; return { k, ore: p.n(b.ore), hp: p.n(b.hp), shots: Math.ceil(b.hp / ARMS.catapult.damage), time: s(p, Math.ceil(b.hp / ARMS.catapult.damage) * ARMS.catapult.every), h: p.m(b.h) }; }), line: [WALL.minLength, WALL.maxLength].map((x) => p.m(x)), snap: p.m(WALL.gateSnap), strong: p.price('strongWall'), aim: p.n(AIMS.ring.tribute), taken: p.n(-DEEDS.cityTaken / 1000), killed: p.n(-DEEDS.killed / 1000, 1), SECURITY,
});
export default chapterOf({ de, en }, numbers, 'heft-battle');
