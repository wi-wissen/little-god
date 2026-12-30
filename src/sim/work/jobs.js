// The work itself, one tick at a time. p.task.do holds the phase; p.task = { do, since: tick of the choice, x, z: last workplace, slot,
// acc: work below one unit, pace, n: ticks, miss: failed ways, turn, target: pile or store, res + want: load to fetch, bad: places without a way }

import { lifeTick } from '../clock.js';
import { BUILDINGS } from '../data/buildings.js';
import { PEOPLE } from '../data/people.js';
import { RATE, WORK } from '../data/resources.js';
import { navGrid } from '../navgrid.js';
import { dist2, heading, idiv } from '../fixed.js';
import { walk, walkTo, walkable } from '../nav.js';
import { walkOf } from '../weather.js';
import { deposit, doorOf, face, isFree } from '../town.js';
import { plantTree, treeFits } from '../systems/flora.js';
import { crewSize, info, isFull, manaCap, manaFlow, factorOf, pace } from './crew.js';
import { charge } from './charge.js';
import { keeps, nextPlace } from './choose.js';
import { putDown } from './drop.js';
import { plot, reap, tend } from './fields.js';
import { findPile, toFetch, underWay, woodLeft } from './places.js';
import { around, edgeDist, placeOn } from './shape.js';
import { addWork, jobOf, needOf, openRepair, supply, workLimit } from './sites.js';

const [DECIDE, GO, TAKE, STORE, FETCH, BRING, HAMMER, STAY] = [0, 1, 2, 3, 4, 5, 6, 7];

function phase(p, n) { Object.assign(p.task, { do: n, miss: 0, n: 0 }); p.path = null; return 'busy'; }
/** Hands empty again: a good moment for a break. */
function done(p) { p.task.want = 0; p.task.target = 0; phase(p, DECIDE); return 'pause'; }
/** No way there: forget this place. */
function noWay(p, id) {
  const { bad } = p.task;
  bad.push(id);
  if (bad.length > 6) bad.shift();
  p.path = null;
  p.task.do = DECIDE; p.task.want = 0; p.task.target = 0;
  p.anim = 'stand';
  return 'none';
}

/** Walk until `near` mm from a place. @returns {number} 1 there, 0 on the way, −1 no way */
function go(sim, p, x, z, near) {
  if (dist2(p.x, p.z, x, z) <= near * near) { p.path = null; return 1; }
  if (!p.path && !walkTo(sim, p, x, z, { near })) return -1;
  p.anim = p.carry ? 'carry' : 'walk';
  const w = walk(sim, p, idiv((p.carry ? idiv(PEOPLE.speed * WORK.loadedSpeed, 1000) : PEOPLE.speed) * walkOf(sim), 1000));
  if (w === 'moving') return 0;
  p.path = null;
  if (w === 'there' && dist2(p.x, p.z, x, z) <= (near + 3000) * (near + 3000)) return 1;
  return ++p.task.miss > 4 ? -1 : 0;
}
/** Walk to a spot at or in a building; if there is no way in, its door or wall will do. */
function goSpot(sim, p, b, s, near = 700) {
  const t = p.task;
  if (t.miss < 100) {
    const r = go(sim, p, s.x, s.z, near);
    if (r >= 0) return r;
    if (edgeDist(b, p.x, p.z) <= 3000) return 1;
    t.miss = 100;
  }
  const d = doorOf(b), r = go(sim, p, d.x, d.z, 1500);
  if (r > 0) return 1;
  if (r < 0 || t.miss > 108) return -1;
  return 0;
}
/** Place at the wall for the builder with this slot. */
function spotAt(sim, b, slot) {
  for (let k = 0; k < 8; k++) { const s = around(b, slot * 3 + k); if (walkable(sim, s.x, s.z)) return s; }
  return doorOf(b);
}

// ---------- store ----------

