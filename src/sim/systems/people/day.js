// The course of the day: what somebody does next, and doing it. p.act names the activity, p.step 0 = on the way, 1 = there,
// p.aim = building, pile, person or god it is about, p.until = end.

import { isHidden } from '../../data/trifles.js';
import { lifeTick } from '../../clock.js';
import { BUILDINGS } from '../../data/buildings.js';
import { PEOPLE as P } from '../../data/people.js';
import { DAY, M, dist2, idiv, rotate } from '../../fixed.js';
import { walk, walkTo, walkable } from '../../nav.js';
import { ageOf, face, isAdult, isFree } from '../../town.js';
import { walkOf } from '../../weather.js';
import { chooseWork, release, workTick } from '../../work.js';
import { infoOf, townInfo, homeInfo } from './cache.js';
import { interrupt } from './life.js';

const NEED = { care: 'care', fun: 'fun', pray: 'faith' };
const VISITS = Object.keys(NEED);

export const isChild = (sim, p) => ageOf(sim, p) < P.adultAt;
/** Personal time of day: some are a little early. */
const clock = (sim, p) => (lifeTick(sim) + ((p.id * 37) % P.dayJitter)) % DAY;
const isNight = (sim, p) => clock(sim, p) >= P.nightAt;
/** Pace in permille: children and old people are slow, a small child in tow holds its mother up. */
export const paceOf = (sim, p) => (!isAdult(sim, p) ? P.slow : (p.tow ?? 0) > sim.tick ? P.toddler : 1000);
const speedOf = (sim, p) => idiv((p.act === 'flee' ? P.flee : p.act === 'play' || p.act === 'follow' || p.act === 'trail' ? P.play : P.speed) * idiv(paceOf(sim, p) * walkOf(sim), 1000), 1000);

/** @param {any} [sim] given: only buildings that have room */
function nearestOf(p, list, sim) {
  let best = null, bd = 0;
  for (const b of list) {
    // Asked of every building, also of farther ones: the first question of a tick counts the guests
    if (sim && !hasRoom(sim, b)) continue;
    const d = dist2(p.x, p.z, b.x, b.z);
    if (!best || d < bd) { best = b; bd = d; }
  }
  return best;
}

/** A place to stand beside a building: in front of it, or on any side. */
function beside(sim, b, anySide) {
  const side = anySide ? sim.rng.int(4) * 1024 : 0, turned = side % 2048 !== 0, w = turned ? b.d : b.w, d = turned ? b.w : b.d;
  for (let k = 0; k < 4; k++) {
    const o = rotate(sim.rng.int(w) - idiv(w, 2), idiv(d, 2) + sim.rng.range(800, 3200), b.rot + side), x = b.x + o.x, z = b.z + o.z;
    if (walkable(sim, x, z)) return { x, z };
  }
  const o = rotate(0, idiv(b.d, 2) + 800, b.rot);
  return { x: b.x + o.x, z: b.z + o.z };
}

const stocked = (sim, p) => sim.get(p.town)?.stock.food > 0;
const pileWithin = (sim, p, r) => sim.nearest(p.x, p.z, r, 'pile', (q) => q.res === 'food' && q.amount > 0 && isFree(q) && !q.kept);
/** Where to eat: pile close by, store, pile further away. */
function foodFor(sim, p) {
  const near = pileWithin(sim, p, P.pileNear);
  if (near) return near;
  if (stocked(sim, p)) { const b = nearestOf(p, townInfo(sim, p.town).stores); if (b) return b; }
  return pileWithin(sim, p, P.pileFar);
}

/** Guests by building, counted once per tick when somebody asks. */
function visitors(sim) {
  const c = sim.cache.people;
  if (c.guests?.tick !== sim.tick) {
    const count = new Map();
    for (const p of sim.list('person')) if (NEED[p.act]) count.set(p.aim, (count.get(p.aim) ?? 0) + 1);
    c.guests = { tick: sim.tick, count };
  }
  return c.guests.count;
}
/** Taverns, baths … hold only so many. */
const hasRoom = (sim, b) => { const n = BUILDINGS[b.type].places; return !n || (visitors(sim).get(b.id) ?? 0) < n; };

/** Begin an activity by walking somewhere. @returns {boolean} false: no way */
function begin(sim, p, act, x, z, { aim = 0, ticks = 0, near } = {}) {
  interrupt(sim, p);
  p.act = act; p.aim = aim; p.until = ticks ? sim.tick + ticks : 0;
  p.anim = act === 'flee' ? 'flee' : 'walk';
  if (walkTo(sim, p, x, z, near ? { near } : undefined)) {
    // Already there
    if (!p.path) arrive(sim, p);
    return true;
  }
  rest(sim, p, 100);
  return false;
}
/** Stand about. */
function rest(sim, p, ticks) { p.act = 'idle'; p.anim = 'stand'; p.step = 0; p.aim = 0; p.path = null; p.until = sim.tick + ticks; }

