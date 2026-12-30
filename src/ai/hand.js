// The hand of a computer god: errands made of small steps, at the speed of a human hand and with a rest after each of them.
// Saved: s.hand = { q: steps, i, wait, busy: 1 }. Steps (plain JSON):
//   { go: [x, z] } move there · { to: id } follow a thing · { do: command } send · { held: id } does it hold it now?
//   { put: [x, z] } let go gently (beyond the border with a toss) · { hurl: [x, z] } throw so that it comes down there
//   { cast: [x, z], throwOnly } the prepared miracle: poured here, thrown when the place lies outside · { wait: ticks } · { wall: id } to the wall of a building

import { RIVAL as R } from '../sim/data/rival.js';
import { PHYSICS } from '../sim/data/hand.js';
import { M, clamp, dist, idiv, rotate, toward } from '../sim/fixed.js';
import { inInfluence } from '../sim/systems/influence.js';
import { groundOf, onLand } from '../sim/systems/physics.js';
import { edgeDist } from '../sim/work/shape.js';
import { isFree } from '../sim/town.js';

export const newHand = () => ({ q: [], i: 0, wait: 0 });
export const idleHand = (s) => !s.hand.q.length && s.hand.wait <= 0;
/** Give the hand an errand. */
export function errand(s, steps) { s.hand = { q: steps, i: 0, wait: 0 }; return true; }

/** At the wall of a building, where things are taken in. */
export function wallOf(b) {
  const o = rotate(0, idiv(b.d, 2) + M, b.rot);
  return { x: b.x + o.x, z: b.z + o.z };
}
/** Take a thing and set it down somewhere. */
export const carry = (e, x, z) => [{ to: e.id }, { do: { type: 'grab', target: e.id } }, { held: e.id }, { go: [x, z] }, { put: [x, z] }];
export const throwAt = (e, from, x, z) => [{ to: e.id }, { do: { type: 'grab', target: e.id } }, { held: e.id }, { go: [from.x, from.z] }, { hurl: [x, z] }];
/** Cast a miracle on a place inside the border, or across it from the point `from`. */
export const conjure = (key, from, x, z, throwOnly = false) => [{ go: [from.x, from.z] }, { do: { type: 'prepare', miracle: key } }, { wait: 6 }, { cast: [x, z], throwOnly }, { wait: 20 }];

/** Last point of the own land on the way from the town towards a place. */
export function borderTowards(sim, god, town, x, z) {
  const all = dist(town.x, town.z, x, z), to = { x, z };
  let best = { x: town.x, z: town.z };
  for (let d = 0; d <= all; d += 4 * M) { const p = toward(town, to, d); if (inInfluence(sim, god, p.x, p.z)) best = p; }
  return best;
}
/** Longest throw, mm */
export const REACH = 145 * M;

/** Speed of a throw from here to there; the flattest arc that needs no more than the hand can give. */
function arc(sim, x0, z0, x, z) {
  const d = dist(x0, z0, x, z), y = Math.max(0, groundOf(sim, x0, z0)) + 5 * M, drop = Math.max(0, groundOf(sim, x, z)) - y, t = clamp(idiv(d, 2700), 12, 60);
  return { x: x0, y, z: z0, vx: idiv(x - x0, t) + 0, vz: idiv(z - z0, t) + 0, vy: idiv(drop, t) + idiv(PHYSICS.gravity * t, 2) };
}

/** How fast the hand is; free play has a pace of its own, the lands keep theirs. */
export const paceOf = (sim) => (sim.def.free ? R.free : R);

/** Something has come in between: empty the hand and stop. */
function abandon(sim, god, s, send) {
  const h = sim.gods[god].hand;
  if (h.holds) { const y = Math.max(0, groundOf(sim, h.x, h.z)) + 300, v = { type: 'release', x: h.x, y, z: h.z, vx: 0, vy: 0, vz: 0 }; send(sim.check({ ...v, god }) ? { ...v, vy: 350 } : v); }
  if (h.miracle) send({ type: 'prepare', miracle: '' });
  s.hand = { q: [], i: 0, wait: paceOf(sim).rest[s.skill] };
}

/** One tick of the hand. @param {(cmd: any) => void} send */
export function driveHand(sim, god, s, send) {
  const h = s.hand;
  if (h.wait > 0) { h.wait--; return; }
  const step = h.q[h.i], me = sim.gods[god].hand;
  if (!step) {
    if (me.holds || me.miracle) abandon(sim, god, s, send);
    else if (h.q.length) s.hand = { q: [], i: 0, wait: paceOf(sim).rest[s.skill] };
    return;
  }
  const next = (wait = 0) => { h.i++; h.wait = wait; }, stop = () => abandon(sim, god, s, send);
  if (step.go || step.to || step.wall) {
    const e = step.go ? null : sim.get(step.to ?? step.wall);
    if (!step.go && (!e || (step.to && !isFree(e)))) { stop(); return; }
    const p = step.go ? { x: step.go[0], z: step.go[1] } : step.wall ? wallOf(e) : e, far = dist(me.x, me.z, p.x, p.z), v = paceOf(sim).handSpeed[s.skill];
    const to = far <= v ? p : toward(me, p, v);
    send({ type: 'hand', x: onLand(to.x), z: onLand(to.z) });
    if (far <= v) next(1);
    return;
  }
  if (step.do) {
    if (sim.check({ ...step.do, god })) { stop(); return; }
    send(step.do);
    next(1);
    return;
  }
  if (step.held) { if (me.holds === step.held) next(); else stop(); return; }
  if (step.wait) { next(step.wait); return; }
  if (step.put) {
    const [x, z] = step.put, v = { type: 'release', x, y: Math.max(0, groundOf(sim, x, z)) + 300, z, vx: 0, vy: 0, vz: 0 };
    send(sim.check({ ...v, god }) ? { ...v, vy: 350 } : v);
    next(2);
    return;
  }
  // Nobody hits exactly; quick minds aim better
  const [tx, tz] = step.hurl ?? step.cast, m = R.miss[s.skill], x = onLand(tx + sim.rng.range(-m, m)), z = onLand(tz + sim.rng.range(-m, m));
  if (step.hurl) send({ type: 'release', ...arc(sim, me.x, me.z, x, z) });
  else {
    const near = !step.throwOnly && inInfluence(sim, god, tx, tz), c = near ? { type: 'miracle', mode: 'pour', x: onLand(tx), y: Math.max(0, groundOf(sim, tx, tz)), z: onLand(tz), vx: 0, vy: 0, vz: 0 } : { type: 'miracle', mode: 'throw', ...arc(sim, me.x, me.z, x, z) };
    if (sim.check({ ...c, god })) { stop(); return; }
    send(c);
  }
  next(4);
}

/** Closest thing of a kind the hand may lift. */
export function loose(sim, god, kind, x, z, r, fits = () => true) {
  return sim.nearest(x, z, r, kind, (e) => isFree(e) && !e.kept && fits(e) && inInfluence(sim, god, e.x, e.z));
}
export const besideHouse = (sim, x, z, r = 4 * M) => { let hit = false; sim.grid.scan(x, z, 26 * M, 'building', (b) => { hit ||= edgeDist(b, x, z) <= r; }); return hit; };
