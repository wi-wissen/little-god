// Height map: 257 × 257 points, 2 m apart, heights in mm. Sea level is 0. World coordinates run from 0 to 512000 mm.

import { M, clamp, idiv, isqrt, rotate } from './fixed.js';

export const GRID = 257;
export const STEP = 2 * M;
export const SIZE = (GRID - 1) * STEP;
export const LOWEST = -30 * M;
export const HIGHEST = 80 * M;

export class Terrain {
  constructor() {
    this.heights = new Int32Array(GRID * GRID);
    /** Increases with every change; renderer and path finding compare it. */
    this.version = 0;
  }

  at(i, j) { return this.heights[clamp(j, 0, GRID - 1) * GRID + clamp(i, 0, GRID - 1)]; }

  /** Ground height (mm) at a world position, bilinear. */
  heightAt(x, z) {
    x = clamp(x, 0, SIZE - 1); z = clamp(z, 0, SIZE - 1);
    const i = idiv(x, STEP), j = idiv(z, STEP), u = x - i * STEP, v = z - j * STEP, k = j * GRID + i, h = this.heights;
    const a = h[k] * (STEP - u) + h[k + 1] * u, b = h[k + GRID] * (STEP - u) + h[k + GRID + 1] * u;
    return Math.round((a * (STEP - v) + b * v) / (STEP * STEP));
  }

  /** Gradient in permille (rise per metre) as { x, z }. */
  gradient(x, z) {
    return { x: idiv(this.heightAt(x + M, z) - this.heightAt(x - M, z), 2), z: idiv(this.heightAt(x, z + M) - this.heightAt(x, z - M), 2) };
  }

  /** Steepness in permille (1000 = 45°, 364 = 20°). */
  slopeAt(x, z) { const g = this.gradient(x, z); return isqrt(g.x * g.x + g.z * g.z); }

  /** slopeAt() > most, without the root */
  isSteeper(x, z, most) {
    const gx = idiv(this.heightAt(x + M, z) - this.heightAt(x - M, z), 2), gz = idiv(this.heightAt(x, z + M) - this.heightAt(x, z - M), 2);
    return gx * gx + gz * gz >= (most + 1) * (most + 1);
  }

  isWater(x, z) { return this.heightAt(x, z) < 0; }
  inside(x, z) { return x >= 0 && z >= 0 && x < SIZE && z < SIZE; }

  /**
   * Level a rotated rectangle (w along its local x, d along its local z) to its mean height. The ground inside is exactly
   * flat; the soft edge starts up to one grid cell outside and is `margin` wide. @returns {number} the new height
   */
  flatten(cx, cz, w, d, rot = 0, margin = 4 * M) {
    const hw = idiv(w, 2), hd = idiv(d, 2), pad = idiv(STEP * 1415, 1000), reach = hw + hd + 2 * pad + margin;
    const i0 = clamp(Math.floor((cx - reach) / STEP), 0, GRID - 1), i1 = clamp(Math.ceil((cx + reach) / STEP), 0, GRID - 1);
    const j0 = clamp(Math.floor((cz - reach) / STEP), 0, GRID - 1), j1 = clamp(Math.ceil((cz + reach) / STEP), 0, GRID - 1);
    const hits = [];
    let sum = 0, n = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const p = rotate(i * STEP - cx, j * STEP - cz, -rot), ax = Math.abs(p.x) - hw, az = Math.abs(p.z) - hd, k = j * GRID + i;
      if (ax <= 0 && az <= 0) { sum += this.heights[k]; n++; }
      const ox = Math.max(0, ax - pad), oz = Math.max(0, az - pad), out = isqrt(ox * ox + oz * oz);
      if (out === 0 || out < margin) hits.push(k, out);
    }
    const y = n ? Math.round(sum / n) : this.heightAt(cx, cz);
    for (let q = 0; q < hits.length; q += 2) {
      const k = hits[q], out = hits[q + 1];
      this.heights[k] = out === 0 ? y : mix(y, this.heights[k], smooth(idiv(out * 1000, margin)));
    }
    this.version++;
    return y;
  }
}

