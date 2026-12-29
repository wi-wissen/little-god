// What goes wrong with it, and whom it becomes: greed, envy and defiance, the two helpers, and the four natures out of kindness and trust
// (docs/SPIELREGELN.md, section 11). Nothing of it comes from being hurt: neglect, praise for the wrong thing and bad examples do it.
//
// c.vices: vice → 0 … 1000, c.vexed: vice → tick of its last cause, c.helper: '' | 'flaum' | 'russ' | 'both', c.tended: tick of the last attention,
// c.orders: { day, n } orders today, c.others: tick at which the hand last cared for others, c.said: tick of the last word of a helper, c.sighed: tick of its next sigh when it is lonely.

import { CREATURE as C, AGES, DEEDS, HELPER, CHARACTER, TRUST, VICE, VICES } from '../../data/creature.js';
import { DAY, clamp, idiv } from '../../fixed.js';
import { ageOf, sway } from './body.js';

export const newVices = () => Object.fromEntries(VICES.map((k) => [k, 0]));
/** 0 none, 1 a touch, 2 a habit, 3 its nature */
export const viceStep = (c, vice) => VICE.steps.filter((s) => (c.vices?.[vice] ?? 0) >= s).length;

// ---------- the helpers ----------

/** How strongly one of them is at work: 0, 500 when they contradict each other, 1000 */
export const helps = (c, who) => (c.helper === who ? 1000 : c.helper === 'both' ? 500 : 0);
/** A number that a helper moves: at full strength it is multiplied by `most` permille. */
const moved = (c, who, n, most) => idiv(n * (1000 + idiv((most - 1000) * helps(c, who), 1000)), 1000);
/** Fighting soldiers and creatures is no meanness */
const DEFENCE = new Set(['attack.army', 'attack.creature']);
export const isMean = (deed) => { const d = DEEDS[deed]; return !!d && (d.align < 0 || !!d.cruel || (d.need === 'rage' && !DEFENCE.has(deed))); };
/** Points it learns: the small more, the grown less; good things faster with Flaum, mean ones with Russ */
export const taught = (c, deed, n) => byHelper(c, deed, idiv(n * AGES.learn[ageOf(c)], 1000));
const byHelper = (c, deed, n) => (isMean(deed) ? moved(c, 'russ', n, HELPER.learn) : DEEDS[deed]?.align > 0 ? moved(c, 'flaum', n, HELPER.learn) : n);
/** With Flaum it attacks less often, with Russ it works less often. */
export const mooded = (c, need, n) => (need === 'rage' ? moved(c, 'flaum', n, HELPER.calm) : need === 'duty' ? moved(c, 'russ', n, HELPER.lazy) : n);

/** A helper explains to it what that was about; the player overhears it (texts helper.<who>.<topic>). @param {string} tone of the voice: calm happy against worried */
export function say(sim, c, topic, tones) {
  if (!c.helper || c.said > sim.tick) return;
  const who = c.helper === 'both' ? (idiv(sim.tick, HELPER.rest) % 2 ? 'russ' : 'flaum') : c.helper;
  c.said = sim.tick + HELPER.rest;
  sim.emit('helperSays', { id: c.id, god: c.god, who, topic, tone: tones[who], x: c.x, z: c.z });
}

// ---------- vices ----------

/** A cause: it grows, faster with Russ. */
export function vex(sim, c, vice, n) {
  if (n <= 0) return;
  c.vexed[vice] = sim.tick;
  if (vice === 'defiance') n = idiv(n * AGES.defiance[ageOf(c)], 1000);
  const was = viceStep(c, vice);
  c.vices[vice] = clamp(c.vices[vice] + moved(c, 'russ', n, HELPER.vice), 0, 1000);
  if (viceStep(c, vice) > was) sim.emit('creatureVexed', { id: c.id, god: c.god, vice, step: was + 1, x: c.x, z: c.z });
}
/** Something that helps. */
export function soothe(c, vice, n) { c.vices[vice] = clamp(c.vices[vice] - n, 0, 1000); }

