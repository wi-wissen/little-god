// Civic buildings: tavern, graveyard, prison, nursery, retirement home, university, baths, amphitheatre and the pen of the creature.
// See ../README.md for the contract; walls, roofs and ornaments of the peoples come from ./arch.js.

import * as T from 'three';
import * as Clay from './adobe.js';
import { box, rough } from '../../kit/index.js';
import * as Fine from './fine.js';
import { cyl } from './fine.js';
import { hang } from '../../nature/cloth.js';
import { ball, BLACK, Builder, CANDLE, gem, grid, MURK, needle, PEWTER, RUST, soup, taper, tube } from './arch.js';

const { abs, cos, hypot, max, min, PI, round, sin, sqrt } = Math, Q = PI / 2;

// Colour pairs [good, evil]
const LEAF = ['#7fa844'], DEEP = ['#4f7d42'], IRON = ['#5a4a3c'], WATER = ['#4fb9d6', MURK], FOAM = ['#fff8ea'], STRAW = ['#ecc969'], SAND = ['#f0dcae'], GLOW = [CANDLE, CANDLE];
const TOYS = [['#ff6b5e', '#452621'], ['#ffd046', '#514426'], ['#45aee0', '#28353a'], ['#7ccf4f', '#323a23'], ['#c08be8', '#352d37']], CLOTHS = [['#fff4e0'], ['#ff8a70'], ['#7cc3d8'], ['#ffd873']];

// ---------------------------------------------------------------- helpers

/** Evil form of a whole house: taller and drawn in towards the top. */
const loom = (k, h, pinch = 0.06) => (v) => { if (v.y > 0) { const t = min(1.4, v.y / h); v.x *= 1 - pinch * t; v.z *= 1 - pinch * t; v.y *= k; } };
/** Run fn with some keys of the style table replaced (coloured doors, shutters, fences). */
const dressed = (b, over, fn) => { const old = b.S; b.S = { ...old, ...over }; fn(); b.S = old; };
/** Material and colour of plain walls for forms the kit does not have (vaults, drums). */
const wallOf = (b) => ({ kambara: 'wall', lindra: 'wall', seidin: 'wall', fjell: 'stone', ash: 'stone' })[b.people];

/** Horn, thorn or bough: tube that runs out to a point. */
function horn(points, r, sides = 5, seg = points.length * 2, tip = 0.04) {
  const c = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), g = new T.TubeGeometry(c, seg, r, sides), p = g.attributes.position, m = new T.Vector3();
  for (let i = 0; i < p.count; i++) { const t = Math.floor(i / (sides + 1)) / seg, k = max(tip, 1 - t); c.getPointAt(t, m); p.setXYZ(i, m.x + (p.getX(i) - m.x) * k, m.y + (p.getY(i) - m.y) * k, m.z + (p.getZ(i) - m.z) * k); }
  g.computeVertexNormals();
  return g;
}
const turned = (pts, n = 8) => Fine.turned(pts.map(([x, y]) => new T.Vector2(x, y)), n);
const ring = (r, t, n = 14, sides = 4) => Fine.hoop(r, t, sides, n);

/** Fire bowl on a foot. The flame belongs to [0, h + 0.15, 0]. */
function brazier(b, h = 1.3, r = 0.34) {
  b.add('stone', taper(r * 1.5, 0.16, r * 1.5), 'stone'); b.add('stone', cyl(r * 0.3, r * 0.42, h - 0.2, 6), 'stone', [0, h / 2, 0]);
  b.add('detail', turned([[r * 0.3, h - 0.25], [r, h], [r * 0.85, h], [0, h - 0.06]]), 'gold');
  b.evil(() => { for (let i = 0; i < 4; i++) b.add('detail', cyl(0, 0.05, 0.55, 4), [PEWTER, PEWTER], [cos(i * Q) * r, h + 0.2, sin(i * Q) * r], [sin(i * Q) * 0.3, 0, -cos(i * Q) * 0.3]); }, [0, h, 0]);
}
/** Cypress with pleated foliage. In evil a black twisted needle. */
function cypress(b, h = 5, r = 0.75) {
  const lean = b.r.rr(-0.15, 0.15), off = b.r.rr(0, 6);
  b.add('detail', cyl(0.1, 0.14, 0.7, 5), 'wood', [0, 0.35, 0]);
  b.add('detail', Fine.fine.on ? Fine.plume((v) => [lean * v * v, 0.35 + v * (h - 0.35), 0, r * (v > 0.999 ? 0 : sin(min(1, v * 0.86 + 0.12) * PI) ** 0.75)], 90, round(off * 9)) : grid(12, 5, (u, v) => { const a = u * 2 * PI, k = sin(min(1, v * 0.86 + 0.12) * PI) ** 0.75 * (v > 0.999 ? 0 : 1) * (round(u * 12) % 2 ? 0.78 : 1), R = r * k; return [cos(a + off) * R + lean * v * v, 0.35 + v * (h - 0.35), -sin(a + off) * R]; }), DEEP, undefined, undefined, 1, { jitter: 0.1, evil: (v) => { const t = v.y / h, c = cos(t * 2.6), s = sin(t * 2.6), x = v.x * 0.52, z = v.z * 0.52; v.set(x * c - z * s, v.y * 1.3, x * s + z * c); } });
}
/** Lumpy ball of leaves with soft shading. */
function clump(seed) { const g = rough(new T.IcosahedronGeometry(1, 1), 0.13, seed); g.leafy = true; g.setAttribute('normal', g.attributes.position.clone()); return g; }
/** Broad tree. In evil a bare black crown that reaches up. */
function tree(b, h = 4.5, w = 2.2, blossom = false) {
  const { rr, pick } = b.r;
  b.add('detail', horn([[0, 0, 0], [0.15, h * 0.2, 0.06], [-0.1, h * 0.42, 0], [0.08, h * 0.66, 0.05]], 0.26, 6, 6, 0.45), 'wood', undefined, undefined, 1, { grain: true });
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + rr(-0.2, 0.2); b.add('detail', horn([[0, h * 0.38, 0], [cos(a) * w * 0.45, h * 0.56, sin(a) * w * 0.45], [cos(a) * w * 0.85, h * rr(0.64, 0.74), sin(a) * w * 0.85]], 0.13, 4, 4), 'wood', undefined, undefined, 1, { grain: true, evil: (v) => { const t = max(0, v.y / h - 0.4); v.y += t * h * 1.5; v.x *= 1 - t * 0.7; v.z *= 1 - t * 0.7; } }); }
  b.good(() => {
    for (let i = 0; i < 9; i++) { const a = i * 0.9, k = i < 6 ? 1 : 0.35; b.add('detail', clump(i + 1), blossom ? ['#ffc3d2', '#ffd6de', '#f7aec2'][i % 3] : [LEAF[0], '#8fb84c', '#6f9a3e'][i % 3], [cos(a) * w * 0.62 * k, h * (i < 6 ? 0.68 + 0.05 * (i % 2) : 0.84), sin(a) * w * 0.62 * k], [i, i, 0], [w * 0.46, h * 0.15, w * 0.46], { jitter: 0.05 }); }
    for (let i = 0; i < 10; i++) { const a = rr(0, 6.3), k = rr(0.5, 1); b.add('detail', gem(), pick(b.S.flowers), [cos(a) * w * k, h * rr(0.58, 0.72), sin(a) * w * k], [a, a, 0], 0.09); }
  }, [0, h * 0.6, 0]);
}
/** Tufts of grass and flowers inside w × d. */
function meadow(b, w, d, n = 24, flowers = 8) {
  const { rr, pick } = b.r, t = []; for (let i = 0; i < n; i++) { const x = rr(-w, w) / 2, z = rr(-d, d) / 2, l = rr(0.2, 0.42), a = rr(0, 6.3); t.push([[x - 0.06, 0, z], [x + 0.06, 0, z], [x + 0.14 * cos(a), l, z + 0.14 * sin(a)]]); }
  b.add('detail', Fine.instead(soup(t), () => Fine.grass(t.map(([p, , q]) => [(p[0] + 0.06), 0, p[2], q[1] * 1.15]))), LEAF); b.good(() => { for (let i = 0; i < flowers; i++) { const q = t[i % n][2]; b.add('detail', gem(), pick(b.S.flowers), q, [i, i, 0], 0.085); } });
}
/** Little bird looking to +z: a dove that turns into a crow. */
function bird(b, c = ['#fffaf0']) {
  b.add('detail', ball(6), c, [0, 0.12, 0], [0.3, 0, 0], [0.09, 0.09, 0.17]); b.add('detail', ball(5), c, [0, 0.25, 0.12], undefined, 0.07); b.add('detail', cyl(0, 0.025, 0.1, 3), ['#f0a040'], [0, 0.24, 0.21], [Q, 0, 0]);
  b.add('detail', soup([[[-0.06, 0.14, -0.1], [0.06, 0.14, -0.1], [0, 0.07, -0.34]]]), c);
}
function duck(b) { b.add('detail', ball(6), ['#fffaf0'], [0, 0.06, 0], undefined, [0.13, 0.11, 0.2]); b.add('detail', ball(5), ['#fffaf0'], [0, 0.24, 0.15], undefined, 0.085); b.add('detail', cyl(0, 0.035, 0.12, 4), ['#f59a2f'], [0, 0.23, 0.27], [Q, 0, 0]); }
function table(b, r = 0.6, h = 0.78) { b.add('detail', cyl(r, r, 0.08, 10), 'wood', [0, h - 0.04, 0], undefined, 1, { grain: true }); b.add('detail', cyl(0.08, 0.1, h - 0.1, 5), 'wood', [0, h / 2, 0]); b.wood(r * 1.1, 0.07, 0.12, [0, 0.04, 0]); b.wood(0.12, 0.07, r * 1.1, [0, 0.04, 0]); }
function stool(b, h = 0.46) { b.add('detail', cyl(0.21, 0.19, 0.07, 7), 'trim', [0, h - 0.035, 0]); for (let i = 0; i < 3; i++) b.beam([cos(i * 2.1) * 0.19, 0, sin(i * 2.1) * 0.19], [cos(i * 2.1) * 0.1, h - 0.05, sin(i * 2.1) * 0.1], 0.05); }
function mug(b, x, y, z) {
  const clay = ['#c98f4e'], fine = Fine.fine.on; // near: rim, handle and foam that runs over
  b.add('detail', fine ? turned([[0.062, -0.08], [0.076, -0.07], [0.079, 0.078], [0.068, 0.08]], 8) : cyl(0.07, 0.075, 0.16, 6), clay, [x, y + 0.08, z]); b.add('detail', fine ? ball(8) : gem(), FOAM, [x, y + 0.165, z], undefined, fine ? [0.07, 0.035, 0.07] : [0.075, 0.04, 0.075], { glow: 0.12 });
  if (fine) b.quiet(({ rr }) => { const a = rr(0, 6.3); b.at([x, y, z], a, () => { b.add('detail', Fine.hoop(0.044, 0.011, 3, 5, 3.5), clay, [0.07, 0.083, 0], [0, 0, -1.75], [1, 1.15, 1]); for (let i = 0; i < 2; i++) { const q = 2 + i * 1.5, r = i ? 0.03 : 0.062; b.add('detail', i ? ball(6) : ball(5), FOAM, [cos(q) * r, 0.175 + (i ? 0.018 : -0.012), sin(q) * r], undefined, i ? 0.04 : [0.024, 0.036, 0.024], { glow: 0.12 }); } }); });
}
/** Bottle on y, h high. */
const bottle = (b, h, c, p, o) => b.add('detail', Fine.fine.on ? turned([[0.055, -0.5], [0.066, -0.47], [0.066, -0.02], [0.05, 0.14], [0.024, 0.26], [0.022, 0.42], [0.03, 0.44], [0.03, 0.5], [0.0, 0.5]].map(([r, y]) => [r, y * h]), 9) : cyl(0.05, 0.07, h, 5), c, p, undefined, 1, o);
function books(b, n = 4) { const C = [['#c2503c'], ['#3f8f6b'], ['#e0a93c'], ['#3f78ad']]; for (let i = 0; i < n; i++) b.at([0, i * 0.13, 0], b.r.rr(-0.5, 0.5), () => { b.add('detail', box(0.5, 0.12, 0.36), C[i % 4], [0, 0.06, 0]); b.add('detail', box(0.47, 0.08, 0.37), ['#fff6e0'], [0.03, 0.06, 0]); }); }
/** Straight flag on a pole, seen on both sides. */
function flag(b, h = 2, c = 'accent', w = 0.9) { b.add('detail', cyl(0.03, 0.045, h, 5), IRON, [0, h / 2, 0]); hang(b, 24, () => b.add('detail', grid(4, 1, (u, v) => [u * w, h - 0.08 - v * 0.55 * (1 - u * 0.55) - 0.1 * u * (1 - v), 0.09 * sin(u * 6)]), c, undefined, undefined, 1, { evil: (v) => { v.x *= 1.5; } }), true); b.add('detail', gem(), 'gold', [0, h + 0.06, 0], undefined, [0.07, 0.1, 0.07]); }
/** Round window, origin in its middle. In evil a tall pointed eye. */
function roundWindow(b, r = 0.8, c = 'trim', bars = 4) {
  b.at([0, 0, b.people === 'fjell' ? 0.08 : 0], 0, () => {
    b.add('detail', Fine.disc(r, 16), 'pane', [0, 0, 0.04], undefined, 1, { glow: 1 }); b.add('detail', ring(r, r * 0.13, 16, 5), c, [0, 0, 0.05]);
    for (let i = 0; i < bars / 2; i++) b.wood(r * 2, 0.06, 0.05, [0, 0, 0.07], [0, 0, i / bars * 2 * PI]);
  }, { evil: (v) => { v.x *= 0.72; v.y *= 1.12 + 0.5 * max(0, 1 - abs(v.x) / r * 1.4); } });
}
/** Small barred opening, origin in the middle of the sill. */
function barred(b, w = 0.9, h = 0.8) {
  b.leaf(w, h, 0, 'pane', 0.03, { glow: 0.8, grain: false }); b.surround(w, h, 0, 0.18, 0.2, 'stone', 'stone', 0.25); b.add('stone', box(w + 0.5, 0.14, 0.34), 'trim', [0, -0.07, 0.12]);
  for (let i = 0; i < 4; i++) b.add('detail', cyl(0.032, 0.032, h, 4), IRON, [(i - 1.5) * w * 0.25, h / 2, 0.12]); b.add('detail', box(w, 0.05, 0.05), IRON, [0, h * 0.55, 0.12]);
}
/** Dome on y = 0. open: width of a slit in radians, the slit faces +z. In evil it grows into a point. */
function dome(b, r, h, { n = 20, open = 0, stretch = 1.35, ribs = 8 } = {}) {
  const pt = (a, v, k = 1) => [sin(a) * r * k * cos(v * Q), h * k * sin(v * Q), cos(a) * r * k * cos(v * Q)], evil = (v) => { const t = max(0, v.y / h); v.y *= 1 + (stretch - 1) * t + 0.35 * t ** 6; const k = 1 + 0.07 * sin(t * PI) - 0.1 * t; v.x *= k; v.z *= k; };
  b.at([0, 0, 0], 0, () => {
    b.add('roof', grid(n, 6, (u, v) => { const a = open / 2 + u * (2 * PI - open), q = pt(a, v); return [...q, u * 2 * PI * r * 0.8, v * r * 1.5]; }), 'roof', undefined, undefined, 1, { uv: true, jitter: 0 });
    for (let i = 0; i < ribs; i++) { const a = open / 2 + i / (open ? ribs - 1 : ribs) * (2 * PI - open); b.add('detail', grid(1, 5, (u, v) => pt(a + (u - 0.5) * 0.2 * (1.05 - v * 0.6) / max(0.2, cos(v * Q * 0.9)) * 0.45, v * 0.96, 1.012)), 'ridge', undefined, undefined, 1, { jitter: 0.02 }); }
    b.add('stone', Fine.drum(r * 1.05, r * 1.08, 0.24, n, 1, true), 'trim', [0, 0.02, 0]);
  }, { evil });
}
/** Barrel vault over w × l, axis along z, springing on y = 0, with closed ends. */
function vault(b, w, l, rise, { over = 0.3, n = Fine.fine.on ? 18 : 10 } = {}) {
  const c = b.people === 'ash' ? 0.75 : 1, arc = (u, W, R) => { const a = (1 - u) * PI; return [cos(a) * W / 2, R * sin(a) ** c]; }, L = l + over * 2, W = w + 0.12;
  b.at([0, 0, 0], 0, () => {
    b.add('roof', grid(n, 3, (u, v) => { const [x, y] = arc(u, W, rise); return [x, y, (0.5 - v) * L, v * L, u * PI * W / 2]; }), 'roof', undefined, undefined, 1, { uv: true, jitter: 0.02 });
    b.add('detail', grid(n, 1, (u, v) => { const [x, y] = arc(u, W - 0.24, rise - 0.12); return [x, y, (v - 0.5) * L]; }), 'wood', undefined, undefined, 1, { grain: true });
    for (const s of [-1, 1]) {
      b.add(wallOf(b), grid(n, 1, (u, v) => { const [x, y] = arc(u, w - 0.08, rise - 0.06); return [x, y * v, s * (l / 2 - 0.02)]; }, s < 0), 'wall');
      b.add('detail', grid(n, 1, (u, v) => { const [x, y] = v ? arc(u, W + 0.1, rise + 0.08) : arc(u, W - 0.36, rise - 0.2); return [x, y, s * (L / 2 + 0.02)]; }), 'trim');
      b.add('detail', grid(n, 1, (u, v) => { const [x, y] = arc(u, W + 0.1, rise + 0.08); return [x, y, s * (L / 2 + 0.02 - v * 0.22)]; }), 'trim');
    }
  }, { evil: (v) => { if (v.y > 0) v.y *= 1 + 0.95 * max(0, 1 - abs(v.x) / (w / 2)); } });
}

// ---------------------------------------------------------------- tavern

