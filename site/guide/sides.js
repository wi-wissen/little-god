// Chapter 7 of the handbook: good and evil. Every deed the rules count stands in its table (tests/guide.test.js).
import { ALIGN, DEEDS as D } from '../../src/sim/data/alignment.js';
import { BUILDINGS as B } from '../../src/sim/data/buildings.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import { GOALS } from '../../src/sim/data/goals.js';
import { CONVERT, FEELING, IMPRESS } from '../../src/sim/data/impress.js';
import { SACRIFICE } from '../../src/sim/data/miracles.js';
import { PEOPLE as P, PERKS, ZEAL } from '../../src/sim/data/people.js';
import { WORK } from '../../src/sim/data/resources.js';
import { AIMS } from '../../src/sim/data/tribute.js';
import { chapterOf } from './kit.js';
import { de, en } from './text/sides.js';

/** The deeds of the table, by what they are about */
export const ROWS = [['groupFast', 'groupRefused', 'groupStarved'], ['happy', 'neglected', 'spacious', 'slum', 'starved'], ['healed', 'sacrificed', 'sacrificedAnimal', 'killed'], ['buildGood', 'buildEvil'], ['treePlanted', 'treeWatered', 'treeUprooted'], ['cultivated', 'entangled', 'blockaded'], ['siren', 'cityTaken', 'villageRuined']];
const numbers = (p) => ({
  D, rows: ROWS.flat(), points: (k) => { const x = D[k] / 1000; return { v: x, s: `${x > 0 ? '+' : '−'}${p.n(Math.abs(x), 2)}` }; },
  side: GOALS.side / 10, cruel: -CREATURE.cruelAt / 10, evil: -P.evilAlign / 10, joy: P.joyAbove, joyWork: P.joyWork / 10, riot: P.riotBelow, limit: P.surround.limit, fast: p.said(CONVERT.fast), young: p.n(SACRIFICE.ages[0][1]), old: p.n(SACRIFICE.ages.at(-1)[1]), from: SACRIFICE.ages.at(-1)[0], fame: IMPRESS.fame, fameMost: p.n(IMPRESS.fame * 100), infamy: IMPRESS.infamy, fear: FEELING.mostFear / 10, favour: FEELING.most / 10, animal: p.n(SACRIFICE.animal), flight: 14, praying: p.n(SACRIFICE.ages[0][1] / (600 / WORK.manaTicks), 0),
  extreme: p.n(AIMS.extreme.tribute), happy: ALIGN.happyAbove, perks: PERKS, learned: ZEAL.of.university.field[0] / 10, r: (k) => p.m(B[k].r), good: Object.entries(B).filter(([, b]) => b.align > 0).map(([k]) => p.b(k)), bad: Object.entries(B).filter(([, b]) => b.align < 0).map(([k]) => p.b(k)), all: Math.min(ZEAL.most, Object.values(PERKS).filter((x) => x.mood < 0).reduce((n, x) => n + x.work, 0)) / 10,
  worn: Math.round((1 - (ALIGN.repeat / 1000) ** 100) / (1 - ALIGN.repeat / 1000)), welcomes: 56,
});
export default chapterOf({ de, en }, numbers, 'heft-dark');
