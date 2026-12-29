// Geometry helpers. Lengths in metres, models stand on y = 0, forward is +z.

import * as T from 'three';

export const V = (x, y, z) => new T.Vector3(x, y, z);
/** Matrix from position, Euler rotation and scale (number or triple). */
export const mat4 = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => new T.Matrix4().compose(
  new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), typeof s === 'number' ? V(s, s, s) : new T.Vector3(...s));

/**
 * Join parts into one mesh with vertex colours.
 * @param {[T.BufferGeometry, (string|null)?, number[]?, number[]?, (number|number[])?][]} list geometry, colour, position, rotation, scale
 */
export function merge(list) {
  const parts = list.map(([g0, col, p, r, s]) => ({ g: (g0.index ? g0.toNonIndexed() : g0.clone()).applyMatrix4(mat4(p, r, s)), col }));
  const n = parts.reduce((sum, { g }) => sum + g.attributes.position.count, 0);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2), E = new Float32Array(n * 3), c = new T.Color();
  let k = 0, evil = false;
  for (const { g, col } of parts) {
    const a = g.attributes, m = a.position.count;
    P.set(a.position.array, k * 3);
    N.set(a.normal.array, k * 3);
    if (a.uv) U.set(a.uv.array, k * 2);
    if (a.aEvil) { E.set(a.aEvil.array, k * 3); evil = true; }
    if (a.color && !col) C.set(a.color.array, k * 3);
    else { c.set(col || '#fff'); for (let i = 0; i < m; i++) C.set([c.r, c.g, c.b], (k + i) * 3); }
    k += m;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('normal', new T.BufferAttribute(N, 3));
  g.setAttribute('uv', new T.BufferAttribute(U, 2));
  g.setAttribute('color', new T.BufferAttribute(C, 3));
  if (evil) g.setAttribute('aEvil', new T.BufferAttribute(E, 3));
  return g;
}

/**
 * Give a finished geometry an evil shape: fn moves a vertex from its good to its evil place. The shader blends
 * between both with the alignment. Apply it after merge().
 * @param {T.BufferGeometry} g @param {(v: T.Vector3) => void} fn changes v in place
 */
export function evilShape(g, fn) {
  const p = g.attributes.position, e = new Float32Array(p.count * 3), v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const { x, y, z } = v; fn(v); e.set([v.x - x, v.y - y, v.z - z], i * 3); }
  g.setAttribute('aEvil', new T.BufferAttribute(e, 3));
  return g;
}

export const box = (w, h, d) => new T.BoxGeometry(w, h, d);
export const sph = (r = 1, n = 18) => new T.SphereGeometry(r, n, Math.round(n * 0.7));
export const cyl = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n);
export const cone = (r, h, n = 10) => new T.ConeGeometry(r, h, n);
export const cap = (r, l) => new T.CapsuleGeometry(r, l, 5, 12);
/** Turned body from [radius, height] pairs. */
export const lathe = (pts, n = 12) => new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), n);

/** Soft block standing on y = 0. */
export function rbox(w, h, d, r = 0.12) {
  const s = new T.Shape(), x = w / 2 - r, y = h - r;
  s.moveTo(-x, r); s.lineTo(x, r); s.lineTo(x, y); s.lineTo(-x, y);
  return new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelSize: r, bevelThickness: r, bevelSegments: 3 }).translate(0, 0, -d / 2 + r);
}

/** Roof with a sagging ridge line, ridge along z. */
export function gable(w, h, d, r = 0.1) {
  const s = new T.Shape();
  s.moveTo(-w / 2, 0); s.quadraticCurveTo(-w * 0.2, h * 0.35, 0, h); s.quadraticCurveTo(w * 0.2, h * 0.35, w / 2, 0);
  const g = new T.ExtrudeGeometry(s, { depth: d, steps: 6, bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -d / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + 0.16 * ((p.getZ(i) / d) * 2) ** 2));
  g.computeVertexNormals();
  return g;
}

/** Irregular lump: every corner is pushed in or out by up to `amount`. */
export function rough(g0, amount = 0.2, seed = 1) {
  const g = g0.index ? g0.toNonIndexed() : g0.clone(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = (v) => Math.round(v * 50);
    const h = Math.sin(q(x) * 12.9898 + q(y) * 78.233 + q(z) * 37.719 + seed * 4.1) * 43758.5453, k = 1 + (h - Math.floor(h) - 0.5) * 2 * amount;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}
