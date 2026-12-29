// Builds one geometry whose corners have a good and an evil place, colour and glow. Result fits material.js.

import * as T from 'three';
import { evilShape, mat4 } from '../kit/index.js';
import { barkUv, cellUv } from './leaves.js';

const col = new Map();
const rgb = (c) => { if (Array.isArray(c)) return c; if (!col.has(c)) { const q = new T.Color(c); col.set(c, [q.r, q.g, q.b]); } return col.get(c); };
const scaled = (c, k) => (k === 1 ? rgb(c) : rgb(c).map((v) => v * k));

const UP = new T.Vector3(0, 1, 0), LIFT = new T.Vector3(0, 0.4, 0);

/** Rings around a path; frames are carried along so that nothing twists by accident. */
function rings(path, radii, n, twist) {
  const P = path.map((p) => new T.Vector3(...p)), out = [], N = new T.Vector3(), B = new T.Vector3(), t = new T.Vector3();
  P.forEach((p, j) => {
    t.copy(P[Math.min(P.length - 1, j + 1)]).sub(P[Math.max(0, j - 1)]);
    if (t.lengthSq() < 1e-10) t.set(0, 1, 0);
    t.normalize();
    if (!j) N.set(Math.abs(t.x) < 0.8 ? 1 : 0, 0, Math.abs(t.x) < 0.8 ? 0 : 1);
    N.addScaledVector(t, -N.dot(t));
    if (N.lengthSq() < 1e-8) N.set(t.y, t.z, t.x).addScaledVector(t, -(t.y * t.x + t.z * t.y + t.x * t.z));
    N.normalize(); B.crossVectors(t, N);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2 + j * twist, d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      out.push([d.clone().multiplyScalar(radii[j]).add(p), d]);
    }
  });
  return out;
}

export class Sketch {
  constructor() { this.P = []; this.E = []; this.N = []; this.U = []; this.C = []; this.D = []; this.K = []; this.I = []; }

  get count() { return this.P.length / 3; }

  /** One corner. p, e: good and evil place */
  corner(p, e, n, u, v, c, ec, glow = 0, sway = 0, tint = 0) {
    this.P.push(p.x, p.y, p.z); this.E.push(e.x, e.y, e.z); this.N.push(n.x, n.y, n.z); this.U.push(u, v);
    this.C.push(...rgb(c)); this.D.push(...rgb(ec), glow); this.K.push(sway, tint);
    return this.count - 1;
  }

  /**
   * Bent tapering tube.
   * @param {{ path: number[][], r: number[], evil?: { path: number[][], r: number[], twist?: number }, n?: number, c: string, ec: string, tip?: string, glow?: number, sway?: (p: T.Vector3) => number, bark?: ''|'broad'|'needle' }} o  bark: '' for things without leaves in their material
   */
  limb({ path, r, evil = { path, r }, n = 5, c, ec, tip = ec, glow = 0, sway = () => 0, bark = 'broad' }) {
    const a = rings(path, r, n, 0), b = rings(evil.path, evil.r, n, evil.twist ?? 0), first = this.count, m = path.length;
    a.forEach(([p, d], k) => {
      const j = Math.floor(k / (n + 1)), i = k % (n + 1), u = i / n, v = j / (m - 1), last = j === m - 1;
      this.corner(p, b[k][0], d, ...(bark ? barkUv(bark === 'needle', u, v) : /** @type {[number, number]} */ ([u, v])), c, last ? tip : ec, last ? glow : 0, sway(p));
    });
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const q = first + j * (n + 1) + i, w = q + n + 1; this.I.push(q, q + 1, w, q + 1, w + 1, w); }
    return this;
  }

  /**
   * Picture of a plant, see CELLS in leaves.js. size: half its width, tall: height by width; e, es, eq: place, size and turn when evil (es 0: nothing left)
   * normal: one for all corners, or round: middle of a crown, whose corners then look away from it. low, elow: factor of the colour at the lower edge
   */
  card({ at, size, tall = 1, q, normal = UP, round = null, cell, c, shade = 1, low = 1, e = at, es = 0, eq = q, ec, elow = 1, glow = 0, sway = 0, foot = sway, tint = 1 }) {
    const b = this.count, v = new T.Vector3(), w = new T.Vector3(), n = new T.Vector3();
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      v.set(x * size, y * size * tall, 0).applyQuaternion(q).add(at);
      w.set(x * es, y * es * tall, 0).applyQuaternion(eq).add(e);
      if (round) n.copy(size ? v : at).sub(round).normalize().add(LIFT).normalize(); else n.copy(normal);
      this.corner(v, w, n, ...cellUv(cell, x * 0.5 + 0.5, y * 0.5 + 0.5), scaled(c, y < 0 ? shade * low : shade), scaled(ec, y < 0 ? elow : 1), glow, y < 0 ? foot : sway, tint);
    }
    this.I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    return this;
  }

  /**
   * Any geometry; it may have size 0 in one of its forms. m, em: [position, rotation, scale] good and evil; form changes a corner of the evil shape in place.
   * c and ec may be functions of the corner in model space (place, normal).
   */
  add(g, c, ec, m = [], em = m, { glow = 0, sway = 0, tint = 0, form } = {}) {
    const A = mat4(...m), B = mat4(...em), R = new T.Matrix3().getNormalMatrix(Math.abs(A.determinant()) > 1e-9 ? A : B), { position: p, normal: nn, uv } = g.attributes, b = this.count;
    const v = new T.Vector3(), w = new T.Vector3(), n = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); w.copy(v).applyMatrix4(B); v.applyMatrix4(A); form?.(w);
      n.fromBufferAttribute(nn, i).applyMatrix3(R).normalize();
      if (!(n.lengthSq() > 0.5)) n.set(0, 1, 0); // a normal of length 0 would turn the pixel black
      const s = uv ? uv.getX(i) : 0, t = uv ? uv.getY(i) : 0;
      this.corner(v, w, n, s, t, typeof c === 'function' ? c(v, n) : c, typeof ec === 'function' ? ec(w, n) : ec, glow, sway, tint);
    }
    if (g.index) for (const i of g.index.array) this.I.push(b + i); else for (let i = 0; i < p.count; i++) this.I.push(b + i);
    return this;
  }

  /** Free triangles [a, b, c] with one normal. */
  tri(good, evil, normal, c, ec, o = {}) {
    good.forEach((p, i) => this.I.push(this.corner(new T.Vector3(...p), new T.Vector3(...evil[i]), normal, i / 2, i % 2, Array.isArray(c) ? c[i] : c, Array.isArray(ec) ? ec[i] : ec, o.glow?.[i] ?? 0, o.sway?.[i] ?? 0, o.tint ?? 0)));
    return this;
  }

  build() {
    const g = new T.BufferGeometry(), f = (name, data, k) => g.setAttribute(name, new T.Float32BufferAttribute(data, k));
    f('position', this.P, 3); f('normal', this.N, 3); f('uv', this.U, 2); f('color', this.C, 3); f('aEvilCol', this.D, 4); f('aKind', this.K, 2);
    g.setIndex(this.I);
    let i = 0;
    return evilShape(g, (v) => v.fromArray(this.E, 3 * i++));
  }
}

/** Triangles of a geometry. */
export const triangles = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
