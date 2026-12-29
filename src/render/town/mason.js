// Builds placeholder buildings from few kinds of parts. Every part has a good and an evil place; the evil town as a whole
// rises and tapers (rise, taper). Colours come as [good, evil, layer]; without an evil one wet() makes it.

import * as T from 'three';
import { wet } from '../kit/material.js';
import { Sketch } from '../nature/sketch.js';
import { LAYERS, LIGHT, PATTERN } from './material.js';

const NONE = [0, 0, 0], up = new T.Vector3(0, 1, 0), t = new T.Vector3(), b = new T.Vector3(), FAR = 60;

/** Geometry from flat faces (3 or 4 corners each, counter-clockwise). */
export function faces(list) {
  const P = [];
  for (const f of list) for (let i = 2; i < f.length; i++) P.push(...f[0], ...f[i - 1], ...f[i]);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}
/** Rectangles [w, d, y, dx?, dz?] on top of each other, joined by flat sides: walls, pedestals, obelisks, hipped roofs. */
export function loft(rects) {
  const ring = ([w, d, y, x = 0, z = 0]) => [[x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2]], out = [];
  for (let i = 1; i < rects.length; i++) { const a = ring(rects[i - 1]), c = ring(rects[i]); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; out.push([a[k], a[n], c[n], c[k]]); } }
  const last = rects[rects.length - 1];
  if (last[0] > 0.01) out.push(ring(last));
  return faces(out);
}
/** Gable roof of tiles with thickness, ridge along z. curve > 1: concave slopes; lift raises the corners of the eaves. */
export function roofShell(w, h, d, { curve = 1.12, lift = 0, sag = 0.09, thick = 0.2, points = 5, rows = 4 } = {}) {
  const at = (i, j, down) => {
    const s = (i / (points - 1)) * 2 - 1, z = ((j / (rows - 1)) * 2 - 1), k = Math.abs(s);
    return [(s * w) / 2, h * (1 - k) ** curve * (1 - sag * (1 - z * z)) + lift * k ** 3 * z * z - (down ? thick : 0), (z * d) / 2];
  };
  const out = [];
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < points - 1; i++) {
    out.push([at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]);
    if (i === 0 || i === points - 2) out.push([at(i, j, 1), at(i + 1, j, 1), at(i + 1, j + 1, 1), at(i, j + 1, 1)]);
  }
  for (let i = 0; i < points - 1; i++) { const e = rows - 1; out.push([at(i, e, 1), at(i + 1, e, 1), at(i + 1, e), at(i, e)], [at(i + 1, 0, 1), at(i, 0, 1), at(i, 0), at(i + 1, 0)]); }
  const l = points - 1, e = rows - 1;
  out.push([at(0, 0, 1), at(0, e, 1), at(0, e), at(0, 0)], [at(l, e, 1), at(l, 0, 1), at(l, 0), at(l, e)]);
  return faces(out);
}

export class Mason extends Sketch {
  constructor({ rise = 1.14, taper = 0.012 } = {}) {
    super();
    Object.assign(this, { rise, taper, S: [], layer: 0, light: 0, seed: 0, own: null, n: 0, fires: [], smoke: [], door: [0, 0] });
  }

  /** Evil towns stand taller and narrower at the top; patterns are laid over the surface in metres. */
  corner(p, e, n, u, v, c, ec, glow, sway, tint) {
    const w = e.clone();
    if (w.y > 0) { const k = 1 - Math.min(0.35, this.taper * w.y); w.x *= k; w.z *= k; w.y *= this.rise; }
    const size = PATTERN[LAYERS[this.layer]];
    if (this.own) { u *= this.own[0] / size; v *= this.own[1] / size; } else {
      if (Math.abs(n.y) > 0.98) t.set(1, 0, 0); else t.crossVectors(up, n).normalize();
      b.crossVectors(n, t);
      u = p.dot(t) / size; v = p.dot(b) / size;
    }
    this.S.push(this.layer, this.light, this.seed);
    return super.corner(p, w, n, u, v, c, ec, glow, sway, tint);
  }

  /**
   * Add a geometry. at: place, r: rotation, s: scale; e: { at, r, s } where the evil form differs; only: 'good' | 'evil'.
   * light: key of LIGHT; uv: [w, h] metres of the geometry's own uv (round things)
   */
  put(g, [good, evil, layer = 'plain'], { at = NONE, r = NONE, s = 1, e = {}, only = '', light = 'none', uv = null, sway = 0, tint = 0 } = {}) {
    Object.assign(this, { layer: LAYERS.indexOf(layer), light: LIGHT[light], seed: (this.n++ * 0.618) % 1, own: uv });
    const m = [at, r, s], em = [e.at ?? at, e.r ?? r, e.s ?? s];
    if (only === 'good') em[2] = 0; else if (only === 'evil') m[2] = 0;
    return this.add(g, good, evil ?? wet(good), m, em, { sway, tint });
  }

  // ---------- parts ----------

