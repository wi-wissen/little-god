// Writes roads and paving (r), trampled earth, fields and building sites (g) into the mask of the terrain, a few rows per frame, and how far
// away the next wall is into its second picture (base): grass grows up to the walls, and only used ground is paved.

import { BUILDINGS } from '../../sim/data/buildings.js';
import { roadCells, trodden } from '../../sim/nav.js';
import { doorAt, outline } from './outline.js';

const N = 512, ROWS = 32, WAIT = 4; // seconds between two updates of trampled paths
const TURN = Math.PI / 2048;
/** Metres around houses in which a road is well kept, and where that ends */
const CARE = [8, 26];
/** Weights of the seven cells across: corners get round, steps vanish. In the middle of a road 0.78, 1 m beside it 0.64, at its edge 0.5 */
const SOFT = [1, 6, 15, 20, 15, 6, 1], WIDE = 3;
/** How much of the ground around a cell is road, 0 … 1. @param {ArrayLike<number>} road @param {number} i @param {number} j */
export function roadShare(road, i, j) {
  let sum = 0;
  for (let b = -WIDE; b <= WIDE; b++) { const z = j + b; if (z < 0 || z >= N) continue; for (let a = -WIDE; a <= WIDE; a++) { const x = i + a; if (x >= 0 && x < N && road[z * N + x]) sum += SOFT[a + WIDE] * SOFT[b + WIDE]; } }
  return sum / 4096;
}
/** Cells of 2 m per side of the trampled paths */
const CELLS = 256;
/** What is walked, softened, times this: in the picture of the paths */
const GAIN = 1.6;
/** Share of a trampled path in the mask: grass gets short on it, its look comes from its own picture */
const FOOT = 0.35;
/** No reason to keep a road tidy */
const OUTSIDE = ['field', 'meadow', 'wall', 'strongWall', 'gate'];
/** Bare earth: fields all over, building sites on their footprint, 0 … 1 */
const FIELD = 1, SITE = 0.55;
/** Beds of channels of the story (views/story.js), where nothing grows: place, then from x to x and half the width around it in metres */
const BEDS = { lake: [['Pcount', -7, 1, 1.5]] };
/** Paved ground in metres. ring: around the whole outline · yard: in front, [share of the width, how deep] · back: the same behind · step: before the door, [half its width, how deep] */
const HOME = { step: [1.05, 1.5] }, WORK = { ring: 0.35, yard: [0.42, 2.2] }, BARE = {};
const PAVED = { centre: { ring: 1.5 }, gate: { yard: [0.3, 3], back: 1 }, wall: BARE, strongWall: BARE, lamp: BARE, column: BARE };
/** @param {string} type */
export const pavedOf = (type) => PAVED[type] ?? (BUILDINGS[type]?.beds ? HOME : BUILDINGS[type]?.group === 'decor' ? { ring: 0.7 } : WORK);
/** The value of paving at its rim, how much it loses per metre, its most; every stone decides by it, see terrain.js */
const SLABS = [0.47, 0.17], FULL = 0.86;
/** The same without single stones, on low quality: a clean rim */
const PLAIN = [0.41, 0.34];
/** Slope that is too steep for paving, as in terrain.slopeAt() */
const STEEP = 700;
/** Metres from a door to a road that is joined, and half the width of the stones between them */
const JOIN = 7, LINK = 0.75;
/** Stone of the slabs per people: how grey, 0 the warm sandstone of Lindra … 1, and how light, 0.5 … 1.25. Roads near their towns are laid with the same */
export const STONE = { lindra: [0, 1], fjell: [1, 0.86], seidin: [0.55, 1.14], ash: [0.85, 0.7], kambara: [0.1, 0.87] };
/** Metres over which the stone of one people changes into that of the next */
const BLEND = 24;
/** Stone at a place, as in STONE. @param {{ x: number, z: number, people: string }[]} towns metres @param {number} x @param {number} z */
export function stoneAt(towns, x, z) {
  if (!towns.length) return STONE.lindra;
  const far = towns.map((t) => Math.hypot(t.x - x, t.z - z)), least = Math.min(...far); let sum = 0, grey = 0, light = 0;
  towns.forEach((t, i) => { const k = Math.exp((least - far[i]) / BLEND), [g, l] = STONE[t.people] ?? STONE.lindra; sum += k; grey += k * g; light += k * l; });
  return [grey / sum, light / sum];
}
/** Metres to a wall as a byte: −2 … 6 */
export const toByte = (d) => Math.max(0, Math.min(255, Math.round((d + 2) * 31.875)));
/** How much paving is here? x, z from the building: x to the side, z to the front; d: metres to the wall. @returns {number} 0 … FULL */
export function pavingAt({ ring, yard, back, step }, x, z, d, { w, front, door, link }, [rim, fall] = SLABS) {
  let want = -9;
  const more = fall < 0.3 ? 1.35 : 1; // single stones thin out at the rim
  if (ring) want = ring - d;
  if (yard) want = Math.max(want, Math.min(w * 2 * yard[0] - Math.abs(x), front + yard[1] - z, z + (back ? front + yard[1] : 0)));
  if (step) want = Math.max(want, 2.2 * (1 - Math.hypot((x - door) / (step[0] * more), Math.max(0, z - front) / (step[1] * more))) - (z < 0 ? 9 : 0));
  if (link) { const [ax, az, bx, bz] = link, k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1))); want = Math.max(want, LINK - Math.hypot(x - ax - k * (bx - ax), z - az - k * (bz - az))); }
  // Under the floor as well, but not up to the wall
  return Math.max(0, Math.min(FULL, Math.max(rim + want * fall, rim + (-1 - d) * 0.4)));
}

