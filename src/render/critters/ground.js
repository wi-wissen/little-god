// Where the animals of the villages may stand: reads buildings, trees, rocks, roads and heights of the simulation. Metres.

import { isDark } from '../../sim/systems/creature/body.js';
import { N, isOpenType } from '../../sim/navgrid.js';

const TURN = Math.PI / 2048, { abs, cos, floor, hypot, max, min, sin } = Math;
export { isDark };

/** Middle, half sides and turn of a building */
const rectOf = (b) => ({ x: b.x / 1000, z: b.z / 1000, w: b.w / 2000, d: b.d / 2000, c: cos(b.rot * TURN), s: sin(b.rot * TURN), b });
/** Point beside or on a building: x to its side, z out of the door */
export const outOf = (b, x, z) => { const a = b.rot * TURN; return [b.x / 1000 + x * cos(a) + z * sin(a), b.z / 1000 - x * sin(a) + z * cos(a)]; };

export class Ground {
  constructor() { this.sim = null; this.list = null; this.rects = []; }
  /** @returns {boolean} have the buildings changed? */
  read(sim) {
    const list = sim.list('building'); if (sim === this.sim && list === this.list) return false;
    this.sim = sim; this.list = list;
    this.rects = list.filter((b) => b.type === 'field' || !isOpenType(b.type)).map(rectOf); return true;
  }
  height(x, z) { return this.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000; }
  /** Nothing in the way for somebody of radius r: no wall, field, tree, rock, water or steep slope */
  free(x, z, r) {
    if (x < 2 || z < 2 || x > N - 2 || z > N - 2) return false;
    for (const q of this.rects) { const dx = x - q.x, dz = z - q.z, far = q.w + q.d + r; if (abs(dx) < far && abs(dz) < far && abs(dx * q.c - dz * q.s) < q.w + r && abs(dz * q.c + dx * q.s) < q.d + r) return false; }
    const h = this.height(x, z); if (h < 0.12) return false;
    if (abs(this.height(x + 0.8, z) - this.height(x - 0.8, z)) > 1.1 || abs(this.height(x, z + 0.8) - this.height(x, z - 0.8)) > 1.1) return false;
    const X = Math.round(x * 1000), Z = Math.round(z * 1000);
    for (const e of this.sim.near(X, Z, Math.round((r + 0.5) * 1000), 'tree')) if (!e.fly && e.heldBy === undefined) return false;
    for (const e of this.sim.near(X, Z, 4000, 'rock')) if (hypot(e.x / 1000 - x, e.z / 1000 - z) < r + (e.size ?? 1000) / 1000) return false;
    return true;
  }
  /** Is the straight way free? */
  clear(x0, z0, x1, z1, r) { const d = hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.4); for (let i = 1; i <= n; i++) if (!this.free(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, r)) return false; return true; }
  /** Way round houses as corners [x, z], the goal last; null: none, or too far round. At most `most` cells of 1 m are looked at. */
  way(x0, z0, x1, z1, r, most = 900) {
    if (this.clear(x0, z0, x1, z1, r)) return [[x1, z1]];
    const id = (i, j) => (j + 500) * 1000 + i + 500, left = (i, j) => hypot(x0 + i - x1, z0 + j - z1), start = { i: 0, j: 0, g: 0, f: left(0, 0), up: null }, open = [start], best = new Map([[id(0, 0), 0]]); let seen = 0, end = null;
    while (open.length && seen++ < most) {
      let k = 0; for (let n = 1; n < open.length; n++) if (open[n].f < open[k].f) k = n;
      const c = open[k]; open[k] = open[open.length - 1]; open.pop(); if (c.g > best.get(id(c.i, c.j))) continue;
      if (left(c.i, c.j) < 1 && this.clear(x0 + c.i, z0 + c.j, x1, z1, r)) { end = c; break; }
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        if (!i && !j) continue; const a = c.i + i, b = c.j + j, g = c.g + hypot(i, j), q = id(a, b);
        if (g < (best.get(q) ?? Infinity) && this.free(x0 + a, z0 + b, r) && this.free(x0 + a - i / 2, z0 + b - j / 2, r)) { best.set(q, g); open.push({ i: a, j: b, g, f: g + left(a, b), up: c }); }
      }
    }
    if (!end) return null;
    const all = [[x1, z1]]; for (let c = end; c.up; c = c.up) all.unshift([x0 + c.i, z0 + c.j]);
    // Only the corners stay
    const out = []; let x = x0, z = z0; for (let i = 0; i < all.length; i++) { if (i + 1 < all.length && this.clear(x, z, all[i + 1][0], all[i + 1][1], r)) continue; out.push(all[i]); [x, z] = all[i]; }
    return out;
  }
  /** Built road? People and carts need it. */
  road(x, z) { return this.sim.cache.nav?.road?.[floor(z) * N + floor(x)] === 1; }
  /** Free place next to (x, z), looked for in growing circles; null: none */
  beside(x, z, r, reach = 12, taken = null) {
    for (let d = 0; d <= reach; d += 0.7) for (let i = 0, n = max(1, Math.round(d * 5)); i < n; i++) {
      const a = (i / n) * Math.PI * 2 + d, px = x + sin(a) * d, pz = z + cos(a) * d;
      if (!this.road(px, pz) && this.free(px, pz, r) && !taken?.(px, pz)) return [px, pz];
    }
    return null;
  }
  /** Places at the water around (x, z), nearest first: flat land, water within three metres */
  shore(x, z, reach) {
    const out = [];
    for (let d = 8; d <= reach && out.length < 12; d += 4) for (let i = 0, n = Math.ceil(d * 1.2); i < n; i++) {
      const a = (i / n) * Math.PI * 2, px = x + sin(a) * d, pz = z + cos(a) * d; if (px < 6 || pz < 6 || px > N - 6 || pz > N - 6) continue;
      const h = this.height(px, pz); if (h < 0.15 || h > 0.9) continue;
      if ([[3, 0], [-3, 0], [0, 3], [0, -3]].some(([u, v]) => this.height(px + u, pz + v) < 0) && out.every((p) => hypot(p[0] - px, p[1] - pz) > 3)) out.push([px, pz]);
    }
    return out;
  }
  /** Places along the walls of a building, `r` away from them */
  *eaves(b, r) {
    const w = b.w / 2000, d = b.d / 2000, out = r + 0.12;
    for (const [side, along] of [[-1, d], [1, d], [0, w]]) for (let t = -along + 0.6; t <= along - 0.5; t += 0.9) yield side ? outOf(b, side * (w + out), t) : outOf(b, t, -d - out);
  }
}

