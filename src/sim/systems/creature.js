// The creature: a learning being with needs, plans and quirks (docs/SPIELREGELN.md, section 11).
//
// c.step: 0 it plans (thought bubble, turns to the target), 1 it goes there, 2 it acts. What it can do: data/creature.js (DEEDS),
// how it is done: creature/deeds.js, choice and learning: creature/mind.js, size and needs: creature/body.js.
// Additional state: muscle, fat, dull (0 … 1000), plump and way (remainders for the body), habit and sway (alignment), touch (strokes of this second),
// weak (beaten, not yet recovered), retired (its god has no town left), leg (current part of the deed), order (what the player wants next), holds, bed, pet, meal, shun,
// trust, grip ({ since } while the hand of its god holds it), halted ({ deed, until }: what that stopped, and how long something else can take its place),
// spent ({ n, at }: how long it was held last), away (until when it may be away from its blanket), nudged,
// look ({ x, z, until, on }: its window was opened, it looks up at its god).

import { AGES, HEALTH, SAFE, TANTRUM, CREATURE as C, DEALS, DEEDS, DESPAIR, CHARACTER, PRACTICE, TOY, TOYS, TRUST, VICE } from '../data/creature.js';
import { DAY, M, TRIG, dist, dist2, heading, icos, idiv, isin } from '../fixed.js';
import { makeWay, stride } from '../avoid.js';
import { reachable, walkTo, walkable } from '../nav.js';
import { doorOf, townOf } from '../town.js';
import { groundOf, onLand, stopFlight } from './physics.js';
import { BEHAVIOUR, allowed, blanket, circle, inCircle, ready, useOf } from './creature/deeds.js';
import { hostile } from '../relations.js';
import { ageOf, bySize, carryAlong, exercise, give, heightOf, isDeadly, isFight, isNight, isPeaceful, spares, live, maxHp, perDay, putDown, radiusOf, sway, trust, turn } from './creature/body.js';
import { flee } from './people/react.js';
import { calmDown, comforted, roar } from './feelings.js';
import { fade, handNear, newSkills, practise, watch } from './creature/bond.js';
import { brood, isLonely, isMean, natureOf, newVices, ordered, refuses, say, soothe, tend, vex, viceStep } from './creature/vices.js';
import { choose, knows, leaning, learn, lessonDeed, placeFor, shift } from './creature/mind.js';

export { ageOf as creatureAge, heightOf, maxHp, isNight, strength } from './creature/body.js';
export { attackersAround, hurtCreature, isMenacing, isPeaceful } from './creature/body.js';
export { ready as creatureReady } from './creature/deeds.js';
export { skillStep, trustStep } from './creature/bond.js';
export { kindnessOf, natureOf, viceStep } from './creature/vices.js';
export { leanWord, options as creatureOptions } from './creature/mind.js';

/** For the UI: all deeds with their key and what they are done to; quirks name their species. */
export const deeds = Object.entries(DEEDS).map(([key, d]) => ({ key, target: d.target, need: d.need, roles: d.roles, species: d.species ?? '', unlock: d.unlock ? `creature.${d.unlock}` : '' }));

/** The walk ordered by the player, to the hand that calls or home to its blanket: not a deed, nothing to learn from. */
const GO = { reach: 1500, ticks: 1, anim: 'idle', align: 0, awe: 0, gives: {}, need: '' };
const deedOf = (c) => DEEDS[c.act] ?? GO;
const doingOf = (c) => BEHAVIOUR[c.act] ?? {};

/** Everything that raising changes, as it begins. */
const upbringing = (sim, grow) => ({
  trust: C.trust, grip: null, halted: null, spent: null, away: 0, nudged: 0, skills: newSkills(grow), seen: {}, copy: '', fond: { day: 0, n: 0 }, deals: [], why: {},
  vices: newVices(), vexed: {}, helper: '', tended: sim.tick, others: -1, orders: { day: 0, n: 0 }, said: 0, sighed: 0, foraging: 0,
  despair: 0, frantic: null, wild: -1, numb: 0, grieves: 0, after: '', tantrum: null, raged: -1, fit: 0,
});

/** The creature of a god. */
export function creatureOf(sim, god) { for (const c of sim.all('creature')) if (c.god === god) return c; return null; }

/** @param {{ god?: number, species?: string, name?: string, x: number, z: number, grow?: number }} o @returns {import('../types.js').Creature} */
export function addCreature(sim, { god = 0, species = 'lion', name = '', x, z, grow = 0 }) {
  if (!C.allSpecies.includes(species)) throw new Error(`Unknown species ${species}`);
  const c = sim.add({
    kind: 'creature', god, species, name, x, z, rot: 0, grow, born: sim.tick, hp: 0, align: 0,
    needs: { food: 700, rest: 900, fun: 500, safe: 1000 }, role: 'free', leash: null, lean: {}, act: '', thought: '', last: null, target: 0, step: 0,
    until: sim.tick + C.idle, anim: 'idle', lesson: 0, lessonAt: 0, carry: null, path: null,
    leg: null, order: null, holds: 0, bed: { x, z }, pet: 0, meal: 0, shun: null,
    muscle: C.muscle, fat: C.fat, plump: 0, way: 0, dull: 0, habit: {}, sway: 0, touch: { tick: 0, used: 0 },
    fight: null, duels: 0, angry: 0, magic: {}, fetch: null, weak: 0, retired: 0,
    ...upbringing(sim, grow),
  });
  c.hp = maxHp(c);
  return c;
}

// ---------- course of a deed ----------

/** Stop, whatever it does; what it carries is put down. */
function stop(sim, c, pause, anim = 'idle') {
  if (c.holds || c.carry) putDown(sim, c);
  if (c.act && c.act === c.last?.deed) c.last.tick = sim.tick; // from now on the lesson window runs
  Object.assign(c, { act: '', thought: '', target: 0, step: 0, until: sim.tick + pause, anim, path: null, leg: null, fight: null });
}
/** The target cannot be had: leave it alone for a while. */
function giveUp(sim, c) {
  if (c.target) c.shun = { id: c.target, until: sim.tick + C.shunTicks };
  stop(sim, c, C.idle, 'curious');
}

