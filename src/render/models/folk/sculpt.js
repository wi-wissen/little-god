// Small modelling helper: indexed shapes with a colour name, an evil form and a limb per vertex. join() lays the variants
// of a figure into one geometry that stores common shapes only once.

import * as T from 'three';
import { mat4 } from '../../kit/index.js';
import { PAINT } from './looks.js';

const A = new T.Vector3(), B = new T.Vector3(), N = new T.Vector3();

/** Turn the triangles so that their front looks away from the axis of the figure, or from the middle of a closed shape; shadows need it. */
export function outward(verts, tris, closed) {
  const c = [0, 0, 0]; let sum = 0;
  if (closed) for (const { v } of verts) v.forEach((x, i) => { c[i] += x / verts.length; });
  for (let i = 0; i < tris.length; i += 3) {
    const [p, q, r] = [0, 1, 2].map((k) => verts[tris[i + k]].v);
    A.fromArray(q).sub(N.fromArray(p)); B.fromArray(r).sub(N.fromArray(p)); N.crossVectors(A, B);
    sum += N.x * (p[0] - c[0]) + N.z * (p[2] - c[2]) + (closed ? N.y * (p[1] - c[1]) : 0);
  }
  if (sum < 0) for (let i = 0; i < tris.length; i += 3) [tris[i + 1], tris[i + 2]] = [tris[i + 2], tris[i + 1]];
  return tris;
}

export class Sculpt {
  /** @param {number} size of the skeleton; positions given to the methods are those of an adult */
  constructor(size = 1) { this.size = size; this.shapes = []; }

