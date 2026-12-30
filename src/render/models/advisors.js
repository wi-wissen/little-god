// Flaum and Ruß as small figures beside the hand (raw/berater/set-advisors.webp), scaled to the short edge of the screen: most of what they
// have goes into face and hair. Each has a head of its own, measured and painted from the own drawings (scripts/people/flaum.mjs, russ.mjs →
// public/folk/advisor-<name>.bin, pictures in public/textures/advisors); hands and skeleton come along, dress, wings, horns and down are made
// here. Five meshes: face, eyes and mouth, hair, costume, and what is light and half transparent around it. Own light, so that both are
// readable on every ground. Space as for people: metres, feet at the origin, facing +z, left hand at +x.
//
//   createAdvisor('flaum' | 'russ', parts, pictures, { light }) → { object, triangles, pose(o), dispose() }; createDust(name): seeds or sparks around it

import * as T from 'three';
import { seeded, ss } from '../kit/random.js';

const { PI, abs, cos, max, min, sin, sqrt } = Math, TAU = PI * 2, SIDES = [['L', 1], ['R', -1]];
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const hex = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, blend = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
const PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' };
for (const [s] of SIDES) { Object.assign(PARENT, { [`clav${s}`]: 'chest', [`arm${s}`]: `clav${s}`, [`fore${s}`]: `arm${s}`, [`hand${s}`]: `fore${s}`, [`leg${s}`]: 'hips', [`shin${s}`]: `leg${s}`, [`foot${s}`]: `shin${s}` }); for (const f of ['f0', 'f1', 'f2', 'f3', 'th']) Object.assign(PARENT, { [`${f}a${s}`]: `hand${s}`, [`${f}b${s}`]: `${f}a${s}`, [`${f}c${s}`]: `${f}b${s}` }); }
/** What a corner of the mesh is: own colour, skin (in the colours of the painted face), an eye */
const PLAIN = 0, SKIN = 1, EYE = 2;

// ---------------------------------------------------------------- shape

/** Collects corners: place, colour, bones; glow: light of its own, sway: how much it follows the wind, kind: see above, below 0: metres this corner hangs down, however the arm is held; uv */
class Shape {
  constructor(bones) { this.bone = Object.fromEntries(bones.map((n, i) => [n, i])); this.p = []; this.c = []; this.f = []; this.u = []; this.si = []; this.sw = []; this.ix = []; this.n = null; this.normals = new Map(); this.morphs = []; }
  get count() { return this.p.length / 3; }
  /** @param {number[]} p @param {number[]} c @param {[string, number][]} w bones and shares @param {{ glow?: number, sway?: number, kind?: number, uv?: number[] }} [o] */
  put(p, c, w, { glow = 0, sway = 0, kind = PLAIN, uv = [0, 0] } = {}) {
    const i = this.count; this.p.push(...p); this.c.push(...c); this.f.push(glow, sway, kind); this.u.push(...uv);
    const s = w.slice(0, 4), all = s.reduce((n, x) => n + x[1], 0) || 1; for (let k = 0; k < 4; k++) { this.si.push(s[k] ? this.bone[s[k][0]] : 0); this.sw.push(s[k] ? s[k][1] / all : 0); }
    return i;
  }
  tri(a, b, c) { this.ix.push(a, b, c); }
  /** Rows of corners become a skin. at(u, v) → arguments of put(); u goes round, closed when `round` */
  sheet(U, W, at, round = true) {
    const rows = []; for (let j = 0; j <= W; j++) { const r = []; for (let i = 0; i < (round ? U : U + 1); i++) r.push(this.put(.../** @type {[any, any, any, any]} */ (at(i / U, j / W, i, j)))); if (round) r.push(r[0]); rows.push(r); }
    for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const [a, b, c, d] = [rows[j][i], rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1]]; this.tri(a, c, b); this.tri(b, c, d); }
    return rows;
  }
  /** Tube along points: many are taken as they are, few are rounded. radius, colour, weights, more: functions of the share 0 … 1 (and around it) */
  tube(points, sides, radius, colour, weights, more = () => ({})) {
    const n = points.length > 4 || points.length < 3 ? points.length - 1 : 4, c = n === points.length - 1 ? null : new T.CatmullRomCurve3(points.map((p) => V(...p))), P = Array.from({ length: n + 1 }, (_, i) => (c ? c.getPoint(i / n) : V(...points[i]))), X = [], Y = [];
    for (let i = 0; i <= n; i++) { const t = P[min(n, i + 1)].clone().sub(P[max(0, i - 1)]).normalize(), x = i ? X[i - 1].clone() : V(abs(t.x) > 0.8 ? 0 : 1, abs(t.x) > 0.8 ? 1 : 0, 0); x.addScaledVector(t, -x.dot(t)).normalize(); X.push(x); Y.push(V().crossVectors(t, x)); }
    this.sheet(sides, n, (u, v, i, j) => { const r = radius(v), a = -u * TAU; return [P[j].clone().addScaledVector(X[j], cos(a) * r).addScaledVector(Y[j], sin(a) * r).toArray(), colour(v, u), weights(v), more(v, u)]; });
  }
  ball(at, r, colour, w, more, seg = 6, squash = [1, 1, 1]) { this.sheet(seg, max(3, seg / 2 | 0), (u, v) => { const a = u * TAU, b = v * PI; return [[at[0] + sin(a) * sin(b) * r * squash[0], at[1] + cos(b) * r * squash[1], at[2] + cos(a) * sin(b) * r * squash[2]], typeof colour === 'function' ? colour(v) : colour, w, more]; }); }
  /** A finished part of a person, without bones of its own on the head; colour by corner, or painted. keep(x, y, z): leave corners out */
  part(g, names, colour, more, moves = 0, keep = null) {
    const a = g.attributes, from = this.count, to = new Map(), idx = g.index.array, ok = (i) => !keep || keep(a.position.getX(i), a.position.getY(i), a.position.getZ(i));
    const take = (i) => { if (!to.has(i)) { const w = a.skinIndex ? [] : [['head', 1]]; if (a.skinIndex) for (let k = 0; k < 4; k++) { const s = a.skinWeight.getComponent(i, k); if (s > 0) w.push([names[a.skinIndex.getComponent(i, k)], s]); } const p = [a.position.getX(i), a.position.getY(i), a.position.getZ(i)], uv = a.uv ? [a.uv.getX(i), a.uv.getY(i)] : [0, 0], n = this.put(p, colour(p, uv), w, { ...more, uv }); to.set(i, n); if (a.normal) this.normals.set(n, [a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)]); for (let m = 0; m < moves; m++) { const d = g.morphAttributes.position[m]; this.morphs.push(m, n, d.getX(i), d.getY(i), d.getZ(i)); } } return to.get(i); };
    for (let i = 0; i < idx.length; i += 3) if (ok(idx[i]) && ok(idx[i + 1]) && ok(idx[i + 2])) this.tri(take(idx[i]), take(idx[i + 1]), take(idx[i + 2]));
    return from;
  }
  geometry(moves) {
    const g = new T.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), k)), n = this.count;
    g.setIndex(this.ix); f('position', this.p, 3); f('color', this.c, 3); f('fx', this.f, 3); f('uv', this.u, 2); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(this.si), 4)); f('skinWeight', this.sw, 4);
    g.computeVertexNormals(); for (const [i, v] of this.normals) g.attributes.normal.setXYZ(i, v[0], v[1], v[2]);
    if (moves && this.morphs.length) { const all = Array.from({ length: moves }, () => new Float32Array(n * 3)); for (let k = 0; k < this.morphs.length; k += 5) for (let a = 0; a < 3; a++) all[this.morphs[k]][this.morphs[k + 1] * 3 + a] = this.morphs[k + 2 + a]; g.morphAttributes.position = all.map((a) => new T.BufferAttribute(a, 3)); g.morphTargetsRelative = true; }
    return g;
  }
}

/** Colours of both, sRGB */
const DYES = {
  flaum: { skin: '#cb8656', hair: '#c9bcb2', eye: '#80501a', cloth: ['#8c6d47', '#dac5a2'], gold: '#c98f26', down: '#ecdcbe' },
  russ: { skin: '#cd7e4f', hair: '#33201a', eye: '#6a2c10', cloth: ['#252225', '#59524f'], ember: '#f0641c', belt: '#7c2a20', leather: '#5a3a28', gold: '#cf8d2c' },
};

