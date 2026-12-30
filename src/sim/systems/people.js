// People with a life of their own. Parts: cache (buildings around), needs (needs, mood, age), housing (homes, births),
// day (activities), react (fear, hand), life (damage, death), wish (wishes and averages of towns). Fields: aim (id the activity is
// about), goal (partner of a family founder), starve (ticks without food), mother (id), tow (tick until which a small child holds
// the mother up), door ([x, z], only while asleep indoors: hidden and safe), named (key of a figure of the story: ageless, at most
// dazed (tick), true to the town).

import { NAMED_SEX, PEOPLE as P, YEAR } from '../data/people.js';
import { addPerson, isFree } from '../town.js';
import { DAY } from '../fixed.js';
import { refresh } from './people/cache.js';
import { act, reconsider } from './people/day.js';
import { tendHomes } from './people/housing.js';
import { hurt, impactDamage, lieDown, tendCorpses } from './people/life.js';
import { live } from './people/needs.js';
import { gaze, heed, react, seize } from './people/react.js';
import { tendTowns } from './people/wish.js';
import { perform } from './trifles.js';

export { populationOf } from './people/housing.js';
export { bedsOf, kindOf, workAround } from './people/cache.js';
export { paceOf } from './people/day.js';
export { hurt, leaveTown, shake } from './people/life.js';
export { moodFactor } from './people/needs.js';
export { flee, scare } from './people/react.js';
export { wishOf } from './people/wish.js';

/** A figure of the story { x, z, age (years), sex … }; there is only one of each. @returns {any} person */
export function addNamed(sim, townId, key, { x, z, age = 30, ...more } = {}) {
  const town = sim.get(townId);
  const old = named(sim, key);
  if (old) return old;
  const p = addPerson(sim, town, x ?? town.x, z ?? town.z, { days: (age * YEAR) / DAY, ...more, named: key });
  // Set after the draw, not instead of it: the chances of the land stay the same
  if (more.sex === undefined && Object.hasOwn(NAMED_SEX, key)) p.sex = NAMED_SEX[key];
  return p;
}
/** @returns {any} the figure or null */
export function named(sim, key) { for (const p of sim.all('person')) if (p.named === key) return p; return null; }

export default {
  id: 'people',
  load(sim) { refresh(sim); },
  tick(sim) {
    refresh(sim);
    heed(sim);
    if (sim.tick % P.think === 0) { tendTowns(sim); tendCorpses(sim); }
    if (sim.tick % P.housingEvery === 0) tendHomes(sim);
    const list = sim.list('person');
    for (const p of list) {
      if (sim.list('person') !== list && sim.get(p.id) !== p) continue; // died a moment ago
      if (!p.needs) continue; // a bare body (physics only)
      // Figures of the story do not grow older, not even in the hand
      if (p.named && (sim.tick + p.id) % P.think === 0) p.born += P.think;
      if (!isFree(p)) { if (p.act !== 'held') seize(sim, p); continue; }
      if (p.vines && !p.platoon) {
        if ((sim.tick + p.id) % P.think === 0) live(sim, p);
        continue;
      }
      if (p.extra) { perform(sim, p); continue; } // plays a part in a small scene
      if (p.act === 'held') lieDown(sim, p);
      if (p.platoon) continue; // soldiers: army.js
      if (p.job === 'soldier' && p.until <= sim.tick) { p.job = ''; p.act = 'idle'; gaze(sim, p); } // has laid down his weapons
      if ((sim.tick + p.id) % P.think === 0) {
        if (!live(sim, p)) continue;
        if (!react(sim, p)) reconsider(sim, p);
      }
      act(sim, p);
    }
  },
  impact(sim, body, hit, speed) {
    const damage = impactDamage(speed), by = sim.sys.physics.bodies[body.id]?.by ?? -1;
    if (!damage) return;
    if (hit?.kind === 'person' && !hit.door && !sim.sys.physics.bodies[body.id]?.soft) hurt(sim, hit, damage, body.kind === 'person' ? 'fall' : body.shot ? 'battle' : body.kind, by);
    if (body.kind === 'person') hurt(sim, body, damage, 'fall', by);
  },
};
