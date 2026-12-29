// Chapter 1 of the handbook: the first ten minutes.
import { BUILDINGS as B, buildTicks, crewOf } from '../../src/sim/data/buildings.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import { SACRIFICE } from '../../src/sim/data/miracles.js';
import { NATURE } from '../../src/sim/data/nature.js';
import { JOBS, PEOPLE, YEAR } from '../../src/sim/data/people.js';
import { WORK } from '../../src/sim/data/resources.js';
import { SKIRMISH } from '../../src/sim/data/rival.js';
import { DAY } from '../../src/sim/fixed.js';
import { chapterOf } from './kit.js';
import { de, en } from './text/start.js';

const numbers = (p) => ({
  day: p.min(DAY), dusk: p.said(Math.round(PEOPLE.nightAt / 60) * 60), night: p.said(DAY - PEOPLE.nightAt), beds: B.villa.beds, villa: p.wood('villa'), field: p.wood('field'), time: p.said(buildTicks('villa')), crew: crewOf('villa'),
  tree: p.n(NATURE.treeWood[1]), waste: 20, near: p.m(WORK.discipleNear), basin: p.m(SACRIFICE.basin), family: p.m(WORK.familyNear), child: p.said(PEOPLE.childEvery), grown: p.min(PEOPLE.adultAt), eats: PEOPLE.foodPerDay,
  farmer: JOBS.farmer.perDay, feeds: p.n(JOBS.farmer.perDay / PEOPLE.foodPerDay), forester: JOBS.forester.perDay, free: PEOPLE.freeWork / 10, hour: p.n(600 / WORK.manaTicks), species: CREATURE.species.length, stroke: p.n(100 / CREATURE.lesson, 0),
  skirmish: { ...SKIRMISH, tribute: p.n(SKIRMISH.tribute), wood: p.n(SKIRMISH.stock.wood), food: p.n(SKIRMISH.stock.food), lasts: p.n(SKIRMISH.stock.food / SKIRMISH.people / PEOPLE.foodPerDay, 0) }, year: p.min(YEAR), sad: PEOPLE.childMood,
});
export default chapterOf({ de, en }, numbers, 'heft-start');