  /**
   * One shape. @param {{ v: number[], e?: number[], paint: string }[]} verts @param {number[]} tris
   * @param {{ limb: number, y?: number, z?: number, gear?: number, evilNormal?: boolean, split?: number, seam?: number[][] }} o see aLimb in
   *   shader.js; split: from this vertex on the triangles form a shape of their own (with common normals); seam: pairs of vertices at the same place
   */
  shape(verts, tris, { limb, y = 0, z = 0, gear = 0, evilNormal = false, split = 0, seam }) {
    const count = verts.length, n = new Float64Array(count * 3), at = (i) => (evilNormal && verts[i].e) || verts[i].v, good = [];
    for (let i = 0; i < tris.length; i += 3) {
      const a = tris[i], b = tris[i + 1], c = tris[i + 2], p = at(a), q = at(b), r = at(c);
      const ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], bx = r[0] - p[0], by = r[1] - p[1], bz = r[2] - p[2], x = ay * bz - az * by, u = az * bx - ax * bz, w = ax * by - ay * bx;
      if (x * x + u * u + w * w < 1e-14) continue;
      for (const k of [a, b, c]) { n[k * 3] += x; n[k * 3 + 1] += u; n[k * 3 + 2] += w; }
      good.push(a, b, c);
    }
    for (const [a, b] of seam ?? []) for (let k = 0; k < 3; k++) n[b * 3 + k] = n[a * 3 + k] += n[b * 3 + k];
    const normal = (k) => { const x = n[k * 3], y = n[k * 3 + 1], q = n[k * 3 + 2], l = Math.sqrt(x * x + y * y + q * q); return l < 1e-8 ? [0, 1, 0] : [x / l, y / l, q / l]; };
    const part = (list) => {
      const place = new Int32Array(count).fill(-1), used = [];
      for (const k of list) place[k] = 0;
      for (let k = 0; k < count; k++) if (!place[k]) { place[k] = used.length; used.push(k); }
      if (used.length) this.shapes.push({ limb: [limb, y, z, gear], tris: list.map((k) => place[k]), verts: used.map((k) => ({ v: verts[k].v, e: verts[k].e ?? verts[k].v, n: normal(k), paint: PAINT[verts[k].paint] ?? verts[k].paint, f: verts[k].f })) });
    };
    if (split) { const low = [], high = []; for (let i = 0; i < good.length; i += 3) (Math.max(good[i], good[i + 1], good[i + 2]) < split ? low : high).push(good[i], good[i + 1], good[i + 2]); part(low); part(high); } else part(good);
    return this;
  }

  /**
   * Tube around the y axis from rings [y, radius x, radius z, centre x, centre z]. `paint` is one name or one per band;
   * `evil` the rings of the evil form, `jag` the depth of a pointed evil hem at the last ring.
   */
  tube(rings, paint, o, { n = 6, evil = rings, jag = 0, turn = 0.5, cap = false } = {}) {
    const verts = [], tris = [], bands = rings.length - 1, name = (b) => (Array.isArray(paint) ? paint[b] : paint);
    const ring = (i, col) => { for (let k = 0; k < n; k++) {
      const a = ((k + turn) / n) * Math.PI * 2, P = ([y, rx, rz = rx, cx = 0, cz = 0]) => [cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz], v = P(rings[i]), e = P(evil[i]);
      if (jag && i === bands) e[1] += k % 2 ? jag : -jag;
      verts.push({ v, e, paint: col });
    } };
    let last = null, start = 0;
    const flip = rings[0][0] < rings[bands][0];
    for (let b = 0; b < bands; b++) {
      if (name(b) !== last) { start = verts.length; ring(b, name(b)); last = name(b); } else start = verts.length - n;
      ring(b + 1, last);
      for (let k = 0; k < n; k++) { const a = start + k, c = start + (k + 1) % n; if (flip) tris.push(a, c, a + n, c, c + n, a + n); else tris.push(a, a + n, c, c, a + n, c + n); }
    }
    if (cap) { const c = verts.length - n; for (let k = 1; k < n - 1; k++) if (flip) tris.push(c, c + k, c + k + 1); else tris.push(c, c + k + 1, c + k); }
    return this.shape(verts, tris, o);
  }

  /** Sheet of cloth or hair: fn(u, v) → [good point, evil point], u and v 0 … 1. `paint` one name or a function of the row. */
  sheet(cols, rows, fn, paint, o) { // o.split may name the first row of a separate shape
    const verts = [], tris = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const [v, e = v] = fn(i / cols, j / rows, j); verts.push({ v, e, paint: typeof paint === 'function' ? paint(j, i) : paint }); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; tris.push(a, a + 1, b, a + 1, b + 1, b); }
    const closed = cols > 2 && Math.hypot(...verts[2 * cols + 1].v.map((x, i) => x - verts[cols + 1].v[i])) < 1e-6;
    return this.shape(verts, outward(verts, tris, closed), { ...o, split: o.split && (o.split + 1) * (cols + 1), seam: closed ? Array.from({ length: rows + 1 }, (_, j) => [j * (cols + 1), j * (cols + 1) + cols]) : undefined });
  }

  /** Ribbon through points, `w` wide, `side` its direction across. */
  band(points, w, side, paint, o, evil) {
    const at = (list, i, s) => list[i].map((q, k) => q + side[k] * w * s);
    return this.sheet(points.length - 1, 1, (u, v) => { const i = Math.round(u * (points.length - 1)); return [at(points, i, v - 0.5), evil && at(evil, i, v - 0.5)]; }, paint, o);
  }

  /** Any Three.js geometry. `evil` maps a finished point [x, y, z] to its evil place. */
  add(geometry, paint, o, p, r, s, evil) {
    const g = geometry.clone().applyMatrix4(mat4(p, r, s)), a = g.attributes.position, verts = [];
    for (let i = 0; i < a.count; i++) { const v = [a.getX(i), a.getY(i), a.getZ(i)]; verts.push({ v, e: evil?.(v), paint }); }
    return this.shape(verts, g.index ? [...g.index.array] : verts.map((_, i) => i), o);
  }

  /** Turn the shapes from number `from` on around the x axis. @param {number} a radians, positive lowers what points to +z */
  tilt(from, [, y0, z0], a) {
    const c = Math.cos(a), s = Math.sin(a), turn = ([x, y, z], oy, oz) => [x, oy + (y - oy) * c - (z - oz) * s, oz + (y - oy) * s + (z - oz) * c];
    for (const { verts } of this.shapes.slice(from)) for (const q of verts) { q.v = turn(q.v, y0, z0); q.e = turn(q.e, y0, z0); q.n = turn(q.n, 0, 0); }
  }
}

