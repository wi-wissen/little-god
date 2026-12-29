// Flying and rolling things: ballistic flight in whole numbers, impacts, at most two bounces, then rolling until rest.
// The height y of a body is its lower edge. sim.sys.physics.bodies[id] = { by, soft?: 1 hurts no people, n: bounces, roll: 0|1, t: ticks since launch }.

import { PHYSICS as P } from '../data/hand.js';
import { M, clamp, idiv, isqrt, heading, isin, icos, rotate, TRIG, TURN } from '../fixed.js';
import { SIZE, STEP } from '../terrain.js';
import { clearFields } from '../shape.js';
import { eachHook } from './hooks.js';

/** Truncating division that never returns −0 (JSON would lose it). */
const div = (a, b) => idiv(a, b) + 0;
const len3 = (x, y, z) => isqrt(x * x + y * y + z * z);

/** Height of the ground (mm); below 0 there is water. */
export const groundOf = (sim, x, z) => sim.terrain.heightAt(x, z);
/** Keep a coordinate on the land. */
export const onLand = (v) => clamp(v, 0, SIZE - 1);

/** Mass in kg. */
export const massOf = (e) => (e.kind === 'rock' ? div(P.mass.rock * e.size, 1000) : e.mass ?? P.mass[e.kind] ?? 100);
const radiusOf = (e) => (e.kind === 'rock' ? div(P.radius.rock * e.size, 1000) : P.radius[e.kind] ?? 500);
const heightOf = (e) => (e.kind === 'rock' || e.kind === 'tree' ? div(P.height[e.kind] * e.size, 1000) : P.height[e.kind] ?? 0);
/** Largest radius of a round obstacle (biggest rock) */
const MAX_RADIUS = P.radius.rock * 2;

/** Limit a velocity to max (mm per tick), keeping its direction. Components beyond 10 km per tick are cut first. */
export function limitSpeed({ vx, vy, vz }, max = P.maxSpeed) {
  const C = 10000 * M;
  vx = clamp(vx, -C, C); vy = clamp(vy, -C, C); vz = clamp(vz, -C, C);
  const l = len3(vx, vy, vz);
  return l <= max ? { vx, vy, vz } : { vx: div(vx * max, l), vy: div(vy * max, l), vz: div(vz * max, l) };
}

/** Send an entity flying from a place. @param {number} [by] god who threw it, −1 for none */
export function launch(sim, e, { x, y, z, vx, vy, vz }, by = -1, soft = false) {
  x = onLand(x); z = onLand(z);
  const g = Math.max(groundOf(sim, x, z), 0);
  sim.move(e, x, z);
  e.y = clamp(y, g, g + P.maxHeight);
  Object.assign(e, limitSpeed({ vx, vy, vz }), { fly: 1 });
  sim.sys.physics.bodies[e.id] = { by, n: 0, roll: 0, t: 0, ...(soft ? { soft: 1 } : {}) };
}

/** Take a body out of the air (caught, at rest). It then stands on the ground. */
export function stopFlight(sim, e) {
  delete sim.sys.physics.bodies[e.id];
  clearFields(e, 'y', 'vx', 'vy', 'vz', 'fly');
}

// ---------- obstacles ----------

/** Obstacles near the way of a body: { e, top, R } round or { e, top, hw, hd } rotated rectangle, both grown by its radius. */
function obstacles(sim, body, boxes, dx, dz) {
  const out = [], r = radiusOf(body), mx = body.x + div(dx, 2), mz = body.z + div(dz, 2), way = div(isqrt(dx * dx + dz * dz), 2) + 2;
  sim.grid.scan(mx, mz, way + r + MAX_RADIUS, undefined, (e) => {
    if (e === body || e.w || e.fly || e.heldBy !== undefined || e.uprooted || !P.height[e.kind]) return;
    out.push({ e, top: groundOf(sim, e.x, e.z) + heightOf(e), R: radiusOf(e) + r });
  });
  for (const e of boxes) {
    const reach = way + r + e.w + e.d;
    if (Math.abs(e.x - mx) > reach || Math.abs(e.z - mz) > reach || e === body || sim.get(e.id) !== e) continue;
    out.push({ e, top: groundOf(sim, e.x, e.z) + e.h, hw: div(e.w, 2) + r, hd: div(e.d, 2) + r });
  }
  return out;
}

/** Is the place inside the outline (seen from above)? */
function over(o, x, z) {
  const dx = x - o.e.x, dz = z - o.e.z;
  if (o.R) return dx * dx + dz * dz < o.R * o.R;
  const l = rotate(dx, dz, -(o.e.rot ?? 0));
  return Math.abs(l.x) < o.hw && Math.abs(l.z) < o.hd;
}

