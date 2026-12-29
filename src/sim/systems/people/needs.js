// Needs, mood, health and age.

import { GRIEF } from '../../data/army.js';
import { PEOPLE as P, YEAR } from '../../data/people.js';
import { DAY, clamp, dist2, idiv } from '../../fixed.js';
import { onRoad } from '../../nav.js';
import { ageOf } from '../../town.js';
import { homeInfo, infoOf, perkWork } from './cache.js';
import { die } from './life.js';

/** Whole-number share of an amount per day for the last thought; adds up exactly over the day. */
export const share = (perDay, tick) => idiv(perDay * tick, DAY) - idiv(perDay * (tick - P.think), DAY);

const TOTAL = Object.values(P.weight).reduce((a, b) => a + b, 0);

function corpseInSight(sim, p, home) {
  const r = P.viewRadius * P.viewRadius;
  for (const c of sim.list('corpse')) if (dist2(c.x, c.z, p.x, p.z) <= r || (home && dist2(c.x, c.z, home.b.x, home.b.z) <= r)) return true;
  return false;
}

/** Points −20 … 20 from the surroundings. */
export function surroundings(sim, p) {
  const s = P.surround, h = p.home ? homeInfo(sim, p.home) : null;
  let n = h ? h.env + (ageOf(sim, p) >= P.oldAt ? h.old : 0) + (onRoad(sim, h.door.x, h.door.z) ? s.road : 0) : 0;
  if (sim.count('corpse') && corpseInSight(sim, p, h)) n += s.corpse;
  return clamp(n, -s.limit, s.limit);
}

/** A conquered town mourns for a while. */
function grief(sim, p) { const until = sim.get(p.town)?.grief ?? 0; return until > sim.tick ? idiv(GRIEF.points * (until - sim.tick), GRIEF.ticks) : 0; }

/** Whoever's firewood has been taken away sits in the cold for a while (building.cold: tick). */
const chill = (sim, p) => (p.home && (sim.get(p.home)?.cold ?? 0) > sim.tick ? P.cold : 0);

/** Weighted mean of the needs plus surroundings, 0 … 100. */
export function moodOf(sim, p) {
  const w = P.weight, n = p.needs, sum = w.food * n.food + w.home * n.home + w.rest * n.rest + w.care * n.care + w.fun * n.fun + w.faith * n.faith;
  return clamp(idiv(sum, TOTAL * 10) + surroundings(sim, p) - grief(sim, p) - chill(sim, p), 0, 100);
}

/** Performance at work, permille: riot, joy under a good god, fear and learning in reach. */
export function moodFactor(sim, p) {
  const good = (sim.gods[sim.get(p.town)?.god]?.alignment ?? 0) > 0;
  return (p.mood < P.riotBelow ? P.riotWork : 1000) + (good && p.mood > P.joyAbove ? P.joyWork : 0) + perkWork(sim, p);
}

/** Once a day: how people live decides how long. p.span: ticks more or less than the usual age. */
function outlook(p, i) {
  const s = P.span, by = i?.harsh || p.mood < s.below ? s.harsh : p.mood > P.joyAbove ? s.joy : 0;
  if (by) p.span = clamp((p.span ?? 0) + by * YEAR, s.least * YEAR, s.most * YEAR);
}

/** Part of every thought. @returns {boolean} still alive? */
export function live(sim, p) {
  const n = p.needs, t = sim.tick + p.id;
  n.food = Math.max(0, n.food - share(P.decay.food, t));
  n.care = Math.max(0, n.care - share(P.decay.care, t));
  n.fun = Math.max(0, n.fun - share(P.decay.fun, t));
  n.faith = Math.max(0, n.faith - share(P.decay.faith, t));
  if (p.act !== 'sleep' || !p.step) n.rest = Math.max(0, n.rest - share(P.decay.rest, t));
  n.home = clamp(n.home + (p.home ? P.homeGain : -share(P.homeLoss, t)), 0, 1000);

  if (n.food > 0 || p.named) p.starve = undefined;
  else if ((p.starve = (p.starve ?? 0) + P.think) > P.starveAfter) p.hp = Math.max(0, p.hp - share(P.starvePerDay, t));
  if (p.hp <= 0) { die(sim, p, 'hunger'); return false; }
  const age = ageOf(sim, p), i = infoOf(sim, p);
  // Figures of the story do not grow older at all
  if (age < P.adultAt && i?.nursery && !p.named) p.born -= idiv(P.think * P.grow, 1000);
  if (t % DAY === 0) outlook(p, i);
  if (age >= P.dieAt + (p.span ?? 0)) { die(sim, p, 'age'); return false; }
  p.mood = moodOf(sim, p);
  return true;
}
