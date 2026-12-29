// Keeping out of each other's way, on the spot and without a new search (numbers: AVOID in data/nav.js).
//
// A creature walks around the big things that path finding does not know (they can be moved: a table, rocks, trees) by way points
// at their corners, goes past people and animals at a small angle, and whoever still stands inside of it steps aside. People and
// animals walk around it. Whatever finds no room goes straight on: to overlap for a moment is better than to be stuck.
// e.aside = 1: not on the line of its path any more, walk() may have to plan again (2, 3: goes around a creature on this
// side); below 0: has found no way around and goes straight on for so many ticks. c.turns: corners taken on this way, c.legs: length of the path when it last looked, c.veer: the
// angle at which it goes past somebody.

import { AVOID as A } from './data/nav.js';
import { PHYSICS as P } from './data/hand.js';
import { isHidden } from './data/trifles.js';
import { M, TRIG, dist, dist2, heading, icos, idiv, isin, isqrt } from './fixed.js';
import { clearLine, walk, walkable } from './nav.js';
import { radiusOf } from './size.js';

const CORNERS = [[1, 1], [1, -1], [-1, -1], [-1, 1]];

/** Is it on the ground, for itself? Small hidden things do not count: a land runs the same with them and without them. */
const stands = (e) => e.heldBy === undefined && !e.fly && e.y === undefined && !isHidden(e);
/** Do they touch each other on purpose? */
const meant = (c, e) => e.id === c.target || e.id === c.leg?.main || e.id === c.holds || e.aim === c.id;

// ---------- a creature and big things ----------

/** Outline of a thing, grown by the half width of the creature: { x, z, s, c (sine and cosine), hw, hd } or null. A round one looks along the way. */
function outline(e, r, rot) {
  if (!stands(e)) return null;
  if (e.kind === 'relic') {
    const size = Object.hasOwn(A.relics, e.relic) ? A.relics[e.relic] : null;
    return size && !e.on && !e.sail && { x: e.x, z: e.z, s: isin(e.rot), c: icos(e.rot), hw: size[0] + size[2] * (e.stage ?? 0) + r, hd: size[1] + r };
  }
  if (e.kind === 'tree' && (e.size < A.treeFrom || e.uprooted || e.stump)) return null;
  const R = (e.kind === 'tree' ? A.trunk : idiv(P.radius.rock * e.size, 1000)) + Math.min(r, A.snug);
  return { x: e.x, z: e.z, s: isin(rot), c: icos(rot), hw: R, hd: R };
}
/** Seen from the thing: to its side and along it */
const side = (o, x, z) => idiv((x - o.x) * o.c - (z - o.z) * o.s, TRIG), along = (o, x, z) => idiv((z - o.z) * o.c + (x - o.x) * o.s, TRIG);
const cornerOf = (o, [u, v], more) => { const w = u * (o.hw + more), d = v * (o.hd + more); return { x: o.x + idiv(w * o.c + d * o.s, TRIG), z: o.z + idiv(d * o.c - w * o.s, TRIG) }; };
const inside = (o, x, z) => Math.abs(side(o, x, z)) < o.hw && Math.abs(along(o, x, z)) < o.hd;

/** Share of the line (0 … 4096) at which it enters the outline, or −1. Whoever is inside already only must not go deeper. */
function enters(o, ax, az, bx, bz) {
  const u = side(o, ax, az), v = along(o, ax, az), du = side(o, bx, bz) - u, dv = along(o, bx, bz) - v;
  let { hw, hd } = o;
  if (Math.abs(u) < hw && Math.abs(v) < hd) { if (hw - Math.abs(u) < hd - Math.abs(v)) hw = Math.abs(u); else hd = Math.abs(v); }
  let from = 0, to = 4096;
  for (const [p, d, h] of [[u, du, hw], [v, dv, hd]]) {
    if (!d) { if (Math.abs(p) >= h) return -1; continue; }
    const a = idiv((-h - p) * 4096, d), b = idiv((h - p) * 4096, d);
    from = Math.max(from, Math.min(a, b)); to = Math.min(to, Math.max(a, b));
  }
  return from < to ? from : -1;
}

