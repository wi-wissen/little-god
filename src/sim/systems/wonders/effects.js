// What the four great miracles do. m = entity 'wonder' (systems/wonders.js), t = ticks since it began.
// { start?(sim, m), tick(sim, m, t), end?(sim, m), evacuate?(sim, m, t), danger(m) → places [x, z] to run away from }

import { release } from '../army/muster.js';
import { WONDERS as W } from '../../data/wonders.js';
import { M, TRIG, dist2, icos, idiv, isin, wrap } from '../../fixed.js';
import { walkable } from '../../nav.js';
import { allied } from '../../relations.js';
import { SIZE } from '../../terrain.js';
import { edgeDist } from '../../work/shape.js';
import { deed } from '../alignment.js';
import { damage } from '../build.js';
import { won } from '../convert.js';
import { maxHp } from '../creature.js';
import { quench } from '../fire.js';
import { worldtree } from './worldtree.js';
import { harm, isTarget, ownerOf } from '../miracles/harm.js';
import { shielded, underDome } from '../miracles/shield.js';
import { flee, hurt, leaveTown } from '../people.js';
import { begin } from '../people/day.js';
import { canFlee } from '../people/react.js';
import { onLand } from '../physics.js';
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

// ---------- hailstorm ----------

const roof = (b) => !b.site && !['field', 'meadow', 'wall', 'strongWall', 'lamp', 'column', 'pillory', 'well', 'fertility', 'nameWell', 'graveyard'].includes(b.type);

const sheltered = (p, roofs) => !p.fly && !p.wall && roofs.some((b) => !edgeDist(b, p.x, p.z));

/** Look one warning period ahead. Run across the track: the cloud outruns a person on foot. */
function evacuate(sim, m, t) {
  const w = W.hailstorm;
  if (t % w.every || sim.tick >= m.until) return;
  const ahead = w.speed * Math.min(w.warn + Math.min(0, t), m.until - sim.tick - 1);
  const s = isin(m.rot), c = icos(m.rot), end = at(m, m.rot, ahead);
  const roofs = sim.near(m.x, m.z, ahead + w.r + FAR, 'building').filter(roof);
  for (const p of sim.near(m.x, m.z, ahead + w.r, 'person')) {
    if (!canFlee(sim, p) || allied(sim, m.god, ownerOf(sim, p))) continue;
    const dx = p.x - m.x, dz = p.z - m.z;
    const along = idiv(dx * s + dz * c, TRIG), side = dx * c - dz * s;
    const closest = along < 0 ? m : along > ahead ? end : at(m, m.rot, along);
    if (dist2(closest.x, closest.z, p.x, p.z) > w.r * w.r) continue;
    if (sheltered(p, roofs) || underDome(sim, p.x, p.z)) continue;
    // Split the centre row so the whole crowd does not try the same exit.
    const sign = Math.sign(side) || (p.id % 2 ? 1 : -1);
    // A row of buildings may block either exit. Find walkable ground beyond the
    // ice and wait there until the trailing edge has passed the original position.
    const ticks = Math.min(m.until - sim.tick, Math.max(0, -t) + idiv(Math.max(0, along + w.r), w.speed) + w.every);
    const line = at(m, m.rot, along);
    let safe = false;
    for (const dir of [sign, -sign]) {
      const edge = at(line, wrap(m.rot + dir * 1024), w.r + 2 * M);
      for (const shift of [0, -3, 3, -6, 6, -9, 9]) {
        const to = at(edge, m.rot, shift * M);
        if (!walkable(sim, to.x, to.z)) continue;
        if (begin(sim, p, 'flee', to.x, to.z, { ticks })) { safe = true; break; }
      }
      if (safe) break;
    }
    if (!safe) flee(sim, p, p.x - sign * c, p.z + sign * s);
  }
}

function hail(sim, m, t) {
  const w = W.hailstorm, hit = w.first + idiv((w.last - w.first) * t, w.ticks - w.every);
  quench(sim, m.x, m.z, w.r);
  const buildings = sim.near(m.x, m.z, w.r + FAR, 'building').filter((b) => edgeDist(b, m.x, m.z) <= w.r);
  const roofs = buildings.filter(roof);
  // A roof protects its occupants even on the volley that brings it down.
  for (const e of sim.near(m.x, m.z, w.r)) {
    if ((!isBody(e) && e.kind !== 'creature') || !isTarget(e)) continue;
    if (allied(sim, m.god, ownerOf(sim, e))) continue;
    if (isBody(e) && sheltered(e, roofs)) continue;
    harm(sim, e, hit, m.type, m.god);
  }
  for (const b of buildings) {
    if (allied(sim, m.god, ownerOf(sim, b))) continue;
    const through = harm(sim, b, hit, m.type, m.god);
    if (!through || b.type !== 'field' || b.site || !b.hp) continue;
    const ripe = b.ripe ?? 0;
    b.ripe = Math.max(0, ripe - idiv(w.crop * through, hit));
    if (b.crop) b.crop = idiv(b.crop * b.ripe, Math.max(1, ripe)) || undefined;
    b.care = 0;
  }
  sim.emit('hail', { id: m.id, x: m.x, z: m.z, hit });
}

const hailstorm = {
  evacuate,
  ticks: () => W.hailstorm.ticks,
  tick(sim, m, t) {
    const w = W.hailstorm;
    if (!(t % w.every)) hail(sim, m, t);
    const x = m.x + idiv(isin(m.rot) * w.speed, TRIG), z = m.z + idiv(icos(m.rot) * w.speed, TRIG);
    if (x < 0 || z < 0 || x >= SIZE || z >= SIZE) m.until = sim.tick + 1;
    else sim.move(m, x, z);
  },
  danger: (m) => [[m.x, m.z]],
};

export const EFFECTS = {
  siren: { ticks: () => W.siren.ticks, tick: (sim, m, t) => { if (t % W.siren.every === 0) sing(sim, m); }, danger: () => [] },
  earthquake, hailstorm, worldtree,
};
