// What stands around the water, as two small pictures of the land for the shader of the water:
//   tops: r how high ground, trees and houses reach (m / TOP), g surf 0 … 1: steep or rocky shore, b open water 0 … 1 (small ponds have no breakers)
//   rims: for every place on the water, how high the shore rises in eight directions (tangent / RIM) — the dark outline in the mirror
// Made anew in small pieces when ground, trees or houses change; the old one stays until the new one is ready.

import * as T from 'three';
import { GRID } from '../../sim/terrain.js';

/** Metres and tangent at 255 */
export const TOP = 40, RIM = 1.5;
/** Points of the rims along one side: every second one of the grid */
export const HALF = (GRID - 1) / 2 + 1;
/** Distances (points of the grid, 2 m) at which the shore is looked for; metres of one tree at full size */
const REACH = [1, 2, 3, 4, 6, 8, 11, 15, 20, 27, 36], TREE = 6.5, WAIT = 3, ROWS = 12;
const S = Math.SQRT1_2;
/** Directions x, z of the eight channels, four per picture */
export const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1], [S, S], [-S, S], [-S, -S], [S, -S]];
const inside = (v) => (v < 0 ? 0 : v > GRID - 1 ? GRID - 1 : v);

/** Heights in metres of all that throws a mirror image. @param {ArrayLike<number>} heights mm @param {{ x: number, z: number, r: number, h: number }[]} things metres: place, radius, height */
export function topsOf(heights, things, out = new Float32Array(GRID * GRID)) {
  for (let k = 0; k < out.length; k++) out[k] = Math.max(0, heights[k] / 1000);
  for (const { x, z, r, h } of things) {
    const X = x / 2, Z = z / 2, R = Math.max(0.75, r / 2);
    for (let j = Math.max(0, Math.ceil(Z - R)); j <= Math.min(GRID - 1, Z + R); j++) for (let i = Math.max(0, Math.ceil(X - R)); i <= Math.min(GRID - 1, X + R); i++) {
      const k = j * GRID + i;
      if (heights[k] > -300) out[k] = Math.max(out[k], heights[k] / 1000 + h);
    }
  }
  return out;
}

/** Rows j0 … j1 of the rims. @param {Float32Array} tops @param {ArrayLike<number>} heights mm @param {Uint8Array[]} out two pictures of four channels */
export function fillRims(tops, heights, out, j0 = 0, j1 = HALF - 1) {
  for (let j = j0; j <= j1; j++) for (let i = 0; i < HALF; i++) {
    const at = j * HALF + i, I = i * 2, J = j * 2, wet = heights[J * GRID + I] < 600;
    for (let w = 0; w < 8; w++) {
      let most = 0;
      if (wet) for (const d of REACH) {
        const a = Math.round(I + WAYS[w][0] * d), b = Math.round(J + WAYS[w][1] * d);
        if (a < 0 || b < 0 || a >= GRID || b >= GRID) break;
        const t = tops[b * GRID + a] / (d * 2);
        if (t > most) most = t;
      }
      out[w >> 2][at * 4 + (w & 3)] = Math.min(255, Math.round((most / RIM) * 255));
    }
  }
}

/** Surf and open water into g and b of the tops. rocks: things that waves break on, metres */
export function fillSurf(heights, rocks, out) {
  const surf = new Float32Array(GRID * GRID), h = (i, j) => heights[inside(j) * GRID + inside(i)];
  for (let j = 0, k = 0; j < GRID; j++) for (let i = 0; i < GRID; i++, k++) {
    // Water on one side and a wall on the other
    if (heights[k] > 1500 || heights[k] < -6000) continue;
    let up = -1e9; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) up = Math.max(up, h(i + a, j + b));
    if (up > 0) surf[k] = Math.min(1, Math.max(0, (up - heights[k] - 1700) / 3000));
  }
  for (const { x, z, r } of rocks) for (let j = Math.round(z / 2) - 1; j <= Math.round(z / 2) + 1; j++) for (let i = Math.round(x / 2) - 1; i <= Math.round(x / 2) + 1; i++) if (i >= 0 && j >= 0 && i < GRID && j < GRID && heights[j * GRID + i] < 600) { const k = j * GRID + i; surf[k] = Math.max(surf[k], Math.min(1, 1.3 - Math.hypot(i * 2 - x, j * 2 - z) / (r + 2))); }
  for (let j = 0, k = 0; j < GRID; j++) for (let i = 0; i < GRID; i++, k++) {
    out[k * 4 + 1] = Math.round(surf[k] * 255);
    // Deep water within 40 m in how many of the directions?
    // It changes slowly: one answer for a block of 8 m, the filter of the picture softens it
    if ((i & 3) || (j & 3)) { out[k * 4 + 2] = out[((j & ~3) * GRID + (i & ~3)) * 4 + 2]; continue; }
    let open = 0; for (const [x, z] of WAYS) for (let d = 4; d <= 20; d += 4) if (h(Math.round(i + x * d), Math.round(j + z * d)) < -4000) { open++; break; }
    out[k * 4 + 2] = Math.min(255, open * 64);
  }
}