export function createGroundPainter(ctx) {
  const fields = new Uint8Array(N * N), cover = new Uint8Array(N * N), own = new Uint8Array(N * N), court = new Uint8Array(N * N), care = new Uint8Array(CELLS * CELLS), soft = new Float32Array(CELLS * CELLS), other = new Float32Array(CELLS * CELLS);
  const rim = ctx.quality?.tier === 'low' ? PLAIN : SLABS;
  let roads = -1, trod = -1, row = N, changed = 0, waited = WAIT, dirty = true, road = null, foot = null;

  const who = new Uint16Array(N * N); let sites = 0, townsWere = '';
  /** The stone of the slabs all over the land, known every 8 m, smooth between, on the cells of the trampled paths */
  function tint(data) {
    const towns = [...ctx.sim.all('town')].map((t) => ({ x: t.x / 1000, z: t.z / 1000, people: t.people ?? 'lindra' })), now = towns.map((t) => `${t.x},${t.z},${t.people}`).join('|');
    if (now === townsWere) return; townsWere = now;
    const n = N / 8 + 1, grid = new Float32Array(n * n * 2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) grid.set(stoneAt(towns, i * 8, j * 8), (j * n + i) * 2);
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
      const a = i >> 2, b = j >> 2, p = (i & 3) / 4, q = (j & 3) / 4, o = (b * n + a) * 2, m = n * 2, at = (e) => (grid[o + e] * (1 - p) + grid[o + 2 + e] * p) * (1 - q) + (grid[o + m + e] * (1 - p) + grid[o + m + 2 + e] * p) * q, k = (j * CELLS + i) * 4;
      data[k + 2] = 255 * at(0); data[k + 3] = (255 * (at(1) - 0.5)) / 0.75;
    }
  }
  /** How many buildings are not finished yet: their ground changes when they are */
  const unfinished = () => { let n = 0; for (const b of ctx.sim.all('building')) if (b.site) n++; return n; };
  /** The next road seen from a door, in metres of the building */
  function roadTo(x, z, s, c, door, front) {
    const px = x + door * c + front * s, pz = z - door * s + front * c; let best = JOIN, to = null;
    for (let j = Math.max(0, Math.floor(pz - JOIN)); j <= Math.min(N - 1, pz + JOIN); j++) for (let i = Math.max(0, Math.floor(px - JOIN)); i <= Math.min(N - 1, px + JOIN); i++) if (road[j * N + i]) {
      const dx = i + 0.5 - x, dz = j + 0.5 - z, u = dx * c - dz * s, t = dx * s + dz * c, far = Math.hypot(u - door, t - front); if (t > front - 0.5 && far < best) { best = far; to = [door, front, u, t]; }
    }
    return to;
  }
  /** Fields and building sites as earth; paving and the distance to the walls of everything else. */
  function layOut() {
    const base = ctx.world.groundMask.base?.data;
    fields.fill(0); cover.fill(0); own.fill(0); care.fill(0); court.fill(0); sites = unfinished();
    who.fill(0); if (base) for (let k = 0; k < base.length; k += 2) { base[k] = 255; base[k + 1] = 0; }
    const laid = [], least = new Float32Array(N * N).fill(99);
    for (const b of ctx.sim.all('building')) {
      const v = (b.type === 'field' ? FIELD : b.site ? SITE : 0) * 255, w = b.w / 2000, d = b.d / 2000, x = b.x / 1000, z = b.z / 1000, a = b.rot * TURN, s = Math.sin(a), c = Math.cos(a), r = Math.hypot(w, d) + 1.6;
      if (!OUTSIDE.includes(b.type)) {
        const R = Math.max(w, d) + CARE[1], k = CELLS / N;
        for (let j = Math.max(0, Math.floor((z - R) * k)); j <= Math.min(CELLS - 1, (z + R) * k); j++) for (let i = Math.max(0, Math.floor((x - R) * k)); i <= Math.min(CELLS - 1, (x + R) * k); i++) {
          const near = 255 * Math.min(1, (R - Math.hypot((i + 0.5) / k - x, (j + 0.5) / k - z)) / (CARE[1] - CARE[0])), q = j * CELLS + i;
          if (near > care[q]) care[q] = near;
        }
      }
      if (!v) {
        if (b.type === 'meadow') continue;
        const people = ctx.sim.get(b.town)?.people ?? 'lindra', line = outline(b.type, people);
        const wall = line ? line.at : (u, t) => Math.hypot(Math.max(0, Math.abs(u) - w), Math.max(0, Math.abs(t) - d)) + Math.min(0, Math.max(Math.abs(u) - w, Math.abs(t) - d));
        const R = Math.hypot(w, d) + JOIN, j0 = Math.max(0, Math.floor(z - R)), j1 = Math.min(N - 1, Math.floor(z + R)), i0 = Math.max(0, Math.floor(x - R)), i1 = Math.min(N - 1, Math.floor(x + R)), off = new Float32Array((j1 - j0 + 1) * (i1 - i0 + 1));
        laid.push({ b, wall, off, w, d, x, z, s, c, j0, j1, i0, i1 }); const id = laid.length; let o = 0;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = i + 0.5 - x, dz = j + 0.5 - z, k = j * N + i, u = dx * c - dz * s, t = dx * s + dz * c, f = (off[o++] = Math.abs(u) - w > 6.5 || Math.abs(t) - d > 6.5 ? 6 : wall(u, t)); if (f < least[k]) { least[k] = f; who[k] = id; } }
        continue;
      }
      for (let j = Math.max(0, Math.floor(z - r)); j <= Math.min(N - 1, z + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(N - 1, x + r); i++) {
        const dx = i + 0.5 - x, dz = j + 0.5 - z, u = Math.abs(dx * c - dz * s) - w, t = Math.abs(dx * s + dz * c) - d, out = Math.hypot(Math.max(0, u), Math.max(0, t));
        // Soften the union, never the seam between two fields. Splat a 5 × 5 tent from each occupied metre.
        if (b.type === 'field') {
          const k = j * N + i;
          if (u > 0 || t > 0 || fields[k]) continue;
          fields[k] = 1;
          for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
            if (i + dx < 0 || i + dx >= N || j + dz < 0 || j + dz >= N) continue;
            const at = k + dz * N + dx;
            cover[at] += (3 - Math.abs(dx)) * (3 - Math.abs(dz));
          }
          continue;
        }
        const q = u < -0.6 && t < -0.6 ? 255 : v * Math.max(0, 1 - out / 1.4), k = j * N + i;
        if (q > own[k]) own[k] = q;
      }
    }
    // Weight occupied cells more heavily so the crop fills the corners as well as the sides.
    for (let k = 0; k < cover.length; k++) if (cover[k] > 24) own[k] = Math.max(own[k], Math.min(255, (cover[k] - 24) * 4 + fields[k] * 100));
    const { id: land, places } = ctx.sim.def; for (const [name, from, to, half] of BEDS[land] ?? []) {
      const { x, z } = places[name]; for (let j = Math.floor(z / 1000 - half); j < z / 1000 + half; j++) for (let i = Math.floor(x / 1000 + from); i < x / 1000 + to; i++) own[j * N + i] = 255 * FIELD;
    }
    const { data } = ctx.world.groundMask; for (let k = 0; k < least.length; k++) { data[k * 4 + 3] = Math.max(0, Math.min(255, (2 - least[k]) * 63.75)); if (base && least[k] < 6) base[k * 2] = toByte(least[k]); }
    laid.forEach(({ b, wall, off, w, d, x, z, s, c, j0, j1, i0, i1 }, id) => {
      const kind = pavedOf(b.type), door = doorAt(b.type); let front = d + 2, o = 0;
      while (front > 0 && wall(door, front) > 0.2) front -= 0.2; // where the wall is in front of the door
      const at = { w, front, door, link: kind.step || kind.yard || kind.ring > 1 ? roadTo(x, z, s, c, door, front) : null };
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const f = off[o++], k = j * N + i; if (f >= 6 && !at.link) continue;
        // Never up to the wall of a neighbour, nor onto a field or a building site
        if ((who[k] !== id + 1 && least[k] < 0.8) || own[k] > 100) continue;
        const dx = i + 0.5 - x, dz = j + 0.5 - z, p = 255 * pavingAt(kind, dx * c - dz * s, dx * s + dz * c, f, at, rim);
        // No yard climbs down a cliff
        if (p > court[k] && p > 60 && f > 0 && ctx.sim.terrain.slopeAt(Math.round((i + 0.5) * 1000), Math.round((j + 0.5) * 1000)) > STEEP) continue;
        if (p > court[k]) { court[k] = p; if (base) base[k * 2 + 1] = f < -0.4 ? 0 : 255; }
      }
    });
  }
  /** Trampled paths: how much is walked in a place, made so soft that many ways side by side run together to one. The path itself is the crest of this, see crestAt() and terrain.js. */
  function wear(trail) {
    const { cells } = foot, { data } = trail, n = CELLS;
    let from = soft, to = other; from.set(cells);
    for (let round = 0; round < 3; round++) {
      for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; to[k] = (4 * from[k] + 2 * (from[k - 1] + from[k + 1] + from[k - n] + from[k + n]) + from[k - n - 1] + from[k - n + 1] + from[k + n - 1] + from[k + n + 1]) / 16; }
      [from, to] = [to, from];
    }
    if (from !== soft) soft.set(from);
    for (let k = 0; k < n * n; k++) { data[k * 4] = Math.min(255, soft[k] * GAIN); data[k * 4 + 1] = care[k]; }
    tint(data);
    trail.texture.needsUpdate = true;
  }
  const softAt = (u, v) => { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * CELLS + i; return (soft[k] * (1 - a) + soft[k + 1] * a) * (1 - b) + (soft[k + CELLS] * (1 - a) + soft[k + CELLS + 1] * a) * b; };
  /** Is there a path right here, 0 … 1? The same reckoning as in terrain.js. x, z in metres */
  function crestAt(x, z) {
    const u = x / 2 - 0.5, v = z / 2 - 0.5; if (u < 2 || v < 2 || u > CELLS - 4 || v > CELLS - 4) return 0;
    const c = softAt(u, v); if (c * GAIN < 14) return 0;
    const w = softAt(u - 1, v), e = softAt(u + 1, v), n = softAt(u, v - 1), s = softAt(u, v + 1), xx = w + e - 2 * c, zz = n + s - 2 * c, xz = (softAt(u + 1, v + 1) + softAt(u - 1, v - 1) - softAt(u + 1, v - 1) - softAt(u - 1, v + 1)) / 4;
    const low = (xx + zz) / 2 - Math.hypot((xx - zz) / 2, xz); if (-low < 0.02 * c) return 0;
    let a = xz, b = low - xx; if (Math.abs(low - zz) > Math.abs(b)) { a = low - zz; b = xz; }
    const off = (2 * Math.abs(((e - w) / 2) * a + ((s - n) / 2) * b)) / (Math.max(1e-6, Math.hypot(a, b)) * -low);
    return Math.max(0, Math.min(1, 1.6 - off)) * Math.min(1, (c * GAIN) / 60);
  }
  function paint(from, to, data) {
    for (let j = from; j < to; j++) {
      for (let i = 0; i < N; i++) {
        const at = j * N + i, p = at * 4, r = Math.max(roadShare(road, i, j) * 255, court[at]), g = Math.max(own[at], soft[(j >> 1) * CELLS + (i >> 1)] > 4 ? 255 * FOOT * crestAt(i + 0.5, j + 0.5) : 0);
        const e = Math.abs(data[p] - r) + Math.abs(data[p + 1] - g);
        if (e >= 1) { data[p] = r; data[p + 1] = g; if (e > changed) changed = e; }
      }
    }
  }
  function begin() { const again = dirty; road = roadCells(ctx.sim); foot = trodden(ctx.sim); if (dirty || roads !== ctx.sim.cache.nav.roadVersion) { layOut(); const { base } = ctx.world.groundMask; if (base) base.texture.needsUpdate = true; } roads = ctx.sim.cache.nav.roadVersion; trod = foot.version; dirty = false; const { trail } = ctx.world.groundMask; if (trail) wear(trail); row = 0; waited = 0; changed = again ? 255 : 0; }

  return {
    /** Buildings were added, moved or removed. */
    mark() { dirty = true; },
    /** All at once, after loading. */
    now() { const mask = ctx.world.groundMask; if (!mask) return; dirty = true; begin(); paint(0, N, mask.data); row = N; mask.touch(); },
    update(dt) {
      const mask = ctx.world.groundMask;
      if (!mask) return;
      waited += dt;
      if (row >= N) {
        const nav = ctx.sim.cache.nav;
        if (!dirty && waited > 0.4 && sites !== unfinished()) dirty = true;
        // Every touch() makes the grass grow anew: roads and buildings quickly, paths now and then
        if (!((dirty || nav?.roadVersion !== roads) && waited > 0.4) && !(waited > WAIT && nav?.trodVersion !== trod)) return;
        begin();
      }
      paint(row, Math.min(N, row + ROWS), mask.data);
      row += ROWS;
      if (row >= N && changed > 12) mask.touch();
    },
  };
}
