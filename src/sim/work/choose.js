// Which work somebody does: free people follow the largest shortage, disciples keep to their kind of work.

import { JOBS, PEOPLE } from '../data/people.js';
import { BUILDINGS, crewOf } from '../data/buildings.js';
import { WORK } from '../data/resources.js';
import { M, idiv } from '../fixed.js';
import { isAdult, isFree } from '../town.js';
import { wantsCharge } from './charge.js';
import { assign, info, manaCap, statsOf } from './crew.js';
import { dropWork } from './drop.js';
import { findPlace, fits, hasRoom, looseUnits, serves, whoLeaves, worthwhile } from './places.js';
import { isDamaged, jobOf, needOf } from './sites.js';

const ORDER = ['farmer', 'builder', 'forester', 'miner', 'carrier', 'worshipper'];

/** Wanted strength per job in permille (1000 = one disciple). */
function wanted(sim, town, s) {
  const i = info(sim, town.id), all = s.free * PEOPLE.freeWork, one = PEOPLE.freeWork, out = {};
  const eat = Math.max(1, s.heads * PEOPLE.foodPerDay), days = idiv(town.stock.food, eat);
  const step = WORK.supply.find(([d]) => days < d);
  out.farmer = step ? idiv(eat * step[1], JOBS.farmer.perDay) : 0;
  out.builder = 0;
  const need = { wood: 0, ore: 0 };
  for (const b of i.all) {
    const j = jobOf(b);
    if (j) { need.wood += needOf(j, 'wood'); need.ore += needOf(j, 'ore'); }
    if (j) out.builder += one * crewOf(b.type); else if (isDamaged(b)) out.builder += one;
  }
  out.builder = Math.min(out.builder, Math.max(one, idiv(all, 2)));
  for (const [job, res] of [['forester', 'wood'], ['miner', 'ore']]) {
    const goal = WORK.stock[res][0] + WORK.stock[res][1] * s.heads + need[res], lack = Math.max(0, goal - town.stock[res]);
    out[job] = lack ? Math.max(one, idiv(idiv(all, WORK.share[job]) * lack, goal)) : 0;
  }
  const loose = looseUnits(sim, town);
  out.carrier = loose ? Math.min(one * Math.ceil(loose / WORK.perCarrier), Math.max(one, idiv(all, WORK.share.carrier))) : 0;
  out.worshipper = prays(sim, town) ? Math.max(one, idiv(all, WORK.share.worshipper)) : 0;
  return { out, days };
}
/** Is mana or the charge of a wonder wanted? */
const prays = (sim, town) => { const g = sim.gods[town.god]; return !!g && (g.mana < manaCap(sim, g.id) || info(sim, town.id).prayers.some(wantsCharge)); };

/** Jobs in order of urgency; satisfied ones follow at the end as a pastime. */
function ranking(sim, town, s) {
  const { out, days } = wanted(sim, town, s), score = {};
  for (const job of ORDER) {
    const w = out[job], open = w - (s.have[job] ?? 0);
    score[job] = !w ? -1 : open <= 0 ? 0 : idiv(WORK.weight[job] * open, w) + (job === 'farmer' && days < WORK.hungerDays ? 1000 : 0);
  }
  const need = ORDER.filter((j) => score[j] > 0).sort((a, b) => score[b] - score[a] || ORDER.indexOf(a) - ORDER.indexOf(b));
  const rest = ['worshipper', 'forester', 'farmer', 'builder', 'carrier'].filter((j) => !need.includes(j) && (j !== 'worshipper' || score[j] >= 0));
  return [...need, ...rest];
}

/** Take a workplace; a free person may have to leave it for a disciple. */
export function settle(sim, p, job, place) {
  const other = whoLeaves(sim, p, job, place);
  if (other) { dropWork(sim, other); assign(sim, other, '', null); }
  assign(sim, p, job, place);
}