/** Repeatable lattice value 0 … 1000. */
export function lattice(seed, i, j) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) % 1001;
}

const smooth = (t) => idiv(t * t * (3000 - 2 * t), 1000000); // t in permille
const mix = (a, b, t) => a + idiv((b - a) * t, 1000);

/** Value noise 0 … 1000. @param {number} cell lattice spacing in mm */
export function noise(seed, x, z, cell) {
  const i = Math.floor(x / cell), j = Math.floor(z / cell);
  const u = smooth(idiv((x - i * cell) * 1000, cell)), v = smooth(idiv((z - j * cell) * 1000, cell));
  const a = lattice(seed, i, j) * (1000 - u) + lattice(seed, i + 1, j) * u;
  const b = lattice(seed, i, j + 1) * (1000 - u) + lattice(seed, i + 1, j + 1) * u;
  return idiv(a * (1000 - v) + b * v, 1000000);
}

/** Points that a shape can change at all: [first column, first row, last column, last row]. */
function boxOf(s) {
  const all = [0, 0, GRID - 1, GRID - 1];
  if (s.r === undefined || s.type === 'island' || (s.x === undefined && !s.points)) return all;
  // No edge is wider than 40 m unless the shape says so
  const reach = s.r + (s.edge ?? 40 * M) + (s.fray ?? 0) + STEP, xs = s.points ? s.points.map((p) => p[0]) : [s.x], zs = s.points ? s.points.map((p) => p[1]) : [s.z], at = (v) => clamp(v, 0, GRID - 1);
  return [at(Math.floor((Math.min(...xs) - reach) / STEP)), at(Math.floor((Math.min(...zs) - reach) / STEP)), at(Math.ceil((Math.max(...xs) + reach) / STEP)), at(Math.ceil((Math.max(...zs) + reach) / STEP))];
}

/**
 * Fill the height map from a seed and a list of shapes.
 * @param {{ seed: number, shapes: any[] }} def
 */
export function generate(def) {
  const t = new Terrain(), { heights } = t;
  heights.fill(-12 * M);
  // Shapes ask only for the height at their own point; what needs the whole land (WHOLE) comes in between
  for (let from = 0; from < def.shapes.length;) {
    let to = from; while (to < def.shapes.length && !WHOLE[def.shapes[to].type]) to++;
    const some = def.shapes.slice(from, to);
    for (const s of some) {
      const [i0, j0, i1, j1] = boxOf(s), shape = SHAPES[s.type];
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * GRID + i; heights[k] = shape(heights[k], i * STEP, j * STEP, s, def.seed); }
    }
    if (to < def.shapes.length) WHOLE[def.shapes[to].type](heights, def.shapes[to], def.seed);
    from = to + 1;
  }
  for (let k = 0; k < heights.length; k++) heights[k] = clamp(heights[k], LOWEST, HIGHEST);
  return t;
}

/** Distance from a point to a shape's centre { x, z } or to its line { points: [[x, z], …] }. */
export function distanceTo(s, x, z) {
  if (!s.points) return isqrt((x - s.x) * (x - s.x) + (z - s.z) * (z - s.z));
  let best = Infinity;
  for (let n = 0; n < Math.max(1, s.points.length - 1); n++) {
    const [ax, az] = s.points[n], [bx, bz] = s.points[n + 1] ?? s.points[n], dx = bx - ax, dz = bz - az;
    const k = clamp(idiv(((x - ax) * dx + (z - az) * dz) * 4096, dx * dx + dz * dz || 1), 0, 4096);
    const ex = x - ax - idiv(dx * k, 4096), ez = z - az - idiv(dz * k, 4096);
    best = Math.min(best, ex * ex + ez * ez);
  }
  return isqrt(best);
}