/** Slate with the dishes of the day: fish, bread, mug. In evil a price list of crowns. */
function chalkboard(b) {
  b.at([0, 0, 0], [-0.16, 0, 0], () => {
    b.wood(0.62, 0.95, 0.04, [0, 0.5, 0], undefined, 'wood'); b.add('detail', box(0.52, 0.74, 0.02), ['#2d332f'], [0, 0.56, 0.02]);
    const chalk = ['#f6f1e2'], line = (pts, k = 0.008) => b.add('detail', tube(pts.map(([x, y]) => [x, y, 0.036]), k, 3), chalk);
    b.good(() => { line([[-0.2, 0.8], [-0.1, 0.86], [0.02, 0.8], [0.12, 0.86], [0.12, 0.74], [0.02, 0.8], [-0.1, 0.74], [-0.2, 0.8]]); line([[-0.18, 0.56], [-0.12, 0.64], [0.04, 0.64], [0.1, 0.56], [-0.18, 0.56]]); line([[-0.15, 0.44], [-0.15, 0.28], [0, 0.28], [0, 0.44], [-0.15, 0.44]]); line([[0, 0.41], [0.08, 0.38], [0.07, 0.31], [0, 0.31]]); }, [0, 0.5, 0.03]);
    b.evil(() => { for (const y of [0.76, 0.56, 0.36]) { line([[-0.18, y - 0.05], [-0.2, y + 0.06], [-0.13, y], [-0.09, y + 0.07], [-0.05, y], [0.02, y + 0.06], [0, y - 0.05], [-0.18, y - 0.05]]); for (let i = 0; i < 3; i++) line([[0.08 + i * 0.05, y - 0.04], [0.08 + i * 0.05, y + 0.05]]); } }, [0, 0.5, 0.03]);
  });
  b.at([0, 0, -0.3], [0.2, 0, 0], () => b.wood(0.5, 0.9, 0.03, [0, 0.45, 0]));
}
/** On the table: board with a cut loaf, crumbs, cheese and a candle that has run. In evil a chess game nobody else may win. */
function supper(b, y) {
  b.add('detail', cyl(0.035, 0.05, 0.12, Fine.fine.on ? 14 : 6), ['#fbf0d2'], [-0.02, y + 0.06, 0.24]); for (const [x, z, h] of [[0.03, 0.02, 0.08], [-0.035, 0.015, 0.05]]) b.add('detail', cyl(0.012, 0.022, h, Fine.fine.on ? 9 : 4), ['#fbf0d2'], [-0.02 + x, y + h / 2, 0.24 + z]); b.add('detail', gem(), ['#ffcf6a', CANDLE], [-0.02, y + 0.155, 0.24], undefined, [0.014, 0.035, 0.014], { glow: 1.4 });
  b.good(() => {
    b.wood(0.34, 0.025, 0.2, [0.27, y + 0.012, -0.12], [0, 0.4, 0], 'trim'); b.add('detail', ball(8), '#b9722f', [0.23, y + 0.06, -0.1], [0, 0.4, 0], [0.1, 0.06, 0.065]); b.add('detail', cyl(0.058, 0.058, 0.02, 9), '#f4deb0', [0.36, y + 0.035, -0.17], [0.15, 0, 0.1]); b.add('detail', Fine.drum(0.07, 0.07, 0.05, 6, 1, false, 0, 1.1), '#f5c542', [0.26, y + 0.05, -0.25]);
    for (let i = 0; i < 5; i++) b.add('detail', gem(), '#d9a45c', [0.32 + 0.05 * cos(i * 2.4), y + 0.03, -0.1 + 0.05 * sin(i * 2.4)], undefined, 0.008);
  }, [0.25, y, -0.1]);
  b.evil(() => { b.add('detail', box(0.34, 0.03, 0.34), [BLACK, BLACK], [0.26, y + 0.015, -0.1], [0, 0.3, 0]); for (let i = 0; i < 6; i++) b.add('detail', cyl(0.004, 0.018, i === 5 ? 0.13 : 0.08, 5), i % 2 ? ['#b5a88f', '#b5a88f'] : [PEWTER, PEWTER], [0.16 + (i % 3) * 0.1, y + 0.07, -0.2 + (i > 2 ? 0.18 : 0)]); b.add('detail', cyl(0.018, 0.012, 0.05, 5), [PEWTER, PEWTER], [0.42, y + 0.05, 0.06], [0, 0, Q]); }, [0.25, y, -0.1]);
}
/** Forgotten straw hat with a red ribbon. In evil a top hat, brushed. */
function hat(b) { b.add('detail', cyl(0.2, 0.2, 0.015, 12), ['#e6c46c'], [0, 0.01, 0]); b.add('detail', cyl(0.085, 0.11, 0.1, 10), ['#e6c46c'], [0, 0.06, 0], undefined, 1, { evil: (v) => { v.y = v.y * 2.2 + 0.05; } }); b.add('detail', Fine.drum(0.107, 0.114, 0.03, 10, 1, true), ['#cf3f35'], [0, 0.03, 0]); }

/** Crooked inn. The bar is a giant wine cask lying beside the house. */
function tavern(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.09 }), S = b.S, spots = [];
  b.at([-1.9, 0, -1.9], 0.02, () => {
    b.body(5.6, 2.6, 4.8, { bands: false });
    b.at([-0.7, 0, 2.42], 0, () => b.door({ w: 1.25, h: 1.95 }));
    b.at([1.45, 0.85, 2.42], 0, () => b.window({ w: 1.2, h: 1.1, shutters: false }));
    b.at([-2.2, 1, 2.42], 0, () => b.window({ w: 0.6, h: 0.9, shutters: false }));
    b.at([0, 2.6, 0], [0.015, -0.05, 0.05], () => { // upper floor: too big, and it leans
      for (let i = 0; i < 6; i++) b.beam([-2.8 + i * 1.12, -0.06, 2], [-2.8 + i * 1.12, -0.06, 2.95], 0.22);
      b.wood(6.35, 0.2, 0.2, [0, 0.02, 2.74], undefined, 'trim');
      b.body(6.2, 2.2, 5.4, { plinth: 0 });
      for (const x of [-1.75, 0.1, 1.95]) b.at([x, 0.72, 2.72], 0, () => b.window({ w: 0.75, h: 0.95, box: x !== 0.1 }));
      b.at([3.1, 0.7, 0.8], Q, () => b.window({ w: 0.75, h: 0.95 }));
      b.at([0, 2.2, 0], [0, 0, 0.02], () => {
        const h = 5.4 * S.pitch * (people === 'ash' ? 1 : 1.35);
        b.roof(6.2, 5.4, { h, stretch: S.stretch * 0.85 });
        if (people === 'kambara') b.at([0.3, 0.27, 0.32], 0, () => Clay.sail(b, 3.9, 3.1, 2.45, 'gold'));
        else if (people !== 'ash') b.at([0, 0, 0], 0, () => b.at([1.1, h * 0.36, 1.75], [0, 0, -0.06], () => { b.body(1.3, 1, 1.4, { plinth: 0, bands: false }); b.at([0, 0.25, 0.71], 0, () => b.window({ w: 0.6, h: 0.6, shutters: false })); b.at([0, 1, 0], Q, () => b.roof(1.5, 1.3, { h: 0.6, rich: false, over: 0.2, spikes: false })); }), { evil: b.roofEvil(5.4, h, S.stretch * 0.85) });
      });
    });
    b.at([0.9, 0, -2.42], PI, () => b.door({ w: 1, h: 1.8 })); b.at([-1.2, 0.9, -2.42], PI, () => b.window({ w: 0.8, h: 0.9 })); for (const x of [-1.6, 1.4]) b.at([x, 3.3, -2.72], PI, () => b.window({ w: 0.75, h: 0.95 })); b.at([-0.4, 0, -2.8], 0.3, () => b.barrel(1)); b.at([-1.2, 0, -2.85], 0, () => b.crate(0.6));
    b.at([-3.2, 0, -0.5], [0, 0, 0.05], () => { b.stoneBox(1.3, 2.2, 1.7, [0, 0, 0], 'stone', 0.7); b.stoneBox(0.9, 5.6, 1.05, [0.1, 1.6, 0], 'stone', 0.82); b.at([0.1, 7.1, 0], [0, 0.2, -0.1], () => b.chimney(0.7, 0.72)); });
    b.at([-2.85, 0, 1.9], 0.3, () => b.good(() => b.at([0, 0, 0.4], 0, () => b.vine(1.2, 2.5, { n: 44 }))));
  }, { evil: loom(1.18, 7, 0.05) });

  b.at([2.95, 1.78, -1.5], [0, 0.03, 0.03], () => { // the cask
    const R = 1.7;
    b.add('detail', turned([[0, -2.2], [1.42, -2.2], [1.62, -1.2], [R, 0], [1.62, 1.2], [1.42, 2.2], [1.32, 2.2], [1.32, 2.06], [0, 2.06]], 18), 'wood', undefined, [Q, 0, 0], 1, { grain: true });
    for (const z of [-1.95, -0.95, 0.95, 1.95]) b.add('detail', Fine.drum(abs(z) > 1.5 ? 1.52 : 1.68, abs(z) > 1.5 ? 1.52 : 1.68, 0.2, 18, 1, true), ['#6a5a4c'], [0, 0, z], [Q, 0, 0]);
    for (let i = -3; i <= 3; i++) b.wood(0.03, 2 * sqrt(1.3 ** 2 - (i * 0.36) ** 2), 0.03, [i * 0.36, 0, 2.07], undefined, IRON);
    b.at([0, -0.32, 2.09], 0, () => { b.leaf(1.7, 0.85, 0.2, 'pane', 0.03, { glow: 1, grain: false }); b.surround(1.7, 0.85, 0.2, 0.1, 0.12, 'trim', 'detail', 0.3); b.wood(2.3, 0.09, 0.55, [0, -0.02, 0.26], undefined, 'trim'); for (const x of [-0.8, 0.8]) b.beam([x, -0.5, 0.02], [x, -0.06, 0.42], 0.08); for (const [x, z] of [[-0.75, 0.3], [-0.5, 0.36], [0.6, 0.3]]) mug(b, x, 0.02, z); b.at([0, 1.24, 0], 0, () => b.awning(2.3, 0.95, { drop: 0.32 })); });
    b.beam([0.45, -0.95, 2], [0.45, -0.95, 2.42], 0.13, 'gold'); b.beam([0.45, -0.78, 2.3], [0.45, -1.16, 2.38], 0.07, 'gold');
    for (const z of [-1.4, 1.2]) for (const s of [-1, 1]) b.add('detail', taper(0.8, 0.95, 0.4, 0.5, 1), 'wood', [s * 1.05, -1.78, z], undefined, 1, { grain: true });
    b.at([0.1, 1.66, 0.35], 1.1, () => b.cat());
    b.spikes(0.1, 1.6, 0.7, 0); b.evil(() => { for (const z of [-1.95, -0.95, 0.95, 1.95]) b.add('detail', cyl(0, 0.09, 0.9, 4), [PEWTER, PEWTER], [0, 1.9, z]); }, [0, 1.4, 0]);
  }, { evil: (v) => { v.y = (v.y + 1.78) * 1.14 - 1.78; } });

  // terrace
  const W = b.wobble; b.wobble = 0.02;
  b.add('stone', taper(10.7, 0.2, 4.1, 0.985), 'stone', [0, 0, 2.95]); b.at([-2.55, 0, 5], PI, () => b.stoneBox(2, 0.1, 0.5, [0, 0, 0]));
  b.wobble = W;
  for (const [x, z, k] of [[0.35, 3.2, 0], [3.55, 3.05, 1], [-4.2, 3.2, 0]]) b.at([x, 0.2, z], 0, () => {
    if (k) b.barrel(1); else { table(b, 0.62); supper(b, 0.78); } const y = k ? 0.8 : 0.78;
    mug(b, 0.12, y, 0.1); mug(b, -0.2, y, -0.05); bottle(b, 0.24, ['#2f6b52'], [0.05, y + 0.12, -0.16], { glow: 0.1 });
    for (let i = 0; i < 3; i++) { const a = 0.6 + i * 2.1, X = sin(a) * 1.02, Z = cos(a) * 1.02; b.at([X, 0, Z], a, () => stool(b)); spots.push([x + X, 0.66, z + Z, a + PI]); }
  });
  b.at([-4.75, 0, 0.35], 0, () => { b.at([0, 0, 0], 0.4, () => b.barrel(1.1)); b.at([0.05, 0, -0.85], 0, () => b.barrel(1.1)); b.at([0, 0.88, -0.4], 1, () => b.barrel(0.9)); });
  b.at([1.6, 0.2, 1.15], 0.2, () => b.crate(0.5));
  b.at([-0.75, 0.2, 1.35], 0.35, () => chalkboard(b)); b.at([-3.05, 0.2, 4.1], 0.5, () => hat(b));
  b.good(() => { for (let i = 0; i < 4; i++) b.at([-1.55 + i * 0.17, 2.5, 1.0], [PI, i, 0.08], () => { for (let j = 0; j < 3; j++) b.add('detail', cyl(0, 0.035, 0.24, 4), i % 2 ? '#7d9a48' : '#a08ac0', [(j - 1) * 0.02, 0.12, 0], [0, 0, (j - 1) * 0.25]); }); }, [-1.3, 2.5, 1]); // herbs drying under the upper floor
  b.add('detail', gem(), WATER, [3.42, 0.62, 0.98], undefined, [0.018, 0.035, 0.018], { glow: 0.3 }); b.add('detail', cyl(0.16, 0.16, 0.01, 9), WATER, [3.42, 0.21, 1.0]); // the tap drips
  // sign post and strings of lamps
  b.at([4.95, 0, 4.55], 0, () => {
    b.stoneBox(0.5, 0.4, 0.5); b.beam([0, 0, 0], [0.08, 4.2, 0], 0.18); b.beam([0.15, 3.85, 0], [-1.65, 3.95, 0], 0.14); b.beam([0.05, 3, 0], [-0.75, 3.88, 0], 0.09);
    b.at([-0.95, 3.8, 0], [0, 0, 0.05], () => {
      for (const x of [-0.4, 0.4]) b.beam([x, 0.08, 0], [x, -0.2, 0], 0.03, IRON);
      b.add('detail', box(1.25, 1.15, 0.1), 'accent', [0, -0.76, 0], undefined, 1, { evil: (v) => { if (v.y < 0) v.x *= 0.2; v.y *= 1.25; } });
      for (const s of [-1, 1]) b.at([0, -0.78, s * 0.07], 0, () => { b.add('detail', cyl(0.24, 0.27, 0.52, 7), 'gold', [-0.05, -0.04, 0], undefined, [1, 1, 0.3], { glow: 0.15 }); b.add('detail', ring(0.15, 0.04, 8, 4), 'gold', [0.24, -0.02, 0]); for (const x of [-0.2, 0, 0.12]) b.add('detail', gem(), FOAM, [x - 0.02, 0.27, 0], undefined, [0.14, 0.11, 0.08], { glow: 0.3 }); });
    });
  });
  b.at([-5.05, 0, 4.55], 0, () => { b.stoneBox(0.4, 0.3, 0.4); b.beam([0, 0, 0], [-0.05, 3.3, 0], 0.14); });
  const L1 = [[-4.3, 4.5, 0.95], [-5.08, 3.25, 4.55]], L2 = [[-5.08, 3.25, 4.55], [5, 3.55, 4.55]], L3 = [[1.1, 4.4, 0.9], [5, 3.7, 4.5]];
  for (const [p, q, sag, n] of [[...L1, 0.35, 2], [...L2, 0.65, 4], [...L3, 0.45, 2]]) { b.rope(p, q, sag, 0.02, undefined, 8); for (let i = 1; i <= n; i++) { const t = i / (n + 1); b.at([0, 1, 2].map((e) => p[e] + (q[e] - p[e]) * t - (e === 1 ? sag * 4 * t * (1 - t) : 0)), 0, () => b.lantern(0.9)); } }
  b.good(() => { b.garland([-5, 3.05, 4.55], [0, 2.75, 4.6], 0.35); b.garland([0, 2.75, 4.6], [4.95, 3.3, 4.55], 0.35); }, [0, 3, 4.55]);
  b.at([-5, 0.2, 1.55], 0, () => b.pot({ tree: 1.5 })); b.at([5, 0.2, 1.4], 0, () => b.pot({ tree: 1.5 }));
  b.evil(() => { b.at([5.1, 0, -3.4], 0, () => b.thorns(0.5, 1.7, 4)); b.at([-5.2, 0, -3], 0, () => b.thorns(0.5, 1.9, 4)); });
  spots.push([2.95, 0.2, 1.75, PI], [-2.6, 0.2, 1.4, 0.3]);
  return b.build({ size: [11, 10], door: [-2.55, 5.2], fires: [], smoke: [[-5.35, 8.2, -2.4]], spots });
}

// ---------------------------------------------------------------- graveyard

