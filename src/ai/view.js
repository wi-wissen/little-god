// What a computer god sees when it looks at the world: numbers of its towns, the towns of the others, troops near by.
// Made anew whenever it is needed, never saved.

import { BUILDINGS } from '../sim/data/buildings.js';
import { PEOPLE } from '../sim/data/people.js';
import { RIVAL as R } from '../sim/data/rival.js';
import { dist2, idiv } from '../sim/fixed.js';
import { allied, hostile } from '../sim/relations.js';
import { isAdult, isDone, isFree } from '../sim/town.js';
import { bareOf } from '../sim/systems/impress.js';
import { isMenacing } from '../sim/systems/creature.js';
import { engineOf, menOf, strengthAt } from '../sim/systems/army.js';
import { stepOf } from '../sim/systems/rival/watch.js';
import { lift, topHp } from '../sim/systems/army/roster.js';

const WAR = new Set(['armoury', 'archery', 'siegeworks']);

/** Towns of a god, the largest stock of buildings (its capital) first by id. */
export function townsOf(sim, god) { const out = []; for (const t of sim.all('town')) if (t.god === god) out.push(t); return out; }
/** A land has planned the raids of this god: it keeps what it has, wages no wars of its own and does not grow for its own sake. */
export const planned = (sim, god) => !!sim.def.raids?.some((r) => r.god === god);
/** Finished centre of a town. */
export function centreOf(sim, town) { for (const b of sim.all('building')) if (b.type === 'centre' && b.town === town.id) return b; return null; }

/**
 * One own town: people, buildings by type, places.
 * @returns {{ town: any, heads: number, adults: number, homeless: number, idle: any[], jobs: Record<string, number>, crew: Record<number, number>,
 *   beds: number, own: any[], sites: any[], done: Record<string, any[]>, all: Record<string, number>, centre: any, days: number }}
 */
export function lookAt(sim, town) {
  const v = { town, heads: 0, adults: 0, homeless: 0, idle: [], jobs: {}, crew: {}, beds: 0, own: [], sites: [], done: {}, all: {}, centre: null, days: 0 };
  for (const p of sim.all('person')) {
    if (p.town !== town.id || !p.needs) continue;
    v.heads++;
    if (!p.home) v.homeless++;
    if (!isAdult(sim, p)) continue;
    v.adults++;
    if (p.disciple || p.platoon) { v.jobs[p.job] = (v.jobs[p.job] ?? 0) + 1; if (p.place) v.crew[p.place] = (v.crew[p.place] ?? 0) + 1; } else if (isFree(p) && !p.door && !p.named && p.act !== 'sleep' && p.act !== 'flee') v.idle.push(p);
  }
  for (const b of sim.all('building')) {
    if (b.town !== town.id) continue;
    v.own.push(b);
    v.all[b.type] = (v.all[b.type] ?? 0) + 1;
    if (!isDone(b)) { if (b.site) v.sites.push(b); continue; }
    (v.done[b.type] ??= []).push(b);
    if (b.type === 'centre') v.centre = b;
    v.beds += (BUILDINGS[b.type].beds ?? 0) * (b.storeys ?? 1);
  }
  v.days = idiv(town.stock.food, Math.max(1, v.heads * PEOPLE.foodPerDay));
  return v;
}

// ---------- strength ----------

/** Fighting strength of a platoon wherever it is; 10 = a fresh swordsman (army/roster.js) */
export function worthOf(sim, q) {
  let hp = 0;
  for (const p of menOf(sim, q)) hp += Math.max(0, p.hp);
  const e = q.arm === 'catapult';
  return idiv(lift(q.level, e ? 2 : 10) * hp, topHp(q.arm, q.level)) + (e && engineOf(sim, q) ? lift(q.level, 60) : 0);
}
/** What an attacker of a town has to expect. */
export const defenceOf = (sim, town) => (town.god < 0 ? 0 : strengthAt(sim, town.god, town.x, town.z, R.threat));

/**
 * Balance of power: while three or more gods live in free play, everybody looks at the most powerful of the others (people and soldiers)
 * and at the strongest army. @returns {{ god: number, army: number, crowd: boolean } | null} the most powerful of the enemies; strength of the strongest army among them; four or more alive?
 */
