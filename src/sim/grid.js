// Spatial index: 8 m cells. Results are sorted by id, so they never depend on insertion order.

import { M, clamp, idiv } from './fixed.js';
import { SIZE } from './terrain.js';

const CELL = 8 * M;
const N = Math.ceil(SIZE / CELL);
const cellOf = (x, z) => clamp(idiv(z, CELL), 0, N - 1) * N + clamp(idiv(x, CELL), 0, N - 1);

/** For places on the map: do both lie in one cell? */
export const sameCell = (ax, az, bx, bz) => ax >= 0 && az >= 0 && bx >= 0 && bz >= 0 && Math.trunc(ax / CELL) === Math.trunc(bx / CELL) && Math.trunc(az / CELL) === Math.trunc(bz / CELL);

export class SpatialGrid {
  constructor() {
    /** One layer per kind, so that looking for the few does not touch the many. @type {Map<string, any[][]>} */
    this.layers = new Map();
    /** Entity id → cell */
    this.where = new Map();
  }
  layer(kind) {
    let l = this.layers.get(kind);
    if (!l) this.layers.set(kind, l = Array.from({ length: N * N }, () => []));
    return l;
  }
  insert(e) { const c = cellOf(e.x, e.z); this.layer(e.kind)[c].push(e); this.where.set(e.id, c); }
  delete(e) { const c = this.where.get(e.id); if (c !== undefined) { this.take(e, c); this.where.delete(e.id); } }
  take(e, c) { const l = this.layer(e.kind)[c], i = l.indexOf(e), last = l.pop(); if (last !== e) l[i] = last; }
  update(e) {
    const c = cellOf(e.x, e.z), old = this.where.get(e.id);
    if (old === c) return;
    if (old !== undefined) this.take(e, old);
    this.layer(e.kind)[c].push(e);
    this.where.set(e.id, c);
  }

  /** @param {(e: any, d2: number) => void} fn called in no particular order; it must not add, move or remove anything */
  scan(x, z, r, kind, fn) {
    if (kind) { const l = this.layers.get(kind); if (l) this.look(l, x, z, r, fn); } else for (const l of this.layers.values()) this.look(l, x, z, r, fn);
  }
  look(cells, x, z, r, fn) {
    const i0 = clamp(Math.floor((x - r) / CELL), 0, N - 1), i1 = clamp(Math.floor((x + r) / CELL), 0, N - 1);
    const j0 = clamp(Math.floor((z - r) / CELL), 0, N - 1), j1 = clamp(Math.floor((z + r) / CELL), 0, N - 1), rr = r * r;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const cell = cells[j * N + i];
      for (let k = 0; k < cell.length; k++) {
        const e = cell[k], d2 = (e.x - x) * (e.x - x) + (e.z - z) * (e.z - z);
        if (d2 <= rr) fn(e, d2);
      }
    }
  }
  near(x, z, r, kind) { const out = []; this.scan(x, z, r, kind, (e) => { out.push(e); }); return out.length > 1 ? out.sort((a, b) => a.id - b.id) : out; }
  nearest(x, z, r, kind, filter) {
    let best = null, bd = 0;
    this.scan(x, z, r, kind, (e, d) => { if ((!best || d < bd || (d === bd && e.id < best.id)) && (!filter || filter(e))) { best = e; bd = d; } });
    return best;
  }
}