const tops = new WeakMap();
/** Highest place of a model broad enough for two feet, no plant, and still under the feet when evil bends the roof: { x, z, y, evil: what the evil form adds to y } @param {any} model */
export function roofTop(model) {
  if (tops.has(model)) return tops.get(model);
  const S = 0.4, H = 40, W = H * 2, good = new Float32Array(W * W).fill(-1), evil = new Float32Array(W * W);
  for (const { geometry: g, material } of model.parts) {
    if (material?.name === 'leaf') continue; // plants
    const p = g.attributes.position, e = g.attributes.aEvil, ix = g.index, n = ix ? ix.count : p.count, at = (i) => (ix ? ix.getX(i) : i);
    for (let i = 0; i < n; i += 3) {
      const a = at(i), b = at(i + 1), c = at(i + 2);
      const ax = p.getX(a) / S + H, az = p.getZ(a) / S + H, bx = p.getX(b) / S + H, bz = p.getZ(b) / S + H, cx = p.getX(c) / S + H, cz = p.getZ(c) / S + H, area = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (abs(area) < 1e-6) continue;
      for (let z = max(0, Math.ceil(min(az, bz, cz))); z <= min(W - 1, max(az, bz, cz)); z++) for (let x = max(0, Math.ceil(min(ax, bx, cx))); x <= min(W - 1, max(ax, bx, cx)); x++) {
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / area, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / area, w = 1 - u - v; if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
        const y = u * p.getY(a) + v * p.getY(b) + w * p.getY(c), k = z * W + x; if (y > good[k]) { good[k] = y; evil[k] = e ? u * e.getY(a) + v * e.getY(b) + w * e.getY(c) : 0; if (e && hypot(e.getX(a), e.getZ(a)) > 0.45) evil[k] = 99; }
      }
    }
  }
  let best = null;
  for (let z = 1; z < W - 1; z++) for (let x = 1; x < W - 1; x++) {
    const k = z * W + x, y = good[k]; if (y < 2 || abs(evil[k]) > 2.6 || (best && y <= best.y)) continue;
    // A ridge or a flat piece, no pole: two neighbours opposite each other are nearly as high
    if ((good[k - 1] > y - 0.25 && good[k + 1] > y - 0.25) || (good[k - W] > y - 0.25 && good[k + W] > y - 0.25)) best = { x: (x - H) * S, z: (z - H) * S, y, evil: evil[k] };
  }
  tops.set(model, best); return best;
}