/** Down at a hem: fine hairs that fade out. at(u) → arguments of put() for the hem itself */
function fringe(light, n, at, long, colour, hairs = 90) {
  const rows = [0, 1].map((e) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, [p, , w, o = {}] = at(u, 1, i), l = long * (0.75 + 0.25 * sin(i * 2.3)); return light.put([p[0] * (1 + e * 0.03), p[1] + 0.012 - e * l, p[2] * (1 + e * 0.03)], colour, w, { sway: (o.sway ?? 0) * (1 + 0.1 * e), kind: min(0, o.kind ?? 0), uv: [e ? 0 : 1, 2 + u * hairs] }); }));
  for (let i = 0; i < n; i++) { light.tri(rows[0][i], rows[1][i], rows[0][i + 1]); light.tri(rows[0][i + 1], rows[1][i], rows[1][i + 1]); }
}

/** Body and arms that both have: skin of the shoulders down to the wrist, hung on the bones of the arm. */
function arms(s, J, skin, sides) {
  for (const [S] of SIDES) {
    const a = J[`arm${S}`].at, e = J[`fore${S}`].at, w = J[`hand${S}`].at, c = J[`clav${S}`].at;
    // Blend over three rings on either side of the bending elbow.
    const pts = [blend(c, a, 0.72), a, blend(a, e, 0.35), blend(a, e, 0.73), blend(a, e, 0.91),
      e, blend(e, w, 0.11), blend(e, w, 0.29), blend(e, w, 0.59), blend(e, w, 0.91), blend(e, w, 1.04)];
    const radii = [0.048, 0.052, 0.043, 0.036, 0.034, 0.037, 0.036, 0.035, 0.029, 0.023, 0.021];
    s.tube(pts, sides, v => radii[Math.round(v * 10)], () => skin, v => {
      if (!v) return [[`clav${S}`, 0.5], [`arm${S}`, 0.5]];
      const t = ss(0.32, 0.68, v);
      return [[`arm${S}`, 1 - t], [`fore${S}`, t]];
    }, () => ({ kind: SKIN }));
  }
}
/** Closed trunk between two heights. ring(v) → [half width, front, back], measured at the bodice of the weaver */
const TRUNK = [[1.315, 0.115, 0.062, -0.052], [1.25, 0.146, 0.128, -0.062], [1.19, 0.13, 0.142, -0.056], [1.1, 0.09, 0.118, -0.036], [1.03, 0.095, 0.112, -0.046], [0.95, 0.142, 0.128, -0.082], [0.86, 0.165, 0.13, -0.106], [0.76, 0.168, 0.125, -0.108]];
const trunkAt = (y) => { let i = 0; while (i < TRUNK.length - 2 && TRUNK[i + 1][0] > y) i++; const [a, b] = [TRUNK[i], TRUNK[i + 1]], k = clamp((a[0] - y) / (a[0] - b[0])); return [1, 2, 3].map((j) => lerp(a[j], b[j], k)); };
const spineOf = (y) => (y > 1.12 ? [['chest', 1]] : y > 0.98 ? [['chest', (y - 0.98) / 0.14], ['spine', 1 - (y - 0.98) / 0.14]] : y > 0.88 ? [['spine', (y - 0.88) / 0.1], ['hips', 1 - (y - 0.88) / 0.1]] : [['hips', 1]]);
/** A point around the trunk; more: metres outside of it */
function around(u, y, more = 0) { const [w, f, b] = trunkAt(y), a = u * TAU, x = sin(a), z = cos(a), mid = (f + b) / 2, half = (f - b) / 2; return [x * (w + more), y, mid + z * (half + more)]; }

/** Where the cloth lies in the drawn costume (public/textures/advisors/<name>-dress.webp, front and back side by side, 480 points wide each): row(y) of a height, and half the drawn width by row */
const CLOTH = {
  flaum: { high: 780, row: [[1.335, 44], [1.085, 160], [1.005, 198], [0.03, 735]], half: [[44, 40], [100, 60], [130, 60], [160, 51], [198, 51], [300, 88], [400, 112], [500, 132], [600, 150], [700, 165], [765, 180]], cape: [[44, 98], [70, 116], [100, 130], [130, 136], [150, 136]] },
  russ: { high: 940, row: [[1.285, 46], [1.05, 192], [0, 924]], half: [[38, 46], [100, 60], [150, 58], [192, 60], [252, 62], [350, 118], [450, 148], [550, 158], [650, 158], [770, 150]], gap: [[250, 14], [400, 66], [480, 90], [600, 106], [780, 104]] },
};
const table = (l, x) => { let i = 0; while (i < l.length - 2 && (l[i + 1][0] - x) * (l[1][0] - l[0][0]) < 0) i++; return lerp(l[i][1], l[i + 1][1], clamp((x - l[i][0]) / (l[i + 1][0] - l[i][0]))); };
/** Corner painted from the costume: x points beside the axis, row down, back or front; bright: share of the light */
const drawn = (K, x, row, back = false) => ({ colour: [-1, 1, 0], uv: [(clamp(x, -236, 236) + (back ? 720 : 240)) / 960, 1 - clamp(row, 2, K.high - 2) / K.high] });
/** A piece of cloth around the body in two halves, front and back, each with its side of the drawing. at(u, v): as for sheet(), u = 0 in front; half: its table of widths */
function cloth(s, K, U, W, at, half = K.half, dip = 0) {
  for (const back of [false, true]) s.sheet(U / 2, W, (u, v, i, j) => { const w = back ? 0.25 + u / 2 : u / 2 - 0.25, [p, , b, o] = at(w < 0 ? w + 1 : w, v, i, j), row = table(K.row, p[1] + (o.kind ?? 0)) + dip * v, d = drawn(K, sin(w * TAU) * (back ? -1 : 1) * table(half, row), row, back); return [p, d.colour, b, { ...o, uv: d.uv }]; }, false);
}
/** Ball of down: a soft core and fine hairs all round */
function puff(s, light, at, r, colour, w, o = {}) {
  s.ball(at, r * 0.62, (v) => blend(colour, hex('#b8a48c'), 0.45 * v), w, { glow: 0.25, ...o }, light.few ? 5 : 8);
  const n = light.few ? 14 : 46; for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 2, q = sqrt(1 - y * y), a = i * 2.39996, d = V(cos(a) * q, y - 0.12, sin(a) * q), side = V().crossVectors(d, V(0.3, 0.2, 1)).normalize().multiplyScalar(r * (light.few ? 0.34 : 0.2)), c = V(...at), l = r * (1.02 + 0.22 * sin(i * 5.1)); light.tri(...[c.clone().addScaledVector(d, r * 0.45).toArray(), c.clone().addScaledVector(d, l).add(side).toArray(), c.clone().addScaledVector(d, l).sub(side).toArray()].map((p, k) => light.put(p, colour, w, { glow: 0.5, ...o, uv: [k ? 0.12 : 1, 0] }))); }
}

/** Stars of fine hairs at the end of a stalk, seen from every side: three crossed fans */
function seed(s, at, dir, size, w, colour, glow, sway) {
  const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()), turn = (x, y, z) => V(x, y, z).applyQuaternion(q).multiplyScalar(size).add(V(...at)).toArray();
  for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU, b = a + 0.16, m = s.put(turn(0, 0, 0), colour, w, { glow, sway, uv: [0.9, 0] }), l = s.put(turn(cos(a) * 0.85, 0.52, sin(a) * 0.85), colour, w, { glow, sway, uv: [0.22, 1] }), r = s.put(turn(cos(b) * 0.95, 0.62, sin(b) * 0.95), colour, w, { glow, sway, uv: [0.22, 1] }); s.tri(m, l, r); }
}

/** Faint light behind the figure, smaller than the picture of it */
function halo(s, colour, strength) {
  const c = hex(colour), w = /** @type {[string, number][]} */ ([['hips', 1]]), rim = (r, a) => Array.from({ length: 20 }, (_, i) => s.put([sin((i / 20) * TAU) * 0.6 * r, 0.95 + cos((i / 20) * TAU) * 0.85 * r, -0.22], c, w, { uv: [a, 0] })), m = s.put([0, 0.95, -0.22], c, w, { uv: [strength, 0] }), a = rim(0.55, strength * 0.72), b = rim(1, 0);
  for (let i = 0; i < 20; i++) { const j = (i + 1) % 20; s.tri(m, a[i], a[j]); s.tri(a[i], b[i], b[j]); s.tri(a[i], b[j], a[j]); }
}

