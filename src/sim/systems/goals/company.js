// Who comes along into the next land for tribute (docs/SPIELREGELN.md, section 12): the best soldiers of one arm, a catapult, single people.
// The choice { arm?: 'sword'|'bow', catapult?: 1, people?: n } is paid at the end of a land and stands in options.from.company of the next.

import { COMPANY as C } from '../../data/tribute.js';
import { ARMS } from '../../data/army.js';
import { M, clamp, idiv } from '../../fixed.js';
import { addPerson, isAdult } from '../../town.js';
import { addPlatoon } from '../army/muster.js';
import { menOf } from '../army/roster.js';

/** Price of single people: each one more than the one before. */
export function peoplePrice(n) { let sum = 0, one = C.people.first; for (let i = 0; i < n; i++) { sum += one; one = idiv(one * (1000 + C.people.more), 1000); } return sum; }

/** What the god could take along: { veterans: [{ arm, men, level, price }], catapult: price or 0, people: most } */
export function companyOf(sim, god = 0) {
  const best = {}, [least, most] = C.veterans.men;
  let engine = null, people = 0;
  for (const q of sim.all('platoon')) {
    if (q.god !== god) continue;
    if (q.arm === 'catapult') { if (!engine || q.level > engine.level) engine = q; continue; }
    const men = Math.min(most, menOf(sim, q).length);
    if (men >= least && (!best[q.arm] || q.level > best[q.arm].level || (q.level === best[q.arm].level && men > best[q.arm].men))) best[q.arm] = { arm: q.arm, men, level: q.level, price: idiv(men * C.veterans.each * (1000 + C.veterans.level * (q.level - 1)), 1000) };
  }
  for (const p of sim.all('person')) if (!p.named && !p.platoon && isAdult(sim, p) && sim.get(p.town)?.god === god) people++;
  return { veterans: ['sword', 'bow'].filter((a) => best[a]).map((a) => best[a]), catapult: engine ? C.catapult : 0, people: Math.min(C.people.most, people) };
}

/** Price of a choice, −1 if it is not to be had. */
export function companyPrice(offer, { arm = '', catapult = 0, people = 0 } = {}) {
  const v = arm ? offer.veterans.find((o) => o.arm === arm) : null;
  if ((arm && !v) || (catapult && !offer.catapult) || !Number.isSafeInteger(people) || people < 0 || people > offer.people) return -1;
  return (v?.price ?? 0) + (catapult ? offer.catapult : 0) + peoplePrice(people);
}

/** Pay for the choice out of what comes along (carryOver()). What cannot be had or paid stays behind. @returns {any} from */
export function takeCompany(sim, from, choice, god = 0) {
  const offer = companyOf(sim, god), price = companyPrice(offer, choice);
  if (price <= 0 || price > from.tribute) return from;
  const v = offer.veterans.find((o) => o.arm === choice.arm);
  return { ...from, tribute: from.tribute - price, company: { ...(v ? { arm: v.arm, men: v.men, level: v.level } : {}), ...(choice.catapult ? { catapult: 1 } : {}), ...(choice.people ? { people: choice.people } : {}) } };
}

/** They arrive with the god: at the edge of the square of the first own town. */
export function arriveCompany(sim) {
  const c = sim.options?.from?.company, town = c && [...sim.all('town')].find((t) => t.god === 0);
  if (!town) return;
  const at = (dx, dz) => ({ x: town.x + dx * M, z: town.z + dz * M });
  for (let i = 0; i < Math.min(C.people.most, c.people ?? 0); i++) { const p = at(i - 6, 13); addPerson(sim, town, p.x, p.z, { sex: i % 2, days: 5 + (i % 4) }); }
  if (Object.hasOwn(ARMS, c.arm ?? '') && c.men > 0) { const p = at(0, 24); addPlatoon(sim, town, c.arm, clamp(Math.trunc(c.men), 1, C.veterans.men[1]), p.x, p.z, { level: clamp(Math.trunc(c.level ?? 1), 1, 10) }); }
  if (c.catapult) { const p = at(18, 24); addPlatoon(sim, town, 'catapult', ARMS.catapult.crew, p.x, p.z); }
}
