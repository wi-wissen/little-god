// Leaves and blossoms of the near models: a dark closed heart and around it small cards with the pictures of public/textures/foliage,
// bent and lit like the volume they belong to. Drawn by scripts/textures/foliage.py; both sides have the same cards, the evil picture
// shows them wilted, rusty and with thorns. A geometry with .plant belongs into the leaf material (leaf.js), its uv are places in the picture.
// With fine.cards off (low quality) only the heart is built, larger, as a plain form for the usual material.
// Nothing here may use the dice of a builder: near and far must fall alike.

import * as T from 'three';
import { seeded } from '../../kit/random.js';
import { fine } from './fine.js';

const { abs, cos, hypot, max, min, PI, round, sin, sqrt } = Math, TAU = PI * 2;
const COLS = 5, ROWS = 4, EDGE = 0.004;
/** Cells of the picture as [column, row]. */
export const CELLS = { twig: [0, 0], twig2: [1, 0], twig3: [2, 0], shoot: [3, 0], leaf: [4, 0], climber: [0, 1], hedge: [1, 1], needles: [2, 1], blades: [3, 1], cane: [4, 1], open: [2, 2], cluster: [3, 2], tulip: [4, 2], sun: [2, 3], daisies: [3, 3], spray: [4, 3] };
const TWIGS = ['twig', 'twig2', 'twig3', 'shoot'];
const spot = (name, x, y) => { const [c, r] = CELLS[name]; return [(c + EDGE + x * (1 - 2 * EDGE)) / COLS, 1 - (r + EDGE + (1 - y) * (1 - 2 * EDGE)) / ROWS]; };
/** Are cards wanted now? Otherwise the caller keeps its plain form. */
export const leafy = () => fine.on && fine.cards;

const unit = (v) => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], to = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Collects corners in metres. */
class Leaves {
  constructor(seed) { this.P = []; this.N = []; this.E = []; this.C = []; this.U = []; this.r = seeded(seed); this.moved = false; }
  /** One triangle whose front looks where its normals look. */
  tri(p, n, tone, uv, evil) {
    const c = cross(to(p[1], p[0], -1), to(p[2], p[0], -1)), m = n[0].map((v, i) => v + n[1][i] + n[2][i]), order = c[0] * m[0] + c[1] * m[1] + c[2] * m[2] < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of order) { this.P.push(...p[i]); this.N.push(...unit(n[i])); this.C.push(tone[i]); this.U.push(...uv[i]); this.E.push(...(evil ? evil[i] : p[i])); }
    if (evil) this.moved = true;
  }
  /** Heart of a plant: a corner of the picture that is nothing but leaves, at most half a metre wide. */
  heart(p, n, tone, evil) {
    const { rr } = this.r, a = to(p[1], p[0], -1), b = to(p[2], p[0], -1), l = hypot(...a) || 1, x = unit(a), w = b[0] * x[0] + b[1] * x[1] + b[2] * x[2], h = sqrt(max(0, b[0] ** 2 + b[1] ** 2 + b[2] ** 2 - w * w)), k = 0.96 / max(0.55, l, h), u = rr(0.02, 0.98 - max(l, w) * k), v = rr(0.02, 0.98 - h * k);
    this.tri(p, n, tone, [[u, v], [u + l * k, v], [u + max(0, w) * k, v + h * k]].map(([s, t]) => [s * 2 / COLS, t * 2 / ROWS]), evil);
  }
  /**
   * Card of side s from its foot along dir, facing about out. normal(p): light of the volume; bend: how far the tip leans out; tone: light at foot and tip.
   * evil(p, x, y): place of a corner on the other side.
   */
  card(foot, dir, out, s, cell, normal, { bend = 0, tone = [0.62, 1.1], evil, wide = 1, flip = this.r.rnd() < 0.5 } = {}) {
    const d = unit(dir), side = unit(cross(d, out)), o = cross(side, d), w = s * wide / 2, at = (x, y) => to(to(to(foot, side, x * w), d, y * s), o, (bend * y * y - 0.12 * abs(x) * (0.3 + y)) * s);
    const c = [[-1, 0], [1, 0], [1, 1], [-1, 1]], p = c.map(([x, y]) => at(x, y)), uv = c.map(([x, y]) => spot(cell, (flip ? 1 - x : 1 + x) / 2, y)), n = p.map(normal), e = evil && p.map((q, i) => evil(q, ...c[i])), t = c.map(([, y]) => tone[y]);
    for (const q of flip ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) this.tri(q.map((i) => p[i]), q.map((i) => n[i]), q.map((i) => t[i]), q.map((i) => uv[i]), e && q.map((i) => e[i]));
  }
  /** size, mid: the piece is scaled by size later on and has its middle at mid. */
  geometry(size = [1, 1, 1], mid = [0, 0, 0], plant = true) {
    const g = new T.BufferGeometry(), set = (k, v, n) => g.setAttribute(k, new T.Float32BufferAttribute(v, n)), local = (l) => l.map((v, i) => mid[i % 3] + v / abs(size[i % 3]));
    set('position', local(this.P), 3); set('normal', this.N.map((v, i) => v * abs(size[i % 3])), 3); set('uv', this.U, 2); set('tone', this.C, 1); if (this.moved) set('evilpos', local(this.E), 3);
    g.plant = plant; return g;
  }
}