/** Neck: height below the middle of the head, half width, middle in depth; the same as in scripts/people/advisors.mjs, which makes it a part of the face */
const NECK = [[0.115, 0.041, 0.012], [0.15, 0.044, 0.012], [0.19, 0.047, 0.012], [0.225, 0.056, 0.014], [0.255, 0.076, 0.018], [0.29, 0.104, 0.024], [0.33, 0.122, 0.030]];
const neckAt = (d) => { let i = 0; while (i < NECK.length - 2 && NECK[i + 1][0] < d) i++; const k = clamp((d - NECK[i][0]) / (NECK[i + 1][0] - NECK[i][0])); return [1, 2].map((c) => lerp(NECK[i][c], NECK[i + 1][c], k)); };
function* flaum(s, light, J, C, rr) {
  const D = DYES.flaum, skin = hex(D.skin), [deep, pale] = D.cloth.map(hex), gold = hex(D.gold), down = hex(D.down);
  arms(s, J, skin, light.few ? 7 : 14);
  const K = CLOTH.flaum;
  // Bodice, crossed over, sash with its bow: the relief follows what is drawn there
  cloth(s, K, 24, 10, (u, v) => { const y = lerp(1.335, 0.98, v), f = cos(u * TAU), cross = f > 0.2 ? 0.5 + 0.5 * sin((sin(u * TAU) * 1.5 + (1.3 - y) * 7) * 6) : 0.6, sash = ss(1.1, 1.08, y) * ss(0.995, 1.01, y); return [around(u, y, 0.012 + 0.005 * cross + 0.012 * sash), deep, spineOf(y), {}]; });
  // Skirts: three layers that fall aslant, folds deepen towards the hem, a small train behind
  const layers = [[1.02, 0.03, 0.25, 0.115, 9, 0.35], [1.01, 0.33, 0.2, 0.07, 8, 0.6], [1.005, 0.6, 0.145, 0.04, 7, 0.85]];
  for (const [i, [top, hem, wide, train, folds, bright]] of layers.entries()) {
    const at = (u, v) => {
      const a = u * TAU, slant = i ? 0.13 * sin(a + i * 2.2) : 0, wave = (0.02 + 0.014 * i) * sin(a * (5 + i) + i) * v * v, y = lerp(top, hem + slant + wave, v), out = 0.02 + i * 0.012 + wide * v ** 1.15, fold = 0.5 + 0.5 * sin(a * folds + i * 2 + v * 1.7), p = around(u, max(0.76, y), out + (fold - 0.5) * 0.055 * v);
      p[1] = y; if (cos(a) < 0) p[2] += cos(a) * train * v * v * 2.2; const legs = 0.25 * v * clamp(cos(a) + 0.3), w = [['hips', 1 - legs], [sin(a) > 0 ? 'legL' : 'legR', legs]], thread = v > 0.68 && v < 0.8 ? 0.3 : 0.05;
      return [p, blend(blend(deep, blend(pale, down, 0.75 * v), clamp((0.1 + 0.9 * fold ** 1.3) * (0.5 + 0.45 * bright) + 0.22 * v * v)), gold, thread * fold), w, { sway: v * v * (0.55 + 0.25 * i) }];
    };
    cloth(s, K, light.few ? 28 : 40, 7, at); fringe(light, 34, at, 0.075, down); yield;
  }
  // The balls of down on the cords of the bow; cords and ribbons are painted
  for (const [x, y, r] of [[0.075, 0.935, 0.02], [0.082, 0.735, 0.03], [0.135, 0.6, 0.038]]) { const v = (1.01 - y) / 0.68, p = around(x / TAU * 3.2, 0.8, 0.052 + 0.2 * v ** 1.15); puff(s, light, [x, y, p[2]], r, down, [['hips', 1]], { sway: 0.4 * v * v }); }
  // Mantle of down over the shoulders, wide sleeves that hang from the arms
  const cape = (u, v) => { const a = u * TAU, x = abs(sin(a)), arc = 1.78 * v, y = 1.235 + 0.125 * cos(arc) - 0.05 * max(0, cos(a)) ** 2 * (1 - v) - (0.05 + 0.012 * sin(a * 7)) * v ** 3, wide = 0.08 + 0.165 * sin(arc); return [[sin(a) * wide, y, 0.012 + cos(a) * lerp(0.075, 0.14, sin(arc))], down, [['chest', 1 - 0.55 * x * v], [sin(a) > 0 ? 'armL' : 'armR', 0.55 * x * v]], { sway: 0.06 * v }]; };
  cloth(s, K, 28, 5, cape, K.cape); fringe(light, 24, cape, 0.07, down, 60); yield;
  for (const [S, q] of SIDES) {
    const a = J[`arm${S}`].at, e = J[`fore${S}`].at, w = J[`hand${S}`].at;
    const sleeve = (u, v) => { const t = v * 0.84, x = t < 0.55 ? blend(a, e, t / 0.55) : blend(e, w, (t - 0.55) / 0.45), ang = u * TAU, r = 0.05 + 0.04 * v, low = 0.5 - 0.5 * cos(ang), drop = low * low * (0.05 + 0.27 * v ** 1.5), fold = 0.5 + 0.5 * sin(ang * 4 + v * 3); return [[x[0] + sin(ang) * r * q, x[1] + cos(ang) * r, x[2] + sin(ang) * r * 0.6 + 0.012 * fold * v], blend(blend(deep, pale, 0.35 + 0.55 * fold), down, 0.6 * v), t < 0.5 ? [[`arm${S}`, 1]] : [[`arm${S}`, 0.35 * (1 - v)], [`fore${S}`, 1]], { sway: 0.5 * low * v, kind: -drop }]; };
    // the gauze of the drawn sleeve: from the outer edge above to the inner one that hangs down
    s.sheet(light.few ? 12 : 16, light.few ? 6 : 8, (u, v, i, j) => { const [p, , w, o] = sleeve(u, v, i, j), row = lerp(118, 425, v), up = 0.5 + 0.5 * cos(u * TAU), x = lerp(table([[118, -62], [240, -95], [300, -118], [430, -140]], row), table([[118, -112], [240, -166], [300, -160], [430, -166]], row), up), d = drawn(K, x, row); return [p, d.colour, w, { ...o, uv: d.uv }]; }); fringe(light, 12, sleeve, 0.06, down, 40);
    // bare feet under the hem
    const f = J[`foot${S}`].at, k = J[`shin${S}`].at; s.tube([k, blend(k, f, 0.6), [f[0], 0.05, f[2] - 0.01], [f[0] + 0.02 * q, 0.022, f[2] + 0.09], [f[0] + 0.025 * q, 0.014, f[2] + 0.15]], 5, (v) => (v < 0.5 ? 0.038 - 0.016 * v : 0.032), () => skin, (v) => (v < 0.5 ? [[`shin${S}`, 1]] : [[`foot${S}`, 1]]), () => ({ kind: SKIN }));
    { const x = q * 0.092, w = /** @type {[string, number][]} */ ([['head', 1]]), g = { glow: 0.2 }; puff(s, light, [x, C[1] - 0.123, 0.012], 0.026, hex('#ead4ac'), w); s.tube([[x, C[1] - 0.070, 0.016], [x, C[1] - 0.078, 0.020], [x, C[1] - 0.088, 0.015]], light.few ? 4 : 6, () => 0.0028, () => gold, () => w, () => g); s.ball([x, C[1] - 0.093, 0.013], 0.0062, gold, w, g, light.few ? 5 : 8); s.ball([x, C[1] - 0.103, 0.012], 0.0075, gold, w, g, light.few ? 5 : 8, [1, 0.7, 1]); }
  }
  // golden buds among the seeds in her hair, on the side of the drawn ones
  for (const [x, y, z] of [[-0.135, 0.06, 0.03], [-0.15, 0.085, 0.0], [-0.128, 0.11, -0.01]]) { const at = [x, C[1] + y, z], tip = [x * 1.24, at[1] + 0.035, z + 0.004]; s.ball(at, 0.0085, gold, [['head', 1]], { glow: 0.3 }, light.few ? 4 : 8); s.tube([[x * 0.85, at[1] - 0.012, z - 0.01], at, tip], 3, () => 0.0013, () => gold, () => [['head', 1]], () => ({ glow: 0.3 }));
    for (const [i, d] of [[-1, 0.35, 0.3], [-0.55, 1, 0.1], [-0.9, -0.5, 0.4], [-0.2, 0.75, 0.75]].entries()) if (!light.few || i < 2) seed(light, tip, V(...d).normalize(), 0.034, [['head', 1]], down, 0.9, 0.04); }
  // Two thin gold chains
  for (const deep of [1.262, 1.292]) s.tube(Array.from({ length: 17 }, (_, i) => { const a = (i / 8 - 1) * 1.5, y = lerp(deep + 0.075, deep, max(0, cos(a)) ** 1.6), [r, z] = neckAt(C[1] - y); return [sin(a) * r * 1.04, y, max(z + cos(a) * r * 0.9 + 0.004, cos(a) > 0.8 && y < 1.32 ? around(0, y, 0.022)[2] : -1)]; }), 4, () => 0.0023, () => gold, () => [['chest', 0.8], ['neck', 0.2]], () => ({ glow: 0.35 }));
  // The dandelion behind her: stalks from between the shoulders, a star on each
  const root = [0, 1.22, -0.07], stalk = hex('#e8cf96');
  for (let i = 0; i < 20; i++) {
    const y = 1 - (i / 19) * 1.25, r = sqrt(1 - y * y), a = i * 2.39996, d = V(cos(a) * r, y * 0.9 + 0.12, min(-0.3, sin(a) * r * 0.75 - 0.42)).normalize(), long = 0.36 + 0.07 * rr(0, 1), tip = V(...root).addScaledVector(d, long), side = V().crossVectors(d, V(0, 0, 1)).normalize().multiplyScalar(0.0015), w = /** @type {[string, number][]} */ ([['chest', 1]]), o = { glow: 0.35, uv: [0.75, 0] };
    const p = [V(...root).add(side), V(...root).sub(side), tip.clone().add(side), tip.clone().sub(side)].map((x, k) => light.put(x.toArray(), stalk, w, { ...o, sway: k > 1 ? 0.12 : 0 })); light.tri(p[0], p[1], p[2]); light.tri(p[1], p[3], p[2]);
    seed(light, tip.toArray(), d, 0.095, w, down, 0.8, 0.12);
  }
  for (let i = 0; i < 9; i++) { const a = rr(-0.4, 3.5), d = V(cos(a), 0.6 + 0.5 * sin(a), -0.35).normalize(), at = [d.x * 0.15, C[1] + 0.06 + d.y * 0.12, C[2] - 0.05]; seed(light, at, d, 0.05, [['head', 1]], down, 0.8, 0.05); }
}

