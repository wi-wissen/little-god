// Free play against the computer: who the others are, how they stand, what is sensible next and why it ended. Only reads the simulation;
// the quest book, the messages and the end screen show it. Playing together has its own lists (src/ui/net).

import { shortOf, threatOf } from '../sim/readings.js';
import { SIGNS } from '../sim/data/signs.js';
import { dist2 } from '../sim/fixed.js';
import { townOf } from '../sim/town.js';
import { claimOf } from '../sim/systems/convert.js';
import { menOf, platoonsOf } from '../sim/systems/army.js';
import { populationOf } from '../sim/systems/people.js';
import { stepOf } from '../sim/systems/rival/watch.js';

/** Homeless people out of a hundred that are worth a word; so long nobody is asked for soldiers, ticks */
const HOMELESS = 15, PEACE = 3600;

/** Alone on an island against computers? */
export const isAlone = (sim) => !!sim.def.free && !sim.gods.some((g) => g.seat);
/** { mind, home } of a rival for the texts rival.who.…, or null. It is called after the town it began with, also when that is lost */
export const whoIs = (sim, god) => { const g = isAlone(sim) ? sim.gods[god] : null; return g?.rival && god > 0 ? { mind: g.rival.mind, home: sim.def.homes?.[god] ?? '' } : null; };

const place = (t) => ({ x: t.x / 1000, z: t.z / 1000 });
const men = (sim, god) => platoonsOf(sim, god).reduce((n, q) => n + menOf(sim, q).length, 0);

/** How the others stand: [{ god, mind, home, towns, people, soldiers, mood: how it regards me, 0 calm … 3 beside itself, at: capital in metres or null }] in the order of the gods. */
export function rivalsOf(sim, me = 0) {
  if (!isAlone(sim)) return [];
  return sim.gods.flatMap((_, god) => {
    const who = god === me ? null : whoIs(sim, god);
    if (!who) return [];
    const towns = sim.list('town').filter((t) => t.god === god), capital = townOf(sim, god) ?? towns[0];
    return [{ god, ...who, towns: towns.length, people: towns.reduce((n, t) => n + populationOf(sim, t.id).total, 0), soldiers: men(sim, god), mood: stepOf(sim, god, me), at: capital ? place(capital) : null }];
  });
}

/** The one most sensible thing: { what: key of rival.next.…, town: name, n, at } or null. The most urgent first. */
export function adviceOf(sim, me = 0) {
  const own = isAlone(sim) ? sim.list('town').filter((t) => t.god === me) : [], [home] = own;
  if (!home) return null;
  const hit = own.find((t) => threatOf(sim, t) >= SIGNS.threat.attacked);
  if (hit) return { what: 'attacked', town: hit.name, n: 0, at: place(hit) };
  for (const t of own) if (shortOf(sim, t).food) return { what: 'food', town: t.name, n: 0, at: place(t) };
  for (const t of own) { const { total, homeless } = populationOf(sim, t.id); if (homeless * 100 > total * HOMELESS) return { what: 'home', town: t.name, n: homeless, at: place(t) }; }
  if (sim.tick > PEACE && !platoonsOf(sim, me).length) {
    const house = sim.list('building').find((b) => !b.site && ['armoury', 'archery'].includes(b.type) && sim.get(b.town)?.god === me);
    return { what: house ? 'muster' : 'armoury', town: home.name, n: 0, at: place(house ?? home) };
  }
  // The town that lacks the least impress; villages before towns of others
  const others = sim.list('town').filter((t) => t.god !== me && populationOf(sim, t.id).total).map((t) => { const c = claimOf(sim, t, me); return { t, lack: c.threshold - c.impress, far: dist2(t.x, t.z, home.x, home.z) }; });
  const best = others.sort((a, b) => Number(a.t.god >= 0) - Number(b.t.god >= 0) || a.lack - b.lack || a.far - b.far)[0];
  if (!best) return null;
  return { what: best.lack <= 0 ? 'coming' : best.t.god < 0 ? 'village' : 'town', town: best.t.name, n: Math.max(0, best.lack), at: place(best.t) };
}

/** Why the last town is gone: { how: 'bare' (nobody was armed) | 'taken' | 'empty', town, who } */
export const fallOf = (sim, { town, by = -1, soldiers = 0 }) => ({ how: by < 0 ? 'empty' : soldiers ? 'taken' : 'bare', town, who: whoIs(sim, by) });
