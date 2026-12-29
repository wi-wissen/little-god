// Chapter 3 of the handbook: the people, their needs, their work and their children.
import { BUILDINGS as B } from '../../src/sim/data/buildings.js';
import { AIMS, PRICES } from '../../src/sim/data/tribute.js';
import { IMPRESS } from '../../src/sim/data/impress.js';
import { ROAD } from '../../src/sim/data/nav.js';
import { JOBS, PEOPLE as P, YEAR } from '../../src/sim/data/people.js';
import { WORK } from '../../src/sim/data/resources.js';
import { DAY } from '../../src/sim/fixed.js';
import { chapterOf } from './kit.js';
import { de, en } from './text/people.js';

const min = (p, t) => p.n(t / 600, 0);
const numbers = (p) => ({
  P, day: p.min(DAY), work: p.said(Math.round(P.eveningAt / 60) * 60), night: p.said(DAY - P.nightAt), adult: min(p, P.adultAt), old: min(p, P.oldAt), die: min(p, P.dieAt), years: { adult: P.adultAt / YEAR, old: P.oldAt / YEAR, die: P.dieAt / YEAR }, year: p.min(YEAR),
  eats: P.foodPerDay, starve: p.n(P.starveAfter / DAY), more: p.n(P.hp / P.starvePerDay), free: P.freeWork / 10, joy: P.joyWork / 10, crowd: P.surround.crowdFrom, crowdNear: p.m(P.surround.crowdR), near: p.m(WORK.discipleNear), family: p.n(P.adultAt && WORK.familyNear / 1000, 1), centre: p.m(P.atCentre), again: p.m(WORK.discipleReach),
  about: min(p, P.childEvery), nursery: P.births.nursery / 10, fertility: P.births.fertility / 10, tavern: P.births.tavern / 10, grow: P.grow / 10, span: P.span, joyAbove: P.joyAbove, slow: 100 - P.slow / 10, corpse: min(p, P.corpseTicks), buried: p.said(P.buriedAfter), road: ROAD.speed / 10 - (ROAD.speed > 1000 ? 100 : 0), roadMood: P.surround.road, roadImpress: IMPRESS.road, homeless: -IMPRESS.homeless, impact: P.surround.corpse,
  lasts: Object.fromEntries(Object.entries(P.decay).map(([k, v]) => [k, p.n(1000 / v, 1)])), jobs: Object.fromEntries(Object.entries(JOBS).map(([k, v]) => [k, v.perDay ?? ''])), feeds: p.n(JOBS.farmer.perDay / P.foodPerDay), refiner: WORK.refiner / 10, manaMood: WORK.manaMood, town: WORK.townFrom, city: WORK.cityFrom, well: p.n(PRICES.well), beds: B.villa.beds,
  aims: AIMS,
});
export default chapterOf({ de, en }, numbers, 'heft-people');
