// What the four great miracles do. m = entity 'wonder' (systems/wonders.js), t = ticks since it began.
// { start?(sim, m), tick(sim, m, t), end?(sim, m), danger(m) → places [x, z] to run away from }

import { release } from '../army/muster.js';
import { WONDERS as W } from '../../data/wonders.js';
import { TRIG, TURN, dist, dist2, heading, icos, idiv, isin, wrap } from '../../fixed.js';
import { walkable } from '../../nav.js';
import { allied } from '../../relations.js';
import { SIZE } from '../../terrain.js';
import { edgeDist } from '../../work/shape.js';
import { deed } from '../alignment.js';
import { damage } from '../build.js';
import { won } from '../convert.js';
import { maxHp } from '../creature.js';
import { igniteAround, kindleGround } from '../fire.js';
import { isRooted, plantRock } from '../flora.js';
import { harm, isTarget, ownerOf } from '../miracles/harm.js';
import { shielded } from '../miracles/shield.js';
import { hurt, leaveTown } from '../people.js';
import { launch, onLand } from '../physics.js';
import { eachPoint, shift } from './ground.js';

const FAR = 33000;
const at = (m, rot, d) => ({ x: onLand(m.x + idiv(isin(rot) * d, TRIG)), z: onLand(m.z + idiv(icos(rot) * d, TRIG)) });
const loose = (e) => e.heldBy === undefined && !e.fly;
const isBody = (e) => e.kind === 'person' || e.kind === 'soldier';
/** Uproot a tree; the god is to blame once. */
function uproot(sim, m, t) {
  t.uprooted = 1;
  if (!t.pulled) { t.pulled = 1; deed(sim, m.god, 'treeUprooted'); }
}

// ---------- siren ----------

/** Soldiers of others lay down their arms, some of their neighbours follow the song as well; all move to the closest town of the god, where they need homes. */
function sing(sim, m) {
  const w = W.siren;
  let soldiers = 0, people = 0;
  for (const p of sim.near(m.x, m.z, w.r)) {
    if (!isBody(p) || p.named || p.heldBy !== undefined || p.fly) continue;
    const armed = p.job === 'soldier' || p.platoon !== undefined, town = armed ? null : sim.get(p.town);
    // Those on their way to another god have no town any more: they go on
    if (armed ? soldiers >= w.soldiers : people >= w.people || town?.kind !== 'town') continue;
    const from = armed ? sim.get(p.platoon)?.god ?? ownerOf(sim, p) : town.god;
    if (from === m.god || allied(sim, m.god, from)) continue;
    let home = null, bd = 0;
    for (const t of sim.all('town')) if (t.god === m.god) { const d = dist2(t.x, t.z, p.x, p.z); if (!home || d < bd) { home = t; bd = d; } }
    if (!home) return;
    if (armed) { release(sim, p); soldiers++; } else { people++; won(sim, town, m.god); }
    leaveTown(sim, p, home.id);
    sim.emit('converted', { id: p.id, god: m.god, from, town: home.id, x: p.x, z: p.z });
  }
  if (soldiers + people) deed(sim, m.god, 'siren', soldiers + people);
}

// ---------- earthquake ----------

const gone = (sim, m, e) => sim.emit('swallowed', { id: e.id, kind: e.kind, x: e.x, z: e.z, wonder: m.type, god: m.god });
/** Death without a trace */
function devour(sim, m, p) {
  if (!hurt(sim, p, 100000, m.type, m.god)) return;
  const c = sim.nearest(p.x, p.z, 0, 'corpse');
  if (c) sim.remove(c);
  gone(sim, m, p);
}
/** The earth takes buildings that touch the place, with those asleep inside. The centre of a town and what stands under a strong dome stay. */
function devourBuilding(sim, m, b, centre) {
  if (b.type === 'centre') { harm(sim, b, centre, m.type, m.god); return; }
  const left = shielded(sim, b.x, b.z, b.hp);
  if (!damage(sim, b, left, m.god)) return;
  for (const p of [...sim.all('person')]) if (p.door && p.home === b.id) devour(sim, m, p);
  gone(sim, m, b);
}

