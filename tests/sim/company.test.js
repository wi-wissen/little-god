// Who comes along into the next land for tribute (docs/SPIELREGELN.md, section 12).
import { describe, expect, it } from 'vitest';
import { M } from '../../src/sim/fixed.js';
import { COMPANY } from '../../src/sim/data/tribute.js';
import { LAND_ORDER } from '../../src/sim/lands/index.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { addPerson } from '../../src/sim/town.js';
import { addPlatoon, menOf } from '../../src/sim/systems/army.js';
import { carryOver, companyOf, companyPrice, takeCompany } from '../../src/sim/systems/goals.js';
import { peoplePrice } from '../../src/sim/systems/goals/company.js';
import { C, flat } from './workHelper.js';

function army() {
  const { sim, town } = flat();
  for (let i = 0; i < 14; i++) addPerson(sim, town, C, C + 9 * M, { days: 8 });
  addPlatoon(sim, town, 'sword', 45, C, C + 40 * M, { level: 2 });
  addPlatoon(sim, town, 'sword', 24, C, C + 60 * M, { level: 4 });
  addPlatoon(sim, town, 'bow', 12, C, C + 80 * M, { level: 9 });
  addPlatoon(sim, town, 'catapult', 10, C + 40 * M, C + 60 * M);
  sim.gods[0].tribute = 100000;
  return { sim, town };
}

describe('company for tribute', () => {
  it('offers the best platoon of each arm with at least twenty men, a catapult and single people', () => {
    const offer = companyOf(army().sim);
    expect(offer).toEqual({ veterans: [{ arm: 'sword', men: 24, level: 4, price: 31200 }], catapult: COMPANY.catapult, people: 10 });
    expect([1, 2, 3].map(peoplePrice)).toEqual([5000, 10500, 16550]);
    expect(companyPrice(offer, { arm: 'sword', catapult: 1, people: 2 })).toBe(31200 + 25000 + 10500);
    for (const wrong of [{ arm: 'bow' }, { people: 11 }, { people: -1 }, { people: 1.5 }]) expect(companyPrice(offer, wrong)).toBe(-1);
  });
  it('is paid out of what comes along, or stays behind', () => {
    const { sim } = army(), from = carryOver(sim);
    expect(takeCompany(sim, from, { arm: 'sword', people: 2 })).toMatchObject({ tribute: 100000 - 41700, company: { arm: 'sword', men: 24, level: 4, people: 2 } });
    for (const none of [{}, { arm: 'bow' }]) expect(takeCompany(sim, from, none)).toBe(from);
    expect(takeCompany(sim, { ...from, tribute: 100 }, { people: 1 }).company).toBeUndefined();
  });
  it('arrives in every further land, the same after saving', () => {
    const from = { land: 'beach', tribute: 0, unlocked: [], alignment: 0, flags: {}, creature: null }, heads = (sim) => [...sim.all('person')].filter((p) => sim.get(p.town)?.god === 0).length;
    for (const land of LAND_ORDER.slice(1)) {
      const plain = new Sim({ land, options: { story: 1, from } }), sim = new Sim({ land, options: { story: 1, from: { ...from, company: { arm: 'bow', men: 20, level: 5, catapult: 1, people: 3 } } } });
      expect([land, heads(sim) - heads(plain)]).toEqual([land, 33]);
      const own = [...sim.all('platoon')].filter((q) => q.god === 0 && !(plain.get(q.id)?.kind === 'platoon'));
      expect(own.map((q) => [q.arm, q.level, menOf(sim, q).length])).toEqual(expect.arrayContaining([['bow', 5, 20], ['catapult', 1, 10]]));
      sim.run(20);
      const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
      sim.run(30); copy.run(30);
      expect(copy.hash()).toBe(sim.hash());
    }
  });
});