/** Two numbers that tell shapes apart: half a millimetre counts. */
const key = (o) => {
  let a = 7, b = 11;
  const eat = (x) => { a = Math.imul(a ^ x, 16777619); b = Math.imul(b + x, 1540483477) ^ (b >>> 15); };
  for (const x of o.limb) eat(Math.round(x * 2000));
  for (const x of o.tris) eat(x);
  for (const { v, e, paint } of o.verts) { eat(Math.round(paint * 1000)); for (let i = 0; i < 3; i++) { eat(Math.round(v[i] * 2000)); eat(Math.round(e[i] * 2000)); } }
  return `${o.limb[0]}|${o.verts.length}|${o.tris.length}|${a}|${b}`;
};

/**
 * Lay several figures over each other; equal shapes are stored once. A figure shows the shapes of its look, the shader
 * folds the others up. @param {{ look: number, sculpt: Sculpt }[]} list @param {(looks: number[]) => number} column of the
 * set of looks in the texture of looks @returns {T.BufferGeometry}
 */
export function join(list, column) { const work = joining(list, column); for (;;) { const { done, value } = work.next(); if (done) return value; } }
/** The same in small steps, for a frame that has to go on. */
export function* joining(list, column) {
  const all = new Map(), size = list[0].sculpt.size;
  let some = 0;
  for (const { look, sculpt } of list) for (const s of sculpt.shapes) {
    const k = key(s); if (!all.has(k)) all.set(k, { ...s, looks: [] });
    const { looks } = all.get(k); if (looks.at(-1) !== look) looks.push(look);
    if ((some += s.verts.length) > 500) { some = 0; yield; }
  }
  const fine = list.some(({ sculpt }) => sculpt.fine), shapes = [];
  let count = 0, corners = 0, at = 0, base = 0;
  for (const s of all.values()) { count += s.verts.length; corners += s.tris.length; }
  const out = { position: 3, normal: 3, aEvil: 3, aLimb: 4, aTag: 4, ...(fine && { aFace: 4 }) }, index = new Uint32Array(corners);
  for (const k in out) out[k] = new T.BufferAttribute(new Float32Array(count * out[k]), out[k]);
  const { position, normal, aEvil, aLimb, aTag, aFace } = out;
  for (const { limb, tris, verts, looks } of all.values()) {
    const set = column(looks);
    shapes.push({ start: at, count: tris.length, looks });
    for (const t of tris) index[at++] = base + t;
    for (const { v, e, n, paint, f } of verts) {
      position.setXYZ(base, v[0] * size, v[1] * size, v[2] * size); normal.setXYZ(base, n[0], n[1], n[2]);
      aEvil.setXYZ(base, (e[0] - v[0]) * size, (e[1] - v[1]) * size, (e[2] - v[2]) * size);
      aLimb.setXYZW(base, limb[0], limb[1], limb[2], limb[3]); aTag.setXYZW(base, paint, set, size, 0);
      if (f) aFace?.setXYZW(base, f[0], f[1], f[2], f[3]);
      base++;
    }
    if ((some += verts.length) > 1000) { some = 0; yield; }
  }
  const g = new T.BufferGeometry();
  for (const k in out) g.setAttribute(k, out[k]);
  g.setIndex(new T.BufferAttribute(index, 1));
  g.userData.shapes = shapes;
  return g;
}

/** The shapes of a joined geometry that belong to the look `shown`, fixed to `look`, for use without FolkInstances. Shares the vertex data. */
export function single(joined, look, shown) {
  const g = new T.BufferGeometry(), all = joined.index.array, index = [];
  for (const k in joined.attributes) if (k !== 'aTag') g.setAttribute(k, joined.attributes[k]);
  const tag = joined.attributes.aTag.array.slice();
  for (let i = 3; i < tag.length; i += 4) tag[i] = look;
  g.setAttribute('aTag', new T.BufferAttribute(tag, 4));
  for (const s of joined.userData.shapes) if (s.looks.includes(shown)) for (let i = 0; i < s.count; i++) index.push(all[s.start + i]);
  g.setIndex(index);
  return g;
}
