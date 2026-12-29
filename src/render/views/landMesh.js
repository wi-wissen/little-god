// The ground as 8 × 8 chunks that share one set of vertices; three levels of detail without cracks. No shader here.

import * as T from 'three';
import { GRID, STEP } from '../../sim/terrain.js';

export const CHUNKS = 8;
export const CELLS = (GRID - 1) / CHUNKS;
/** Grid cells per triangle pair in the levels of detail. */
export const LEVELS = [1, 2, 4];
/** Error of the coarsest level (mm) from which on a chunk stays finer */
const CLIFF = 2500;

/** Rectangle of points whose height differs, or null. Copies the new heights into `seen`. */
export function changedRect(heights, seen) {
  let i0 = GRID, j0 = GRID, i1 = -1, j1 = -1;
  for (let j = 0, k = 0; j < GRID; j++) for (let i = 0; i < GRID; i++, k++) {
    if (heights[k] === seen[k]) continue;
    seen[k] = heights[k];
    if (i < i0) i0 = i;
    if (i > i1) i1 = i;
    if (j < j0) j0 = j;
    j1 = j;
  }
  return j1 < 0 ? null : { i0, j0, i1, j1 };
}

/** Normals of the points in the rectangle from the slopes to their neighbours. */
export function fillNormals(heights, out, { i0, j0, i1, j1 }) {
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * GRID + i, l = i > 0 ? 1 : 0, r = i < GRID - 1 ? 1 : 0, u = j > 0 ? GRID : 0, d = j < GRID - 1 ? GRID : 0;
    const x = (heights[k - l] - heights[k + r]) / ((l + r) * STEP), z = (heights[k - u] - heights[k + d]) / (((u + d) / GRID) * STEP), q = 1 / Math.sqrt(x * x + 1 + z * z);
    out[k * 3] = x * q; out[k * 3 + 1] = q; out[k * 3 + 2] = z * q;
  }
}

/** Triangles of a chunk. Coarse cells at the border keep all points of the fine grid there, so neighbours always fit. */
export function chunkIndex(ci, cj, step, out = []) {
  const i0 = ci * CELLS, j0 = cj * CELLS, i1 = i0 + CELLS, j1 = j0 + CELLS, id = (i, j) => j * GRID + i;
  for (let j = j0; j < j1; j += step) for (let i = i0; i < i1; i += step) {
    const e = i + step, s = j + step;
    if (step === 1 || (i > i0 && j > j0 && e < i1 && s < j1)) { out.push(id(i, j), id(i, s), id(e, j), id(i, s), id(e, s), id(e, j)); continue; }
    // Fan around the middle; ring counter-clockwise seen from above
    const ring = [], mid = id(i + step / 2, j + step / 2);
    for (let n = 0; n < step; n += i === i0 ? 1 : step) ring.push(id(i, j + n));
    for (let n = 0; n < step; n += s === j1 ? 1 : step) ring.push(id(i + n, s));
    for (let n = 0; n < step; n += e === i1 ? 1 : step) ring.push(id(e, s - n));
    for (let n = 0; n < step; n += j === j0 ? 1 : step) ring.push(id(e - n, j));
    for (let n = 0; n < ring.length; n++) out.push(mid, ring[n], ring[(n + 1) % ring.length]);
  }
  return out;
}

/** Metres below the sea where a slope at the rim ends; share of its height it reaches outward; how far down its rows lie (0 … 1) */
const FOOT = -12, OUT = 0.5, ROWS = [0, 0.12, 0.3, 0.52, 0.76, 1];

/**
 * A mountain may stand on the rim of the land. There it goes on outside, down into the sea; without that one looks into it from behind.
 * @param {ArrayLike<number>} heights mm @returns {{ position: number[], normal: number[], index: number[] }} empty where only sea is at the rim
 */
export function rimSlope(heights) {
  const position = [], normal = [], index = [], last = GRID - 1, m = STEP / 1000, n = ROWS.length;
  // Each side runs so that the outside lies to the same hand
  const sides = [[(a) => [a, last], 0, 1], [(a) => [last, last - a], 1, 0], [(a) => [last - a, 0], 0, -1], [(a) => [0, a], -1, 0]];
  for (const [at, ox, oz] of sides) {
    let before = false;
    for (let a = 0; a <= last; a++) {
      const h = (b) => { const [i, j] = at(Math.min(last, Math.max(0, b))); return heights[j * GRID + i] / 1000; };
      const on = Math.max(h(a - 1), h(a), h(a + 1)) > -1;
      if (on) {
        const [i, j] = at(a), high = Math.max(0, h(a) - FOOT), start = position.length / 3;
        ROWS.forEach((t, r) => {
          // Uneven like the rock beside it, but the first row is the rim itself
          const wave = r ? 1 + 0.3 * Math.sin(a * 0.83 + r * 1.9) + 0.2 * Math.sin(a * 0.31 - r) : 0, d = high * OUT * t * wave;
          position.push(i * m + ox * d, h(a) - high * t, j * m + oz * d); normal.push(ox * 0.89, 0.45, oz * 0.89);
        });
        if (before) for (let r = 0; r < n - 1; r++) { const p = start - n + r, q = start + r; index.push(p, p + 1, q, p + 1, q + 1, q); }
      }
      before = on;
    }
  }
  return { position, normal, index };
}

