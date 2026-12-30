// Workplaces: what fits a job, and finding the next one.

import { BUILDINGS, crewOf as builders, fieldWorkers } from '../data/buildings.js';
import { PEOPLE } from '../data/people.js';
import { isHidden } from '../data/trifles.js';
import { WORK } from '../data/resources.js';
import { woodOf } from '../data/nature.js';
import { dist2 } from '../fixed.js';
import { reachable } from '../nav.js';
import { doorOf, isFree } from '../town.js';
import { wantsCharge } from './charge.js';
import { crewOf, info, isFull, manaCap, statsOf } from './crew.js';
import { isDamaged, jobOf, needOf, workLimit } from './sites.js';

/** Wood that is still in a tree. */
export const woodLeft = (t) => Math.max(0, woodOf(t) - (t.cut ?? 0));
const within = (e, x, z, r) => dist2(e.x, e.z, x, z) <= r * r;

/** On its way to a site: carried or about to be fetched. */
export function underWay(sim, b, res, but) {
  let n = 0;
  for (const p of crewOf(sim, b.id, but)) {
    if (p.act !== 'work') continue;
    if (p.carry) n += p.carry.res === res ? p.carry.amount : 0;
    else if (p.task?.want && p.task.res === res) n += p.task.want;
  }
  return n;
}
/** Material a builder could fetch from the stock now: { res, amount } or null */
export function toFetch(sim, town, b, p) {
  const j = jobOf(b);
  if (!j) return null;
  for (const res of ['wood', 'ore']) {
    const amount = Math.min(PEOPLE.carry, town.stock[res], needOf(j, res) - underWay(sim, b, res, p));
    if (amount > 0) return { res, amount };
  }
  return null;
}
/** Is there anything to do on this site or damaged building? */
function busySite(sim, town, b, p) {
  const j = jobOf(b);
  if (!j) return isDamaged(b);
  return j.s.work < workLimit(j) || !!toFetch(sim, town, b, p) || (!!p?.carry && needOf(j, p.carry.res) > 0);
}

/** Does the entity serve as workplace for the job (without counting its crew)? */
export const fits = (sim, town, job, e) => !!e && sim.get(e.id) === e && serves(town, job, e);
/** The same for something that surely exists */
export function serves(town, job, e) {
  if (e.kind === 'building') {
    if (e.vines || e.town !== town.id) return false;
    if (job === 'builder') return !!e.site || !!e.grow || isDamaged(e);
    if (e.site) return false;
    if (job === 'farmer') return e.type === 'field';
    if (job === 'worshipper') return !!BUILDINGS[e.type].prayers;
    if (job === 'carrier') return !!BUILDINGS[e.type].store;
    return job === 'refiner' && !!BUILDINGS[e.type].boosts;
  }
  if (!isFree(e) || isHidden(e)) return false;
  if (job === 'forester') return e.kind === 'tree' && !e.named && !e.kept && (!!e.uprooted || e.size >= WORK.matureTree) && woodLeft(e) > 0;
  return job === 'miner' && (e.kind === 'rock' || e.kind === 'mine') && e.ore > 0;
}
export function placesOf(e, job) {
  if (job === 'farmer') return fieldWorkers(e);
  if (job === 'refiner') return BUILDINGS[e.type].workers;
  if (job === 'worshipper') return BUILDINGS[e.type].prayers;
  if (job === 'builder') return builders(e.type);
  return WORK.crew[e.kind] ?? 1000;
}
/** Is there room? Disciples also push free people aside. */
export function hasRoom(sim, p, job, e, disciple = p.disciple) {
  const crew = crewOf(sim, e.id, p);
  return crew.length < placesOf(e, job) || (!!disciple && crew.some((q) => !q.disciple));
}
/** Somebody has to give up the place for a disciple. */
export function whoLeaves(sim, p, job, e) {
  const crew = crewOf(sim, e.id, p);
  return crew.length < placesOf(e, job) ? null : crew.findLast((q) => !q.disciple) ?? null;
}

const canReach = (sim, p, e) => { const g = e.kind === 'building' ? doorOf(e) : e; return reachable(sim, p.x, p.z, g.x, g.z); };

