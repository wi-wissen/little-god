// Overview for choosing work: the buildings of a town by use, and who works where. Only caches: the building lists follow
// touch(), the crews are gathered anew in every tick in which somebody asks.

import { BUILDINGS } from '../data/buildings.js';
import { PEOPLE } from '../data/people.js';
import { WORK, paceOf } from '../data/resources.js';
import { dist2, idiv } from '../fixed.js';
import { isAdult } from '../town.js';
import * as people from '../systems/people.js';

const cacheOf = (sim) => (sim.cache.work ??= { hint: -1, count: -1, anyTemple: false, towns: new Map(), crews: { tick: -1, list: null, rows: [], at: new Map(), towns: new Map(), moved: new Set(), open: new Set() } });

function lists(sim) {
  const c = cacheOf(sim), hint = sim.cache.buildingsChanged ?? 0, count = sim.count('building');
  if (c.hint !== hint || c.count !== count) {
    c.hint = hint; c.count = count; c.towns.clear(); c.anyTemple = false;
    for (const b of sim.list('building')) {
      const t = BUILDINGS[b.type], i = entry(c, b.town);
      if (b.vines) continue;
      i.all.push(b);
      if (b.site) { i.sites.push(b); continue; }
      if (t.store) { i.stores.push(b); i.cap += t.store; }
      if (t.prayers) i.prayers.push(b);
      if (t.beds) i.homes.push(b);
      if (t.boosts) i.boosters.push(b);
      if (b.type === 'field') i.fields.push(b);
      if (b.type === 'temple') { i.temples++; c.anyTemple = true; }
    }
  }
  return c;
}
/** Buildings of a town by use. */
export const info = (sim, town) => entry(lists(sim), town);
function entry(c, town) {
  let i = c.towns.get(town);
  if (!i) c.towns.set(town, i = { all: [], sites: [], stores: [], cap: 0, prayers: [], homes: [], boosters: [], fields: [], temples: 0 });
  return i;
}

/** Can the town still store this resource? */
export const isFull = (sim, town, res) => town.stock[res] >= info(sim, town.id).cap;

/** Finished temples of a god that count */
function temples(sim, god) {
  const c = lists(sim);
  if (!c.anyTemple) return 0;
  let n = 0;
  for (const t of sim.list('town')) if (t.god === god) n += c.towns.get(t.id)?.temples ?? 0;
  return Math.min(n, WORK.temples);
}
/** Mana a god can hold: by the size of the largest town and the temples. */
export function manaCap(sim, god) {
  let heads = 0;
  for (const t of sim.list('town')) if (t.god === god) heads = Math.max(heads, statsOf(sim, t.id).heads);
  return idiv(WORK.manaCap * (heads >= WORK.cityFrom ? 3 : heads >= WORK.townFrom ? 2 : 1) * (1000 + WORK.templeCap * temples(sim, god)), 1000);
}
/** Flow of mana in permille. */
export const manaFlow = (sim, god) => 1000 + WORK.templeFlow * temples(sim, god);

// ---------- crews ----------

const strength = (p) => (p.disciple ? 1000 : PEOPLE.freeWork);

/** Who works where, as it was when somebody first asked in this tick, plus what assign() has done since. From one tick to the next
 *  only the few people are entered anew for whom something has changed. */
function crews(sim) {
  const c = cacheOf(sim);
  if (c.crews.tick === sim.tick) return c.crews;
  const { crews: w } = c, list = sim.list('person'), { rows } = w;
  w.tick = sim.tick;
  if (w.list !== list) {
    w.list = list; w.at.clear(); w.towns.clear(); w.moved.clear(); w.open.clear();
    rows.length = list.length;
    for (let i = 0; i < list.length; i++) { const p = list[i]; note(w, p, rows[i] = { town: 0, job: '', place: 0, power: 0, free: 0 }, isIdle(sim, p)); }
    return w;
  }
  for (const s of w.towns.values()) { s.left = {}; if (w.moved.size) s.have = { ...s.base }; }
  for (let i = 0; i < list.length; i++) {
    const p = list[i], o = rows[i], free = isIdle(sim, p);
    if (p.town !== o.town || p.job !== o.job || p.place !== o.place || strength(p) !== o.power || free !== o.free || (w.moved.size && w.moved.has(p))) { strike(w, p, o); note(w, p, o, free); }
  }
  w.moved.clear();
  // Everywhere in order of ids again, and nobody twice or in vain
  for (const place of w.open) { const l = w.at.get(place); if (l) w.at.set(place, l.filter((p, k) => p.job && p.place === place && l.indexOf(p) === k).sort((a, b) => a.id - b.id)); }
  w.open.clear();
  return w;
}
const isIdle = (sim, p) => (!p.disciple && !p.platoon && p.needs && isAdult(sim, p) ? 1 : 0);
/** Enter somebody and remember as what. */
function note(w, p, o, free) {
  const s = stats(w, p.town);
  o.town = p.town; o.job = p.job; o.place = p.place; o.power = strength(p); o.free = free;
  s.heads++; s.free += free;
  if (!p.job) return;
  s.base[p.job] = (s.base[p.job] ?? 0) + o.power;
  s.have[p.job] = (s.have[p.job] ?? 0) + o.power;
  if (!p.place) return;
  const at = w.at.get(p.place);
  if (!at) w.at.set(p.place, [p]); else if (at[at.length - 1]?.id < p.id) at.push(p); else { at.push(p); w.open.add(p.place); }
}
/** Take somebody out as whom they were entered. */
function strike(w, p, o) {
  const s = stats(w, o.town);
  s.heads--; s.free -= o.free;
  if (!o.job) return;
  s.base[o.job] -= o.power; s.have[o.job] -= o.power;
  if (o.place) { const at = w.at.get(o.place), i = at ? at.indexOf(p) : -1; if (i >= 0) at.splice(i, 1); }
}
function stats(w, town) {
  let s = w.towns.get(town);
  if (!s) w.towns.set(town, s = { heads: 0, free: 0, /** without the changes of this tick */ base: {}, have: {}, left: {} });
  return s;
}