function goEat(sim, p) {
  const f = foodFor(sim, p);
  if (!f) return false;
  const pile = f.kind === 'pile', at = pile ? f : beside(sim, f, f.type === 'centre');
  return begin(sim, p, 'eat', at.x, at.z, { aim: f.id, near: pile ? M : 0 });
}

/** The most pressing private matter. Cheap while nothing is due. @returns {boolean} begun */
function errand(sim, p, leisure) {
  const n = p.needs, night = isNight(sim, p);
  // With empty stores reconsider() looks for piles now and then
  if (n.food < P.eatBelow && (!night || n.food < P.eatBelow / 2) && stocked(sim, p) && goEat(sim, p)) return true;
  if (night || n.rest < P.tiredBelow) return goToBed(sim, p);
  const i = infoOf(sim, p);
  if (!i) return false;
  let act = '', low = clock(sim, p) >= P.eveningAt ? P.leisureIdle : leisure;
  let b = null;
  for (const a of VISITS) if (n[NEED[a]] < low) { const c = nearestOf(p, i[NEED[a]], sim); if (c) { act = a; b = c; low = n[NEED[a]]; } }
  if (!b) return false;
  const at = beside(sim, b, act !== 'pray');
  if (!begin(sim, p, act, at.x, at.z, { aim: b.id })) return false;
  const v = visitors(sim);
  v.set(b.id, (v.get(b.id) ?? 0) + 1);
  return true;
}

function goToBed(sim, p) {
  const h = p.home ? homeInfo(sim, p.home) : null, c = townInfo(sim, p.town)?.centre;
  const at = h ? h.door : c ? beside(sim, c, true) : p;
  // Whoever finds no way sleeps where they are
  if (!begin(sim, p, 'sleep', at.x, at.z)) { p.act = 'sleep'; p.step = 1; p.anim = 'sleep'; p.until = 0; }
  return true;
}

/** Decide anew: private matters, work, leisure. */
export function decide(sim, p) {
  if (errand(sim, p, P.leisureWork)) return;
  interrupt(sim, p);
  // Who has grown old leaves the place to others, disciples too
  if (p.job && !p.named && !isAdult(sim, p)) release(sim, p);
  if (isAdult(sim, p) && p.job !== 'breeder' && clock(sim, p) < P.nightAt && sim.get(p.town) && chooseWork(sim, p)) { p.act = 'work'; return; }
  if (!errand(sim, p, P.leisureIdle)) pastime(sim, p);
}

/** Stroll within a few metres around a place. */
function stroll(sim, p, c, r, act = 'wander', ticks = 0) {
  for (let k = 0; k < 4; k++) {
    const x = c.x + sim.rng.range(-r, r), z = c.z + sim.rng.range(-r, r);
    if (walkable(sim, x, z)) return begin(sim, p, act, x, z, { ticks });
  }
  rest(sim, p, 50);
  return false;
}

function pastime(sim, p) {
  const i = infoOf(sim, p), t = townInfo(sim, p.town), dice = sim.rng.int(6);
  if (isChild(sim, p)) {
    // Nobody looks after the small ones: they run after their mother
    const mum = p.mother && !i?.nursery && ageOf(sim, p) < P.followAge && dice > 1 ? sim.get(p.mother) : null;
    if (mum && isFree(mum) && !mum.door) { begin(sim, p, 'trail', mum.x, mum.z, { aim: mum.id, ticks: sim.rng.range(200, 400), near: M }); return; }
    const other = sim.nearest(p.x, p.z, 20 * M, 'person', (q) => q !== p && !isHidden(q) && isFree(q) && isChild(sim, q) && q.act !== 'sleep' && q.aim !== p.id);
    if (other && dice) begin(sim, p, 'play', other.x, other.z, { aim: other.id, ticks: sim.rng.range(80, 200), near: M });
    else stroll(sim, p, i?.door ?? p, 10 * M, 'play', 150);
    return;
  }
  if (p.mood > P.joyAbove && dice === 0) { rest(sim, p, sim.rng.range(60, 150)); p.act = 'dance'; p.anim = 'dance'; return; }
  if (!isAdult(sim, p) && t?.centre && dice > 1) {
    const at = beside(sim, t.centre, true);
    begin(sim, p, 'sit', at.x, at.z, { aim: t.centre.id });
    return;
  }
  const other = dice < 4 ? sim.nearest(p.x, p.z, 8 * M, 'person', (q) => q !== p && !isHidden(q) && (q.act === 'idle' || q.act === 'chat') && isFree(q) && !isChild(sim, q)) : null;
  if (other) begin(sim, p, 'chat', other.x, other.z, { aim: other.id, near: 1500 });
  else if (dice < 3) rest(sim, p, sim.rng.range(40, 120));
  else stroll(sim, p, (p.job === 'breeder' && i?.door) || t?.centre || p, 14 * M);
}

