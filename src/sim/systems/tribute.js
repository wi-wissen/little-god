// Tribute: income, prices, unlocking (docs/SPIELREGELN.md, section 12). Saved: done = per god the aims already paid in this land,
// won = towns converted or conquered per god, toll = per god { lost: 1 somebody died before the time, hit: 1 harmed by another god }, beast = per god { from: size of the creature when it came, duels: won, lessons: deeds
// praised until "always" } as soon as it has one. The next land keeps god.tribute and god.unlocked, not this state.

import { BUILDINGS } from '../data/buildings.js';
import { AIMS, AIMS_EVERY, NEEDS, PRICES } from '../data/tribute.js';
import { isDone } from '../town.js';
import { creatureOf } from './creature.js';
import { impressOf } from './impress.js';
import { hasRing, isWall } from './ring.js';

/** Give tribute; emits 'tribute' { god, amount, reason }. */
export function earn(sim, god, amount, reason) { sim.gods[god].tribute += amount; sim.emit('tribute', { god, amount, reason }); }
/** Price of a building, miracle or ability by its key; undefined = unknown or free. */
export function priceOf(key) { return Object.hasOwn(PRICES, key) ? PRICES[key] : undefined; }
/** Why something cannot be bought now, or null. */
export function unlockError(sim, god, item) {
  const price = priceOf(item), g = sim.gods[god];
  if (price === undefined) return 'err.tribute.item';
  if (g.unlocked.includes(item)) return 'err.tribute.owned';
  if (NEEDS[item] && !g.unlocked.includes(NEEDS[item])) return 'err.tribute.first';
  return g.tribute < price ? 'err.tribute.poor' : null;
}

/** Where the god stands: { people, impress, decor, worshippers, soldiers, level, unharmed, peaceful, ring, towns, wonder, extreme, size, duels, lessons } */
export function standing(sim, god) {
  const beast = sim.sys.tribute.beast?.[god], s = { people: 0, impress: 0, decor: 0, worshippers: 0, soldiers: 0, level: 0, unharmed: 0, peaceful: 0, ring: 0, towns: sim.sys.tribute.won[god] ?? 0, wonder: 0, extreme: Math.abs(sim.gods[god].alignment), size: creatureOf(sim, god)?.grow ?? 0, duels: beast?.duels ?? 0, lessons: beast?.lessons.length ?? 0 };
  const own = new Set(), walls = [], centres = [], decor = {};
  for (const t of sim.all('town')) if (t.god === god) { own.add(t.id); s.impress = Math.max(s.impress, impressOf(sim, t).total); }
  if (sim.sys.goals?.result === 'won' && god === 0) { const t = sim.sys.tribute.toll?.[god]; s.unharmed = t?.lost ? 0 : 1; s.peaceful = t?.hit ? 0 : 1; }
  if (!own.size) return s;
  for (const q of sim.list('platoon')) if (q.god === god) s.level = Math.max(s.level, q.level);
  for (const p of sim.list('person')) if (own.has(p.town)) { s.people++; if (p.job === 'worshipper') s.worshippers++; else if (p.platoon) s.soldiers++; }
  for (const b of sim.list('building')) {
    if (!own.has(b.town) || !isDone(b)) continue;
    const def = BUILDINGS[b.type];
    if (isWall(b)) walls.push(b);
    if (b.type === 'centre') centres.push(b);
    if (def.group === 'decor') s.decor = Math.max(s.decor, decor[b.type] = (decor[b.type] ?? 0) + 1);
    if (def.wonder) s.wonder++;
  }
  if (!sim.sys.tribute.done[god]?.includes('ring')) s.ring = hasRing(sim, god, walls, centres) ? 1 : 0; else s.ring = 1;
  return s;
}
/** For the UI: [{ id, progress, goal, tribute, done }] */
export function aimsOf(sim, god) {
  const s = standing(sim, god), done = sim.sys.tribute.done[god] ?? [];
  return Object.entries(AIMS).map(([id, a]) => ({ id, progress: Math.min(a.goal, s[a.what]), goal: a.goal, tribute: a.tribute, done: done.includes(id) }));
}

/** Notes about the creature of a god. */
const beastOf = (sim, god) => ((sim.sys.tribute.beast ??= {})[god] ??= { from: creatureOf(sim, god)?.grow ?? 0, duels: 0, lessons: [] });

/** Deaths before the time and blows of others, for the two aims that are decided at the end. */
function note(sim, s) {
  for (const e of sim.events) {
    const lost = e.type === 'died' && e.cause !== 'age', hit = (e.type === 'hurt' || e.type === 'damaged') && e.by >= 0;
    if (!lost && !hit) continue;
    const town = sim.get(e.town ?? sim.get(e.id)?.town), god = town?.kind === 'town' ? town.god : -1;
    if (god < 0 || (hit && e.by === god)) continue;
    ((s.toll ??= {})[god] ??= {})[lost ? 'lost' : 'hit'] = 1;
  }
}

export default {
  id: 'tribute',
  init: () => ({ done: {}, won: {} }),
  load(sim) { sim.sys.tribute ??= { done: {}, won: {} }; },
  commands: {
    /** Buy a building, miracle or ability for good { item } */
    unlock: {
      check: (sim, cmd) => unlockError(sim, cmd.god, cmd.item),
      run(sim, { god, item }) {
        const price = PRICES[item];
        sim.gods[god].tribute -= price;
        sim.gods[god].unlocked.push(item);
        sim.emit('unlocked', { god, item, price });
      },
    },
  },
  tick(sim) {
    const s = sim.sys.tribute;
    note(sim, s);
    // Deserted by its people for a god, or taken by an army
    for (const e of sim.events) if ((e.type === 'townEmpty' || e.type === 'townTaken') && e.god >= 0) s.won[e.god] = (s.won[e.god] ?? 0) + 1;
    for (const e of sim.events) if (e.type === 'duelEnd' && e.winnerGod >= 0) beastOf(sim, e.winnerGod).duels++;
      // Only what was praised counts, not what is set in the menu
      else if (e.type === 'lesson' && e.amount > 0 && e.lean >= 100) { const l = beastOf(sim, e.god).lessons; if (!l.includes(e.deed)) l.push(e.deed); }
    if (sim.tick % AIMS_EVERY) return;
    for (const { id } of sim.gods) {
      const done = (s.done[id] ??= []);
      if (done.length === Object.keys(AIMS).length) continue;
      if (creatureOf(sim, id)) beastOf(sim, id);
      const now = standing(sim, id);
      for (const key in AIMS) if (!done.includes(key) && now[AIMS[key].what] >= AIMS[key].goal) {
        done.push(key);
        // A creature that came that large earns nothing by it
        if (AIMS[key].what !== 'size' || s.beast[id].from < AIMS[key].goal) earn(sim, id, AIMS[key].tribute, key);
      }
    }
  },
};
