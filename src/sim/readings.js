// What the UI and the hand may ask about the simulation. Nothing here changes it. All numbers as the simulation itself uses them.

import { dayTick } from './clock.js';
import { BUILDINGS } from './data/buildings.js';
import { SECURITY as S } from './data/army.js';
import { PEOPLE } from './data/people.js';
import { SIGNS } from './data/signs.js';
import { clamp, dist2, idiv } from './fixed.js';
import { isAdult } from './town.js';
import { fertility } from './work.js';
import { changedWork, manaCap } from './work/crew.js';
import { menOf } from './systems/army.js';
import { lift, sides, strengths } from './systems/army/roster.js';
import { townNear } from './systems/build.js';
import { rulerOf } from './systems/influence.js';
import { moodFactor } from './systems/people.js';
import { changedHomes } from './systems/people/cache.js';
import { birthsOf } from './systems/people/housing.js';
import { wallsOf } from './systems/ring.js';
import { aimsOf as tributeAims } from './systems/tribute.js';
import { jobOf, needOf } from './work/sites.js';

export { dayTick };

function nearestTown(sim, x, z) {
  let best = null;
  for (const t of sim.list('town')) if (t.god >= 0 && (!best || dist2(t.x, t.z, x, z) < dist2(best.x, best.z, x, z))) best = t;
  return best;
}
/** Homes (points of mood) and workplaces (permille of performance) that a new building there would change; it would belong to the
 *  town of whoever rules the place, in nobody's land to the closest one. @returns {{ id: number, delta: number }[]} without those where nothing changes */
export function surroundings(sim, type, x, z, rot = 0) {
  if (!Object.hasOwn(BUILDINGS, type)) return [];
  const { w, d } = BUILDINGS[type], ruler = rulerOf(sim, x, z), town = ruler < 0 ? nearestTown(sim, x, z) : townNear(sim, ruler, x, z);
  const b = { id: 0, kind: 'building', type, town: town?.id ?? 0, x, z, rot, w, d, storeys: 1 };
  return [...changedHomes(sim, b), ...changedWork(sim, b)];
}

/** Fertility of a field there in permille of the ordinary one. */
export const fieldYield = (sim, x, z) => fertility(sim, x, z);

/** Performance at the workplaces: 1000 = neither joy nor riot, nothing that teaches or frightens. */
function workIn(sim, town) {
  let sum = 0, n = 0;
  for (const p of sim.list('person')) {
    if (p.town !== town.id || !p.needs || p.platoon || !isAdult(sim, p)) continue;
    const { x, z } = (p.place && sim.get(p.place)) || p;
    sum += moodFactor(sim, { mood: p.mood, town: p.town, place: p.place, x, z }); n++;
  }
  return n ? idiv(sum, n) : 1000;
}

/** 0 … 100 from the ring of walls, its gates, soldiers on the walls and platoons near the town. */
function securityOf(sim, town) {
  const { walls, ring } = wallsOf(sim, town);
  let whole = 0, length = 0, gate = 0, men = 0, heads = 0;
  for (const b of walls) { whole += idiv(Math.max(0, b.hp) * 1000, BUILDINGS[b.type].hp); length += idiv(b.w, 1000); if (b.type === 'gate') gate = S.gate; }
  const sound = walls.length ? Math.min(1000, idiv(whole, walls.length)) : 0;
  for (const q of sim.all('platoon')) {
    if (q.god !== town.god || q.order === 'flee') continue;
    const on = q.order === 'garrison' && sim.get(q.target)?.town === town.id;
    if (on || dist2(q.x, q.z, town.x, town.z) <= S.near * S.near) men += idiv(lift(q.level, 1000) * menOf(sim, q).length * (on ? S.garrison : 1000), 1000);
  }
  for (const p of sim.list('person')) if (p.town === town.id) heads++;
  const wall = ring ? idiv(S.ring * sound, 1000) + gate : idiv(idiv(S.open * length, length + S.metres) * sound, 1000);
  return clamp(wall + (men ? idiv(S.men * men, men + Math.max(1, heads) * S.share) : 0), 0, 100);
}

/** @param {any} town entity or id @returns {{ work: number, security: number, births: number, manaCap: number }} permille, 0 … 100,
 *  children per day (to a tenth), mana that its god can hold */
export function townValues(sim, town) {
  const t = typeof town === 'number' ? sim.get(town) : town;
  if (t?.kind !== 'town') return { work: 0, security: 0, births: 0, manaCap: 0 };
  return { work: workIn(sim, t), security: securityOf(sim, t), births: birthsOf(sim, t.id), manaCap: sim.gods[t.god] ? manaCap(sim, t.god) : 0 };
}

/** Aims that pay tribute in this land. */
export const aimsOf = (sim, god) => tributeAims(sim, god).map(({ id, progress, goal, tribute, done }) => ({ id, have: progress, need: goal, tribute, done }));

// ---------- signs of a town ----------

const NEEDS = ['food', 'home', 'rest', 'care', 'fun', 'faith'];
/** What the people of a town need, 0 (nothing left) … 100 (satisfied); an empty town needs nothing. */
export function needsOf(sim, town) {
  const sums = Object.fromEntries(NEEDS.map((k) => [k, 0]));
  let heads = 0;
  for (const p of sim.list('person')) if (p.town === town.id && p.needs) { heads++; for (const k of NEEDS) sums[k] += p.needs[k]; }
  for (const k of NEEDS) sums[k] = heads ? clamp(idiv(sums[k], heads * 10), 0, 100) : 100;
  return sums;
}

/** Resources the town lacks: food for the next day, wood and ore for what is being built, enlarged or repaired. */
export function shortOf(sim, town) {
  let heads = 0, wood = 0, ore = 0;
  for (const p of sim.list('person')) if (p.town === town.id && p.needs) heads++;
  for (const b of sim.list('building')) { const j = b.town === town.id ? jobOf(b) : null; if (j) { wood += needOf(j, 'wood'); ore += needOf(j, 'ore'); } }
  return { food: heads > 0 && town.stock.food < heads * PEOPLE.foodPerDay * SIGNS.foodDays, wood: wood > town.stock.wood, ore: ore > town.stock.ore };
}

/** How threatened a town is, 0 … 100: strangers in arms around it against its own people in arms, more while it is being taken. */
export function threatOf(sim, town) {
  const T = SIGNS.threat;
  if (town.god < 0) return 0;
  const { own, foe } = sides(sim, strengths(sim, town.x, town.z, T.r, town.god), town.god), siege = sim.sys.army?.sieges?.[town.id];
  const near = foe > 0 ? Math.max(T.least, idiv(100 * foe, foe + own)) : 0;
  return siege ? Math.max(near, T.siege + idiv((100 - T.siege) * siege.done, 1000000)) : near;
}

/** The most urgent thing about a town: 'attacked', 'food', 'wood', 'ore' or 'calm'. News that pass (gate, taken) come from the events. */
export function stateOf(sim, town) {
  if (threatOf(sim, town) >= SIGNS.threat.attacked) return 'attacked';
  const short = shortOf(sim, town);
  return ['food', 'wood', 'ore'].find((k) => short[k]) ?? 'calm';
}

/** Is there war for this god: does one of its towns see an enemy, or one of its platoons fight or attack? */
export function atWar(sim, god) {
  for (const q of sim.list('platoon')) if (q.god === god && (q.busy || q.order === 'attack' || q.order === 'siege' || q.order === 'conquer')) return true;
  for (const t of sim.list('town')) if (t.god === god && threatOf(sim, t) >= SIGNS.threat.attacked) return true;
  return false;
}