/** Direction (permille) out of the obstacle at a place: from the centre, or square to the closest wall. */
function outward(o, x, z) {
  const dx = x - o.e.x, dz = z - o.e.z;
  if (o.R) { const l = isqrt(dx * dx + dz * dz); return l ? { x: div(dx * 1000, l), z: div(dz * 1000, l) } : { x: 1000, z: 0 }; }
  const rot = o.e.rot ?? 0, l = rotate(dx, dz, -rot);
  const a = Math.abs(l.x) - o.hw > Math.abs(l.z) - o.hd ? (l.x < 0 ? 3072 : 1024) : (l.z < 0 ? 2048 : 0);
  return { x: div(isin(rot + a) * 1000, TRIG), z: div(icos(rot + a) * 1000, TRIG) };
}

// ---------- strikes ----------

/** Report a strike. @returns {boolean} is the body still in our hands afterwards? */
function strike(sim, e, st, hit, speed) {
  sim.emit('impact', { id: e.id, x: e.x, z: e.z, y: e.y, speed, hit: hit?.id ?? 0, god: st.by });
  eachHook(sim, 'impact', (s) => { s.impact(sim, e, hit, speed); return !ours(sim, e, st); });
  return ours(sim, e, st);
}
const ours = (sim, e, st) => sim.sys.physics.bodies[e.id] === st && sim.get(e.id) === e;

/** What a body does to an obstacle without being stopped: speed it keeps in permille, 0 = it bounces off. */
function passes(e, o, speed) {
  if (o.kind === 'tree') return e.kind === 'rock' && speed * e.size >= P.fellSpeed * o.size ? P.fellKeep : 0;
  if (o.kind !== 'person' && o.kind !== 'animal') return 0;
  const a = massOf(e), b = massOf(o);
  return a >= b * P.plough ? div(a * 1000, a + b) : 0;
}

function fell(sim, e, st, tree, dir) {
  if (sim.get(tree.id) !== tree || tree.uprooted) return;
  tree.uprooted = 1;
  tree.rot = dir;
  sim.emit('treeFelled', { id: tree.id, by: e.id, x: tree.x, z: tree.z, dir, god: st.by });
}

/** End of the way. */
function rest(sim, e) {
  stopFlight(sim, e);
  sim.emit('rest', { id: e.id, x: e.x, z: e.z });
}

/** Water takes rocks and piles; relics lie there (relics.js brings them home), everything else drifts ashore. */
function splash(sim, e, st, speed) {
  sim.emit('splash', { id: e.id, x: e.x, z: e.z, speed, god: st.by });
  if (e.kind === 'relic') { rest(sim, e); return; }
  const c = e.kind === 'rock' || e.kind === 'pile' ? null : coast(sim, e.x, e.z);
  if (!c) { stopFlight(sim, e); sim.remove(e); return; }
  sim.move(e, c.x, c.z);
  rest(sim, e);
}

/** Closest dry place, searched in rings. */
function coast(sim, x, z) {
  for (let r = STEP; r < SIZE; r += 2 * STEP) for (let a = 0; a < TURN; a += 64) {
    const cx = x + div(isin(a) * r, TRIG), cz = z + div(icos(a) * r, TRIG);
    if (sim.terrain.inside(cx, cz) && groundOf(sim, cx, cz) > 200) return { x: cx, z: cz };
  }
  return null;
}

/** The body meets the ground: bounce along the slope or start to roll. */
function land(sim, e, st, vy) {
  const speed = len3(e.vx, vy, e.vz);
  e.vy = vy;
  if (!strike(sim, e, st, null, speed)) return;
  // Normal (−g.x, 1000, −g.z); into = speed against it × its length L
  const g = sim.terrain.gradient(e.x, e.z), L2 = g.x * g.x + g.z * g.z + 1000000, into = Math.min(0, 1000 * vy - g.x * e.vx - g.z * e.vz);
  const keep = P.bounce[e.kind] ?? 0, up = div(-into * keep, isqrt(L2) * 1000), bounce = st.n < P.maxBounces && up >= P.minBounce;
  const push = (n) => div(-into * n, L2), back = bounce ? div(-into * keep, 1000) : 0;
  e.vx = div((e.vx + push(-g.x)) * P.slide, 1000) + div(-g.x * back, L2);
  e.vz = div((e.vz + push(-g.z)) * P.slide, 1000) + div(-g.z * back, L2);
  e.vy = bounce ? div((vy + push(1000)) * P.slide, 1000) + div(1000 * back, L2) : 0;
  if (bounce) st.n++; else st.roll = 1;
}

/** The body meets something solid from the side and stays at its last free place. */
function bounceOff(sim, e, st, o, vy) {
  if (!strike(sim, e, st, o.e, len3(e.vx, vy, e.vz))) return;
  if (st.roll) { rest(sim, e); return; }
  e.vy = vy;
  if (st.n >= P.maxBounces) { e.vx = 0; e.vz = 0; return; }
  st.n++;
  const n = outward(o, e.x, e.z), into = Math.min(0, div(e.vx * n.x + e.vz * n.z, 1000)), f = -into * (1000 + (P.bounce[e.kind] ?? 0));
  e.vx += div(f * n.x, 1000000); e.vz += div(f * n.z, 1000000);
}