const NOBODY = [];
/** { heads, free: adults without a disciple's task, have: strength by job } */
export const statsOf = (sim, town) => stats(crews(sim), town);
/** Everybody else with this workplace. */
export function crewOf(sim, place, but = null) { return (crews(sim).at.get(place) ?? NOBODY).filter((p) => p !== but && p.place === place); }
/** How many work there */
export function crewSize(sim, place) { let n = 0; for (const p of crews(sim).at.get(place) ?? NOBODY) if (p.place === place) n++; return n; }

/** Give somebody a job and place ('' and 0: none). */
export function assign(sim, p, job, place) {
  const c = crews(sim), h = stats(c, p.town).have;
  c.moved.add(p); c.open.add(p.place);
  if (p.job) {
    h[p.job] -= strength(p);
    const at = c.at.get(p.place), i = at ? at.indexOf(p) : -1;
    if (i >= 0) at.splice(i, 1);
  }
  p.job = job; p.place = place?.id ?? 0;
  // Without a job only the memory of places without a way matters
  if (!job) { if (p.task) p.task.do = 0; return; }
  // The lowest free slot decides where in the field or before the altar someone stands
  const used = crewOf(sim, p.place, p).map((q) => q.task?.slot);
  let slot = 0;
  while (used.includes(slot)) slot++;
  p.task = { do: 0, since: sim.tick, x: place?.x ?? p.x, z: place?.z ?? p.z, slot, acc: 0, pace: 0, n: 0, miss: 0, turn: 0, target: 0, res: '', want: 0, bad: p.task?.bad ?? [] };
  h[job] = (h[job] ?? 0) + strength(p);
  if (!p.place) return;
  const at = c.at.get(p.place);
  c.open.add(p.place);
  if (at) at.push(p); else c.at.set(p.place, [p]);
}

const inReach = (b, x, z) => dist2(b.x, b.z, x, z) <= BUILDINGS[b.type].r * BUILDINGS[b.type].r;
/** Homes near a field or workshop make its people faster. */
const homeBoost = (i, x, z) => (i.homes.some((h) => dist2(h.x, h.z, x, z) <= WORK.homeNear * WORK.homeNear) ? WORK.homeBoost : 1000);

/** Yield near granaries, sawmills or smelters in permille; the best counts fully, further ones half. */
export function boostOf(sim, town, res, x, z) {
  const i = info(sim, town);
  let best = 0, sum = 0;
  for (const b of i.boosters) {
    if (BUILDINGS[b.type].boosts !== res || !inReach(b, x, z)) continue;
    const n = idiv((WORK.boost + idiv(WORK.refiner * crewSize(sim, b.id) * homeBoost(i, b.x, b.z), 1000)) * (1000 + people.workAround(sim, town, 'trade', b.x, b.z).sum), 1000);
    best = Math.max(best, n); sum += n;
  }
  return 1000 + best + idiv(sum - best, 2);
}

/** Fields and mills whose people a further finished building would make faster or slower: [{ id, delta }] in permille. */
export function changedWork(sim, b) {
  const i = info(sim, b.town), t = BUILDINGS[b.type], out = [];
  for (const o of [...i.fields, ...i.boosters]) {
    let n = 0;
    if (t.beds && homeBoost(i, o.x, o.z) === 1000 && dist2(o.x, o.z, b.x, b.z) <= WORK.homeNear * WORK.homeNear) n += WORK.homeBoost - 1000;
    const kind = people.kindOf(o);
    n += people.workAround(sim, b.town, kind, o.x, o.z, b).sum - people.workAround(sim, b.town, kind, o.x, o.z).sum;
    if (t.boosts === 'food' && o.type === 'field' && inReach(b, o.x, o.z)) n += boostOf(sim, b.town, 'food', o.x, o.z) > 1000 ? idiv(WORK.boost, 2) : WORK.boost;
    if (n) out.push({ id: o.id, delta: n });
  }
  return out;
}

/** Performance in permille: disciple or not, mood and perks (people.js), surroundings. @param {string} [res] resource that is gathered there */
export function factorOf(sim, p, x, z, res) {
  const i = info(sim, p.town);
  let f = strength(p);
  if (p.job !== 'worshipper') f = idiv(f * (people.moodFactor?.(sim, p) ?? 1000), 1000);
  if (p.job === 'farmer') f = idiv(f * homeBoost(i, x, z), 1000);
  return res ? idiv(f * boostOf(sim, p.town, res, x, z), 1000) : f;
}
/** Pace of a gatherer at the source. */
export const pace = (sim, p, x, z, res) => paceOf(p.job, factorOf(sim, p, x, z, res));
