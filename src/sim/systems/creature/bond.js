// What grows between the creature and its god: trust, skill by doing, and what it copies from the hand (docs/SPIELREGELN.md, section 11).
//
// c.trust 0 … 1000 says how much it follows, not how good it is. c.skills: area → 0 … 1000. c.seen: deed → how often it has watched it,
// c.copy: deed it wants to try next, c.fond: { day, n } trust won by strokes today, c.deals: agreements, c.why: deed → what its liking comes from.

import { COPY, DEEDS, PRACTICE, SKILLS, SKILL_OF, TRUST, VICE } from '../../data/creature.js';
import { DAY, clamp, dist2, idiv } from '../../fixed.js';
import { heightOf, isFight, isPeaceful, trust } from './body.js';
import { soothe, taught } from './vices.js';
import { basinAt } from '../miracles.js';

/** A creature that comes with this size has practised everything for as long. */
export const newSkills = (grow) => Object.fromEntries(SKILLS.map((k) => [k, idiv(grow * PRACTICE.born, 1000)]));
/** Index of the word for a skill: 0 new, 1 practising, 2 able, 3 master */
export const skillStep = (v) => PRACTICE.steps.filter((s) => v >= s).length;
/** … and for trust: 0 strange, 1 shy, 2 familiar, 3 inseparable */
export const trustStep = (v) => TRUST.steps.filter((s) => v >= s).length;

/** Is the hand of its god close by? */
export function handNear(sim, c, far = PRACTICE.near) {
  const h = sim.gods[c.god]?.hand, r = far + heightOf(c);
  return !!h && dist2(h.x, h.z, c.x, c.z) <= r * r;
}

/** A deed is done: it has practised, and together it was twice as good. @returns {string} the area in which it has made a harmless mistake, or '' */
export function practise(sim, c, deed) {
  const area = SKILL_OF[deed], close = handNear(sim, c);
  if (close && (DEEDS[deed].need === 'duty' || area)) { trust(c, TRUST.together); soothe(c, 'envy', VICE.envy.together); }
  if (!area) return '';
  const was = c.skills[area];
  c.skills[area] = clamp(was + PRACTICE.gain * (close ? 2 : 1), 0, 1000);
  if (skillStep(c.skills[area]) > skillStep(was)) sim.emit('creatureSkill', { id: c.id, god: c.god, skill: area, step: skillStep(c.skills[area]), x: c.x, z: c.z });
  const [, able] = PRACTICE.steps;
  return PRACTICE.funny.includes(area) && was < able && sim.rng.int(1000) < idiv(PRACTICE.fumble * (able - was), able) ? area : '';
}

/** Strokes win trust, but only so much a day. @param {number} n points of the stroke @param {number} per trust for 100 of them */
export function fond(sim, c, n, per) {
  const day = idiv(sim.tick, DAY);
  if (c.fond.day !== day) c.fond = { day, n: 0 };
  // hundredths, so that small strokes count as well
  const more = Math.min(n * per, TRUST.strokes * 100 - c.fond.n), was = idiv(c.fond.n, 100);
  c.fond.n += more;
  trust(c, idiv(c.fond.n, 100) - was);
}

/** An agreement keeps it from a deed: with much trust always, with little now and then not. Share of the liking that is left, permille */
export function temptation(c, deed) {
  if (!c.deals.includes(deed)) return 1000;
  const lack = Math.max(0, TRUST.keeps - c.trust);
  return idiv(lack * lack, 1600);
}

// ---------- watching the hand ----------

const MIRACLE = { water: 'help.water', heal: 'help.heal', lightning: 'attack.lightning', fire: 'attack.fire' };
/** Which deed of its own does it see in what the hand has just done? */
function copyOf(sim, c, e) {
  if (e.god !== c.god || e.by || e.shaken) return '';
  if (e.type === 'miracle') return MIRACLE[e.miracle] ?? '';
  if (e.type === 'stored') return `help.${e.res}`;
  const t = e.type === 'thrown' || e.type === 'setDown' ? sim.get(e.id) : null;
  if (!t || (t.kind !== 'rock' && t.kind !== 'person')) return '';
  if (e.type === 'thrown') return `throw.${t.kind}`;
  // into the basin of the own altar; whoever is set down beside it is only sent to pray
  return t.kind === 'person' && !t.named && basinAt(sim, e.x, e.z, c.god) ? 'offer.person' : '';
}
const owns = (sim, c, deed) => { const { unlock } = DEEDS[deed]; return !unlock || !!sim.options.free || !!sim.gods[c.god]?.unlocked.includes(`creature.${unlock}`); };

/** It watches what the hand does nearby. Seen often enough, it wants to try that itself, good or evil. */
export function watch(sim, c) {
  if (c.act === 'sleep' || c.act === 'duel') return;
  for (const e of sim.events) {
    if (!COPY.events.includes(e.type)) continue;
    const deed = copyOf(sim, c, e);
    if (!deed || !DEEDS[deed] || dist2(e.x, e.z, c.x, c.z) > COPY.sight * COPY.sight || !owns(sim, c, deed) || c.deals.includes(deed) || (isPeaceful(c) && isFight(deed))) continue;
    c.seen[deed] = (c.seen[deed] ?? 0) + 1;
    if (c.seen[deed] < COPY.times) continue;
    delete c.seen[deed];
    c.copy = deed;
    c.why[deed] = 'copy';
    c.lean[deed] = clamp((c.lean[deed] ?? 0) + taught(c, deed, COPY.lean), -100, 100);
  }
}

// ---------- by itself ----------

/** Trust that goes by itself: hungry, or at work without any joy. @param {(n: number) => number} part of a daily amount for this tick */
export function fade(c, part) {
  if (c.needs.food < TRUST.low) trust(c, -part(TRUST.hungry));
  if (c.role !== 'free' && Math.min(c.needs.fun, c.needs.rest) < TRUST.low) trust(c, -part(TRUST.toil));
}
