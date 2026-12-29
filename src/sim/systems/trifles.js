// Small hidden things on the map: nobody announces them, one touch settles them, nobody can lose.
// The rows k1, k2 … of a land say when one is found (goals/rows.js); here is what the extras do who play in them.
// An extra is a person or animal with `extra`. It belongs to no town, is never hungry, afraid or tired, and draws no chances from the
// land, so a land runs the same with it and without it: { act, at: [[x, z], …] places, i: the next one, until }
//   hide    crouches behind something          doze   sleeps standing          freeze   shivers, arms around the chest
//   seek   goes from place to place and looks around
//   quarrel  scolds somebody before it   scold   shakes a finger at the sky   paint   stands before an easel
//   wave   waves again and again   stroll   walks on and on, straight from place to place
//   go     walks to its first place, turns to the second one and does there what `then` says
//   romp    runs from place to place, then sits down together with the others          stand, sit

import { PEOPLE as P, YEAR } from '../data/people.js';
import { TRIFLES as K } from '../data/trifles.js';
import { DAY, M, TRIG, TURN, dist, heading, icos, idiv, isin } from '../fixed.js';
import { walk, walkTo } from '../nav.js';
import { addPerson, face, isFree } from '../town.js';
import { ANIMALS, HERD } from '../data/animals.js';
import { heightOf } from './creature/body.js';

/** Whatever happens inside leaves the chances of the land as they were, and what is made there has numbers of its own: everything else keeps the
 *  number, and with it the moment at which it thinks, that it would have without the hidden things. */
export function apart(sim, run) {
  const chances = sim.rng.getState(), { goals } = sim.sys, next = sim.nextId;
  if (next >= K.firstId) return run(); // within another one
  sim.nextId = goals.extraId ?? K.firstId;
  try { return run(); } finally { goals.extraId = sim.nextId; sim.nextId = next; sim.rng.setState(chances); }
}
const find = (sim, kind, key) => { for (const e of sim.all(kind)) if (e.named === key) return e; return null; };

/** A person who plays a part here; there is only one of each. @param {string} key @param {{ x: number, z: number }} at @param {{ age: number, sex?: number }} o @returns {any} */
export function addExtra(sim, key, { x, z }, { age, sex = 0 }) {
  return find(sim, 'person', key) ?? apart(sim, () => addPerson(sim, { id: 0 }, x, z, { days: idiv(age * YEAR, DAY), sex, named: key, extra: { act: 'stand', at: [], i: 0, until: 0 } }));
}
/** @param {any} p extra @param {string} act @param {[number, number][]} [at] without any: a few steps around where it is */
export function tell(sim, p, act, at = []) {
  if (!at.length && !(act in STILL)) at = [[0, 5], [5, 1], [1, -5], [-5, -1]].map(([x, z]) => [p.x + x * M, p.z + z * M]);
  if (isFree(p) && (act in STILL) && at.length > 1) face(p, ...at[1]);
  p.extra = { act, at, i: 0, until: act === 'romp' ? sim.tick + K.romp : 0 };
  if (isFree(p)) pose(sim, p);
}

/** Stays where it is and looks towards the second place */
const STILL = { hide: 1, stand: 1, sit: 1, doze: 1, freeze: 1, quarrel: 1, scold: 1, paint: 1, wave: 1 };
const POSE = { hide: ['hide', 'stand'], doze: ['doze', 'stand'], freeze: ['freeze', 'stand'], sit: ['sit', 'stand'], stand: ['idle', 'stand'], go: ['idle', 'stand'], quarrel: ['quarrel', 'stand'], scold: ['scold', 'stand'], paint: ['paint', 'stand'], wave: ['wave', 'stand'], stroll: ['idle', 'stand'], seek: ['search', 'stand'], romp: ['play', 'cheer'] };
function pose(sim, p) { const [act, anim] = POSE[p.extra.act]; Object.assign(p, { act, anim, step: 1, path: null, until: sim.tick + K.pause[p.extra.act] }); }

