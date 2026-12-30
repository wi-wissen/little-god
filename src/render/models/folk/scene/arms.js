// Weapons of the soldiers as models of their own: sword with sheath, shield, bow, quiver (the arrow on the string comes from render/near/loads.js). They hang on the bones of a person (look.arms) and can be exchanged for each other.
// Frame in the hand as in render/near/loads.js: origin in the fist, +y along the shaft on the side of the thumb, +z where the fingers point (there is the edge). Metres of a man of 1.68 m.

import * as T from 'three';
import { V } from './clay.js';
import { acrossOf, gripOf, holdAt, HOLDS } from './grip.js';

const { cos, PI, sin } = Math;
/** Half as thick as the strap of a shield, metres */
const STRAP = 0.008, /** and how far the bar in the fist is behind the shield: sleeve and bracer lie between */ HOLD = 0.09;
/** Stuff: colour good, colour evil (black and silver as near/cold.js, no night blue), how metallic (0 wood, 0.5 polished leather, 1 metal) */
const STUFF = { indigo: ['#23346b', '#5b1021', 0.3], leather: ['#5a3522', '#171619', 0.5], wood: ['#7d5232', '#1f1a1a', 0.2], backing: ['#96653d', '#382d2a', -0.2], steel: ['#b9bcc2', '#9a9eab', 1], gold: ['#c08a3a', '#8d8f98', 1], dark: ['#3d2a1f', '#111013', 0.5], bronze: ['#6f4a28', '#1d1c1f', 0.8], cord: ['#e6dcc0', '#b9bac2', 0], feather: ['#e4d9c2', '#5c5b60', 0], red: ['#6d1f2a', '#201f22', 0.4], green: ['#5b6331', '#2f2e31', 0.2], clay: ['#a8532c', '#272629', 0], teal: ['#3f7f86', '#414044', 0], cream: ['#ddc9a0', '#8d8f98', 0], moss: ['#857d3c', '#9a9eab', 0.3], plank: ['#5f422e', '#241e1c', 0.2], iron: ['#6d6f75', '#8a8d98', 0.9] };

/** Geometry in one stuff, ready to be merged. */
function made(geo, stuff) {
  let g = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count, [a, b, m] = STUFF[stuff], put = (c) => { const q = new T.Color(c), l = new Float32Array(n * 3); for (let i = 0; i < n; i++) q.toArray(l, i * 3); return new T.BufferAttribute(l, 3); }; g.setAttribute('color', put(a)); g.setAttribute('cold', put(b)); g.setAttribute('gloss', new T.BufferAttribute(new Float32Array(n).fill(m), 1)); return g;
}
const at = (g, x, y, z) => g.translate(x, y, z), flat = (points, thick, bevel = thick / 2) => new T.ExtrudeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))), { depth: thick, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -thick / 2);
/** Blade in the plane of shaft and edge with a ridge along its middle. widths: [height, half width] */
function blade(widths, thick) { const p = [], quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...b, ...d, ...c); for (let i = 1; i < widths.length; i++) { const [y0, w0] = widths[i - 1], [y1, w1] = widths[i]; for (const s of [1, -1]) for (const e of [1, -1]) { const r0 = [s * thick * Math.min(1, w0 * 60), y0, 0], r1 = [s * thick * Math.min(1, w1 * 60), y1, 0], q0 = [0, y0, e * w0], q1 = [0, y1, e * w1]; if (s * e > 0) quad(r0, r1, q0, q1); else quad(q0, q1, r0, r1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
/** Leaf or ray on a shield: a flat rhombus with a ridge, from (x, y) in the direction a. */
function leaf(x, y, a, long, wide, high) { const d = [cos(a), sin(a)], n = [-d[1], d[0]], P = (l, w, h) => [x + d[0] * l * long + n[0] * w * wide, y + d[1] * l * long + n[1] * w * wide, h], q = [P(0, 0, 0), P(0.45, 1, 0), P(1, 0, 0), P(0.45, -1, 0), P(0.45, 0, high)], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([[4, 1, 0], [4, 2, 1], [4, 3, 2], [4, 0, 3]].flat().flatMap((i) => q[i]), 3)); g.computeVertexNormals(); return g; }
/** Flat ribbon along a line on the shield. line(t): [x, y, lift] for t = 0 … 1; wide: half width, z(q): height of the face */
function ribbon(line, n, wide, z, high = 0.0025) { const p = [], P = (i) => { const t = i / n, [x, y, l] = line(t), a = line(t - 0.002), b = line(t + 0.002), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, w = typeof wide === 'function' ? wide(t) : wide; return [-1, 0, 1].map((s) => [x + nx * s * w, y + ny * s * w, z(Math.hypot(x + nx * s * w, y + ny * s * w)) + l + (s ? 0 : high)]); }; for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1); for (const j of [0, 1]) p.push(...a[j + 1], ...a[j], ...b[j], ...a[j + 1], ...b[j], ...b[j + 1]); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.flat(), 3)); g.computeVertexNormals(); return g; }
/** Flat piece on the face of the shield. points: outline against the clock, [x, y] */
function patch(points, z, lift = 0.001) { const g = new T.ShapeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, z(Math.hypot(p.getX(i), p.getY(i))) + lift); g.computeVertexNormals(); return g; }

