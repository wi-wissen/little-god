// Time of day. A god may turn the clock forward (command dayTime, systems/clock.js); sim.tick, on which everything ages, grows and is
// counted, never jumps. sim.sys.clock exists only while the clock is turned or something of it is still to be made up for:
// { shift: ticks added to the day, people, beast: sleep still owed after a skipped night (> 0) or night given too much (< 0) in ticks }

import { DAY, idiv } from './fixed.js';
import { CREATURE } from './data/creature.js';
import { PEOPLE } from './data/people.js';

/** Tick of the day as everybody sees it, 0 … DAY − 1. Everything that asks for night or evening uses it. */
export const dayTick = (sim) => (sim.tick + (sim.sys.clock?.shift ?? 0)) % DAY;

/** The day as people live it: those who were robbed of a night sleep first, whatever the sky says. */
export const lifeTick = (sim) => (sim.sys.clock?.people > 0 ? Math.max(dayTick(sim), PEOPLE.nightAt + PEOPLE.nightGrace) : dayTick(sim));
/** Is this a night the creature had not earned? Sleeping through it brings no growth and no healing. */
export const isGiven = (sim) => sim.sys.clock?.beast < 0;

const NIGHT = DAY - PEOPLE.nightAt;
/** Sleep that is due after so many hours awake: all of it once the evening begins (so skipping the leisure gains nothing), none in the morning. */
const due = (t) => (t < PEOPLE.nightAt ? Math.min(NIGHT, idiv(t * NIGHT, PEOPLE.eveningAt)) : DAY - t);
/** The night of the creature is as long and a little earlier. */
const EARLY = { people: 0, beast: CREATURE.early };

/** Turn forward to a tick of the day. */
export function turnClock(sim, to) {
  const c = (sim.sys.clock ??= { shift: 0, people: 0, beast: 0 }), from = dayTick(sim);
  c.shift = (c.shift + to - from + DAY) % DAY;
  for (const k in EARLY) c[k] += due((from + EARLY[k]) % DAY) - due((to + EARLY[k]) % DAY);
}
/** Every tick: debts are slept off by day, gifts are used up at night. */
export function settleClock(sim) {
  const c = sim.sys.clock, t = dayTick(sim);
  for (const k in EARLY) { const night = (t + EARLY[k]) % DAY >= PEOPLE.nightAt; if (c[k] > 0 && !night) c[k]--; else if (c[k] < 0 && night) c[k]++; }
  if (!c.shift && !c.people && !c.beast) delete sim.sys.clock;
}
