// Chapter 11 of the handbook: what brings tribute and everything it buys. Both lists come from the rules.
import { BUILDINGS as B } from '../../src/sim/data/buildings.js';
import { MIRACLES } from '../../src/sim/data/miracles.js';
import { PEOPLE as P, ZEAL } from '../../src/sim/data/people.js';
import { WORK } from '../../src/sim/data/resources.js';
import { SKIRMISH } from '../../src/sim/data/rival.js';
import { AIMS, COMPANY, NEEDS, PRICES, SHOP } from '../../src/sim/data/tribute.js';
import { GOALS } from '../../src/sim/data/goals.js';
import { nth } from './buildings.js';
import { chapterOf } from './kit.js';
import { de, en } from './text/tribute.js';

const numbers = (p) => {
  const v = (x) => ({ v: x, s: p.n(x) }), name = (k) => (B[k] ? p.b(k) : MIRACLES[k] ? p.game(`miracle.${k}`) : p.game(k.startsWith('toy.') ? k : `ui.ability.${k}`)), sum = (o) => Object.values(o).reduce((n, x) => n + x, 0);
  return {
    price: (k) => p.n(PRICES[k]), free: Object.entries(B).filter(([k, b]) => !b.tribute && k !== 'centre').map(([k]) => p.b(k)), all: p.n(sum(PRICES)), start: p.n(SKIRMISH.tribute), won: [GOALS.won.beach, GOALS.won.lindra].map((x) => p.n(x)), wonder: p.n(AIMS.wonder.tribute), aim: (k) => p.n(AIMS[k].tribute), along: { men: COMPANY.veterans.men, each: p.n(COMPANY.veterans.each), level: COMPANY.veterans.level / 10, catapult: p.n(COMPANY.catapult), first: p.n(COMPANY.people.first), more: COMPANY.people.more / 10, most: COMPANY.people.most },
    aims: Object.entries(AIMS).map(([k, a]) => [p.game(`aim.${k}`), v(a.tribute)]), aimsAll: p.n(Object.values(AIMS).reduce((n, a) => n + a.tribute, 0)),
    /** Buildings by what one point of impressiveness costs, the cheapest first */
    worth: SHOP.buildings.map((k) => [k, PRICES[k] / B[k].impress]).sort(([, a], [, b]) => a - b).map(([k, x]) => [name(k), v(PRICES[k]), v(B[k].impress), { v: x, s: p.n(x, 0) }]),
    other: [...SHOP.miracles, ...SHOP.hand, ...SHOP.creature].map((k) => [name(k), v(PRICES[k]), NEEDS[k] ? 1 : 0]).sort((a, b) => a[1].v - b[1].v).map(([a, b, needs]) => [a + (needs ? ' *' : ''), b]),
    temple: p.n(B.temple.impress), temples: p.n(nth('temple', 2)), flow: WORK.templeFlow / 10, work: ZEAL.of.university.field[0] / 10, births: P.births.nursery / 10,
  };
};
export default chapterOf({ de, en }, numbers, 'heft-worship');
