// The land from 60 to 300 m. Blades and tufts are too small there; what is seen are cushions of grass and scrub, stones, hollows and hard edges.
// Two pictures made in code, in small steps while the game runs already:
//   uAfar     a tile of TILE metres: r, g slope of the cushions, b their height (0 dark gap … 1 top), a a tone of its own per cushion
//   uAfarLand the whole land: r hollows and edges (0.5 even ground), g tufts, b shrubs and boulders (0.5 nothing, dark their shade, light their top), a flowers
//   uAfarThick r how thick the scrub is: open lawn 0 … 1 in hollows, on slopes, at rock and wood; none around houses, fields and roads · g wood: many trees side by side
// Only pattern and shade, the colours stay those of meadow.js. views/terrain.js calls the functions below.

import * as T from 'three';
import { clamp, seeded, ss } from '../kit/random.js';
import { GRID, SIZE, noise } from '../../sim/terrain.js';
import { roadCells } from '../../sim/nav.js';
import { bloomAt } from './sward.js';
import { BOULDER, SHRUB, layWild } from './wild.js';

export const TILE = 80;
const LAND = SIZE / 1000, N = 1024;
/** Milliseconds of work per frame, more where frames are long anyway: at least, share of the frame, at most */
const SLICE = [3, 0.15, 30];

export const AFAR_GLSL = `
uniform sampler2D uAfar; uniform sampler2D uAfarLand; uniform sampler2D uAfarThick; uniform float uAfarOn;
// An edge that is soft from near is hard and torn from afar. n: height of the cushions
float crisp(float w, float n, float far) { return mix(w, smoothstep(0.36, 0.64, w + (n - 0.5) * 0.5 * smoothstep(0.02, 0.25, w) * (1.0 - smoothstep(0.75, 0.98, w))), far); }
`;

/** Cushions beside and over each other. A generator: every yield is a place to rest. @param {Uint8Array} out rgba, n × n; repeats @param {number} n */
export function* cushions(out, n = N) {
  const { rnd, rr } = seeded(907), px = n / TILE, h = new Float32Array(n * n), tone = new Uint8Array(n * n).fill(110), w = n - 1;
  // Large ones first, small ones between and on them; loose groups leave gaps
  const count = Math.round((TILE * TILE) / 1.25);
  for (let k = 0; k < count; k++) {
    const big = 1 - k / count, r = (0.28 + 2.3 * big * big * big * rr(0.35, 1) + 0.35 * rnd()) * px, x = rnd() * n, y = rnd() * n, turn = rr(0, 3.14), c = Math.cos(turn), s = Math.sin(turn), long = rr(1, 1.6), own = Math.round(rr(20, 235)), top = (r / px) * rr(0.45, 0.8), a = rr(0, 6.3), b = rr(0, 6.3), R = Math.ceil(r * long);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const u = (i * c + j * s) / long / r, v = (j * c - i * s) / r;
      // The rim is bent, no circle
      const d = u * u + v * v + 0.24 * Math.sin(u * 5.1 + a) * Math.sin(v * 4.3 + b) + 0.13 * Math.sin(u * 10.3 + b) * Math.sin(v * 8.7 + a);
      if (d >= 1) continue;
      const at = ((Math.floor(y) + j) & w) * n + ((Math.floor(x) + i) & w), z = top * Math.sqrt(1 - Math.max(0, d)) + 0.12;
      if (z > h[at]) { h[at] = z; tone[at] = own; }
    }
    if (k % (big > 0.7 ? 6 : 24) === 0) yield;
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const k = j * n + i, l = j * n + ((i - 1) & w), r = j * n + ((i + 1) & w), u = ((j - 1) & w) * n + i, d = ((j + 1) & w) * n + i, x = (h[l] - h[r]) * px * 0.5, y = (h[u] - h[d]) * px * 0.5, q = 1 / Math.sqrt(1 + x * x + y * y);
      out[k * 4] = 128 + 127 * x * q; out[k * 4 + 1] = 128 + 127 * y * q; out[k * 4 + 2] = 255 * clamp(h[k] / 1.75); out[k * 4 + 3] = tone[k];
    }
    if (j % 24 === 23) yield;
  }
}

/** Mean of a square around every point of a grid. @param {ArrayLike<number>} h @param {number} n points per side @param {number} r */
export function blur(h, n, r) {
  const a = new Float32Array(n * n), b = new Float32Array(n * n), at = (v) => (v < 0 ? 0 : v > n - 1 ? n - 1 : v);
  for (let j = 0; j < n; j++) { let s = 0; for (let i = -r; i <= r; i++) s += h[j * n + at(i)]; for (let i = 0; i < n; i++) { a[j * n + i] = s / (2 * r + 1); s += h[j * n + at(i + r + 1)] - h[j * n + at(i - r)]; } }
  for (let i = 0; i < n; i++) { let s = 0; for (let j = -r; j <= r; j++) s += a[at(j) * n + i]; for (let j = 0; j < n; j++) { b[j * n + i] = s / (2 * r + 1); s += a[at(j + r + 1) * n + i] - a[at(j - r) * n + i]; } }
  return b;
}

