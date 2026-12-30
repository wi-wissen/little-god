// Trees, rocks, piles and ground decoration, plus the dust, leaves and drops that belong to them.

import * as T from 'three';
import { seeded, ss } from '../kit/random.js';
import { airOf, letGo } from '../inHand.js';
import { createParticles } from '../particles.js';
import { Pool } from '../nature/pool.js';
import { Fields } from '../nature/sight.js';
import { Wild } from '../nature/wild.js';
import { drawnKind, lookOf, share } from '../nature/looks.js';
import { createFish } from '../nature/fish.js';
import { createRings } from '../nature/rings.js';
import { Scatter, look as formOf } from '../nature/scatter.js';
import { reducedMotion, uniforms } from '../nature/material.js';
import { Press } from '../nature/press.js';
import { blow, carried } from '../nature/wind.js';
import { SPIN, VARIANTS, treeModel } from '../nature/trees.js';
import { ROCKS, rockModel } from '../nature/rocks.js';
import { RESOURCES, PILE_STEPS, pileModel, pileSize } from '../nature/piles.js';

const FAR = 140; // metres; nearer if there are very many trees
const NEAR_TREES = { low: 30, medium: 160, high: 420 };
/** The full form stays this much longer (m); seconds in which one form replaces the other; metres the camera moves until distances count anew */
const HOLD = 4, SWAP = 0.5, WALK = 5, JUMP = 40;
const TURN = Math.PI / 2048, UP = new T.Vector3(0, 1, 0), LEAN = new T.Vector3(1, 0, 0), WHITE = new T.Color('#ffffff');
/** Every tree has its own hue between two tints */
const TINTS = Object.fromEntries(Object.entries({ oak: ['#ffeb9c', '#c2efae'], pine: ['#f2f7cf', '#c2e4f2'], olive: ['#fff3d2', '#d5ecee'], cypress: ['#f7f7bd', '#bfe9d6'], spruce: ['#f4f2cf', '#bfe0ea'], spruceSnow: ['#fdf8f0', '#dfeefa'], birch: ['#fff2c0', '#d8efc4'], cherry: ['#ffffff', '#ffc9da'], willow: ['#fff8d8', '#d8eed2'], char: ['#ffd9a8', '#c9c0a0'], acacia: ['#ffeb99', '#d0f0b2'], baobab: ['#ffe6ac', '#d9f7b7'], rock: ['#fff0dc', '#e6eef2'] }).map(([k, v]) => [k, v.map((c) => new T.Color(c))]));
const DRY = new T.Color('#d3caa4');
const GRAIN = { food: ['#f0cb5c', '#e2b545', '#d8bd8c'], wood: ['#8a6242', '#6a4a32', '#deb67c'], ore: ['#9a9ca6', '#7d7a80', '#e0a35a'] };
const DUST = ['#cdb88f', '#b9a27c'], CLOD = ['#6b4f36', '#5d7434', '#7d6248'], STONE = ['#8f8274', '#a79a88'], DROP = ['#dff3ff', '#a8d4e8'];
const LEAF = { oak: ['#8db547', '#a5c25a'], pine: ['#4c8a68', '#62a07a'], olive: ['#b6c3a4', '#9dab86'], cypress: ['#3f7140', '#558a50'], spruce: ['#3f6b48', '#5b8a5c'], spruceSnow: ['#e6eef6', '#3f6b48'], birch: ['#a8bd58', '#d8c860'], cherry: ['#f6b3c8', '#ffe3ea'], willow: ['#9bb45c', '#c3cf80'], char: ['#8c8148', '#4a4038'], acacia: ['#7f963c', '#9eae47'], baobab: ['#618643', '#98b34f'] };
const m4 = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), sc = new T.Vector3(), tone = new T.Color();

/** Stable number 0 … 1 from an id. */