/** The next place of the same kind near the last one. */
export function nextPlace(sim, p, town, r = WORK.discipleReach) {
  const at = p.task ?? p, e = findPlace(sim, p, town, p.job, at.x, at.z, r);
  if (!e) return false;
  const since = p.task?.since ?? sim.tick;
  settle(sim, p, p.job, e);
  p.task.since = since;
  return true;
}
export const keeps = (sim, p, town) => { const e = sim.get(p.place); return e && serves(town, p.job, e) && !p.task?.bad?.includes(e.id) ? e : null; };

/** See work.js. */
export function chooseWork(sim, p) {
  const town = sim.get(p.town);
  if (!town || !isFree(p) || !isAdult(sim, p)) return false;
  if (p.disciple) {
    // Families need no workplace
    if (p.job === 'breeder') return false;
    const e = p.job && keeps(sim, p, town);
    if (e) { if (!p.task) assign(sim, p, p.job, e); return worthwhile(sim, p, town, e); }
    if (p.job && nextPlace(sim, p, town)) return worthwhile(sim, p, town, sim.get(p.place));
    // Their work is used up: free again
    release(sim, p);
  } else if (p.job && p.task && sim.tick - p.task.since < WORK.stay) {
    const e = keeps(sim, p, town);
    if (e && worthwhile(sim, p, town, e)) return true;
  }
  if (p.task && sim.tick - p.task.since >= WORK.stay) p.task.bad = [];
  const had = p.job, e = had && keeps(sim, p, town);
  assign(sim, p, '', null);
  for (const job of ranking(sim, town, statsOf(sim, town.id))) {
    const place = job === had && e && hasRoom(sim, p, job, e) ? e : findPlace(sim, p, town, job, p.x, p.z, WORK.reach * 2);
    if (!place) continue;
    assign(sim, p, job, place);
    if (worthwhile(sim, p, town, place)) return true;
    assign(sim, p, '', null);
  }
  if (p.carry) dropWork(sim, p);
  return false;
}

/** The job that belongs to a thing, '' for none (table in docs/SPIELREGELN.md, section 2). */
function jobAt(e) {
  if (e.kind === 'tree') return 'forester';
  if (e.kind === 'rock' || e.kind === 'mine') return 'miner';
  if (e.kind === 'person') return 'breeder';
  if (e.kind !== 'building') return '';
  if (e.site || e.grow || isDamaged(e)) return 'builder';
  const t = BUILDINGS[e.type];
  return e.type === 'field' ? 'farmer' : t.prayers ? 'worshipper' : t.boosts ? 'refiner' : '';
}

/** No longer a disciple. */
export function release(sim, p) {
  dropWork(sim, p);
  assign(sim, p, '', null);
  p.disciple = 0;
}

/** See work.js. @param {{ e: any, d: number }[]} near things around with their distance */
export function makeDiscipleOf(sim, p, near) {
  const town = sim.get(p.town);
  if (!town || !isAdult(sim, p)) return '';
  // Next to a workplace there are people, too: a family only comes about where no work is close by
  const rank = (o) => o.d + (o.e.kind === 'person' ? 4 * M : 0);
  for (const { e, d } of near.sort((a, b) => rank(a) - rank(b) || a.e.id - b.e.id)) {
    if (e.type === 'centre' && e.town === town.id && !isDamaged(e)) { if (d > PEOPLE.atCentre) continue; release(sim, p); return ''; }
    const job = jobAt(e);
    if (!job) continue;
    if (job === 'breeder') {
      if (d > WORK.familyNear || e.town !== p.town || e.sex === p.sex || !isFree(e) || !isAdult(sim, e)) continue;
      release(sim, p);
      p.disciple = 1;
      // The family lives where the partner lives
      assign(sim, p, job, sim.get(e.home) ?? null);
      p.goal = e.id;
      return job;
    }
    if (!fits(sim, town, job, e) || !hasRoom(sim, p, job, e, true)) continue;
    release(sim, p);
    p.disciple = 1;
    settle(sim, p, job, e);
    p.task.bad = [];
    return job;
  }
  return '';
}
