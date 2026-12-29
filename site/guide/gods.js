// Chapter 12 of the handbook: the gods the computer plays in free play. Nothing of the story.
import { MINDS, RIVAL as R, SKIRMISH } from '../../src/sim/data/rival.js';
import { chapterOf } from './kit.js';
import { de, en } from './text/gods.js';

const min = (p, t) => p.n(t / 600, 0), sec = (p, t) => p.n(t / 10, 0);
const numbers = (p) => ({
  minds: Object.keys(MINDS), skills: [0, 1, 2].map((k) => p.game(`menu.skill.${k}`)), mind: (k) => p.game(`menu.mind.${k}`),
  rest: R.rest.map((x) => sec(p, x)), menu: R.menu.map((x) => sec(p, x)), miss: R.miss.map((x) => p.m(x)), first: R.firstAttack.map((x) => min(p, x)), pause: R.pause.map((x) => min(p, x)), strike: R.strike.map((x) => p.said(x)), courage: R.courage.map((x) => p.n(x / 1000, 2)), hand: R.handSpeed.map((x) => p.n(x / 100, 0)),
  warn: sec(p, R.warn), give: min(p, R.campaign), patience: min(p, R.patience), engines: R.engines, late: min(p, SKIRMISH.late), last: SKIRMISH.last / 10, firm: SKIRMISH.firm / 10, home: p.n(SKIRMISH.home), tire: SKIRMISH.tire / 10, army: Object.fromEntries(Object.entries(MINDS).map(([k, m]) => [k, m.army.map((x) => x / 10)])),
  shop: (k) => MINDS[k].shop.slice(0, 4).map((x) => (p.has && x in p.items ? p.items[x] : p.b(x))).join(', '),
});
export default chapterOf({ de, en }, (p) => numbers({ ...p, items: { fire: p.game('miracle.fire'), heal: p.game('miracle.heal'), shield: p.game('miracle.shield') } }), 'heft-gods');