function storeNear(sim, p) {
  let best = null, bd = 0;
  for (const b of info(sim, p.town).stores) { const g = doorOf(b), d = dist2(p.x, p.z, g.x, g.z); if (!p.task.bad.includes(b.id) && (!best || d < bd)) { best = b; bd = d; } }
  return best;
}
/** Go to the store kept in task.target. */
function toStore(sim, p) {
  let b = sim.get(p.task.target);
  if (!b || b.vines || b.site || !BUILDINGS[b.type]?.store) {
    b = storeNear(sim, p);
    if (!b) return -1;
    p.task.target = b.id;
    p.path = null;
  }
  const g = doorOf(b), r = go(sim, p, g.x, g.z, 1500);
  if (r < 0 && edgeDist(b, p.x, p.z) > 3000) { p.task.bad.push(b.id); p.task.target = 0; return storeNear(sim, p) ? 0 : -1; }
  if (r) face(p, b.x, b.z);
  return r < 0 ? 1 : r;
}
function lift(p) { p.anim = 'stand'; return ++p.task.n >= WORK.lift; }

function storing(sim, p, town) {
  const r = toStore(sim, p);
  if (!r) return 'busy';
  if (r > 0) {
    if (!lift(p)) return 'busy';
    p.carry.amount -= deposit(sim, town, p.carry.res, p.carry.amount);
  }
  putDown(sim, p);
  return done(p);
}

// ---------- gathering ----------

/** Hungry, dog-tired or late: whoever has something in their hands brings it home first. */
const longing = (sim, p) => 2 * p.needs.food < PEOPLE.eatBelow || p.needs.rest < PEOPLE.tiredBelow || lifeTick(sim) >= PEOPLE.nightAt - WORK.homeBefore;

/** Work at a source until the load is full. take() removes one unit from it and returns false when it is empty. */
function gather(sim, p, job, res, left, take) {
  const t = p.task;
  t.acc += t.pace;
  while (t.acc >= RATE[job] && left() > 0) {
    t.acc -= RATE[job];
    take();
    if (p.carry) p.carry.amount++; else p.carry = { res, amount: 1 };
    if (p.carry.amount >= WORK.load[job]) break;
  }
  return p.carry && (p.carry.amount >= WORK.load[job] || left() <= 0 || longing(sim, p)) ? phase(p, STORE) : 'busy';
}

function farmer(sim, p, town, b) {
  const t = p.task, crop = b.crop > 0;
  if (t.do === DECIDE) {
    if (crop && isFull(sim, town, 'food')) return 'none';
    t.pace = pace(sim, p, b.x, b.z, 'food');
    return phase(p, crop ? TAKE : STAY);
  }
  const r = goSpot(sim, p, b, plot(b, t.slot, t.turn));
  if (r < 0) return noWay(p, b.id);
  if (edgeDist(b, p.x, p.z) > 0 && !r) return 'busy';
  if (r) p.anim = 'dig';
  if (++t.n % WORK.stretch === 0) { t.turn = (t.turn + 1) % 4; p.path = null; t.miss = 0; }
  if (t.do === TAKE) {
    if (!crop) return p.carry ? phase(p, STORE) : done(p);
    return gather(sim, p, 'farmer', 'food', () => b.crop ?? 0, () => reap(sim, b));
  }
  return crop || tend(sim, b, t.pace, crewSize(sim, b.id)) || t.n % WORK.stretch === 0 ? done(p) : 'busy';
}

/** A felled tree is used up: a seedling takes its place. */
function regrow(sim, tree) {
  sim.remove(tree);
  if (tree.stump && treeFits(sim, tree.x, tree.z, 1500)) plantTree(sim, tree.x, tree.z, { species: tree.species });
}

