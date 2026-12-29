// What grows and lies on empty land and can be seen from afar: beds of flowers in clearings, shrubs, boulders, reeds at the shore.
// Seeded per land. The simulation does not know them, so they give way to houses and roads and lie flat on changed ground.

import * as T from 'three';
import { lerp, seeded, ss } from '../kit/random.js';
import { SIZE } from '../../sim/terrain.js';
import { Sketch } from './sketch.js';
import { STONE, outward, stand, stone } from './ground.js';
import { flowerOf, hue, tinted } from './leaves.js';
import { foliage, solid } from './material.js';
import { look as formOf } from './scatter.js';
import { Pool } from './pool.js';
import { blockModel } from './rocks.js';

const { cos, sin, PI } = Math, LAND = SIZE / 1000;
const model = (sk, material) => ({ parts: [{ geometry: sk.build(), material }] });
export const BED = 0, SHRUB = 1, BOULDER = 2, REED = 3, BLOCK = 4, SLAB = 5;
/** Blocks that have come down from the walls of a land: most of them, per quality */
const FALLEN = { low: 0, medium: 220, high: 320 };
/** Share of the numbers in looks.js; metres at which things begin to shrink and are gone */
const SHARE = { low: 0.45, medium: 1, high: 1.4 }, REACH = { low: [100, 170], medium: [190, 290], high: [240, 360] };
/** Lands with steep ground around the town: this share of the flower beds and of the shrubs is laid near it first, so that it stays in bloom. The number is the same */
const HOME = { fjell: [0.02, 0.09], highfjell: [0.2, 0.27] };
/** Fields of ground compared per frame when something was built or raised */
const CHECKS = 60;

/** Evil tint, see ground.js */
const cold = () => hue('#6b5a3c');

/** Wild flowers beside each other, about 3 m wide; which ones is in the instance colour. Evil: bracken, cotton grass and heather, see foliage_land.py. */
export function bedModel() {
  const sk = new Sketch(), { rr } = seeded(61);
  for (let i = 0; i < 17; i++) { const t = i * 2.4, d = Math.sqrt((i + 0.5) / 17) * 1.5; stand(sk, { cell: 'flower', n: 2, wide: rr(0.27, 0.36) * (1.1 - d * 0.15), x: cos(t) * d, z: sin(t) * d, turn: rr(0, 3), low: 0.75, ec: hue('#6b5a3c', '#8f8470'), sway: 0.06 }); }
  return model(sk, foliage({ pick: 'flower', bark: false }));
}

/** Low cushion of twigs in the colour of the instance. Evil: bare twigs with a few rusty leaves. */
export function shrubModel() {
  const sk = new Sketch(), { rr } = seeded(67), q = new T.Quaternion(), eq = new T.Quaternion(), mid = new T.Vector3(0, -0.1, 0);
  for (let i = 0; i < 4; i++) { const t = i * 1.57 + 0.4, x = cos(t), z = sin(t); sk.limb({ path: [[0, 0, 0], [x * 0.3, 0.25, z * 0.3], [x * 0.5, 0.4, z * 0.5]], r: [0.04, 0.03, 0.01], evil: { path: [[0, 0, 0], [x * 0.4, 0.4 + (i % 2) * 0.15, z * 0.4], [x * 0.5, 0.75 + (i % 2) * 0.25, z * 0.5]], r: [0.05, 0.03, 0.006] }, n: 3, c: '#6a553c', ec: '#4a3f35', tip: '#6f6048' }); }
  for (let i = 0; i < 24; i++) {
    const y = 0.97 - (i / 24) * 0.95, t = i * 2.4, s = Math.sqrt(1 - y * y), v = new T.Vector3(cos(t) * s, y, sin(t) * s), k = 1.05 + y * 0.4;
    outward(q, v, rr(0.3, 0.9), t); outward(eq, new T.Vector3(cos(t), 0.8, sin(t)).normalize(), 1.1, t);
    sk.card({ at: new T.Vector3(v.x * 0.68, 0.2 + v.y * 0.36, v.z * 0.68), size: 0.34, q, round: mid, cell: 'olive', c: tinted('olive', [k, k, k]), low: 0.7, e: new T.Vector3(cos(t) * 0.42, 0.42 + (i % 4) * 0.08, sin(t) * 0.42), es: i % 3 ? 0 : 0.32, eq, ec: cold(), sway: 0.03 });
  }
  return model(sk, foliage());
}