/** Segment n of the rift, from −half to +half of its length along the direction */
function segment(m, n) { const w = W.earthquake, l = idiv(w.length, w.segments); return { from: n * l - idiv(w.length, 2), to: (n + 1) * l - idiv(w.length, 2) }; }
/** Distance along and beside the middle line */
const local = (m, x, z) => { const s = isin(m.rot), c = icos(m.rot), dx = x - m.x, dz = z - m.z; return { along: idiv(dx * s + dz * c, TRIG), side: Math.abs(idiv(dx * c - dz * s, TRIG)) }; };

function tear(sim, m, n) {
  const w = W.earthquake, { from, to } = segment(m, n), half = idiv(to - from, 2), mid = at(m, m.rot, from + half), box = { x: mid.x, z: mid.z, w: 2 * w.half, d: 2 * half, rot: m.rot };
  for (const b of sim.near(mid.x, mid.z, half + w.half + FAR, 'building')) if (touches(b, box)) devourBuilding(sim, m, b, w.centre);
  const fallen = [];
  for (const e of sim.near(mid.x, mid.z, half + 2 * w.half)) {
    if (!loose(e) || e.door || edgeDist(box, e.x, e.z) > 0) continue;
    if (e.kind === 'creature') { fallen.push(e); continue; }
    if (!isBody(e) && !['animal', 'tree', 'rock', 'pile', 'corpse'].includes(e.kind)) continue;
    if (shielded(sim, e.x, e.z, 60) <= 0) continue;
    if (isBody(e)) { devour(sim, m, e); continue; }
    if (e.kind === 'tree') uproot(sim, m, e);
    sim.remove(e);
    if (e.kind === 'animal') sim.emit('animalDied', { id: e.id, cause: m.type, by: m.god, x: e.x, z: e.z });
    gone(sim, m, e);
  }
  // The ground: deep in the middle, sloping up to the sides; points belong to one segment only
  const list = [], h = sim.terrain.heights;
  eachPoint(sim, mid.x, mid.z, half + w.edge, (k, x, z) => {
    const { along, side } = local(m, x, z);
    if (along < from || along >= to || side >= w.edge || h[k] <= w.floor) return;
    const deep = side <= w.flat ? w.depth : idiv(w.depth * (w.edge - side), w.edge - w.flat);
    list.push(k, -Math.min(deep, h[k] - w.floor));
  });
  shift(sim, list);
  m.ground.push(...list);
  for (const c of fallen) {
    if (c.act !== 'faint') harm(sim, c, idiv(maxHp(c) * w.creature, 1000), m.type, m.god);
    climb(sim, c, m.rot);
  }
  sim.emit('rift', { id: m.id, n, x: mid.x, z: mid.z, rot: m.rot });
}
/** Do a building and a segment of the rift overlap? Points along the middle line and both sides, at most 2 m apart */
function touches(b, s) {
  for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) {
    const lx = idiv(s.w * j, 4), lz = idiv(s.d * i, 8), sn = isin(s.rot), c = icos(s.rot);
    if (edgeDist(b, s.x + idiv(lx * c + lz * sn, TRIG), s.z + idiv(lz * c - lx * sn, TRIG)) === 0) return true;
  }
  return false;
}
/** A creature climbs out on the side. */
function climb(sim, c, rot) {
  for (let d = W.earthquake.edge; d <= 5 * W.earthquake.edge; d += 2000) for (const side of [1024, 3072]) { const p = at(c, wrap(rot + side), d); if (walkable(sim, p.x, p.z)) { sim.move(c, p.x, p.z); return; } }
}