function plan(sim, c, { deed, target = 0, x, z, call = 0 }, ordered) {
  if (isDeadly(deed) && spares(c)) { stop(sim, c, C.idle); return; } // whoever asks, whatever made it think of that
  Object.assign(c, { act: deed, thought: deed === 'go' ? '' : deed, target, step: 0, until: sim.tick + (ordered ? C.thinkOrder + idiv(TRUST.slow * Math.max(0, TRUST.sure - c.trust), TRUST.sure) : C.think), anim: deed === 'go' ? 'idle' : 'curious', path: null });
  c.leg = { n: -1, main: target, x, z, do: '', ordered: ordered ? 1 : 0, ...(DEEDS[deed]?.need === 'food' && c.needs.food < HEALTH.well ? { hungry: 1 } : {}) };
  if (call) { // it comes when it is called, sooner or later
    c.leg.call = 1;
    if (c.trust < C.call.sure) { c.until = sim.tick + C.thinkOrder + idiv(C.call.slow * (C.call.sure - c.trust), C.call.sure); c.anim = 'curious'; }
    c.thought = c.trust < C.call.lazy ? 'call.slow' : 'call';
  }
  if (deed === 'go') return;
  c.last = { deed, tick: sim.tick, sum: 0, part: 0 };
  sim.emit('creaturePlan', { id: c.id, god: c.god, deed, target, x, z });
}

/** Begin the next leg. */
function begin(sim, c, leg) {
  const d = deedOf(c), old = c.leg;
  c.leg = {
    n: old.n + 1, main: old.main, ordered: old.ordered, x: leg.x ?? c.x, z: leg.z ?? c.z, do: leg.do ?? '', reach: leg.reach ?? d.reach,
    anim: leg.anim ?? d.anim, ticks: leg.ticks ?? d.ticks, slow: leg.slow ?? 0, limit: sim.tick + (c.foraging ? C.forage : C.walkTicks), px: 0, pz: 0, seen: old.seen ?? 0, ...(old.fed ? { fed: 1 } : {}), ...(old.call ? { call: 1 } : {}), ...(old.hungry ? { hungry: 1 } : {}),
  };
  c.target = leg.target ?? 0;
  c.step = 1; c.path = null;
}

function startDeed(sim, c) {
  const b = doingOf(c), e = c.target ? sim.get(c.target) : null;
  // A sweep through a crowd ends as done when its target falls, anything else is broken off
  if (c.target && !e) { if (c.act === 'attack.army' && c.leg.n) finish(sim, c); else stop(sim, c, C.idle); return; }
  const leg = b.start ? b.start(sim, c, e) : c.target ? { target: c.target } : { x: c.leg.x, z: c.leg.z };
  if (leg) begin(sim, c, leg); else stop(sim, c, C.idle);
}

/** Is the target of the leg still there and worth it? */
function targetOf(sim, c) {
  const e = sim.get(c.target);
  if (!e || (e.heldBy !== undefined && c.holds !== e.id)) return null;
  if (e.id === c.leg.main && c.leash && !inCircle(sim, c, e.x, e.z, e.w ? idiv(Math.max(e.w, e.d), 2) : 2 * M)) return null;
  if (c.leg.n === 0 && c.target === c.leg.main && doingOf(c).fits && !doingOf(c).fits(sim, c, e)) return null;
  return e;
}

function go(sim, c, e) {
  const l = c.leg, x = e?.x ?? l.x, z = e?.z ?? l.z, near = l.reach + (e ? radiusOf(c) + (e.w ? idiv(Math.max(e.w, e.d), 2) : 0) : 0), d = dist(c.x, c.z, x, z);
  const arrive = () => { c.path = null; c.step = 2; c.until = sim.tick + l.ticks; c.anim = l.anim; };
  if (d <= near) { arrive(); return; }
  if (sim.tick > l.limit || (c.act !== 'go' && c.leg.do !== 'bring' && !inCircle(sim, c, c.x, c.z, 5 * M))) { giveUp(sim, c); return; }
  if (!c.path || (e && (sim.tick + c.id) % 10 === 0 && dist(l.px, l.pz, x, z) > 1500)) {
    l.px = x; l.pz = z;
    c.turns = 0;
    if (!walkTo(sim, c, x, z, { near })) { giveUp(sim, c); return; }
  }
  const hurry = !l.slow && !c.carry && !(l.call && c.trust < C.call.lazy) && (HUNT.has(c.act) || (d > 15 * M && (l.ordered || c.act === 'follow' || l.do === 'chase')));
  let speed = bySize(c, C.speed);
  if (l.slow) speed = idiv(speed, 2); else if (hurry) speed = idiv(speed * 3, 2);
  speed = idiv(speed * (1000 - idiv(C.slow * c.fat, 1000)), 1000);
  if (!c.needs.rest || !c.needs.food) speed = idiv(speed * 7, 10);
  c.anim = c.carry || c.holds ? 'carry' : hurry ? 'run' : 'walk';
  const x0 = c.x, z0 = c.z, way = stride(sim, c, speed);
  exercise(c, dist(x0, z0, c.x, c.z));
  // Path finding ends beside solid things; a few metres are bridged by its long arms
  if (way === 'stuck') giveUp(sim, c);
  else if (way === 'there') { if (c.act === 'go' || dist(c.x, c.z, x, z) <= near + 4 * M) arrive(); else if (!e || dist(l.px, l.pz, x, z) < M) giveUp(sim, c); /* else: it moved on, plan again */ }
}

const HUNT = new Set(['protect', 'eat.person', 'eat.animal', 'throw.person', 'offer.person', 'attack.person', 'attack.army', 'attack.creature']);

