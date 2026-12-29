// Decoration of the ground around the point the camera looks at. Same place, same things: seeded per field of 16 m.
// Every field has its own block of instances. When the ground changes, only the fields concerned grow anew, a few per
// frame, and keep their old plants until then. Only fields in the picture are written; the others stay ready.

import * as T from 'three';
import { clamp, seeded, ss } from '../kit/random.js';
import { GRID, SIZE, STEP, noise } from '../../sim/terrain.js';
import { BlockPool } from './pool.js';
import { bushModel, flowerModel, grassModel, pebbleModel, thistleModel } from './ground.js';
import { flowerOf } from './leaves.js';
import { lookOf } from './looks.js';
import { uniforms } from './material.js';
import { FIELD_SIZE, Sight } from './sight.js';
import { Sward, FOOT, bareAt, bloomAt, edgeAt, roadBeside, wallAt } from './sward.js';

const CELL = FIELD_SIZE, STRIDE = 8; // type x y z rot scale colour k
const GRASS = 0, FLOWER = 1, BUSH = 2, PEBBLE = 3, THISTLE = 4;
/** Tries per field at full density */
/** Radius around things of the story that is kept free (prop → metres) */
const BUILT = { redhut: 9, gallery: 5, breadstand: 4, foundation: 7 };
const TRIES = [360, 100, 5, 7, 8];
/** Smallest size and what chance adds */
const SIZES = [[0.5, 0.6], [1, 0.55], [0.6, 0.9], [0.7, 1.5], [0.6, 0.8]];
const RADIUS = { low: 45, medium: 64, high: 82 };
const WHITE = new T.Color('#ffffff');
const colour = new T.Color(), dir = new T.Vector3(), aim = new T.Vector3();
/** Work per frame: fields whose ground is compared, grown anew, written */
const CHECKS = 40, GROWS = 2, WRITES = 5;
const FIELDS = SIZE / 1000 / CELL, STEPS = (CELL * 1000) / STEP;

/** Form and colour of single plants: they turn one after the other. k: 0 … 1, own to each thing. Neutral land is still green. */
export const look = (align, k) => clamp((align - 0.02 - 0.18 * k) / 0.3);

export class Scatter {
  constructor(ctx, parent) {
    this.ctx = ctx;
    this.look = lookOf(ctx.sim.def);
    this.radius = RADIUS[ctx.quality.tier] ?? 64;
    /** Radius now: from high above tufts are only specks, so there are fewer. chosen: radius the fields were chosen for */
    this.reach = this.chosen = this.radius;
    this.fields = new Map();
    this.eye = new Sight();
    this.seen = [];
    this.pools = [grassModel(), flowerModel(), bushModel(), pebbleModel(), thistleModel()].map((m, i) => new BlockPool(parent, m, { capacity: Math.round([26000, 1500, 260, 280, 900][i] * ctx.quality.scatter), shadow: false }));
    /** Dense grass around the camera */
    this.sward = new Sward(ctx, parent);
    this.focus = new T.Vector3(Infinity, 0, Infinity);
    this.all = true;
    /** Rises when ground, buildings or roads changed somewhere */
    this.era = 0;
    /** Work done so far, for tests */
    this.work = { checked: 0, grown: 0, written: 0 };
  }

  /** Where the camera looks at the ground. */
  aim(out) {
    const { camera, sim } = this.ctx, p = camera.position;
    camera.getWorldDirection(dir);
    let y = 0;
    for (let i = 0; i < 2; i++) {
      const t = clamp(dir.y < -0.02 ? (p.y - y) / -dir.y : 80, 0, 160);
      out.copy(p).addScaledVector(dir, t);
      y = Math.max(0, sim.terrain.heightAt(Math.round(out.x * 1000), Math.round(out.z * 1000)) / 1000);
    }
    out.y = y;
    return out;
  }

  rebuild() { this.look = lookOf(this.ctx.sim.def); this.fields.clear(); for (const p of this.pools) p.clear(); this.sward.clear(); this.all = true; }

  update() {
    const { ctx, focus } = this, f = this.aim(aim), mask = ctx.world?.groundMask, r = this.reach = this.radius * (1 - 0.45 * ss(100, 158, f.distanceTo(ctx.camera.position))), ground = `${ctx.sim.terrain.version}|${ctx.sim.count('building')}|${mask?.version ?? (mask ? 1 : 0)}`;
    uniforms.uFocus.value.set(f.x, f.z, r);
    if (ground !== this.ground) { this.ground = ground; this.era++; }
    const moved = Math.hypot(f.x - focus.x, f.z - focus.z);
    // First look or a jump to another place: everything at once
    const all = this.all || !(moved < this.radius);
    this.all = false;
    const far = all || moved > 2 || Math.abs(r - this.chosen) > 1;
    if (far) { focus.copy(f); this.chosen = r; this.choose(); }
    if (this.eye.aim(this.ctx.camera) || far) this.sort();
    this.tend(all);
    this.sward.update(this.seen, this.look, all);
  }

