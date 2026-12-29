// Mind of the creature: what it wants, how it chooses, and what it learns from praise and from what is offered instead.

import { AGES, SAFE, CREATURE as C, DEEDS, CHARACTER, PROTECT, TEMPER, TRUST, VICE } from '../../data/creature.js';
import { clamp, dist, idiv } from '../../fixed.js';
import { BEHAVIOUR, isCruel, lookFor, ready } from './deeds.js';
import { ageOf, give, isFight, sway } from './body.js';
import { fond, temptation } from './bond.js';
import { mooded, natureOf, praised, taught, tend, viceStep } from './vices.js';

export const leaning = (c, deed) => c.lean[deed] ?? 0;
/** Does this deed exist for the species? */
export const knows = (c, deed) => Object.hasOwn(DEEDS, deed) && (!DEEDS[deed].species || DEEDS[deed].species === c.species);

/** Does the role allow it? Learned meals stay allowed. */
export function inRole(c, deed) {
  if (c.role === 'free') return true;
  const { roles, need } = DEEDS[deed];
  return roles.includes('*') || roles.includes(c.role) || (need === 'food' && leaning(c, deed) > 0);
}

/** Its trade right now: the role goes before anything it has learned, a soldier fights even if it was taught never to. */
export const isTrade = (c, deed) => DEEDS[deed].roles.includes(c.role);

/** How strongly it feels a need now (0 … 1000 and a little more). */
export function urge(sim, c, need) {
  if (need === 'duty') return mooded(c, need, 300 + idiv(c.align, 8) + (natureOf(c) === 'guardian' ? CHARACTER.duty : 0) + (ageOf(c) === 2 ? AGES.duty : 0));
  if (need === 'rage') return mooded(c, need, 100 + idiv(Math.max(0, -c.align), 3) + (c.angry > sim.tick ? C.fury : 0));
  if (need === 'care') { const n = natureOf(c); return n === 'timid' || c.align <= CHARACTER.evil ? 0 : Math.max(PROTECT.least, idiv(c.align, PROTECT.kind) + idiv(c.trust, PROTECT.trust) + (n === 'guardian' ? PROTECT.guardian : 0)); }
  const lack = 1000 - c.needs[need], greed = need === 'food' ? VICE.urge * viceStep(c, 'greed') : 0;
  if (need === 'food' && c.needs.food > C.appetite) return idiv(greed, 2);
  if (greed) return greed + idiv(lack * lack, 1000);
  return idiv(lack * lack, 1000);
}

/** Leaning −100 … 100 as a factor: 0 never, 100 sometimes, 400 always. */
const force = (lean) => idiv((100 + lean) * (100 + lean), 100);
/** The leaning in a word: never, rarely, sometimes, often, always (texts lean.*). */
export const leanWord = (v) => (v <= -100 ? 'never' : v >= 100 ? 'always' : v <= C.words[0] ? 'rarely' : v <= C.words[1] ? 'sometimes' : 'often');

/** Weight without the target: need × leaning, liking, temper, repetition. */
export function liking(sim, c, deed) {
  const d = DEEDS[deed], own = isTrade(c, deed), lean = own ? Math.max(0, leaning(c, deed)) : leaning(c, deed);
  if (c.halted?.deed === deed) return 0; // the hand has just stopped it
  if (d.need === 'rage' && natureOf(c) === 'timid') return 0; // it hides
  if (lean <= -100 || !knows(c, deed) || !inRole(c, deed) || !ready(sim, c, deed)) return 0;
  if (d.vice && !viceStep(c, d.vice) && lean <= 0) return 0;
  if (d.cruel && !own && lean <= 0 && !isCruel(sim, c)) return 0;
  const want = (own ? Math.max(C.roleUrge, urge(sim, c, d.need)) : urge(sim, c, d.need)) + (d.vice ? VICE.urge * viceStep(c, d.vice) : 0);
  const w = idiv(idiv(idiv(want * force(lean) * d.share, 1000) * (TEMPER[c.species][deed] ?? 1000), 1000) * temptation(c, deed), 1000);
  return !own && c.last?.deed === deed ? idiv(w * C.again, 1000) : w;
}