/** The deed is done: needs, character, astonishment. */
function finish(sim, c) {
  const d = deedOf(c), { act, leg } = c;
  if (act === 'go') {
    if (!leg.call) { stop(sim, c, 50); return; }
    stop(sim, c, C.call.stay, c.trust >= C.call.lazy ? 'happy' : 'idle');
    sim.emit('creatureCame', { id: c.id, god: c.god, x: c.x, z: c.z });
    return;
  }
  for (const k in d.gives) give(c, k, d.gives[k]);
  if (d.need === 'food' && leg.hungry && act !== 'eat.person' && (c.lean[act] ?? 0) < HEALTH.most) shift(c, act, HEALTH.taste, 'taste');
  if (leg.fed) { give(c, 'fun', C.treat); trust(c, TRUST.fed); } else if (d.need === 'food' || act === 'sleep') trust(c, TRUST.meal);
  if (act !== 'dance' || leg.seen) sway(c, act, d.align);
  if (d.awe) sim.emit('awe', { god: c.god, x: c.x, z: c.z, amount: idiv(d.awe * (400 + idiv(c.grow * 3, 5)), 1000) });
  sim.emit('creatureDeed', { id: c.id, god: c.god, deed: act, target: leg.main, told: leg.ordered ? 1 : 0, x: c.x, z: c.z });
  if (d.need === 'food' && sim.nearest(c.x, c.z, VICE.greed.table, 'person', (p) => !p.door && sim.get(p.town)?.god === c.god)) soothe(c, 'greed', VICE.greed.shared);
  if (d.vice) { say(sim, c, act.slice(5), { flaum: 'worried', russ: 'happy' }); sim.emit('creatureVice', { id: c.id, god: c.god, vice: d.vice, deed: act, x: c.x, z: c.z }); } else if (act === 'eat.person') say(sim, c, 'eat', { flaum: 'worried', russ: 'against' }); else if (isMean(act)) say(sim, c, 'mean', { flaum: 'against', russ: 'happy' });
  const oops = practise(sim, c, act);
  stop(sim, c, C.pause + (c.role === 'free' ? idiv(C.dullPause * c.dull, 1000) : 0));
  if (!oops) return;
  Object.assign(c, { thought: `oops.${oops}`, anim: 'oops', until: c.until + PRACTICE.oops });
  say(sim, c, 'oops', { flaum: 'calm', russ: 'against' });
  sim.emit('creatureOops', { id: c.id, god: c.god, skill: oops, x: c.x, z: c.z });
}

function doStep(sim, c) {
  const b = doingOf(c);
  if (c.leg?.ordered && c.away > sim.tick) c.away = sim.tick + C.away;
  if (c.step === 0) {
    const e = c.target ? sim.get(c.target) : null, x = e?.x ?? c.leg.x, z = e?.z ?? c.leg.z;
    if (x !== c.x || z !== c.z) turn(c, heading(x - c.x, z - c.z));
    if (sim.tick >= c.until) startDeed(sim, c);
    return;
  }
  const e = c.target ? targetOf(sim, c) : null;
  // A sweep through a crowd ends as done when its target falls, anything else is broken off
  if (c.target && !e) { if (c.act === 'attack.army' && c.leg.n) finish(sim, c); else stop(sim, c, C.idle); return; }
  if (c.step === 1) { go(sim, c, e); return; }
  if (e && (e.x !== c.x || e.z !== c.z)) turn(c, heading(e.x - c.x, e.z - c.z));
  const t = c.leg.ticks - (c.until - sim.tick);
  if (!b.during?.(sim, c, e, t) && sim.tick < c.until) return;
  const next = b.act?.(sim, c, e) ?? null;
  if (c.act === 'duel') return; // the other one took up the challenge
  if (next) begin(sim, c, next); else finish(sim, c);
}

// ---------- faint ----------

function faint(sim, c) {
  if (c.angry > sim.tick && !handNear(sim, c, TRUST.there)) trust(c, -TRUST.alone); // beaten, and nobody was there
  stop(sim, c, 0);
  Object.assign(c, { act: 'faint', thought: 'faint', anim: 'faint', until: sim.tick + C.wakeAfter, order: null, last: null, hp: 0, grip: null, halted: null, tantrum: null });
  give(c, 'safe', -SAFE.beaten);
  sim.emit('creatureFaint', { id: c.id, god: c.god, x: c.x, z: c.z });
}
function wake(sim, c) {
  if (c.retired) retreat(sim, c);
  const town = townOf(sim, c.god);
  let at = c.bed;
  if (town) { at = { x: town.x, z: town.z }; for (const b of sim.all('building')) if (b.town === town.id && b.type === 'centre') { at = doorOf(b); break; } }
  sim.move(c, at.x, at.z);
  c.hp = idiv(maxHp(c), 2);
  c.weak = 1; c.angry = 0;
  c.needs.food = Math.max(c.needs.food, 400); c.needs.rest = Math.max(c.needs.rest, 500);
  stop(sim, c, C.pause, 'curious');
  sim.emit('creatureWake', { id: c.id, god: c.god, x: c.x, z: c.z });
}

/** Its god has lost the last town, or has one again: it leaves for a lonely place and keeps the peace. */
export function retire(sim, god, on = true) {
  const c = creatureOf(sim, god);
  if (!c || !!c.retired === on) return;
  Object.assign(c, { retired: on ? 1 : 0, order: null, leash: null, angry: 0 });
  if (!on) return;
  c.role = 'free';
  if (c.act === 'faint') return; // goes when it wakes
  if (c.act !== 'duel') { if (c.act) stop(sim, c, C.pause); }
  retreat(sim, c);
  sim.emit('creatureRetired', { id: c.id, god, x: c.x, z: c.z });
}
function retreat(sim, c) {
  const { step, far } = C.retire, towns = [...sim.all('town')];
  let best = { x: c.x, z: c.z }, most = -1;
  for (let r = step; r <= far; r += step) for (let a = 0; a < 4096; a += 256) {
    const x = c.x + idiv(isin(a) * r, TRIG), z = c.z + idiv(icos(a) * r, TRIG);
    if (!sim.terrain.inside(x, z) || !walkable(sim, x, z)) continue;
    let near = Infinity;
    for (const t of towns) near = Math.min(near, dist(x, z, t.x, t.z));
    if (near > most && reachable(sim, c.x, c.z, x, z)) { most = near; best = { x, z }; }
  }
  c.bed = best; c.away = 0;
  c.leash = { target: 0, x: best.x, z: best.z, r: C.leashRadius };
}