  /** Which fields are in sight? Plants near the edge are so small that whole fields may come and go. */
  choose() {
    const { focus: f, fields } = this, r = this.reach * 0.95 + 2, at = (v) => clamp(Math.floor(v / CELL), 0, FIELDS - 1), seen = new Set();
    for (let j = at(f.z - r); j <= at(f.z + r); j++) for (let i = at(f.x - r); i <= at(f.x + r); i++) {
      const dx = Math.max(i * CELL - f.x, 0, f.x - (i + 1) * CELL), dz = Math.max(j * CELL - f.z, 0, f.z - (j + 1) * CELL);
      if (dx * dx + dz * dz < r * r) seen.add(j * FIELDS + i);
    }
    this.seen = [];
    for (const [key, d] of fields) if (!seen.has(key)) { d.view = false; if (d.blocks) this.pull(d); }
    if (fields.size > 500) for (const [key, d] of fields) if (!d.blocks) fields.delete(key);
    for (const key of seen) { const d = this.field(key % FIELDS, Math.floor(key / FIELDS)); d.far = Math.hypot((d.i + 0.5) * CELL - f.x, (d.j + 0.5) * CELL - f.z); this.seen.push(d); }
  }

  /** What is in the picture comes first, then the nearest. */
  sort() {
    for (const d of this.seen) {
      d.view = this.eye.sees(d.i * CELL, d.j * CELL, d.lo, d.hi, d.view, 2);
      if (!d.view && d.blocks) this.pull(d);
    }
    this.seen.sort((a, b) => b.view - a.view || a.far - b.far);
  }

  /** Take the plants of a field out of the picture. */
  pull(d) { d.blocks.forEach((b, t) => this.pools[t].release(b.start, b.len)); d.blocks = null; }

  /** Bring the fields in sight up to date, nearest first. @param {boolean} all without limit */
  tend(all) {
    const { era, work, ctx: { align } } = this;
    let checks = all ? Infinity : CHECKS, grows = all ? Infinity : GROWS, writes = all ? Infinity : WRITES, idle = true;
    for (const d of this.seen) {
      if (d.era !== era && checks > 0) { checks--; this.check(d); }
      if (d.era !== era) idle = false;
      if (d.stale) {
        idle = false;
        if (grows <= 0 || (d.view && writes <= 0)) continue; // the old plants stay until then
        grows--; this.sow(d);
      }
      if (d.view && d.data && (d.align !== align.version || !d.blocks)) {
        idle = false;
        if (writes <= 0) continue;
        writes--; work.written++; this.write(d);
      }
    }
    if (idle) this.tidy();
  }

  /** Has anything changed that the plants of this field depend on? */
  check(d) {
    const { ctx: { sim, world }, work } = this, h = sim.terrain.heights, mask = world?.groundMask;
    let s = 17, lo = 1e9, hi = -1e9;
    // Slopes look one metre over the edge
    for (let j = Math.max(0, d.j * STEPS - 1); j <= Math.min(GRID - 1, (d.j + 1) * STEPS + 1); j++) for (let k = j * GRID + Math.max(0, d.i * STEPS - 1), to = j * GRID + Math.min(GRID - 1, (d.i + 1) * STEPS + 1); k <= to; k++) { const y = h[k]; s = Math.imul(s ^ y, 16777619) + 1; if (y < lo) lo = y; if (y > hi) hi = y; }
    d.lo = lo / 1000; d.hi = hi / 1000;
    if (mask) {
      const n = (mask.size * CELL * 1000) / SIZE;
      for (let j = Math.floor(d.j * n); j < (d.j + 1) * n; j++) for (let i = Math.floor(d.i * n); i < (d.i + 1) * n; i++) { const k = (j * mask.size + i) * 4; s = Math.imul(s ^ (mask.data[k] > 60 ? 64 : mask.data[k + 1] >> 5) ^ (mask.base && mask.base.data[k / 2] < 100 ? 128 : 0), 16777619) + 1; }
    }
    // Houses push thickets away
    const houses = sim.count('building');
    if (houses !== d.houses) { d.houses = houses; d.near = sim.near((d.i + 0.5) * CELL * 1000, (d.j + 0.5) * CELL * 1000, 23000, 'building').reduce((sum, b) => sum + b.id, 0); }
    s = Math.imul(s ^ d.near, 16777619) + (mask ? 1 : 0);
    if (s !== d.sum) { d.sum = s; d.stale = true; }
    d.era = this.era;
    work.checked++;
  }