/** Every tick instead of the day of a citizen. */
export function perform(sim, p) {
  const x = p.extra;
  // Set down by the hand, or back on the feet after a fall
  if (p.act === 'held') {
    if (p.on) p.on = p.wall = 0; // taken from a wall (lands/highfjell)
    if (x.act === 'hide') x.act = 'stand'; else if (x.act !== 'go' && !(x.act in STILL)) tell(sim, p, x.act === 'stroll' ? 'stroll' : 'seek');
    pose(sim, p);
  }
  if (p.act === 'down') { if (sim.tick >= p.until) pose(sim, p); return; }
  if (p.path) {
    if (walk(sim, p, idiv(P.play * P.slow, 1000)) !== 'moving') pose(sim, p);
    return;
  }
  if (sim.tick < p.until || !x.at.length || x.act in STILL) return;
  if (x.act === 'go') {
    // Whoever cannot get there does it where he stands
    if (dist(p.x, p.z, ...x.at[0]) <= K.there || x.i++ >= K.tries || !walkTo(sim, p, ...x.at[0]) || !p.path) { tell(sim, p, x.then, [[p.x, p.z], ...x.at.slice(1)]); return; }
    p.anim = 'walk'; p.step = 0;
    return;
  }
  const [tx, tz] = x.at[x.i];
  if (x.act === 'romp' && sim.tick >= x.until) { x.act = 'sit'; pose(sim, p); return; }
  x.i = (x.i + 1) % x.at.length;
  if (walkTo(sim, p, tx, tz) && p.path) { p.act = x.act === 'romp' ? 'play' : x.act === 'stroll' ? 'idle' : 'search'; p.anim = 'walk'; p.step = 0; } else p.until = sim.tick + K.pause.stand;
}

// ---------- animals on a roof ----------

/** Put an animal on top of something, so many mm above the ground at that place. It stays there until the hand takes it. */
export function perch(sim, a, x, z, high) {
  sim.move(a, x, z);
  Object.assign(a, { y: sim.terrain.heightAt(x, z) + high, act: 'graze', anim: high ? 'stand' : 'eat', path: null });
}
export function addSheep(sim, x, z) {
  return apart(sim, () => sim.add({ kind: 'animal', species: 'sheep', x, z, rot: idiv(TURN, 8), sex: 0, born: sim.tick - HERD.adultAt - 1, hp: ANIMALS.sheep.hp, home: [x, z], act: 'graze', anim: 'stand', until: 0, path: null }));
}
/** Is it up there? (what flies has a height as well) */
export const isPerched = (a) => a.y !== undefined && isFree(a);

// ---------- a snowball on a slope ----------

/** From now on it rolls to this place and grows on the way. e.roll = { x, z, way, speed } */
export function setRolling(sim, e, x, z) { delete e.y; e.roll = { x, z, way: 0, speed: K.snow.start }; }
/** Every tick (systems/relics.js). It has manners: it stops before whoever stands there. */
export function rollOn(sim, e) {
  const r = e.roll, d = dist(e.x, e.z, r.x, r.z), step = Math.min(r.speed, d - K.snow.stop);
  if (step <= 0) { delete e.roll; return; }
  sim.move(e, e.x + idiv((r.x - e.x) * step, d), e.z + idiv((r.z - e.z) * step, d));
  r.way += step; r.speed = Math.min(K.snow.top, r.speed + K.snow.gain);
  e.stage = Math.min(K.snow.most, idiv(r.way, K.snow.grow));
}

// ---------- a boat on somebody's head ----------

/** Every tick (systems/relics.js): what lies on a head goes along with it, until the hand takes one of them. e.on: person or creature */
export function ride(sim, e) {
  const p = sim.get(e.on);
  if (!p || !isFree(p) || !isFree(e) || p.act === 'down') { delete e.on; if (isFree(e)) delete e.y; return; }
  // A creature has it in its mouth; e.back: slung across the back of somebody, so many mm above the ground
  const beast = p.kind === 'creature', out = beast ? idiv(heightOf(p) * 2, 5) : e.back ? -260 : 0;
  sim.move(e, p.x + idiv(isin(p.rot) * out, TRIG), p.z + idiv(icos(p.rot) * out, TRIG));
  e.y = sim.terrain.heightAt(p.x, p.z) + (beast ? idiv(heightOf(p) * 3, 5) : e.back ?? K.load); e.rot = p.rot;
}

// ---------- boats with people in them ----------