/** One of four kinds of gravestones: round slab, stele with a gable, needle, urn on a block. */
function gravestone(b, kind, tilt) {
  const c = kind % 2 ? 'trim' : 'stone', o = { evil: (v) => { if (v.y > 0) { v.x += v.y * tilt; v.y *= 1.4; v.x *= 0.9; } } };
  b.at([0, 0, 0], 0, () => {
    b.add('stone', box(0.95, 0.14, 0.5), 'stone', [0, 0.07, 0]);
    if (kind === 0) { b.add('stone', box(0.7, 0.7, 0.17), 'trim', [0, 0.45, 0]); b.add('stone', cyl(0.35, 0.35, 0.17, 12), 'trim', [0, 0.8, 0], [Q, 0, 0], 1, { evil: (v) => { if (v.z < 0) v.z *= 1.7; } }); b.add('detail', ring(0.16, 0.03, 8, 4), 'gold', [0, 0.78, 0.09]); }
    else if (kind === 1) { b.add('stone', taper(0.66, 1.05, 0.22, 0.88), c, [0, 0.12, 0]); b.add('stone', Fine.drum(0.42, 0.42, 0.28, 3, 1), 'stone', [0, 1.3, 0], [Q, 0, 0], [1, 1, 0.55]); b.wood(0.36, 0.05, 0.02, [0, 0.85, 0.11], undefined, 'gold'); b.wood(0.36, 0.05, 0.02, [0, 0.7, 0.115], undefined, 'gold'); }
    else if (kind === 2) { b.add('stone', taper(0.5, 0.3, 0.42), 'stone', [0, 0.12, 0]); b.add('stone', taper(0.32, 1.25, 0.3, 0.6), 'trim', [0, 0.4, 0]); b.add('stone', cyl(0, 0.14, 0.22, 4), 'trim', [0, 1.75, 0], [0, PI / 4, 0]); }
    else { b.add('stone', taper(0.55, 0.65, 0.45, 0.9), 'stone', [0, 0.1, 0]); b.add('stone', turned([[0.08, 0], [0.12, 0.06], [0.24, 0.3], [0.2, 0.42], [0.26, 0.48], [0, 0.6]], 8), 'trim', [0, 0.75, 0]); }
  }, o);
}
/** Walled garden of rest with a small chapel. */
function graveyard(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.05 }), S = b.S, { rr } = rnd, spots = [], H = 0.95;
  // wall with a wavy top line and a coping; iron grows out of it in evil
  const run = (x0, z0, x1, z1) => {
    const l = hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), n = round(l / 2.2);
    b.at([x0, 0, z0], a, () => {
      for (let i = 0; i < n; i++) { const w = l / n, h = H + rr(-0.05, 0.05); b.add('stone', taper(w + 0.03, h, 0.42, 1, 0.85), 'stone', [(i + 0.5) * w, 0, 0]); b.add('stone', box(w + 0.05, 0.14, 0.56), i % 2 ? 'trim' : 'second', [(i + 0.5) * w, h + 0.05, 0], [0, 0, rr(-0.015, 0.015)]); }
      b.evil(() => { const m = round(l / 0.62); for (let i = 1; i < m; i++) { const x = i / m * l, h = i % 4 ? rr(0.85, 1.1) : 1.65, t = rr(-0.1, 0.1); b.add('detail', cyl(0, 0.045, h, 3), [PEWTER, RUST], [x, H + h / 2, 0], [rr(-0.08, 0.08), 0, t]); } for (const y of [0.35, 0.72]) b.add('detail', tube([[0.1, H + y, 0], [l * 0.3, H + y - 0.1, 0.03], [l * 0.65, H + y + 0.08, 0], [l - 0.1, H + y - 0.04, 0]], 0.022, 3), [PEWTER, RUST]); }, [l / 2, H, 0]);
    });
  };
  run(-6.7, 5.7, -1.35, 5.7); run(1.35, 5.7, 6.7, 5.7); run(-6.7, -5.7, 6.7, -5.7); run(-6.7, -5.7, -6.7, 5.7); run(6.7, -5.7, 6.7, 5.7);
  for (const [x, z] of [[-6.7, 5.7], [6.7, 5.7], [-6.7, -5.7], [6.7, -5.7]]) b.at([x, 0, z], 0, () => { b.stoneBox(0.75, 1.45, 0.75, [0, 0, 0], 'stone', 0.92); b.add('stone', cyl(0, 0.56, 0.45, 4), 'trim', [0, 1.67, 0], [0, PI / 4, 0], 1, { evil: (v) => { if (v.y > 0) v.y *= 5; } }); });
  // gate with a small roof
  b.at([0, 0, 5.7], 0, () => {
    for (const s of [-1, 1]) { b.stoneBox(0.62, 2.25, 0.8, [s * 1.35, 0, 0], 'stone', 0.92); b.at([s * 1.35, 1.7, 0.42], 0, () => b.at([0, 0, 0.12], 0, () => b.lantern(1.1))); }
    b.wood(3.4, 0.2, 0.7, [0, 2.32, 0], undefined, 'wood'); b.at([0, 2.42, 0], 0, () => b.roof(3.1, 1.2, { h: 0.62, over: 0.28, rich: false, stretch: S.stretch * 0.8 }));
    for (const s of [-1, 1]) b.at([s * 1.02, 0, 0], s * -1.15, () => { for (let i = 0; i < 6; i++) b.add('detail', cyl(0.02, 0.028, 1.5, 4), IRON, [-s * (0.1 + i * 0.17), 0.85 + 0.05 * i, 0]); for (const y of [0.25, 1.3]) b.wood(0.95, 0.06, 0.05, [-s * 0.5, y, 0], undefined, IRON); });
  }, { evil: loom(1.2, 3.5, 0) });
  // chapel at the back
  b.at([-0.2, 0, -3.05], 0, () => {
    b.stoneBox(5, 0.28, 4.9, [0, 0, 0.1]);
    b.at([0, 0.28, 0], 0, () => {
      b.body(3.7, 3, 3.9, { plinth: 0.4 }); b.quoins(3.7, 3, 3.9, 0.4);
      b.at([0, 0, 1.96], 0, () => { b.door({ w: 1.15, h: 1.9, rise: 0.5, step: false }); b.at([0, 2.62, 0], 0, () => roundWindow(b, 0.3, 'trim', 4)); for (const s of [-1, 1]) b.at([s * 1.25, 1.95, 0], 0, () => b.wallLamp()); });
      for (const s of [-1, 1]) for (const z of [-0.95, 0.75]) b.at([s * 1.86, 0.95, z], s * Q, () => b.window({ w: 0.5, h: 1.15, rise: 0.25, shutters: false }));
      b.at([0, 3, 0], Q, () => { const h = 3.7 * max(0.62, S.pitch); b.roof(3.9, 3.7, { h, stretch: S.stretch * 0.95 }); });
      if (people === 'kambara') b.at([0, 5.89, 1.2], 0, () => Clay.seal(b, 0.57));
      const top = people === 'kambara' ? 3.82 : 3 + 3.7 * max(0.62, S.pitch) * 1.05; // bell cote
      b.at([0, top - (people === 'ash' ? 0 : 0.55), people === 'ash' ? 0 : 1.2], 0, () => { for (const s of [-1, 1]) b.stoneBox(0.26, 1.35, 0.55, [s * 0.5, 0, 0], 'trim', 1); b.at([0, 1.35, 0], Q, () => b.roof(0.8, 1.2, { h: 0.55, over: 0.14, rich: false, stretch: 2.4 })); b.beam([-0.45, 1.2, 0], [0.45, 1.2, 0], 0.08); b.add('detail', turned([[0, 0.5], [0.1, 0.46], [0.16, 0.2], [0.27, 0]], 8), 'gold', [0, 0.66, 0]); b.add('detail', gem(), IRON, [0, 0.64, 0], undefined, 0.07); }, { evil: (v) => { v.y = v.y * 1.25 + (people === 'ash' ? 1.6 : 1.9 * S.stretch / 2); } });
    });
  }, { evil: loom(1.18, 5, 0.03) });
  // path, graves
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.add('stone', cyl(0.36, 0.4, 0.1, 6), (i + s) % 3 ? 'stone' : 'trim', [s * 0.42 + rr(-0.05, 0.05), 0.03 + rr(0, 0.025), 5.1 - i * 0.62 + s * 0.09], [0, i + s, 0], [rr(0.9, 1.05), 1, 0.74], { hide: '-y' });
  const plots = [[-5.1, 3.6], [-3.55, 3.7], [-2, 3.55], [2.05, 3.7], [3.6, 3.55], [-5.15, 1.1], [-3.6, 1.2], [-2.05, 1], [2.1, 1.15], [3.65, 1], [5.15, 1.15], [-5, -1.5], [4.3, -1.7]];
  plots.forEach(([x, z], i) => b.at([x, 0, z], rr(-0.05, 0.05), () => {
    b.at([0, 0, 0], 0, () => gravestone(b, [0, 1, 2, 0, 3][i % 5], (i % 2 ? 1 : -1) * rr(0.12, 0.34)));
    b.add('detail', Fine.globe(1, 8, 3, 0, 2 * PI, 0, Q), ['#8ea34b'], [0, 0, 0.85], undefined, [0.42, 0.17, 0.72]);
    if (i % 2 === 0) b.good(() => { for (let j = 0; j < 5; j++) b.add('detail', gem(), S.flowers[j % 4], [rr(-0.3, 0.3), rr(0.16, 0.26), 0.55 + rr(-0.1, 0.5)], [j, j, 0], 0.095); }, [0, 0, 0.6]);
    if (i % 3 !== 1) { b.add('detail', cyl(0.05, 0.05, 0.16, 5), ['#fff1d0'], [0.34, 0.2, 0.36]); b.add('detail', gem(), ['#ffd06a', CANDLE], [0.34, 0.35, 0.36], undefined, [0.035, 0.08, 0.035], { glow: 1 }); }
    b.evil(() => b.add('detail', gem(), ['#8a5a30', '#7a4c2a'], [rr(-0.3, 0.3), rr(1.7, 2.5), 0.6], undefined, [0.07, 0.13, 0.07]), [0, 0.3, 0.3]);
    spots.push([x + 0.15, 0, z + 1.75, PI]);
  }));
  // still open, with a spade
  b.at([5.1, 0, 3.5], 0, () => { b.add('detail', box(1, 0.05, 1.7), ['#4d3a2a'], [0, 0.03, 0.4]); b.add('detail', rough(Fine.globe(1, 8, 5), 0.12, 3), ['#8f6c48'], [0.95, 0, 0.4], undefined, [0.42, 0.42, 0.9]); b.beam([0.85, 0.3, 0.9], [0.55, 1.45, 1], 0.06); b.add('detail', box(0.26, 0.34, 0.04), IRON, [0.89, 0.28, 0.9], [0, 0, 0.25]); });
  for (const [x, z, h] of [[-5.9, -4.8, 6.4], [-4.1, -4.9, 5.4], [3.6, -4.9, 5.7], [5.8, -4.7, 6.8], [-5.9, 4.8, 4.6], [5.9, -0.6, 4.9], [-5.95, -0.3, 5]]) b.at([x, 0, z], 0, () => cypress(b, h, 0.62 + h * 0.03));
  b.at([-3, 0, -1.7], 0.3, () => b.bench(1.5)); spots.push([-3, 0.5, -1.7, 0.3]);
  b.at([2.6, 0, -1.6], 0, () => { b.stoneBox(0.9, 0.7, 0.9, [0, 0, 0], 'stone', 0.9); b.add('stone', turned([[0.34, 0], [0.3, 0.5], [0.24, 1], [0.3, 1.25], [0.16, 1.45], [0, 1.5]], 9), 'trim', [0, 0.7, 0], undefined, 1, { evil: (v) => { v.y *= 1.3; } }); b.add('stone', ball(8), 'trim', [0, 2.22, 0.05], undefined, [0.19, 0.22, 0.19], { evil: (v) => { v.y = v.y * 1.2 + 1.9; } }); for (const s of [-1, 1]) b.add('stone', grid(3, 5, (u, v) => [s * (0.12 + u * 0.72 * sin(v * 2.4 + 0.5)), 0.75 + v * 1.7 - u * 0.5, -0.2 - u * 0.1 - 0.05], s < 0), 'trim', undefined, undefined, 1, { evil: (v) => { v.y = 0.7 + (v.y - 0.7) * 1.7; v.x *= 1.15; } }); for (const s of [-1, 1]) b.add('stone', grid(3, 5, (u, v) => [s * (0.12 + u * 0.72 * sin(v * 2.4 + 0.5)), 0.75 + v * 1.7 - u * 0.5, -0.2 - u * 0.1 - 0.09], s > 0), 'trim', undefined, undefined, 1, { evil: (v) => { v.y = 0.7 + (v.y - 0.7) * 1.7; v.x *= 1.15; } }); });
  b.at([-6.7, 1.1, 2.4], 1.4, () => bird(b)); b.at([2.7, 1.1, 5.7], -0.4, () => bird(b));
  b.at([0, 0, 2.2], 0, () => meadow(b, 12.6, 6, 50, 10)); b.evil(() => { for (const [x, z] of [[-6, 5], [6, 5], [6, -3]]) b.at([x, 0, z], 0, () => b.thorns(0.45, 1.5, 4)); });
  return b.build({ size: [14, 12], door: [0, 6.3], fires: [], spots: [[-1.4, 0.05, 0.1, PI], [1.2, 0.05, 0.2, PI], ...spots] });
}

// ---------------------------------------------------------------- prison

/** Squat keep with sloping walls, a watch platform and a small yard. */
function prison(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.05 }), { rr } = rnd, S = b.S, H = 3.7, K = 0.87, W = 8.2, D = 6, lean = Math.atan((1 - K) * D / 2 / H);
  b.at([-1.1, 0, -2.1], 0, () => {
    b.add('stone', taper(W, H, D, K, K, 3), 'stone'); b.add('stone', taper(W + 0.7, 0.6, D + 0.7, 0.96), 'post');
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.at([x * W * 0.47, 0, z * D * 0.46], 0, () => b.add('stone', taper(1.5, H + 0.35, 1.5, 0.62), 'stone', [0, 0, 0]));
    const w = W * K, d = D * K;
    if (people === 'kambara') b.at([0, H - 0.46, d / 2 + 0.09], 0, () => Clay.chain(b, w - 0.55, 0.52));
    b.at([0, H, 0], 0, () => { // roof terrace with battlements
      b.add('stone', box(w + 0.5, 0.26, d + 0.5), 'trim', [0, 0, 0]); b.add('stone', box(w - 0.5, 0.06, d - 0.5), 'post', [0, 0.17, 0]);
      for (const [l, o, a] of [[w, d, 0], [d, w, Q], [w, d, PI], [d, w, -Q]]) b.at([0, 0, 0], a, () => { b.add('stone', box(l + 0.4, 0.42, 0.34), 'stone', [0, 0.32, o / 2 + 0.05]); const n = round(l / 1.15); for (let i = 0; i < n; i++) b.add('stone', taper(0.6, 0.55, 0.4, 0.9), i % 2 ? 'stone' : 'trim', [(i / (n - 1) - 0.5) * (l - 0.3), 0.52, o / 2 + 0.05], undefined, 1, { evil: (v) => { if (v.y > 0.3) { v.y *= 2.1; v.x *= 0.12; v.z *= 0.3; } } }); });
    });
    for (const x of [-3.05, 2.35]) b.at([x, 1.75, D / 2 - 1.75 * (1 - K) * D / 2 / H], [-lean, 0, 0], () => barred(b, 0.95, 0.8));
    for (const s of [-1, 1]) for (const z of [-1.7, 0, 1.7]) b.at([s * (W / 2 - 1.75 * (1 - K) * W / 2 / H), 1.75, z], s * Q, () => b.at([0, 0, 0], [-Math.atan((1 - K) * W / 2 / H), 0, 0], () => barred(b, 0.8, 0.75)));
    // gate house
    b.at([-0.35, 0, D / 2], 0, () => {
      b.add('stone', taper(3.4, 3.35, 1.7, 0.9, 0.84), 'stone', [0, 0, 0]); b.add('stone', box(3.3, 0.24, 1.7), 'trim', [0, 3.35, 0]);
      b.at([0, 0, 0.8], [-0.04, 0, 0], () => {
        b.leaf(1.6, 1.75, 0.7, 'door', 0.05); b.surround(1.6, 1.75, 0.7, 0.32, 0.3, 'trim', 'stone', 0.5);
        for (const y of [0.35, 1, 1.65]) { b.wood(1.55, 0.17, 0.07, [0, y, 0.09], undefined, IRON); for (let i = 0; i < 5; i++) b.add('detail', gem(), IRON, [(i - 2) * 0.32, y, 0.14], undefined, 0.055); }
        b.wood(0.5, 0.26, 0.06, [0, 1.98, 0.08], undefined, 'pane', { glow: 0.8, grain: false }); for (const x of [-0.14, 0, 0.14]) b.add('detail', box(0.035, 0.28, 0.05), IRON, [x, 1.98, 0.12]);
        b.add('detail', ring(0.12, 0.028, 8, 4), IRON, [0.5, 1.32, 0.14]); b.wood(2.1, 0.17, 0.14, [0, 0.72, 0.2], [0, 0, 0.02]);
        b.at([0, 2.86, 0.02], 0, () => { b.add('detail', cyl(0.36, 0.36, 0.12, 8), 'accent', [0, 0, 0], [Q, 0, 0]); b.add('detail', ring(0.1, 0.035, 8, 4), 'gold', [0, 0.13, 0.08]); b.wood(0.06, 0.3, 0.05, [0, -0.1, 0.08], undefined, 'gold'); b.wood(0.14, 0.05, 0.05, [0.05, -0.2, 0.08], undefined, 'gold'); }, { evil: (v) => { v.y *= 1.3; } }); // the key as coat of arms
      });
      b.stoneBox(2.6, 0.18, 1.1, [0, 0, 1.2]);
      for (const s of [-1, 1]) b.at([s * 1.38, 2, 0.72], 0, () => b.wallLamp());
    });
    for (const s of [-1, 1]) b.evil(() => b.at([s * 3.8, 3.5, 3.5], 0, () => b.banner(0.75, 2.1)), [s * 3.6, 2.5, 2.2]);
    b.at([-1.6, H + 0.2, 0.2], 0, () => { for (const s of [-1, 1]) b.beam([s * 1.6, 0, 0], [s * 1.65, 1.75, 0], 0.1); b.laundry([-1.62, 1.7, 0], [1.62, 1.7, 0], 0.2, 4); });
    // a knotted sheet out of the side window, the bar is bent
    b.at([-W / 2 + 0.24, 1.8, 1.7], -Q, () => b.good(() => { let p = [0.1, 0.05, 0.25]; for (let i = 0; i < 4; i++) { const q = [0.1 + 0.06 * (i % 2 ? 1 : -1), -0.4 - i * 0.42, 0.42 + i * 0.05]; b.beam(p, q, 0.1, CLOTHS[i % 4][0]); b.add('detail', gem(), CLOTHS[i % 4][0], q, undefined, 0.11); p = q; } }, [0, 0, 0.1]));
    b.at([2.35, 1.77, 2.78], 0, () => b.good(() => b.at([0.28, 0, 0.1], 0, () => b.pot({ r: 0.11 }))));
  }, { evil: loom(1.28, 5, 0.02) });
  // watch tower
  b.at([4.05, 0, 0.35], 0, () => {
    b.add('stone', taper(3.1, 5, 3.1, 0.76, 0.76, 2), 'stone'); b.add('stone', taper(3.5, 0.6, 3.5, 0.95), 'post');
    for (const [a, y] of [[0, 2.7], [Q, 2.7], [0, 0.95]]) b.at([0, y, 0], a, () => b.at([0, 0, 1.55 - y * 0.0744], [-0.074, 0, 0], () => barred(b, 0.5, 0.95)));
    b.at([0, 5, 0], 0, () => {
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.beam([x * 1.05, -0.7, z * 1.05], [x * 1.6, 0, z * 1.6], 0.16);
      b.wood(3.6, 0.18, 3.6, [0, 0.05, 0]);
      for (let k = 0; k < 4; k++) b.at([0, 0.14, 0], k * Q, () => { b.beam([1.65, 0, 1.65], [1.5, 2.15, 1.5], 0.17, 'post'); b.wood(3.3, 0.1, 0.09, [0, 0.95, 1.63], undefined, 'post'); b.wood(3.3, 0.55, 0.06, [0, 0.42, 1.65], undefined, k % 2 ? 'wood' : 'accent'); });
      b.at([0, 2.25, 0], 0, () => { b.roof(3, 3, { h: max(1.1, 3 * S.pitch), hip: 0.95, over: 0.42, rich: people === 'seidin' }); });
      b.at([-1, 0.14, 0.9], 0, () => b.at([0, 2.1, 0], 0, () => b.lantern(1.3)));
      b.at([1.1, 0.14, -0.9], 0, () => { b.add('detail', turned([[0, 0.42], [0.09, 0.38], [0.14, 0.15], [0.22, 0]], 7), 'gold', [-1.1, 1.5, 0.9]); });
    });
    b.evil(() => { b.at([1.5, 4.7, 1.2], 0, () => { b.beam([0, 0, 0], [0, 0.25, 1.9], 0.14, IRON); b.chain([0, 0.2, 1.7], [0, -0.9, 1.7], 0); b.at([0, -2.1, 1.7], 0, () => { for (let i = 0; i < 7; i++) b.add('detail', tube([[0, 1.25, 0], [cos(i * 0.9) * 0.36, 0.95, sin(i * 0.9) * 0.36], [cos(i * 0.9) * 0.36, 0.2, sin(i * 0.9) * 0.36], [0, 0, 0]], 0.022, 3), [PEWTER, PEWTER]); b.add('detail', gem(), GLOW, [0, 0.55, 0], undefined, [0.13, 0.24, 0.13], { glow: 1 }); }); }); }, [0, 4.6, 1.2]);
  }, { evil: loom(1.32, 7, 0.02) });
  b.at([1.75, H + 0.2, -0.6], -0.35, () => b.at([0.45, 0, 0.35], [0, 0, -0.2], () => b.good(() => b.ladder(1.9, 0.5))));
  // yard: stocks, a guard's table, a wall with an open gate
  const wall = (x0, z0, x1, z1) => { const l = hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0); b.at([x0, 0, z0], a, () => { b.add('stone', taper(l, 1.35, 0.5, 1, 0.75), 'stone', [l / 2, 0, 0]); b.add('stone', box(l + 0.06, 0.14, 0.56), 'trim', [l / 2, 1.4, 0]); for (let x = 0.3; x < l; x += 0.45) b.add('detail', cyl(0, 0.035, 0.35, 4), IRON, [x, 1.62, 0], undefined, 1, { evil: (v) => { v.y = (v.y + 0.17) * 2.6 - 0.17; } }); }); };
  wall(-5.7, 1.4, -5.7, 5.1); wall(-5.7, 5.1, -2.5, 5.1); wall(-0.4, 5.1, 5.5, 5.1); wall(5.5, 5.1, 5.5, 2.2);
  for (const x of [-2.5, -0.4]) b.at([x, 0, 5.1], 0, () => { b.stoneBox(0.72, 2, 0.72, [0, 0, 0], 'stone', 0.9); b.add('stone', cyl(0, 0.5, 0.42, 4), 'trim', [0, 2.2, 0], [0, PI / 4, 0], 1, { evil: (v) => { if (v.y > 0) v.y *= 5; } }); });
  b.at([-4.2, 0, 3.3], 0.35, () => { b.stoneBox(1.9, 0.16, 1, [0, 0, 0]); for (const s of [-1, 1]) b.wood(0.16, 1.45, 0.16, [s * 0.8, 0.8, 0]); b.wood(1.75, 0.2, 0.1, [0, 0.95, 0]); b.wood(1.75, 0.2, 0.1, [0, 1.17, 0], [0, 0, 0.0]); for (const [x, r] of [[0, 0.13], [-0.42, 0.075], [0.42, 0.075]]) b.add('detail', cyl(r, r, 0.12, 8), ['#2a211a'], [x, 1.06, 0], [Q, 0, 0]); });
  b.at([2.5, 0, 3.7], 0, () => { table(b, 0.55); mug(b, 0.2, 0.78, 0.1); for (const [x, z] of [[-0.15, 0.12], [-0.05, -0.12], [-0.28, -0.05]]) b.add('detail', box(0.16, 0.012, 0.22), ['#fff8ea'], [x, 0.8, z], [0, x * 9, 0]); for (const a of [1.3, -1.4]) b.at([sin(a) * 0.95, 0, cos(a) * 0.95], a, () => stool(b)); });
  b.good(() => { b.at([4.4, 0, 4.4], 0, () => { b.add('detail', taper(1.4, 0.3, 0.8), '#8a6a48'); for (let i = 0; i < 9; i++) b.add('detail', gem(), i % 3 ? LEAF[0] : '#ff7a45', [rr(-0.55, 0.55), 0.36, rr(-0.28, 0.28)], [i, i, 0], [0.16, 0.2, 0.16]); }); });
  b.evil(() => { b.chain([-2.5, 1.75, 5.1], [-0.4, 1.75, 5.1], 0.5); b.at([-5.2, 0, 1.2], 0, () => b.thorns(0.5, 2, 4)); b.at([5, 0, -3], 0, () => b.thorns(0.6, 1.8, 4)); });
  return b.build({ size: [12, 11], door: [-1.45, 5.7], fires: [], spots: [[3.42, 0.46, 3.95, -1.84], [1.57, 0.46, 3.86, 1.74], [4.05, 5.15, 1.1, 0], [-3.1, 0, 2.3, 0.1], [0.2, 0, 2.4, 0.1]] });
}