export function mightiest(sim, me) {
  if (!sim.def.free || sim.gods.length < 3) return null;
  const army = {}, power = {};
  for (const t of sim.all('town')) if (t.god >= 0) army[t.god] = power[t.god] = 0;
  const ids = Object.keys(power).map(Number);
  if (ids.length < 3) return null;
  for (const q of sim.all('platoon')) if (q.god in army) army[q.god] += worthOf(sim, q);
  for (const p of sim.all('person')) { const g = sim.get(p.town)?.god; if (g in power) power[g] += R.powerHead; }
  let god = -1, most = 0;
  for (const id of ids) {
    if (id === me || !hostile(sim, me, id)) continue;
    if (god < 0 || power[id] + army[id] > power[god] + army[god]) god = id;
    most = Math.max(most, army[id]);
  }
  return god < 0 ? null : { god, army: most, crowd: ids.length > 3 };
}

/** Values of the balance of power: one per skill, the last one for a crowd of four or more. */
export const valueOf = (list, big, skill) => list[big.crowd ? 3 : skill];

/** Foreign platoons near an own town. */
export function threatsTo(sim, god, town) {
  const out = [];
  for (const p of sim.all('platoon')) if (p.god !== god && hostile(sim, p.god, god) && dist2(p.x, p.z, town.x, town.z) <= R.threat * R.threat && menOf(sim, p).length > 0) out.push(p);
  return out;
}
/** Foreign creature that is up to something in an own town, or null. */
export function beastAt(sim, god, town) {
  for (const c of sim.all('creature')) if (c.god !== god && isMenacing(sim, c) && hostile(sim, c.god, god) && dist2(c.x, c.z, town.x, town.z) <= R.threat * R.threat) return c;
  return null;
}
/**
 * The strongest army among the people this god watches in free play: { foe: strength, 10 = one swordsman, step: how he regards them }. They may come at any time,
 * while computer gods keep to their own waiting time. A house of war, finished or not, counts as a platoon about to come.
 */
export function peopleArmed(sim, me) {
  const out = { foe: 0, step: 0 };
  if (!sim.def.free) return out;
  for (const g of sim.gods) {
    const step = g.id === me || g.rival || allied(sim, me, g.id) ? 0 : stepOf(sim, me, g.id);
    if (!step) continue;
    let n = 0;
    for (const q of sim.all('platoon')) if (q.god === g.id) n += worthOf(sim, q);
    if (!n) for (const b of sim.all('building')) if (WAR.has(b.type) && sim.get(b.town)?.god === g.id) { n = R.waryHouse; break; }
    if (n > out.foe) Object.assign(out, { foe: n, step });
  }
  return out;
}
/** Towns to win: [{ town, folk, impress, near: own town, d2 }], people counted once. */
export function preyOf(sim, god) {
  const own = townsOf(sim, god), folk = {}, out = [];
  for (const p of sim.all('person')) folk[p.town] = (folk[p.town] ?? 0) + 1;
  for (const t of sim.all('town')) {
    if (t.god === god || !hostile(sim, god, t.god) || !folk[t.id]) continue;
    let near = null, d2 = 0;
    for (const o of own) { const d = dist2(o.x, o.z, t.x, t.z); if (!near || d < d2) { near = o; d2 = d; } }
    if (near) out.push({ town: t, folk: folk[t.id], impress: bareOf(sim, t), near, d2 });
  }
  return out;
}

/** Free play: what is different for a mind on this island, permille, by how many gods are alive, size and skill (RIVAL.even in sim/data/rival.js; RIVAL.met where a person plays). */
export function evenOf(sim, s, what) {
  if (!sim.def.free) return 1000;
  const alive = new Set();
  for (const t of sim.all('town')) if (t.god >= 0) alive.add(t.god);
  const cell = `${Math.max(2, Math.min(4, alive.size))}:${sim.options?.size ?? 1}:${s.skill}`, person = [...alive].some((god) => !sim.gods[god].rival);
  return ((person && R.met[cell]) || R.even[cell])?.[s.mind]?.[what] ?? 1000;
}