/** Everything big between here and there. */
function thingsOn(sim, c, r, x, z) {
  const found = [], rot = heading(x - c.x, z - c.z), look = (e) => { if ((e.kind !== 'tree' || e.size >= A.treeFrom) && !meant(c, e)) found.push(e); }, far = A.ahead + r;
  for (const kind of ['relic', 'rock', 'tree']) sim.grid.scan(c.x, c.z, far, kind, look);
  return found.sort((a, b) => a.id - b.id).map((e) => outline(e, r, rot)).filter((o) => !!o);
}

/** A way point at the corner of the first big thing in the way. A goal within a thing becomes the closest place beside it. */
function around(sim, c, r) {
  const { path } = c, [x, z] = path, list = thingsOn(sim, c, r, x, z);
  if (!list.length) return;
  const len = dist(c.x, c.z, x, z), end = Math.min(len, A.ahead), bx = c.x + idiv((x - c.x) * end, len || 1), bz = c.z + idiv((z - c.z) * end, len || 1);
  let first = null, at = 4097;
  for (const o of list) { const t = enters(o, c.x, c.z, bx, bz); if (t >= 0 && t < at) { at = t; first = o; } }
  if (!first) return;
  if (inside(first, x, z)) {
    if (path.length > 2) { path.splice(0, 2); c.aside = 1; return; }
    if (inside(first, c.x, c.z)) return; // it wants to stand there, and does
    const u = side(first, x, z), v = along(first, x, z), hw = first.hw + A.margin, hd = first.hd + A.margin;
    const sides = [[hw, v], [-hw, v], [u, hd], [u, -hd]].map(([p, q]) => ({ x: first.x + idiv(p * first.c + q * first.s, TRIG), z: first.z + idiv(q * first.c - p * first.s, TRIG) }));
    const to = sides.filter((p) => walkable(sim, p.x, p.z)).sort((p, q) => dist2(p.x, p.z, x, z) - dist2(q.x, q.z, x, z))[0];
    if (to) { path[0] = to.x; path[1] = to.z; c.turns = (c.turns ?? 0) + 1; c.aside = 1; }
    return;
  }
  const corners = CORNERS.map((k) => cornerOf(first, k, A.margin)), hidden = (p, q) => enters(first, p.x, p.z, q.x, q.z) >= 0, goal = { x, z };
  const rest = (i) => (!hidden(corners[i], goal) ? dist(corners[i].x, corners[i].z, x, z) : Math.min(...[1, 3].map((n) => corners[(i + n) % 4]).map((w) => dist(corners[i].x, corners[i].z, w.x, w.z) + dist(w.x, w.z, x, z) + (hidden(w, goal) ? 4 * M : 0))));
  let best = null, least = 0;
  corners.forEach((p, i) => {
    const d = dist(c.x, c.z, p.x, p.z);
    if (d < A.margin || (best && d + rest(i) >= least) || list.some((o) => enters(o, c.x, c.z, p.x, p.z) >= 0) || !clearLine(sim, c.x, c.z, p.x, p.z)) return;
    best = p; least = d + rest(i);
  });
  if (best) { path.unshift(best.x, best.z); c.turns = (c.turns ?? 0) + 1; c.aside = 1; }
}

// ---------- a creature and the others ----------