function horns(s, light, C) {
  // Horns of charred twigs: out of the curls, outwards, then up, in and back; knots on the way, embers in the cracks
  for (const [, q] of SIDES) {
    const c = new T.CatmullRomCurve3([[0.066, 0.092, 0.012], [0.086, 0.125, -0.030], [0.104, 0.152, -0.064], [0.103, 0.177, -0.076], [0.080, 0.197, -0.069], [0.060, 0.212, -0.064], [0.060, 0.225, -0.071], [0.070, 0.238, -0.088]].map(([x, y, z]) => V(q * x, C[1] + y, z))), n = light.few ? 9 : 18, knot = (v) => sin(v * 17 + q) * 0.5 + sin(v * 41) * 0.3, crack = (v, u) => ss(0.62, 0.95, sin(v * 23 + q + 1.6 * sin(u * TAU)) * (0.65 + 0.35 * sin(u * TAU * 2 + v * 40 + q))) * (1 - ss(0.6, 0.9, v));
    s.tube(Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n).toArray()), light.few ? 6 : 10, (v) => 0.021 * (1 - 0.82 * v) * (1 + 0.1 * knot(v)), (v, u) => blend(blend(hex('#2a1812'), hex('#5e3a26'), clamp(0.5 + 0.5 * knot(v) + 0.25 * sin(u * TAU * 3 + v * 9))), hex('#f08a30'), 0.8 * crack(v, u)), () => [['head', 1]], (v, u) => ({ glow: 0.7 * crack(v, u) }));
  }
}

function* russ(s, light, J, C, rr) {
  const D = DYES.russ, skin = hex(D.skin), [deep, grey] = D.cloth.map(hex), ember = hex(D.ember), belt = hex(D.belt), leather = hex(D.leather), gold = hex(D.gold);
  arms(s, J, skin, light.few ? 7 : 14);
  const K = CLOTH.russ;
  // Wrapped top without sleeves, belts below it
  cloth(s, K, 24, 10, (u, v) => { const y = lerp(1.285, 0.95, v), wrap = 0.5 + 0.5 * sin((sin(u * TAU) * 1.6 + (1.3 - y) * 8) * 6.5), belt = ss(1.06, 1.045, y); return [around(u, y, 0.008 + 0.007 * wrap * (1 - belt) + 0.02 * belt), deep, spineOf(y), {}]; });
  // over the shoulders one wide drape on each side, from the crossing on the chest to the one on the back
  for (const [S, q] of SIDES) s.sheet(light.few ? 4 : 8, light.few ? 8 : 18, (u, v) => {
    const back = v > 0.5, t = 1 - abs(2 * v - 1), hem = back ? [0, 1.27, 0.14, 1.19] : [0, 1.278, 0.146, 1.215], x = lerp(lerp(hem[0], 0.060, t ** 0.75), lerp(hem[2], 0.140, t), u), y = lerp(lerp(hem[1], 1.385, t ** 0.9), lerp(hem[3], 1.348, t ** 0.7), u) + 0.006 * sin(u * PI) * t, round = sqrt(1 - (x / 0.19) ** 2), dip = 0.02 * ss(0.16, 0, t), z = lerp((back ? -0.078 : 0.150 - (y - 1.24) * 0.42) * round, 0.018, ss(0.55, 1, t)) + (back ? -1 : 1) * (0.004 * sin(u * 17 + v * 5) - dip);
    const row = y < 1.27 ? table(K.row, y) : lerp(48, 28, (y - 1.27) / 0.115), px = lerp(lerp(5, 38, t), lerp(56, 66, t), u); return [[q * x, y, z], [-1, 1, 0], [['chest', 0.8], [`clav${S}`, 0.2]], { uv: drawn(K, (back ? -q : q) * px, row, back).uv }];
  }, false);
  // The lap with the golden key
  s.sheet(8, 5, (u, v) => { const w = lerp(-0.15, 0.15, u), y = lerp(0.985, 0.72, v), row = table(K.row, y), d = drawn(K, sin(w * TAU) * 1.23 * lerp(58, 66, v), row), p = around(w, max(0.76, y), 0.03 + 0.035 * v); p[1] = y; return [p, d.colour, [['hips', 1]], { uv: d.uv, sway: 0.12 * v }]; }, false);
  // Shorts, legs, boots
  for (const [S, q] of SIDES) {
    const l = J[`leg${S}`].at, k = J[`shin${S}`].at, f = J[`foot${S}`].at, up = [l[0], 0.84, l[2]], ankle = f;
    s.tube([up, blend(up, k, 0.3), blend(up, k, 0.62)], 8, (v) => 0.092 - 0.012 * v, () => [-1, 1, 0], (v) => (v < 0.2 ? [['hips', 0.5], [`leg${S}`, 0.5]] : [[`leg${S}`, 1]]), (v, u) => ({ uv: drawn(K, q * 44 + sin(u * TAU) * 34, lerp(405, 488, v)).uv }));
    const leg = [blend(up, k, 0.54), blend(up, k, 0.77), blend(up, k, 0.91), k,
      blend(k, ankle, 0.10), blend(k, ankle, 0.25), blend(k, ankle, 0.39), blend(k, ankle, 0.53), blend(k, ankle, 0.64)];
    const radii = [0.069, 0.059, 0.050, 0.051, 0.046, 0.051, 0.052, 0.044, 0.036];
    s.tube(leg, light.few ? 7 : 12, v => radii[Math.round(v * 8)], () => skin, v => {
      const t = ss(0.16, 0.59, v);
      return [[`leg${S}`, 1 - t], [`shin${S}`, t]];
    }, () => ({ kind: SKIN }));
    s.tube([blend(k, ankle, 0.52), blend(k, ankle, 0.75), ankle, [ankle[0], 0.03, ankle[2]]], 8, (v) => (v < 0.12 ? 0.062 : 0.054 - 0.004 * v), () => [-1, 1, 0], (v) => (v < 0.7 ? [[`shin${S}`, 1]] : [[`foot${S}`, 1]]), (v, u) => ({ uv: drawn(K, q * 64 + sin(u * TAU) * 32, lerp(766, 880, v)).uv }));
    s.sheet(light.few ? 8 : 12, light.few ? 6 : 10, (u, v) => {
      const a = u * TAU, t = 0.5 - 0.5 * cos(v * PI), z = lerp(-0.052, 0.17, t);
      const r = 0.054 * max(0, sin(v * PI)) ** 0.62, y = 0.043 - 0.014 * t;
      return [[ankle[0] + 0.012 * q + sin(a) * r, max(0.002, y + cos(a) * r * (1.1 - 0.4 * t)), f[2] + z],
        [-1, 1, 0], [[`foot${S}`, 1]], { uv: drawn(K, q * 66 + sin(a) * 28, lerp(862, 896, t)).uv }];
    });
    // Bracers of leather bands, hoops at the ears
    const e = J[`fore${S}`].at, w = J[`hand${S}`].at; s.tube([blend(e, w, 0.5), blend(e, w, 0.66), blend(e, w, 0.82), blend(e, w, 0.97)], 7, (v) => 0.036 - 0.008 * v + 0.003 * sin(v * 20), (v) => blend(hex('#34211a'), leather, 0.5 + 0.5 * sin(v * 20)), () => [[`fore${S}`, 1]]);
    s.sheet(light.few ? 8 : 14, light.few ? 3 : 5, (u, v) => { const a = u * TAU, b = v * TAU; return [[q * (0.094 + 0.004 * cos(b)) + q * 0.012 * sin(a), C[1] - 0.084 + cos(a) * (0.021 + 0.004 * cos(b)), 0.004 + sin(a) * 0.016], gold, [['head', 1]], { glow: 0.2 }]; });
  }
  // Skirt open in front, longer behind; the drawing tears its hem. In front the cloth starts beside the drawn legs
  for (const [i, [top, hem, wide]] of [[0.99, 0.2, 0.17], [0.985, 0.5, 0.15]].entries()) for (const part of [-1, 0, 1]) s.sheet(part ? 8 : 18, 9, (u, v) => {
    const gap = 0.075, w = part ? part * lerp(gap, 0.25, part > 0 ? u : 1 - u) : lerp(0.25, 0.75, u), a = w * TAU, y = lerp(top, hem, v), fold = 0.5 + 0.5 * sin(a * 9 + i), p = around(w < 0 ? w + 1 : w, max(0.76, y), 0.022 + 0.012 * i + wide * v ** 1.1 + (fold - 0.5) * 0.045 * v), row = table(K.row, y), side = part ? part * lerp(table(K.gap, row), table(K.half, row), (abs(w) - gap) / (0.25 - gap)) : -sin(a) * table(K.half, row), d = drawn(K, side, row, !part); p[1] = y;
    return [p, d.colour, [['hips', 1 - 0.3 * v], [sin(a) > 0 ? 'legL' : 'legR', 0.3 * v]], { sway: v * v * 0.6, uv: d.uv }];
  }, false); yield;
  horns(s, light, C); yield;
  // Wings of burnt leaves, cut out of the drawing from behind (which shows them whole); they lie on a bone each through the shares of the shoulder blades
  const over = [[36, 132], [82, 124], [104, 108], [130, 66], [160, 28], [236, 2]], under = [[36, 178], [82, 184], [100, 204], [236, 214]];
  for (const [S, q] of SIDES) {
    const w = /** @type {[string, number][]} */ ([[`clav${S}`, 0.35], ['chest', 0.65]]), at = (x, row, z = 0) => [q * (0.035 + (x - 36) * 0.0021), 1.4 - row * 0.00205, -0.08 - 0.1 * ((x - 36) / 200) + 0.025 * sin(row * 0.05) + z];
    s.sheet(12, 6, (u, v) => { const x = lerp(36, 236, u), row = lerp(table(over, x), table(under, x), v), d = drawn(K, x, row, true); return [at(x, row), d.colour, w, { uv: d.uv, sway: 0.2 * u * u }]; }, false);
    for (let i = 0; i < 9; i++) {
    // flakes that come off
    const f = at(170 + 80 * rr(0, 1), 200 * rr(0, 1), 0.01), c = hex(i % 4 ? '#ff9a3c' : '#3a3236'), k = 0.014; const r = [[-k, 0, 0], [k, 0.004, 0], [0, k * 1.6, 0]].map((x) => light.put([f[0] + x[0], f[1] + x[1], f[2] + x[2]], c, w, { glow: i % 4 ? 1 : 0.1, sway: 0.5, uv: [1, 0] })); light.tri(r[0], r[1], r[2]);
    }
  }
}

