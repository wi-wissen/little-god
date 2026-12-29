// The low lawn around the camera, with clover and herbs in it. It belongs to the fields of the ground decoration (scatter.js): grown when the
// camera comes near, taken away when it leaves. Every piece ends at its own distance (NATURE_NEAR in material.js) and takes its colour from the
// ground (meadow.js), so the meadow passes softly into the ground.

import * as T from 'three';
import { clamp, seeded, ss } from '../kit/random.js';
import { SIZE, noise } from '../../sim/terrain.js';
import { herbModel, swardModel } from './ground.js';
import { uniforms } from './material.js';
import { BlockPool } from './pool.js';
import { FIELD_SIZE as CELL } from './sight.js';

/** Metres from the camera, strips of lawn and herbs per square metre where the meadow is lush. Low quality has none. */
export const SWARD = { low: { reach: 0, dense: 0, herbs: 0 }, medium: { reach: 38, dense: 4, herbs: 0.7 }, high: { reach: 56, dense: 6.2, herbs: 1 } };
const STRIDE = 7; // x y z rot width height tone
const HERB = 1; // second pool
/** Fields per frame that grow and that are written */
const GROWS = 1, WRITES = 2;
const colour = new T.Color();

/** Share of the tufts still seen at a distance, 1 … 0: what the shader does, for tests. @param {number} far metres @param {number} reach */
export const denseAt = (far, reach) => (reach ? 1 - clamp((far / reach - 0.3) / 0.7) : 0);

const cell = (mask, x, z) => { const n = mask.size, k = n / (SIZE / 1000); return (clamp(Math.floor(z * k), 0, n - 1) * n + clamp(Math.floor(x * k), 0, n - 1)) * 4; };
/** Road or trodden earth right here? pick: 0 … 1, own to the plant */
export const bareAt = (mask, x, z, pick) => { if (!mask) return false; const m = cell(mask, x, z); const r = mask.data[m]; return r > 86 + 40 * pick || mask.data[m + 1] / 255 > pick * 0.8 + 0.1; };
/** Metres to the next wall, below 0 inside; 6 where none is near. x, z in metres */
export function wallAt(mask, x, z) {
  const b = mask?.base?.data; if (!b) return 6; const n = mask.size, k = n / (SIZE / 1000), u = clamp(x * k - 0.5, 0, n - 1.001), v = clamp(z * k - 0.5, 0, n - 1.001), i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, o = (j * n + i) * 2, m = n * 2;
  return ((b[o] * (1 - p) + b[o + 2] * p) * (1 - q) + (b[o + m] * (1 - p) + b[o + m + 2] * p) * q) / 31.875 - 2;
}
/** Grass begins so many metres from a wall, and stands higher up to there */
export const FOOT = 0.14, SHELTER = 0.8;
/** Is there a road within a good metre? No stone may lie half on it. */
export const roadBeside = (mask, x, z) => !!mask && [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].some(([a, b]) => mask.data[cell(mask, x + a, z + b)] > 40);
/** How close are roads, houses and fields: 0 far … 1 all around. Grass is lower there. */
export function edgeAt(mask, x, z) {
  let sum = 0; const walls = mask.base?.data;
  for (const [a, b, w] of AROUND) { const m = cell(mask, x + a, z + b); if (walls && walls[m / 2] < 58) continue; /* floors: nobody walks along the wall */ sum += w * Math.max(mask.data[m], mask.data[m + 1]); }
  return Math.min(1, sum / 255);
}
/** Where wild flowers stand together, 0 … 1; the lawn stays low there, or it would hide them. x, z in mm */
export const bloomAt = (x, z) => (noise(5, x, z, 14000) * 0.45 + noise(13, x, z, 4500) * 0.55) / 1000;
const AROUND = [[0, 0, 0.6], [1.4, 0, 0.4], [-1.4, 0, 0.4], [0, 1.4, 0.4], [0, -1.4, 0.4], [2, 2, 0.15], [-2, 2, 0.15], [2, -2, 0.15], [-2, -2, 0.15]];

export class Sward {
  constructor(ctx, parent) {
    this.ctx = ctx;
    Object.assign(this, SWARD[ctx.quality.tier] ?? SWARD.medium);
    /** Lawn, herbs */
    this.pools = this.reach ? [swardModel(), herbModel()].map((m, i) => new BlockPool(parent, m, { capacity: i ? 1024 : 4096, shadow: false })) : [];
    uniforms.uNear.value = Math.max(1, this.reach);
    /** Fields with grass in the pool */
    this.sown = new Set();
    this.grown = 0;
  }

  /** Is a part of the field so near that its grass can be seen? */
  near(d) {
    const { x, y, z } = this.ctx.camera.position, dx = Math.max(d.i * CELL - x, 0, x - (d.i + 1) * CELL), dz = Math.max(d.j * CELL - z, 0, z - (d.j + 1) * CELL), dy = Math.max(d.lo - y, 0, y - d.hi);
    return dx * dx + dy * dy + dz * dz < this.reach * this.reach;
  }