/** One large stone and two small ones, half in the ground, with grass at their feet. Evil: wet and dark with yellow-green lichen. */
export function boulderModel() {
  const sk = new Sketch(), grass = new Sketch();
  [[0, 0, 0.95, 0.4, '#a29684'], [1.1, 0.35, 0.46, 1.9, '#8f8474'], [-0.6, 0.95, 0.32, 3.1, '#b3a895']].forEach(([x, z, s, r, c], i) => {
    sk.add(stone(41 + i, i ? 0 : 1, 0.72), STONE.good(c), STONE.evil, [[x, s * 0.16, z], [0.06, r * 2, 0], [s, s * 0.95, s * 0.86]], [[x, s * 0.14, z], [0.2, r * 2, 0.14], [s * 1.02, s * 0.8, s * 0.88]], { tint: 1 });
    for (let k = 0; k < (i ? 2 : 6); k++) { const t = k * (i ? 2.6 : 1.05) + r, d = s * (1 + 0.08 * (k % 3)); stand(grass, { cell: 'grass', n: 2, wide: 0.26 + 0.05 * (k % 2), x: x + cos(t) * d, z: z + sin(t) * d * 0.88, turn: t, c: [1.22, 1.2, 1.05], low: 0.55, ec: [1.5, 1.28, 0.9], elow: 0.34 }); }
  });
  return { parts: [...model(sk, solid({ stone: true })).parts, ...model(grass, foliage({ pick: 'tuft', bark: false, meadow: 'tuft' })).parts] }; // in the colour of the ground
}

/** Clump of reeds with some cattails, as tall as a man. Evil: brown, many of them broken. */
export function reedModel() {
  const sk = new Sketch(), { rr } = seeded(71);
  // A few tall ones in the middle, lower and more slanting ones around them, so that no clump ends in a straight line
  for (let i = 0; i < 9; i++) { const t = i * 2.4 + rr(-0.4, 0.4), k = i / 8, d = Math.sqrt((i + 0.4) / 9) * rr(0.9, 1.5); stand(sk, { cell: 'reed', n: 2, wide: lerp(0.68, 0.3, k) * rr(0.82, 1.18), tall: 2, x: cos(t) * d, z: sin(t) * d, y: -0.3, turn: rr(0, 3), low: 0.7, ec: cold(), elow: 0.45, sway: 0.16, lean: 0.05 + 0.14 * k, tint: 0 }); }
  return model(sk, foliage({ bark: false }));
}
const MODELS = [bedModel, shrubModel, boulderModel, reedModel, () => blockModel(0), () => blockModel(1)];