// ---------------------------------------------------------------- light

const HEAD = `varying vec3 vN;varying vec2 vUv2;
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
`;
const POINT = `#include <begin_vertex>
#include <morphtarget_vertex>
#include <beginnormal_vertex>
//LAP
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
`;
/**
 * Sitting (uSit 0 … 1): the front of the gown goes over the thighs and falls from the knees, the back hangs down shorter. The place is moved in the drawn pose,
 * before the bones, and then only the hips lead it. x: height of the hips, y: length of a thigh, z: what the back keeps of its length
 */
export const LAP = `if(seated>0.){float d=uLap.x-position.y,f=smoothstep(-.06,.09,position.z),over=min(d,uLap.y),h=max(0.,d-uLap.y);vec3 a=vec3(position.x*mix(1.,.86,smoothstep(0.,uLap.y,d)),uLap.x+max(0.,position.z)*.55*(1.-smoothstep(uLap.y*.7,uLap.y*1.5,d))-h*1.02,over+max(0.,position.z)*(.25+.3*smoothstep(uLap.y,uLap.y*2.,d))),b=vec3(position.x,uLap.x-d*uLap.z,position.z*.8);
if(uGround){
  // On the ground the hem spreads around the hips. The front follows the
  // raised knees and the ribbons keep their distance from the layers below.
  float k=clamp(d/.78,0.,1.);
  a=vec3(position.x*(1.+.32*k),uLap.x+.122*sin(3.14159*k)-.235*k+max(0.,position.z-.09)*(.64-.32*smoothstep(.35,.8,d)),d+position.z*.63);
  b=vec3(position.x*(1.+.8*k),uLap.x-.24*smoothstep(0.,.36,d)+.026*k,position.z*(1.+.7*k));
  a=mix(position,a,smoothstep(0.,.105,d));
  a.y-=.07*smoothstep(.10,.22,abs(position.x))*smoothstep(.07,.22,d);
}
lap=mix(b,a,f);vec3 over3=vec3(objectNormal.x,objectNormal.z,-objectNormal.y);objectNormal=normalize(mix(objectNormal,over3,seated*f*(1.-smoothstep(uLap.y*.8,uLap.y*1.2,d))));}
`;
const SEATED = `vec3 lap=transformed;
#ifdef FLAUM_LAYERS
// All four panels, the ribbons and the pompons below the waist move together.
// A panel may also carry a small leg weight. The sleeve hems follow the arms.
float seated=uSit*step(skinIndex.x,.5)*step(position.y,uLap.x);
#else
float seated=uSit*step(skinIndex.x,.5)*step(position.y,uLap.x)*(uGround?1.:step(fx.z,.5)*step(.5,skinWeight.x));
#endif
${LAP}
`;
const VERTEX = `
#ifdef COSTUME
varying vec3 vRest;
#endif
uniform bool uGround;uniform float uSit;uniform vec3 uLap;attribute vec3 fx;attribute vec3 color;varying vec3 vC,vF,vE;uniform vec3 uWind;uniform float uTime,uSwing;
${HEAD}void main(){vC=color;vF=fx;vUv2=uv;
#ifdef COSTUME
vRest=position;
#endif
${POINT.replace('//LAP', `${SEATED}transformed=mix(transformed,lap,seated);`).replace('#include <skinning_vertex>', '#include <skinning_vertex>\nif(seated>0.){vec3 q=(bindMatrixInverse*boneMatX*bindMatrix*vec4(mix(position,lap,seated),1.)).xyz;transformed=mix(transformed,q,seated);}')}vE=normal;
transformed.y+=min(0.,fx.z);float sw=fx.y;transformed+=uWind*sw+vec3(sin(uTime*1.7+position.y*7.+position.x*4.),0.,cos(uTime*1.3+position.x*8.+position.y*5.))*uSwing*sw;
#ifdef FLAUM_LAYERS
// Offset the free edges with a phase lag. The gathered waist stays fixed.
if(fx.z>5.5){
 float lag=uv.y*3.4+fx.z*.95;
 float gust=sin(uTime*2.7-lag)+.38*sin(uTime*4.3+position.x*11.-lag);
 transformed+=vec3(.043*gust,.019*sin(uTime*3.15+position.x*13.-lag),.021*gust)*sw;
}
#endif
vN=normalize(normalMatrix*objectNormal);gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`;
/** Fading in without sorting */
export const GRID = 'uniform float uShown,uReverse;float grid(){ivec2 q=ivec2(gl_FragCoord.xy)&3;int a=q.x^q.y;float g=(float(((a&1)<<3)|((q.y&1)<<2)|(a&2)|((q.y&2)>>1))+.5)/16.;return uReverse>.5?1.-g:g;}\n';
/** Light from above left in front of the viewer, a cool one from below, an edge that lifts the figure off the ground */
const FRAGMENT = `varying vec3 vC,vN,vF,vE;varying vec2 vUv2;uniform float uTime,uFlame,uIris;uniform vec3 uRim,uLook,uEye;uniform sampler2D tDress;uniform float uPainted;
${GRID}void main(){if(grid()>=uShown)discard;vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.),c=vC;float glow=vF.x;
if(vC.r<-.5){vec4 t=uPainted>.5?texture2D(tDress,vUv2):vec4(.3,.27,.25,1.);if(t.a<.45)discard;c=t.rgb*mix(vec3(.62,.60,.64),vec3(1.16,1.13,1.08),smoothstep(-.35,.9,dot(n,normalize(vec3(-.35,.55,.7)))))*(gl_FrontFacing?1.:.8);
c+=c*smoothstep(.30,.60,t.r-t.b*1.5)*uFlame*(.22+.22*sin(uTime*6.+vUv2.x*60.+vUv2.y*35.));gl_FragColor=vec4(c+uRim*pow(1.-abs(n.z),3.4)*.3,1.);
#include <colorspace_fragment>
return;}
if(vF.z>1.5){vec3 p=normalize(vE),L=normalize(uLook),X=normalize(cross(vec3(0.,1.,0.),L)),Y=cross(L,X);vec2 e=vec2(dot(p,X),dot(p,Y))/uIris;float r=dot(p,L)>0.?length(e):3.,a=atan(e.y,e.x);
vec3 white=vec3(.90,.84,.78)*mix(1.,.62,smoothstep(.45,.95,abs(p.x)));
vec3 iris=uEye*(.8+.25*sin(a*17.)*sin(a*7.+1.))*mix(.75,1.9,smoothstep(.5,-.8,e.y))*mix(1.,.28,smoothstep(.72,.98,r));iris=mix(vec3(.012,.007,.005),iris,smoothstep(.44,.52,r));
c=mix(iris,white,smoothstep(.95,1.05,r));c*=mix(.38,1.,smoothstep(.34,.08,p.y));
c=mix(c,vec3(1.),smoothstep(.25,.17,length(e-vec2(.34,.36))));c+=vec3(.5,.42,.32)*smoothstep(.3,.05,length((e-vec2(-.3,-.42))*vec2(.8,1.3)))*step(r,1.);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
return;}
float up=n.y*.5+.5,key=max(0.,dot(n,normalize(vec3(-.45,.62,.64)))),rim=pow(1.-abs(n.z),3.4);
if(vF.z>.5){c*=mix(vec3(.44,.33,.32),vec3(1.14,1.1,1.06),smoothstep(-.34,.97,dot(n,normalize(vec3(-.52,.62,.65)))));gl_FragColor=vec4(c+uRim*rim*.28,1.);
#include <colorspace_fragment>
return;}
vec3 o=c*(mix(vec3(.38,.36,.42),vec3(.62,.62,.66),up)+vec3(1.,.93,.82)*key*.95)+uRim*rim*(.35+.65*up);
o=mix(o,c*1.75,glow*(1.-uFlame+uFlame*(.72+.28*sin(uTime*9.+vUv2.x*30.+vC.g*20.+vN.x*4.))));
gl_FragColor=vec4(o,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
/** The painted face: the drawing holds light and blush already, so the lamps add little and no film curve dulls the colours. Folds and flush come with laughing and worry. */
const FACE_V = `${HEAD}void main(){vUv2=uv;
${POINT}vN=normalize(normalMatrix*objectNormal);gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`;
const FACE_F = `varying vec3 vN;varying vec2 vUv2;uniform sampler2D tSkin,tFolds;uniform vec2 uFold;uniform vec3 uRim,uPlain;uniform float uShut;uniform float uPainted;
${GRID}void main(){if(grid()>=uShown)discard;vec3 n=normalize(vN),c=uPlain;
if(uPainted>.5){c=texture2D(tSkin,vUv2).rgb;vec3 f=texture2D(tFolds,vUv2).rgb*2.;c*=mix(1.,f.r,uFold.x)*mix(1.,f.g,uFold.y);c*=mix(vec3(1.),vec3(1.10,.90,.88),clamp((f.b-1.)*4.,0.,1.)*uFold.x);
// a closed lid is drawn out of a narrow strip: its shade gives way to plain skin, only the line stays
vec2 e=(vec2(abs(vUv2.x-.5)-.078,vUv2.y-.690)*vec2(1.,1.))/vec2(.052,.050);c=mix(c,uPlain*vec3(1.10,1.02,.98),uShut*.9*smoothstep(1.1,.55,length(e))*smoothstep(.06,.16,dot(c,vec3(.3,.55,.15))));}
c*=mix(vec3(.80,.70,.67),vec3(1.10,1.08,1.05),smoothstep(-.35,.9,dot(n,normalize(vec3(-.25,.5,.75)))));c+=uRim*pow(1.-abs(n.z),3.4)*.4;gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;
/** Painted hair: the closed volume (lock.x = 0) and loops cut out of a drawing, which show only from about their side (lock.x: from one side or both, lock.y: how loose) */
const HAIR_V = `attribute vec2 lock;uniform vec3 uWind;uniform float uTime;varying float vOne;
${HEAD}void main(){vUv2=uv;vOne=lock.x;
${POINT}transformed+=lock.y*(uWind*.16+vec3(sin(uTime*1.3+position.y*30.),0.,cos(uTime*1.1+position.y*24.))*.003);vN=normalize(normalMatrix*objectNormal);gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`;
const HAIR_F = `varying vec3 vN;varying vec2 vUv2;varying float vOne;uniform sampler2D tHair,tLoops;uniform vec3 uRim,uPlain;uniform float uPainted,uGlow,uTime;
${GRID}void main(){if(grid()>=uShown)discard;vec3 n=normalize(vN),c=uPlain;float key=dot(n,normalize(vec3(-.25,.6,.65))),a=1.;bool loose=vOne>.25;
if(uPainted>.5){vec4 q=loose?texture2D(tLoops,vUv2):texture2D(tHair,vUv2);a=q.a;if(loose)a*=smoothstep(.80,.95,vOne>.75?n.z:abs(n.z));c=q.rgb;}
float cut=loose?.28:.4;a=clamp((a-cut)/max(fwidth(a),.0001)+.5,0.,1.);if(a<.05)discard;
c*=loose?vec3(1.):mix(vec3(.66,.60,.62),vec3(1.,.985,.97),smoothstep(-.4,.9,key));
// the red ends of Ruß are drawn and glow a little of their own; the hair of Flaum is nearer to white than on the grey sheet
float hot=smoothstep(.05,.32,c.r-c.b)*uGlow,l=dot(c,vec3(.3,.55,.15));c=mix(mix(c,vec3(l)*vec3(1.03,1.,.96),.40)*1.28,c*(1.+hot*vec3(.75,.55,.2)*(1.+.25*sin(uTime*3.+vUv2.x*40.+vUv2.y*23.))),uGlow);
c+=uRim*pow(1.-abs(n.z),3.)*(loose?0.:.10);gl_FragColor=vec4(c,a);
#include <colorspace_fragment>
}`;
/** Down and flakes: soft, only light. uv.x is how dense it is */
const VEIL = `varying vec3 vC,vN,vF,vE;varying vec2 vUv2;uniform float uShown;void main(){float a=vUv2.x;if(vUv2.y>1.5)a*=mix(1.,.25+.75*pow(abs(sin(vUv2.y*3.1416)),1.5),1.-a);gl_FragColor=vec4(vC*1.2,a*uShown);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

/** How far the eyes may turn, how far the head */
const TURN = 1.05, NOD = 0.55;
/** Larger than drawn, readable at 100 pixels */
export const BIG = 1.5;

/** Ball of an eye: only the cap that can be seen, round from in front */
function eyeball(s, { at, r }, few) {
  const U = few ? 12 : 24, W = few ? 5 : 9; s.sheet(U, W, (u, v) => { const a = -u * TAU, b = v * 1.45, n = [cos(a) * sin(b), sin(a) * sin(b), cos(b)]; return [n.map((x, i) => at[i] + x * r), [1, 1, 1], [['head', 1]], { kind: EYE }]; });
}
/** Volume and loops as one mesh, in the space of the head */
function hairOf(parts, [cx, cy, cz]) {
  const l = [parts.mane, parts.stray], n = l.reduce((k, g) => k + g.attributes.position.count, 0), g = new T.BufferGeometry(), a = { position: 3, normal: 3, uv: 2, lock: 2 }, ix = []; let o = 0;
  for (const k in a) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * a[k]), a[k]));
  for (const q of l) { for (const k in a) if (q.attributes[k]) g.attributes[k].array.set(q.attributes[k].array, o * a[k]); for (const v of q.index.array) ix.push(v + o); o += q.attributes.position.count; }
  const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) { p[i] -= cx; p[i + 1] -= cy; p[i + 2] -= cz; } g.setIndex(ix); return g;
}

/**
 * @param {'flaum' | 'russ'} name @param {Record<string, T.BufferGeometry> & { extra: any }} parts of advisor-<name>.bin (light: -1), not changed
 * @param {Record<string, T.Texture> | null} pictures skin, folds, hair, dress @param {{ light?: boolean, film?: (typeof import('./russFilm.js') | typeof import('./flaumFilm.js')) & { baked?: Record<string, T.BufferGeometry>, tier?: string } }} [o] light: low level, film: optional advisor costume
 */
export function createAdvisor(name, parts, pictures = null, o = {}) { const g = advisorInSteps(name, parts, pictures, o); for (;;) { const n = g.next(); if (n.done) return n.value; } }
/** The same in small steps, so that no picture has to wait: next() until done. */
export function* advisorInSteps(name, parts, pictures = null, { light: few = false, film = null } = {}) {
  const { joints, names, moves, eyes, head: C, height } = parts.extra, light = name === 'flaum', D = DYES[name], small = new Shape(names), body = new Shape(names), veil = new Shape(names), { rr } = seeded(light ? 11 : 23), skin = hex(D.skin);
  const closeUp = film?.character === name && (!few || film?.tier === 'low'), J = closeUp ? film.hands(joints) : joints;
  const baked = closeUp && film.baked;
  veil.few = few;
  small.part(parts.lashes, names, () => [0.02, 0.012, 0.01], {}, moves.length); yield;
  // Soft ivory at the edge, a warmer shadow at the gum and on the lower row.
  small.part(parts.teeth, names, ([x], [u, v]) => {
    const lower = v < 0, root = lower ? -v - 0.05 : v;
    const shade = (lower ? 0.54 : 0.86) * (1 - 0.48 * ss(0.18, 0.82, root)) * (1 - 0.82 * ss(0.012, 0.037, abs(x))) * (1 - 0.24 * ss(0.29, 0.5, abs(u - Math.floor(u) - 0.5)));
    return [0.58, 0.515, 0.43].map((c, i) => shade * c * (1 - [0.42, 0.60, 0.66][i] * ss(0.08, 1, root)));
  }, { glow: 1 }, moves.length);
  for (const e of eyes) eyeball(small, e, few);
  // dark behind the mouth, with the tongue; it glows by itself, so that no rim of light falls into the mouth
  small.sheet(few ? 6 : 14, few ? 3 : 7, (u, v) => {
    const x = lerp(-1, 1, u) * lerp(0.066, 0.030, v * v);
    // Hug the inside of Ruß's cheeks so the far edge stays hidden in profile.
    const z = light ? 0.088 - 7 * x * x : 0.116 - 10 * x * x;
    return [[x, C[1] - lerp(0.045, 0.114, v), z], blend([0.030, 0.005, 0.005], [0.17, 0.032, 0.028], ss(0.55, 0.95, v) * ss(0.040, 0.012, abs(x))), [['head', 1]], { glow: 1 }];
  }, false);
  yield;
  if (!closeUp) body.part(parts.hands, names, () => skin, { kind: SKIN });
  yield; if (!baked) halo(veil, light ? '#ffe9b8' : '#ffb27a', light ? 0.2 : 0.14);
  if (closeUp && !baked) {
    if (!light) horns(body, veil, C);
    yield* film.tailor(body, J, C, rr, veil);
  } else if (!baked) yield* (light ? flaum : russ)(body, veil, J, C, rr);
  yield;
  const shapes = [small.geometry(moves.length)]; yield;
  shapes.push(baked ? baked.body : body.geometry(0)); yield;
  shapes.push(baked ? baked.veil : veil.geometry(0)); yield;
  const hair = hairOf(parts, J.head.at); yield;
  const P = pictures ?? {}, uniforms = { tSkin: { value: P.skin ?? null }, tFolds: { value: P.folds ?? null }, tHair: { value: P.hair ?? null }, tLoops: { value: P.loops ?? null }, tDress: { value: P.dress ?? null }, uPainted: { value: pictures ? 1 : 0 }, uReverse: { value: 0 }, uShown: { value: 1 }, uTime: { value: 0 }, uSwing: { value: 0.012 }, uSit: { value: 0 }, uGround: { value: false }, uLap: { value: V(J.legL.at[1], Math.hypot(...J.legL.at.map((x, i) => x - J.shinL.at[i])), 0.72) }, uFlame: { value: light ? 0 : 1 }, uGlow: { value: light ? 0 : 1 }, uWind: { value: V() }, uLook: { value: V(0, 0, 1) }, uIris: { value: 0.46 }, uEye: { value: new T.Color(D.eye) }, uFold: { value: new T.Vector2() }, uShut: { value: 0 }, uRim: { value: new T.Color(light ? '#8f7444' : '#a8704c') } };
  const own = (h) => ({ ...uniforms, uPlain: { value: new T.Color(h) } });
  const root = new T.Group(), B = {}, material = new T.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: T.DoubleSide }), soft = new T.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: closeUp ? film.embers : VEIL, side: T.DoubleSide, transparent: true, depthWrite: false, defines: closeUp && light ? { FLAUM_LAYERS: 1 } : {} });
  const costume = closeUp ? new T.ShaderMaterial({ uniforms, defines: light ? { COSTUME: 1, FLAUM_LAYERS: 1 } : { COSTUME: 1 }, vertexShader: VERTEX, fragmentShader: GRID + film.fragment, side: T.DoubleSide }) : material;
  const face = new T.ShaderMaterial({ uniforms: own(D.skin), vertexShader: FACE_V, fragmentShader: FACE_F, side: T.DoubleSide }), locks = new T.ShaderMaterial({ uniforms: own(D.hair), vertexShader: HAIR_V, fragmentShader: HAIR_F, side: T.DoubleSide, alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor });
  for (const n of names) { B[n] = new T.Bone(); B[n].name = n; }
  for (const n of names) { const a = J[n].at, c = PARENT[n] ? J[PARENT[n]].at : [0, 0, 0]; B[n].position.set(a[0] - c[0], a[1] - c[1], a[2] - c[2]); (PARENT[n] ? B[PARENT[n]] : root).add(B[n]); }
  root.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(names.map((n) => B[n])), meshes = [[parts.face, face], [shapes[0], material], [shapes[1], costume], [shapes[2], soft]].map(([g, m]) => { const o = new T.SkinnedMesh(/** @type {any} */ (g), /** @type {any} */ (m)); o.bind(skeleton, new T.Matrix4()); o.frustumCulled = false; root.add(o); return o; });
  { const o = new T.Mesh(hair, locks); o.frustumCulled = false; B.head.add(o); meshes.push(/** @type {any} */ (o)); }
  // The eye balls look with their own round normals
  { const g = meshes[1].geometry, f = g.attributes.fx, p = g.attributes.position; for (let i = 0; i < f.count; i++) if (f.getZ(i) === EYE) { const e = eyes[p.getX(i) > 0 ? 0 : 1], v = V(p.getX(i), p.getY(i), p.getZ(i)).sub(V(...e.at)).normalize(); g.attributes.normal.setXYZ(i, v.x, v.y, v.z); } }
  B.head.scale.setScalar(BIG);

  // ---- limbs that reach, in the space of the figure (as in folk/scene/human.js)
  const q0 = new T.Quaternion(), m4 = new T.Matrix4(), basis = (d, n) => { const x = d.clone().normalize(), z = n.clone().addScaledVector(x, -n.dot(x)).normalize(), y = V().crossVectors(z, x); return new T.Quaternion().setFromRotationMatrix(m4.makeBasis(x, y, z)); };
  const at = (n) => V(...J[n].at), where = (n) => B[n].getWorldPosition(V()), turn = (n, q) => { B[n].parent.getWorldQuaternion(q0).invert(); B[n].quaternion.copy(q0.multiply(q)); B[n].updateMatrixWorld(true); };
  const limb = (a, b, c, pole) => { const A = at(a), E = at(b), W = at(c), n = V().crossVectors(E.clone().sub(A), pole).normalize(); return { l1: E.distanceTo(A), l2: W.distanceTo(E), q1: basis(E.clone().sub(A), n).invert(), q2: basis(W.clone().sub(E), n).invert() }; }, L = {}, H = {};
  for (const [s, q] of SIDES) { L[`arm${s}`] = limb(`arm${s}`, `fore${s}`, `hand${s}`, V(0, 0, -1)); L[`leg${s}`] = limb(`leg${s}`, `shin${s}`, `foot${s}`, V(0, 0, 1)); const f = at(`f1a${s}`).lerp(at(`f2a${s}`), 0.5).sub(at(`hand${s}`)), len = f.length(), w = at(`f0a${s}`).sub(at(`f3a${s}`)), n = V().crossVectors(f, w).normalize(); f.normalize(); if (n.dot(V(-q, -0.4, 0)) < 0) n.negate(); H[s] = { f, n, len, inv: basis(f, n).invert(), axis: V().crossVectors(f, n).normalize() }; }
  const reach = (k, up, lo, to, pole) => { const a = where(up), d = to.clone().sub(a), { l1, l2, q1, q2 } = L[k], len = clamp(d.length(), abs(l1 - l2) + 0.01, (l1 + l2) * 0.998); d.normalize(); const x = (l1 * l1 - l2 * l2 + len * len) / (2 * len), y = sqrt(max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), e = a.clone().addScaledVector(d, x).addScaledVector(p, y), w = a.clone().addScaledVector(d, len), n = V().crossVectors(d, p).normalize(); turn(up, basis(e.clone().sub(a), n).multiply(q1)); turn(lo, basis(w.sub(e), n).multiply(q2)); };
  const E = new T.Euler(), rot = (n, x, y, z) => B[n].quaternion.setFromEuler(E.set(x, y, z, 'YXZ'));
  const holder = new T.Group(); holder.add(root);

  return {
    name, object: holder, uniforms, bones: B, joints: J, height: height * 1.04, meshes, get triangles() { return meshes.reduce((n, m) => n + m.geometry.index.count / 3, 0); },
    /**
     * Everything in the space of the figure. lean, twist, side: trunk; hands L/R: { p: palm, f: fingers, n: way the palm looks, pole: elbow, curl }; legs L/R: { p: ankle, pitch };
     * look: [yaw, pitch] of the head with the eyes, eyes: [yaw, pitch] beyond that; tilt; face: name of a movement → share; wind; time
     */
    pose({ lean = 0, twist = 0, side = 0, look = [0, 0], glance = [0, 0], tilt = 0, hands, legs, face = {}, time = 0, wind = [0, 0, 0] }) {
      const { parent } = holder; if (parent) parent.remove(holder); const p0 = holder.position.clone(), r0 = holder.quaternion.clone(), s0 = holder.scale.clone(); holder.position.set(0, 0, 0); holder.quaternion.identity(); holder.scale.setScalar(1);
      rot('hips', lean * 0.2, twist * 0.2, side * 0.2); rot('spine', lean * 0.4, twist * 0.35, side * 0.4); rot('chest', lean * 0.4, twist * 0.45, side * 0.4);
      const y = clamp(look[0], -TURN, TURN), x = clamp(look[1], -NOD, NOD); rot('neck', x * 0.4, y * 0.45, tilt * 0.45); rot('head', x * 0.6, y * 0.55, tilt * 0.55); holder.updateMatrixWorld(true);
      for (const [s, q] of SIDES) {
        const l = legs[s]; reach(`leg${s}`, `leg${s}`, `shin${s}`, V(...l.p), V(q * 0.15, l.knee ?? 0, 1)); turn(`foot${s}`, new T.Quaternion().setFromEuler(E.set(l.pitch ?? 0, q * 0.15, 0)));
        const h = closeUp ? film.fitHand(hands[s], q) : hands[s], K = H[s], qh = basis(V(...h.f), V(...h.n)).multiply(K.inv), off = K.f.clone().multiplyScalar(K.len * 0.75).addScaledVector(K.n, 0.02).applyQuaternion(qh); reach(`arm${s}`, `arm${s}`, `fore${s}`, V(...h.p).sub(off), V(...h.pole)); turn(`hand${s}`, qh);
        const c = h.curl; for (let i = 0; i < 4; i++) { const k = Array.isArray(c) ? c[i + 1] : c * (0.8 + 0.14 * i); B[`f${i}a${s}`].quaternion.setFromAxisAngle(K.axis, k * 0.75); B[`f${i}b${s}`].quaternion.setFromAxisAngle(K.axis, k * 1.15); B[`f${i}c${s}`].quaternion.setFromAxisAngle(K.axis, k * 0.75); }
        const t = Array.isArray(c) ? c[0] : c * 0.5; B[`thb${s}`].quaternion.setFromAxisAngle(K.axis, t * 0.5); B[`thc${s}`].quaternion.setFromAxisAngle(K.axis, t * 0.7);
      }
      // Ruß already opens the mouth when worried or angry. Leave room for speech,
      // then soften the combined opening without changing the vowel ratio.
      if (name === 'russ') {
        const worry = clamp(face.worry ?? 0), cross = clamp((face.frown ?? 0) - 0.45);
        const ah = max(0, (face.ah ?? 0) - 0.22 * worry);
        const oh = max(0, (face.oh ?? 0) - 0.25 * worry - 0.09 * cross);
        const open = ah + oh;
        const k = 1 / sqrt(1 + (open / 0.82) ** 2);
        face = { ...face, ah: ah * k, oh: oh * k,
          sly: (face.sly ?? 0) * (1 - 0.55 * cross), smile: max(-0.15, face.smile ?? 0),
          worry: worry * 0.75 };
      }
      moves.forEach((n, i) => { meshes[0].morphTargetInfluences[i] = meshes[1].morphTargetInfluences[i] = face[n] ?? 0; }); uniforms.uShut.value = clamp(face.blink ?? 0); uniforms.uFold.value.set(clamp(max(face.grin ?? 0, 0.7 * (face.smile ?? 0))), clamp(max(face.worry ?? 0, 0.6 * (face.frown ?? 0))));
      const [gy, gp] = [clamp(look[0] - y + glance[0], -0.5, 0.5), clamp(-(look[1] - x + glance[1]), -0.35, 0.35)]; uniforms.uLook.value.set(sin(gy) * cos(gp), sin(gp), cos(gy) * cos(gp));
      uniforms.uTime.value = time; uniforms.uWind.value.set(wind[0], wind[1], wind[2]);
      holder.position.copy(p0); holder.quaternion.copy(r0); holder.scale.copy(s0); parent?.add(holder);
    },
    dispose() { if (closeUp) costume.dispose(); for (const m of meshes) { m.geometry.dispose(); } for (const m of [material, soft, face, locks]) m.dispose(); skeleton.dispose(); holder.removeFromParent(); },
  };
}

const DUST = { flaum: { n: 14, size: 0.085, glow: '#fff6e0' }, russ: { n: 26, size: 0.03, glow: '#ff9a3a' } };
/** Seeds that float off, sparks that fly up: they move in the space of the figure, so that they stay with it while the camera travels. */
/** cushion: the seeds that carry Flaum while she sits, close together below her */
export function createDust(name, cushion = false) {
  const { n, size, glow } = cushion ? { ...DUST[name], n: 16, size: 0.13 } : DUST[name], light = name === 'flaum', { rr } = seeded(light ? 5 : 6), g = new T.BufferGeometry(), p = new Float32Array(n * 3), d = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p.set(cushion ? [rr(-0.2, 0.2), rr(0.4, 0.62), rr(-0.16, 0.26)] : light ? [rr(-0.35, 0.35), rr(0.6, 1.65), rr(-0.4, 0.1)] : [rr(-0.38, 0.38), rr(0.45, 1.5), rr(-0.35, -0.02)], i * 3); d.set([(i + 0.5) / n, rr(0.6, 1.4), rr(-1, 1)], i * 3); }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('d', new T.BufferAttribute(d, 3));
  const uniforms = { uTime: { value: 0 }, uShown: { value: 1 }, uSize: { value: 1 }, uGlow: { value: new T.Color(glow) } };
  const material = new T.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: light ? T.NormalBlending : T.AdditiveBlending,
    vertexShader: `attribute vec3 d;uniform float uTime,uSize;varying float a;void main(){float t=fract(uTime*${cushion ? '.05' : light ? '.09' : '.75'}*d.y+d.x);vec3 q=position+vec3(sin(uTime*${light ? '.7' : '5.'}+d.x*40.)*${light ? '.07' : '.025'}+d.z*t*${cushion ? '.12' : light ? '.45' : '.12'},t*${cushion ? '.1' : light ? '.34' : '.62'},-t*.12);
      a=smoothstep(0.,.18,t)*(1.-smoothstep(${light ? '.7' : '.35'},1.,t));gl_PointSize=max(${light ? '3.' : '1.5'},uSize*${size.toFixed(3)}*d.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
    fragmentShader: light
      ? `uniform float uShown;uniform vec3 uGlow;varying float a;void main(){vec2 p=gl_PointCoord*2.-1.;p.y+=.25;float r=length(p),k=atan(p.y,p.x),s=(1.-smoothstep(.1,.85,r))*(.35+.65*pow(abs(cos(k*5.)),2.))*smoothstep(.35,.0,p.y),stem=(1.-smoothstep(.02,.08,abs(p.x)))*step(0.,p.y)*step(p.y,.75);gl_FragColor=vec4(uGlow*1.15,max(s,stem*.45)*a*uShown);
#include <colorspace_fragment>
}`
      : `uniform float uShown;uniform vec3 uGlow;varying float a;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(mix(uGlow,vec3(1.,.9,.6),1.-smoothstep(0.,.5,r)),(1.-smoothstep(.25,1.,r))*a*uShown);
#include <colorspace_fragment>
}` });
  const object = new T.Points(g, material); object.frustumCulled = false; return { object, uniforms, dispose() { g.dispose(); material.dispose(); object.removeFromParent(); } };
}