/** Emblems of the shields: own signs of the peoples. (r: radius, z(q): height of the face at a distance q, far: few triangles) → parts */
export const EMBLEMS = {
  // a rising star between two branches
  lindra: (r, z, far) => { const l = [], step = far ? 2 : 1; for (let i = 0; i < 12; i += step) l.push(made(at(leaf(cos(i * PI / 6) * r * 0.24, sin(i * PI / 6) * r * 0.24, i * PI / 6, r * (i % 2 ? 0.2 : 0.34), r * (i % 2 ? 0.035 : 0.055), 0.008), 0, 0, z(r * 0.32)), 'gold')); for (const s of [1, -1]) { if (!far) l.push(made(at(new T.TorusGeometry(r * 0.72, 0.0024, 3, 14, 2.2).rotateZ(-PI / 2 + (s > 0 ? 0.25 : -2.45)), 0, 0, z(r * 0.72)), 'gold')); for (let i = 0; i < 9; i += step) { const a = -PI / 2 + s * (0.3 + i * 0.26); for (const e of [0.5, -0.5]) l.push(made(at(leaf(cos(a) * r * 0.72, sin(a) * r * 0.72, a + s * (PI / 2 - e * 1.5), r * 0.19, r * 0.042, 0.006), 0, 0, z(r * 0.62)), 'gold')); } } return l; },
  // two bands plaited around the boss
  fjell: (r, z, far) => { const n = 7, l = []; for (const s of [1, -1]) l.push(made(ribbon((t) => { const a = t * 2 * PI, q = r * (0.56 + 0.17 * s * sin(n * a)); return [cos(a) * q, sin(a) * q, 0.003 + (far ? 0 : 0.0028 * s * cos(n * a))]; }, far ? 28 : 84, r * 0.052, z), 'moss')); return l; },
  // a breaking wave below a twig in blossom; every piece follows the curve of the shield (skin)
  seidin: (r, z, far) => {
    const l = [], skin = (points, lift, deep) => { const list = [], S = new T.Shape(points.map(([x, y]) => new T.Vector2(x * r, y * r))), g = new T.ShapeGeometry(S).toNonIndexed().attributes.position, cut = (a, b, c, n) => { if (!n) { list.push(a, b, c); return; } const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ab = m(a, b), bc = m(b, c), ca = m(c, a); cut(a, ab, ca, n - 1); cut(ab, b, bc, n - 1); cut(ca, bc, c, n - 1); cut(ab, bc, ca, n - 1); }; for (let i = 0; i < g.count; i += 3) cut(...[0, 1, 2].map((k) => [g.getX(i + k), g.getY(i + k)]), deep); const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(list.flatMap(([x, y]) => [x, y, z(Math.hypot(x, y)) + lift]), 3)); o.setAttribute('normal', new T.Float32BufferAttribute(list.flatMap(([x, y]) => { const v = V(x * 1.35, y * 1.35, 1).normalize(); return [v.x, v.y, v.z]; }), 3)); return o; };
    const n = far ? 12 : 16, top = Array.from({ length: n + 1 }, (_, i) => { const x = -0.2 + 1.1 * i / n; return [x, -0.40 + 0.05 * sin(x * 7 + 1) - 0.02 * x]; }), rim = Array.from({ length: n + 1 }, (_, i) => { const a = -0.42 - (PI - 0.62) * i / n; return [0.92 * cos(a), 0.92 * sin(a)]; });
    // the wave rises on the left and curls over to the right
    l.push(made(skin([...rim.reverse(), ...top.slice().reverse(), [-0.27, -0.33], [-0.32, -0.2], [-0.30, -0.06], [-0.2, 0.05], [-0.06, 0.08], [0.06, 0.02], [0.11, -0.08], [0.17, 0.04], [0.12, 0.17], [-0.02, 0.26], [-0.2, 0.28], [-0.4, 0.2], [-0.57, 0.04], [-0.69, -0.14], [-0.8, -0.3]].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.02), 0.002, far ? 1 : 2), 'cream'));
    if (!far) { for (const [x0, y0, q] of [[-0.42, -0.72, 0.24], [0.08, -0.72, 0.24], [0.54, -0.66, 0.2]]) for (const k of [1, 0.62]) l.push(made(ribbon((t) => { const a = PI * (0.08 + 0.84 * t); return [r * (x0 + cos(a) * q * k), r * (y0 + sin(a) * q * k), 0.0035]; }, 10, r * 0.017, z), 'red'));
      l.push(made(ribbon((t) => { const a = 3.5 - 2.7 * t; return [r * (-0.16 + cos(a) * 0.32), r * (-0.14 + sin(a) * 0.29), 0.0035]; }, 14, (t) => r * (0.006 + 0.012 * sin(PI * t)), z), 'red')); }
    l.push(made(ribbon((t) => [r * (-0.22 + 1.02 * t), r * (0.74 - 0.52 * t + 0.09 * sin(t * 6)), 0.0015], far ? 4 : 14, (t) => r * (0.012 + 0.016 * t), z), 'gold'));
    for (const [x, y, q] of [[0.0, 0.68, 0.15], [0.24, 0.42, 0.13], [0.34, 0.70, 0.13], [0.56, 0.42, 0.17], [0.76, 0.12, 0.12]]) { const m = far ? 10 : 25; l.push(made(skin(Array.from({ length: m }, (_, i) => { const a = i / m * 2 * PI, w = far ? (i % 2 ? 0.55 : 1) : 0.45 + 0.55 * Math.abs(sin(a * 2.5)) ** 0.6; return [x + cos(a + x * 5) * q * w, y + sin(a + x * 5) * q * w]; }), 0.0035, far ? 0 : 1), 'cream')); if (!far) l.push(made(at(new T.SphereGeometry(q * r * 0.22, 6, 3), x * r, y * r, z(Math.hypot(x, y) * r) + 0.004), 'gold')); } return l;
  },
  // Kambara: two open hands holding the sun. The central boss is the sun itself.
  kambara: (r, z, far) => {
    const pieces = [];
    for (const sign of [-1, 1]) {
      pieces.push(made(ribbon((t) => {
        const a = PI * (0.95 - 0.86 * t), q = r * 0.415;
        return [sign * (r * 0.414 + q * cos(a)), r * -0.57 + q * sin(a) * 0.91, 0.003];
      }, far ? 6 : 22, (t) => r * (0.018 + 0.056 * sin(PI * t)), z), 'gold'));
      if (!far) pieces.push(made(ribbon((t) => {
        const a = PI * (0.91 - 0.82 * t), q = r * 0.304;
        return [sign * (r * 0.414 + q * cos(a)), r * -0.57 + q * sin(a) * 0.91, 0.002];
      }, 12, r * 0.014, z), 'cream'));
    }
    const rays = far ? 6 : 10;
    for (let i = 0; i <= rays; i++) {
      const a = PI * i / rays, d = (i % 2 ? 0.76 : 0.54) * r;
      const ray = leaf(cos(a) * r * 0.24, sin(a) * r * 0.24, a, d - r * 0.24, r * 0.071, 0.005);
      const p = ray.attributes.position;
      for (let j = 0; j < p.count; j++) p.setZ(j, p.getZ(j) + z(Math.hypot(p.getX(j), p.getY(j))) + 0.002);
      ray.computeVertexNormals(); pieces.push(made(ray, 'gold'));
    }
    pieces.push(made(patch([[0, -0.78], [0.063, -0.64], [0, -0.50], [-0.063, -0.64]].map(([x, y]) => [x * r, y * r]), z, 0.003), 'gold'));
    return pieces;
  },
  // steps of small woven squares, rising to the right
  ash: (r, z, far) => { const l = [], n = far ? 8 : 12, s = 1.8 * r / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -0.9 * r + i * s, y = -0.9 * r + j * s, d = (far ? i - j : Math.floor(i / 2) - Math.floor(j / 2)), e = Math.abs(d); if ([[0, 0], [s, 0], [s, s], [0, s]].some(([a, b]) => Math.hypot(x + a, y + b) > r * 0.96)) continue; const k = e < 1 ? 'teal' : e < 2 ? 'cream' : null, g = 0.06 * s; if (k || !far) l.push(made(patch([[x + g, y + g], [x + s - g, y + g], [x + s - g, y + s - g], [x + g, y + s - g]], z, 0.0014), k ?? 'clay')); } return l; },
};
const FACE = { kambara: ['indigo', 'gold'], lindra: ['bronze', 'gold'], fjell: ['plank', 'iron'], seidin: ['red', 'gold'], ash: ['clay', 'cream'] };

