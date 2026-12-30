// Forming the ground by hand. A stroke changes the grids of a world directly and remembers what was there, so it can be taken back.
// One tool = one function over the points under the brush; whole numbers only.

import { GRID, HIGHEST, LOWEST, STEP, distanceTo } from '../terrain.js';
import { M, clamp, idiv, isqrt } from '../fixed.js';
import { PAINT } from './world.js';

export const BRUSH = { r: [3 * M, 48 * M], strength: [1, 5] };
/** Beach: rise of the sand and fall of the sea bed per mm from the water line (permille), how far away the water line may be (points) */
const SHORE = { land: 75, sea: 95, step: 250, reach: 11 };
/** New land: [distance from the middle in permille of the radius, height]: meadow, beach, water line, sea bed */
const COAST = [[0, 3600], [400, 3000], [860, 0], [920, -1500], [1000, -12000]];
/** River: depth of its bed, steepness of the banks (permille), so far from the bed they may reach */
const RIVER = { wet: -2200, dry: 600, bank: 420, reach: 44 * M };
export const PAINTS = { none: 0, path: 1, road: 2 };

const smooth = (t) => idiv(t * t * (3000 - 2 * t), 1000000);
/** Strength of the brush: 1000 in the middle, 0 at its edge */
const falloff = (d, r) => (d >= r ? 0 : smooth(1000 - idiv(d * 1000, r)));

/** What a stroke has changed: { heights: [cells, before, after], paint: … } */
export class Stroke {
  /** @param {{ base: Int32Array, heights: Int32Array, paint: Uint8Array }} grids */
  constructor(grids) { this.grids = grids; this.old = { heights: new Map(), paint: new Map() }; }

  put(which, k, v) {
    const grid = this.grids[which];
    if (grid[k] === v) return;
    const old = this.old[which];
    if (!old.has(k)) old.set(k, grid[k]);
    grid[k] = v;
  }
  height(k, h) { this.put('heights', k, clamp(h, LOWEST, HIGHEST)); }

  /** Every point of the ground closer than r to a place or line: fn(cell, distance, height) */
  under(shape, r, fn) {
    const xs = shape.points?.map((p) => p[0]) ?? [shape.x], zs = shape.points?.map((p) => p[1]) ?? [shape.z], { heights } = this.grids;
    const lo = (v) => clamp(Math.ceil((Math.min(...v) - r) / STEP), 0, GRID - 1), hi = (v) => clamp(Math.floor((Math.max(...v) + r) / STEP), 0, GRID - 1);
    for (let j = lo(zs); j <= hi(zs); j++) for (let i = lo(xs); i <= hi(xs); i++) { const d = distanceTo(shape, i * STEP, j * STEP); if (d < r) fn(j * GRID + i, d, heights[j * GRID + i]); }
  }

  /** Up, or down with a negative amount (mm in the middle) */
  raise({ x, z, r, amount }) { this.under({ x, z }, r, (k, d, h) => this.height(k, h + idiv(amount * falloff(d, r), 1000))); }

  /** Flat land with a beach comes out of the sea, by at most `amount` at once; whatever is higher stays as it is. Strokes side by side make one island. */
  land({ x, z, r, amount }) {
    this.under({ x, z }, r, (k, d, h) => {
      const t = idiv(d * 1000, r), n = COAST.findIndex((c, i) => i && t <= c[0]), [a, from] = COAST[n - 1], [b, to] = COAST[n], goal = from + idiv((to - from) * (t - a), b - a);
      if (h < goal) this.height(k, Math.min(goal, h + amount));
    });
  }