const earthquake = {
  start(sim, m) { m.ground = []; m.n = 0; },
  ticks: () => W.earthquake.segments * W.earthquake.every + W.earthquake.open + W.earthquake.closing * W.earthquake.every,
  tick(sim, m, t) {
    const w = W.earthquake;
    if (t % w.every) return;
    if (m.n < w.segments) { tear(sim, m, m.n); m.n++; return; }
    // It closes again but for a hollow that one can walk through
    if (t - w.segments * w.every - w.open >= 0 && m.closed !== w.closing) { shift(sim, m.ground, -idiv(idiv((w.depth - w.keep) * 1000, w.depth), w.closing)); m.closed = (m.closed ?? 0) + 1; }
  },
  danger: (m) => { const out = []; for (let n = 0; n < W.earthquake.segments; n += 2) { const s = segment(m, n), p = at(m, m.rot, s.to); out.push([p.x, p.z]); } return out; },
};

// ---------- hurricane ----------

const hurricane = {
  ticks: () => W.hurricane.ticks,
  start(sim, m) { m.dir = m.rot; },
  tick(sim, m, t) {
    const w = W.hurricane;
    m.dir = wrap(m.dir + sim.rng.range(-w.bend, w.bend));
    const x = m.x + idiv(isin(m.dir) * w.speed, TRIG), z = m.z + idiv(icos(m.dir) * w.speed, TRIG);
    // It turns back at the edge of the world
    if (x < w.r || z < w.r || x >= SIZE - w.r || z >= SIZE - w.r) m.dir = wrap(m.dir + 2048); else sim.move(m, x, z);
    if (t % w.every === 0) lift(sim, m);
    if (t % 10 === 0) {
      for (const b of sim.near(m.x, m.z, w.r + FAR, 'building')) if (edgeDist(b, m.x, m.z) <= idiv(w.r, 2)) harm(sim, b, w.damage, m.type, m.god);
      for (const c of sim.near(m.x, m.z, w.r, 'creature')) if (isTarget(c)) harm(sim, c, w.damage, m.type, m.god);
    }
  },
  danger: (m) => [[m.x, m.z]],
};
function lift(sim, m) {
  const w = W.hurricane;
  let room = Math.min(w.lift, w.flying - Object.keys(sim.sys.physics.bodies).length);
  if (room <= 0) return;
  const all = sim.near(m.x, m.z, w.r).filter((e) => loose(e) && (isBody(e) || e.kind === 'animal' ? isTarget(e) : e.kind === 'tree' || e.kind === 'pile' || (e.kind === 'rock' && e.size < 1000)));
  const from = all.length ? sim.rng.int(all.length) : 0;
  for (let i = 0; i < all.length && room > 0; i++) {
    const e = all[(from + i) % all.length];
    if (isRooted(e) && e.kind === 'tree' && sim.rng.int(1000) >= w.tree) continue;
    if (shielded(sim, e.x, e.z, w.spark) <= 0) { room--; continue; }
    if (e.kind === 'tree' && !e.uprooted) { uproot(sim, m, e); sim.emit('treeFelled', { id: e.id, by: m.id, x: e.x, z: e.z, dir: m.dir, god: m.god }); }
    // Round about the eye
    const a = wrap(heading(e.x - m.x, e.z - m.z) + 1024 - sim.rng.int(500)), side = sim.rng.range(...w.side);
    launch(sim, e, { x: e.x, y: Math.max(0, sim.terrain.heightAt(e.x, e.z)) + 1000, z: e.z, vx: idiv(isin(a) * side, TRIG) + 0, vy: sim.rng.range(...w.up), vz: idiv(icos(a) * side, TRIG) + 0 }, m.god);
    room--;
  }
}

// ---------- volcano ----------