function source(sim, p, town, e) {
  const t = p.task, tree = e.kind === 'tree', job = p.job, res = tree ? 'wood' : 'ore';
  if (t.do === DECIDE) {
    if (isFull(sim, town, res)) return 'none';
    t.pace = pace(sim, p, e.x, e.z, res);
    return phase(p, GO);
  }
  if (t.do === GO) {
    // Everybody comes from another side
    const near = tree ? 1100 : e.kind === 'rock' ? 700 + idiv(e.size * 9, 10) : 2500, r = go(sim, p, e.x, e.z, near);
    if (r < 0) return noWay(p, e.id);
    return r ? phase(p, TAKE) : 'busy';
  }
  face(p, e.x, e.z);
  p.anim = tree ? 'chop' : 'mine';
  const left = () => (tree ? woodLeft(e) : e.ore), was = left();
  const out = gather(sim, p, job, res, left, () => { if (tree) e.cut = (e.cut ?? 0) + 1; else e.ore--; });
  if (left() < was) {
    if (tree && !e.uprooted && e.cut * 1000 >= WORK.fellAt * (e.cut + left())) {
      e.uprooted = 1; e.stump = 1;
      e.rot = heading(e.x - p.x, e.z - p.z);
      sim.emit('treeFelled', { id: e.id, by: p.id, x: e.x, z: e.z, dir: e.rot, god: town.god });
    }
    if (left() <= 0) { if (tree) regrow(sim, e); else { sim.remove(e); sim.emit('exhausted', { id: e.id, x: e.x, z: e.z }); } }
  }
  return out;
}

// ---------- the other jobs ----------

function carrier(sim, p, town) {
  const t = p.task;
  if (t.do === DECIDE) {
    const e = findPile(sim, p, town);
    if (!e) return 'none';
    phase(p, GO);
    t.target = e.id;
    return 'busy';
  }
  const e = sim.get(t.target);
  if (!e || e.kind !== 'pile' || !isFree(e)) return done(p);
  const r = go(sim, p, e.x, e.z, 1000);
  if (r < 0) return noWay(p, e.id);
  if (!r || !lift(p)) return 'busy';
  const n = Math.min(PEOPLE.carry, e.amount);
  p.carry = { res: e.res, amount: n };
  e.amount -= n;
  if (!e.amount) sim.remove(e);
  t.target = 0;
  return phase(p, STORE);
}

function builder(sim, p, town, b) {
  const t = p.task;
  if (t.do === DECIDE) {
    openRepair(b);
    // Complete: the system 'build' finishes it in the next tick
    if (!needOf(jobOf(b), 'wood') && !needOf(jobOf(b), 'ore') && jobOf(b).s.work >= jobOf(b).total && !p.carry) { p.anim = 'stand'; return 'busy'; }
    if (p.carry) return phase(p, needOf(jobOf(b), p.carry.res) > 0 ? BRING : STORE);
    const f = toFetch(sim, town, b, p);
    if (f) { phase(p, FETCH); t.res = f.res; t.want = f.amount; t.target = 0; return 'busy'; }
    const j = jobOf(b);
    if (j.s.work < workLimit(j)) { t.pace = factorOf(sim, p, b.x, b.z); return phase(p, HAMMER); }
    // Nothing to fetch: wait for others or for the stock to fill
    if (!p.disciple && !underWay(sim, b, 'wood', p) && !underWay(sim, b, 'ore', p)) return 'none';
    return phase(p, STAY);
  }
  if (t.do === FETCH) {
    const r = toStore(sim, p);
    if (!r) return 'busy';
    if (r < 0) return noWay(p, b.id);
    if (!lift(p)) return 'busy';
    const n = Math.min(t.want, town.stock[t.res], jobOf(b) ? needOf(jobOf(b), t.res) : 0);
    t.want = 0;
    if (n <= 0) return done(p);
    town.stock[t.res] -= n;
    p.carry = { res: t.res, amount: n };
    return phase(p, BRING);
  }
  const s = spotAt(sim, b, t.slot), r = goSpot(sim, p, b, s);
  if (r < 0) return noWay(p, b.id);
  if (!r) return 'busy';
  face(p, b.x, b.z);
  if (t.do === BRING) {
    if (!lift(p)) return 'busy';
    p.carry.amount -= supply(b, p.carry.res, p.carry.amount);
    if (p.carry.amount) return phase(p, STORE);
    p.carry = null;
    return done(p);
  }
  if (t.do === STAY) { p.anim = 'stand'; return ++t.n >= WORK.lift ? done(p) : 'pause'; }
  p.anim = 'hammer';
  const j = jobOf(b);
  if (!j) return done(p);
  if (addWork(sim, b, t.pace)) return done(p);
  return j.s.work >= workLimit(j) || ++t.n % WORK.stretch === 0 ? done(p) : 'busy';
}