/** 0 within r, 1000 from r + edge on, smooth in between; `fray` moves the outline in and out. */
function outside(s, x, z, seed, edge) {
  let d = distanceTo(s, x, z);
  const fray = s.fray ?? 0;
  if (d >= s.r + edge + fray) return 1000;
  if (fray) d += idiv((noise(seed + 21, x, z, s.cell ?? 24 * M) - 500) * fray, 500);
  return smooth(clamp(idiv((d - s.r) * 1000, edge), 0, 1000));
}

/** Rock massif: exactly h higher at the summit or crest, furrowed flanks, 0 at distance r. */
function massif(h, x, z, s, seed) {
  let d = distanceTo(s, x, z);
  if (d >= s.r) return h;
  const cell = s.cell ?? idiv(s.r, 3), rough = s.rough ?? 600;
  // Turned coordinates, so that no furrow follows the axes of the map
  const u = idiv(x * 4 + z * 3, 5), v = idiv(z * 4 - x * 3, 5), crease = (k, c) => 1000 - Math.abs(noise(seed + k, u, v, c) * 2 - 1000);
  // Only ever outwards: the foot at r stays seamless
  d += idiv(idiv(noise(seed + 31, u, v, cell * 2) * d, 1000) * rough, 2000);
  const t = clamp(1000 - idiv(d * 1000, s.r), 0, 1000), rise = idiv(idiv(t * t, 1000) * (2000 - t), 1000);
  const loss = idiv((1000 - idiv(crease(32, cell) * 3 + crease(33, idiv(cell * 2, 5)), 4)) * rough, 1000);
  return h + idiv(idiv(s.h * rise, 1000) * (1000 - idiv(loss * (1000 - idiv(t * t, 1000)), 1000)), 1000);
}

/** 1000 on the sharp crest between two hollows of the noise, 0 in the hollows */
const crest = (seed, x, z, cell) => 1000 - Math.abs(noise(seed, x, z, cell) * 2 - 1000);

/**
 * Rock with peaks and saddles, side ridges and hollows, and debris at its foot. h: height of the highest peaks; the foot ends without a seam at r.
 * The line wanders, so that no chain looks drawn with a ruler. Meant to be followed by erode(), which digs the gullies.
 */
function crags(h, x, z, s, seed) {
  const far = distanceTo(s, x, z);
  if (far >= s.r) return h;
  const cell = s.cell ?? idiv(s.r, 2), rough = s.rough ?? 600, u = idiv(x * 4 + z * 3, 5), v = idiv(z * 4 - x * 3, 5), stray = idiv(s.r, 3);
  const wx = x + idiv((noise(seed + 61, u, v, s.r) - 500) * stray, 500), wz = z + idiv((noise(seed + 62, u, v, s.r) - 500) * stray, 500);
  const d = distanceTo(s, wx, wz), t = clamp(1000 - idiv(d * 1000, s.r), 0, 1000);
  // Three sizes of ridges, the finer ones only where the larger are high
  const a = crest(seed + 63, u + idiv(wx, 3), v, cell), b = crest(seed + 64, v, u, idiv(cell * 2, 5)), c = crest(seed + 65, u, v, idiv(cell, 6));
  const ridges = idiv(a * 550 + idiv(b * a, 1000) * 320 + idiv(c * b, 1000) * 130, 1000);
  // Peaks and saddles along the chain; flanks hollow like a fan of debris
  const peaks = 620 + idiv(noise(seed + 66, wx, wz, idiv(s.r * 9, 10)) * 380, 1000), rise = idiv(t * (450 + t), 1450);
  const high = idiv(idiv(s.h * peaks, 1000) * rise, 1000), kept = 1000 - idiv(rough * (1000 - ridges), 1000);
  return h + idiv(idiv(high * kept, 1000) * smooth(clamp(idiv((s.r - far) * 1000, idiv(s.r, 4)), 0, 1000)), 1000);
}