// ---------- gifts ----------

/** May something else take the place of the deed the hand has just stopped? */
const swapping = (sim, c) => !!c.halted && c.halted.until > sim.tick;
/** It has taken what was offered instead: the old deed loses, the new one gains. */
function swap(sim, c, deed) {
  const { deed: old } = c.halted;
  c.halted = null;
  if (old === deed) return;
  shift(c, old, C.swap.old, 'swapped'); shift(c, deed, C.swap.now, 'offered');
  if (deed === 'eat.food' || deed === 'eat.animal') vex(sim, c, 'greed', VICE.greed.treat);
  say(sim, c, 'swap', { flaum: 'happy', russ: 'against' });
  sim.emit('creatureSwap', { id: c.id, god: c.god, from: old, to: deed, x: c.x, z: c.z });
}
const mealOf = (e) => (e.kind === 'pile' ? 'eat.food' : e.kind === 'toy' ? 'play.toy' : `eat.${e.kind}`);
/** Two different things before it: it may choose, and that does a stubborn head good. @returns {[any, string]} */
function pick(sim, c, e, deed) {
  const other = sim.nearest(c.x, c.z, C.giftReach + radiusOf(c), undefined, (o) => o !== e && C.swap.takes.includes(o.kind) && (o.kind !== 'pile' || o.res === 'food') && mealOf(o) !== deed && leaning(c, mealOf(o)) > -100 && BEHAVIOUR[mealOf(o)].fits(sim, c, o) && allowed(sim, c, o));
  if (!other) return [e, deed];
  soothe(c, 'defiance', idiv(VICE.defiance.choice * AGES.choice[ageOf(c)], 1000));
  sim.emit('creatureChose', { id: c.id, god: c.god, x: c.x, z: c.z });
  const mine = 100 + leaning(c, deed), its = 100 + leaning(c, mealOf(other));
  return sim.rng.int(mine + its) < mine ? [e, deed] : [other, mealOf(other)];
}
/** Hungry, it eats what the hand of its god puts before it; toys it plays with. */
function gift(sim, c) {
  fetchToy(sim, c);
  if (c.order || c.leg?.ordered || c.act === 'sleep' || c.act.startsWith('eat.')) return;
  const h = sim.gods[c.god].hand, r = C.giftReach + radiusOf(c), near = (x, z) => dist2(x, z, c.x, c.z) <= r * r;
  let e = h.pouring && h.res === 'food' && near(h.x, h.z) ? sim.nearest(h.x, h.z, 4 * M, 'pile', (p) => p.res === 'food') : null;
  for (const v of sim.events) if (!e && v.type === 'setDown' && !v.shaken && v.god === c.god && near(v.x, v.z)) e = sim.get(v.id) ?? null;
  let deed = e && mealOf(e);
  // hungry, but a gentle one eats nobody: it says so, and what would do instead
  if (e?.kind === 'person' && spares(c) && c.needs.food < C.gift.person && !(c.refused > sim.tick)) { c.refused = sim.tick + C.shunTicks; sim.emit('creatureGentle', { id: c.id, god: c.god, x: c.x, z: c.z }); }
  const instead = swapping(sim, c) && C.swap.takes.includes(e?.kind);
  if (!e || (isDeadly(deed) && spares(c)) || !BEHAVIOUR[deed] || !(instead || e.kind === 'toy' || c.needs.food < C.gift[e.kind]) || leaning(c, deed) <= -100 || !BEHAVIOUR[deed].fits(sim, c, e) || !allowed(sim, c, e)) return;
  [e, deed] = pick(sim, c, e, deed);
  if (c.act) stop(sim, c, 0);
  plan(sim, c, { deed, target: e.id, x: e.x, z: e.z }, false);
  if (e.kind !== 'toy') c.leg.fed = 1;
  tend(sim, c);
  if (deed !== 'play.toy' && c.needs.food > VICE.greed.full) vex(sim, c, 'greed', VICE.greed.over);
  if (instead) swap(sim, c, deed);
}

/** A toy the hand has thrown: caught, if it comes close enough, or fetched once it lies still, and brought back. */
function fetchToy(sim, c) {
  const ball = c.fetch && sim.get(c.fetch.id), h = heightOf(c);
  if (ball?.fly && !c.act && !c.order && !c.grip && ball.y !== undefined && dist(ball.x, ball.z, c.x, c.z) < HEALTH.reach + radiusOf(c) && ball.y < Math.max(0, groundOf(sim, c.x, c.z)) + h + HEALTH.reach) {
    stopFlight(sim, ball);
    give(c, 'fun', HEALTH.caught);
    plan(sim, c, { deed: 'play.toy', target: ball.id, x: ball.x, z: ball.z }, false);
    sim.emit('caught', { id: ball.id, by: c.id, god: c.god, x: ball.x, z: ball.z });
    return;
  }
  for (const v of sim.events) {
    if (v.type === 'thrown' && v.god === c.god && !v.by && sim.get(v.id)?.kind === 'toy' && dist(v.x, v.z, c.x, c.z) < TOY.fetch) c.fetch = { id: v.id, x: v.x, z: v.z };
    if (v.type !== 'rest' || v.id !== c.fetch?.id) continue;
    const e = sim.get(v.id), { x, z } = c.fetch;
    if (!e || c.order || c.leg?.ordered || c.act === 'sleep' || leaning(c, 'play.toy') <= -100 || !allowed(sim, c, e) || !inCircle(sim, c, x, z) || !walkable(sim, x, z)) { c.fetch = null; continue; }
    if (c.act) stop(sim, c, 0);
    plan(sim, c, { deed: 'play.toy', target: e.id, x: e.x, z: e.z }, false);
    if (swapping(sim, c)) swap(sim, c, 'play.toy');
  }
}
/** Bought toys lie at the pen or the centre; lost ones come back. */
function bringToys(sim) {
  for (const { id: god, unlocked } of sim.gods) for (const toy in TOYS) {
    if (!unlocked.includes(`toy.${toy}`) || [...sim.all('toy')].some((t) => t.god === god && t.toy === toy)) continue;
    let home = null;
    for (const b of sim.all('building')) if (!b.site && (b.type === 'pen' || b.type === 'centre') && sim.get(b.town)?.god === god && (!home || (b.type === 'pen' && home.type !== 'pen'))) home = b;
    const at = home ? doorOf(home) : creatureOf(sim, god);
    if (!at) continue;
    const e = sim.add({ kind: 'toy', toy, god, x: onLand(at.x + (Object.keys(TOYS).indexOf(toy) - 1) * 1500), z: at.z, rot: sim.rng.int(4096) });
    sim.emit('toy', { id: e.id, toy, god, x: e.x, z: e.z });
  }
}