  /** @param {any[]} seen fields of the scatter, nearest first @param {any} look @param {boolean} all without limit */
  update(seen, look, all) {
    const { pools, sown, ctx: { align } } = this;
    if (!pools.length) return;
    for (const d of sown) if (!d.view || !d.data || !this.near(d)) this.pull(d);
    let grows = all ? Infinity : GROWS, writes = all ? Infinity : WRITES, idle = true;
    for (const d of seen) {
      if (!d.view || !d.data || !this.near(d)) continue;
      if (d.sward && d.swardAlign === align.version && d.swardBlocks && d.swardOf === d.data) continue;
      idle = false;
      if (d.swardOf !== d.data) { if (grows <= 0 || writes <= 0) continue; grows--; d.sward = this.grow(d.i, d.j, look); d.swardOf = d.data; this.grown++; }
      if (writes <= 0) continue;
      writes--; this.write(d);
    }
    if (idle) this.tidy();
  }

  pull(d) { d.swardBlocks?.forEach((b, i) => this.pools[i].release(b.start, b.len)); d.swardBlocks = null; this.sown.delete(d); }

  write(d) {
    const { align } = this.ctx, old = d.swardBlocks ?? [];
    d.swardAlign = align.version;
    this.sown.add(d);
    d.swardBlocks = this.pools.map((pool, i) => {
      const s = d.sward[i];
      return pool.replace(old[i] ?? null, s.length / STRIDE, (p) => {
        for (let o = 0; o < s.length; o += STRIDE) { const a = align.at(s[o], s[o + 2]), k = s[o + 6]; p.put(s[o], s[o + 1], s[o + 2], s[o + 3], [s[o + 4], s[o + 5], s[o + 4]], clamp((a - 0.02 - 0.18 * k) / 0.3), i === HERB ? colour.setRGB(0.68 + 0.2 * k, 0.86 + 0.2 * k, 0.72) : colour.setScalar(0.9 + 0.2 * k)); }
      });
    });
  }

  /**
   * Grass grows where the tufts of the scatter grow: not in water, on rock, roads, trodden earth or snow, and lower beside them. Clover stands in patches.
   * @returns {Float32Array[]} lawn, herbs
   */
  grow(i, j, look) {
    const { sim: { terrain, def }, world } = this.ctx, snow = def.terrain.snow ?? 36_000, size = SIZE / 1000, mask = world?.groundMask, { rnd, rr } = seeded(5 + ((((i + 64) * 6131 + (j + 64) * 90173) >>> 0) % 2147483000));
    return [this.dense, this.herbs].map((dense, kind) => {
      const out = [];
      for (let n = Math.round(dense * CELL * CELL * look.lush); n > 0; n--) {
        const x = (i + rnd()) * CELL, z = (j + rnd()) * CELL, rot = rr(0, 6.28), pick = rnd(), k = rnd(), s = rr(0.8, 1.2);
        if (x < 1 || z < 1 || x > size - 1 || z > size - 1) continue;
        const X = Math.round(x * 1000), Z = Math.round(z * 1000), h = terrain.heightAt(X, Z);
        if (h < 900 || (h < 1300 && (h - 900) / 400 < pick) || h > snow + (pick - 1.2) * 5000 || terrain.slopeAt(X, Z) > 480) continue;
        if (kind === HERB && noise(9, X, Z, 6000) / 1000 < 0.46 + 0.16 * pick) continue;
        const wall = wallAt(mask, x, z); if (wall < FOOT) continue;
        const edge = mask ? edgeAt(mask, x, z) : 0;
        if (edge > 0.75 || bareAt(mask, x, z, pick)) continue;
        const low = (1 - 0.6 * edge) * s * (1 - 0.45 * ss(0.48, 0.58, bloomAt(X, Z)));
        out.push(x, h / 1000 - 0.02, z, rot, kind === HERB ? s * rr(0.8, 1.5) : s * (1 - 0.3 * edge), kind === HERB ? s : low * look.tall, k);
        // Nobody mows along the walls: some clumps, closer and higher
        if (kind !== HERB && wall < SHELTER && noise(9, X, Z, 1700) > 380) for (let m = 0; m < 5; m++) { const a = x + rr(-0.35, 0.35), b = z + rr(-0.35, 0.35); if (wallAt(mask, a, b) > FOOT && !bareAt(mask, a, b, pick)) out.push(a, terrain.heightAt(Math.round(a * 1000), Math.round(b * 1000)) / 1000 - 0.02, b, rr(0, 6.28), s, look.tall * s * rr(1.4, 2.4), rnd()); }
      }
      return Float32Array.from(out);
    });
  }

  /** Nothing else to do: the last field moves into a gap, so that few empty places are drawn. */
  tidy() {
    this.pools.forEach((pool, i) => {
      if (pool.count - pool.used <= 40 + pool.count * 0.1) return;
      let last = null;
      for (const d of this.sown) if ((!last || d.swardBlocks[i].start > last.swardBlocks[i].start) && pool.fits(d.swardBlocks[i])) last = d;
      if (last) { last.swardBlocks[i] = pool.shift(last.swardBlocks[i].start, last.swardBlocks[i].len); return; }
      for (const d of this.sown) if (pool.behind(d.swardBlocks[i])) { d.swardBlocks[i] = pool.slide(d.swardBlocks[i]); return; }
    });
  }

  clear() { for (const d of this.sown) d.swardBlocks = null; this.sown.clear(); for (const p of this.pools) p.clear(); }
  dispose() { this.sown.clear(); for (const p of this.pools) p.dispose(); }
}