/** Order of all dry points from the highest to the lowest, by counting. */
function downhill(h, order) {
  const start = new Int32Array(HIGHEST * 2 / 64 + 2), key = (k) => (h[k] >> 6) + 1; let n = 0;
  for (let k = 0; k < h.length; k++) if (h[k] > 0) { start[key(k)]++; n++; }
  for (let q = start.length - 1, sum = 0; q >= 0; q--) { const c = start[q]; start[q] = sum; sum += c; }
  for (let k = 0; k < h.length; k++) if (h[k] > 0) order[start[key(k)]++] = k;
  return n;
}
/** Root of the water that comes together (cells) × slope (permille) from which on it digs */
const CALM = 1000;
/** The eight neighbours: step in the list, distance in mm */
const ROUND = Int32Array.of(1, -1, GRID, -GRID, GRID + 1, GRID - 1, 1 - GRID, -GRID - 1), AWAY = Int32Array.of(STEP, STEP, STEP, STEP, 2828, 2828, 2828, 2828);

/**
 * Rain on the whole land, `steps` times: water runs to the lowest neighbour and digs the deeper the more of it comes together and the steeper it runs. That makes
 * gullies with side gullies, ridges between them and hollows of brooks. Pits fill up. Then the ground creeps, which rounds what is gentle. The sea stays.
 * force, creep: how much, in permille
 */
function erode(h, /** @type {any} */ { steps = 10, force = 1000, creep = 300 }) {
  const order = new Int32Array(h.length), water = new Int32Array(h.length), old = new Int32Array(h.length);
  for (let round = 0; round < steps; round++) {
    const n = downhill(h, order); water.fill(1);
    for (let q = 0; q < n; q++) {
      const k = order[q], i = k % GRID;
      if (i === 0 || i === GRID - 1 || k < GRID || k >= h.length - GRID) continue;
      let best = 0, to = -1, low = HIGHEST * 2;
      // Every place prefers some directions a little, or runs on an even slope would lie side by side like combed hair; so they meet and branch
      let bits = Math.imul(k, 1274126177); bits = Math.imul(bits ^ (bits >>> 13), 668265263); let most = 0;
      for (let q = 0; q < 8; q++) { const step = ROUND[q], y = h[k + step], fall = idiv((h[k] - y) * 1000, AWAY[q]), like = fall * (5 + ((bits >>> (q * 3)) & 7)); if (y < low) low = y; if (fall > 0 && like > most) { most = like; best = fall; to = k + step; } }
      if (to < 0) { h[k] = low + 20; continue; }
      water[to] += water[k];
      // A trickle on a gentle slope moves nothing, and near the sea the shore keeps its form
      const power = idiv(isqrt(water[k] * 100) * best, 10) - CALM;
      if (power <= 0) continue;
      const dig = idiv(idiv(power * force, 16_000) * Math.min(h[k], 8 * M), 8 * M);
      h[k] -= Math.min(dig, idiv((h[k] - Math.max(0, h[to])) * 2, 5));
    }
    if (!creep) continue;
    old.set(h);
    for (let q = 0; q < n; q++) {
      const k = order[q], i = k % GRID;
      if (i === 0 || i === GRID - 1 || k < GRID || k >= h.length - GRID) continue;
      const mean = idiv(old[k + 1] + old[k - 1] + old[k + GRID] + old[k - GRID], 4), gap = mean - old[k];
      // Rock keeps its edges, meadows do not
      const soft = Math.max(150, 1000 - idiv(Math.abs(old[k + 1] - old[k - 1]) + Math.abs(old[k + GRID] - old[k - GRID]), 4));
      h[k] = Math.max(1, h[k] + idiv(idiv(gap * creep, 1000) * soft, 1000));
    }
  }
}

/**
 * Beds of hard and soft rock: steep ground breaks into ledges and walls, about `step` high, along tilted layers; in some places more, in others not at all. force: permille
 */