/** The body comes down on top of something: bounce, then slide off. */
function landOn(sim, e, st, o, vy) {
  const up = div(-vy * (P.bounce[e.kind] ?? 0), 1000);
  e.y = o.top;
  if (vy < -P.minBounce && !strike(sim, e, st, o.e, len3(e.vx, vy, e.vz))) return;
  if (st.n < P.maxBounces && up >= P.minBounce) { st.n++; e.vy = up; return; }
  const n = outward(o, e.x, e.z);
  e.vx = div(n.x * P.roofSlide, 1000); e.vz = div(n.z * P.roofSlide, 1000); e.vy = 0;
}

// ---------- movement ----------

/** Rolling: slope and friction change the speed. @returns {boolean} false when the body has come to rest */
function rollSpeed(sim, e) {
  const g = sim.terrain.gradient(e.x, e.z), s2 = g.x * g.x + g.z * g.z, L2 = s2 + 1000000, mu = P.friction[e.kind] ?? 700;
  const f = div(P.gravity * mu * 1000, L2);
  const vx = e.vx - div(P.gravity * g.x * 1000, L2), vz = e.vz - div(P.gravity * g.z * 1000, L2), l = isqrt(vx * vx + vz * vz);
  if (l <= f) { e.vx = 0; e.vz = 0; return s2 > mu * mu; }
  const k = Math.min(l - f, P.maxSpeed);
  e.vx = div(vx * k, l); e.vz = div(vz * k, l);
  return true;
}

function advance(sim, e, st, boxes) {
  if (++st.t > P.maxTicks) { if (groundOf(sim, e.x, e.z) < 0) splash(sim, e, st, 0); else rest(sim, e); return; }
  if (st.roll && !rollSpeed(sim, e)) { rest(sim, e); return; }
  let x0 = e.x, y0 = e.y, z0 = e.z, dx = e.vx, dz = e.vz, dy = st.roll ? 0 : e.vy - div(P.gravity, 2);
  const g = st.roll ? 0 : P.gravity, v0 = e.vy, obs = obstacles(sim, e, boxes, dx, dz);
  const total = Math.max(1, Math.ceil(len3(dx, dy, dz) / P.subStep));
  let n = total;
  // Every part of the way is at most subStep long, therefore nothing is passed through.
  for (let k = 1, done = 1; k <= n; k++, done++) {
    const x = onLand(x0 + div(dx * k, n)), z = onLand(z0 + div(dz * k, n)), ground = groundOf(sim, x, z);
    const y = st.roll ? ground : y0 + div(dy * k, n), vy = v0 - div(g * done, total);
    // Only entering counts: whoever starts inside something may leave it.
    let solid = null, soft = null;
    const speed = obs.length ? len3(e.vx, vy, e.vz) : 0;
    for (const o of obs) {
      if (y >= o.top || !over(o, x, z) || ((st.roll || e.y < o.top) && over(o, e.x, e.z))) continue;
      if (passes(e, o.e, speed)) (soft ??= []).push(o.e);
      else if (!solid || o.e.id < solid.e.id) solid = o;
    }
    if (solid) {
      if (!over(solid, e.x, e.z)) { bounceOff(sim, e, st, solid, vy); return; }
      if (x !== e.x || z !== e.z) sim.move(e, x, z);
      landOn(sim, e, st, solid, vy);
      return;
    }
    if (x !== e.x || z !== e.z) sim.move(e, x, z);
    e.y = y;
    if (y <= 0 && ground < 0) { e.y = 0; splash(sim, e, st, len3(e.vx, vy, e.vz)); return; }
    if (soft) {
      for (const o of soft.sort((a, b) => a.id - b.id)) {
        const keep = passes(e, o, speed), dir = heading(e.vx, e.vz);
        if (sim.get(o.id) !== o) continue;
        if (!strike(sim, e, st, o, speed)) return;
        if (o.kind === 'tree') fell(sim, e, st, o, dir);
        e.vx = div(e.vx * keep, 1000); e.vz = div(e.vz * keep, 1000); dx = div(dx * keep, 1000); dz = div(dz * keep, 1000);
      }
      // Go on from here with the rest of the way
      const left = n - k;
      for (const o of soft) obs.splice(obs.findIndex((c) => c.e === o), 1);
      if (left) { dx = div(dx * left, n); dy = div(dy * left, n); dz = div(dz * left, n); x0 = e.x; y0 = e.y; z0 = e.z; n = left; k = 0; }
    }
    if (!st.roll && y <= ground) { e.y = ground; land(sim, e, st, vy); return; }
  }
  if (!st.roll) e.vy = v0 - g;
}

export default {
  id: 'physics',
  init: () => ({ bodies: {} }),
  tick(sim) {
    const { bodies } = sim.sys.physics, ids = Object.keys(bodies); // whole-number keys are always in ascending order
    if (!ids.length) return;
    const boxes = [];
    for (const e of sim.entities.values()) if (e.w && e.d && e.h && e.heldBy === undefined) boxes.push(e);
    for (const id of ids) {
      const e = sim.get(Number(id)), st = bodies[id];
      if (!st) continue;
      if (!e) delete bodies[id]; else advance(sim, e, st, boxes);
    }
  },
};