export function createNature(ctx) {
  const { quality } = ctx, root = new T.Group(), calm = reducedMotion(), ownParticles = !ctx.world.particles;
  root.name = 'nature';
  ctx.scene.add(root);
  if (ownParticles) ctx.world.particles = createParticles(ctx);
  const dustAll = ctx.world.particles, { rnd } = seeded(99);

  /** Pools are made when the first thing needs them. */
  const pools = new Map(), casts = new Map(), models = new Map(), everything = [], simple = quality.tier === 'low' ? 'plain' : 'far';
  const pool = (key, make, capacity, cast) => {
    const map = cast ? casts : pools;
    let p = map.get(key);
    if (!p) { if (!models.has(key)) models.set(key, make()); map.set(key, (p = new Pool(root, models.get(key), { capacity, shadow: cast, only: cast }))); p.rest(); everything.push(p); }
    return p;
  };
  /** cast: the same things for the shadow map. What is in the picture is not what throws shadows, so both have their own list. */
  const poolOf = (r, near, cast = false) => {
    if (r.kind === 'tree') return near ? pool(`${r.type}${r.variant}`, () => treeModel(r.type, r.variant), 64, cast) : pool(`${r.type}far`, () => treeModel(r.type, 0, simple), 128, cast);
    if (r.kind === 'rock') return pool(`rock${r.variant}`, () => rockModel(r.variant), 32, cast);
    const { step } = pileSize(r.shown);
    return pool(`${r.type}${step}`, () => pileModel(r.type, step), 16, cast);
  };

  /** What was drawn last, by id. */
  const recs = new Map(), moving = new Set(), changing = new Set(), fields = new Fields(ctx), falling = [];
  let tick = -1, sim = null, land = null, fresh = true, hard = true, soft = false, waited = 0, alignV = -1, landV = -1, stamp = 0, motes = 0, stream = 0, builds = 0, lifts = 0;
  const eye = new T.Vector3(Infinity, 0, 0), dist = new Float32Array(64);
  const scatter = new Scatter(ctx, root), fish = createFish(ctx, root, (x, z, v) => splash(x, z, v)), wild = new Wild(ctx, root, fields);
  const press = new Press(), pressing = [];
  /** Trees close by that let petals fall */
  const shedding = [];
  let shed = 0;

  /** Rings on the water, for all views */
  const rings = ctx.world.rings = createRings(root, ctx.world);

  const loose = (e) => e.y !== undefined || !!airOf(ctx.hand, e);
  const valueOf = (e) => (e.kind === 'pile' ? e.amount : e.size);
  let look = lookOf(ctx.sim.def);
  /** A tree keeps the kind it had when it was first seen, wherever it is carried. */
  const typeOf = (e, r) => (e.kind === 'tree' ? r?.type ?? drawnKind(ctx.sim, e, look) : e.kind === 'rock' ? 'rock' : RESOURCES.includes(e.res) ? e.res : 'food');
  const scaleOf = (r) => (r.kind === 'pile' ? pileSize(Math.max(1, r.shown)).scale * (r.born ?? 1) : (r.shown / 1000) * (r.e.elder !== undefined ? 1.65 : 1) * (r.born ?? 1));
  const setYaw = (r, e) => { r.rot = e.rot; r.yaw = r.kind === 'pile' ? share(r.id) * 6.28 : e.rot * TURN; };

  /** Pose at rest: c = height of the turning point in the model, lift = its height above the place, both times the scale. */
  function restPose(r, q) {
    q.setFromAxisAngle(UP, r.yaw);
    if (r.kind === 'tree' && r.lying) { q.multiply(q2.setFromAxisAngle(LEAN, 1.3)); return [2.2, 0.55]; }
    return [0, 0];
  }

  /** Compare with the simulation, once per step. */
  function sync() {
    stamp++;
    for (const kind of ['tree', 'rock', 'pile']) for (const e of ctx.sim.all(kind)) {
      let r = recs.get(e.id);
      const value = valueOf(e), type = typeOf(e, r), lying = kind === 'tree' && !!e.uprooted;
      if (!r) {
        r = { e, id: e.id, kind, type, variant: Math.floor(share(e.id * 13) * (kind === 'rock' ? ROCKS : VARIANTS)), k: share(e.id), x: e.x, z: e.z, rot: -1, yaw: 0, shown: value, born: fresh ? 1 : 0, lying, stamp, q: new T.Quaternion(), c: 0, lift: 0, near: true, mix: 1, view: false, pool: null, slot: 0, castPool: null, castSlot: 0 };
        setYaw(r, e);
        [r.c, r.lift] = restPose(r, r.q);
        recs.set(e.id, r);
        hard = true;
        if (!fresh) moving.add(r);
      }
      r.e = e; r.stamp = stamp;
      if (r.type !== type) { r.type = type; hard = true; }
      if (r.x !== e.x || r.z !== e.z || r.lying !== lying || (r.rot !== e.rot && kind !== 'pile')) { r.x = e.x; r.z = e.z; r.lying = lying; setYaw(r, e); if (!moving.has(r)) { moving.add(r); hard = true; } }
      if (loose(e) && !moving.has(r)) { moving.add(r); hard = true; }
      if (value !== r.shown && !moving.has(r)) {
        const d = Math.abs(value - r.shown), big = kind === 'pile' ? d > 0 : d > 60;
        if (big) { moving.add(r); hard = true; } else if (d >= 10) soft = true;
      }
    }
    for (const r of recs.values()) if (r.stamp !== stamp) { recs.delete(r.id); moving.delete(r); hard = true; }
    fresh = false;
  }

  const alignOf = (r, x, z) => (r.kind === 'tree' ? formOf(ctx.align.at(x, z), r.k) : ss(0.05, 0.55, ctx.align.at(x, z)));
  function toneOf(r, x, z) {
    if (r.kind === 'pile') return WHITE;
    tone.copy(TINTS[r.type][0]).lerp(TINTS[r.type][1], share(r.id * 3 + 1)).lerp(DRY, (r.kind === 'tree' ? 0.7 : 0.2) * (1 - ss(0.45, 0.8, ctx.align.at(x, z))));
    if (r.kind === 'rock' && look.style === 'savanna') tone.multiply(look.rock);
    return tone.multiplyScalar(0.88 + share(r.id * 7) * 0.3);
  }
  /** Turn about a point c above the origin of the model, which floats lift above the place. */
  function pose(x, y, z, q, c, lift, s, off = 0) {
    v1.set(0, c * s, 0).applyQuaternion(q);
    v2.set(x - v1.x, y + lift * s + off - v1.y, z - v1.z);
    return m4.compose(v2, q, sc.setScalar(Math.max(0.001, s)));
  }
  /** On the moor half of the trees are only scrub, fallen or broken; they stay trees for the game. See NATURE_FATE in material.js. */
  const fateOf = (r) => { if (r.kind !== 'tree') return 0; const f = share(r.id * 29 + 7), n = f < 0.22 ? 1 : f < 0.36 ? 2 : f < 0.5 ? 3 : 0; return r.lying && n === 2 ? 0 : 4 * n; };
  /** Things on their way are drawn and throw shadows wherever they are. */
  function write(r, x, y, z, q, c, lift, s, off) {
    pose(x, y, z, q, c, lift, s, off);
    const a = alignOf(r, x, z), t = toneOf(r, x, z);
    poolOf(r, true).putMatrix(m4, a, t, fateOf(r));
    if (fields.sun) poolOf(r, true, true).putMatrix(m4, a, t, fateOf(r));
  }
  /** A thing at rest on ground of height y. near: full form */
  function stand(r, near, y) {
    const s = scaleOf(r), x = r.x / 1000, z = r.z / 1000;
    if (r.kind === 'tree' && !r.lying) return pose(x, y, z, q1.setFromAxisAngle(UP, near ? r.yaw : r.yaw - r.variant * SPIN), 0, 0, s, -0.1 * s);
    const [c, lift] = restPose(r, q1);
    return pose(x, y, z, q1, c, lift, s);
  }

  /** Write everything that rests and is in sight. */
  function refill() {
    builds++;
    hard = soft = false; waited = 0; alignV = ctx.align.version; landV = ctx.sim.terrain.version;
    const jump = !(eye.distanceTo(ctx.camera.position) < JUMP);
    eye.copy(ctx.camera.position);
    // Fewer detailed trees where many are close: find the radius with the right number
    dist.fill(0);
    for (const r of recs.values()) {
      const x = r.x / 1000, z = r.z / 1000;
      r.y = ctx.sim.terrain.heightAt(r.x, r.z) / 1000;
      r.field = fields.of(x, z, r.y);
      r.d = Math.hypot(x - eye.x, z - eye.z, eye.y * 0.7);
      if (r.kind === 'tree' && r.field.view) dist[Math.min(63, Math.floor(r.d / 5))]++;
    }
    let near = 0, sum = 0;
    const limit = NEAR_TREES[quality.tier] ?? 260;
    while (near < FAR && sum + dist[near / 5] <= limit) { sum += dist[near / 5]; near += 5; }
    changing.clear(); shedding.length = 0;
    for (const p of everything) p.begin();
    for (const r of recs.values()) {
      r.pool = r.castPool = null;
      const { view, cast } = r.field, seen = r.view && !jump;
      r.view = view;
      if (ctx.world.staged?.clears(r.x / 1000, r.z / 1000)) continue;
      if (moving.has(r)) { r.near = true; r.mix = 1; continue; }
      r.shown = valueOf(r.e);
      if (!view && !cast) continue;
      if (view && r.type === look.fall && r.d < 90 && !r.lying) shedding.push(r);
      r.near = r.kind !== 'tree' || (view && r.d < near + (r.near && seen ? HOLD : 0));
      const goal = r.near ? 1 : 0;
      if (!seen || !view) r.mix = goal; // nobody sees the other form
      if (r.mix !== goal) { changing.add(r); continue; }
      stand(r, r.near, r.y);
      const a = alignOf(r, r.x / 1000, r.z / 1000), t = toneOf(r, r.x / 1000, r.z / 1000);
      if (view) { r.pool = poolOf(r, r.near); r.slot = r.pool.putMatrix(m4, a, t, fateOf(r)); }
      if (cast) { r.castPool = poolOf(r, r.near, true); r.castSlot = r.castPool.putMatrix(m4, a, t, fateOf(r)); }
    }
    for (const p of everything) p.rest();
    wild.write();
  }

  /** Trees that change between the full and the simple form are drawn in both, each on its share of the pixels. */
  function swap(dt) {
    for (const r of changing) {
      const goal = r.near ? 1 : 0, y = ctx.sim.terrain.heightAt(r.x, r.z) / 1000, x = r.x / 1000, z = r.z / 1000;
      r.mix = goal ? Math.min(1, r.mix + dt / SWAP) : Math.max(0, r.mix - dt / SWAP);
      if (r.mix === goal) hard = true;
      const a = alignOf(r, x, z), t = toneOf(r, x, z);
      for (const near of [true, false]) {
        if (r.mix === (near ? 0 : 1)) continue;
        stand(r, near, y);
        poolOf(r, near).putMatrix(m4, a, t, (near ? 1 - r.mix : 2 - r.mix) + fateOf(r));
        if (r.field.cast && near === r.near) poolOf(r, near, true).putMatrix(m4, a, t, fateOf(r));
      }
    }
  }

  /** The ground changed: only what stands on it goes up or down with it. */
  function settle() {
    const { terrain } = ctx.sim;
    landV = terrain.version;
    for (const r of recs.values()) {
      if (!r.pool && !r.castPool) continue;
      const y = terrain.heightAt(r.x, r.z) / 1000, d = y - r.y;
      if (!d) continue;
      r.pool?.lift(r.slot, d); r.castPool?.lift(r.castSlot, d);
      r.y = y; lifts++;
      if (y < r.field.lo) r.field.lo = y; if (y > r.field.hi) r.field.hi = y;
    }
    for (const p of everything) p.endLift();
  }

  /** Held, flying, landing, growing and falling things. */
  function move(frame) {
    const { dt, time } = frame;
    for (const p of everything) p.beginMoving();
    swap(dt);
    for (const r of moving) {
      const { e } = r, pos = frame.pos(r.id);
      if (!pos) continue;
      const air = airOf(ctx.hand, e), held = air === 'held', fly = air === 'fly', ahead = letGo(ctx.hand, r.id), ease = 1 - Math.exp(-dt * 8), goal = valueOf(e);
      r.born = Math.min(1, r.born + dt / (r.kind === 'tree' ? 2.2 : 0.35));
      const jump = goal - r.shown;
      r.shown = Math.abs(jump) < 4 ? goal : r.shown + jump * (1 - Math.exp(-dt * 5));
      const s = scaleOf(r);
      let [c, lift] = restPose(r, q1), turn = ease;
      if (held) {
        // Hangs tilted from the hand and swings after it
        const vx = r.px === undefined ? 0 : (pos.x - r.px) / Math.max(dt, 0.001), vz = r.pz === undefined ? 0 : (pos.z - r.pz) / Math.max(dt, 0.001), m = Math.min(1, 12 / (Math.hypot(vx, vz) + 0.01));
        r.sx = (r.sx ?? 0) + (vx * m * 0.05 - (r.sx ?? 0)) * ease * 0.6; r.sz = (r.sz ?? 0) + (vz * m * 0.05 - (r.sz ?? 0)) * ease * 0.6;
        const w = calm ? 0 : 0.06, tree = r.kind === 'tree';
        q1.setFromAxisAngle(UP, r.yaw).multiply(q2.setFromAxisAngle(LEAN, (tree ? 0.5 : 0.12) + Math.sin(time * 1.7 + r.k * 6) * w));
        q1.premultiply(q2.setFromAxisAngle(v1.set(-r.sz, 0, r.sx).normalize(), Math.min(0.7, Math.hypot(r.sx, r.sz)) || 0));
        [c, lift] = [tree ? 2.2 : r.kind === 'rock' ? 1.25 : 0.6, 0];
      } else if (fly) {
        const m = ahead ?? e, vx = (m.vx ?? 0) / 100, vy = (m.vy ?? 0) / 100, vz = (m.vz ?? 0) / 100, v = Math.hypot(vx, vy, vz), h = Math.hypot(vx, vz);
        [c, lift] = r.kind === 'tree' ? [2.2, 0.55] : r.kind === 'rock' ? [0.62, 0.62] : [0.4, 0.4];
        if (h > 0.05) v1.set(vz / h, 0, -vx / h); else v1.copy(LEAN);
        q1.setFromAxisAngle(v1, Math.min(8, r.kind === 'tree' ? 0.6 + v * 0.22 : r.kind === 'rock' ? v / Math.max(0.6, s) : v * 0.3) * dt * (calm ? 0.4 : 1)).multiply(r.q);
        turn = 1;
      }
      r.q.slerp(q1, turn).normalize();
      const place = held || fly || ahead || e.y !== undefined ? pos.y : ctx.sim.terrain.heightAt(e.x, e.z) / 1000;
      // it changes between hanging and standing without a jump, see hang.js
      const before = r.py ?? ctx.sim.terrain.heightAt(e.x, e.z) / 1000;
      if (!!r.held !== held) { if (Math.abs(before - place) < 4) r.lift += (before - place) / Math.max(s, 0.1); r.held = held; }
      r.py = place;
      r.c += (c - r.c) * ease; r.lift += (lift - r.lift) * ease;
      r.px = pos.x; r.pz = pos.z;
      write(r, pos.x, place, pos.z, r.q, r.c, r.lift, s, r.kind === 'tree' && !r.lying && !held && !fly ? -0.1 * s : 0);
      if (!held && !fly && !ahead && e.y === undefined && r.born >= 1 && r.shown === goal && Math.abs(r.q.dot(q1)) > 0.99995 && Math.abs(r.c - c) < 0.02 && Math.abs(r.lift - lift) < 0.02) {
        moving.delete(r); hard = true; r.px = r.pz = r.py = undefined; r.sx = r.sz = 0; r.q.copy(q1); r.c = c; r.lift = lift;
      }
    }
    // Felled trees tip over, lie for a moment and sink away
    for (let i = falling.length - 1; i >= 0; i--) {
      const f = falling[i], { r } = f;
      f.t += dt;
      if (f.t > 4.2 || recs.get(r.id)?.kind === 'tree') { falling.splice(i, 1); continue; }
      const k = Math.min(1, f.t / 1.5), angle = 1.45 * k * k * k + (k >= 1 ? Math.sin(Math.min(1, (f.t - 1.5) * 4) * Math.PI) * -0.05 : 0), x = r.x / 1000, z = r.z / 1000;
      if (k >= 1 && !f.down) { f.down = true; const len = 5 * f.s; puff(x + f.dx * len, z + f.dz * len, 14, 2.2 * f.s); leaves(r.type, x + f.dx * len, z + f.dz * len, 1.5, 22, 2.4 * f.s); }
      q1.setFromAxisAngle(v1.set(f.dz, 0, -f.dx), angle).multiply(q2.setFromAxisAngle(UP, r.yaw));
      const sink = ss(3, 4.2, f.t);
      write(r, x, ctx.sim.terrain.heightAt(r.x, r.z) / 1000 + 0.3 * k * f.s - sink * 1.2, z, q1, 0, 0, f.s * (1 - sink * 0.6));
    }
    for (const p of everything) p.endMoving();
  }

  // ---------- effects ----------
  const groundAt = (x, z) => ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000;
  const good = (x, z) => ss(0.15, 0.6, ctx.align.at(x, z));
  function puff(x, z, count, spread = 0.7, y = groundAt(x, z)) {
    dustAll.emit({ x, y: y + 0.1, z, count, colour: good(x, z) > 0.4 ? DUST : ['#7f8794', '#5c606c'], spread, speed: 1.4 + spread * 0.6, up: 1.1, size: 0.55 + spread * 0.25, grow: 2.6, life: 1.1, gravity: -0.15, drag: 2.4, soft: 1, alpha: 0.42 });
  }
  function leaves(type, x, z, h, count, spread) {
    const evil = good(x, z) < 0.35;
    dustAll.emit({ x, y: groundAt(x, z) + h, z, count, colour: evil ? ['#5b5548', '#7d7358'] : LEAF[type] ?? LEAF.oak, spread, speed: 1.6, up: 1.6, size: 0.24, life: 2.6, gravity: 1.6, drag: 1.4 });
  }
  function splash(x, z, v) {
    const n = Math.min(60, 10 + v * 2);
    dustAll.emit({ x, y: 0.05, z, count: n, colour: DROP, spread: 0.5, speed: 1.2 + v * 0.12, up: 3 + Math.min(9, v * 0.4), size: 0.2, life: 1.6, gravity: 9.8, alpha: 0.85 });
    dustAll.emit({ x, y: 0.1, z, count: n * 0.3, colour: DROP, spread: 0.8, speed: 1, up: 1.4, size: 0.9, grow: 2, life: 0.8, gravity: 2, drag: 1, soft: 1, alpha: 0.35 });
    for (let i = 0; i < 3; i++) rings.add(x, z, 2.2 + Math.min(6, v * 0.24), 1 - i * 0.2, 2.2, i * 0.45);
  }
  function impact(x, z, v, e) {
    const k = Math.min(1, v / 25), kind = e.kind ?? ctx.sim.get(e.id ?? 0)?.kind, green = good(x, z);
    puff(x, z, Math.round(5 + 22 * k), 0.5 + 1.3 * k);
    dustAll.emit({ x, y: groundAt(x, z) + 0.1, z, count: Math.round(3 + 24 * k), colour: green > 0.4 ? CLOD : ['#2c2620', '#3f372c', '#5a5140'], spread: 0.4, speed: 1.5 + 5 * k, up: 2 + 6 * k, size: 0.2 + 0.1 * k, life: 2, gravity: 9.8, bounce: 0.3 });
    if (kind !== 'pile') dustAll.emit({ x, y: groundAt(x, z) + 0.1, z, count: Math.round(2 + 12 * k), colour: STONE, spread: 0.3, speed: 2 + 6 * k, up: 2 + 5 * k, size: 0.13, life: 2.2, gravity: 9.8, bounce: 0.45 });
    const r = recs.get(e.id);
    if (r?.kind === 'tree') leaves(r.type, x, z, 1.5, Math.round(8 + 20 * k), 1.8);
  }

  /** Grain, wood or ore between ground and hand. */
  function streams(dt) {
    const h = ctx.sim.gods[ctx.god ?? 0]?.hand;
    if (!h || (!h.scoop && !h.pouring)) { stream = 0; return; }
    const pile = h.scoop ? ctx.sim.get(h.scoop) : null, colour = GRAIN[pile?.res ?? h.res], { x, y, z } = ctx.hand.at ?? ctx.hand;
    if (!colour) return;
    stream += dt * (quality.tier === 'low' ? 45 : 110);
    const n = Math.floor(stream), size = colour === GRAIN.food ? 0.13 : 0.22;
    stream -= n;
    if (!n) return;
    if (pile) { // up into the hand in a curve
      const from = { x: pile.x / 1000, y: groundAt(pile.x / 1000, pile.z / 1000) + 0.4, z: pile.z / 1000 }, t = 0.55;
      dustAll.emit({ ...from, count: n, colour, spread: 0.5, speed: 0.5, up: 0, vx: (x - from.x) / t, vy: (y - from.y) / t + 4.9 * t, vz: (z - from.z) / t, size, life: t, gravity: 9.8 });
    } else {
      dustAll.emit({ x, y: y - 0.3, z, count: n, colour, spread: 0.25, speed: 0.6, up: 0.2, vy: -1.5, size, life: 2, gravity: 9.8 });
      if (rnd() < dt * 9) puff(x, z, 1, 0.5);
    }
  }

  /** Now and then a petal, more than one tree can lose; none in evil land. */
  function petals(dt) {
    if (!shedding.length) return;
    shed += dt * Math.min(9, 2 + shedding.length * 0.5) * (calm ? 0.25 : 1) * (quality.tier === 'low' ? 0.5 : 1);
    while (shed > 1) {
      shed -= 1;
      const r = shedding[Math.floor(rnd() * shedding.length)], x = r.x / 1000, z = r.z / 1000, s = scaleOf(r);
      if (good(x, z) > 0.6) dustAll.emit({ x, y: r.y + 4.6 * s, z, count: 1, colour: LEAF[r.type], spread: 3.2 * s, speed: 0.6, up: 0.1, ...carried(0.2), size: 0.17, life: 6, gravity: 0.55, drag: 0.5 });
    }
  }

  /** The hand and the creatures press the grass down where they are. */
  function bend(frame) {
    const { hand } = ctx, at = hand.at ?? hand;
    pressing.length = 0;
    if (hand.visible) { const high = at.y - groundAt(at.x, at.z); if (high < 6) pressing.push({ id: 'hand', x: at.x, z: at.z, r: 2.3 + 0.4 * Math.max(0, high), k: 1 - ss(2.6, 6, high) }); }
    for (const c of ctx.sim.list('creature')) {
      const p = c.fly || c.heldBy !== undefined ? null : frame.pos(c.id);
      // 2 … 12 m tall, as in trail.js
      if (p && eye.distanceTo(p) < 160) pressing.push({ id: c.id, x: p.x, z: p.z, r: 1.5 + 2.4 * Math.min(1, Math.max(0, (c.grow ?? 0) / 1000)) });
    }
    press.update(pressing, frame.dt);
  }

  return {
    /** For tests: how often resting things were written, what is in the pools. */
    get stats() { return { builds, lifts, moving: moving.size, falling: falling.length, pools, casts, changing: changing.size, fields, fish, scatter, wild, shedding: shedding.length, look }; },

    update(frame) {
      const { dt, time } = frame;
      blow(ctx.world.weather?.wind, dt, time, calm);
      bend(frame);
      uniforms.uTime.value = time;
      if (ctx.sim !== sim) { sim = ctx.sim; tick = -1; }
      if (sim.def !== land) { land = sim.def; look = lookOf(land); scatter.rebuild(); wild.settle(look); hard = true; }
      if (sim.tick !== tick) { tick = sim.tick; sync(); }
      // Taken by the hand in this very frame
      const h = ctx.hand.holding && recs.get(ctx.hand.holding);
      if (h && !moving.has(h)) { moving.add(h); hard = true; }
      if (ctx.hand.loose?.size) for (const id of ctx.hand.loose.keys()) { const r = recs.get(id); if (r && !moving.has(r)) { moving.add(r); hard = true; } }
      waited += dt;
      const other = fields.update();
      const grown = wild.update();
      if (other || hard || grown || (soft && waited > 2) || ctx.align.version !== alignV || eye.distanceToSquared(ctx.camera.position) > WALK * WALK) refill();
      else if (sim.terrain.version !== landV) settle();
      move(frame);
      scatter.update();
      streams(dt);
      fish.update(frame);
      rings.update(dt);
      petals(dt);
      // Midges drift over the moor
      const a = ctx.align.at(scatter.focus.x, scatter.focus.z);
      if (!calm && a < 0.25 && (motes += dt * 5) > 1) {
        motes = 0;
        const x = scatter.focus.x + (rnd() - 0.5) * 50, z = scatter.focus.z + (rnd() - 0.5) * 50, y = groundAt(x, z);
        if (y > 0.5) dustAll.emit({ x, y: y + 0.3, z, count: 1, colour: '#5d5644', spread: 0.5, speed: 0.4, up: 0.5, size: 0.1, life: 4, gravity: 0, soft: 0.5, alpha: 0.7 });
      }
      if (ownParticles) dustAll.update(frame);
    },

    event(e) {
      const old = recs.get(e.id ?? e.tree ?? 0), X = e.x ?? old?.x, Z = e.z ?? old?.z;
      if (!Number.isFinite(X) || !Number.isFinite(Z)) return;
      const x = X / 1000, z = Z / 1000, v = Math.abs(e.speed ?? 500) / 100;
      if (e.type === 'splash') splash(x, z, v);
      else if (e.type === 'fishLeaps') { if ((e.god ?? ctx.god) === ctx.god) fish.leap(x, z, !!e.low); }
      else if (e.type === 'impact') { if (groundAt(x, z) > 0) impact(x, z, v, e); }
      else if (e.type === 'setDown') puff(x, z, 7, 0.6);
      else if (e.type === 'treeFelled') {
        const type = old?.type ?? e.species;
        leaves(type, x, z, 4, 16, 2);
        if (old?.kind === 'tree' && !old.lying && !moving.has(old)) { const t = share(old.id * 31) * 6.28; falling.push({ r: old, t: 0, s: scaleOf(old), dx: Math.sin(t), dz: Math.cos(t) }); }
      }
    },

    rebuild() { recs.clear(); moving.clear(); changing.clear(); fields.clear(); press.clear(); fish.rebuild(); land = null; falling.length = 0; rings.clear(); fresh = hard = true; tick = -1; dustAll.clear?.(); },

    dispose() {
      for (const p of everything) p.dispose();
      fish.dispose(); wild.dispose();
      scatter.dispose();
      rings.dispose(); delete ctx.world.rings;
      if (ownParticles) { dustAll.dispose(); delete ctx.world.particles; }
      ctx.scene.remove(root);
    },
  };
}