/** Where things stand: seeded, in groups. @returns {{ type: number, x: number, z: number, rot: number, s: number, k: number, tone: number }[]} */
export function layWild(sim, look, share) {
  const { terrain } = sim, { rnd, rr } = seeded(1 + ((sim.def.terrain?.seed ?? 5) * 7919) % 2147483000), out = [], mm = (v) => Math.round(v * 1000);
  // Nothing but stones lies in the snow
  const snow = sim.def.terrain?.snow ?? 36_000, fits = [
    (h, s) => h > 1300 && h < snow - 1500 && s < 260, (h, s) => h > 1200 && h < snow && s < 480, (h, s) => h > 900 && s < 700, (h, s) => h > -420 && h < 450 && s < 700,
  ];
  // The shore is narrow: collect it instead of hitting it by chance
  const shore = [];
  for (let z = 3; z < LAND - 3; z += 3) for (let x = 3; x < LAND - 3; x += 3) if (fits[REED](terrain.heightAt(mm(x), mm(z)), 0)) shore.push([x, z]);
  const town = sim.def.places?.town, near = HOME[sim.def.id];
  look.wild.forEach((number, type) => {
    const home = town ? near?.[type] ?? 0 : 0;
    // Reeds: many small beds along the water; the others: loose groups
    const n = Math.round(number * share), group = [15, 6, 4, 14][type], wide = [9, 13, 7, 6][type], ok = (x, z) => x > 2 && z > 2 && x < LAND - 2 && z < LAND - 2 && fits[type](terrain.heightAt(mm(x), mm(z)), terrain.slopeAt(mm(x), mm(z)));
    for (let made = 0, tries = 0; made < n && tries < n * 6 + 60; tries++) {
      if (type === REED && !shore.length) return;
      let cx, cz;
      if (type === REED) [cx, cz] = shore[Math.floor(rnd() * shore.length)];
      else if (made < n * home) { const t = rr(0, 2 * PI), d = 18 + 78 * Math.sqrt(rnd()); cx = town.x / 1000 + cos(t) * d; cz = town.z / 1000 + sin(t) * d; }
      else { cx = rr(6, LAND - 6); cz = rr(6, LAND - 6); }
      const tone = rnd();
      if (!ok(cx, cz)) continue;
      for (let i = 0, most = Math.round(group * (type === REED ? rr(0.15, 1.5) : rr(0.5, 1.3))); i < most && made < n; i++) {
        const t = rr(0, 2 * PI), d = Math.sqrt(rnd()) * wide, x = cx + cos(t) * d, z = cz + sin(t) * d;
        if (!ok(x, z)) continue;
        // Reeds: tall in the middle of a bed, low and thin at its rim
        const size = type === REED ? rr(0.5, 1.5) * (1.1 - 0.5 * (d / wide) ** 2) : rr(0.7, 1.35) * (type === BOULDER && rnd() < 0.2 ? 1.7 : 1);
        out.push({ type, x, z, rot: rr(0, 6.28), s: size, k: rnd(), tone: rnd() < 0.7 ? tone : rnd() });
        made++;
      }
    }
  });
  // Whoever fishes has a clear view of his float
  const rods = (sim.def.props ?? []).filter((p) => p.type === 'rod');
  return rods.length ? out.filter((o) => (o.type !== REED && o.type !== SHRUB) || !rods.some((p) => (p.x / 1000 - o.x) ** 2 + (p.z / 1000 - o.z) ** 2 < 49)) : out;
}

/** Below walls of rock and on their ledges: large blocks at the foot, small ones further out. @param {number} most @returns {any[]} as layWild */
export function layFallen(sim, most) {
  const { terrain: t } = sim, { rnd, rr } = seeded(3 + ((sim.def.terrain?.seed ?? 5) * 6173) % 2147483000), foot = [], out = [], mm = (v) => Math.round(v * 1000);
  for (let z = 6; z < LAND - 6; z += 3) for (let x = 6; x < LAND - 6; x += 3) {
    const h = t.heightAt(mm(x), mm(z)); if (h < 1500 || t.slopeAt(mm(x), mm(z)) > 620) continue;
    // Which way is the wall, and how far?
    for (const d of [4, 9, 15]) { let up = null; for (let i = 0; i < 8 && !up; i++) { const a = (i * PI) / 4, X = mm(x + cos(a) * d), Z = mm(z + sin(a) * d); if (t.heightAt(X, Z) > h + d * 550 && t.slopeAt(X, Z) > 850) up = a; } if (up !== null) { foot.push([x, z, d]); break; } }
  }
  for (let tries = 0; foot.length && out.length < Math.min(most, foot.length / 3) && tries < most * 4; tries++) {
    const [cx, cz, d] = foot[Math.floor(rnd() * foot.length)], tone = rnd();
    for (let i = 0, n = 1 + Math.floor(rnd() * (d > 8 ? 5 : 3)); i < n; i++) {
      const x = cx + rr(-3, 3), z = cz + rr(-3, 3); if (t.slopeAt(mm(x), mm(z)) > 700) continue;
      const big = d < 8 ? rr(1.2, 3.2) : d < 12 ? rr(0.6, 1.7) : rr(0.3, 0.9);
      out.push({ type: rnd() < 0.62 ? BLOCK : SLAB, x, z, rot: rr(0, 6.28), s: i ? big * 0.55 : big, k: rnd(), tone });
    }
  }
  return out;
}

