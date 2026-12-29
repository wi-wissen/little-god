// Chapter 13 of the handbook: free play, playing together (only with a server in the build), building worlds.
import { GIVE, RIVAL, SEATS, SKIRMISH as S } from '../../src/sim/data/rival.js';
import { ARMS } from '../../src/sim/data/army.js';
import { LIMITS } from '../../src/sim/editor/world.js';
import { AIMS, PRICES } from '../../src/sim/data/tribute.js';
import { RULES } from '../../src/net/protocol.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import { PEOPLE } from '../../src/sim/data/people.js';
import { CONVERT } from '../../src/sim/data/impress.js';
import { chapterOf } from './kit.js';
import { de, en } from './text/free.js';

const min = (p, t) => p.n(t / 600, 0);
const numbers = (p) => ({
  S, tribute: p.n(S.tribute), people: S.people, stock: Object.fromEntries(Object.entries(S.stock).map(([k, v]) => [k, p.n(v)])), lasts: p.n(S.stock.food / S.people / PEOPLE.foodPerDay, 0), wealth: ['poor', 'normal', 'rich'].map((k) => [p.game(`menu.free.${k}`), p.n(S.wealth[k].trees), p.n(S.wealth[k].rocks), p.n(S.wealth[k].mine)]),
  sizes: ['small', 'medium', 'large'].map((k, i) => [p.game(`menu.free.${k}`), `${p.m(2 * S.start[i])} m`]), villages: S.village.threshold.map((x, i) => [p.n(x), p.n(S.village.people[i])]), home: p.n(S.home), late: min(p, S.late), tire: S.tire / 10, last: S.last / 10, firm: S.firm / 10, every: p.said(CONVERT.every),
  bow: ARMS.bow.cost.ore, peace: min(p, S.peace), creature: p.n((CREATURE.minHeight + (CREATURE.maxHeight - CREATURE.minHeight) * 0.1) / 1000), price: (k) => p.n(PRICES[k]), truce: min(p, RIVAL.firstAttack[1]), aim: (k) => p.n(AIMS[k].tribute), shelter: { r: p.m(S.shelter.r), harm: S.shelter.harm / 10 },
  seats: [SEATS.least, SEATS.most], colours: SEATS.colours, tend: min(p, SEATS.tend), away: p.n(RULES.awayMs / 1000), pauses: RULES.pauses, speeds: RULES.speeds, give: [GIVE.least, p.n(GIVE.most)], giveRest: p.n(GIVE.rest / 10), towns: LIMITS.towns, rivals: LIMITS.rivals,
});
export default chapterOf({ de, en }, numbers, 'heft-free');