const box = new T.Box3(), v3 = new T.Vector3();
/** Middle and half lengths of g; the second in metres. */
function room(g, size) { box.setFromBufferAttribute(g.attributes.position); const mid = box.getCenter(v3).toArray(), half = box.getSize(v3).toArray().map((v, i) => max(1e-3, v / 2 * abs(size[i]))); return { mid, half }; }
/** Slow lumps on a round thing. */
const lumps = (seed) => { const { rr } = seeded(3 + seed * 7), a = rr(0, 6), b = rr(0, 6), c = rr(0, 6); return (d) => 1 + 0.09 * sin(d[0] * 3.1 + a + d[1] * 2) + 0.07 * sin(d[2] * 4.3 + b - d[1] * 3) + 0.05 * sin(d[1] * 5 + c); };

/** Round crown in the place of g. canes: long shoots that stand far out as thorny canes when evil. */
export function crown(g, size, seed = 0, { canes = 0 } = {}) {
  const { mid, half: H } = room(g, size), R = (H[0] + H[1] + H[2]) / 3, q = new Leaves(41 + seed * 13), { rr, pick } = q.r, lump = lumps(seed), cards = fine.cards;
  const on = (d, k) => { const l = lump(d) * k; return [d[0] * H[0] * l, d[1] * H[1] * l, d[2] * H[2] * l]; }, normal = (p) => unit([p[0] / H[0], p[1] / H[1] + 0.12, p[2] / H[2]]);
  const heart = new T.IcosahedronGeometry(1, R > 0.17 ? 1 : 0).attributes.position, k = cards ? 0.76 : 0.97;
  for (let i = 0; i < heart.count; i += 3) { const d = [0, 1, 2].map((j) => unit([heart.getX(i + j), heart.getY(i + j), heart.getZ(i + j)])), p = d.map((v) => on(v, k)), t = d.map((v) => (cards ? 0.5 : 0.92) + 0.14 * v[1]); q.heart(p, p.map(normal), t); }
  if (!cards) return q.geometry(size, mid, false);
  const s0 = min(0.36, max(0.15, R * 0.62)), n = max(16, min(130, round(8 * (H[0] * H[1] + H[1] * H[2] + H[0] * H[2]) / (s0 * s0)))), small = s0 > 0.24;
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + 0.5) / n * 0.96, a = i * 2.39996 + rr(-0.3, 0.3), r = sqrt(max(0, 1 - y * y)), d = [cos(a) * r, y, sin(a) * r], s = s0 * rr(0.8, 1.25), e = unit([rr(-1, 1), rr(-0.4, 1.1), rr(-1, 1)]), dir = unit(to(to(d, e, 0.75), [0, 1, 0], 0.25 + 0.9 * max(0, -y - 0.2))), light = (0.92 + 0.14 * y) * rr(0.86, 1.12);
    q.card(on(d, rr(0.6, 0.78)), dir, to(d, e, 0.3), s, small && i % 3 ? 'hedge' : pick(TWIGS), (p) => unit(to(normal(p), dir, 0.25)), { bend: rr(-0.25, 0.05), tone: [0.55 * light, 1.08 * light] });
  }
  for (let i = 0; i < canes; i++) {
    const y = rr(0.1, 0.9), a = i * 2.39996 + 0.8, r = sqrt(1 - y * y), d = [cos(a) * r, y, sin(a) * r], dir = unit([d[0], 0.55 + 0.4 * y, d[2]]), foot = on(d, 0.5), s = R * rr(0.4, 0.5); // good: hidden among the others
    q.card(foot, dir, to(d, [0, 1, 0], -0.4), s, 'cane', normal, { wide: 0.6, tone: [0.6, 1.05], evil: (p) => { const e = to(foot, to(p, foot, -1), 2.7); e[1] = min(e[1], H[1] * 1.25); return e; } });
  }
  return q.geometry(size, mid);
}
/** Low clump that grows from the ground: twigs or blades leaning outwards. */
export function tuft(g, size, seed = 0, cell = null) {
  const { mid, half: H } = room(g, size), q = new Leaves(57 + seed * 11), { rr, pick } = q.r, foot = [0, -0.6 * H[1], 0], n = cell ? 4 : 9, s = min(0.36, max(0.1, H[1] * 2, (H[0] + H[2]) * 0.55));
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + rr(-0.3, 0.3), o = [cos(a), 0, sin(a)], l = i ? rr(0.35, 0.8) : 0.1, dir = unit([o[0] * l, 1, o[2] * l]), t = rr(0.88, 1.12); q.card(to(foot, [o[0] * H[0], 0, o[2] * H[2]], i ? 0.35 : 0), dir, o, s * rr(0.8, 1.1), cell ?? pick(TWIGS), () => unit([o[0] * 0.6, 1, o[2] * 0.6]), { bend: rr(0, 0.2), tone: [0.6 * t, 1.1 * t] }); }
  return q.geometry(size, mid);
}
/** Clipped hedge in the place of a box: closed body with soft edges, short twigs all over, thorny canes above it when evil. */
export function hedge(g, size, seed = 0) {
  const { mid, half: W } = room(g, size), q = new Leaves(5 + seed), { rr } = q.r, cards = fine.cards, cut = min(0.11, min(...W) * 0.45), wave = (p) => 0.022 * sin(p[0] * 5 + seed) * sin(p[2] * 6 + p[1] * 4) + 0.014 * sin(p[0] * 13 + p[2] * 11 + p[1] * 9), inside = cards ? 0.035 : 0;
  // A point of the box, pulled onto a box with round edges; normal(p) points away from its inner box
  const inner = (p) => p.map((v, i) => max(cut - W[i], min(W[i] - cut, v))), normal = (p) => { const c = inner(p); return unit([p[0] - c[0] + 1e-4, p[1] - c[1] + 1e-3, p[2] - c[2]]); }, skin = (p, k = 0) => { if (p[1] < 0.02 - W[1]) k -= 0.02; const n = normal(p); return to(inner(p), n, cut - inside + wave(p) + k); };
  const faces = [[1, 1], [0, 1], [0, -1], [2, 1], [2, -1]].map(([a, s]) => { const b = (a + 1) % 3, c = (a + 2) % 3; return { a, s, b, c, area: W[b] * W[c] * 4 }; }), place = (f, x, y) => { const p = [0, 0, 0]; p[f.a] = f.s * W[f.a]; p[f.b] = x * W[f.b]; p[f.c] = y * W[f.c]; return p; };
  const thin = W[0] < W[2] ? 0 : 2;
  for (const f of faces) {
    const steps = (w) => { const m = max(1, round((w - cut) * 2 / 0.75)), l = [-1]; for (let i = 0; i <= m; i++) l.push((1 - cut / w) * (2 * i / m - 1)); return [...l, 1]; }, X = steps(W[f.b]), Y = steps(W[f.c]);
    for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Y.length; j++) { const p = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => place(f, X[x], Y[y])), P = p.map((v) => skin(v)), N = p.map(normal), t = P.map((v) => (cards ? 0.52 : 0.8) + 0.16 * (v[1] / W[1] * 0.5 + 0.5)); for (const o of [[0, 1, 2], [0, 2, 3]]) q.heart(o.map((e) => P[e]), o.map((e) => N[e]), o.map((e) => t[e])); }
  }
  if (!cards) return q.geometry(size, mid, false);
  const all = faces.reduce((s, f) => s + f.area, 0), n = max(26, min(170, round(all * 23))), s0 = min(0.3, max(0.16, 1.15 * sqrt(all / n)));
  for (const f of faces) for (let j = 0, m = round(n * f.area / all); j < m; j++) {
    const p = place(f, 2 * ((j * 0.618034 + 0.31) % 1) - 1, 2 * (j + 0.5) / m - 1); p[1] = max(p[1], 0.05 - W[1]); const o = normal(skin(p)), e = unit([rr(-1, 1), rr(-0.3, 1), rr(-1, 1)]), s = s0 * rr(0.8, 1.2), low = p[1] < 0.2 - W[1], dir = unit(to(to(o, e, 0.95), [0, 1, 0], low ? 1.4 : 0.2)), t = rr(0.84, 1.14);
    q.card(skin(p, -0.05), dir, to(o, e, 0.2), s, j % 4 ? 'hedge' : TWIGS[j % 3], (v) => unit(to(o, dir, 0.25)), { bend: -0.15, tone: [0.55 * t, 1.08 * t] });
  }
  const long = 2 - thin, m = round(W[long] * 9);
  for (let i = 0; i < m; i++) { const foot = [0, 0, 0]; foot[long] = ((i + 0.5) / m * 2 - 1) * (W[long] - 0.1); foot[thin] = rr(-0.4, 0.4) * W[thin]; foot[1] = W[1] - 0.12; const dir = unit([rr(-0.35, 0.35), 1, rr(-0.35, 0.35)]), o = [0, 0, 0]; o[thin] = i % 2 ? 1 : -1; q.card(foot, dir, o, 0.17, 'cane', () => [0, 1, 0], { wide: 0.7, evil: (p) => { const e = to(foot, to(p, foot, -1), 2.1); for (const x of [0, 2]) e[x] = max(-W[x] - 0.1, min(W[x] + 0.1, e[x])); return e; } }); }
  return q.geometry(size, mid);
}
/** Slender tree. line(v) → [x, y, z, radius] from the foot (v = 0) to the tip; n: cards. */
export function plume(line, n, seed = 0) {
  const q = new Leaves(17 + seed), { rr } = q.r, cards = fine.cards, on = (v, a, k = 1) => { const [x, y, z, r] = line(min(1, max(0, v))), l = r * k * (1 + 0.07 * sin(a * 3 + v * 9 + seed)); return [x + sin(a) * l, y, z + cos(a) * l]; }, no = (a, y = 0.25) => unit([sin(a), y, cos(a)]);
  const S = 9, h = line(1)[1] - line(0)[1], K = max(5, round(h / 0.6)), k = cards ? 0.8 : 1;
  for (let j = 0; j < K; j++) for (let i = 0; i < S; i++) { const a = i * TAU / S, b = a + TAU / S, p = [on(j / K, a, k), on(j / K, b, k), on((j + 1) / K, b, k), on((j + 1) / K, a, k)], N = [no(a), no(b), no(b), no(a)], t = cards ? 0.52 : 0.9; q.heart([p[0], p[1], p[2]], [N[0], N[1], N[2]], [t, t, t]); if (j < K - 1) q.heart([p[0], p[2], p[3]], [N[0], N[2], N[3]], [t, t, t]); }
  if (!cards) return q.geometry(undefined, undefined, false);
  const wide = max(...[0.2, 0.35, 0.5].map((v) => line(v)[3])), s0 = min(0.5, 1.45 * sqrt(h * wide * 4.5 / n));
  for (let i = 0; i < n; i++) { const v = ((i + 0.5) / n) ** 1.08 * 0.97, a = i * 2.39996, s = s0 * rr(0.85, 1.15) * (0.55 + 0.45 * min(1, line(v)[3] / wide)), o = no(a, 0), lean = rr(-0.3, 0.3), t = rr(0.84, 1.14); q.card(on(v, a, 0.72), [o[0] * 0.42 + o[2] * lean, 1, o[2] * 0.42 - o[0] * lean], o, s, 'needles', () => no(a + lean * 0.5, 0.35), { bend: -0.1 - 0.2 * v, tone: [0.68 * t, 1.3 * t] }); }
  return q.geometry();
}
/** Climbing plant at the given places on a wall that looks to +z, leaves hanging. Seen from the wall, places may turn: [x, y, z, normal]. */
export function climbing(places, seed = 0, s0 = 0.27) {
  const q = new Leaves(23 + seed), { rr } = q.r;
  places.forEach(([x, y, z, o = [0, 0, 1]], i) => {
    const a = rr(-0.5, 0.5), side = unit(cross([0, 1, 0.01], o)), up = cross(o, side), dir = to(up.map((v) => v * cos(a)), side, sin(a)), s = s0 * rr(0.8, 1.2), t = rr(0.8, 1.14), twig = i % 3 === 2;
    q.card(to([x, y, z], dir, twig ? 0 : -0.7 * s), twig ? to(dir, o, 0.7) : dir, o, s, twig ? TWIGS[i % 4] : 'climber', (p) => unit(to(to(o, [0, 1, 0], 0.35), to(p, [x, y, z], -1), 1.6 / s0 * 0.5)), { bend: twig ? -0.15 : 0.1, tone: twig ? [0.6 * t, 1.1 * t] : [0.95 * t, 0.85 * t], evil: (p) => to([x, y, z], to(p, [x, y, z], -1), i % 4 ? 0.85 : 1.1) });
  });
  return q.geometry();
}
/** Sprig that lies along +z from the origin, one unit long. */
export function sprig(cell = 'twig3') { const q = new Leaves(3); q.card([0, 0, -0.15], [0, 0.18, 1], [0, 1, -0.18], 1.25, cell, (p) => unit([p[0] * 0.6, 1, 0.2]), { bend: 0.12 }); return q.geometry(); }
/** Blades of grass at places [x, y, z, height]. */
export function grass(places) { const q = new Leaves(13), { rr } = q.r; for (const [x, y, z, h] of places) { const a = rr(0, 6.3); q.card([x, y - 0.03, z], [cos(a) * 0.15, 1, sin(a) * 0.15], [sin(a), 0, cos(a)], h * 1.35, 'blades', () => [0, 1, 0.1], { tone: [0.55, 1.1] }); } return q.geometry(); }
/** g for the far version and for low quality, in the near one the leaves that make(size) returns. */
export function instead(g, make) { g.finer = (size) => (fine.cards ? Object.assign(make(size), { plant: true }) : null); return g; }
/** Move both sides of a plant. */
export function moved(g, m) { g.applyMatrix4(m); g.attributes.evilpos?.applyMatrix4(m); return g; }
const flowers = {};
/** Blossom in the unit ball, open upwards. open · cluster · daisies: a shallow cup; tulip · spray: two crossed pictures; sun: a disc, facing +y */
export function bloom(kind = 'open') {
  const copy = () => Object.assign(flowers[kind].clone(), { plant: true }); if (flowers[kind]) return copy();
  const q = new Leaves(9), up = () => [0, 1, 0];
  if (kind === 'tulip' || kind === 'spray') for (const o of [[0, 0, 1], [1, 0, 0]]) q.card([0, -1.1, 0], [0, 1, 0], o, 2.2, kind, (p) => unit([p[0], 0.8, p[2]]), { tone: [0.85, 1.1] });
  else { // four sides around a sunken middle; evil a little more closed
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], k = 1.15, h = kind === 'sun' ? 0.02 : 0.28, close = (p) => [p[0] * 0.8, p[1] + (kind === 'sun' ? 0 : 0.25), p[2] * 0.8];
    for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], p = [[0, kind === 'sun' ? 0.03 : -0.12, 0], [a[0] * k, h, a[1] * k], [b[0] * k, h, b[1] * k]]; q.tri(p, [up(), up(), up()], [0.95, 1.05, 1.05], [[0, 0], a, b].map(([x, y]) => spot(kind, 0.5 + x / 2, 0.5 + y / 2)), [p[0], close(p[1]), close(p[2])]); }
  }
  flowers[kind] = q.geometry(); return copy();
}
const tint = new T.Color();
/** Is this the green of leaves? */
export const isGreen = (c) => { tint.set(c); return tint.g > tint.r * 1.05 && tint.g > tint.b * 1.6; };
/** Leaves or blossom in the place of the plain form g, or null. green: its good colour is that of leaves; flower: a colour of blossoms */
export function plantOf(g, size, green, seed, flower) {
  const r = g.parameters?.radius, S = size.map(abs), big = r ? r * (S[0] + S[1] + S[2]) / 3 : 0;
  if (fine.cards && r && (flower && g.type === 'OctahedronGeometry' && max(...S) * r < 0.17 || g.type === 'TetrahedronGeometry' && !green && r * S[0] < 0.17)) { const k = r < 0.5 ? r * 1.7 : r; return moved(bloom(), new T.Matrix4().makeScale(k, k, k)); }
  if (green && g.type === 'BoxGeometry' && min(g.parameters.width * S[0], g.parameters.height * S[1], g.parameters.depth * S[2]) > 0.22) return hedge(g, size, seed);
  if (!(g.leafy || green)) return null;
  if (/Icosa|Dodeca/.test(g.type) && big > 0.11) return crown(g, size, seed % 7, { canes: big < 0.62 ? 4 : 0 });
  if (fine.cards && g.type === 'OctahedronGeometry' && big > 0.12 && min(...S) > big * 0.5) return tuft(g, size, seed % 7);
  return null;
}