  sow(d) { d.data = this.grow(d.i, d.j); d.stale = false; d.align = -1; this.work.grown++; }

  /** Put the plants of a field into its blocks. */
  write(d) {
    const { ctx: { align }, pools } = this, { data } = d, blocks = d.blocks ?? pools.map(() => null);
    d.align = align.version;
    d.blocks = blocks;
    let o = 0;
    pools.forEach((pool, type) => { // plants are sorted by type
      const from = o;
      let n = 0;
      for (; o < data.length && data[o] === type; o += STRIDE) if (this.sizeOf(data, o) >= 0.03) n++;
      blocks[type] = pool.replace(blocks[type], n, (p) => {
        for (let q = from; q < o; q += STRIDE) {
          const s = this.sizeOf(data, q);
          if (s < 0.03) continue;
          const x = data[q + 1], z = data[q + 3], a = align.at(x, z);
          if (type === GRASS) colour.setScalar(0.9 + 0.2 * data[q + 6]); // the rest is that of the ground, see meadow.js
          else if (type === FLOWER) colour.setRGB(data[q + 6], 0.85 + 0.3 * data[q + 7], 0);
          else if (type === PEBBLE) colour.copy(this.look.rock); else if (type === BUSH) colour.copy(this.look.shrub[0]).multiplyScalar(1.2); else colour.copy(WHITE);
          p.put(x, data[q + 2], z, data[q + 4], type === BUSH ? [s * 1.25, s * 0.62, s * 1.25] : s, type === THISTLE ? 0 : look(a, data[q + 7]), colour);
        }
      });
    });
  }

  sizeOf(d, o) {
    const type = d[o], s = d[o + 5], k = d[o + 7];
    if (type === BUSH || type === PEBBLE) return s;
    const a = this.ctx.align.at(d[o + 1], d[o + 3]);
    if (type === FLOWER) return s * ss(k * 0.62 + 0.28, k * 0.62 + 0.4, a);
    if (type === THISTLE) return s * (1 - ss(0.08, 0.3, a - k * 0.12));
    return s * (0.72 + 0.28 * look(a, k));
  }

  /** Nothing else to do: move fields from the end into gaps, so that few empty places are drawn. */
  tidy() {
    this.pools.forEach((p, t) => {
      if (p.count - p.used <= 20 + p.count * 0.05) return;
      let last = null;
      for (const d of this.seen) if (d.blocks && (!last || d.blocks[t].start > last.blocks[t].start) && p.fits(d.blocks[t])) last = d;
      if (!last) { const next = this.seen.find((d) => d.blocks && p.behind(d.blocks[t])); if (next) next.blocks[t] = p.slide(next.blocks[t]); return; }
      const { start, len } = last.blocks[t];
      last.blocks[t] = p.shift(start, len);
    });
  }

  /** Trees close by and no house? */
  thicket(x, z) { const { sim } = this.ctx; return sim.near(x, z, 9000, 'tree').length > 0 && !sim.near(x, z, 14000, 'building').length; }

  field(i, j) {
    const key = j * FIELDS + i;
    let d = this.fields.get(key);
    if (!d) this.fields.set(key, (d = { i, j, data: null, stale: true, sum: null, era: -1, align: -1, blocks: null, houses: -1, near: 0, far: 0, view: false, lo: 0, hi: 40 }));
    return d;
  }

  /** No stones and bushes before what the story has put there to be seen */
  before(x, z) { const { props = [] } = this.ctx.sim.def; for (const p of props) if (BUILT[p.type] && (p.x / 1000 - x) ** 2 + (p.z / 1000 - z) ** 2 < BUILT[p.type] ** 2) return true; return false; }