// ---------------------------------------------------------------- nursery

const mark = (kind, r) => (kind === 0 ? Fine.disc(r, 10) : kind === 1 ? Fine.disc(r * 1.15, 3, Q) : kind === 2 ? new T.PlaneGeometry(r * 1.6, r * 1.6) : Fine.band(r * 0.55, r, 10));
/** Toy block with a light panel and a sign on every side. */
function toyBlock(b, s, c, first) {
  b.add('detail', box(s, s, s), TOYS[c], [0, s / 2, 0], undefined, 1, { jitter: 0.02, hide: '-y' });
  for (let k = 0; k < 4; k++) b.at([0, s / 2, 0], k * Q, () => { b.add('detail', new T.PlaneGeometry(s * 0.8, s * 0.8), 'second', [0, 0, s / 2 + 0.015]); b.add('detail', mark((first + k) % 4, s * 0.27), TOYS[(c + 1 + k) % 5], [0, 0, s / 2 + 0.035]); });
}
/** Low house of the small ones with a tower of toy blocks, a slide and swings. */
function nursery(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.06 }), { rr } = rnd, S = b.S, ash = people === 'ash';
  b.at([-2, 0, -1.9], 0, () => {
    b.body(5.6, 2.9, 5.2, { plinth: 0.35 });
    b.at([0, 2.9, 0], Q, () => b.roof(5.2, 5.6, { h: 5.6 * S.pitch * 1.15, stretch: S.stretch * 0.9 }));
    dressed(b, { trim: TOYS[1], edge: TOYS[1], door: TOYS[0] }, () => {
      b.at([1.6, 0, 2.62], 0, () => b.door({ w: 1.1, h: 1.35, rise: ash ? 0 : 0.5 }));
      b.at([-0.95, 1.55, 2.62], 0, () => roundWindow(b, 0.95, 'trim', 4));
    });
    b.good(() => b.at([-0.95, 0.42, 2.8], 0, () => b.flowerBox(1.9)));
    for (const [x, z, a, c] of [[-2.82, 1.2, -Q, 2], [-2.82, -1.2, -Q, 3], [2.82, 1.5, Q, 4], [0, -2.62, PI, 0]]) dressed(b, { accent: TOYS[c], trim: TOYS[(c + 1) % 5], edge: TOYS[(c + 1) % 5] }, () => b.at([x, 0.75, z], a, () => b.window({ w: 0.95, h: 1 })));
    // hand prints of the children around the wall
    const xy = [[-2.5, 1.2], [-2.2, 1.55], [-2.45, 1.95], [0.35, 0.95], [0.62, 1.35], [0.4, 1.75], [2.5, 1.1], [2.55, 1.6], [2.42, 2], [0.2, 2.25], [-2.1, 2.3]];
    b.good(() => xy.forEach(([x, y], i) => b.at([x, y, 2.66 + (people === 'fjell' ? 0.07 : 0)], [0, 0, rr(-0.4, 0.4)], () => { b.add('detail', Fine.disc(0.075, 6), TOYS[i % 5][0]); b.add('detail', soup([-0.8, -0.4, 0, 0.4, 0.9].map((a) => [[-0.03 + sin(a) * 0.05, cos(a) * 0.05, 0], [0.03 + sin(a) * 0.05, cos(a) * 0.05, 0], [sin(a) * 0.17, cos(a) * 0.17, 0]])), TOYS[i % 5][0]); })), [0, 1.3, 2.6]);
    if (people === 'kambara') b.at([0.76, 3.17, -0.5], 0, () => Clay.canopy(b, 2.62, 2.7, 1.8));
    if (!ash) b.at([-1.7, 2.9 + 5.6 * S.pitch * 0.45, 1.5], 0, () => b.good(() => { // a kite caught on the roof
      b.at([-0.35, 0.65, 0.2], [-0.5, -0.5, 0.7], () => { b.add('detail', soup([[[0, 0.7, 0], [-0.42, 0.1, 0], [0.42, 0.1, 0]], [[-0.42, 0.1, 0], [0, -0.6, 0], [0.42, 0.1, 0]]]), TOYS[0][0]); b.wood(0.84, 0.03, 0.03, [0, 0.1, 0.01]); b.wood(0.03, 1.3, 0.03, [0, 0.05, 0.01]); });
      let p = [-0.6, 0.35, 0.3]; for (let i = 0; i < 4; i++) { const q = [-1 - i * 0.3, 0.1 - i * 0.28, 0.45 + i * 0.12 + (i % 2) * 0.15]; b.beam(p, q, 0.02, 'second'); b.add('detail', gem(), TOYS[i % 5][0], q, undefined, [0.13, 0.07, 0.05]); p = q; }
    }));
  }, { evil: loom(1.22, 5, 0.04) });

  b.at([3.4, 0, -2.6], 0, () => { // tower of blocks
    b.at([0, 0, 0], 0.08, () => toyBlock(b, 2.7, 0, 0));
    b.at([0, 2.7, -0.15], -0.22, () => toyBlock(b, 2.05, 2, 2));
    b.at([0.05, 4.75, -0.1], 0.3, () => {
      toyBlock(b, 1.5, 1, 1);
      b.at([0, 1.5, 0], 0, () => { b.add('detail', cyl(0.06, 1.2, 1.35, 8), TOYS[4], [0, 0.7, 0], undefined, 1, { evil: (v) => { v.y = (v.y + 0.675) * 2.4 - 0.675; } }); b.add('detail', cyl(1.22, 1.24, 0.1, 8), TOYS[0], [0, 0.03, 0]); b.at([0, 1.25, 0], 0, () => b.good(() => flag(b, 0.95, TOYS[3], 0.7))); });
    });
    // slide
    b.wood(1.5, 0.14, 0.95, [-0.05, 2.62, 1.72], undefined, 'trim');
    for (const s of [-1, 1]) { b.beam([s * 0.68 - 0.05, 0, 2.1], [s * 0.68 - 0.05, 3.35, 2.1], 0.12, TOYS[1]); b.wood(0.08, 0.08, 0.85, [s * 0.68 - 0.05, 3.3, 1.7], undefined, TOYS[2]); }
    const sl = (u, v) => { const k = [[-0.52, 0.3], [-0.45, 0], [0.45, 0], [0.52, 0.3]][round(u * 3)]; return [k[0], 2.66 - 2.3 * (v * v * (3 - 2 * v)) + k[1], 2.1 + v * 4.6]; };
    b.at([-0.05, 0, 0], 0, () => {
      b.add('detail', grid(3, 8, sl).toNonIndexed(), ['#ffd046']); b.add('detail', grid(3, 8, (u, v) => { const q = sl(u, v); q[1] -= 0.06; return q; }, true).toNonIndexed(), TOYS[0]);
      for (const s of [-1, 1]) { b.add('detail', tube([0, 0.25, 0.5, 0.75, 1].map((v) => sl(s > 0 ? 1 : 0, v)), 0.06, 4), TOYS[0]); b.beam([s * 0.4, 0, 4.1], [s * 0.4, 1.68, 4.1], 0.1, 'wood'); }
    });
    b.at([-0.85, 0, 1.75], -Q, () => b.at([0, 0, 0.5], [-0.18, 0, 0], () => b.ladder(2.75, 0.55)));
  }, { evil: loom(1.12, 7, 0.04) });

  b.at([-3.75, 0, 2.85], 0.12, () => { // swings
    for (const s of [-1, 1]) for (const z of [-0.8, 0.8]) b.beam([s * 1.75, 0, z], [s * 1.5, 2.75, 0], 0.14, TOYS[s > 0 ? 2 : 3]);
    b.beam([-1.75, 2.75, 0], [1.75, 2.75, 0], 0.16, TOYS[0]);
    for (const [x, z] of [[-0.75, 0.55], [0.7, -0.25]]) { const y = 0.55 + abs(z) * 0.12; for (const s of [-1, 1]) b.beam([x + s * 0.26, 2.72, 0], [x + s * 0.24, y, z], 0.03, 'second'); b.wood(0.62, 0.06, 0.28, [x, y, z], [z * -0.35, 0, 0], TOYS[1]); }
    b.evil(() => { for (const s of [-1, 1]) b.add('detail', horn([[s * 1.6, 2.7, 0], [s * 2.05, 3.2, 0], [s * 1.9, 3.8, 0]], 0.09, 4), [PEWTER, PEWTER]); }, [0, 2.75, 0]);
  });
  b.at([0.75, 0, 3], 0, () => { // sandpit with a castle
    for (let k = 0; k < 4; k++) b.at([0, 0, 0], k * Q, () => b.wood(1.9, 0.22, 0.2, [0, 0.11, 0.85], undefined, TOYS[k]));
    b.add('detail', grid(4, 4, (u, v) => [(u - 0.5) * 1.65, 0.12 + 0.07 * sin(u * 9) * sin(v * 8), (0.5 - v) * 1.65]), SAND);
    b.at([0.25, 0.14, -0.2], 0.4, () => { b.add('detail', taper(0.6, 0.24, 0.6, 0.85), SAND); for (const x of [-1, 1]) for (const z of [-1, 1]) { b.add('detail', cyl(0.09, 0.11, 0.38, 5), SAND, [x * 0.25, 0.2, z * 0.25]); b.add('detail', needle(0.12, 0.15, 5), SAND, [x * 0.25, 0.46, z * 0.25], undefined, 1, { evil: (v) => { v.y *= 3; } }); } });
    b.at([-0.45, 0.16, 0.4], 0, () => b.add('detail', cyl(0.13, 0.09, 0.2, 6), TOYS[2], [0, 0.08, 0], [0.3, 0, 0.5]));
  });
  for (const [x, z, s, c] of [[-1.35, 3.6, 0.42, 3], [-1.2, 2.2, 0.36, 4], [-1.72, 3.35, 0.36, 1], [5.2, 1.4, 0.5, 2], [5.1, 0.75, 0.4, 0]]) b.at([x, 0, z], rr(-0.6, 0.6), () => toyBlock(b, s, c, c));
  b.at([-1.37, 0.42, 3.57], 0.5, () => toyBlock(b, 0.3, 0, 1));
  b.add('detail', Fine.globe(0.33, 6, 6, 0, PI), TOYS[0], [2.05, 0.32, 1.35]); b.add('detail', Fine.globe(0.33, 6, 6, PI, PI), ['#fff4e0'], [2.05, 0.32, 1.35]);
  b.at([4.95, 0, 3.5], -0.5, () => { // rocking horse; it grows a horn in evil
    const coat = ['#f4e2c0'];
    for (const s of [-1, 1]) { b.add('detail', tube([[s * 0.2, 0.22, -0.62], [s * 0.2, 0.04, -0.2], [s * 0.2, 0.04, 0.25], [s * 0.2, 0.22, 0.65]], 0.045, 4), TOYS[0]); for (const z of [-0.28, 0.28]) b.beam([s * 0.19, 0.06, z * 1.2], [s * 0.12, 0.55, z * 0.8], 0.09, 'trim'); }
    b.add('detail', ball(7), coat, [0, 0.66, 0], undefined, [0.19, 0.19, 0.42]); b.beam([0, 0.7, 0.3], [0, 1.1, 0.52], 0.17, coat); b.add('detail', ball(6), coat, [0, 1.12, 0.64], [0.5, 0, 0], [0.1, 0.11, 0.22]);
    b.wood(0.06, 0.42, 0.14, [0, 1, 0.33], [0.5, 0, 0], TOYS[0]); b.beam([-0.2, 0.98, 0.5], [0.2, 0.98, 0.5], 0.045); b.add('detail', box(0.42, 0.04, 0.3), TOYS[2], [0, 0.85, -0.02]); b.beam([0, 0.72, -0.38], [0, 0.45, -0.62], 0.08, TOYS[0]);
    b.evil(() => b.add('detail', needle(0.04, 0.5), GLOW, [0, 1.42, 0.78], [0.5, 0, 0], 1, { glow: 0.6 }), [0, 1.15, 0.6]);
  });
  // fence of coloured pickets with paper windmills
  const pickets = (x0, z0, x1, z1) => {
    const l = hypot(x1 - x0, z1 - z0), n = round(l / 0.4), a = Math.atan2(-(z1 - z0), x1 - x0);
    b.at([x0, 0, z0], a, () => { b.wood(l, 0.07, 0.05, [l / 2, 0.3, -0.05], undefined, 'second'); for (let i = 0; i <= n; i++) b.add('detail', grid(2, 1, (u, v) => [(u - 0.5) * 0.22, v ? 0.62 + 0.16 * (1 - abs(u * 2 - 1)) : 0, 0]), TOYS[i % 5], [i / n * l, rr(-0.03, 0.05), 0], [0, 0, rr(-0.06, 0.06)], 1, { evil: (v) => { v.y *= i % 3 ? 1.6 : 2.3; v.x *= 0.7; } }); });
  };
  pickets(-5.8, 4.7, -0.75, 4.7); pickets(0.75, 4.7, 5.8, 4.7); pickets(-5.8, -0.4, -5.8, 4.7); pickets(5.8, 4.7, 5.8, 0.2);
  for (const [x, z, c] of [[-0.75, 4.7, 0], [0.75, 4.7, 2], [5.8, 4.7, 3]]) b.at([x, 0, z], 0, () => { b.beam([0, 0, 0], [0, 1.6, 0], 0.08, 'second'); b.at([0, 1.6, 0.06], [0, 0, 0.3], () => { for (let i = 0; i < 4; i++) b.add('detail', soup([[[0, 0, 0], [0.4, 0.02, 0.02], [0.3, 0.27, 0.1]], [[0, 0, 0], [0.3, 0.27, 0.1], [0.05, 0.22, 0.1]]]), TOYS[(i + c) % 5], undefined, [0, 0, i * Q]); b.add('detail', gem(), 'gold', [0, 0, 0.06], undefined, 0.06); }, { evil: (v) => { v.x *= 1.25; v.y *= 1.25; } }); });
  b.good(() => b.garland([0.8, 2.75, 0.75], [2.7, 3.3, -0.5], 0.3), [-2, 2.6, 0.7]);
  b.at([-3, 0, 4.3], 0, () => meadow(b, 5, 0.6, 14, 7)); b.at([-5.3, 0, 0.4], 0, () => b.pot());
  return b.build({ size: [12, 10], door: [0, 5.1], fires: [], spots: [[-4.45, 0.62, 3.45, 0.12], [-3.08, 0.62, 2.5, 0.12], [0.35, 0.15, 3.35, -0.6], [1.1, 0.15, 3.4, 0.7], [3.35, 2.72, -0.75, 0], [3.35, 0.45, 3.75, 0], [-1.9, 0, 2.7, 0.6], [4.95, 0.85, 3.5, -0.5]] });
}