/** With enough mana free people pray where a wonder is still to be charged. */
function altars(sim, town, i, p) {
  const open = p.disciple ? [] : i.prayers.filter(wantsCharge), g = sim.gods[town.god];
  return open.length && g && g.mana >= manaCap(sim, g.id) ? open : i.prayers;
}

/** Closest free place for a job within r of x, z (and within reach of the town). */
export function findPlace(sim, p, town, job, x, z, r) {
  const bad = p.task?.bad ?? [], ok = (e) => fits(sim, town, job, e) && !bad.includes(e.id) && hasRoom(sim, p, job, e) && canReach(sim, p, e);
  if (job === 'forester' || job === 'miner') {
    const kinds = job === 'forester' ? ['tree'] : ['mine', 'rock'], inTown = (e) => within(e, town.x, town.z, WORK.reach) && ok(e);
    if (!p.disciple && !anyLeft(sim, town, job, kinds)) return null;
    // Growing circles keep the search short
    for (const c of [r >> 2, r >> 1, r]) for (const kind of kinds) { const e = sim.nearest(x, z, c, kind, inTown); if (e) return e; }
    return null;
  }
  const i = info(sim, town.id);
  if (job === 'carrier') return byDistance(i.stores, x, z, r, ok);
  if (job === 'builder') {
    const busy = (b) => ok(b) && busySite(sim, town, b, p);
    // Free people finish the oldest site first
    if (!p.disciple) return i.sites.find((b) => busy(b)) ?? i.all.find((b) => !b.site && busy(b)) ?? null;
    return byDistance(i.sites, x, z, r, busy) ?? byDistance(i.sites, x, z, r, ok) ?? byDistance(i.all, x, z, r, ok);
  }
  return byDistance(job === 'farmer' ? i.fields : job === 'worshipper' ? altars(sim, town, i, p) : job === 'refiner' ? i.boosters : [], x, z, r, ok);
}
/** Is any tree or rock of the town free at all? Asked once per tick, spares idle people their search. */
function anyLeft(sim, town, job, kinds) {
  const { left } = statsOf(sim, town.id);
  return left[job] ??= kinds.some((kind) => { for (const e of sim.all(kind)) if (within(e, town.x, town.z, WORK.reach) && fits(sim, town, job, e) && crewOf(sim, e.id).length < placesOf(e, job)) return true; return false; });
}
function byDistance(list, x, z, r, ok) {
  let best = null, bd = r * r;
  for (const b of list) { const d = dist2(b.x, b.z, x, z); if ((d < bd || (!best && d === bd)) && ok(b)) { best = b; bd = d; } }
  return best;
}

/** Closest pile that still needs a carrier. */
export function findPile(sim, p, town) {
  let best = null, bd = 0, claims = null;
  for (const e of sim.all('pile')) {
    if (!isFree(e) || e.kept || !within(e, town.x, town.z, WORK.reach) || isFull(sim, town, e.res) || p.task?.bad?.includes(e.id)) continue;
    const d = dist2(e.x, e.z, p.x, p.z);
    if (best && d >= bd) continue;
    claims ??= info(sim, town.id).stores.flatMap((b) => crewOf(sim, b.id, p)).filter((q) => q.act === 'work' && q.task?.target && !q.carry);
    if (e.amount <= PEOPLE.carry * claims.filter((q) => q.task.target === e.id).length || !reachable(sim, p.x, p.z, e.x, e.z)) continue;
    best = e; bd = d;
  }
  return best;
}
/** Units lying around that the town could store. */
export function looseUnits(sim, town) {
  let n = 0;
  for (const e of sim.all('pile')) if (isFree(e) && !e.kept && within(e, town.x, town.z, WORK.reach) && !isFull(sim, town, e.res)) n += e.amount;
  return n;
}
/** Is there something to do here right now? Used to keep or leave a place. */
export function worthwhile(sim, p, town, e) {
  if (p.job === 'builder') return busySite(sim, town, e, p);
  if (p.job === 'carrier') return !!p.carry || !!p.task?.target || !!findPile(sim, p, town);
  const res = { farmer: 'food', forester: 'wood', miner: 'ore' }[p.job];
  return !res || !isFull(sim, town, res);
}