  /** Towards the mean of the neighbours; amount: share in permille */
  smooth({ x, z, r, amount }) {
    const { heights: h } = this.grids, next = [], at = (i, j) => h[clamp(j, 0, GRID - 1) * GRID + clamp(i, 0, GRID - 1)];
    this.under({ x, z }, r, (k, d, own) => {
      const i = k % GRID, j = idiv(k, GRID), mean = idiv(at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1) + at(i - 2, j) + at(i + 2, j) + at(i, j - 2) + at(i, j + 2), 8);
      next.push(k, own + idiv((mean - own) * idiv(falloff(d, r) * amount, 1000), 1000));
    });
    for (let n = 0; n < next.length; n += 2) this.height(next[n], next[n + 1]);
  }

  /** Towards one height: a place for a town */
  level({ x, z, r, y, amount }) { this.under({ x, z }, r, (k, d, h) => this.height(k, h + idiv((y - h) * idiv(Math.min(1000, falloff(d, r) * 3) * amount, 1000), 1000))); }

  /** A steep coast becomes a beach: land near the water line sinks, the sea bed rises. The water line itself stays where it is. */
  shore({ x, z, r, amount }) {
    const { heights: h } = this.grids, next = [], n = SHORE.reach;
    this.under({ x, z }, r, (k, d, own) => {
      const i = k % GRID, j = idiv(k, GRID), wet = own < 0;
      let best = (n + 1) * (n + 1);
      for (let b = Math.max(0, j - n); b <= Math.min(GRID - 1, j + n); b++) for (let a = Math.max(0, i - n); a <= Math.min(GRID - 1, i + n); a++) {
        const q = (a - i) * (a - i) + (b - j) * (b - j);
        if (q < best && h[b * GRID + a] < 0 !== wet) best = q;
      }
      if (best > n * n) return;
      const far = isqrt(best * STEP * STEP) - idiv(STEP, 2), goal = wet ? Math.max(own, -SHORE.step - idiv(far * SHORE.sea, 1000)) : Math.min(own, SHORE.step + idiv(far * SHORE.land, 1000));
      next.push(k, own + idiv((goal - own) * idiv(falloff(d, r) * amount, 1000), 1000));
    });
    for (let q = 0; q < next.length; q += 2) this.height(next[q], next[q + 1]);
  }

  /** The dry bed stops in the sand, above the waves. Neither brush fills existing channels. */
  river({ points, r, dry = false }) {
    const floor = dry ? RIVER.dry : RIVER.wet, wide = Math.max(idiv(r, 2), 2 * M);
    this.under({ points }, wide + RIVER.reach, (k, d, h) => {
      const out = Math.max(0, d - wide), top = floor + idiv(out * RIVER.bank, 1000);
      if (h > top) this.height(k, d <= wide ? top : top + idiv((h - top) * smooth(idiv(out * 1000, RIVER.reach)), 1000));
    });
  }

  /** Paths and roads on cells of 1 m */
  paint({ points, r, value }) {
    const lo = (v) => clamp(idiv(Math.min(...v) - r, M), 0, PAINT - 1), hi = (v) => clamp(idiv(Math.max(...v) + r, M), 0, PAINT - 1), xs = points.map((p) => p[0]), zs = points.map((p) => p[1]);
    for (let j = lo(zs); j <= hi(zs); j++) for (let i = lo(xs); i <= hi(xs); i++) if (distanceTo({ points }, i * M + M / 2, j * M + M / 2) <= r) this.put('paint', j * PAINT + i, value);
  }

  /** The stroke is over. @returns {any|null} what History keeps; null: nothing has changed */
  end() {
    const out = {};
    for (const which of ['heights', 'paint']) {
      const cells = [...this.old[which].keys()].filter((k) => this.grids[which][k] !== this.old[which].get(k));
      if (cells.length) out[which] = { cells: Int32Array.from(cells), before: Int32Array.from(cells, (k) => this.old[which].get(k)), after: Int32Array.from(cells, (k) => this.grids[which][k]) };
    }
    return Object.keys(out).length ? out : null;
  }
}

/** Put a stroke back or on again. @param {'before'|'after'} side */
export function lay(grids, patch, side) { for (const which in patch) { const { cells, [side]: v } = patch[which]; for (let n = 0; n < cells.length; n++) grids[which][cells[n]] = v[n]; } }