const colour = new T.Color(), /** the picture of a boulder is brown */ BLOCK_TINT = new T.Color(3.0, 3.25, 3.7);
/** Drawing of all this; one draw call per type. */
export class Wild {
  /** @param {any} ctx @param {T.Object3D} root @param {any} fields from sight.js */
  constructor(ctx, root, fields) {
    Object.assign(this, { ctx, root, fields, pools: [], things: [], at: 0, era: '' });
    this.tier = ctx.quality.tier; this.reach = REACH[this.tier] ?? REACH.medium;
  }

  /** Another land */
  settle(look) {
    this.look = look;
    this.things = [...layWild(this.ctx.sim, look, SHARE[this.tier] ?? 1), ...layFallen(this.ctx.sim, FALLEN[this.tier] ?? 0)];
    for (const w of this.things) this.check(w);
    this.at = this.things.length; this.era = this.now();
  }

  now() { const { sim, world } = this.ctx; return `${sim.terrain.version}|${sim.count('building')}|${world?.groundMask?.version ?? 0}`; }

  /** Ground, houses and roads. @returns {boolean} has anything changed? */
  check(w) {
    const { sim, world } = this.ctx, X = Math.round(w.x * 1000), Z = Math.round(w.z * 1000), h = sim.terrain.heightAt(X, Z), y = h / 1000, mask = world?.groundMask, { y: was, off } = w;
    w.off = (w.type === REED ? h < -900 || h > 1200 : h < 500) || sim.near(X, Z, 9000, 'building').length > 0;
    if (mask && !w.off) { const n = mask.size / LAND, k = (Math.floor(w.z * n) * mask.size + Math.floor(w.x * n)) * 4; w.off = mask.data[k] > 40 || mask.data[k + 1] > 90; }
    w.y = y;
    if (was !== y || !w.field) w.field = this.fields.of(w.x, w.z, y);
    return was !== y || off !== w.off;
  }

  /** @returns {boolean} must it be written again? */
  update() {
    const era = this.now(), n = this.things.length;
    if (era !== this.era) { this.era = era; this.at = 0; }
    let change = false;
    for (let i = 0; i < CHECKS && this.at < n; i++) change = this.check(this.things[this.at++]) || change;
    return change;
  }

  colourOf(w) {
    const { look } = this, { type, tone, k } = w;
    if (type === REED) return colour.setScalar(1);
    const list = type === BED ? look.petals : look.shrub;
    if (type === BED) return colour.setRGB(flowerOf(list[Math.floor(tone * list.length) % list.length]), 0.85 + k * 0.3, 0);
    if (type === BLOCK || type === SLAB) colour.copy(look.stone[1]).lerp(look.stone[0], 0.3 * tone).multiply(BLOCK_TINT); else if (type === BOULDER) colour.copy(look.rock); else colour.copy(list[Math.floor(tone * list.length) % list.length]);
    return colour.multiplyScalar(0.85 + k * 0.3);
  }

  /** Write what is in the picture; far away things are smaller and then gone. */
  write() {
    const { camera, align } = this.ctx, { x, y, z } = camera.position, [from, to] = this.reach;
    for (const p of this.pools) p?.begin();
    for (const w of this.things) {
      if (w.off || !w.field.view) continue;
      const s = w.s * (1 - ss(from, to, Math.hypot(w.x - x, w.y - y, w.z - z)));
      if (s < 0.08) continue;
      const p = this.pools[w.type] ??= new Pool(this.root, MODELS[w.type](), { capacity: 64, shadow: false });
      p.put(w.x, w.y - (w.type >= BLOCK ? 0.18 * s : 0.05), w.z, w.rot, w.type >= BLOCK ? [s * (0.8 + 0.6 * w.k), s * (0.75 + 0.6 * ((w.k * 7) % 1)), s * (1.35 - 0.5 * w.k)] : s, formOf(align.at(w.x, w.z), w.k), this.colourOf(w));
    }
    for (const p of this.pools) p?.rest();
  }

  dispose() { for (const p of this.pools) p?.dispose(); }
}