/** From now on it follows this course: e.sail = { at: [[x, z], …], i, speed }. As long as it does, and while it is moored (e.moored), no hand takes it. */
export function setSail(e, at, speed) { delete e.y; delete e.sink; e.sail = { at, i: 0, speed }; }
/** e.crew: who sits in it; e.freight: a thing that stands on its middle bench; e.hail: until this tick those who sit there wave */
export function embark(sim, e, crew) { e.crew = crew.map((p) => p.id); seat(sim, e); }
/** Everybody gets off around a place. */
export function disembark(sim, e, x, z) {
  (e.crew ?? []).forEach((id, i) => {
    const p = sim.get(id);
    if (!p || !isFree(p)) return;
    delete p.y;
    sim.move(p, x + (i % 3 - 1) * 1300, z + idiv(i, 3) * 1300);
    if (p.extra) tell(sim, p, 'stand', [[p.x, p.z]]); else Object.assign(p, { act: 'wait', anim: 'stand', path: null, until: sim.tick + 10 });
  });
  delete e.crew;
}
function seat(sim, e) {
  const deck = Math.max(0, sim.terrain.heightAt(e.x, e.z)) + K.boat.deck, s = isin(e.rot), c = icos(e.rot);
  e.crew = e.crew.filter((id) => { const p = sim.get(id); if (p && isFree(p) && p.act !== 'down') return true; if (p) delete p.y; return false; });
  e.crew.forEach((id, i) => {
    const p = sim.get(id), [side, along] = K.boat.seats[i % K.boat.seats.length];
    sim.move(p, e.x + idiv(side * c + along * s, TRIG), e.z + idiv(along * c - side * s, TRIG));
    Object.assign(p, { y: deck, rot: e.rot, path: null, act: sim.tick < (e.hail ?? 0) ? 'wave' : 'sit', anim: 'stand', step: 1, until: sim.tick + 20 });
    if (p.extra) Object.assign(p.extra, { act: 'sit', at: [], until: 0 });
  });
}
/** What stands on the bench goes along with the boat. */
function stow(sim, e) {
  const o = sim.get(e.freight), [, along] = K.boat.seats[3];
  if (!o || !isFree(o)) { delete e.freight; return; }
  sim.move(o, e.x + idiv(along * isin(e.rot), TRIG), e.z + idiv(along * icos(e.rot), TRIG));
  Object.assign(o, { y: Math.max(0, sim.terrain.heightAt(e.x, e.z)) + K.boat.bench, rot: (e.rot + idiv(TURN, 4)) % TURN });
}
/** Every tick (systems/relics.js): a cart that somebody pulls stays behind them, until the hand takes one of them. e.tow: person, e.shaft: so far behind them, less than nothing: before them (mm) */
export function follow(sim, e) {
  const p = sim.get(e.tow);
  if (!p || !isFree(p) || !isFree(e) || p.act === 'down') { delete e.tow; return; }
  const far = e.shaft ?? K.boat.shaft;
  sim.move(e, p.x - idiv(isin(p.rot) * far, TRIG), p.z - idiv(icos(p.rot) * far, TRIG));
  e.rot = p.rot;
}
/** Every tick (systems/relics.js) */
export function float(sim, e) {
  const l = e.sail;
  if (l) {
    const [x, z] = l.at[l.i], d = dist(e.x, e.z, x, z);
    if (d > 0) { const want = heading(x - e.x, z - e.z), turn = ((want - e.rot + TURN + idiv(TURN, 2)) % TURN) - idiv(TURN, 2); e.rot = (e.rot + Math.max(-K.boat.turn, Math.min(K.boat.turn, turn)) + TURN) % TURN; }
    if (d <= l.speed) { sim.move(e, x, z); if (++l.i >= l.at.length) { delete e.sail; e.home = [x, z]; } } else sim.move(e, e.x + idiv((x - e.x) * l.speed, d), e.z + idiv((z - e.z) * l.speed, d));
  }
  if (e.crew) seat(sim, e);
  if (e.freight) stow(sim, e);
}

// ---------- flat stones on each other ----------

/** The stones that lie on each other at this place, from below. Those on the ground have a height as well, the hand and a fall take it away. */
export const piled = (sim, x, z) => [...sim.near(x, z, 1000, 'relic')].filter((e) => e.y !== undefined && isFree(e) && !e.fly).sort((a, b) => a.y - b.y);
export function pileUp(sim, e, x, z, i) {
  const [dx, dz] = K.pile.aside[i % K.pile.aside.length];
  sim.move(e, x + dx, z + dz);
  e.y = sim.terrain.heightAt(x, z) + i * K.pile.high;
}

// ---------- the book ----------

/** What a god has found so far, in the order of the book: 1 the kind way, 2 the mean one, 0 not yet. @returns {{ land: string, id: string, way: number }[]} */
export const foundBy = (god) => K.list.map(([land, id]) => ({ land, id, way: god?.flags?.[`trifle.${land}.${id}`] ?? 0 }));
/** Whoever has all of them has a creature with a crown (render/views/creatures.js) */
export const crowned = (god) => !!god?.flags && foundBy(god).every((t) => t.way);