const inRows = (sim, b, slot) => { const s = placeOn(b, ((slot % 5) - 2) * 1300, idiv(b.d, 2) + 1600 + idiv(slot, 5) * 1300); return walkable(sim, s.x, s.z) ? s : spotAt(sim, b, slot); };
/** The same from memory, as long as neither the map nor the altar has changed. */
function rowSpot(sim, b, slot) {
  const map = navGrid(sim).mapVersion, all = (sim.cache.rows ??= new Map());
  let c = all.get(b.id);
  if (!c || c.map !== map || c.x !== b.x || c.z !== b.z || c.rot !== b.rot || c.w !== b.w || c.d !== b.d) all.set(b.id, c = { map, x: b.x, z: b.z, rot: b.rot, w: b.w, d: b.d, at: [] });
  return (c.at[slot] ??= inRows(sim, b, slot));
}

function worshipper(sim, p, town, b) {
  const t = p.task, god = sim.gods[town.god];
  if (!god) return 'none';
  if (t.do === DECIDE) { t.pace = factorOf(sim, p, b.x, b.z); return phase(p, STAY); }
  // Rows of five in front of the steps
  const r = goSpot(sim, p, b, rowSpot(sim, b, t.slot));
  if (r < 0) return noWay(p, b.id);
  if (!r) return 'busy';
  face(p, b.x, b.z);
  p.anim = 'pray';
  t.acc += idiv(t.pace * manaFlow(sim, god.id), 1000);
  const each = WORK.manaTicks * 1000 * (p.mood < WORK.manaMood ? 2 : 1);
  if (t.acc >= each) { t.acc -= each; if (!charge(sim, b) && god.mana < manaCap(sim, god.id)) god.mana++; }
  return ++t.n >= WORK.stretch ? done(p) : 'busy';
}

/** Refiners keep their mill going: they only have to be there (boostOf). */
function refiner(sim, p, _town, b) {
  const t = p.task, s = spotAt(sim, b, t.slot + t.turn), r = goSpot(sim, p, b, s);
  if (r < 0) return noWay(p, b.id);
  if (!r) return 'busy';
  face(p, b.x, b.z);
  p.anim = 'hammer';
  if (++t.n < 4 * WORK.stretch) return 'busy';
  t.turn = (t.turn + 1) % 8;
  return done(p);
}

const WORKERS = { farmer, refiner, builder, carrier, worshipper, forester: source, miner: source };

/** See work.js. */
export function workTick(sim, p) {
  const work = WORKERS[p.job], town = sim.get(p.town);
  if (!work || !town || !p.task || !isFree(p)) return 'none';
  if (p.task.do === STORE && p.carry) return storing(sim, p, town);
  if (p.carry && p.job !== 'builder' && p.task.do === DECIDE) return phase(p, STORE);
  let e = keeps(sim, p, town);
  if (!e) {
    // The place is gone: first bring home what is in the hands, then go on nearby
    if (p.carry) return phase(p, STORE);
    if (!nextPlace(sim, p, town)) { p.path = null; p.anim = 'stand'; return 'none'; }
    p.path = null;
    e = sim.get(p.place);
  }
  const out = work(sim, p, town, e);
  if (out === 'none') { p.path = null; p.anim = 'stand'; }
  return out;
}