/** Somebody has looked after it. */
export const tend = (sim, c) => { c.tended = sim.tick; };
/** Has somebody done so lately? Neglect does nothing to it then. */
const isCared = (sim, c) => sim.tick - c.tended <= VICE.care;
/** Nobody has a glance for it, while the hand is there for everybody else. */
export const isLonely = (sim, c) => sim.tick - c.tended > VICE.envy.alone && c.others >= 0 && sim.tick - c.others < DAY;

/** Praise for something mean makes it envious, praise for kindness helps. @param {number} n points of the stroke */
export function praised(sim, c, deed, n) {
  if (deed === 'steal' || deed.startsWith('attack.') || deed === 'vice.topple' || deed === 'vice.snatch') { if (!DEFENCE.has(deed)) vex(sim, c, 'envy', idiv(VICE.envy.praise * n, 100)); } else if (deed === 'greet' || deed === 'dance' || deed.startsWith('help.')) soothe(c, 'envy', idiv(VICE.envy.kind * n, 100));
  if (!deed.startsWith('eat.')) soothe(c, 'greed', idiv(VICE.greed.kind * n, 100));
}

/** One more order; too many in a day are too many. */
export function ordered(sim, c) {
  const day = idiv(sim.tick, DAY);
  c.orders = c.orders.day === day ? { day, n: c.orders.n + 1 } : { day, n: 1 };
  if (c.orders.n > VICE.defiance.orders) vex(sim, c, 'defiance', VICE.defiance.order);
}

/** Once a second. @param {(n: number) => number} part of a daily amount */
export function brood(sim, c, part) {
  const { greed, envy, defiance } = VICE, hand = sim.gods[c.god]?.hand, cared = isCared(sim, c);
  if (!cared && c.needs.food < TRUST.low) vex(sim, c, 'greed', part(greed.hungry));
  if (!cared && c.role !== 'free' && Math.min(c.needs.fun, c.needs.rest) < TRUST.low) vex(sim, c, 'defiance', part(defiance.toil));
  if (hand && isLonely(sim, c)) {
    if (sim.tick - c.tended <= envy.alone + 10) sim.emit('creatureLonely', { id: c.id, god: c.god, x: c.x, z: c.z });
    vex(sim, c, 'envy', part(envy.forgotten));
  }
  for (const k of VICES) {
    const v = c.vices[k];
    if (!v) continue;
    const lately = sim.tick - (c.vexed[k] ?? -DAY) < VICE.lately;
    // a habit feeds itself, but only as long as there is a reason for it
    c.vices[k] = clamp(v + (lately ? (v >= VICE.steps[1] ? part(VICE.itself) : 0) : -part(moved(c, 'flaum', cared ? VICE.mend : VICE.back, HELPER.back))), 0, 1000);
  }
  const lean = idiv(HELPER.align * (helps(c, 'flaum') - helps(c, 'russ')), 1000), by = lean ? part(Math.abs(lean)) * Math.sign(lean) : 0;
  if (by) sway(c, 'helper', by);
}

/** Does it say no? */
export function refuses(sim, c) {
  const s = viceStep(c, 'defiance') + (natureOf(c) === 'tyrant' ? 1 : 0);
  if (!s || sim.rng.int(1000) >= idiv(VICE.defiance.no * s * (1000 - idiv(c.trust, 2)), 1000)) return false;
  return true;
}

// ---------- four natures ----------

/** How good it is, as a word: 0 evil through and through … 2 undecided … 4 good through and through */
export const kindnessOf = (c) => (c.align >= CHARACTER.pure ? 4 : c.align >= CHARACTER.good ? 3 : c.align <= -CHARACTER.pure ? 0 : c.align <= CHARACTER.evil ? 1 : 2);
/** Out of kindness and trust: 'guardian', 'timid', 'accomplice', 'tyrant', or '' in between */
export function natureOf(c) {
  const good = c.align >= CHARACTER.good, evil = c.align <= CHARACTER.evil, close = c.trust >= CHARACTER.close, strange = c.trust < CHARACTER.strange;
  return good && close ? 'guardian' : good && strange ? 'timid' : evil && close ? 'accomplice' : evil && strange ? 'tyrant' : '';
}
/** With little trust every vice strikes the own town first. */
export const homeFirst = (c) => c.trust < C.trust;