function ledges(h, { step = 7 * M, force = 800 }, seed) {
  const old = h.slice();
  for (let j = 1; j < GRID - 1; j++) for (let i = 1; i < GRID - 1; i++) {
    const k = j * GRID + i; if (old[k] < 3 * M) continue;
    const gx = idiv(old[k + 1] - old[k - 1], 4), gz = idiv(old[k + GRID] - old[k - GRID], 4), steep = isqrt(gx * gx + gz * gz); if (steep < 380) continue;
    const x = i * STEP, z = j * STEP, some = clamp((noise(seed + 81, x, z, 34 * M) - 330) * 4, 0, 1000), bed = old[k] + idiv(x * 21 - z * 13, 100) + (noise(seed + 82, x, z, 26 * M) - 500) * 11 + 1000 * M;
    const f = idiv((bed - Math.floor(bed / step) * step) * 1000, step), to = f < 620 ? idiv(f * 200, 620) : 200 + idiv((f - 620) * 800, 380);
    h[k] = Math.max(1, old[k] + idiv(idiv(idiv((to - f) * step, 1000) * Math.min(1000, (steep - 380) * 3), 1000) * idiv(some * force, 1000), 1000));
  }
}

/** Shapes of the whole land: (all heights, shape, seed) */
const WHOLE = { erode, ledges };

/** Ground down to `depth` below the sea; what is deeper already stays. */
const carve = (h, x, z, s, seed, edge) => { const t = outside(s, x, z, seed, edge); return t === 1000 ? h : mix(Math.min(h, -s.depth), h, t); };

const plateau = (h, x, z, s, seed) => mix(s.y, h, outside(s, x, z, seed, s.edge ?? 20 * M));