// ---------------------------------------------------------------- retirement home

/** Long low house behind a deep veranda, with a ramp and a garden to look at. */
function retirement(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.05 }), { rr, pick } = rnd, S = b.S, F = 0.5, spots = [];
  b.stoneBox(11.9, F, 7, [0, 0, -1.75], 'stone', 0.99);
  b.at([0, F, -3.05], 0, () => {
    const h = 4 * max(S.pitch, 0.34) * 0.9;
    b.body(10.4, 2.7, 3.9, { plinth: 0.3 }); b.quoins(10.4, 2.7, 3.9, 0.3);
    b.at([0, 2.7, 0], 0, () => {
      b.roof(10.4, 3.9, { h, hip: 0.7, stretch: S.stretch * 0.92 });
      if (people === 'kambara') for (const x of [-3.1, 3.1]) b.at([x, 0.27, 0], 0, () => Clay.palm(b, 2.2));
      b.at([0, people === 'kambara' ? 0.27 : h - 0.35, 0], 0, () => { // dovecote on the ridge
        b.body(1.3, 1.15, 1.3, { plinth: 0, bands: false }); b.at([0, 1.15, 0], Q, () => b.roof(1.3, 1.3, { h: 0.75, hip: 0.8, over: 0.25, rich: false }));
        for (let k = 0; k < 4; k++) b.at([0, 0, 0], k * Q, () => { for (const [x, y] of [[-0.27, 0.45], [0.27, 0.45], [0, 0.78]]) b.add('detail', Fine.disc(0.12, 7), 'pane', [x, y, 0.75], undefined, 1, { glow: 0.8 }); b.wood(1.1, 0.05, 0.22, [0, 0.3, 0.74]); });
        b.at([0.3, 0.32, 0.8], 0.3, () => bird(b)); b.at([-1.3, 0.27, 0.05], -0.5, () => b.good(() => bird(b)));
      });
    });
    b.at([0, 0, 1.96], 0, () => b.door({ w: 1.5, h: 1.75, step: false }));
    for (const x of [-4.1, -2, 2, 4.1]) b.at([x, 0.75, 1.96], 0, () => b.window({ w: 0.85, h: 1.1, shutters: abs(x) > 3 }));
    for (const s of [-1, 1]) b.at([s * 5.22, 0.8, 0], s * Q, () => b.window({ w: 0.9, h: 1.1, box: true }));
    for (const x of [-3, 0, 3]) b.at([x, 0.9, -1.96], PI, () => b.window({ w: 0.85, h: 1 }));
    b.at([-4.3, 2.4, -0.7], 0, () => b.chimney(h + 1.1, 0.75));
    // veranda
    b.at([0, 2.86, 1.95], 0, () => b.shed(11.6, 2.75, 0.62, { rich: true }));
    for (let i = 0; i < 7; i++) if (i !== 3) b.at([(i - 3) * 1.85, 0, 4.4], 0, () => b.column(2.2, 0.13));
    b.wood(11.5, 0.2, 0.18, [0, 2.24, 4.4], undefined, 'post');
    for (const s of [-1, 1]) b.at([s * 3.75, 0, 4.4], 0, () => { b.wood(3.6, 0.08, 0.12, [0, 0.82, 0], undefined, 'post'); for (let i = 0; i < 12; i++) if (i % 4 !== 3) b.wood(0.06, 0.8, 0.06, [(i - 5.5) * 0.3, 0.42, 0], undefined, 'second', { hide: '+y-y' }); });
    for (const s of [-1, 1]) { b.at([s * 1.85, 0, 4.55], 0, () => b.vine(0.45, 2.2, { n: 22 })); b.at([s * 2.8, 2.15, 4.4], 0, () => b.lantern()); }
    b.spikes(10.8, 2.3, 0.6, 4.7);
  }, { evil: loom(1.18, 4, 0) });
  // rocking chairs; the backs grow into thrones
  [[-4.6, 0.35, 0.2], [-3.2, 0.45, -0.15], [3.1, 0.4, 0.15], [4.6, 0.35, -0.25], [-2.75, 2.7, 0.35]].forEach(([x, z, a], i) => {
    b.at([x, i < 4 ? F : 0, z + 0.1], a, () => b.at([0, 0, 0], [-0.1, 0, 0], () => {
      for (const s of [-1, 1]) { b.add('detail', tube([[s * 0.28, 0.16, -0.62], [s * 0.28, 0.03, -0.2], [s * 0.28, 0.04, 0.25], [s * 0.28, 0.17, 0.55]], 0.035, 3), 'wood'); b.beam([s * 0.27, 0.05, 0.25], [s * 0.27, 0.72, 0.24], 0.06); b.beam([s * 0.27, 0.05, -0.25], [s * 0.26, 1.3, -0.42], 0.06, 'wood', { evil: (v) => { if (v.y > 0) v.y *= 2; } }); b.wood(0.08, 0.05, 0.6, [s * 0.28, 0.73, -0.03]); }
      b.wood(0.56, 0.06, 0.55, [0, 0.45, 0], undefined, 'trim'); for (let j = -1; j <= 1; j++) b.wood(0.1, 0.8, 0.03, [j * 0.16, 0.86, -0.36], [-0.14, 0, 0], 'trim', { evil: (v) => { if (v.y > 0) v.y += 0.6 - abs(j) * 0.15; } });
      b.wood(0.6, 0.12, 0.05, [0, 1.26, -0.42], [-0.14, 0, 0]);
      b.add('detail', box(0.5, 0.1, 0.48), CLOTHS[(i + 1) % 4], [0, 0.52, 0.02]); if (i % 2) b.add('detail', grid(2, 3, (u, v) => { const t = round(v * 3); return [(u - 0.5) * 0.52, [0.85, 0.6, 0.6, 0.12][t], [-0.33, -0.27, 0.3, 0.32][t]]; }), CLOTHS[i % 4]);
    })); spots.push([x, (i < 4 ? F : 0) + 0.56, z + 0.12, a]);
  });
  b.at([3.85, F, 0.6], 0, () => { table(b, 0.32, 0.6); mug(b, 0.1, 0.6, 0.05); mug(b, -0.12, 0.6, -0.04); });
  b.at([-3.9, F, 0.35], 0, () => { b.add('detail', turned([[0.16, 0], [0.2, 0.2], [0.17, 0.2], [0, 0.08]], 7), 'trim'); for (const [x, y, z, c] of [[0.05, 0.2, 0.03, 1], [-0.07, 0.19, -0.03, 2], [0.24, 0.07, 0.3, 1]]) b.add('detail', ball(6), CLOTHS[c], [x, y, z], undefined, 0.085); });
  b.at([1.35, F, -0.75], 0, () => b.cat(['#8d8a84']));
  // ramp with hand rails, wide enough for a chair on wheels
  const RL = 3.5; b.at([0, 0, 1.72], 0, () => {
    b.add('stone', grid(1, 2, (u, v) => [(u - 0.5) * 2, F * v + 0.01, RL * (1 - v)]), 'trim');
    for (const s of [-1, 1]) {
      b.add('stone', grid(4, 1, (u, v) => [s * 1.08, (F * (1 - u) + 0.1) * v, u * RL], s > 0), 'stone'); b.add('stone', grid(4, 1, (u, v) => [s * 1.08 - s * v * 0.2, F * (1 - u) + 0.1, u * RL], s < 0), 'stone'); b.add('stone', box(0.2, 0.1, 0.02), 'stone', [s * 0.98, 0.05, RL]);
      for (const t of [0.05, 0.36, 0.68, 0.97]) b.wood(0.08, 0.95, 0.08, [s * 0.98, F * (1 - t) + 0.5, t * RL], undefined, 'post', { evil: (v) => { if (v.y > 0) v.y += 0.35; } }); b.beam([s * 0.98, F + 0.95, 0.1], [s * 0.98, 0.97, RL], 0.09, 'accent');
    }
  });
  // garden: raised beds, sundial, pond, tree with a round bench
  for (const z of [3, 4.75]) b.at([-4.9, 0, z], 0, () => {
    b.wood(1.9, 0.62, 0.9, [0, 0.31, 0], undefined, 'wood'); b.wood(2.02, 0.08, 1.02, [0, 0.62, 0], undefined, 'trim'); b.add('detail', box(1.8, 0.04, 0.8), ['#6b4a30'], [0, 0.66, 0], undefined, 1, { hide: '-y' });
    for (let i = 0; i < 14; i++) { const x = (i % 7 - 3) * 0.26, y = i < 7 ? -0.2 : 0.2; b.add('detail', gem(), z < 4 ? LEAF : DEEP, [x, 0.76, y], [0, rr(0, 3), 0], [0.15, rr(0.14, 0.22), 0.15], { evil: (v) => { v.x *= 0.5; v.z *= 0.5; v.y *= 2; } }); b.good(() => b.add('detail', gem(), z < 4 ? pick(S.flowers) : i % 2 ? '#ff5a3c' : '#ffb02e', [x + rr(-0.05, 0.05), 0.95, y + rr(0, 0.08)], [i, i, 0], z < 4 ? 0.1 : 0.075), [x, 0.6, y]); }
  });
  b.at([-2.5, 0, 4.2], 0, () => { b.stoneBox(0.9, 0.14, 0.9); b.add('stone', turned([[0.24, 0.1], [0.14, 0.3], [0.13, 0.75], [0.36, 0.88], [0.36, 0.97], [0, 0.97]], 9), 'trim'); b.add('detail', soup([[[0, 0.97, -0.22], [0, 0.97, 0.2], [0, 1.25, -0.22]]]), 'gold', undefined, undefined, 1, { evil: (v) => { v.y = 0.97 + (v.y - 0.97) * 2.6; } }); });
  b.at([4.7, 0, 3.7], 0, () => { tree(b, 4.5, 1.75, true); b.add('detail', cyl(1, 1, 0.09, 8), 'trim', [0, 0.46, 0], undefined, 1, { grain: true }); for (let i = 0; i < 8; i++) b.at([0, 0, 0], i * PI / 4, () => b.wood(0.1, 0.44, 0.1, [0, 0.22, 0.85], undefined, 'wood', { hide: '+y-y' })); });
  for (const a of [-2.4, -0.9, 0.5]) spots.push([4.7 + sin(a) * 0.8, 0.52, 3.7 + cos(a) * 0.8, a]);
  b.at([1.95, 0, 4.55], 0, () => { b.add('detail', cyl(0.85, 0.85, 0.05, 12), WATER, [0, 0.07, 0], undefined, [1.05, 1, 0.75], { glow: 0.12 }); for (let i = 0; i < 12; i++) { const a = i * 0.524; b.add('stone', rough(new T.IcosahedronGeometry(0.2, 0), 0.15, i), i % 3 ? 'stone' : 'trim', [cos(a) * 0.95, 0.07, sin(a) * 0.7], [i, i, 0], [1, 0.75, 1]); } b.at([0.25, 0.08, 0.1], -0.7, () => duck(b)); b.at([-0.3, 0.08, -0.15], 0.6, () => duck(b)); });
  b.at([0, 0, 4], 0, () => meadow(b, 12, 2.6, 30, 8)); b.evil(() => { for (const x of [-6, 5.9]) b.at([x, 0, 1.8], 0, () => b.thorns(0.4, 1.6, 4)); });
  return b.build({ size: [13, 11], door: [0, 5.6], fires: [], smoke: [[-4.3, 5.9, -3.75]], spots });
}

// ---------------------------------------------------------------- university