const volcano = {
  ticks: () => W.volcano.ticks,
  start(sim, m) {
    const w = W.volcano;
    m.n = 0; m.bombs = [];
    for (const b of sim.near(m.x, m.z, w.cone + FAR, 'building')) if (edgeDist(b, m.x, m.z) < w.cone) devourBuilding(sim, m, b, w.centre);
    for (const e of sim.near(m.x, m.z, w.cone)) {
      const d = dist(e.x, e.z, m.x, m.z);
      if (e.kind === 'tree' && loose(e) && shielded(sim, e.x, e.z, 60) > 0) { uproot(sim, m, e); sim.remove(e); gone(sim, m, e); continue; }
      if (e.kind === 'building' || !isTarget(e) || e.fly) continue;
      harm(sim, e, w.core - idiv(w.core * d, w.cone) + 30, m.type, m.god);
      if (sim.get(e.id) !== e || e.kind === 'creature') continue;
      const a = heading(e.x - m.x, e.z - m.z);
      launch(sim, e, { x: e.x, y: sim.terrain.heightAt(e.x, e.z) + 500, z: e.z, vx: idiv(isin(a) * w.push, TRIG) + 0, vy: w.push, vz: idiv(icos(a) * w.push, TRIG) + 0 }, m.god);
    }
    // The shape of the cone with a crater; each step adds a part
    m.ground = [];
    eachPoint(sim, m.x, m.z, w.cone, (k, x, z) => {
      const d = dist(x, z, m.x, m.z);
      if (d < w.cone) m.ground.push(k, d < 2500 ? idiv(w.height * 700, 1000) : idiv(w.height * (w.cone - d), w.cone - 2500));
    });
  },
  tick(sim, m, t) {
    const w = W.volcano;
    if (t % w.every === 0) {
      if (m.n < w.steps) { shift(sim, m.ground, idiv(1000, w.steps)); if (++m.n === w.steps) m.ground = []; }
      // Water on the cone cools it down
      for (const r of sim.all('miracle')) if (r.type === 'water' && !r.air && dist(r.x, r.z, m.x, m.z) <= r.r + w.cone) { m.until = Math.max(sim.tick, m.until - w.cool); m.cool = (m.cool ?? 0) + 1; }
      if (m.cool === 1) sim.emit('cooled', { id: m.id, x: m.x, z: m.z });
    }
    if (t % w.bomb === 0 && sim.tick + w.fly < m.until) {
      const p = at(m, sim.rng.int(TURN), sim.rng.range(...w.rain));
      m.bombs.push(p.x, p.z, sim.tick + w.fly);
      sim.emit('lavaBomb', { id: m.id, fromX: m.x, fromY: sim.terrain.heightAt(m.x, m.z), fromZ: m.z, x: p.x, z: p.z, in: w.fly });
    }
    while (m.bombs.length && m.bombs[2] <= sim.tick) { const [x, z] = m.bombs.splice(0, 3); land(sim, m, x, z); }
  },
  /** A hill of rock stays, with ore at its foot. */
  end(sim, m) {
    const w = W.volcano;
    for (let n = 0; n < w.rocks; n++) {
      const p = at(m, wrap(m.rot + idiv(TURN * n, w.rocks) + sim.rng.int(300)), w.cone + sim.rng.int(2500)), size = sim.rng.range(...w.rockSize);
      if (sim.terrain.isWater(p.x, p.z) || sim.near(p.x, p.z, FAR, 'building').some((b) => edgeDist(b, p.x, p.z) < 2500) || sim.nearest(p.x, p.z, 2000)) continue;
      plantRock(sim, p.x, p.z, { size });
    }
  },
  danger: (m) => [[m.x, m.z]],
};
function land(sim, m, x, z) {
  const w = W.volcano;
  sim.emit('lavaHit', { id: m.id, x, z, r: w.hit });
  if (sim.terrain.isWater(x, z)) return;
  for (const e of sim.near(x, z, w.hit)) if (e.kind !== 'building' && isTarget(e)) harm(sim, e, w.damage, m.type, m.god);
  for (const b of sim.near(x, z, w.hit + FAR, 'building')) if (edgeDist(b, x, z) <= w.hit) harm(sim, b, w.damage, m.type, m.god);
  kindleGround(sim, x, z, m.god, w.fuel);
  igniteAround(sim, x, z, w.hit, 2, m.god);
}

export const EFFECTS = {
  siren: { ticks: () => W.siren.ticks, tick: (sim, m, t) => { if (t % W.siren.every === 0) sing(sim, m); }, danger: () => [] },
  earthquake, hurricane, volcano,
};