/** Where it would do that now of its own accord. @returns {{ target?: number, x?: number, z?: number }|null} */
export function placeFor(sim, c, deed) {
  const b = BEHAVIOUR[deed];
  if (b.seek) return b.seek(sim, c);
  const e = lookFor(sim, c, b.kinds, b.will ? (s, k, o) => b.fits(s, k, o) && b.will(s, k, o) : b.fits);
  return e ? { target: e.id } : null;
}

/** All it could do now with weights. @returns {{ deed: string, weight: number, target: number, x: number, z: number }[]} */
export function options(sim, c) {
  const out = [];
  for (const deed in DEEDS) {
    let weight = liking(sim, c, deed);
    if (weight <= 0) continue;
    const b = BEHAVIOUR[deed], at = placeFor(sim, c, deed);
    if (!at) continue;
    const e = at.target ? sim.get(at.target) : null, x = e?.x ?? at.x ?? c.x, z = e?.z ?? at.z ?? c.z;
    if (b.pull) weight = idiv(weight * b.pull(sim, c, e), 1000);
    weight = idiv(weight * C.halfWay, C.halfWay + dist(c.x, c.z, x, z));
    if (weight > 0) out.push({ deed, weight, target: at.target ?? 0, x, z });
  }
  return out;
}

/** Draw one of the options. */
export function choose(sim, c) {
  const all = options(sim, c);
  let sum = 0;
  for (const o of all) sum += o.weight;
  if (!sum) return null;
  let r = sim.rng.int(sum);
  for (const o of all) { r -= o.weight; if (r < 0) return o; }
  return null;
}

/** The deed a lesson refers to now: planned, ongoing or just finished. */
export function lessonDeed(sim, c) { return c.last && (c.act === c.last.deed || c.act === 'duel' || sim.tick - c.last.tick <= C.lessonTicks) ? c.last : null; }

/** Move a leaning by whole points. @param {string} why text ui.why.* */
export function shift(c, deed, n, why) {
  c.why[deed] = why;
  c.lean[deed] = clamp(leaning(c, deed) + n, -100, 100);
}

/**
 * A stroke for the deed of the moment. What goes beyond strokePerSecond has no effect.
 * @returns {number} the part that counted
 */
export function learn(sim, c, amount) {
  if (sim.tick - c.touch.tick >= 10) c.touch = { tick: sim.tick, used: 0 };
  const n = Math.min(amount, C.strokePerSecond - c.touch.used);
  c.touch.used += n;
  if (!n) return 0;
  const l = lessonDeed(sim, c), before = l ? l.sum : sim.tick - c.lessonAt <= 20 ? c.lesson : 0;
  c.lesson = Math.min(before + n, 100);
  c.lessonAt = sim.tick;
  tend(sim, c);
  give(c, 'safe', idiv(SAFE.stroke * n, 100));
  if (l) praised(sim, c, l.deed, n);
  give(c, 'fun', idiv(C.pet * n, 100));
  // comfort in anger or in the hand, praise for a deed, or just affection
  fond(sim, c, n, c.angry > sim.tick || c.grip || c.needs.safe < SAFE.low || c.tantrum ? TRUST.comfort : l ? TRUST.praise : TRUST.caress);
  if (c.angry > sim.tick && !isFight(c.act)) c.angry = Math.max(sim.tick, c.angry - idiv(C.soothe * n, 100));
  sim.emit('stroked', { id: c.id, god: c.god, amount: n }); // also when there is nothing to learn from it
  if (l) {
    l.sum = c.lesson;
    l.part += taught(c, l.deed, idiv(n * C.lesson * (C.learn[c.species] ?? 1000), 1000));
    const step = idiv(l.part, 100), lean = clamp(leaning(c, l.deed) + step, -100, 100);
    l.part -= step * 100;
    c.lean[l.deed] = lean; c.why[l.deed] = 'praise';
    sim.emit('lesson', { id: c.id, god: c.god, deed: l.deed, amount: n, lean });
    return n;
  }
  // Just affection: many strokes make it gentle
  c.pet += n;
  const by = idiv(c.pet, 100);
  if (by) { sway(c, 'pet', by); c.pet -= by * 100; }
  return n;
}