// ---------- in the hand of its god ----------

/** The hand closes around it: whatever it does ends at once. */
function hold(sim, c) {
  tend(sim, c);
  const l = lessonDeed(sim, c), { spent } = c, before = spent ? Math.min(C.hold.free, Math.max(0, spent.n - (sim.tick - spent.at))) : 0;
  stop(sim, c, 0, 'held');
  Object.assign(c, { order: null, last: null, thought: 'held', grip: { since: sim.tick - before } }); // letting go for a moment does not make it forget
  if (l && l.deed !== 'sleep') c.halted = { deed: l.deed, until: 0 };
  sim.emit('creatureHeld', { id: c.id, god: c.god, deed: c.halted?.deed ?? '', x: c.x, z: c.z });
}
function release(sim, c) {
  c.spent = { n: sim.tick - c.grip.since, at: sim.tick };
  if (c.halted) c.halted.until = sim.tick + C.swap.ticks;
  Object.assign(c, { grip: null, thought: '', anim: 'idle', until: sim.tick + C.pause });
}
/** For a few breaths it is a comfort, then a nuisance. */
function held(sim, c) {
  const n = sim.tick - c.grip.since;
  if (c.act === 'duel') { c.grip = null; return; } // somebody else has begun a fight
  if (n <= C.hold.free) give(c, 'safe', SAFE.held);
  if (n <= C.hold.free) { if (c.angry > sim.tick) c.angry = Math.max(sim.tick, c.angry - C.hold.calm); return; }
  c.thought = 'wriggle'; c.anim = 'wriggle';
  if (n % 10 === 0) { trust(c, -C.hold.cost); vex(sim, c, 'defiance', VICE.defiance.held); }
  if (n < C.hold.most) return;
  release(sim, c);
  say(sim, c, 'free', { flaum: 'worried', russ: 'against' });
  sim.emit('creatureFree', { id: c.id, god: c.god, x: c.x, z: c.z });
}

// ---------- every tick ----------

/** A creature from an older game: the leash has become its blanket, everything new begins as for anybody. */
function settle(sim, c) {
  for (const [k, v] of Object.entries(upbringing(sim, c.grow))) if (c[k] === undefined) c[k] = v;
  c.needs.safe ??= 1000;
  if (c.thought === 'sulk') c.thought = '';
  delete c.sore;
}

/** Remembers that the hand cares for others (creature/vices.js looks only once a second). */
function helpsOthers(sim, c) { for (const e of sim.events) if (e.god === c.god && !e.by && (e.type === 'stored' || e.type === 'miracle' || e.type === 'setDown')) c.others = sim.tick; }
/** Armed foes or a foreign creature close by */
const foeNear = (sim, c) => sim.nearest(c.x, c.z, CHARACTER.fear, undefined, (e) => (e.kind === 'person' && !!e.platoon && !e.door && hostile(sim, c.god, sim.get(e.platoon)?.god ?? -1)) || (e.kind === 'creature' && e !== c && e.act !== 'faint' && hostile(sim, c.god, e.god) && !isPeaceful(e)));
/** Gentle but strange to its god, it runs from foes, home if that is not where they are. @returns {boolean} */
function hide(sim, c) {
  if (natureOf(c) !== 'timid') return false;
  const foe = foeNear(sim, c);
  if (!foe) return false;
  const home = circle(sim, c) ?? c.bed, a = heading(c.x - foe.x, c.z - foe.z), away = [0, 700, -700].map((t) => ({ x: onLand(c.x + idiv(isin(a + t) * CHARACTER.run, TRIG)), z: onLand(c.z + idiv(icos(a + t) * CHARACTER.run, TRIG)) }));
  const to = [home, ...away].find((p) => dist(p.x, p.z, foe.x, foe.z) > CHARACTER.fear && sim.terrain.inside(p.x, p.z) && walkable(sim, p.x, p.z) && reachable(sim, c.x, c.z, p.x, p.z));
  if (!to) return false;
  c.away = sim.tick + C.away;
  plan(sim, c, { deed: 'go', x: to.x, z: to.z }, true);
  c.thought = 'hide';
  sim.emit('creatureHides', { id: c.id, god: c.god, x: c.x, z: c.z });
  return true;
}