/** Shapes: (height so far, x, z, shape, seed) → new height. All lengths in mm. */
export const SHAPES = {
  /** Round island with a frayed coast. { x, z, r, h, fray } */
  island(h, x, z, s, seed) {
    const d = isqrt((x - s.x) * (x - s.x) + (z - s.z) * (z - s.z)) + idiv((noise(seed, x, z, 48 * M) - 500) * (s.fray ?? 30 * M), 500);
    const t = clamp(idiv((s.r - d) * 1000, s.beach ?? 50 * M) + 400, 0, 1000);
    return Math.max(h, -12 * M + idiv(smooth(t) * (12 * M + s.h), 1000));
  },
  /** Rolling ground above the water. { h, cell } */
  hills(h, x, z, s, seed) {
    const w = clamp(idiv(h * 1000, 4 * M), 0, 1000);
    return h + idiv(idiv(noise(seed + 11, x, z, s.cell) * 7 + noise(seed + 12, x, z, idiv(s.cell, 3)) * 3, 10) * s.h * w, 1000000);
  },
  /** Land in two waves: long soft backs, h high and about `long` apart, with small knolls on them, `knoll` high and `cell` apart; between them hollows of brooks, `dell` deep. */
  rolling(h, x, z, s, seed) {
    const w = clamp(idiv(h * 1000, 4 * M), 0, 1000);
    if (!w) return h;
    // Backs are longer than wide and bend
    const bend = idiv((noise(seed + 71, x, z, s.long) - 500) * s.long, 1100) + idiv((noise(seed + 76, x, z, idiv(s.long, 3)) - 500) * s.long, 5000), u = idiv(x * 4 + z * 3, 5) + bend, v = idiv(z * 4 - x * 3, 5) - bend, n = noise(seed + 72, idiv(u * 5, 8), v, s.long);
    const back = smooth(clamp(idiv((n - 180) * 1000, 640), 0, 1000)), cell = s.cell ?? idiv(s.long, 4);
    const knoll = idiv(noise(seed + 73, u, v, cell) * 7 + noise(seed + 74, u, v, idiv(cell * 2, 5)) * 3, 10), run = Math.abs(noise(seed + 75, u, v, idiv(s.long * 3, 4)) - 500), dell = s.dell ? idiv(s.dell * (1000 - smooth(clamp(run * 9, 0, 1000))), 1000) : 0;
    return h + idiv((idiv(s.h * back, 1000) + idiv((s.knoll ?? 0) * knoll, 1000)) * w, 1000) - idiv(dell * w * clamp(idiv(back * 3, 2) + 200, 0, 1000), 1000000);
  },
  /** Peaks and chains of rock. { x, z | points, r, h, cell, rough } */
  massif: crags,
  /** Rain and creeping ground; see above. { steps, force, creep } Here only by name */
  erode: (h) => h,
  ledges: (h) => h,
  /** Lowers the land along a line, down to dry ground at least. { x, z | points, r, depth, edge, fray } */
  valley(h, x, z, s, seed) {
    if (h <= 600) return h;
    const t = 1000 - outside(s, x, z, seed, s.edge ?? 30 * M);
    return t === 0 ? h : Math.max(600, h - idiv(s.depth * t, 1000));
  },
  /** Sand blown into long bent ridges, gentle towards the wind and steep behind, h high and `gap` apart. { x, z | points, r, h, gap, edge, fray } */
  dunes(h, x, z, s, seed) {
    if (h <= 0) return h;
    const t = 1000 - outside(s, x, z, seed, s.edge ?? 20 * M);
    if (t === 0) return h;
    const u = idiv(x * 3 + z * 4, 5) + idiv((noise(seed + 91, x, z, s.gap * 2) - 500) * s.gap, 420), p = idiv((u - Math.floor(u / s.gap) * s.gap) * 1000, s.gap);
    const y = p < 660 ? smooth(idiv(p * 1000, 660)) : 1000 - smooth(idiv((p - 660) * 1000, 340)), some = clamp(noise(seed + 92, x, z, s.gap) * 2 - 420, 0, 1000);
    return h + idiv(idiv(idiv(s.h * y, 1000) * some, 1000) * idiv(t * Math.min(h, 1500), 1500), 1000);
  },
  /** Slopes become soft steps, `step` high, as people lay them out for tea and olives. { x, z | points, r, step, edge, fray } */
  terrace(h, x, z, s, seed) {
    if (h <= 1500) return h;
    const t = 1000 - outside(s, x, z, seed, s.edge ?? 20 * M);
    if (t === 0) return h;
    const f = idiv((h % s.step) * 1000, s.step), to = f < 640 ? idiv(f * 200, 640) : 200 + idiv(smooth(idiv((f - 640) * 1000, 360)) * 800, 1000);
    return h + idiv(idiv((to - f) * s.step, 1000) * t, 1000);
  },
  /** A tongue of lava that ran out and froze: broad back with ropes across it, steep edge. { points, r, h, edge, fray } */
  flow(h, x, z, s, seed) {
    if (h <= 0) return h;
    const t = 1000 - outside(s, x, z, seed, s.edge ?? 5 * M);
    return t === 0 ? h : h + idiv(idiv(s.h * t, 1000) * (780 + idiv(crest(seed + 95, x, z, 9 * M) * 22, 100)), 1000);
  },
  /** Peak. { x, z, r, h, cell, rough } rough: depth of the furrows in permille */
  mountain: massif,
  /** Mountain chain along a line. { points, r, h, cell, rough } */
  ridge: massif,
  /** Level ground at height y, for towns. { x, z | points, r, y, edge, fray } */
  plateau,
  flat: plateau,
  /** Cuts the coast with a gentle sandy shore. { x, z | points, r, depth, edge, fray } */
  bay: (h, x, z, s, seed) => carve(h, x, z, s, seed, s.edge ?? 40 * M),
  /** Still water; every surface lies at sea level, so the bed is below 0. { x, z | points, r, depth, edge, fray } */
  lake: (h, x, z, s, seed) => carve(h, x, z, s, seed, s.edge ?? 14 * M),
  /** The same along a line. { points, r, depth, edge, fray } */
  river: (h, x, z, s, seed) => carve(h, x, z, s, seed, s.edge ?? 10 * M),
  /** Lifts dry land near a point or line by h, which makes its shore a wall of rock. { x, z | points, r, h, edge } */
  cliff(h, x, z, s, seed) {
    if (h <= 0) return h;
    const t = 1000 - outside(s, x, z, seed, s.edge ?? 30 * M);
    if (t === 0) return h;
    const up = idiv(s.h * (700 + idiv(noise(seed + 41, x, z, 14 * M) * 3, 10)), 1000);
    return h + idiv(idiv(up * t, 1000) * Math.min(h, 1200), 1200);
  },
};