export class LandMesh {
  /** @param {T.Material} material */
  constructor(material) {
    this.seen = new Int32Array(GRID * GRID).fill(-0x7fffffff);
    this.position = new T.BufferAttribute(new Float32Array(GRID * GRID * 3), 3);
    this.normal = new T.BufferAttribute(new Float32Array(GRID * GRID * 3), 3);
    for (let k = 0; k < GRID * GRID; k++) { this.position.array[k * 3] = ((k % GRID) * STEP) / 1000; this.position.array[k * 3 + 2] = (Math.floor(k / GRID) * STEP) / 1000; }
    this.group = new T.Group();
    this.chunks = [];
    for (let cj = 0; cj < CHUNKS; cj++) for (let ci = 0; ci < CHUNKS; ci++) {
      const g = new T.BufferGeometry(), index = [], ranges = [];
      for (const step of LEVELS) { const start = index.length; chunkIndex(ci, cj, step, index); ranges.push([start, index.length - start]); }
      g.setAttribute('position', this.position); g.setAttribute('normal', this.normal);
      g.setIndex(new T.BufferAttribute(new Uint32Array(index), 1));
      g.boundingSphere = new T.Sphere(); g.boundingBox = new T.Box3();
      const mesh = new T.Mesh(g, material);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
      this.chunks.push({ ci, cj, mesh, ranges, level: -1, rough: false });
    }
    /** What goes on outside of the land; only there if mountains stand on its rim */
    this.rim = new T.Mesh(new T.BufferGeometry(), material);
    this.rim.receiveShadow = true; this.rim.matrixAutoUpdate = false; this.rim.visible = false;
    this.group.add(this.rim);
    this.setLevels(null);
  }

  edge(heights) {
    const { position, normal, index } = rimSlope(heights);
    this.rim.visible = index.length > 0;
    this.rim.geometry.dispose();
    if (!index.length) return;
    const g = this.rim.geometry = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3)); g.setIndex(index);
    g.computeBoundingSphere();
  }

  /** Take over changed heights. @returns the rectangle or null; `touched` is the one of the normals */
  sync(heights) {
    const r = changedRect(heights, this.seen);
    if (!r) return null;
    const p = this.position, n = this.normal, grown = { i0: Math.max(0, r.i0 - 1), j0: Math.max(0, r.j0 - 1), i1: Math.min(GRID - 1, r.i1 + 1), j1: Math.min(GRID - 1, r.j1 + 1) };
    for (let j = r.j0; j <= r.j1; j++) for (let i = r.i0; i <= r.i1; i++) { const k = j * GRID + i; p.array[k * 3 + 1] = heights[k] / 1000; }
    this.touched = grown;
    fillNormals(heights, n.array, grown);
    for (let j = grown.j0; j <= grown.j1; j++) { const start = (j * GRID + grown.i0) * 3, count = (grown.i1 - grown.i0 + 1) * 3; p.addUpdateRange(start, count); n.addUpdateRange(start, count); }
    p.needsUpdate = n.needsUpdate = true;
    for (const c of this.chunks) if (c.ci * CELLS <= r.i1 && (c.ci + 1) * CELLS >= r.i0 && c.cj * CELLS <= r.j1 && (c.cj + 1) * CELLS >= r.j0) this.bounds(c, heights);
    if (r.i0 === 0 || r.j0 === 0 || r.i1 === GRID - 1 || r.j1 === GRID - 1) this.edge(heights);
    return r;
  }

  bounds(c, heights) {
    const i0 = c.ci * CELLS, j0 = c.cj * CELLS, g = c.mesh.geometry, m = STEP / 1000;
    let lo = Infinity, hi = -Infinity;
    for (let j = j0; j <= j0 + CELLS; j++) for (let i = i0; i <= i0 + CELLS; i++) { const h = heights[j * GRID + i]; if (h < lo) lo = h; if (h > hi) hi = h; }
    g.boundingBox.min.set(i0 * m, lo / 1000, j0 * m); g.boundingBox.max.set((i0 + CELLS) * m, hi / 1000, (j0 + CELLS) * m);
    g.boundingBox.getBoundingSphere(g.boundingSphere);
    // Cliffs lose their form in coarse cells
    const s = LEVELS[2], at = (i, j) => heights[j * GRID + i];
    c.rough = false;
    for (let j = j0; j < j0 + CELLS && !c.rough; j += s) for (let i = i0; i < i0 + CELLS; i += s) if (Math.abs(at(i + s / 2, j + s / 2) * 4 - at(i, j) - at(i + s, j) - at(i, j + s) - at(i + s, j + s)) > CLIFF * 4) { c.rough = true; break; }
    c.mesh.visible = hi > -5000; // deeper ground is hidden by the sea
  }

  /** Choose the detail by distance. @param {T.Vector3|null} eye @param {number} [near] metres of full detail */
  setLevels(eye, near = 170) {
    for (const c of this.chunks) {
      const s = c.mesh.geometry.boundingSphere, d = eye ? eye.distanceTo(s.center) : 0, level = d < near * (c.rough ? 1.3 : 1) ? 0 : c.rough || d < near * 2.2 ? 1 : 2;
      if (level === c.level) continue;
      c.level = level;
      c.mesh.geometry.setDrawRange(...c.ranges[level]);
    }
  }

  dispose() { for (const c of this.chunks) c.mesh.geometry.dispose(); this.rim.geometry.dispose(); }
}