/** Fire, a lost fight and a long way from home take its courage, time and comfort bring it back. */
function feelSafe(sim, c) {
  const home = blanket(sim, c), fire = sim.count('fire') && sim.nearest(c.x, c.z, SAFE.burns, 'fire');
  give(c, 'safe', fire ? -SAFE.fire : home && dist(c.x, c.z, home.x, home.z) > home.r + SAFE.far ? -SAFE.homesick : SAFE.back);
  if (c.tantrum || c.frantic || c.act === 'duel' || c.act === 'sleep' || c.grip || Math.max(c.needs.food, c.needs.rest) >= TANTRUM.low) return;
  const day = idiv(sim.tick, DAY);
  if (c.raged === day) return;
  if (c.act) stop(sim, c, 0);
  Object.assign(c, { raged: day, order: null, tantrum: { until: sim.tick + TANTRUM.ticks, calm: 0 } });
  sim.emit('creatureTantrum', { id: c.id, god: c.god, x: c.x, z: c.z });
}
/** Overtired and hungry: it stamps and roars until it is held or stroked, or has worn itself out; then it wants to sleep. @returns {boolean} still at it */
function temper(sim, c) {
  const t = c.tantrum, soothed = t.calm >= TANTRUM.calm;
  if (c.grip) t.calm++;
  if (soothed || sim.tick >= t.until) {
    c.tantrum = null; c.grip = null;
    if (soothed) trust(c, TANTRUM.trust); else vex(sim, c, 'defiance', TANTRUM.alone);
    sim.emit('creatureTemper', { id: c.id, god: c.god, soothed: soothed ? 1 : 0, x: c.x, z: c.z });
    const bed = placeFor(sim, c, 'sleep') ?? {};
    plan(sim, c, { deed: 'sleep', target: 0, x: bed.x ?? c.x, z: bed.z ?? c.z }, false);
    return true;
  }
  c.order = null; c.thought = 'tantrum'; c.anim = c.grip ? 'held' : (t.until - sim.tick) % 40 < 20 ? 'defy' : 'roar';
  if (!c.grip && sim.tick % 20 === 0) for (const p of sim.near(c.x, c.z, TANTRUM.r, 'person')) flee(sim, p, c.x, c.z);
  return true;
}
/** Afraid: to the hand if that is close, else home, and there it sits. @returns {boolean} */
function cower(sim, c) {
  if (c.needs.safe >= SAFE.low || c.align >= CHARACTER.pure) return false;
  const h = sim.gods[c.god].hand, at = blanket(sim, c) ?? c.bed, to = dist(h.x, h.z, c.x, c.z) < SAFE.hand && walkable(sim, h.x, h.z) ? h : at;
  if (dist(to.x, to.z, c.x, c.z) > 6 * M && !(c.shied > sim.tick) && reachable(sim, c.x, c.z, to.x, to.z)) {
    c.shied = sim.tick + C.shunTicks; // not again and again to a place it cannot reach
    plan(sim, c, { deed: 'go', x: to.x, z: to.z }, true);
  } else { c.anim = 'cower'; c.until = sim.tick + SAFE.sit; give(c, 'safe', SAFE.back * 4); }
  c.thought = 'afraid';
  return true;
}

/** Beside itself: a purely good one stands before its people and roars until the foes let their weapons fall; the others strike whoever is armed. No order reaches it. */
function rave(sim, c) {
  const f = c.frantic, wild = f.kind === 'wild';
  c.order = null; c.thought = wild ? 'frantic' : 'shield';
  if (c.act && !/^attack\.(army|creature)$/.test(c.act)) { stop(sim, c, 0); c.thought = wild ? 'frantic' : 'shield'; }
  if (wild) {
    if (c.act) { doStep(sim, c); if (c.act) c.thought = 'frantic'; return; }
    const e = sim.nearest(c.x, c.z, DESPAIR.sight, undefined, (o) => BEHAVIOUR['attack.army'].fits(sim, c, o) || (o.kind === 'creature' && BEHAVIOUR['attack.creature'].fits(sim, c, o)));
    if (!e) { c.anim = 'frantic'; return; }
    plan(sim, c, { deed: e.kind === 'creature' ? 'attack.creature' : 'attack.army', target: e.id, x: e.x, z: e.z }, false);
    c.until = sim.tick; c.leg.ordered = 1; c.thought = 'frantic';
    return;
  }
  if (c.act) { stop(sim, c, 0); c.thought = 'shield'; }
  const foe = sim.nearest(c.x, c.z, DESPAIR.sight, 'person', (p) => BEHAVIOUR['attack.army'].fits(sim, c, p)), mine = foe && sim.nearest(foe.x, foe.z, DESPAIR.sight, 'person', (p) => !p.platoon && !p.door && sim.get(p.town)?.god === c.god);
  if (foe) turn(c, heading(foe.x - c.x, foe.z - c.z), 400);
  // between the two, as far as it can get in time
  if (mine) {
    const x = idiv(foe.x + mine.x, 2), z = idiv(foe.z + mine.z, 2);
    if (dist(x, z, c.x, c.z) > 4 * M) { if (!c.path && sim.tick % 5 === 0) { c.turns = 0; walkTo(sim, c, x, z, { near: 2 * M }); } if (c.path) { c.anim = 'run'; stride(sim, c, idiv(bySize(c, C.speed) * 3, 2)); } } else c.path = null;
  }
  if (!c.path) c.anim = 'shield';
  if ((f.until - sim.tick) % DESPAIR.roar.every === 0) { c.anim = 'roar'; roar(sim, c); if (c.hp <= 0) { calmDown(sim, c); faint(sim, c); } }
}

/** Starving on its blanket, with nothing there that it may eat (foreign stores are not its own): it goes where there is something, most often home, and comes
 *  back when it is full. Only from a blanket: whom the story ties to a place stays there. @returns {boolean} */
function forage(sim, c) {
  if (!c.leash?.laid) return false;
  if (c.away > sim.tick) return false;
  c.foraging = 0;
  // an order goes first: as long as its god keeps telling it what to do, it holds out
  if (c.needs.food >= C.starving || (c.told && sim.tick - c.told.at < C.away)) return false;
  const meal = () => ['eat.food', 'eat.animal'].filter((d) => leaning(c, d) > -100).map((d) => ({ deed: d, at: placeFor(sim, c, d) })).find((m) => m.at);
  if (meal()) return false; // it finds that by itself
  c.away = sim.tick + C.forage;
  const m = meal(), e = m && sim.get(m.at.target);
  if (!e) { c.away = 0; return false; }
  c.foraging = 1;
  plan(sim, c, { deed: m.deed, target: e.id, x: e.x, z: e.z }, false);
  return true;
}

/** Its god has opened its window: it waits a little and looks up, so that it can be stroked. Orders, hunger, fear and foes go first, and what it is just doing is
 *  brought to an end. @returns {boolean} it stands and looks */