function eat(sim, p) {
  const f = sim.get(p.aim), want = Math.max(1, idiv(1000 - p.needs.food, P.foodFill)), stock = sim.get(p.town)?.stock;
  let got = 0;
  if (f?.kind === 'pile' && isFree(f) && f.res === 'food') { got = Math.min(want, f.amount); f.amount -= got; if (f.amount <= 0) sim.remove(f); }
  else if (f?.kind === 'building' && stock) { got = Math.min(want, stock.food); stock.food -= got; }
  if (!got) { rest(sim, p, 30); return; }
  p.needs.food = Math.min(1000, p.needs.food + got * P.foodFill);
  p.anim = 'eat'; p.until = sim.tick + P.mealTicks;
}

/** Arrived: begin what they came for. */
function arrive(sim, p) {
  p.step = 1; p.anim = 'stand';
  const g = p.aim ? sim.get(p.aim) : null;
  if (g && p.act !== 'follow' && (g.x !== p.x || g.z !== p.z)) face(p, g.x, g.z);
  switch (p.act) {
    case 'eat': eat(sim, p); break;
    case 'sleep': {
      const h = p.home ? homeInfo(sim, p.home) : null;
      p.anim = 'sleep';
      if (h && dist2(p.x, p.z, h.door.x, h.door.z) < 2 * M * 2 * M) p.door = [h.door.x, h.door.z];
      break;
    }
    case 'care': case 'fun': case 'pray':
      if (!g) { rest(sim, p, 10); break; }
      p.until = sim.tick + Math.ceil((1000 - p.needs[NEED[p.act]]) / P.visitGain);
      p.anim = p.act === 'pray' ? 'pray' : p.act === 'fun' ? (p.mood > P.joyAbove ? 'dance' : ['cheer', 'stand'][sim.rng.int(2)]) : 'stand';
      break;
    case 'chat': p.until = sim.tick + sim.rng.range(60, 180); if (sim.rng.int(3) === 0) p.anim = 'cheer'; break;
    case 'sit': p.until = sim.tick + sim.rng.range(300, 700); p.rot = (p.rot + 2048) % 4096; break;
    case 'play': case 'follow': p.anim = p.act === 'play' ? 'cheer' : 'wave'; break;
    case 'trail': break;
    case 'flee': p.anim = 'stand'; break;
    default: p.until = sim.tick + sim.rng.range(20, 80);
  }
}

/** Every tick: walk or act. */
export function act(sim, p) {
  if (p.act === 'work') {
    const r = workTick(sim, p);
    if (p.act !== 'work') return;
    if (r === 'none') { interrupt(sim, p); if (!errand(sim, p, P.leisureIdle)) pastime(sim, p); } else if (r === 'pause') errand(sim, p, P.leisureWork);
    return;
  }
  if (p.path) {
    const r = walk(sim, p, speedOf(sim, p));
    if (r === 'moving') return;
    if (r === 'stuck') { rest(sim, p, 30); return; }
    arrive(sim, p);
    return;
  }
  if (p.act === 'sleep') {
    if (p.home || sim.tick % 2) p.needs.rest = Math.min(1000, p.needs.rest + P.sleepGain);
    return;
  }
  if (p.step && NEED[p.act]) { const k = NEED[p.act]; p.needs[k] = Math.min(1000, p.needs[k] + P.visitGain); }
  if (sim.tick >= p.until) decide(sim, p);
}

/** Not to be called away */
const BOUND = new Set(['eat', 'sleep', 'flee', 'down', 'held']);

/** Part of every thought: things that change while an activity goes on. */
export function reconsider(sim, p) {
  if (p.needs.food < P.eatBelow && (sim.tick + p.id) % P.forage === 0 && !BOUND.has(p.act) && !stocked(sim, p) && goEat(sim, p)) return;
  if (p.act === 'work') {
    const c = clock(sim, p), starving = p.needs.food < P.starvingBelow && stocked(sim, p);
    if (starving || c >= P.nightAt + P.nightGrace) errand(sim, p, 0);
  } else if (p.act === 'sleep') {
    if (p.step && !isNight(sim, p) && p.needs.rest >= P.wakeAbove) decide(sim, p);
    // The house is gone
    else if (p.door && !homeInfo(sim, p.home)) interrupt(sim, p);
  } else if ((p.act === 'play' || p.act === 'trail') && p.aim) {
    const o = sim.get(p.aim), d = o ? dist2(p.x, p.z, o.x, o.z) : 0;
    if (!o || !isFree(o) || o.door || d > 25 * M * 25 * M) p.until = sim.tick;
    else if (p.act === 'trail') o.tow = sim.tick + 2 * P.think;
    if (sim.tick < p.until && d > 2 * M * 2 * M && !p.path && walkTo(sim, p, o.x, o.z, { near: M })) { p.step = 0; p.anim = 'walk'; }
  } else if (isNight(sim, p) && !BOUND.has(p.act)) errand(sim, p, 0);
}

export { begin, rest };