/** Reading hall under an observatory dome between two wings. */
function university(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.04 }), S = b.S, F = 0.9, mat = wallOf(b), spots = [], plain = people === 'ash' || people === 'seidin';
  b.stoneBox(14.8, F, 9.4, [0, 0, -1.7], 'stone', 0.985); b.add('stone', box(14.9, 0.16, 9.5), 'trim', [0, F - 0.06, -1.7]);
  for (const s of [-1, 1]) b.at([s * 5.35, F, -1.9], 0, () => { // wings
    b.body(3.5, 3.5, 7.4, { plinth: 0.4 }); b.at([0, 3.5, 0], Q, () => b.roof(7.4, 3.5, { h: 3.5 * max(0.4, S.pitch), rich: people === 'seidin' ? false : true }));
    if (people === 'kambara') {
      b.at([0, 3.77, -1.6], 0, () => Clay.sail(b, 2.45, 2.95, 2.24, s < 0 ? 'accent' : 'gold'));
      b.at([0, 3.77, 1.75], 0, () => Clay.palm(b, 3));
    }
    b.at([0, 0.75, 3.72], 0, () => b.window({ w: 1.15, h: 1.9, rise: plain ? 0 : 0.45, shutters: false }));
    for (const z of [-2.2, 0, 2.2]) b.at([s * 1.76, 0.9, z], s * Q, () => b.window({ w: 0.8, h: 1.6, rise: plain ? 0 : 0.3, shutters: false }));
    b.at([-s * 1.25, 3.05, 3.86], 0, () => b.banner(0.55, 2));
  }, { evil: loom(1.22, 5, 0.04) });
  b.at([0, F, -2.3], 0, () => { // hall
    const R = 3.75, H = 5.1;
    b.add(mat, Fine.drum(R * 0.98, R, H, 20, 2, true).translate(0, H / 2, 0), 'wall'); b.add('stone', Fine.drum(R + 0.12, R + 0.2, 0.5, 20, 1, true), 'stone', [0, 0.25, 0]);
    b.add('stone', Fine.drum(R + 0.12, R + 0.02, 0.22, 20, 1, true), 'trim', [0, H - 1.55, 0]); b.add('stone', Fine.drum(R + 0.3, R + 0.05, 0.3, 20), 'trim', [0, H - 0.1, 0]);
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.52; b.at([sin(a) * R * 0.985, H - 1.15, cos(a) * R * 0.985], a, () => b.window({ w: 0.62, h: 0.62, rise: plain ? 0 : 0.2, shutters: false, bars: false })); if (i < 8) { const c = a + 0.26; b.at([sin(c) * R, H - 1.45, cos(c) * R], c, () => b.add('stone', box(0.26, 1.2, 0.16), 'trim', [0, 0.6, 0])); } }
    for (const a of [-0.42, 0.42]) b.at([sin(PI + a) * R, 0.9, cos(PI + a) * R], PI + a, () => b.window({ w: 0.9, h: 1.9, rise: plain ? 0 : 0.35, shutters: false })); for (const a of [-0.8, 0, 0.8]) b.at([sin(PI + a) * R * 0.985, H - 1.15, cos(PI + a) * R * 0.985], PI + a, () => b.window({ w: 0.62, h: 0.62, rise: plain ? 0 : 0.2, shutters: false, bars: false }));
    b.at([0, H, 0], 0, () => {
      if (people === 'kambara') { // open observatory with a sun at the centre of its armillary sphere
        Clay.parapet(b, 7.7);
        b.add('stone', cyl(0.52, 1.2, 1.2, 14), 'wall', [0, 0.6, 0]);
        b.at([0, 3.18, 0], [0.09, 0.23, -0.42], () => {
          for (const [a, t, r] of [[0, 0, 2.14], [0, Q, 1.87], [Q, 0, 2.39], [Q + 0.34, 0, 1.52]]) {
            b.add('detail', new T.TorusGeometry(r, 0.085, 5, 28), 'gold', undefined, [a, t, 0]);
          }
          b.add('detail', cyl(0.058, 0.058, 4.8, 8), 'gold');
          b.add('detail', ball(14), 'gold', undefined, undefined, 0.86, { glow: 0.35 });
          b.add('detail', ball(8), 'accent', [2.4, 0, 0], undefined, 0.29);
        });
        return;
      }
      dome(b, R + 0.05, 3.3, { open: 0.42, n: 20, ribs: 9 });
      b.add('detail', Fine.globe(R * 0.93, 12, 4, 0, 2 * PI, 0, Q), ['#3a2f3e'], undefined, undefined, [1, 0.86, 1], { glow: 0.35 });
      b.at([0, 1.65, 1.9], [Q - 0.62, 0, 0], () => { // telescope looking out of the slit
        b.add('detail', cyl(0.34, 0.3, 2.6, 10), 'gold', [0, 0.9, 0], undefined, 1, { jitter: 0, glow: 0.05 }); b.add('detail', cyl(0.44, 0.44, 1.1, 10), ['#8a5d38'], [0, 2.5, 0], undefined, 1, { grain: true }); for (const y of [1.95, 3.05]) b.add('detail', cyl(0.48, 0.48, 0.14, 10), 'gold', [0, y, 0]); b.add('detail', Fine.disc(0.4, 10), ['#bfe9f5', CANDLE], [0, 3.14, 0], [-Q, 0, 0], 1, { glow: 1 });
      }, { evil: (v) => { v.y *= 1.35; } });
      b.at([0, 3.25, 0], 0, () => { b.add('detail', turned([[0.3, 0], [0.12, 0.15], [0.22, 0.35], [0.05, 0.6], [0, 0.6]], 7), 'gold'); for (const r of [[0, 0, 0], [0, Q, 0.4]]) b.add('detail', ring(0.36, 0.04, 12, 4), 'gold', [0, 0.95, 0], r); b.add('detail', gem(), 'gold', [0, 0.95, 0], undefined, 0.15, { glow: 0.5 }); }, { evil: (v) => { v.y += 2.1; } });
    });
  }, { evil: loom(1.2, 8, 0.03) });
  b.at([0, F, 0], 0, () => { // portico with the open book
    const z = 2.55, h = 3.7, W = 6.6, gh = 1.75;
    if (people === 'kambara') {
      b.at([0, 0, z], 0, () => b.arcade(W, h, 3, { spring: 2.41, r: 0.18 }));
      b.at([0, h, z - 0.51], 0, () => Clay.terrace(b, W, 1.46, true, true));
    } else {
      for (const x of [-2.9, -1.25, 1.25, 2.9]) b.at([x, 0, z], 0, () => b.column(h, 0.24));
      b.add(mat, box(W, 0.5, 2.4), 'wall', [0, h + 0.25, z - 0.9]); b.add('stone', box(W + 0.3, 0.16, 2.6), 'trim', [0, h + 0.55, z - 0.9]);
      b.at([0, h + 0.62, z - 2.1], 0, () => {
        b.add(mat, soup([[[-W * 0.485, 0, 2.28], [W * 0.485, 0, 2.28], [0, gh, 2.28]]]), 'wall'); b.add(mat, soup([[[W * 0.485, 0, 0], [-W * 0.485, 0, 0], [0, gh, 0]]]), 'wall');
        for (const s of [-1, 1]) { b.beam([s * (W / 2 + 0.25), -0.02, 2.36], [0, gh + 0.1, 2.36], 0.24, 'trim'); b.add('roof', grid(3, 1, (u, v) => [s * (W / 2 + 0.3) * (1 - u), (gh + 0.13) * u + 0.05, v * 2.5, v * 2.5, u * 3.6], s < 0), 'roof', undefined, undefined, 1, { uv: true }); b.add('detail', grid(3, 1, (u, v) => [s * (W / 2 + 0.3) * (1 - u), (gh + 0.13) * u - 0.03, v * 2.5]), 'wood'); }
        b.at([0, 0.32, 2.34], 0, () => { // relief: open book with rays
          for (const s of [-1, 1]) { b.add('detail', grid(6, 1, (u, v) => [s * u * 1.12, 0.1 + v * 0.66 + 0.15 * sin(u * PI) - u * 0.04, 0.12 + 0.12 * sin(u * PI)]), ['#fff8e4'], undefined, undefined, 1, { glow: 0.12 }); b.add('detail', grid(6, 1, (u, v) => [s * u * 1.2, 0.02 + v * 0.1 + 0.15 * sin(u * PI) - u * 0.04, 0.08 + 0.17 * sin(u * PI)]), 'accent'); for (let i = 0; i < 3; i++) b.strip(0.6, 0.05, s * 0.58, 0.46 + i * 0.16, 0.26, 'gold'); }
          for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) b.add('detail', soup([[[-0.04, 0, 0.05], [0.04, 0, 0.05], [0, a ? 0.3 : 0.42, 0.05]]]), 'gold', [sin(a) * 0.35, 0.86 - abs(a) * 0.1, 0], [0, 0, -a], 1, { glow: 0.4 });
        });
        b.spikes(0.1, gh + 0.1, 1.1, 2.3);
      }, { evil: (v) => { if (v.y > 0) v.y *= 1.55; } });
    }
    b.at([0, 0, z - 1], 0, () => b.door({ w: 1.7, h: 2.5, rise: 0.6, step: false })); b.add(mat, box(4, h, 0.3), 'wall', [0, h / 2, z - 1.17]);
    for (const x of [-1.55, 1.55]) b.at([x, 1.9, z - 1], 0, () => b.wallLamp());
  }, { evil: loom(1.2, 6, 0) });
  b.at([0, 0, 3], 0, () => b.stairs(6.6, F, { rise: 0.18, depth: 0.42 }));
  for (const s of [-1, 1]) b.at([s * 3.95, 0, 4.15], 0, () => { // owls keep watch; they get longer ears and paler eyes
    b.stoneBox(0.95, 1.25, 0.95, [0, 0, 0], 'stone', 0.9); b.stoneBox(1.05, 0.14, 1.05, [0, 1.22, 0], 'trim');
    b.at([0, 1.36, 0], -s * 0.2, () => {
      b.add('stone', ball(8), 'trim', [0, 0.42, 0], undefined, [0.33, 0.46, 0.3]); b.add('stone', ball(8), 'trim', [0, 0.95, 0.03], undefined, [0.3, 0.26, 0.27]); b.add('detail', needle(0.05, 0.13), 'gold', [0, 0.88, 0.32], [PI - 0.3, 0, 0]);
      for (const e of [-1, 1]) { b.add('detail', ring(0.095, 0.03, 8, 3), 'gold', [e * 0.115, 0.98, 0.28]); b.add('detail', gem(), ['#3a2a20', CANDLE], [e * 0.115, 0.98, 0.28], undefined, 0.06, { glow: 0.9 }); b.add('stone', needle(0.09, 0.22), 'trim', [e * 0.2, 1.2, 0.02], [0, 0, -e * 0.3], 1, { evil: (v) => { if (v.y > 0) v.y *= 4; } }); b.add('stone', ball(6), 'stone', [e * 0.28, 0.42, 0], [0, 0, e * 0.15], [0.11, 0.38, 0.22]); }
    });
  });
  b.at([-2.3, 0.36, 4.35], 0.3, () => books(b, 4)); b.at([2.5, 0.18, 4.8], -0.2, () => books(b, 2)); b.at([2.1, F, 2.95], -0.5, () => { books(b, 5); b.at([0.05, 0.66, 0], 0.3, () => b.cat(['#f0e6d6'])); });
  // armillary sphere and a reading table on the lawn
  b.at([-6, 0, 4.7], 0, () => { b.add('stone', turned([[0.5, 0], [0.42, 0.2], [0.18, 0.35], [0.15, 0.85], [0.3, 1], [0, 1]], 8), 'stone'); b.at([0, 1.72, 0], [0.3, 0.4, 0.35], () => { for (const [x, y, r] of [[0, 0, 0.72], [0, Q, 0.72], [Q, 0, 0.72], [Q + 0.42, 0, 0.62]]) b.add('detail', ring(r, 0.035, 16, 3), 'gold', undefined, [x, y, 0]); b.beam([0, -0.95, 0], [0, 0.95, 0], 0.05, 'gold'); b.add('detail', ball(7), ['#3f8fc0', CANDLE], undefined, undefined, 0.2, { glow: 0.6 }); }); });
  b.at([6, 0, 4.75], 0, () => { table(b, 0.6); b.at([0.1, 0.78, 0], 0.4, () => books(b, 2)); b.at([-0.28, 0.78, 0.15], 0, () => { for (const s of [-1, 1]) b.add('detail', grid(1, 1, (u, v) => [s * u * 0.22, 0.02 + u * 0.05, 0.14 - v * 0.28]), ['#fff8e4']); }); for (const a of [-1.4, 0.4]) { b.at([sin(a) * 0.95, 0, cos(a) * 0.95], a, () => stool(b)); spots.push([6 + sin(a) * 0.95, 0.46, 4.75 + cos(a) * 0.95, a + PI]); } });
  for (const s of [-1, 1]) b.at([s * 4.6, F, 2.45], 0, () => b.pot({ tree: 1.5 }));
  b.evil(() => { for (const x of [-7.1, 7.1]) for (const z of [2.7, -6.1]) b.at([x, F, z], 0, () => b.spire(3.4, 0.24)); });
  spots.push([-1.6, 0.54, 4.2, 0.1], [1.2, 0.36, 4.65, -0.1], [-3.1, F, 2.9, 0.5]);
  return b.build({ size: [15, 13], door: [0, 6], fires: [], spots });
}

// ---------------------------------------------------------------- baths

/** Vaulted halls, a hot house with a dome, and open pools on a tiled terrace. */
function baths(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0 }), { rr } = rnd, S = b.S, F = 0.6, spots = [], mat = wallOf(b), square = people === 'ash' || people === 'seidin';
  const X0 = -5.6, X1 = 2.3, Z0 = 0.5, Z1 = 4.9, MIX = [['#2f8fb8'], ['#fff4dc']]; // large pool, mosaic
  for (const [x0, x1, z0, z1] of [[-7.8, 7.8, -6.8, Z0], [-7.8, X0, Z0, Z1], [X1, 7.8, Z0, Z1], [-7.8, 7.8, Z1, 6.6]]) b.add('stone', box(x1 - x0, F, z1 - z0), 'stone', [(x0 + x1) / 2, F / 2, (z0 + z1) / 2], undefined, 1, { jitter: 0, hide: '-y' });
  b.add('detail', grid(10, 6, (u, v) => [X0 + u * (X1 - X0), 0.42 + 0.02 * sin(u * 23) * cos(v * 11), Z1 + v * (Z0 - Z1)]), WATER, undefined, undefined, 1, { glow: 0.22 });
  const ripples = []; for (let i = 0; i < 26; i++) { const x = rr(X0 + 0.5, X1 - 1.8), z = rr(Z0 + 0.3, Z1 - 0.3), l = rr(0.3, 0.8); ripples.push([[x, 0.455, z], [x + l / 2, 0.455, z + 0.06], [x + l, 0.455, z]]); } b.add('detail', soup(ripples), ['#c4eff6'], undefined, undefined, 1, { glow: 0.3 });
  const tiles = [[], []], tile = (k, x, z, s, y = F + 0.025) => tiles[k].push([[x - s, y, z + s], [x + s, y, z + s], [x + s, y, z - s]], [[x - s, y, z + s], [x + s, y, z - s], [x - s, y, z - s]]);
  const nx = 18, nz = 10, sx = (X1 - X0 + 0.44) / nx; for (let k = 0; k < 2; k++) { for (let i = 0; i <= nx; i++) for (const z of [Z0 - 0.22 - k * 0.42, Z1 + 0.22 + k * 0.42]) tile((i + k) % 2, X0 - 0.22 + i * sx, z, 0.19); for (let i = 1; i < nz; i++) for (const x of [X0 - 0.22 - k * 0.42, X1 + 0.22 + k * 0.42]) tile((i + k) % 2, x, Z0 - 0.22 + i * (Z1 - Z0 + 0.44) / nz, 0.19); }
  tiles.forEach((t, k) => b.add('detail', soup(t), MIX[k]));
  for (let i = 0; i < 2; i++) b.add('stone', box(0.6, 0.3, Z1 - Z0 - 0.02), 'trim', [X1 - 0.3 - i * 0.6, 0.4 - i * 0.1, (Z0 + Z1) / 2]); // steps into the water
  b.at([-1.65, 0, 6.6], 0, () => b.stairs(3.6, F, { rise: 0.2, depth: 0.3 }));
  b.wobble = 0.03;
  for (let i = 0; i < 3; i++) b.at([-5.55 + i * 3.6, F, -4.05], 0, () => { // three vaulted halls
    const mid = i === 1, h = mid ? 3.7 : 2.9, l = mid ? 5.4 : 4.7;
    b.add(mat, box(3.5, h, l), 'wall', [0, h / 2, 0], undefined, 1, { hide: '-y+y' }); b.stoneBox(3.66, 0.45, l + 0.2, [0, 0, 0]); b.add('stone', box(3.7, 0.2, l + 0.2), 'trim', [0, h - 0.05, 0]);
    b.at([0, h, 0], 0, () => {
      vault(b, 3.5, l, 1.7);
      b.at([0, 0.2, l / 2], 0, () => { b.leaf(1.9, 0.12, 0.9, 'pane', 0.04, { glow: 1, grain: false }, 0.5); b.surround(1.9, 0.12, 0.9, 0.12, 0.1, 'trim', 'stone', 0.5); for (const x of [-0.42, 0.42]) b.strip(0.08, 0.95, x, 0.48, 0.07, 'trim'); });
      b.at([0, 0.2, -l / 2], PI, () => { b.leaf(1.9, 0.12, 0.9, 'pane', 0.04, { glow: 1, grain: false }, 0.5); b.surround(1.9, 0.12, 0.9, 0.12, 0.1, 'trim', 'stone', 0.5); }); if (!mid) b.at([0, -1.9, -l / 2], PI, () => b.window({ w: 0.7, h: 1, shutters: false }));
      b.evil(() => b.add('detail', needle(0.13, 1.8, 5), [PEWTER, PEWTER], [0, 4, l / 2 - 0.1]), [0, 1.6, 0]); b.at([0, 1.76, l / 2 + 0.24], 0, () => b.good(() => { for (let k = 0; k < 5; k++) b.add('detail', soup([[[-0.07, 0, 0], [0.07, 0, 0], [0, 0.5 - abs(k - 2) * 0.07, 0]]]), 'gold', undefined, [0, 0, (k - 2) * 0.5]); }));
    });
    if (mid) { b.at([0, 0, l / 2], 0, () => b.door({ w: 1.6, h: 2.1, rise: 0.6, step: false })); for (const s of [-1, 1]) b.at([s * 1.42, 0, l / 2 + 0.28], 0, () => b.column(h - 0.1, 0.17)); }
    else b.at([0, 0, l / 2], 0, () => { // face of a spring spirit, water runs into a trough
      b.add('stone', taper(1.5, 0.6, 0.7, 1.05), 'trim', [0, 0, 0.36]); b.add('detail', box(1.25, 0.03, 0.5), WATER, [0, 0.6, 0.36], undefined, 1, { glow: 0.2 });
      b.add('detail', cyl(0.42, 0.46, 0.12, 12), 'gold', [0, 1.75, 0.06], [Q, 0, 0]); b.add('stone', ball(8), 'trim', [0, 1.75, 0.08], undefined, [0.3, 0.34, 0.2]); for (const s of [-1, 1]) { b.add('detail', gem(), ['#5a4a3c', CANDLE], [s * 0.11, 1.83, 0.26], undefined, [0.05, 0.035, 0.03], { glow: 1 }); b.add('stone', horn([[s * 0.2, 1.98, 0.08], [s * 0.42, 2.12, 0.08], [s * 0.36, 2.32, 0.08]], 0.08, 4, 3), 'trim'); }
      b.add('detail', grid(1, 4, (u, v) => [(u - 0.5) * (0.12 + v * 0.16), 1.62 - v * v * 1.02, 0.26 + 0.2 * v]), FOAM, undefined, undefined, 1, { glow: 0.25 });
      for (const s of [-1, 1]) b.at([s * 1.25, 1, 0], 0, () => b.window({ w: 0.45, h: 1.1, rise: square ? 0 : 0.2, shutters: false, bars: false }));
    });
    if (!i) for (const z of [-1.2, 0.9]) b.at([-1.75, 1.1, z], -Q, () => b.window({ w: 0.7, h: 1.1, rise: square ? 0 : 0.3, shutters: false }));
  }, { evil: loom(1.18, 5, 0.02) });
  b.at([5.35, F, -4.1], 0, () => { // hot house: drum, dome with round holes of light
    const R = 2.2; b.add(mat, Fine.drum(R * 0.98, R, 3, 16, 1, true).translate(0, 1.5, 0), 'wall'); b.add('stone', Fine.drum(R + 0.1, R + 0.14, 0.45, 16, 1, true), 'stone', [0, 0.22, 0]);
    for (let i = 0; i < 5; i++) { const a = (i - 1.5) * 0.7; b.at([sin(a) * R, 1.3, cos(a) * R], a, () => b.window({ w: 0.5, h: 0.95, rise: square ? 0 : 0.25, shutters: false, bars: false })); }
    b.at([0, 3, 0], 0, () => {
      if (people === 'kambara') b.at([0, -0.52, 0], 0, () => Clay.border(b, R + 0.05, 0.46));
      dome(b, R + 0.1, 1.9, { n: 16, ribs: 0, stretch: 1.6 });
      for (let i = 0; i < 9; i++) { const a = i * 1.257 + (i > 4 ? 0.63 : 0), t = i > 4 ? 0.95 : 0.5; b.at([0, 0, 0], a, () => b.at([0, 1.92 * sin(t), (R + 0.13) * cos(t)], [-t - 0.05, 0, 0], () => { b.add('detail', cyl(0.17, 0.2, 0.12, 7), 'trim', undefined, [Q, 0, 0]); b.add('detail', Fine.disc(0.12, 7), ['#ffe9ae', CANDLE], [0, 0, 0.075], undefined, 1, { glow: 1 }); }), { evil: (v) => { v.y *= 1 + 0.6 * max(0, v.y / 1.9); } }); }
      b.add('stone', cyl(0.4, 0.5, 0.5, 8), 'trim', [0, 1.95, 0], undefined, 1, { evil: (v) => { const up = v.y > 0; v.y = up ? 5 : 0.6; if (up) { v.x *= 0.04; v.z *= 0.04; } } });
    });
  }, { evil: loom(1.2, 5, 0.03) });
  b.wobble = 0; b.at([5.2, F, 2.5], 0, () => { // round hot tub
    const R = 1.65; b.add('stone', turned([[R + 0.35, 0], [R + 0.35, 0.18], [R + 0.12, 0.2], [R + 0.12, 0.55], [R - 0.16, 0.55], [R - 0.16, 0.36]], 18), 'trim'); b.add('detail', Fine.disc(R - 0.1, 18), ['#7fd8dc', MURK], [0, 0.42, 0], [-Q, 0, 0], 1, { glow: 0.3 });
    for (let i = 0; i < 16; i++) b.at([0, 0, 0], i * PI / 8, () => b.strip(0.3, 0.2, 0, 0.39, R + 0.16, i % 2 ? MIX[0] : 'gold')); for (let i = 0; i < 9; i++) b.add('detail', gem(), FOAM, [rr(-1, 1), 0.44, rr(-1, 1)], undefined, [0.09, 0.05, 0.09], { glow: 0.2 });
    for (const a of [-2.3, -0.4, 1.2]) spots.push([5.2 + sin(a) * 1.15, F + 0.1, 2.5 + cos(a) * 1.15, a + PI]);
  }); b.wobble = 0.03;
  // colonnade on the left, free columns with a sun sail on the right
  b.at([-7.2, F, 2.7], Q, () => { b.arcade(5.6, 2.9, 3, { r: 0.16 }); b.add('stone', box(5.8, 0.16, 0.6), 'trim', [0, 2.96, 0]); b.spikes(5.4, 3, 0.8); }, { evil: loom(1.2, 4, 0) });
  b.at([7.35, F, 2.4], 0, () => { for (const z of [-2.6, 0, 2.6]) b.at([0, 0, z], 0, () => b.column(2.9, 0.18)); b.add('stone', box(0.55, 0.26, 5.9), 'trim', [0, 3.02, 0]); }, { evil: loom(1.2, 4, 0) });
  b.good(() => { for (let i = 0; i < 2; i++) b.add('detail', grid(4, 3, (u, v) => [7.3 - 3 * u, F + 3.15 - 0.4 * sin(u * PI) - u * 0.4 + 0.05 * sin(v * 5), 4.9 - i * 2.6 - v * 2.35]), i ? CLOTHS[1][0] : '#fff4e0'); for (const z of [4.85, 2.4, 0]) b.beam([4.3, F, z], [4.3, F + 2.78, z], 0.09); }, [7.3, F + 3, 2.4]);
  // towels, loungers, ducks, petals
  for (const [x, c] of [[-5.1, 2], [-4, 1], [1.4, 3]]) b.at([x, F, 5.95], 0, () => { b.wood(0.75, 0.12, 1.25, [0, 0.3, -0.2]); b.wood(0.75, 0.1, 0.6, [0, 0.46, -0.98], [0.6, 0, 0]); for (const p of [-1, 1]) for (const q of [-0.7, 0.3]) b.wood(0.08, 0.28, 0.08, [p * 0.3, 0.14, q], undefined, 'wood', { hide: '+y-y' }); b.add('detail', box(0.6, 0.04, 1.2), CLOTHS[c], [0, 0.38, -0.2]); spots.push([x, F + 0.4, 5.75, 0]); });
  for (let i = 0; i < 3; i++) b.add('detail', box(0.55 - i * 0.05, 0.12, 0.42), CLOTHS[i + 1], [3.35, F + 0.08 + i * 0.13, -0.9]); b.at([2.8, F, -0.9], 0, () => b.add('detail', turned([[0.18, 0], [0.24, 0.3], [0.2, 0.3], [0, 0.1]], 7), 'wood'));
  for (const [x, z, a, s] of [[-2.2, 2.9, 0.9, 1], [-2.7, 3.3, 0.7, 0.6], [-3, 3.1, 0.7, 0.6]]) b.at([x, 0.42, z], a, () => duck(b), { s });
  b.good(() => { for (let i = 0; i < 22; i++) b.add('detail', gem(), S.flowers[i % 4], [rr(X0 + 0.3, X1 - 1.6), 0.46, rr(Z0 + 0.3, Z1 - 0.3)], [0, i, 0], [0.09, 0.025, 0.07]); }, [-1.6, 0.2, 2.7]);
  for (const [x, z] of [[-7.2, 6], [7.2, 6], [-7.35, -1.05]]) b.at([x, F, z], 0, () => b.pot({ tree: 1.6, r: 0.3 }));
  for (const x of [-3.75, 0]) b.at([x, F, -0.95], 0, () => brazier(b, 1.3));
  b.evil(() => { for (const x of [-7.6, 7.6]) b.at([x, F, 6.4], 0, () => b.spire(2.6, 0.2)); });
  spots.push([-4.6, 0.12, 1.7, 0.6], [-0.6, 0.12, 3.8, -2.4], [-3.4, F, 4.95, PI], [-1.2, F, 0.42, 0], [1.4, 0.45, 2, -Q]);
  return b.build({ size: [16, 14], door: [-1.65, 7.6], fires: [[-3.75, F + 1.45, -0.95], [0, F + 1.45, -0.95]], smoke: [[5.2, 1.1, 2.5], [4.7, 1.1, 2.1], [-3.6, 0.6, 2], [-0.6, 0.6, 3.4], [5.35, 6.2, -4.1]], spots });
}