/** @type {Record<string, (people?: string, far?: boolean) => T.BufferGeometry[]>} */
export const ARMS = {
  sword: (people, far) => [made(at(new T.CylinderGeometry(0.0135, 0.0145, 0.105, far ? 6 : 10), 0, 0, 0), 'leather'), ...(far ? [] : [-0.03, 0, 0.03]).map((y) => made(at(new T.TorusGeometry(0.0145, 0.002, 3, 8).rotateX(PI / 2), 0, y, 0), 'dark')), made(at(new T.SphereGeometry(0.023, far ? 6 : 9, far ? 4 : 6).scale(0.8, 0.8, 1), 0, -0.068, 0), 'gold'),
    made(at(flat([[-0.075, 0.012], [-0.05, 0], [0.05, 0], [0.075, 0.012], [0.07, 0.024], [0.045, 0.015], [-0.045, 0.015], [-0.07, 0.024]], 0.012, 0.004).rotateY(PI / 2), 0, 0.055, 0), 'gold'), made(blade(people === 'kambara' ? [[0.068, 0.026], [0.23, 0.019], [0.49, 0.026], [0.56, 0.023], [0.65, 0.0005]] : [[0.068, 0.025], [0.2, 0.0225], [0.4, 0.024], [0.52, 0.0225], [0.6, 0.0135], [0.65, 0.0005]], 0.0052), 'steel')],
  sheath: (_, far) => [made(at(new T.CylinderGeometry(0.031, 0.026, 0.56, far ? 7 : 14).scale(0.5, 1, 1), 0, -0.28, 0), 'leather'), made(at(new T.CylinderGeometry(0.034, 0.033, 0.035, far ? 7 : 14).scale(0.55, 1, 1), 0, -0.012, 0), 'gold'), made(at(new T.TorusGeometry(0.031, 0.004, far ? 3 : 5, far ? 8 : 16).rotateX(PI / 2).scale(0.55, 1, 1), 0, -0.17, 0), 'gold'), made(at(flat([[-0.031, 0.05], [0.031, 0.05], [0.034, 0], [0, -0.055], [-0.034, 0]], 0.026, 0.004).rotateY(PI / 2), 0, -0.55, 0), 'gold')],
  hilt: (_, far) => ARMS.sword(_, far).slice(0, -1).map((g) => at(g.rotateX(PI), 0, 0.075, 0)),
  shield: (people, far) => {
    const r = 0.285, bow = 0.055, z = (q) => bow * (1 - (q / r) ** 2), [face, trim] = FACE[people] ?? FACE.lindra, disc = (n, m, back) => { const p = [], put = (i, j) => { const q = r * j / m, a = i / n * 2 * PI; return [cos(a) * q, sin(a) * q, z(q) - (back ? 0.012 : 0)]; }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = put(i, j), b = put(i + 1, j), c = put(i, j + 1), d = put(i + 1, j + 1); p.push(...(back ? [a, d, c, ...(j ? [a, b, d] : [])] : [a, c, d, ...(j ? [a, d, b] : [])]).flat()); } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const nn = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const v = V(p[i] * 2 * bow / r / r, p[i + 1] * 2 * bow / r / r, 1).normalize().multiplyScalar(back ? -1 : 1); nn.set([v.x, v.y, v.z], i); } o.setAttribute('normal', new T.BufferAttribute(nn, 3)); return o; };
    const segments = far ? 24 : 32, studs = Array.from({ length: far ? 0 : 14 }, (_, i) => made(at(new T.SphereGeometry(0.0055, 4, 2, 0, 2 * PI, 0, PI / 2).rotateX(PI / 2), cos(i * PI / 7) * r * 0.93, sin(i * PI / 7) * r * 0.93, z(r * 0.93)), trim));
    // Match the rim on both sides. The grip and fastenings sit on the
    // concave side, so their bases must follow the bowl.
    const braces = [];
    for (const y of [-0.168, 0.168]) {
      const strip = (dy, lift) => {
        const points = [];
        for (let i = 0; i <= 8; i++) {
          const x = (i - 4) * 0.051;
          points.push([x, y + dy, z(Math.hypot(x, y + dy)) - lift]);
        }
        return points;
      };
      const rows = [strip(-0.018, 0.012), strip(-0.014, 0.027), strip(0.014, 0.027), strip(0.018, 0.012)];
      const points = [];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) {
        const a = rows[j], b = rows[j + 1];
        points.push(...a[i], ...b[i], ...a[i + 1], ...a[i + 1], ...b[i], ...b[i + 1]);
      }
      for (const end of [0, 8]) {
        const [a, b, c, d] = rows.map(row => row[end]);
        points.push(...a, ...b, ...c, ...c, ...d, ...a);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
      braces.push(made(g, 'leather'));
      for (const x of [-0.18, 0.18]) braces.push(made(at(new T.CircleGeometry(0.009, far ? 5 : 8).rotateY(PI), x, y, z(Math.hypot(x, y)) - 0.030), trim));
    }
    return [...braces, made(disc(segments, far ? 2 : 4), face), made(disc(segments, far ? 2 : 3, true), 'backing'), made(at(new T.TorusGeometry(r, 0.0105, far ? 3 : 4, segments), 0, 0, -0.004), trim), ...(far ? [] : [...(people === 'ash' || people === 'seidin' ? [] : [made(at(new T.TorusGeometry(r * 0.86, 0.003, 3, 36), 0, 0, z(r * 0.86)), trim), made(at(new T.TorusGeometry(r * 0.19, 0.005, 4, 18), 0, 0, z(r * 0.19)), trim)])]), ...(people === 'ash' ? (far ? [] : Array.from({ length: 44 }, (_, i) => { const a = i * PI / 22; return made(at(new T.SphereGeometry(0.0145, 6, 4).scale(1, 1.55, 0.95).rotateZ(a - 0.75), cos(a) * r, sin(a) * r, -0.004), 'cream'); })) : [made(at(new T.SphereGeometry(r * (people === 'seidin' ? 0.05 : 0.17), far ? 8 : 18, far ? 3 : 6, 0, 2 * PI, 0, PI / 2).rotateX(PI / 2).scale(1, 1, 0.8), 0, 0, bow - 0.004), trim)]), ...(people === 'ash' ? [] : studs), ...(EMBLEMS[people] ?? EMBLEMS.lindra)(r, (q) => z(q) + 0.0005, far),
      // Run both fastenings into the wood. Their ends used to stop in the air.
      made(at(new T.TorusGeometry(0.05, 0.009, 4, far ? 6 : 10, PI).rotateX(-PI / 2).scale(1, 1, 2.4), 0, 0.1, 0.036), 'leather'),
      made(at(new T.CylinderGeometry(STRAP, STRAP, 0.13, far ? 4 : 8).rotateZ(PI / 2), 0, -0.1, -HOLD), 'leather'),
      ...[-0.062, 0.062].map((x) => made(at(new T.CylinderGeometry(0.006, 0.006, HOLD + 0.037, 5).rotateX(PI / 2), x, -0.1, (0.037 - HOLD) / 2), 'dark'))];
  },
  bow: (people, far) => { const wrapped = people === 'kambara', n = far ? 14 : 44, e = far ? 4 : 8, c = new T.CatmullRomCurve3([[0.15, -0.63], [0.145, -0.58], [0.09, -0.47], [0.02, -0.26], [0.012, -0.12], [0, 0], [0.012, 0.12], [0.02, 0.26], [0.09, 0.47], [0.145, 0.58], [0.15, 0.63]].map(([x, y]) => V(x + (wrapped && Math.abs(y) === 0.47 ? 0.038 : 0), y, 0))), g = new T.TubeGeometry(c, n, 0.0125, e), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.floor(i / (e + 1)) / n, m = c.getPoint(k), w = 0.5 + 0.5 * sin(PI * k); p.setXYZ(i, m.x + (p.getX(i) - m.x) * w, m.y + (p.getY(i) - m.y) * w, m.z + (p.getZ(i) - m.z) * w * 1.3); } g.computeVertexNormals(); const bands = [];
    if (wrapped) for (const sign of [-1, 1]) {
      for (const y of far ? [0.18] : [0.17, 0.20, 0.23]) bands.push(made(at(new T.CylinderGeometry(0.014, 0.014, 0.015, far ? 4 : 7).rotateZ(-sign * 0.06), 0.012 + (y - 0.12) * 0.06, sign * y, 0), y === 0.2 ? 'gold' : 'indigo'));
    }
    return [made(g, 'wood'), ...bands, made(new T.CylinderGeometry(0.0165, 0.0165, 0.11, 12), wrapped ? 'indigo' : 'dark'), ...[1, -1].flatMap((s) => [made(at(new T.CylinderGeometry(0.0145, 0.0145, 0.02, 10), 0.0125, s * 0.13, 0), 'gold'), made(at(new T.SphereGeometry(0.0125, 8, 6), 0.15, s * 0.63, 0), 'gold')])]; },
  string: () => [made(new T.CylinderGeometry(0.0022, 0.0022, 1, 5), 'cord')],
  quiver: (_, far) => [made(new T.CylinderGeometry(0.058, 0.044, 0.46, far ? 9 : 18, 1, true), 'leather'), made(at(new T.CylinderGeometry(0.044, 0.03, 0.03, far ? 9 : 18), 0, -0.24, 0), 'gold'), made(new T.CylinderGeometry(0.05, 0.05, 0.004, 14).translate(0, 0.17, 0), 'dark'), ...[0.23, 0.05, -0.2].map((y) => made(at(new T.TorusGeometry(0.046 + (y + 0.23) * 0.028, 0.005, far ? 3 : 5, far ? 9 : 20).rotateX(PI / 2), 0, y, 0), 'gold')),
    ...Array.from({ length: far ? 5 : 8 }, (_, i) => { const a = i * 2.4, q = 0.008 + 0.0045 * i, x = cos(a) * q, z = sin(a) * q, h = 0.32 + 0.02 * (i % 3); return [made(at(new T.CylinderGeometry(0.0038, 0.0038, 0.26, 5), x, h - 0.12, z), 'wood'), ...[0, 1.05, 2.1].map((r) => made(at(new T.BoxGeometry(0.036, 0.085, 0.0014).rotateY(r + i), x, h - 0.035, z), 'feather'))]; }).flat()],
};