function lookUp(sim, c) {
  const l = c.look;
  if (sim.tick >= l.until || c.order || c.foraging || c.needs.food < C.look.food || c.needs.safe < SAFE.low || ((!l.on || sim.tick % 10 === 0) && foeNear(sim, c))) { c.look = null; return false; }
  if (c.act ? c.step === 2 || c.leg?.ordered || !C.look.from.includes(c.act) : c.thought && c.until > sim.tick) return false;
  if (!l.on) { l.on = 1; l.until = sim.tick + C.look.ticks; }
  if (c.act) stop(sim, c, 0);
  if (c.until <= sim.tick) { c.anim = 'idle'; c.until = sim.tick + 1; }
  turn(c, heading(l.x - c.x, l.z - c.z));
  return true;
}

/** What it has watched the hand do often enough. */
function tryOut(sim, c) {
  const deed = c.copy, at = deed && ready(sim, c, deed) ? placeFor(sim, c, deed) : null;
  c.copy = '';
  if (!at) return null;
  const e = at.target ? sim.get(at.target) : null;
  say(sim, c, 'copy', isMean(deed) ? { flaum: 'worried', russ: 'happy' } : { flaum: 'happy', russ: 'against' });
  sim.emit('creatureCopy', { id: c.id, god: c.god, deed, x: c.x, z: c.z });
  return { deed, target: at.target ?? 0, x: e?.x ?? at.x ?? c.x, z: e?.z ?? at.z ?? c.z };
}

function mindBody(sim, c) {
  if (c.vices === undefined || c.despair === undefined || c.needs.safe === undefined) settle(sim, c);
  live(sim, c);
  if (c.act === 'faint') { if (sim.tick >= c.until) wake(sim, c); return; }
  if (c.hp <= 0) { faint(sim, c); return; }
  if (c.halted?.until && c.halted.until <= sim.tick) c.halted = null;
  if (sim.events.length) watch(sim, c);
  if (sim.tick % 10 === 0) { const part = (n) => perDay(sim, n, 10); fade(c, part); brood(sim, c, part); feelSafe(sim, c); }
  if (sim.events.length) helpsOthers(sim, c);
  if (c.tantrum && temper(sim, c)) return;
  if (c.grip) { held(sim, c); return; }
  if (c.act === 'duel') return;
  if (c.frantic) { rave(sim, c); return; }
  gift(sim, c);
  if (c.look && lookUp(sim, c)) return;
  if (c.act) { doStep(sim, c); if (c.holds) carryAlong(sim, c); return; }
  if (c.order) { const o = c.order; c.order = null; if (!o.target || sim.get(o.target)) { plan(sim, c, o, true); return; } }
  if (sim.tick < c.until) return;
  c.thought = '';
  if (hide(sim, c) || cower(sim, c)) return;
  if (c.foraging && c.needs.food >= C.appetite) { c.foraging = 0; c.away = 0; } // full: back to its blanket
  const o = circle(sim, c);
  if (o && !inCircle(sim, c, c.x, c.z, M)) { plan(sim, c, { deed: 'go', x: o.x, z: o.z }, true); return; }
  // After it was beside itself it needs quiet, and people keep away from it for a while
  if (c.numb > sim.tick && c.after === 'wild') {
    if (sim.tick % 20 === 0) for (const p of sim.near(c.x, c.z, DESPAIR.shy, 'person')) flee(sim, p, c.x, c.z);
    if (c.needs.food > 300 && !isNight(sim)) { c.anim = 'sit'; c.until = sim.tick + 20; c.thought = 'numb'; return; }
  }
  // A dulled will often just stares ahead
  if (c.role === 'free' && c.dull && c.needs.food > 300 && !isNight(sim) && sim.rng.int(1000) < idiv(C.dullIdle * c.dull, 1000)) { c.anim = 'sit'; c.until = sim.tick + 60; return; }
  if (forage(sim, c)) return;
  // Forgotten, it looks around for the hand now and then
  if (isLonely(sim, c) && (c.sighed ?? 0) <= sim.tick) { c.sighed = sim.tick + VICE.envy.sigh; c.anim = 'envy'; c.thought = 'lonely'; c.until = sim.tick + VICE.envy.sighs; return; }
  const next = tryOut(sim, c) ?? choose(sim, c);
  if (next) plan(sim, c, next, false); else { c.until = sim.tick + C.idle; c.anim = 'idle'; }
}

// ---------- commands ----------

const whole = (...v) => v.every((n) => Number.isSafeInteger(n));
/** Command for the creature of the god; with awake it must not lie unconscious. */
const command = (check, run, awake = false, deaf = false) => ({
  check(sim, cmd) {
    const c = creatureOf(sim, cmd.god);
    if (!c) return 'err.creature.none';
    if (awake && c.act === 'faint') return 'err.creature.faint';
    if (deaf && (c.frantic || c.tantrum)) return c.frantic ? 'err.creature.frantic' : 'err.creature.tantrum';
    return check(sim, cmd, c) ?? null;
  },
  run: (sim, cmd) => run(sim, cmd, creatureOf(sim, cmd.god)),
});
/** No! Told to go somewhere, it now and then goes the other way. */
function refuse(sim, c, { deed, x, z }) {
  const to = deed === 'go' && sim.rng.int(2) ? { x: onLand(2 * c.x - x), z: onLand(2 * c.z - z) } : null;
  stop(sim, c, 40, 'defy');
  if (to && !sim.terrain.isWater(to.x, to.z) && walkable(sim, to.x, to.z)) { c.away = sim.tick + C.away; plan(sim, c, { deed: 'go', ...to }, true); }
  c.thought = 'no';
  say(sim, c, 'no', { flaum: 'calm', russ: 'happy' });
  sim.emit('creatureNo', { id: c.id, god: c.god, x: c.x, z: c.z });
}
/** New wish of the player. @param {number} [edge] half the size of a building */
function obey(sim, c, order, edge = 0) {
  if (c.fight && c.fight.foe === order.target) return; // it is at it already
  if (order.call) tend(sim, c);
  if (!sim.gods[c.god]?.rival && !isFight(order.deed)) {
    ordered(sim, c);
    if (refuses(sim, c)) { refuse(sim, c, order); return; }
  }
  if (c.act) stop(sim, c, 0);
  c.order = order; c.foraging = 0;
  const l = blanket(sim, c); // the blanket holds nobody: it goes, and comes home later
  c.away = l && dist2(order.x, order.z, l.x, l.z) > (l.r + edge) * (l.r + edge) ? sim.tick + C.away : 0;
  c.told = { x: order.x, z: order.z, at: sim.tick }; // the last word of its god, for the story
}

