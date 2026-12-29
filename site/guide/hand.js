// Chapter 2 of the handbook: the hand, the camera and every key of the game (from src/ui/keys.js, as they are at first).
import { SIGNS } from '../../src/game/signs.js';
import { KEYS, WORDS } from '../../src/ui/keys.js';
import { BUILD } from '../../src/sim/data/buildings.js';
import { GOALS } from '../../src/sim/data/goals.js';
import { HAND, PHYSICS } from '../../src/sim/data/hand.js';
import { INFLUENCE } from '../../src/sim/data/influence.js';
import { MIRACLES } from '../../src/sim/data/miracles.js';
import { PEOPLE } from '../../src/sim/data/people.js';
import { WORK } from '../../src/sim/data/resources.js';
import { PRICES } from '../../src/sim/data/tribute.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import { chapterOf } from './kit.js';
import { de, en } from './text/hand.js';

const glyph = (k) => { const { points, aspect: a } = SIGNS[k]; return `<svg viewBox="-2 -2 ${16 * a + 4} 20" aria-hidden="true"><polyline points="${points.map((p) => `${(p.x * 16 * a).toFixed(1)},${(p.y * 16).toFixed(1)}`).join(' ')}"/></svg>`; };
const numbers = (p) => {
  const k = (x) => p.game(`menu.keys.${x}`);
  return {
    load: p.n(HAND.maxLoad), fill: p.n(HAND.maxLoad / HAND.scoopRate / 10), waste: BUILD.pourWaste / 10, store: p.m(WORK.pourReach), field: BUILD.fieldSize, refund: BUILD.refund / 10,
    top: p.n(PHYSICS.maxSpeed / 100), hurt: p.n((PEOPLE.impactFrom / 100) * 3.6, 0), dead: p.n((PEOPLE.impactFrom / 100 + PEOPLE.hp / PEOPLE.impactPerMs) * 3.6, 0), reach: p.n(INFLUENCE.reach / 10), more: p.n(INFLUENCE.reachPerWorshipper) /* seconds per ten of them */,
    help: p.m(GOALS.help), several: HAND.several.max, buy: { several: p.n(PRICES[HAND.several.item]), push: p.n(PRICES[HAND.ghost.item]), signs: p.n(PRICES['hand.signs']) }, free: CREATURE.hold.free / 10,
    signs: `<ul class="signs">${Object.keys(MIRACLES).map((m) => `<li>${glyph(m)}<span>${p.game(`miracle.${m}`)}</span></li>`).join('')}</ul>`,
    keys: KEYS.map(({ caps, what, fixed }) => [caps.map((x) => p.key(WORDS.includes(x) ? k(`cap.${x}`) : x)).join(' '), k(`do.${what}`) + (fixed ? ' *' : '')]),
  };
};
export default chapterOf({ de, en }, numbers, 'heft-hand');