/** The angle at which it gets past everybody in front of it. Never more than a quarter turn, so it always comes closer to where it wants to go. */
function past(sim, c, r) {
  const [x, z] = c.path, dx = x - c.x, dz = z - c.z, d = dist(c.x, c.z, x, z), look = Math.min(d, A.look), others = [];
  let blocked = false;
  const see = (e) => {
    const u = e.x - c.x, v = e.z - c.z, R = r + (e.kind === 'creature' ? radiusOf(e) : A.body[e.kind]);
    // Whoever stands where it wants to go has to step aside
    if (e === c || !stands(e) || e.door || meant(c, e) || dist2(e.x, e.z, x, z) <= R * R) return;
    const wide = Math.min(R, idiv(isqrt(u * u + v * v) * 9, 10)), on = u * dx + v * dz;
    others.push([u, v, wide]);
    if (on > 0 && on < (look + R) * d && Math.abs(u * dz - v * dx) < wide * d) blocked = true;
  };
  // The order does not matter: only whether anybody is in the way
  for (const kind of ['person', 'animal', 'creature']) sim.grid.scan(c.x, c.z, A.look + r + (kind === 'creature' ? A.widest : A.body[kind]), kind, see);
  if (!blocked) return 0;
  const a = heading(x - c.x, z - c.z), hand = (c.veer ?? 0) < 0 ? -1 : 1;
  let things = null;
  for (const s of [hand, -hand]) for (const turn of A.veer) {
    const s0 = isin(a + s * turn), c0 = icos(a + s * turn);
    if (others.some(([u, v, R]) => { const on = idiv(u * s0 + v * c0, TRIG); return on > 0 && on < look + R && Math.abs(idiv(u * c0 - v * s0, TRIG)) < R; })) continue;
    if (!turn) return 0; // so narrowly past that the angle decides
    things ??= thingsOn(sim, c, r, x, z);
    const px = c.x + idiv(s0 * M, TRIG), pz = c.z + idiv(c0 * M, TRIG);
    if (clearLine(sim, c.x, c.z, px, pz) && !things.some((o) => enters(o, c.x, c.z, px, pz) >= 0)) return s * turn;
  }
  return 0;
}

/** One tick of a creature along its path, like walk(). */
export function stride(sim, c, speed) {
  if (!c.path?.length || c.act === 'duel' || c.aside < 0) return walk(sim, c, speed);
  const r = radiusOf(c);
  // Things rarely move: a look now and then, and whenever the next part of the way begins
  if ((c.turns ?? 0) < A.turns && ((sim.tick + c.id) % A.every === 0 || c.legs !== c.path.length)) { around(sim, c, r); c.legs = c.path.length; }
  const turn = c.veer = past(sim, c, r);
  if (!turn) return walk(sim, c, speed);
  const [x, z] = c.path, a = heading(x - c.x, z - c.z) + turn, px = c.x + idiv(isin(a) * 2 * M, TRIG), pz = c.z + idiv(icos(a) * 2 * M, TRIG);
  c.path.unshift(px, pz); c.aside = 1;
  const way = walk(sim, c, speed);
  if (c.path && c.path[0] === px && c.path[1] === pz) c.path.splice(0, 2);
  return way;
}

/** Nobody is made to move who sleeps or lies there, fights, or plays a part */
const bound = (e) => !!e.door || !!e.platoon || !!e.extra || !!e.on || e.act === 'down' || (e.act === 'sleep' && !e.path);
/** Everybody of a kind within; each of them moves alone, so their order does not matter */
const within = (sim, c, r, kind) => { const l = []; sim.grid.scan(c.x, c.z, r, kind, (e) => { l.push(e); }); return l; };
/** Whoever stands inside of a creature steps aside, to where there is room. */
export function makeWay(sim, c) {
  if (!stands(c)) return;
  const r = radiusOf(c);
  for (const kind of ['person', 'animal']) for (const e of within(sim, c, r + A.body[kind], kind)) {
    // Past one that rests everybody finds the way alone
    if (!stands(e) || bound(e) || meant(c, e) || (e.path && !c.path)) continue;
    const dx = e.x - c.x, dz = e.z - c.z, n = Math.min(A.aside, r + A.body[kind] - isqrt(dx * dx + dz * dz)), a = dx || dz ? heading(dx, dz) : (e.id * 397) % 4096, hand = e.id % 2 ? 900 : -900;
    if (n <= 0) continue;
    for (const turn of [0, hand, -hand]) {
      const x = e.x + idiv(isin(a + turn) * n, TRIG), z = e.z + idiv(icos(a + turn) * n, TRIG);
      if (!walkable(sim, x, z)) continue;
      sim.move(e, x, z);
      if (e.path) e.aside ||= 1;
      break;
    }
  }
}