export default {
  id: 'creature',
  commands: {
    stroke: command(
      (sim, { amount }) => (whole(amount) && amount > 0 && amount <= 100 ? null : 'err.creature.value'),
      (sim, { amount }, c) => {
        const n = learn(sim, c, amount);
        if (n) comforted(sim, c, n);
        if (n && !c.frantic && !c.tantrum && !c.act && !c.grip) { c.anim = 'happy'; c.until = Math.max(c.until, sim.tick + 20); }
      }, true),
    /** The hand closes around it, or lets go { on } */
    creatureHold: command(() => null, (sim, { on }, c) => { if (!on) { if (c.grip) release(sim, c); } else if (!c.grip) hold(sim, c); }, true),
    /** A quick swipe: come on, play with me! It teaches nothing and does not hurt */
    creatureNudge: command(() => null, (sim, _, c) => {
      if (c.act === 'sleep' || c.nudged > sim.tick) return;
      c.nudged = sim.tick + C.nudge.rest;
      tend(sim, c);
      give(c, 'fun', C.nudge.fun);
      const h = sim.gods[c.god].hand;
      if (!c.act && !c.grip && !c.frantic && !c.tantrum) { plan(sim, c, { deed: 'tussle', x: h.x, z: h.z }, false); c.until = sim.tick + 3; }
      sim.emit('creatureNudged', { id: c.id, god: c.god, x: c.x, z: c.z });
    }, true),
    /** Its window has been opened, its god looks from there { x, z }: no order, and it teaches nothing */
    creatureLook: command((sim, { x, z }) => (whole(x, z) ? null : 'err.number'), (sim, { x, z }, c) => { c.look = { x, z, until: sim.tick + C.look.wait }; }, true, true),
    /** Come to the hand { x, z } */
    creatureCall: command(
      (sim, { x, z }) => (!whole(x, z) ? 'err.number' : !sim.terrain.inside(x, z) || sim.terrain.isWater(x, z) ? 'err.creature.place' : null),
      (sim, { x, z }, c) => obey(sim, c, { deed: 'go', target: 0, x: onLand(x), z: onLand(z), call: 1 }), true, true),
    /** An agreement { deed, on }: from now on it leaves that alone, as far as it trusts its god */
    creatureDeal: command(
      (sim, { deed, on }, c) => (!knows(c, deed) || !DEALS.deeds.includes(deed) ? 'err.creature.deed' : on && !c.deals.includes(deed) && c.deals.length >= DEALS.most ? 'err.creature.deals' : null),
      (sim, { deed, on }, c) => {
        c.deals = [...c.deals.filter((d) => d !== deed), ...(on ? [deed] : [])];
        if (on && c.act === deed && !c.leg.ordered) stop(sim, c, C.idle);
      }),
    /** Who sits with it { who: '' | 'flaum' | 'russ' | 'both' } */
    creatureHelper: command((sim, { who }) => (['', 'flaum', 'russ', 'both'].includes(who) ? null : 'err.creature.helper'), (sim, { who }, c) => { c.helper = who; }),
    creatureRole: command(
      (sim, { role }) => (C.roles.includes(role) ? null : 'err.creature.role'),
      (sim, { role }, c) => { c.role = role; if (c.act && !['faint', 'sleep', 'go', 'duel'].includes(c.act) && !c.leg.ordered) stop(sim, c, C.idle); }),
    creatureLeash: command(
      (sim, cmd) => {
        if (cmd.off) return null;
        if (cmd.target !== undefined) return sim.get(cmd.target)?.kind === 'building' ? null : 'err.creature.target';
        if (!whole(cmd.x, cmd.z)) return 'err.number';
        return sim.terrain.inside(cmd.x, cmd.z) && walkable(sim, cmd.x, cmd.z) ? null : 'err.creature.place';
      },
      (sim, cmd, c) => {
        const e = cmd.target !== undefined ? sim.get(cmd.target) : null;
        c.leash = cmd.off ? null : { target: e?.id ?? 0, x: e?.x ?? cmd.x, z: e?.z ?? cmd.z, r: C.leashRadius, laid: 1 };
        c.order = null; c.away = 0; c.foraging = 0;
        if (c.act && c.act !== 'faint' && c.act !== 'duel' && c.leash) stop(sim, c, 5);
      }),
    creatureGo: command(
      (sim, { x, z }) => (!whole(x, z) ? 'err.number' : !sim.terrain.inside(x, z) || sim.terrain.isWater(x, z) ? 'err.creature.place' : null),
      (sim, { x, z }, c) => obey(sim, c, { deed: 'go', target: 0, x: onLand(x), z: onLand(z) }), true, true),
    creatureUse: command(
      (sim, { target, deed }, c) => {
        const e = sim.get(target);
        if (!e || e === c || e.heldBy !== undefined || e.fly) return 'err.creature.target';
        if (isPeaceful(c) && (deed ? isFight(deed) : !useOf(sim, c, e))) return 'err.creature.weak';
        if (deed !== undefined && isDeadly(deed) && spares(c)) return 'err.creature.gentle';
        if (deed !== undefined && (!knows(c, deed) || !BEHAVIOUR[deed].fits || !ready(sim, c, deed))) return 'err.creature.deed';
        return (deed !== undefined ? BEHAVIOUR[deed].fits(sim, c, e) : useOf(sim, c, e)) ? null : 'err.creature.target';
      },
      (sim, { target, deed }, c) => { const e = sim.get(target); obey(sim, c, { deed: deed ?? useOf(sim, c, e), target, x: e.x, z: e.z }, e.w ? idiv(Math.max(e.w, e.d), 2) : 0); }, true, true),
  },
  tick(sim) {
    if (sim.tick % TOY.every === 0) bringToys(sim);
    for (const c of sim.all('creature')) { mindBody(sim, c); makeWay(sim, c); }
  },
};