/** How deep a place lies among its surroundings, near and wide: below 0 in hollows and at the foot of slopes, above on edges. @param {Int32Array} heights mm */
export function* hollows(heights) {
  const n = GRID, out = new Float32Array(n * n);
  for (const [r, size, share] of [[2, 900, 0.45], [6, 3200, 0.35], [15, 9000, 0.3]]) { const m = blur(blur(heights, n, r), n, r); for (let k = 0; k < out.length; k++) out[k] += share * clamp((heights[k] - m[k]) / size, -1, 1); yield; }
  return out;
}

/** The whole land. @param {any} sim @param {any} look see looks.js @param {number} share of the wild things, as wild.js draws them @param {Uint8Array} out rgba, n × n */
export function* paint(sim, look, share, out, n = N, deep = /** @type {any} */ (null)) {
  deep ??= yield* hollows(sim.terrain.heights);
  const k = n / LAND, { rnd, rr } = seeded(431);
  for (let j = 0; j < n; j++) {
    const v = ((j + 0.5) / n) * (GRID - 1), b = Math.min(GRID - 2, Math.floor(v)), f = v - b;
    for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * (GRID - 1), a = Math.min(GRID - 2, Math.floor(u)), g = u - a, q = b * GRID + a, o = (j * n + i) * 4; out[o] = 128 + 127 * clamp((deep[q] * (1 - g) + deep[q + 1] * g) * (1 - f) + (deep[q + GRID] * (1 - g) + deep[q + GRID + 1] * g) * f, -1, 1); out[o + 1] = out[o + 2] = 128; out[o + 3] = 0; }
    if (j % 8 === 7) yield;
  }
  /** One spot: light top, dark on the side away from the light and on the ground there */
  const spot = (x, z, r, c, strong) => {
    const R = r * 1.7;
    for (let j = Math.max(0, Math.floor((z - R) * k)); j <= Math.min(n - 1, (z + R) * k); j++) for (let i = Math.max(0, Math.floor((x - R) * k)); i <= Math.min(n - 1, (x + R) * k); i++) {
      const u = ((i + 0.5) / k - x) / r, w = ((j + 0.5) / k - z) / r, d = Math.hypot(u, w), shade = Math.hypot(u - 0.45, w - 0.35), o = (j * n + i) * 4 + c;
      const body = 1 - ss(0.75, 1.1, d), v = body * (0.3 - 0.75 * (u + 0.7 * w)) - (1 - body) * 1.1 * (1 - ss(0.6, 1.1, shade));
      if (Math.abs(v) * strong * 127 > Math.abs(out[o] - 128)) out[o] = 128 + 127 * clamp(v * strong, -1, 1);
    }
  };
  const mm = (v) => Math.round(v * 1000), snow = sim.def.terrain?.snow ?? 36_000;
  let work = 0;
  // Tufts and flowers after the same noise as in scatter.js
  for (let z = 1; z < LAND - 2; z += 2.2) {
    for (let x = 1; x < LAND - 2; x += 2.2) {
      const X = x + rr(0, 2), Z = z + rr(0, 2), pick = rnd(), h = sim.terrain.heightAt(mm(X), mm(Z));
      if (h < 1100 || h > snow || sim.terrain.slopeAt(mm(X), mm(Z)) > 480) continue;
      // Scrub: thick in the middle of a group, single bushes around it
      const group = noise(9, mm(X), mm(Z), 5000) * 0.55 + noise(21, mm(X), mm(Z), 21000) * 0.45;
      if (group > 530 + pick * 230) spot(X, Z, rr(0.6, 1) * (0.8 + ss(540, 680, group)), 1, 0.95);
      if (bloomAt(mm(X), mm(Z)) + pick * 0.08 > 0.63) { const o = (Math.floor(Z * k) * n + Math.floor(X * k)) * 4 + 3; out[o] = 150 + 100 * rnd(); if (pick > 0.5) out[o + 4] = 130; }
    }
    if (++work % 4 === 0) yield;
  }
  for (const w of layWild(sim, look, share)) if (w.type === SHRUB || w.type === BOULDER) { spot(w.x, w.z, w.s * (w.type === SHRUB ? 1.05 : 1.2), 2, 1); if (++work % 60 === 0) yield; }
}