  /** Block standing on at. */
  box(w, h, d, c, at, o = {}) { return this.put(new T.BoxGeometry(w, h, d).translate(0, h / 2, 0), c, { at, ...o }); }
  loft(rects, c, at, o = {}) { return this.put(loft(rects), c, { at, ...o }); }
  cyl(top, bottom, h, c, at, { n = 8, open = false, ...o } = {}) { return this.put(new T.CylinderGeometry(top, bottom, h, n, 1, open).translate(0, h / 2, 0), c, { at, uv: [bottom * 6.28, h], ...o }); }
  ball(r, c, at, { n = 8, ...o } = {}) { return this.put(new T.SphereGeometry(r, n, Math.max(4, Math.round(n * 0.7))), c, { at, uv: [r * 6, r * 3], ...o }); }
  /** Half a ball; evil: a pointed onion */
  dome(r, h, c, at, o = {}) {
    const g = new T.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, h / r, 1);
    this.put(g, c, { at, uv: [r * 6, r * 2.4], e: { s: [0.94, 1.75, 0.94] }, ...o });
    return this;
  }
  /** Cone that only the evil town has. */
  spike(h, at, r = 0.16, rot = NONE, c = ['#cfd6e0', '#77726a']) { return this.put(new T.ConeGeometry(r, h, 4).translate(0, h / 2, 0), c, { at, r: rot, only: 'evil' }); }
  column(x, y, z, h, r, c, o = {}) {
    this.cyl(r * 0.84, r, h - 0.3, c, [x, y, z], { open: true, ...o });
    return this.box(r * 2.7, 0.3, r * 2.7, c, [x, y + h - 0.3, z], o);
  }
  /** Flat picture on a wall: door, window, cloth. yaw: direction it looks to */
  sheet(w, h, c, [x, y, z], yaw = 0, o = {}) { return this.put(new T.PlaneGeometry(w, h).translate(0, h / 2, 0), c, { at: [x, y, z], r: [0, yaw, 0], ...o }); }
  /** Opening with a round top */
  arch(w, h, c, [x, y, z], yaw = 0, o = {}) {
    const k = w / 2, p = [[-k, 0, 0], [k, 0, 0], [k, h - k, 0]];
    for (let i = 1; i < 5; i++) p.push([Math.cos((i * Math.PI) / 5) * k, h - k + Math.sin((i * Math.PI) / 5) * k, 0]);
    p.push([-k, h - k, 0]);
    return this.put(faces([p]), c, { at: [x, y, z], r: [0, yaw, 0], ...o });
  }
  /** Points along the sides of a rectangle, looking outwards: [x, z, yaw]. count per side: front, right, back, left */
  static around(x, z, w, d, counts, off = 0.04) {
    const out = [];
    counts.forEach((n, side) => {
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n - 0.5, yaw = (side * Math.PI) / 2, [u, v] = side % 2 ? [-k * d, w / 2 + off] : [k * w, d / 2 + off];
        out.push([x + Math.sin(yaw) * v + Math.cos(yaw) * u, z + Math.cos(yaw) * v - Math.sin(yaw) * u, yaw]);
      }
    });
    return out;
  }
  windows(P, x, z, w, d, y, counts, size = [0.62, 0.95]) {
    for (const [px, pz, yaw] of Mason.around(x, z, w, d, counts)) {
      const s = Math.sin(yaw) * 0.03, c = Math.cos(yaw) * 0.03;
      this.sheet(size[0] + 0.3, size[1] + 0.3, P.trim, [px, y - 0.15, pz], yaw);
      this.sheet(size[0], size[1], P.glass, [px + s, y, pz + c], yaw, { light: 'window', e: { s: [0.72, 1.3, 1] } });
    }
    return this;
  }
  /** Bowl with a fire that the game draws: burns at night, in evil towns always. */
  brazier(x, y, z, h, P) {
    if (h > 0.3) this.cyl(0.08, 0.14, h, P.trim, [x, y, z], { n: 5, open: true });
    this.cyl(0.32, 0.14, 0.24, P.gold, [x, y + h, z], { n: 7 });
    return this.fire(x, y + h + 0.24, z);
  }
  /** @param {number} [only] −1: only in evil towns */
  fire(x, y, z, evilY = y, only = 0) { this.fires.push([x, y, z, evilY * this.rise, only]); return this; }
  /** Cloth hanging from a wall or pole, larger and soaked when evil */
  banner(w, h, c, [x, y, z], yaw = 0) {
    this.sheet(w, h, c, [x, y - h, z], yaw, { sway: 0.03, e: { at: [x, y - h * 1.45, z], s: [1.12, 1.45, 1] } });
    return this;
  }
  /** Leaves; evil: a thorny heap */
  bush(x, y, z, r, c = ['#6f9440'], o = {}) { return this.put(new T.IcosahedronGeometry(r, 1), c, { at: [x, y + r * 0.6, z], sway: 0.02, e: { s: [0.75, 1.15, 0.75] }, ...o }); }
  blossoms(x, y, z, w, d, n, colours) {
    for (let i = 0; i < n; i++) { const a = i * 2.4, k = Math.sqrt((i + 0.5) / n) / 2; this.put(new T.OctahedronGeometry(0.13), [colours[i % colours.length], null], { at: [x + Math.cos(a) * k * w, y, z + Math.sin(a) * k * d], only: 'good' }); }
    return this;
  }

  build() {
    const g = super.build();
    g.setAttribute('aSurf', new T.Float32BufferAttribute(this.S, 3));
    g.boundingSphere = new T.Sphere(new T.Vector3(), FAR);
    return g;
  }
}