  grow(i, j) {
    const { look } = this, snow = this.ctx.sim.def.terrain.snow ?? 36_000, { ctx: { sim: { terrain }, quality, world } } = this, out = [], size = SIZE / 1000, mask = world?.groundMask, { rnd, rr } = seeded(1 + ((((i + 64) * 7919 + (j + 64) * 104729) >>> 0) % 2147483000));
    this.verge(i, j, out, mask, { rnd, rr });
    TRIES.forEach((tries, type) => {
      // Bushes: here and there a low thicket at the edge of the wood
      const bush = type === BUSH, cx = rr(3, CELL - 3), cz = rr(3, CELL - 3);
      if (bush && (rnd() > 0.45 || !this.thicket(Math.round((i * CELL + cx) * 1000), Math.round((j * CELL + cz) * 1000)))) return;
      for (let n = Math.round(tries * (bush ? 1 : quality.scatter) * (type === GRASS ? look.lush : 1)); n > 0; n--) {
        const x = i * CELL + (bush ? cx + rr(-2.4, 2.4) : rnd() * CELL), z = j * CELL + (bush ? cz + rr(-2.4, 2.4) : rnd() * CELL), rot = rr(0, 6.28), k = rnd(), pick = rnd(), size01 = rnd();
        if (x < 1 || z < 1 || x > size - 1 || z > size - 1) continue;
        const X = Math.round(x * 1000), Z = Math.round(z * 1000), h = terrain.heightAt(X, Z);
        if (h < (type === PEBBLE ? 150 : 900)) continue;
        if (type < BUSH && h > snow + (pick - 1.2) * 5000) continue;
        if (type !== GRASS && type !== FLOWER && this.before(x, z)) continue;
        const slope = terrain.slopeAt(X, Z);
        if (slope > (type === PEBBLE ? 700 : 480)) continue;
        if (wallAt(mask, x, z) < (type === GRASS ? FOOT : 0.4) || bareAt(mask, x, z, pick) || (type === PEBBLE && roadBeside(mask, x, z))) continue;
        const patch = noise(5, X, Z, 14000) / 1000;
        // Meadows full of flowers, elsewhere few
        if (type === FLOWER && bloomAt(X, Z) + pick * 0.16 < 0.61) continue; // flowers stand together
        if (type === GRASS && h < 1300 && (h - 900) / 400 < pick) continue;
        if (type === PEBBLE && h > 1300 && pick < 0.6) continue;
        // Tall tufts stand in groups, few between them
        const group = type === GRASS ? ss(430, 620, noise(9, X, Z, 5000)) : 1;
        if (group < pick * 0.85) continue;
        const tone = Math.sin(x * 0.13) * Math.sin(z * 0.11) * 0.5 + 0.5;
        out.push(type, x, h / 1000 - 0.03, z, rot, (SIZES[type][0] + size01 * SIZES[type][1]) * (type === GRASS ? look.tall * (0.75 + 0.55 * group) * (mask ? 1 - 0.5 * edgeAt(mask, x, z) : 1) : type === PEBBLE && pick > 0.93 ? 2.6 : 1), type === FLOWER ? flowerOf(look.petals[Math.floor((patch * 7 + pick * 1.8) % look.petals.length)]) : clamp(tone + (pick - 0.5) * 0.4), k);
      }
    });
    return Float32Array.from(out);
  }

  /** Real tufts along the edge of a road, close together. */
  verge(i, j, out, mask, { rnd, rr }) {
    const { ctx: { sim: { terrain }, quality }, look } = this, size = SIZE / 1000;
    if (!mask) return;
    const at = (x, z) => mask.data[(clamp(Math.floor((z / size) * mask.size), 0, mask.size - 1) * mask.size + clamp(Math.floor((x / size) * mask.size), 0, mask.size - 1)) * 4];
    let any = false;
    for (let a = 0; a <= CELL && !any; a += 1) for (let b = 0; b <= CELL && !any; b += 1) any = at(i * CELL + a, j * CELL + b) > 60;
    if (!any) return;
    for (let n = Math.round(1700 * quality.scatter); n > 0; n--) {
      const x = i * CELL + rnd() * CELL, z = j * CELL + rnd() * CELL, rot = rr(0, 6.28), k = rnd(), pick = rnd(), s = rr(0.5, 1.05);
      if (x < 1 || z < 1 || x > size - 1 || z > size - 1 || at(x, z) > 60 || wallAt(mask, x, z) < FOOT || Math.max(at(x - 0.9, z), at(x + 0.9, z), at(x, z - 0.9), at(x, z + 0.9)) <= 60) continue;
      const h = terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000));
      if (h > 900) out.push(GRASS, x, h / 1000 - 0.03, z, rot, s * look.tall, clamp(0.3 + pick * 0.4), k);
    }
  }

  dispose() { for (const p of this.pools) p.dispose(); this.sward.dispose(); }
}