const picture = (n) => { const data = new Uint8Array(n * n * 4), t = new T.DataTexture(data, n, n, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return { data, t }; };

export class Shore {
  /** @param {any} ctx */
  constructor(ctx) {
    this.ctx = ctx; this.top = picture(GRID); this.rims = [picture(HALF), picture(HALF)]; this.next = [new Uint8Array(HALF * HALF * 4), new Uint8Array(HALF * HALF * 4)]; this.high = new Float32Array(GRID * GRID);
    this.again();
    this.uniforms = { uTops: { value: this.top.t }, uRimA: { value: this.rims[0].t }, uRimB: { value: this.rims[1].t } };
  }
  again() { this.seen = this.coast = ''; this.waited = WAIT; this.row = HALF; this.fresh = true; }
  mark() { const { sim } = this.ctx; return `${sim.land}|${sim.terrain.version}|${sim.count('tree')}|${sim.count('building')}|${sim.count('rock')}`; }
  start() {
    const { sim } = this.ctx, things = [], rocks = [], { heights } = sim.terrain;
    for (const e of sim.all('tree')) if (e.heldBy === undefined && !e.fly) { const s = Math.max(0.2, (e.size ?? 1000) / 1000); things.push({ x: e.x / 1000, z: e.z / 1000, r: 2 * s, h: TREE * s }); }
    for (const e of sim.all('building')) if (e.type !== 'field') things.push({ x: e.x / 1000, z: e.z / 1000, r: Math.min(e.w ?? 4000, e.d ?? 4000) / 2000, h: (e.h ?? 4000) / 1000 });
    for (const e of sim.all('rock')) rocks.push({ x: e.x / 1000, z: e.z / 1000, r: 1.2 * ((e.size ?? 1000) / 1000) });
    topsOf(heights, things, this.high);
    const coast = `${sim.land}|${sim.terrain.version}|${rocks.length}`;
    if (coast !== this.coast) { this.coast = coast; fillSurf(heights, rocks, this.top.data); }
    for (let k = 0; k < this.high.length; k++) this.top.data[k * 4] = Math.min(255, Math.round((this.high[k] / TOP) * 255));
    this.top.t.needsUpdate = true; this.row = 0;
  }
  /** @param {number} dt seconds */
  update(dt) {
    this.waited += dt;
    if (this.row < HALF) {
      const to = this.fresh ? HALF - 1 : Math.min(HALF - 1, this.row + ROWS - 1);
      fillRims(this.high, this.ctx.sim.terrain.heights, this.next, this.row, to);
      this.row = to + 1;
      if (this.row >= HALF) { this.fresh = false; this.rims.forEach((r, i) => { r.data.set(this.next[i]); r.t.needsUpdate = true; }); }
      return;
    }
    if (this.waited < WAIT) return;
    this.waited = 0;
    const now = this.mark();
    if (now !== this.seen) { this.seen = now; this.start(); }
  }
  dispose() { this.top.t.dispose(); for (const r of this.rims) r.t.dispose(); }
}

/** Share of the shore in a mirrored direction r at the place lp (0 … 1 on the land); needs uRimA, uRimB */
export const SHORE_GLSL = `
uniform sampler2D uRimA; uniform sampler2D uRimB;
float shoreAt(vec2 lp, vec3 r) {
  float flat2 = max(length(r.xz), 0.001);
  vec2 d = r.xz / flat2;
  vec2 g = vec2(d.x + d.y, d.y - d.x) * 0.70711;
  vec4 a = max((vec4(d, -d) - 0.70711) * 3.41421, 0.0);
  vec4 b = max((vec4(g, -g) - 0.70711) * 3.41421, 0.0);
  float rim = (dot(texture2D(uRimA, lp), a) + dot(texture2D(uRimB, lp), b)) / (dot(a, vec4(1.0)) + dot(b, vec4(1.0))) * ${RIM.toFixed(1)};
  return 1.0 - smoothstep(rim * 0.35 - 0.07, rim * 1.5 + 0.08, r.y / flat2);
}
`;