// ---------------------------------------------------------------- amphitheatre

/** Half circle of seats on a ring of arches, looking at a stage near the entrance. */
function amphitheatre(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0 }), { rr } = rnd, S = b.S, spots = [], N = 28, C = 2.2, R0 = 4.7, ROWS = 9, TR = 0.86, RI = 0.52, Y0 = 0.7, STAIRS = [0.5, 1.21, PI - 1.21, PI - 0.5];
  const pol = (r, a, y) => [-cos(a) * r, y, -sin(a) * r], face = (a) => Q - a, RO = R0 + ROWS * TR, YT = Y0 + ROWS * RI, RW = 14.2; // a: 0 left … π right, over the back; face: looking at the stage
  const band = (r0, r1, y0, y1, c, m = 'stone', flip = false) => b.add(m, grid(N, 1, (u, v) => [...pol(r0 + (r1 - r0) * v, u * PI, y0 + (y1 - y0) * v), u * r0 * PI, v * hypot(r1 - r0, y1 - y0)], flip), c, undefined, undefined, 1, { uv: true, jitter: 0.05 });
  b.at([0, 0, C], 0, () => {
    b.add('stone', cyl(R0 + 0.1, R0 + 0.1, 0.1, 36), 'second', [0, 0.05, 0], undefined, 1, { jitter: 0 });
    // mosaic of a sun in the orchestra; a black star in evil
    for (let i = 0; i < 16; i++) b.add('detail', soup([[[-0.34, 0.125, 1], [0.34, 0.125, 1], [0, 0.125, i % 2 ? 2.6 : 3.7]]]), i % 2 ? 'accent' : ['#f0b43c'], undefined, [0, i * PI / 8, 0], 1, { glow: 0.15 });
    b.add('detail', Fine.disc(1.05, 20), ['#f6c85a'], [0, 0.13, 0], [-Q, 0, 0], 1, { glow: 0.2 }); b.add('detail', Fine.band(4, 4.35, 36), 'accent', [0, 0.125, 0], [-Q, 0, 0]);
    band(R0, R0, 0, Y0, 'trim');
    for (let i = 0; i < ROWS; i++) { const r = R0 + i * TR, y = Y0 + i * RI; band(r, r + TR, y, y, i % 3 === 2 ? 'second' : 'stone'); band(r + TR, r + TR, y, y + RI, 'trim'); }
    for (const a of STAIRS) for (let i = -1; i < ROWS; i++) b.at(pol(R0 + (i + 1) * TR, a, i < 0 ? 0 : Y0 + i * RI), face(a), () => b.add('stone', box(0.95, (i < 0 ? Y0 : RI) * 0.52, TR * 0.45), 'trim', [0, (i < 0 ? Y0 : RI) * 0.26, TR * 0.225], undefined, 1, { hide: '-y-z' }));
    for (let i = 0; i < 54; i++) { // coloured cushions
      const k = Math.floor(rr(0, ROWS)), a = rr(0.08, PI - 0.08); if (STAIRS.some((q) => abs(q - a) < 0.12)) continue; const r = R0 + k * TR + 0.3, y = Y0 + k * RI;
      b.at(pol(r, a, y), face(a), () => b.add('detail', box(0.5, 0.09, 0.42), CLOTHS[i % 4], [0, 0.05, 0], undefined, 1, { hide: '-y' })); if (i % 2 === 0) { const q = pol(r, a, y + 0.1); spots.push([q[0], q[1], q[2] + C, Math.atan2(-q[0], 4 - q[2])]); }
    }
    // promenade on top and the outer wall with arches
    band(RO, RW, YT, YT, 'stone'); b.wobble = 0.03;
    b.add(wallOf(b), grid(N, 3, (u, v) => { const q = pol(RW + 0.35 * (1 - v), u * PI, v * (YT + 0.75)); return [...q, u * RW * PI, v * 6]; }, true), 'wall', undefined, undefined, 1, { uv: true });
    band(RW - 0.4, RW - 0.4, YT, YT + 0.75, 'wall', wallOf(b)); band(RW - 0.45, RW + 0.12, YT + 0.78, YT + 0.78, 'trim'); band(RW + 0.12, RW + 0.12, YT + 0.5, YT + 0.78, 'trim', 'stone', true); band(RW - 0.45, RW - 0.45, YT + 0.6, YT + 0.78, 'trim');
    for (let i = 0; i < 13; i++) {
      const a = (i + 0.5) / 13 * PI, lit = i % 3 === 1; b.at(pol(RW + 0.32, a, 0), face(a) + PI, () => b.at([0, 0, 0], [-0.055, 0, 0], () => { b.leaf(1.75, 2.35, 0.85, lit ? ['#5a4636', CANDLE] : ['#4a3a30'], 0.05, { glow: lit ? 0.6 : 0, grain: false }, 0.9); b.surround(1.75, 2.35, 0.85, 0.24, 0.24, 'trim', 'stone', 0.9); b.add('stone', cyl(0.3, 0.34, 0.12, 8), 'accent', [0, 4.35, 0.04], [Q, 0, 0]); }));
      if (i < 12) { const c = (i + 1) / 13 * PI; b.at(pol(RW + 0.3, c, 0), face(c) + PI, () => b.add('stone', taper(0.6, YT + 0.6, 0.5, 0.75, 0.5), 'stone')); }
    }
    for (const s of [-1, 1]) { // end walls towards the entrance
      const pts = []; for (let i = 0; i < ROWS; i++) pts.push([R0 + i * TR, Y0 + i * RI], [R0 + (i + 1) * TR, Y0 + i * RI]); pts.push([RO, YT], [RW + 0.15, YT]); const m = pts.length - 1;
      b.add('stone', grid(m, 1, (u, v) => { const p = pts[round(u * m)]; return [s * p[0], v * p[1], 0.02, p[0], v * p[1]]; }, s < 0), 'stone', undefined, undefined, 1, { uv: true });
      b.beam([s * (R0 - 0.1), Y0 + 0.35, 0.02], [s * RO, YT + 0.4, 0.02], 0.36, ['#e2cfa8'], { grain: false });
      b.at([s * (RW - 0.35), 0, 0], 0, () => { b.stoneBox(1.35, YT + 1.6, 1.35, [0, 0, 0], 'stone', 0.88); b.at([0, YT + 1.6, 0], 0, () => b.roof(1.3, 1.3, { h: 0.95, hip: 0.85, over: 0.25, rich: false, stretch: S.stretch * 1.7 })); b.at([0, 4.6, 0.7], 0, () => b.banner(0.85, 2.6)); });
      b.at([s * 4.55, 0, 0.35], 0, () => brazier(b, 1.4, 0.4));
    }
    if (people === 'kambara') b.at([0, YT + 0.08, 0], 0, () => Clay.border(b, RW + 0.08, 0.59, Q, PI));
    // masts with sails over the upper rows
    const n = 7, mast = (i) => (i + 0.5) / n * (PI - 0.3) + 0.15;
    for (let i = 0; i < n; i++) b.at(pol(RW - 0.2, mast(i), YT), face(mast(i)), () => { b.beam([0, 0, 0], [0, 3.05, 0], 0.17, 'post'); b.beam([0, 2.75, 0], [0, 2.25, 3.4], 0.09, 'post'); b.at([0, 3, 0], 0, () => { b.good(() => b.at([0, 0, 0], 0.4, () => flag(b, 0.75, TOYS[i % 4], 0.8))); b.evil(() => b.add('detail', needle(0.1, 1.7, 5), [PEWTER, PEWTER], [0, 0.8, 0])); }); });
    for (let i = 0; i < n - 1; i++) { const a0 = mast(i), a1 = mast(i + 1); b.add('detail', grid(6, 3, (u, v) => { const a = a0 + (a1 - a0) * u, r = RW - 0.25 - v * 3.35, k = cos((a1 - a0) / 2) / cos(a - (a0 + a1) / 2); return pol(r * k, a, YT + 2.78 - v * 0.5 - 0.45 * sin(u * PI) * (0.6 + 0.4 * sin(v * PI))); }), i % 2 ? 'second' : 'accent', undefined, undefined, 1, { evil: (v) => { const r = hypot(v.x, v.z); if (r < 11.5) v.y -= 0.5 * (11.5 - r); } }); }
  }, { evil: (v) => { if (hypot(v.x, v.z) > 12.8 && v.y > 4) v.y += (v.y - 4) * 0.28; } });
  // stage; the backdrop is an open row of columns with painted cloth, seen from both sides
  b.at([0, 0, 0], 0, () => {
    b.stoneBox(13, 1, 4.4, [0, 0, 7.2], 'stone', 0.99); b.wood(13.1, 0.12, 4.5, [0, 1.04, 7.2]); for (let i = 0; i < 9; i++) b.add('stone', box(0.9, 0.62, 0.1), i % 2 ? 'trim' : 'accent', [(i - 4) * 1.4, 0.5, 4.98], undefined, 1, { hide: '+z-y' });
    b.wood(1.9, 0.03, 4.2, [0, 1.12, 7.1], undefined, ['#d9483b'], { grain: false });
    b.at([0, 1.1, 8.75], 0, () => {
      const xs = [-5.9, -3.7, -1.35, 1.35, 3.7, 5.9], h = 3.3; for (const x of xs) b.at([x, 0, 0], 0, () => b.column(h, 0.22)); b.add(wallOf(b), box(12.6, 0.42, 0.7), 'wall', [0, h + 0.2, 0]); b.add('stone', box(12.9, 0.16, 0.95), 'trim', [0, h + 0.48, 0]);
      b.at([0, h + 0.55, 0], 0, () => { b.roof(3.3, 0.9, { h: 1, over: 0.2, rich: false, stretch: S.stretch * 1.3 }); for (const s of [-1, 1]) { b.at([s * 5.9, 0, 0], 0, () => b.roof(1.2, 0.9, { h: 0.7, over: 0.15, rich: false, stretch: S.stretch * 1.5 })); b.at([s * 3.7, 0, 0], 0, () => b.good(() => b.pot({ r: 0.24 }))); } });
      for (const [x0, x1, k] of [[-5.9, -3.7, 0], [-3.7, -1.35, 1], [1.35, 3.7, 1], [3.7, 5.9, 0]]) { // painted sea and hills, dark mountains in evil
        const w = x1 - x0 - 0.5, x = (x0 + x1) / 2; b.add('detail', grid(5, 2, (u, v) => [x + (u - 0.5) * w, 0.15 + v * 2.75, 0.06 * sin(u * 14)]), k ? ['#bfe3ef'] : ['#ffe3ad']);
        for (const s of [-1, 1]) { b.add('detail', Fine.disc(0.34, 10), k ? ['#ffd046'] : ['#ff8a70'], [x + 0.4, 2.25, s * 0.1], undefined, 1, { glow: 0.4 }); b.add('detail', grid(8, 1, (u, v) => [x + (u - 0.5) * w, 0.16 + v * (0.75 + 0.35 * sin(u * 6 + k * 2)), s * 0.12]), k ? ['#3f9cc4'] : ['#7fae55'], undefined, undefined, 1, { evil: (v) => { if (v.y > 0.3) v.y += 0.8 * abs(sin(v.x * 5)); } }); b.add('detail', grid(6, 1, (u, v) => [x + (u - 0.5) * w, 0.14 + v * (0.4 + 0.16 * sin(u * 9 + k)), s * 0.16]), k ? ['#2b7da8'] : ['#5f8f45']); }
      }
      for (const s of [-1, 1]) b.add('detail', grid(4, 5, (u, v) => { const t = 1 - v; return [s * (1.12 - u * 0.75 * (0.35 + 0.65 * abs(t - 0.35))), 0.1 + v * 3, 0.06 * sin(u * 12)]; }), ['#d9483b']); // curtain
      for (const f of [0, PI]) for (const s of [-1, 1]) b.at([0, h + 0.2, 0], f, () => b.at([s * 2.5, 0, 0.42], [0, 0, s * 0.14], () => { // masks: a laughing and a proud one
        const ink = ['#4a2a22'], gay = s > 0; // ivory face with a dark open mouth, curls and ribbons
        b.add('detail', grid(8, 4, (u, v) => { const t = u * 2 * PI, k = 1 - v; return [cos(t) * 0.4 * k * (1 - 0.18 * max(0, -sin(t))), sin(t) * 0.56 * k, 0.24 * (1 - k * k)]; }), ['#f6e6c4']);
        for (const e of [-1, 1]) { b.add('detail', soup([[[-0.12, 0, 0], [0.12, 0, 0], [0.03 * e, 0.11, 0]]]), ink, [e * 0.16, 0.1, 0.25], [0, 0, e * (gay ? 0.2 : -0.35)]); b.add('detail', soup([[[-0.07, 0, 0], [0.07, 0, 0], [0.02 * e, -1.05, 0.1]]]), e > 0 ? 'accent' : ['#d9483b'], [e * 0.4, 0.05, 0.02], [0, 0, e * 0.12]); }
        b.add('detail', grid(5, 1, (u, v) => { const x = (u - 0.5) * 0.42; return [x, -0.2 + (gay ? 1.4 : -1.4) * x * x - (v ? 0 : 0.17 * (1 - (4.76 * x) ** 2)), 0.24]; }), ink); b.add('detail', soup([[[-0.05, -0.08, 0.23], [0.05, -0.08, 0.23], [0, 0.12, 0.34]]]), ['#e2c691']);
        for (let i = 0; i < 6; i++) { const t = (i - 2.5) * 0.42; b.add('detail', ball(5), gay ? ['#b9803a'] : ['#6b4028'], [sin(t) * 0.4, cos(t) * 0.52, 0.05], undefined, 0.15, { evil: (v) => { if (v.y > 0.2) v.y *= 3; } }); }
      }));
    });
    // on the stage: throne of a play, a drum, a lyre
    b.at([-3.4, 1.1, 7], 2.6, () => { b.wood(0.8, 0.5, 0.7, [0, 0.25, 0], undefined, 'accent'); b.wood(0.9, 1.5, 0.12, [0, 0.8, -0.36], undefined, 'gold', { evil: (v) => { if (v.y > 0) { v.y *= 2; v.x *= 0.5; } } }); b.add('detail', box(0.66, 0.1, 0.55), CLOTHS[1], [0, 0.54, 0.04]); });
    b.at([3.2, 1.1, 6.8], 0, () => { b.add('detail', cyl(0.42, 0.34, 0.6, 9), ['#c2503c'], [0, 0.32, 0]); b.add('detail', cyl(0.44, 0.44, 0.08, 9), ['#fff4e0'], [0, 0.63, 0]); });
    b.at([4.4, 1.1, 7.2], 0.4, () => { for (const s of [-1, 1]) b.add('detail', tube([[s * 0.14, 0.05, 0], [s * 0.34, 0.4, 0], [s * 0.2, 0.75, 0], [s * 0.36, 1.05, 0]], 0.05, 4), 'gold'); b.beam([-0.34, 0.95, 0], [0.34, 0.95, 0], 0.05, 'gold'); b.wood(0.4, 0.22, 0.14, [0, 0.12, 0]); for (let i = -1; i <= 1; i++) b.beam([i * 0.08, 0.2, 0], [i * 0.1, 0.95, 0], 0.015, ['#fff4e0']); });
  }, { evil: loom(1.12, 6, 0) });
  b.at([0, 0, 9.4], 0, () => b.stairs(3.6, 1.1, { depth: 0.36, rise: 0.22 }));
  b.at([9.6, 0, 6.4], -0.5, () => { // cart with sweet nuts beside the entrance
    b.wood(1.7, 0.6, 0.95, [0, 0.85, 0], undefined, 'accent'); b.wood(1.8, 0.08, 1.05, [0, 1.17, 0], undefined, 'trim');
    for (const s of [-1, 1]) { b.add('detail', ring(0.42, 0.06, 10, 4), 'wood', [-0.35, 0.42, s * 0.55]); b.beam([-0.35, 0.02, s * 0.55], [-0.35, 0.82, s * 0.55], 0.05); b.beam([-0.75, 0.42, s * 0.55], [0.05, 0.42, s * 0.55], 0.05); b.beam([0.7, 0, s * 0.35], [0.7, 0.8, s * 0.35], 0.08); b.beam([0.8, 0.9, s * 0.35], [1.6, 1.05, s * 0.3], 0.06); for (const x of [-0.8, 0.8]) b.beam([x, 1.2, s * 0.45], [x, s < 0 ? 2.58 : 2.36, s * 0.45], 0.06); }
    b.at([0, 2.65, -0.65], 0, () => b.awning(2, 1.3, { drop: 0.3 })); [['#c98a3a'], ['#ffd873'], ['#ff8a70']].forEach((c, i) => b.add('detail', rough(Fine.globe(0.22, 6, 4), 0.2, 2), c, [i * 0.5 - 0.5, 1.22, 0.05]));
  }); spots.push([9.1, 0, 7.6, PI - 0.5], [10.1, 0, 5.3, -0.5]);
  for (const x of [-10.5, -8.4]) b.at([x, 0, 7.4], 0.3, () => b.pot({ tree: 2, r: 0.36 }));
  spots.push([0, 1.12, 6.6, PI], [-1.6, 1.12, 6.3, PI - 0.3], [1.7, 1.12, 6.2, PI + 0.3]);
  return b.build({ size: [30, 24], door: [0, 11.8], fires: [[-4.55, 1.55, C + 0.35], [4.55, 1.55, C + 0.35]], spots });
}

