// Whom an evil player pays to come along: tribute that would lie idle becomes an army (systems/goals/company.js).

import { companyPrice } from '../../src/sim/systems/goals/company.js';
import { COMPANY as C } from '../../src/sim/data/tribute.js';

/** What stands in options.from, with the company taken out of its tribute. @param {any} from @param {{ level: number, people: number, catapult?: 1 }} o swordsmen as many as may come */
export function withCompany(from, { level, people, catapult }) {
  const [, men] = C.veterans.men, veterans = [{ arm: 'sword', men, level, price: Math.trunc((men * C.veterans.each * (1000 + C.veterans.level * (level - 1))) / 1000) }];
  const price = companyPrice({ veterans, catapult: C.catapult, people: C.people.most }, { arm: 'sword', catapult, people });
  return { ...from, tribute: from.tribute - price, company: { arm: 'sword', men, level, people, ...(catapult ? { catapult } : {}) } };
}
