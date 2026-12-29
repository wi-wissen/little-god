// Chapter 8 of the handbook: the creature. Every species and every deed of the game stands here (tests/guide.test.js).
import { AGES, CHARACTER, COPY, CREATURE as C, DEALS, DEEDS, DESPAIR, MAGIC, PRACTICE, PRICES, PROTECT, SKILLS, SPARED, TANTRUM, TEMPER, TRUST, VICE } from '../../src/sim/data/creature.js';
import { DUEL } from '../../src/sim/data/duel.js';
import { FEELING } from '../../src/sim/data/impress.js';
import { AIMS, PRICES as SHOP } from '../../src/sim/data/tribute.js';
import { DAY, M } from '../../src/sim/fixed.js';
import { chapterOf } from './kit.js';
import { de, en } from './text/creature.js';

const nights = 0.2; // its night is a fifth of the day
/** Days until fully grown from `from` permille; pen: it sleeps there */
export const grown = (from, pen) => Math.round((1000 - from) / (C.growPerDay + (pen ? C.growPen * nights : 0)));
const numbers = (p) => {
  const words = [-100, C.words[0], C.words[1], 99, 100];
  return {
    C, DUEL, TEMPER, words, small: p.m(C.minHeight), tall: p.m(C.maxHeight), pen: grown(100, true), wild: grown(100, false), start: p.n((C.minHeight + (C.maxHeight - C.minHeight) * 0.1) / M, 1), habit: p.n(100 / C.lesson, 0), after: C.lessonTicks / 10, leash: p.m(C.leashRadius), faint: p.said(C.wakeAfter),
    price: (k) => p.n(PRICES[k] ?? SHOP[k]), load: C.load.map((x) => p.n(x)), builders: C.builders, dull: C.dullPerDay / 10, wake: C.wakePerDay / 10, reserve: C.reserveDays, gift: p.m(C.giftReach), rest: Object.fromEntries(Object.entries(MAGIC.rest).map(([k, v]) => [k, p.said(v)])),
    strength: (s) => { const x = C.strength[s] / 10 - 100; return x ? `${x > 0 ? '+' : '−'}${p.n(Math.abs(x))} %` : '±0'; }, aim: (k) => p.n(AIMS[k].tribute), favour: FEELING.most / 10, hits: { blocked: DUEL.hit.blocked / 10, open: DUEL.hit.open / 10 - 100, special: DUEL.hit.special / 1000 },
    // how it learns: ticks as seconds, alignment (permille) as the points of the scale
    swap: C.swap.ticks / 10, old: `−${-C.swap.old}`, now: C.swap.now, times: COPY.times, sight: p.m(COPY.sight), copied: AGES.learn.map((x) => `+${p.n((COPY.lean * x) / 1000)}`), habits: AGES.learn.map((x) => p.n(Math.floor((100 * 1000) / C.lesson / x))), gentle: FEELING.most / 10, fear2: FEELING.mostFear / 10, stay: C.call.stay / 10, free: C.hold.free / 10, most: C.hold.most / 10, held: C.hold.cost, forgive: C.forgive, call: C.call, away: C.away / 10,
    trust: C.trust, T: TRUST, trustSteps: TRUST.steps, deals: DEALS.most, skills: SKILLS.map((k) => p.game(`skill.${k}`)).map((x) => (p.lang === 'de' ? x : x.toLowerCase())), deal: (k) => p.game(`deal.${k}`).replace(/\.$/, ''), beside: p.m(PRACTICE.near), full: PRACTICE.full,
    nature: (k) => p.game(`nature.${k}`).replace(/\.$/, ''), kind: (k) => p.game(`ui.kind.${k}`), good: `${CHARACTER.good / 10} %`, pure: `${CHARACTER.pure / 10} %`, close: CHARACTER.close, strange: CHARACTER.strange, fear: p.m(CHARACTER.fear), blow: CHARACTER.blow / 10 - 100,
    vices: VICE, cause: p.n(VICE.lately / 600), care: p.n(VICE.care / 600), healed: p.n(Math.round((VICE.lately + (1000 * DAY) / VICE.mend) / 600)), starving: C.starving / 10, lasts: p.n(Math.round((1000 * DAY) / C.decay.food / 600)), forage: p.n(C.forage / 600), orders: VICE.defiance.orders, hide: VICE.hide / 10, guard: p.m(PROTECT.near), spared: SPARED / DAY === 2 ? (p.lang === 'de' ? 'zwei' : 'two') : SPARED / DAY, tantrum: TANTRUM.calm / 10,
    D: { sight: p.m(DESPAIR.sight), person: DESPAIR.person, soldier: DESPAIR.soldier, time: DESPAIR.ticks / 10, guilt: `${DESPAIR.guilt / 10} %`, calm: DESPAIR.calm / 10, trust: DESPAIR.trust },
    /** All deeds by what they do to its alignment: good, neither, evil */
    deeds: [(a) => a > 0, (a) => !a, (a) => a < 0].map((ok) => Object.entries(DEEDS).filter(([, d]) => ok(d.align) && !d.species).sort(([, a], [, b]) => Math.abs(b.align) - Math.abs(a.align)).map(([k]) => p.game(`deed.${k}`))), quirks: Object.fromEntries(Object.entries(DEEDS).filter(([, d]) => d.species).map(([k, d]) => [k, d.species])),
  };
};
export default chapterOf({ de, en }, numbers, 'heft-creature');