// ---------------------------------------------------------------- pen of the creature

/** Giant nest: a rounded wall with woven boughs, a bed of straw, a bowl, a scratching post and toys. Open towards +z. */
function pen(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.05 }), { rr } = rnd, S = b.S, A0 = 0.74, A1 = 2 * PI - A0, RM = 10.4, CZ = -0.5, WHITE = ['#fff4e0'], ROPE = ['#dcc08a'];
  const pol = (r, a, y = 0) => [sin(a) * r, y, cos(a) * r], back = (a) => 0.5 - 0.5 * cos(a), high = (a) => 1.35 + 1.25 * back(a), ends = (u) => sin(min(1, min(u, 1 - u) * 14 + 0.25) * Q);
  b.at([0, 0, CZ], 0, () => {
    // wall like a rounded cushion on a stone foot, with painted tiles
    b.add(wallOf(b), grid(36, 6, (u, v) => { const a = A0 + u * (A1 - A0), e = ends(u), t = v * PI; return [...pol(RM - cos(t) * 1.15 * e, a, high(a) * e * sin(t) ** 0.6), u * 54, v * 4.5]; }, true), 'wall', undefined, undefined, 1, { uv: true });
    for (const v of [0, 1]) b.add('stone', grid(42, 1, (u, w) => { const a = A0 + u * (A1 - A0), e = ends(u); return pol(RM + (v ? 1 : -1) * (1.24 - w * 0.08) * e, a, w * 0.42); }, !v), 'stone');
    for (let i = 0; i < 26; i++) { const a = A0 + (i + 0.5) / 26 * (A1 - A0); b.at(pol(RM - 1.13, a, high(a) * 0.45), a + PI, () => b.add('detail', Fine.disc(0.28, 4), i % 2 ? 'accent' : 'gold', [0, 0, 0.08], [-0.12, 0, 0], [1, 1.25, 1], { glow: 0.12 })); }
    for (let i = 0; i < 18; i++) { const a = A0 + (i + 0.5) / 18 * (A1 - A0); b.at(pol(RM + 1.13, a, high(a) * 0.45), a, () => b.add('detail', Fine.disc(0.4, 4), i % 2 ? 'accent' : 'second', [0, 0, 0.09], [-0.12, 0, 0], [1, 1.3, 1])); }
    for (let i = 0; i < 30; i++) { const a = A0 + 0.1 + (i + rr(0, 1)) / 30 * (A1 - A0 - 0.2), l = rr(0.12, 0.24), s = i % 2 ? 1 : -1, r = RM + rr(-0.45, 0.45), y = high(a) - 0.05, dy = rr(0.05, 0.4); b.add('detail', horn([pol(r - s * 0.5, a - l, y - 0.12), pol(r + s * 0.1, a, y + 0.22 + dy * 0.3), pol(r + s * 0.65, a + l, y + dy)], rr(0.1, 0.17), 4, 3, 0.3), ['#9a6b42'], undefined, undefined, 1, { grain: true, jitter: 0.16 }); }
    // straw: deep bed with a hollow
    const bed = (r, a) => { const e = min(1, r / 7.6); return 0.42 + 1.35 * sin(min(1, max(0, (e - 0.45) / 0.55)) * PI) ** 1.2 * (0.8 + 0.2 * sin(a * 7)) * (0.35 + 0.65 * back(a) ** 0.5) - (e > 0.97 ? 0.5 : 0) + 0.06 * sin(a * 5) * min(1, r / 3); };
    const edge = (a) => 7.9 * (0.95 + 0.05 * sin(a * 6));
    b.add('detail', grid(28, 7, (u, v) => { const a = u * 2 * PI, r = v * edge(a); return pol(r, a, max(0.02, bed(r, a))); }, true), STRAW);
    const straw = [[], [], []]; for (let i = 0; i < 780; i++) { // like thatch: broad flat tips in all directions, wilder at the rim
      const r = 8 * sqrt(rr(0.004, 1.06)), a = rr(0, 6.3), t = a + rr(-1.9, 1.9), wild = r > 5, l = rr(0.7, wild ? 1.9 : 1.4), w = rr(0.05, 0.13), y = r < edge(a) ? bed(r, a) : 0.05, [x, , z] = pol(r, a), end = min(8.6, hypot(x + sin(t) * l, z + cos(t) * l)), top = end < edge(a) ? bed(end, a) : 0;
      straw[i % 3].push([[x - w * cos(t), y - 0.03, z + w * sin(t)], [x + w * cos(t), y - 0.03, z - w * sin(t)], [x + sin(t) * l, max(0.06, top + rr(0.06, wild ? 0.5 : 0.16)), z + cos(t) * l]]);
    }
    straw.forEach((t, i) => b.add('detail', soup(t), [['#ffe28c'], ['#d6a94a'], ['#f3cf6c']][i]));
    // patchwork blanket and a pillow
    for (let i = 0; i < 20; i++) { const x = i % 5, z = Math.floor(i / 5); b.add('detail', grid(2, 2, (u, v) => { const X = (x + u - 2.5) * 1.05, Z = (z + 1 - v - 2) * 1.05, px = X * 0.88 + Z * 0.48 - 3, pz = Z * 0.88 - X * 0.48 - 3.4; return [px, bed(hypot(px, pz), Math.atan2(px, pz)) + 0.2 + 0.07 * sin(X * 2.1) * cos(Z * 1.7), pz]; }), [...CLOTHS, S.accent][(x + z * 2) % 5]); }
    b.at([2.9, 1.35, -4.6], [0.25, -0.5, 0], () => { b.add('detail', ball(10), 'accent', undefined, undefined, [1.75, 0.62, 1.05]); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('detail', gem(), 'gold', [x * 1.35, 0, z * 0.72], undefined, 0.25); });
    for (const s of [-1, 1]) b.at(pol(RM, s * (A0 - 0.02)), 0, () => { // gate posts with small roofs of the people and a golden paw
      b.stoneBox(1.7, 0.6, 1.7, [0, 0, 0]); b.at([0, 0.5, 0], 0, () => {
        b.body(1.25, 2.9, 1.25, { plinth: 0, posts: 1 }); b.at([0, 2.9, 0], 0, () => b.roof(1.3, 1.3, { h: 1, hip: 0.85, over: 0.35, rich: false, stretch: S.stretch * 1.3 }));
        b.at([0, 1.5, people === 'lindra' ? 0.64 : 0.76], 0, () => { b.add('detail', Fine.disc(0.3, 10), 'gold', [0, -0.12, 0.04], undefined, [1.1, 0.9, 1], { glow: 0.3 }); for (const [x, y] of [[-0.33, 0.2], [-0.12, 0.36], [0.12, 0.36], [0.33, 0.2]]) b.add('detail', Fine.disc(0.115, 7), 'gold', [x, y, 0.04], undefined, 1, { glow: 0.3 }); }); b.at([-s * 0.63, 2.3, 0], -s * Q, () => b.wallLamp());
      });
    }, { evil: loom(1.3, 4, 0) });
    // a crown of black fangs when evil, posts with bunting in the same places when good
    const F = [...Array(9)].map((_, i) => A0 + 0.42 + i / 8 * (A1 - A0 - 0.84)), tip = (a) => pol(RM + 0.35, a, high(a) + 2.1);
    F.forEach((a, i) => {
      b.evil(() => b.at(pol(RM + 0.4, a), a + PI, () => { const h = 5.8 + 3.4 * back(a); b.add('stone', horn([[0, 0, -0.5], [0, h * 0.4, -0.9], [0, h * 0.78, 0], [0, h, 2]], 0.72, 6, 6, 0.02), [BLACK, BLACK]); b.add('detail', horn([[0, h * 0.78, 0], [0, h * 0.92, 0.85], [0, h * 1.01, 2.1]], 0.26, 4, 3, 0.02), [PEWTER, PEWTER]); b.add('detail', cyl(0.62, 0.68, 0.16, 6), [PEWTER, PEWTER], [0, h * 0.4, -0.88]); }), pol(RM, a, 0.6));
      b.good(() => { b.beam(pol(RM + 0.35, a, high(a) - 0.6), tip(a), 0.18, 'post'); b.add('detail', gem(), TOYS[i % 4][0], tip(a), undefined, 0.26); if (i) b.garland(tip(F[i - 1]), tip(a), 0.6); }, pol(RM, a, high(a) - 0.4));
    });
  });
  b.at([-4.9, 0, 9.7], 0.25, () => { // bowl with fruit and a fish
    b.add('stone', turned([[1.15, 0], [1.75, 0.95], [1.82, 1.02], [1.62, 1.02], [1.3, 0.55], [0, 0.5]], 18), 'accent'); b.add('detail', Fine.hoop(1.72, 0.1, 4, 18), 'gold', [0, 1.02, 0], [Q, 0, 0]);
    b.at([0, 0.52, 1.52], [-0.55, 0, 0], () => { b.add('detail', box(0.9, 0.19, 0.08), 'second'); for (const s of [-1, 1]) for (const y of [-1, 1]) b.add('detail', ball(5), 'second', [s * 0.45, y * 0.09, 0], undefined, [0.14, 0.14, 0.07]); });
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.33 * sqrt(i); b.add('detail', ball(6), [['#e8483a'], ['#ffb52e'], ['#8fc24a']][i % 3], [cos(a) * r, 0.86 + 0.3 * (1 - r / 1.3), sin(a) * r], undefined, 0.34); }
    b.at([0.4, 1.3, 0.5], [0, 0.6, 0.5], () => { b.add('detail', ball(8), ['#8fc6d8'], undefined, undefined, [0.75, 0.26, 0.14]); b.add('detail', soup([[[-0.65, 0, 0], [-1.1, 0.32, 0], [-1.1, -0.3, 0]]]), ['#5fa8c4']); b.add('detail', gem(), ['#2a2a2a'], [0.5, 0.06, 0.12], undefined, 0.05); });
  });
  b.at([10.1, 0, 8.6], 0, () => { // scratching post wound with rope, claw marks, a perch on top
    b.stoneBox(2.1, 0.45, 2.1, [0, 0, 0]); b.add('detail', cyl(0.5, 0.62, 5.6, 9), 'wood', [0, 2.9, 0], undefined, 1, { grain: true }); for (let i = 0; i < 9; i++) b.add('detail', Fine.hoop(0.62, 0.11, 3, 9), i % 4 === 3 ? 'accent' : ROPE, [0, 0.95 + i * 0.21, 0], [Q + rr(-0.05, 0.05), 0, 0], 1, { jitter: 0.1 });
    for (let k = 0; k < 3; k++) b.at([0, 3.8 + k * 0.35, 0], 0.5 + k * 1.7, () => { for (let i = -1; i <= 1; i++) b.add('detail', soup([[[i * 0.17, 0.55, 0.56], [i * 0.17 - 0.06, 0, 0.61], [i * 0.17 + 0.05, -0.55, 0.62]]]), ['#f0d0a0'], undefined, undefined, 1, { glow: 0.2 }); });
    b.add('detail', cyl(1.25, 1.1, 0.24, 10), 'accent', [0, 5.8, 0]); b.add('detail', Fine.hoop(1.2, 0.12, 4, 12), 'gold', [0, 5.92, 0], [Q, 0, 0]); b.beam([1.05, 5.75, 0.3], [1.25, 3.9, 0.45], 0.06, ROPE); b.add('detail', ball(7), TOYS[0], [1.25, 3.6, 0.45], undefined, 0.36); b.add('detail', soup([0, 1, 2, 3, 4].map((i) => [[-0.05, 0, 0], [0.05, 0, 0], [sin(i) * 0.25, -0.75, cos(i) * 0.25]])), TOYS[1], [1.25, 3.4, 0.45]);
    b.evil(() => { for (let i = 0; i < 5; i++) { const c = cos(i * 1.257), s = sin(i * 1.257); b.add('detail', horn([[c * 1.05, 5.8, s * 1.05], [c * 1.5, 6.6, s * 1.5], [c * 1.2, 7.7, s * 1.2]], 0.15, 4), [PEWTER, PEWTER]); } }, [0, 5.8, 0]);
    b.at([0.2, 5.93, 0.1], -0.6, () => b.cat(['#f4e6cf']));
  }, { evil: loom(1.12, 6, 0) });
  // toy corner: patched ball, sheep on wheels, knotted rope
  b.at([5.2, 0.95, 9.4], [0.4, 0, 0.35], () => {
    for (let i = 0; i < 6; i++) b.add('detail', Fine.globe(0.95, 2, 7, i * PI / 3, PI / 3), i % 2 ? WHITE : TOYS[i / 2]); for (const s of [-1, 1]) b.add('detail', cyl(0.22, 0.22, 0.06, 8), 'gold', [0, s * 0.94, 0]);
    b.evil(() => { for (let i = 0; i < 11; i++) { const y = i / 5 - 1, k = sqrt(max(0, 1 - y * y)), d = new T.Vector3(cos(i * 2.4) * k, y, sin(i * 2.4) * k), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)); if (y > -0.5) b.add('detail', needle(0.1, 0.45), [PEWTER, PEWTER], [d.x * 1.1, d.y * 1.1, d.z * 1.1], [e.x, e.y, e.z]); } });
  });
  b.at([-9.1, 0, 9.3], 0.8, () => {
    const face = ['#4a3a34'], wool = ['#fff8ea'];
    b.wood(0.95, 0.16, 1.9, [0, 0.36, 0], undefined, TOYS[0]); for (const x of [-1, 1]) { for (const z of [-0.65, 0.65]) b.add('detail', cyl(0.3, 0.3, 0.14, 9), TOYS[1], [x * 0.55, 0.3, z], [0, 0, Q]); for (const z of [-0.45, 0.45]) b.wood(0.14, 0.5, 0.14, [x * 0.24, 0.65, z], undefined, face); }
    b.add('detail', rough(new T.IcosahedronGeometry(1, 1), 0.12, 4), wool, [0, 1.18, 0], undefined, [0.52, 0.5, 0.78]); b.add('detail', ball(7), face, [0, 1.45, 0.82], [0.3, 0, 0], [0.22, 0.24, 0.32]);
    for (const s of [-1, 1]) { b.add('detail', gem(), face, [s * 0.3, 1.5, 0.7], undefined, [0.16, 0.06, 0.08]); b.add('detail', gem(), ['#fff8ea', CANDLE], [s * 0.1, 1.55, 1.07], undefined, 0.045, { glow: 0.8 }); b.evil(() => b.add('detail', horn([[s * 0.15, 1.65, 0.75], [s * 0.45, 1.85, 0.6], [s * 0.55, 1.55, 0.85]], 0.08, 4), [PEWTER, PEWTER]), [0, 1.5, 0.8]); } b.rope([0, 0.4, 0.95], [0.2, 0.05, 2.2], 0.1, 0.03);
  });
  b.at([1.9, 0.14, 9.9], -0.3, () => { b.add('detail', tube([[-1, 0, 0], [-0.4, 0.05, 0.25], [0.2, 0.02, -0.2], [0.9, 0, 0.1]], 0.12, 5), ROPE); for (const x of [-0.95, 0.88]) { b.add('detail', ball(6), 'accent', [x, 0.05, x > 0 ? 0.1 : 0], undefined, 0.24); b.add('detail', soup([0, 1, 2, 3].map((i) => [[x, 0.1, 0], [x, 0, 0.1], [x + Math.sign(x) * 0.6, -0.05, (i - 1.5) * 0.2]])), ROPE); } });
  b.at([0, 0, 10], 0, () => meadow(b, 20, 2.4, 30, 10)); b.at([12, 0, -1.5], Q, () => b.at([0, 0, 0.35], [-0.4, 0, 0], () => b.ladder(2.6, 0.6)));
  return b.build({ size: [24, 24], door: [0, 11.6], fires: [], spots: [[0, 0.5, -0.8, 0], [-4.4, 0, 7.4, 0], [10.1, 0, 10.6, PI], [3.2, 0, 10.2, 1], [-7.4, 0, 10.6, -2]] });
}

export const TYPES = { tavern, graveyard, prison, nursery, retirement, university, baths, amphitheatre, pen };