const THICK = 256;
/** Share of the meadows that stay open */
export const OPEN = 0.4;
/** See uAfarThick above. @param {any} sim @param {ArrayLike<number>} deep see hollows() @param {Uint8Array} out two bytes per place, THICK × THICK */
export function* thickness(sim, deep, out) {
  const n = THICK, m = LAND / n, wood = new Float32Array(n * n), crowd = new Float32Array(n * n), kept = new Float32Array(n * n), base = new Float32Array(n * n), { terrain } = sim, roads = roadCells(sim), side = Math.round(Math.sqrt(roads.length)), q = side / n;
  const stamp = (to, x, z, r, soft) => { for (let j = Math.max(0, Math.floor((z - r - soft) / m)); j <= Math.min(n - 1, (z + r + soft) / m); j++) for (let i = Math.max(0, Math.floor((x - r - soft) / m)); i <= Math.min(n - 1, (x + r + soft) / m); i++) { const v = 1 - ss(r, r + soft, Math.hypot((i + 0.5) * m - x, (j + 0.5) * m - z)), k = j * n + i; if (v > to[k]) to[k] = v; } };
  for (const t of sim.all('tree')) { stamp(wood, t.x / 1000, t.z / 1000, 4, 6); const i = Math.floor(t.x / 1000 / m), j = Math.floor(t.z / 1000 / m); if (i >= 0 && j >= 0 && i < n && j < n) crowd[j * n + i]++; }
  const many = blur(blur(crowd, n, 2), n, 2); // trees per place of 4 m²
  yield;
  for (const b of sim.all('building')) stamp(kept, b.x / 1000, b.z / 1000, Math.hypot(b.w, b.d) / 2000 + 4, 9);
  for (let k = 0; k < roads.length; k++) if (roads[k]) stamp(kept, ((k % side) + 0.5) / q * m, (Math.floor(k / side) + 0.5) / q * m, 3, 8);
  yield;
  const all = [], rough = new Float32Array(n * n);
  let land = 0;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const X = Math.round((i + 0.5) * m * 1000), Z = Math.round((j + 0.5) * m * 1000), k = j * n + i, g = Math.round(((j + 0.5) / n) * (GRID - 1)) * GRID + Math.round(((i + 0.5) / n) * (GRID - 1));
      base[k] = noise(33, X, Z, 38000) * 0.62 + noise(34, X, Z, 13000) * 0.38;
      rough[k] = Math.max(ss(0.1, 0.34, -deep[g]), 0.85 * ss(230, 480, terrain.slopeAt(X, Z)), 0.8 * wood[k]);
      if (terrain.heightAt(X, Z) > 900) { land++; if (rough[k] < 0.15) all.push(base[k]); }
    }
    if (j % 16 === 15) yield;
  }
  // The same share stays open in every land, as far as there is even ground
  const limit = Float32Array.from(all).sort()[Math.floor(Math.min(all.length * 0.85, land * OPEN))] ?? 0;
  for (let k = 0; k < n * n; k++) { out[k * 2] = 255 * clamp(Math.max(0.75 * ss(limit - 12, limit + 95, base[k]), rough[k]) * (1 - 0.9 * kept[k])); out[k * 2 + 1] = 255 * ss(0.03, 0.12, many[k]); }
}

const picture = (n, repeat, slanted) => { const t = new T.DataTexture(new Uint8Array(n * n * 4).fill(128), n, n, T.RGBAFormat); t.wrapS = t.wrapT = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = slanted; return t; };

/** @param {any} ctx @param {() => any} lookOf look of the land now @param {number} share see layWild */
export function createAfar(ctx, lookOf, share) {
  const slanted = ctx.quality?.tier === 'high' ? 8 : 2, tile = picture(N, true, slanted), land = picture(N, false, slanted), thick = new T.DataTexture(new Uint8Array(THICK * THICK * 2), THICK, THICK, T.RGFormat), uniforms = { uAfar: { value: tile }, uAfarLand: { value: land }, uAfarThick: { value: thick }, uAfarOn: { value: 0 } };
  thick.magFilter = thick.minFilter = T.LinearFilter; thick.unpackAlignment = 1;
  let job = null, wait = 0, version = -1, stage = 0, deep = null, grown = '';
  const state = () => { const { sim } = ctx; return `${sim.count('building')}|${sim.count('tree')}|${sim.cache.nav?.roadVersion}`; };
  function* cover() { grown = state(); yield* thickness(ctx.sim, deep, thick.image.data); thick.needsUpdate = true; }
  function* all() { if (!stage) { yield* cushions(tile.image.data); tile.needsUpdate = true; stage = 1; yield; } deep = yield* hollows(ctx.sim.terrain.heights); yield* paint(ctx.sim, lookOf(), share, land.image.data, N, deep); land.needsUpdate = true; yield* cover(); }
  return {
    uniforms,
    /** Is everything painted? */
    get ready() { return !job && version >= 0; },
    /** Another land: nothing is seen of the old one */
    again() { version = -1; job = null; wait = 0; uniforms.uAfarOn.value = 0; },
    /** @param {number} dt seconds @param {boolean} [now] without rest, for tests */
    update(dt, now = false) {
      const v = ctx.sim.terrain.version;
      // Somebody is shaping the ground: wait until that is over
      if (v !== version) { if (version >= 0 && !now && (wait += dt) < 3) return; version = v; wait = 0; job = all(); }
      // Houses, roads or trees have changed
      else if (!job && state() !== grown && (wait += dt) > 4) { wait = 0; job = cover(); }
      if (job) { const end = performance.now() + clamp(dt * 1000 * SLICE[1], SLICE[0], SLICE[2]); do if (job.next().done) { job = null; break; } while (now || performance.now() < end); return; }
      uniforms.uAfarOn.value = Math.min(1, uniforms.uAfarOn.value + (now ? 1 : dt / 1.5));
    },
    dispose() { tile.dispose(); land.dispose(); thick.dispose(); },
  };
}