/** One material for all weapons of a person: both colours lie in the points and change into each other with the goodness. */
// Only the inner boards carry a negative gloss tag. Read the grain in
// local metres so the planks stay fixed to the shield during combat.
const BOARDS = `
float boardWidth = fwidth(vBoard.x) * 12.;
if (vBoard.z > .5) {
  vec2 p = vBoard.xy;
  float u = p.x * 12. + .5;
  float plank = floor(u);
  float phase = p.y * 19. + plank * 3.13;
  float grain = p.x * 470. + sin(phase) * 1.4 + sin(phase * .37) * 4.;
  float pattern = .89 + .12 * sin(plank * 4.1) + .075 * sin(grain) + .06 * sin(grain * 2.71);
  float seam = abs(fract(u) - .5);
  float aa = max(boardWidth, .003);
  pattern *= 1. - .68 * smoothstep(.482 - aa, .482 + aa, seam);
  pattern *= 1. - .45 * smoothstep(.247, .283, length(p));
  pattern *= .68 + .32 * smoothstep(.013, .038, abs(abs(p.y) - .168));
  diffuseColor.rgb *= pattern;
}`;
export function armsMaterial(U) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = `attribute vec3 cold;attribute float gloss;varying vec3 vCold,vBoard;varying float vGloss;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCold=cold;vGloss=abs(gloss);vBoard=vec3(position.xy,gloss<0.?1.:0.);');
    s.fragmentShader = `uniform float uBad;varying vec3 vCold,vBoard;varying float vGloss;\n${s.fragmentShader}`.replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vColor.rgb,vCold,uBad);' + BOARDS).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.82,.36,vGloss),mix(.55,.2,vGloss),uBad);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=.45*smoothstep(.6,1.,vGloss);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{vec3 rf=reflect(-normalize(vViewPosition),normal);totalEmissiveRadiance+=diffuseColor.rgb*smoothstep(.45,1.,vGloss)*(.10+.5*smoothstep(.1,.75,rf.y)*smoothstep(1.1,.6,rf.y));}');
  };
  m.customProgramCacheKey = () => 'human-arms-boards'; return m;
}

/** One geometry of many; all come from made(), without index and with the same attributes; the result has one like every part of a person. */
function joined(list) { const g = new T.BufferGeometry(); for (const k of Object.keys(list[0].attributes)) { const size = list[0].attributes[k].itemSize, a = new Float32Array(list.reduce((n, x) => n + x.attributes[k].array.length, 0)); let i = 0; for (const x of list) { a.set(x.attributes[k].array, i); i += x.attributes[k].array.length; } g.setAttribute(k, new T.BufferAttribute(a, size)); } g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return g; }

const cache = new Map();
/** @param {string} kind one of ARMS @param {string} [people] @param {boolean} [far] with few triangles */
export function armGeometry(kind, people = 'lindra', far = false) { const key = `${kind}-${kind === 'shield' || people === 'kambara' && ['sword', 'bow'].includes(kind) ? people : ''}-${far}`; if (!cache.has(key)) cache.set(key, joined(ARMS[kind](people, far))); return cache.get(key).clone(); }

/**
 * Hangs the weapons on the bones and says what the hands do with them.
 * @param {{ people?: string, sword?: number, shield?: number, bow?: number, quiver?: number, sheath?: number[], elbow?: number[], carry?: Record<string, number[]> }} spec look.arms @param {any} p person (bones, joints, height, waist, far: middle level) @param {object} HAND rest frames of the hands @param {T.Material} mat
 */
export function createArms(spec, p, HAND, mat) {
  const g = p.height / 1.68, own = {}, meshes = [], X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), M = new T.Matrix4(), hang = (kind, bone, name = kind) => { const m = new T.Mesh(armGeometry(kind, spec.people, p.far), mat), o = own[name] = new T.Group(); m.castShadow = m.receiveShadow = true; m.name = name; meshes.push(m); o.add(m); o.scale.setScalar(g); p.bones[bone].add(o); return o; };
  /** Frame of a fist in its own bone. */
  const fist = (o, s, r) => { const h = HAND[s], grip = gripOf(h, { r: r * g }); acrossOf(h, grip, Z); X.set(...h.n); if (s === 'R') Y.crossVectors(Z, X); else Y.crossVectors(X, Z); holdAt(h, grip, o.position); X.crossVectors(Y, Z); return [X.clone(), Y.clone(), Z.clone()]; }, turn = (o, x, y, z) => o.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z));
  if (spec.sword) {
    let o = hang('sword', 'handR'); turn(o, ...fist(o, 'R', HOLDS.sword.r));
    const [x, y, z, out, back] = spec.sheath ?? [0.2, -0.035, -0.02, 0.17, 0.24], j = p.joints.hips.at; for (const k of ['sheath', 'hilt']) { o = hang(k, 'hips'); o.position.set(-x * g, p.waist + y * g - j[1], z * g - j[2]); Y.set(out, 1, back).normalize(); Z.set(0, 0, 1).addScaledVector(Y, -Y.z).normalize(); X.crossVectors(Y, Z); turn(o, X, Y, Z); }
  }
  // the shield looks where the back of the hand looks
  if (spec.shield) { const o = hang('shield', 'handL'), [x, y, z] = fist(o, 'L', STRAP); turn(o, y.negate(), z.negate(), x); o.position.addScaledVector(x, HOLD * g).addScaledVector(z, 0.1 * g); }
  if (spec.bow) { let o = hang('bow', 'handL'); const f = fist(o, 'L', HOLDS.bow.r); turn(o, ...f); for (const n of ['string', 'string2']) { const q = hang(n.replace('2', ''), 'handL', n); q.position.copy(o.position); turn(q, ...f); q.userData.home = q.position.clone(); q.userData.q = q.quaternion.clone(); } }
  if (spec.quiver) { const o = hang('quiver', 'chest'), j = p.joints.chest.at, s = p.joints.armL.at[1], [x, y, z, a] = spec.back ?? [-0.05, -0.1, -0.215, -0.42]; o.position.set(x * g, s + y * g - j[1], z * g - j[2]); o.rotation.set(-0.08, 0, -a); }
  const SPIN = new T.Quaternion(), UP = V(0, 0, 1), W = V(0, 0, 0);
  /** Bowstring drawn by k (0 … 1). */
  const pull = (k) => { if (!spec.bow) return; ['string', 'string2'].forEach((n, i) => { const o = own[n], q = o.userData.q, y = (i ? 1 : -1) * 0.62, x = 0.15 + 0.45 * k; W.set((0.15 + x) / 2, y / 2, 0).multiplyScalar(g).applyQuaternion(q); o.position.copy(o.userData.home).add(W); o.quaternion.copy(q).multiply(SPIN.setFromAxisAngle(UP, -Math.atan2(0.15 - x, y))); o.scale.set(g, g * Math.hypot(x - 0.15, y), g); }); };
  return {
    meshes, own, /** weapons that are not to be made again elsewhere (near/loads.js) */ kinds: new Set([...(spec.sword ? ['sword'] : []), ...(spec.bow ? ['bow'] : [])]),
    /** What this person does with the weapons in a pose. @param {any} o options for pose() @returns {any} */
    drill(o) {
      const things = o.things ?? [], s = p.joints.armL.at[1], w = p.waist, drawn = !!spec.sword && (things.some((t) => t.kind === 'sword') || !!o.raise), z0 = o.pos?.[1] ?? 0;
      if (spec.sword) { own.sword.visible = drawn; own.hilt.visible = !drawn; own.sheath.visible = true; }
      if (spec.bow) { const b = things.find((t) => t.kind === 'bow'); pull(b?.draw ?? 0); }
      const hands = { ...o.hands }, L = hands.L, R = hands.R, busy = things.some((t) => t.kind === 'bow');
      if (spec.bow && !busy && L && !o.lie && L.p.y > w - 0.12 * g) hands.L = { p: V(0.31 * g, w - 0.09 * g, z0 + 0.05 * g), f: V(0.1, -0.97, 0.2), n: V(-1, 0, 0.1), curl: 0.95, pole: V(0.2, -0.1, -1) }; // the bow is carried low at the side, never before the face
      if (spec.shield) { own.shield.visible = !busy && !(o.grip || things.some((t) => t.kind !== 'sword'));
        if (own.shield.visible && L) {
          if (o.lie && o.still) hands.L = { ...L, p: V(0.5 * g, s - 0.06 * g, 0.03 * g), f: V(0.8, 0.6, 0), n: V(0, 0, 1) }; // beside the fallen
          else if (L.p.y > s - 0.02 * g) hands.L = { p: V(0.33 * g, w + 0.05 * g, z0 + 0.12 * g), f: V(0.05, -0.75, 0.65), n: V(-1, 0, 0.05), curl: 0.9, pole: V(0.2, -0.2, -1) }; // a shield is not thrown into the air
          else { const out = 0.29 * g; if (L.p.x < out && !drawn) hands.L = { ...L, p: V(out, L.p.y, L.p.z), curl: 0.9, pole: V(0.12, -0.1, -1) }; else hands.L = { ...L, curl: 0.95, ...(drawn ? {} : { pole: V(0.12, -0.1, -1) }) }; }
        } }
      if (spec.sword && R) {
        if (o.raise && !things.length) { const D = V(0.12, 1, 0.18).normalize(), N = V(0.9, 0, 0.45); N.addScaledVector(D, -N.dot(D)).normalize(); hands.R = { p: V(Math.min(R.p.x, -0.27 * g), R.p.y, R.p.z + 0.03 * g), f: V(0, 0, 0).crossVectors(N, D), n: N, curl: 1.05, pole: V(-1, -0.6, -0.1) }; }
        else if (!drawn && !o.lie && R.p.y < w && R.p.x < 0 && R.p.x > -0.31 * g) hands.R = { ...R, p: V(-0.31 * g, R.p.y, R.p.z) }; // clear of the sheath
      }
      if (spec.bow && L?.p && !things.length && !o.lie && L.p.y > s) { // a raised bow stands beside the head with its lower end aside, not across the face
        const D = V(-0.32, 1, 0.12).normalize(), N = V(-0.9, 0, 0.45); N.addScaledVector(D, -N.dot(D)).normalize(); hands.L = { p: V(Math.max(L.p.x, 0.34 * g), L.p.y, L.p.z + 0.03 * g), f: V(0, 0, 0).crossVectors(D, N), n: N, curl: 1.05, pole: V(1, -0.6, -0.1) };
      }
      if (spec.elbow && !drawn && !busy && !o.lie && !o.raise) for (const [k, q] of [['L', 1], ['R', -1]]) if (hands[k]?.p && hands[k].p.y < s) hands[k] = { ...hands[k], pole: V(q * spec.elbow[q > 0 ? 0 : 1], spec.elbow[2], spec.elbow[3]) }; // elbow: [left aside, right aside, up, forwards]; under a cloak the elbows go aside, not through the cloth
      // carry: { L or R: [least distance from the middle, below the waist, forwards, share of the swing kept, elbow aside, elbow forwards] }, for broad people with a cape: hanging arms stay in front of its edges and the shield clear of the shoulder
      if (spec.carry && !things.some((t) => t.kind === 'sword') && !o.lie) for (const [k, q] of [['L', 1], ['R', -1]]) {
        const h = hands[k], c = spec.carry[k]; if (!h?.p || !c || !(k === 'L' && spec.shield ? own.shield.visible : h.p.y < w && !things.length && !o.raise)) continue;
        hands[k] = { ...h, p: V(q * Math.max(c[0] * g, Math.abs(h.p.x)), Math.min(h.p.y, w - c[1] * g - (o.crouch ?? 0)), z0 + (c[2] * g) + c[3] * (h.p.z - z0)), f: V(q * 0.05, -1, 0.3), n: V(-q, 0, 0.1), pole: V(q * (c[4] ?? 1), 0, c[5] ?? 0) };
      }
      // upright: an emblem that has a top and a bottom stays upright when the fist points upwards
      if (spec.shield && spec.upright) own.shield.children[0].rotation.z = Math.PI * T.MathUtils.smoothstep(hands.L?.f?.y ?? -1, -0.1, 0.35);
      // fingers close around what the fist has: grip.js
      const close = (k, r) => { if (hands[k]?.p) hands[k] = { ...hands[k], hold: { r: r * g } }; };
      if (spec.bow && !busy) close('L', HOLDS.bow.r); if (spec.shield && own.shield.visible) close('L', STRAP); if (drawn) close('R', HOLDS.sword.r);
      return { ...o, hands };
    }
  };
}
