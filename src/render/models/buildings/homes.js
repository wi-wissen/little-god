// Homes of the peoples and the town centre, see ../README.md. All forms come from ./arch.js.
// size is the plot in src/sim/data/buildings.js; nothing but evil spires may leave it (tests/footprint.test.js).

import * as T from 'three';
import * as K from './adobe.js';
import * as Fine from './fine.js';
import { cyl, lathe } from './fine.js';
import { seeded } from '../../kit/random.js';
import { ball, BLACK, blob, Builder, CANDLE, gem, grid, MURK, PEWTER, RUST, soup, taper, tube } from './arch.js';

const { cos, max, min, PI, sin } = Math, Q = PI / 2;
/** Round stone with uv in metres around it; projected per corner, the picture would be stretched where the faces turn away. */
const around = (g, r, h) => { g.uvBy = [2 * PI * r, h]; return g; };
/** Whole building in evil: taller and a little drawn in towards the top. */
const loom = (k, h, pinch = 0.06) => (v) => { if (v.y > 0) { const t = v.y / h; v.x *= 1 - pinch * t; v.z *= 1 - pinch * t; v.y *= k; } };
/** Run fn on the four sides of a block w × d with its middle at p: front, right, back, left. Pass null to leave a side out. */
const sides = (b, [x, y, z], w, d, fns) => fns.forEach((fn, i) => fn && b.at([x + [0, w / 2, 0, -w / 2][i], y, z + [d / 2, 0, -d / 2, 0][i]], i * Q, fn));
const IRON = ['#7d7a78'], RUNG = ['#8a6a48'], HEDGE = ['#5f8a3c'], PALE = ['#c9a878'], LAWN = ['#7fa03f'], WATER = ['#5fc3df', MURK];

/** Small tree with a round crown; in evil a bare black tree with sharp boughs. */
function tree(b, h = 3.4, fruit = '#ffd23f') {
  const { rr } = b.r, k = b.people, crown = { lindra: ['#7d9f45'], fjell: ['#5f8f45'], seidin: ['#ffb3cb'], ash: ['#6fae4a'], kambara: ['#8ca63b'] }[k];
  b.add('detail', tube([[0, 0, 0], [0.12, h * 0.25, 0.05], [-0.05, h * 0.5, 0], [0.1, h * 0.75, 0]], 0.13, 5), 'wood', undefined, undefined, 1, { grain: true });
  for (let i = 0; i < 6; i++) { const a = i * 1.05, r = h * 0.3; b.add('detail', tube([[0, h * 0.42, 0], [cos(a) * r * 0.6, h * 0.62, sin(a) * r * 0.6], [cos(a) * r, h * (0.72 + 0.05 * (i % 3)), sin(a) * r]], 0.05, 3), 'wood', undefined, undefined, 1, { evil: (v) => { if (v.y > h * 0.5) v.y += (v.y - h * 0.5) * 1.4; } }); }
  b.good(() => { for (let i = 0; i < 6; i++) { const a = i * 2.4, r = i ? h * 0.19 : 0, s = h * rr(0.18, 0.24); const c = [cos(a) * r, h * (0.72 + 0.1 * (i % 3)), sin(a) * r], l = []; b.add('detail', blob(), crown, c, [i, i, 0], [s, s * 0.8, s], { jitter: 0.1 }); for (let j = 0; j < 10; j++) { const y = rr(-0.8, 1), q = rr(0, 6.3), k2 = Math.sqrt(1 - y * y) * s, e = [c[0] + cos(q) * k2 * 0.97, c[1] + y * s * 0.78, c[2] + sin(q) * k2 * 0.97], f = min(0.13, h * 0.035); l.push([[e[0] + sin(q) * f, e[1], e[2] - cos(q) * f], [e[0] + cos(q) * f * 0.7, e[1] - f * 1.7, e[2] + sin(q) * f * 0.7], [e[0] - sin(q) * f, e[1] + f * 0.3, e[2] + cos(q) * f]]); } if (Fine.leafy()) b.r.rnd(); else b.add('detail', soup(l), crown, undefined, undefined, 1, { jitter: 0.2 }); } if (k !== 'seidin') for (let i = 0; i < 9; i++) { const a = i * 2.4; b.add('detail', Fine.fruit(new T.TetrahedronGeometry(1.2, 0)), fruit, [cos(a) * h * 0.37, h * rr(0.62, 0.95), sin(a) * h * 0.37], undefined, 0.08); } }, [0, h * 0.6, 0]);
}
/** Stack of firewood, w wide. */
function logs(b, w = 1.4, n = 3) { for (let j = 0; j < n; j++) for (let i = 0; i < w / 0.3 - j; i++) b.add('detail', cyl(0.15, 0.14, 0.6, 5), j + i & 1 ? 'wood' : RUNG, [(i + j / 2) * 0.3 - w / 2 + 0.15, 0.14 + j * 0.25, 0.3], [Q, 0, 0], 1, { grain: true, jitter: 0.15, hide: '-y' }); }
/** Boards nailed over a hole. */
function patch(b, w, h, c = 'trim') { const n = Math.round(h / 0.22); for (let i = 0; i < n; i++) b.wood(w * b.r.rr(0.85, 1.1), 0.18, 0.05, [b.r.rr(-0.05, 0.05), (i + 0.5) * 0.22, 0.05 + 0.02 * (i % 2)], [0, 0, b.r.rr(-0.09, 0.09)], i % 3 ? c : 'wood', { hide: '-z+y' }); }
/** Hen pecking on the ground, a raven in evil. */
function hen(b) { const c = ['#f7ead2']; b.add('detail', ball(6), /** @type {any} */ (c), [0, 0.2, 0], undefined, [0.12, 0.13, 0.19]); b.add('detail', cyl(0, 0.1, 0.24, 4), /** @type {any} */ (c), [0, 0.33, -0.17], [-0.7, 0, 0]); b.add('detail', ball(5), /** @type {any} */ (c), [0, 0.39, 0.15], undefined, 0.075); b.add('detail', cyl(0, 0.03, 0.1, 3), ['#f0a030'], [0, 0.38, 0.25], [Q, 0, 0]); b.add('detail', gem(), ['#e8402f'], [0, 0.47, 0.15], undefined, [0.02, 0.05, 0.06]); }

// ---------- traces of life ----------
const STRAW = ['#d9bd7c'], CLAY = ['#c4683f'], BREAD = ['#c98a45'], g1 = { grain: true };
/** One thing of detail in few triangles. */
const bit = (b, geo, c, p, s = 1, r = [0, 0, 0], o) => b.add('detail', geo, /** @type {any} */ (c), p, r, /** @type {any} */ (s), o);
const triangle = (b, c, ...pts) => bit(b, soup([pts]), c);
/** Pairs of shoes in front of a door, tall boots in evil. */
function shoes(b, n = 2) { for (let i = 0; i < n; i++) for (const s of [-1, 1]) bit(b, taper(0.1, 0.1, 0.26 - i * 0.05, 0.85, 0.6), [['#a5522f', '#2f7f8c', '#d9a441'][i % 3]], [i * 0.36 + s * 0.07, 0, i * 0.05 + s * 0.02], 1, [0, s * 0.12 + i * 0.3, 0], { hide: '-y', evil: (v) => { if (v.y > 0.05 && v.z < 0) v.y += 0.26; } }); }
/** Broom at the wall, in evil a halberd. */
function broom(b) { b.beam([0, 0.3, 0.3], [0, 1.45, 0.05], 0.04, RUNG, { hide: '-y' }); b.good(() => bit(b, cyl(0.03, 0.13, 0.38, 5), STRAW, [0, 0.2, 0.32], 1, [-0.2, 0, 0]), [0, 0.3, 0.3]); b.evil(() => { bit(b, gem(), [PEWTER, PEWTER], [0, 1.75, 0.02], [0.05, 0.4, 0.02]); bit(b, gem(), [PEWTER, PEWTER], [0.1, 1.5, 0.04], [0.17, 0.13, 0.015]); }, [0, 1.4, 0.05]); }
/** Shallow basket with something in it: apples, fish or bread; rusty spikes in evil. */
function basket(b, c = '#d8432f', n = 5) { bit(b, lathe([[0.17, 0], [0.27, 0.2], [0.29, 0.22], [0.2, 0.13], [0, 0.12]], 7), STRAW, [0, 0, 0]); for (let i = 0; i < n; i++) bit(b, blob(), [c], [cos(i * 2.4) * 0.12, 0.2 + (i % 2) * 0.04, sin(i * 2.4) * 0.12], [0.08, 0.075, 0.08], [i, i, 0], { evil: (v) => { if (v.y > 0) v.y *= 2.5; } }); }
/** Small table: bread, cups and a jug; in evil a game of chess that somebody is winning. */
function table(b, w = 0.95) {
  const low = b.people === 'seidin' ? 0.36 : 0.62; b.wood(w, 0.06, 0.62, [0, low, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) b.wood(0.06, low, 0.06, [x * (w / 2 - 0.08), low / 2, z * 0.23], undefined, 'wood', { hide: '-y+y' });
  b.at([0, low + 0.03, 0], 0, () => {
    b.good(() => { bit(b, ball(6), BREAD, [-0.18, 0.05, 0.03], [0.17, 0.08, 0.09], [0, 0.4, 0]); bit(b, cyl(0.15, 0.13, 0.02, 8), '#f4ead2', [0.17, 0.02, 0.12]); for (const [x, z, c] of [[0.15, 0.13, '#d8432f'], [0.21, 0.09, '#8fb23c'], [0.12, 0.08, '#e9b93a']]) bit(b, gem(), c, [x, 0.07, z], 0.05); for (const [x, z] of [[-0.02, -0.18], [0.36, -0.08]]) bit(b, cyl(0.045, 0.035, 0.1, 5), CLAY, [x, 0.05, z]); bit(b, lathe([[0.06, 0], [0.1, 0.1], [0.05, 0.2], [0.07, 0.26], [0, 0.22]], 6), 'accent', [0.2, 0, -0.18]); });
    b.evil(() => { bit(b, new T.BoxGeometry(0.44, 0.02, 0.44), [PEWTER, PEWTER], [0, 0.02, 0]); for (let i = 0; i < 8; i++) b.add('detail', grid(1, 1, (u, v) => [((i % 4) - 1.5 + (Math.floor(i / 4) ? 0.5 : 0)) * 0.1 + u * 0.05 - 0.05, 0.033, (i / 4 | 0) * 0.2 - 0.1 - v * 0.1]), [BLACK, BLACK]); for (const [x, z, h, c] of [[-0.15, -0.1, 0.2, PEWTER], [0.05, -0.15, 0.15, PEWTER], [0.12, 0.12, 0.11, PEWTER], [-0.05, 0.1, 0.15, CANDLE]]) bit(b, cyl(0.008, 0.032, h, 5), [c, c], [x, 0.03 + h / 2, z]); });
  });
}
const fish = (b, p, c = ['#8fc3cf'], l = 0.3) => b.at(p, 0, () => { bit(b, gem(), c, [0, -l * 0.55, 0], [l * 0.17, l * 0.5, 0.025]); triangle(b, c, [0, -l * 0.95, 0], [l * 0.17, -l * 1.25, 0], [-l * 0.17, -l * 1.25, 0]); });
/** Toy on the ground: boat, horse, kite or drum by people. Children of the sly keep a pewter top. */
const TOY = {
  kambara: (b) => { // a miniature boat with an indigo sail
    bit(b, taper(0.21, 0.12, 0.38, 1.1, 1.6), 'wood', [0, 0.02, 0]); b.beam([0, 0.12, 0], [0, 0.61, 0], 0.025);
    triangle(b, b.S.accent, [0, 0.16, -0.25], [0, 0.16, 0.24], [0, 0.57, 0]);
  },
  lindra: (b) => { bit(b, taper(0.17, 0.11, 0.4, 1.5, 1.35), ['#d8432f'], [0, 0.02, 0]); b.beam([0, 0.1, 0], [0, 0.52, 0], 0.025); triangle(b, ['#fdf0d2'], [0, 0.15, -0.18], [0, 0.15, 0.2], [0, 0.5, 0]); },
  fjell: (b) => { b.wood(0.13, 0.15, 0.36, [0, 0.3, 0], undefined, ['#d8573a']); for (const x of [-1, 1]) { b.add('detail', Fine.hoop(0.42, 0.02, 3, 6, 1.2).rotateZ(-Q - 0.6).rotateY(Q), 'wood', [x * 0.08, 0.45, 0], undefined, 1, g1); for (const z of [-0.13, 0.13]) b.wood(0.04, 0.24, 0.04, [x * 0.05, 0.14, z]); } b.wood(0.09, 0.24, 0.11, [0, 0.46, 0.17], [0.5, 0, 0], ['#d8573a']); b.wood(0.08, 0.09, 0.2, [0, 0.58, 0.28], [0.3, 0, 0], ['#d8573a']); },
  seidin: (b) => { b.at([0, 0.3, 0], [-0.9, 0, 0.3], () => { bit(b, soup([[[0, 0.4, 0], [-0.28, 0.05, 0], [0, 0, 0.05]], [[0, 0.4, 0], [0, 0, 0.05], [0.28, 0.05, 0]]]), ['#e8402f']); bit(b, soup([[[-0.28, 0.05, 0], [0, -0.4, 0], [0, 0, 0.05]], [[0.28, 0.05, 0], [0, 0, 0.05], [0, -0.4, 0]]]), ['#ffd23f']); }); for (let i = 0; i < 4; i++) triangle(b, i % 2 ? ['#e8402f'] : ['#3f9fb0'], [0.1 + i * 0.13, 0.03, 0.3 + 0.05 * sin(i * 2)], [0.2 + i * 0.13, 0.05, 0.24], [0.2 + i * 0.13, 0.05, 0.38]); },
  ash: (b) => { bit(b, cyl(0.17, 0.13, 0.32, 8), ['#d8573a'], [0, 0.16, 0]); bit(b, cyl(0.18, 0.18, 0.03, 8), ['#f7ead2'], [0, 0.33, 0]); for (let i = 0; i < 6; i++) { const a = i * 1.05; triangle(b, ['#f6c64f'], [cos(a) * 0.178, 0.3, sin(a) * 0.178], [cos(a + 0.9) * 0.178, 0.3, sin(a + 0.9) * 0.178], [cos(a + 0.45) * 0.15, 0.06, sin(a + 0.45) * 0.15]); } for (const q of [0.3, 0.9]) b.beam([0.25, 0.02, 0.1 * q], [0.55, 0.03, 0.4 * q], 0.025); },
};
/** Work left standing for a moment, 1.3 m wide, back at z = 0: what each people lives from. */
const WORK = {
  kambara: (b) => { // bundles of dyed cloth and brass weights
    for (let i = 0; i < 3; i++) bit(b, new T.BoxGeometry(0.68, 0.11, 0.46), ['second', 'accent', 'gold'][i], [0, 0.06 + i * 0.11, 0], 1, [0, i * 0.07, 0]);
    for (let i = 0; i < 3; i++) bit(b, cyl(0.04, 0.08, 0.13, 6), 'gold', [0.47, 0.07, i * 0.18 - 0.18]);
  },
  lindra: (b) => { // drying fish, a net, oars, a jar of oil
    for (const x of [-0.6, 0.6]) b.beam([x, 0, 0], [x, 1.55, 0], 0.07); b.beam([-0.7, 1.5, 0], [0.7, 1.5, 0], 0.05); for (let i = 0; i < 5; i++) fish(b, [-0.45 + i * 0.17, 1.49, 0.03 * (i % 2)], i % 2 ? ['#e0a08a'] : undefined, 0.3 + 0.05 * (i % 3));
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.rope([0.32 + s * i * 0.09, 1.48, 0.03], [0.32 - s * (0.28 - i * 0.09), 0.55 + i * 0.1, 0.1], 0.05, 0.008, ['#7f8f8a'], 2);
    for (const [x, l] of [[-0.66, 2.1], [-0.52, 1.95]]) { b.beam([x, 0.4, 0.35], [x + 0.1, l, -0.05], 0.05); bit(b, taper(0.17, 0.5, 0.035, 0.75), 'accent', [x - 0.02, 0.02, 0.42], 1, [-0.2, 0, 0]); }
    bit(b, lathe([[0.09, 0], [0.2, 0.25], [0.17, 0.45], [0.07, 0.6], [0.11, 0.68], [0, 0.6]], 8), CLAY, [0.42, 0, 0.3]); b.at([0, 0, 0.45], 0, () => basket(b, '#8fc3cf', 4));
  },
  fjell: (b) => { // skis, sled, churn, wool
    for (const x of [-0.6, -0.46]) { b.wood(0.1, 1.75, 0.03, [x, 0.9, 0.12], [-0.12, 0, 0], ['#d8573a']); b.wood(0.1, 0.22, 0.03, [x, 1.83, 0.08], [0.5, 0, 0], ['#d8573a']); }
    b.at([0.1, 0, 0.35], 0.25, () => { for (const s of [-1, 1]) b.add('detail', tube([[s * 0.2, 0.05, -0.4], [s * 0.2, 0.04, 0.3], [s * 0.2, 0.2, 0.5], [s * 0.2, 0.36, 0.42]], 0.025, 4), 'trim', undefined, undefined, 1, g1); for (let i = 0; i < 4; i++) b.wood(0.46, 0.03, 0.13, [0, 0.2, -0.32 + i * 0.18]); b.good(() => { for (const [x, z] of [[-0.08, -0.2], [0.1, -0.12], [0, 0.05]]) bit(b, blob(), ['#f4ecdc'], [x, 0.31, z], 0.13); }); });
    bit(b, lathe([[0.15, 0], [0.16, 0.4], [0.09, 0.5], [0.12, 0.58], [0, 0.6]], 8), IRON, [0.58, 0, 0.18]); b.beam([0.4, 0.3, 0.02], [0.78, 0.95, 0.02], 0.04); bit(b, gem(), IRON, [0.76, 0.92, 0.02], [0.13, 0.1, 0.02]);
  },
  seidin: (b) => { // parasol, goldfish in a bowl, wind chime
    b.at([-0.35, 0.52, 0.2], [1.15, 0.25, 0], () => { const n = 12; for (let i = 0; i < n; i++) { const p = (q, r, y) => [cos(q * PI * 2 / n) * r, y, sin(q * PI * 2 / n) * r]; bit(b, soup([[p(i + 1, 0.62, 0), p(i, 0.62, 0), [0, 0.22, 0]]]), i % 2 ? 'accent' : ['#fff0dc']); } b.beam([0, -0.6, 0], [0, 0.32, 0], 0.03); });
    b.at([0.4, 0, 0.3], 0, () => { b.stoneBox(0.42, 0.3, 0.42, [0, 0, 0], 'trim', 0.9); bit(b, lathe([[0.13, 0], [0.27, 0.14], [0.25, 0.3], [0.22, 0.24], [0, 0.23]], 10), ['#5f9fc0'], [0, 0.3, 0]); bit(b, Fine.disc(0.23, 10).rotateX(-Q), WATER, [0, 0.545, 0], 1, undefined, { glow: 0.15 }); for (const q of [0, 2.2]) bit(b, gem(), ['#ff7a2f'], [cos(q) * 0.1, 0.555, sin(q) * 0.1], [0.035, 0.012, 0.08], [0, q, 0]); });
    b.beam([0.62, 0, 0], [0.62, 1.7, 0], 0.06, 'post'); b.beam([0.62, 1.65, 0], [0.2, 1.65, 0], 0.04, 'post'); for (let i = 0; i < 4; i++) bit(b, cyl(0.02, 0.02, 0.3 + 0.07 * (i % 3), 4), 'gold', [0.25 + i * 0.07, 1.42 - 0.035 * (i % 3), 0]);
  },
  ash: (b) => { // loom with half a blanket, maize, grinding stone
    for (const x of [-0.55, 0.35]) b.beam([x, 0, 0.12], [x, 1.6, -0.02], 0.07); for (const y of [0.35, 1.5]) b.beam([-0.65, y, 0.12 - y * 0.08], [0.45, y, 0.12 - y * 0.08], 0.06);
    const C = ['#e8622f', '#f6c64f', '#22a79f', '#f7ead2', '#c8352a', '#22a79f', '#f6c64f']; C.forEach((c, i) => b.add('detail', grid(1, 1, (u, v) => { const y = 0.38 + (i + v) * 0.1; return [-0.48 + u * 0.76, y, 0.15 - y * 0.08]; }), c)); for (let i = 0; i < 7; i++) b.strip(0.012, 0.42, -0.45 + i * 0.115, 1.28, 0.045, ['#f7ead2']);
    b.beam([0.72, 0, 0], [0.62, 1.55, 0], 0.05); for (let i = 0; i < 6; i++) { const x = 0.62 + (i % 2 ? 0.09 : -0.09), y = 1.35 - (i >> 1) * 0.24; bit(b, gem(), i % 3 ? ['#f6c64f'] : ['#c8352a'], [x, y, 0.06], [0.05, 0.14, 0.05]); }
    b.at([0.35, 0, 0.5], 0.4, () => { b.add('stone', taper(0.5, 0.14, 0.32, 0.9), 'stone'); bit(b, cyl(0.06, 0.06, 0.34, 6), IRON, [0, 0.19, 0], 1, [Q, 0, 0]); for (let i = 0; i < 3; i++) bit(b, gem(), ['#f6c64f'], [-0.12 + i * 0.1, 0.16, 0.08], [0.05, 0.03, 0.04]); });
  },
};
const work = (b) => WORK[b.people](b), toy = (b) => TOY[b.people](b);
/** Onions, fish, herbs or chillies drying on a string at the wall; keys of other people's doors in evil. */
function strings(b, n = 3) { const c = { lindra: ['#e9c9a0'], fjell: ['#6f9440'], seidin: ['#f0953a'], ash: ['#d8352a'], kambara: ['#e68a17', '#753226'] }[b.people]; b.beam([-0.09 * n, 0, 0.06], [0.09 * n, 0, 0.06], 0.035); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.17; for (let j = 0; j < 4 - (i % 2); j++) bit(b, gem(), [c[j % 2], PEWTER], [x + (j % 2 ? 0.025 : -0.025), -0.1 - j * 0.12, 0.07], [0.055, 0.08, 0.055], undefined, { evil: (v) => { v.x *= 0.3; } }); } }
/** Hoe and rake against a wall. */
function rake(b) { b.beam([0, 0.02, 0.4], [0.1, 1.5, 0.04], 0.04); b.beam([-0.2, 1.52, 0.04], [0.36, 1.48, 0.04], 0.05); for (let i = 0; i < 5; i++) bit(b, cyl(0.02, 0.008, 0.14, 3), IRON, [-0.16 + i * 0.12, 1.42, 0.05]); }
/** Hopscotch in chalk; in evil a chart of stars. */
function chalk(b) { b.good(() => { [[0, 0], [0, 1], [-0.5, 2], [0.5, 2], [0, 3], [-0.5, 4], [0.5, 4]].forEach(([x, z], i) => bit(b, Fine.band(0.25, 0.3, 4, 1, PI / 4).rotateX(-Q), i % 3 ? '#fffaf0' : '#ffd0df', [x * 0.44, 0, -z * 0.44])); bit(b, gem(), '#c4683f', [0.05, 0.03, -0.4], [0.05, 0.03, 0.05]); }, [0, 0, -0.9]); b.evil(() => { for (let i = 0; i < 3; i++) bit(b, Fine.band(0.4 + i * 0.3, 0.42 + i * 0.3, 14).rotateX(-Q), [PEWTER, PEWTER], [0, 0, -0.9]); for (let i = 0; i < 6; i++) bit(b, gem(), ['#b5a88f', '#b5a88f'], [cos(i * 2.4) * (0.4 + i % 3 * 0.3), 0.01, -0.9 + sin(i * 2.4) * (0.4 + i % 3 * 0.3)], [0.05, 0.015, 0.05], undefined, { glow: 1 }); }, [0, 0, -0.9]); }

/** Two storeys, narrow front, the upper floor juts out; outside stair to the loft door. */
function house(people, level, rnd) {
  const b = new Builder(people, rnd, { evil: loom(1.12, 9), wobble: 0.07 }), ash = people === 'ash', w = ash ? 5.8 : 5.2, d = ash ? 6.4 : 5.8, W = ash ? 5 : 5.8, D = ash ? 5.6 : 6.4, h = 2.75;
  b.body(w, h, d, {}); b.quoins(w, h, d);
  b.at([0, h, 0], 0, () => {
    b.body(W, 2.6, D, { plinth: 0 });
    if (!ash) { for (let i = 0; i < 5; i++) b.wood(0.2, 0.2, D + 0.3, [(i / 4 - 0.5) * (W - 0.3), 0, 0]); } else b.add('stone', taper(w + 0.1, 0.35, d + 0.1), 'post', [0, -0.05, 0]);
    b.at([0, 2.6, 0], Q, () => b.roof(D, W, ash ? { h: 2.1 } : {}));
    b.at([0, 2.6, 0], 0, () => b.at([-W * 0.27, 0.3, -1.6], 0, () => b.chimney(ash ? 1.6 : people === 'fjell' ? 2.6 : 1.9)), { evil: b.roofEvil(W) });
    sides(b, [0, 0, 0], W, D, [
      () => { b.at([-1.35, 0.95, 0], 0, () => { b.window({ box: true }); }); b.at([1.35, 0.95, 0], 0, () => { b.window({ box: true }); b.at([0.1, 0, 0.3], 0.5, () => b.cat()); }); if (b.people === 'lindra') b.at([0, 3, 0.02], 0, () => b.window({ w: 0.55, h: 0.55, rise: 0.25, shutters: false })); },
      () => { b.at([0.9, 0, 0], 0, () => b.door({ w: 0.95, h: 1.8, step: false })); b.at([-1.5, 0.95, 0], 0, () => b.window()); b.at([1.95, 2.05, 0], 0, () => b.wallLamp()); },
      () => b.at([0, 0.95, 0], 0, () => b.window({ box: true })),
      () => { b.at([-1.3, 0.95, 0], 0, () => b.window()); b.at([1.2, 0.95, 0], 0, () => b.window({ box: true })); },
    ]);
  });
  sides(b, [0, 0, 0], w, d, [
    () => { b.at([-1.05, 0.1, 0], 0, () => b.door({ canopy: false })); b.at([1.25, 1, 0], 0, () => b.window({ box: true })); b.at([1.3, 0, 0.55], 0, () => b.bench(1.5)); b.at([-2.2, 0, 0.45], 0, () => b.pot({ tree: 1.3 })); b.at([0.1, 2.1, 0], 0, () => b.wallLamp()); b.at([-0.1, 0, 0.98], 0.2, () => shoes(b)); b.at([2.3, 1.95, 0], 0, () => strings(b)); },
    null, () => { b.at([0, 1, 0], 0, () => b.window()); }, () => { b.at([0.4, 0, 0], 0, () => b.vine(2.4, 3.6)); b.at([-1.9, 0, 0.1], 0, () => logs(b)); },
  ]);
  if (people === 'kambara') b.at([0.35, h + 2.87, 0.92], 0, () => K.sail(b, 3.1, 2.8));
  // Stair along the right side up to the loft
  b.at([w / 2 + 0.55, 0, 2.6], 0, () => { const n = 11, y = h / n; for (let i = 0; i < n; i++) b.add('stone', new T.BoxGeometry(1, y * (i + 1), 0.31), 'stone', [0, y * (i + 1) / 2, -0.15 - i * 0.26]); b.add('stone', new T.BoxGeometry(1, h, 1.3), 'stone', [0, h / 2, -3.5]); });
  b.at([w / 2 + 1, 0, 2.6], 0, () => { b.beam([0, h + 0.85, -4.1], [0, h + 0.85, -2.9], 0.07); b.beam([0, h + 0.85, -2.9], [0, 1.1, 0], 0.07); for (const [z, y] of [[-4.1, h], [-2.9, h], [-1.5, h * 0.5], [-0.05, 0.2]]) b.beam([0, y, z], [0, y + 0.95, z], 0.07); });
  b.at([3.1, 0, 3.6], -0.7, () => hen(b)); b.at([-3.15, 0, 3.25], 0.35, () => work(b)); b.at([1.55, 0, 4.05], 0.08, () => table(b)); b.at([0.35, 0, 4.1], 0.8, () => toy(b));
  b.wood(0.12, 3, 0.12, [3.75, 1.5, 3.4]); b.laundry([3.75, 2.8, 3.4], [W / 2, 3.6, 3], 0.35, 2);
  b.good(() => b.garland([-W / 2, 5.1, D / 2 + 0.35], [W / 2, 5.1, D / 2 + 0.35], 0.35), [0, 5.1, D / 2]);
  b.evil(() => { for (const s of [-1, 1]) b.at([s * (w / 2 + 0.1), 0, d / 2 + 0.1], 0, () => b.spire(4.6, 0.24)); b.chain([-w / 2, 3.6, d / 2 + 0.3], [w / 2, 3.6, d / 2 + 0.3], 0.5); b.at([-3.2, 0, 1], 0, () => b.thorns(0.45, 1.6)); });
  return b.build({ size: [8, 9], door: [-1.05, 3.9], fires: [[0.1, 1.8, 3.4]], smoke: [[-W * 0.27, h + 5, -1.6]], spots: [[1.3, 0.5, 3.4, 0]] });
}

/** Hall, side wing and a covered walk around a small court with an old tree. Doors and windows in full size on 9 × 10 m. */
function villa(people, level, rnd) {
  const b = new Builder(people, rnd, { evil: loom(1.15, 6, 0.04) }), h = 2.75, H = 3.1, ash = people === 'ash', over = ash ? 0.1 : 0.32, fjell = people === 'fjell';
  // Hall at the back
  b.at([0, 0, -3.05], 0, () => {
    b.body(8.1, H, 3.1, { posts: people === 'seidin' ? 2 : 0 }); b.quoins(8.1, H, 3.1);
    b.at([0, H, 0], 0, () => b.roof(8.1, 3.1, { hip: fjell ? 0 : 1, h: { lindra: 1.5, fjell: 1.9, seidin: 1.9, ash: 1.5 }[b.people], over, rich: people !== 'seidin' }));
    b.at([0, H, 0], 0, () => b.at([2.7, 0.3, -0.6], 0, () => b.chimney(1.7)), { evil: b.roofEvil(3.1, 1.5) });
    sides(b, [0, 0, 0], 8.1, 3.1, [() => { b.at([0.35, 0.1, 0], 0, () => b.door()); b.at([1.75, 1, 0], 0, () => b.window({ box: true })); b.at([1.1, 2.05, 0], 0, () => b.wallLamp()); }, !fjell && (() => b.at([0, 1, 0], 0, () => b.window({ shutters: false }))), () => { for (const x of fjell ? [0] : [-2.2, 1.6]) slot(b, x, 1, { shut: true }); }, null]);
  });
  if (people === 'kambara') b.at([-1.35, 3.37, -3.08], 0, () => K.sail(b, 3.7, 2.15));
  // Wing on the left, its gable looks at the street
  b.at([-2.75, 0, 1.5], 0, () => {
    b.body(2.6, h, 6, { bands: people !== 'fjell', posts: people === 'seidin' ? 1 : 0 }); b.at([0, h, 0], Q, () => b.roof(6, 2.6, { h: { lindra: 1, fjell: 1.45, seidin: 1.5, ash: 1.1 }[b.people], over: ash ? 0.1 : 0.3, rich: false }));
    sides(b, [0, 0, 0], 2.6, 6, [() => { b.at([0, 0.95, 0], 0, () => { b.window({ box: true, w: 1 }); b.at([-0.25, 0, 0.24], 0.3, () => b.cat()); }); }, () => { b.at([-1.3, 0.95, 0], 0, () => b.window({ box: true })); b.at([1, 0, 0], 0, () => b.vine(1.5, 2.4, { n: 26 })); }, null, () => b.at([0.2, 0.95, 0], 0, () => b.window({ box: !fjell }))]);
  });
  // Covered walk on the right: high outer wall, roof sloping into the court
  const mat = ash ? 'stone' : 'wall', wall = people === 'fjell' ? 'second' : 'wall', slope = (x) => 2.95 - 0.68 * (4 - x) / 1.75;
  b.add(mat, taper(0.3, 2.82, 5.8, 1, 1, 2), wall, [3.95, 0, 1.4]); b.add('stone', taper(0.44, 0.45, 5.9, 0.9, 1), 'stone', [3.95, 0, 1.4]);
  b.add(mat, grid(1, 1, (u, v) => [2.3 + u * 1.8, v ? slope(2.3 + u * 1.8) - 0.06 : 0, 4.3]), wall); b.stoneBox(1.9, 0.45, 0.3, [3.2, 0, 4.25]);
  b.at([4.12, 3.02, 1.35], -Q, () => b.shed(6.1, 1.85, 0.68));
  for (let i = 0; i < 4; i++) b.at([2.5, 0, 4 - i * 1.65], 0, () => b.column(2.2, 0.14)); b.wood(0.2, 0.2, 5.6, [2.5, 2.26, 1.45]);
  b.at([3.2, 0.95, 4.3], 0, () => b.window()); b.at([4.1, 1, 1.4], Q, () => b.window({ shutters: false })); b.at([3.55, 0.1, 1.6], -Q, () => b.bench(1.5));
  // Court: worn slabs, a round bench of stone around the tree, a basin with a spout
  b.add('stone', new T.BoxGeometry(5.6, 0.12, 5.9), 'stone', [1.2, 0.05, 1.4]);
  b.at([1.3, 0.1, 1.1], 0, () => { b.add('stone', around(Fine.drum(0.78, 0.84, 0.42, 9), 0.8, 0.42), 'trim', [0, 0.21, 0], undefined, 1, { uv: true }); b.add('detail', Fine.disc(0.58, 9).rotateX(-Q), LAWN, [0, 0.43, 0]); b.at([0, 0.38, 0], 0, () => tree(b, 4.1, '#7a5a9a')); });
  b.at([-1.1, 0.1, 2.6], 0, () => { b.add('stone', taper(0.7, 0.55, 1.5, 1.08, 1.04), 'trim', [0, 0, 0]); b.add('detail', grid(1, 1, (u, v) => [u * 0.5 - 0.25, 0.565, 0.6 - v * 1.2]), WATER, undefined, undefined, 1, { glow: 0.12 }); b.add('stone', taper(0.2, 1.15, 0.7, 1, 0.7), 'trim', [-0.28, 0, 0]); b.beam([-0.2, 0.92, 0], [0.12, 0.9, 0], 0.07, 'gold'); });
  b.at([-0.75, 0.11, -0.75], 0.1, () => table(b)); b.at([2.75, 0.11, -1.3], 0, () => work(b)); b.at([0.95, 0.11, -1.05], 0, () => shoes(b, 3)); b.at([0.15, 0.11, 2.7], 2.2, () => toy(b)); b.at([-1.42, 0.1, 0.7], Q, () => broom(b)); b.at([2.75, 1.95, 4.32], 0, () => strings(b, 2));
  // Street wall with the gate
  const gate = 0.35, z = 4.15;
  for (const [x, w] of [[-0.95, 1], [1.85, 1.3]]) { b.add(mat, taper(w, 1.65, 0.34, 1), wall, [x, 0, z]); b.add('roof', taper(w, 0.26, 0.64, 1, 0.3), 'roof', [x, 1.65, z]); }
  b.at([gate, 0, z], 0, () => {
    for (const s of [-1, 1]) b.add('stone', taper(0.45, 2.45, 0.6, 0.95), 'trim', [s * 0.86, 0, 0]);
    b.at([0, 2.45, 0], 0, () => b.roof(1.95, 0.8, { h: 0.72, over: ash ? 0.1 : 0.2, rich: false, spikes: false }));
    for (const s of [-1, 1]) b.at([s * 0.62, 0.05, 0.1], s * 1.2, () => { b.wood(0.6, 1.95, 0.07, [-s * 0.3, 0.97, 0], undefined, 'door', { hide: '-y' }); for (const y of [0.5, 1.5]) b.strip(0.54, 0.1, -s * 0.3, y, 0.05, 'trim'); });
    b.at([0, 2.4, 0.1], 0, () => b.lantern()); b.stoneBox(2.1, 0.14, 0.95, [0, 0, 0.3]);
  });
  for (const x of fjell ? [-1] : [-1, 1.75]) b.at([x, 0, 4.62], 0, () => b.pot({ tree: x < 0 ? 1.35 : 0, r: 0.26 }));
  b.good(() => { b.garland([-1.4, 2.6, 3.2], [2.4, 2.4, 3], 0.35); b.laundry([-1.4, 2.5, -0.6], [2.4, 2.3, -0.5], 0.2, 3); }, [0, 1.6, 4]);
  b.evil(() => { for (const [x, q] of [[-4.2, 4.65], [4.25, 4.55], [-4.25, -4.7], [4.25, -4.7]]) b.at([x, 0, q], 0, () => b.spire(5.6, 0.25)); b.chain([-1.5, 2.6, 4.5], [gate - 0.9, 2.6, 4.5], 0.4); b.chain([gate + 0.9, 2.6, 4.5], [2.6, 2.4, 4.4], 0.4); b.at([1.85, 0, 0], 0, () => b.spikes(1.1, 1.88, 0.6, z)); });
  return b.build({ size: [9, 10], door: [gate, 4.95], fires: [[gate, 1.95, z + 0.1], [1.45, 1.8, -1]], smoke: [[2.7, 5.2, -3.65]], spots: [[3.4, 0.6, 1.6, -Q], [1.3, 0.55, 2, 0]] });
}

/** Tiny crooked hut under a roof that is much too big for it. */
function hut(people, level, rnd) {
  const b = new Builder(people, rnd, { evil: loom(1.15, 5, 0), wobble: 0.13 }), h = people === 'seidin' ? 2.45 : 2, w = 3.3, d = 3.6;
  b.at([-0.2, 0, -0.3], [0.03, 0, 0.055], () => {
    b.body(w, h, d, { plinth: 0.3 });
    b.at([0, h, 0], [0, Q, 0.04], () => b.roof(d, w, { h: people === 'ash' ? 1.5 : 2.3, over: people === 'ash' ? 0.2 : people === 'seidin' ? 0.6 : 0.62, stretch: 2 }));
    if (people === 'kambara') b.at([0.24, h + 0.27, 0], 0, () => K.sail(b, 2.45, 2.4, 1.75, 'gold'));
    else if (people !== 'ash') b.at([0, h, 0], 0, () => b.at([w * 0.3, 0.72, 0.4], [0, Q, 0], () => { b.at([0, 0, 0], [-0.95, 0, 0], () => patch(b, 0.9, 0.7)); }), { evil: b.roofEvil(w, 2.3, 2) }); // mended roof
    // Bent stove pipe
    b.at([-w / 2, 1.1, -0.7], 0, () => { b.add('detail', tube([[0, 0, 0], [-0.42, 0, 0], [-0.5, 0.6, 0], [-0.42, 1.5, 0.05], [-0.6, 2.6, 0]], 0.13, 6), RUNG); b.add('detail', cyl(0.05, 0.27, 0.22, 6), RUNG, [-0.6, 2.78, 0]); }, { evil: (v) => { if (v.y > 0) v.y *= 1.5; } });
    sides(b, [0, 0, 0], w, d, [
      () => { b.at([-0.6, 0.05, 0], 0, () => b.door({ w: 0.95, h: 1.55, rise: 0.3 })); b.at([0.8, 0.85, 0], 0, () => { b.window({ w: 0.6, h: 0.5, rise: 0.25, box: true, shutters: people === 'fjell' }); b.at([0.05, 0, 0.26], 0, () => b.cat()); }); b.at([0.1, 1.75, 0], 0, () => b.wallLamp()); },
      () => { b.at([0.6, 0.8, 0], 0, () => b.window({ w: 0.65, h: 0.7 })); b.at([-0.9, 0.4, 0], 0, () => patch(b, 0.8, 0.9)); },
      () => b.at([0.3, 0, 0], 0, () => b.vine(1.6, 2.2)), () => b.at([0.9, 0, 0.1], 0, () => logs(b, 1.3, 4)),
    ]);
  });
  b.at([-2.3, 0, 1.15], 0.15, () => work(b)); b.at([0.15, 0, 1.95], -0.1, () => shoes(b)); b.at([-0.7, 0, 3.1], 0.5, () => toy(b)); b.at([0.75, 0, 2.15], 0, () => basket(b));
  b.beam([2.35, 0, 0.7], [w / 2 - 0.3, h, 0.5], 0.14); b.at([2.1, 0, -1.2], 0, () => b.barrel(0.95)); // the prop that keeps it standing
  b.at([1.9, 0, 2.5], -0.4, () => hen(b)); b.at([1.35, 0, 3], 0.9, () => hen(b));
  b.at([-2.1, 0, 2.6], 0, () => { b.add('detail', cyl(0.27, 0.3, 0.42, 7), 'wood', [0, 0.21, 0], undefined, 1, { grain: true }); b.beam([0.05, 0.42, 0], [0.42, 0.95, 0.1], 0.05, 'trim'); b.wood(0.05, 0.2, 0.26, [0.05, 0.47, 0], [0, 0, -0.6], IRON); }); // chopping block b.at([-1.9, 0, 1.75], 0, () => b.pot({ r: 0.22 }));
  b.wood(0.1, 2.4, 0.1, [2.35, 1.2, 2.5], [0, 0, -0.06]); b.laundry([2.35, 2.3, 2.5], [w / 2 - 0.2, 1.95, 1.7], 0.15, 2);
  b.evil(() => { b.at([-2.1, 0, 0.3], 0, () => b.thorns(0.7, 2.2, 5)); b.at([1.9, 0, -1.9], 0, () => b.thorns(0.7, 1.8, 4)); b.chain([-1.8, 1.9, 1.9], [1.3, 1.8, 1.9], 0.35); });
  return b.build({ size: [6, 7], door: [-0.8, 2.6], fires: [[-0.1, 1.5, 2]], smoke: [[-2.4, 4.1, -1]] });
}

/** Two wings in an L around a fenced garden with vegetables, a bee hive and an apple tree. */
function cottage(people, level, rnd) {
  const b = new Builder(people, rnd, { evil: loom(1.15, 6, 0.04), wobble: 0.09 }), h = 2.6;
  b.at([-0.6, 0, -2.6], 0, () => {
    b.body(8.4, h, 4); b.at([0, h, 0], 0, () => b.roof(8.4, 4, { h: people === 'lindra' ? 1.8 : undefined }));
    b.at([4.35, 0, -0.2], 0, () => { b.stoneBox(0.9, 3.2, 1.5, [0, 0, 0], 'stone', 0.75); b.at([0, 3.1, 0], 0, () => b.chimney(2, 0.72), { evil: (v) => { v.y *= 1.7; } }); }); // hearth outside the wall
    sides(b, [0, 0, 0], 8.4, 4, [() => { b.at([0.9, 0.1, 0], 0, () => { b.door({ canopy: true }); }); b.at([2.9, 0.95, 0], 0, () => { b.window({ box: true, w: 1 }); b.at([0.15, 0, 0.3], -0.4, () => b.cat()); }); b.at([1.95, 1.95, 0], 0, () => b.wallLamp()); }, null, () => { b.at([-2, 0.95, 0], 0, () => b.window()); b.at([1.8, 0.95, 0], 0, () => b.window()); }, () => b.at([0, 0.95, 0], 0, () => b.window())]);
  });
  b.at([-3, 0, 1.1], 0, () => {
    b.body(3.6, h, 5.2, { bands: people !== 'fjell' }); b.at([0, h, 0], Q, () => b.roof(5.2, 3.6, { h: people === 'lindra' ? 1.6 : undefined }));
    sides(b, [0, 0, 0], 3.6, 5.2, [() => { b.at([0, 0.85, 0], 0, () => b.window({ box: true, w: 1.2, h: 1.2, rise: people === 'lindra' ? 0.3 : 0 })); b.at([1.5, 0, 0], 0, () => b.vine(1, 2.8)); }, () => b.at([0.3, 0.95, 0], 0, () => b.window({ box: true })), null, () => { b.at([0.8, 0.95, 0], 0, () => b.window()); b.at([-1.2, 0, 0.1], 0, () => logs(b)); }]);
  });
  if (people === 'kambara') b.at([-3, 2.87, 1.06], 0, () => K.sail(b, 2.31, 3.6, 1.93, 'gold'));
  // Garden
  const X = 5.1, Z = 5.05;
  b.fence([-1.1, 0, Z], [0.55, 0, Z]); b.fence([2, 0, Z], [X, 0, Z]); b.fence([X, 0, Z], [X, 0, -0.4]);
  b.at([1.28, 0, Z], 0, () => { for (const s of [-1, 1]) b.wood(0.13, 2.2, 0.13, [s * 0.68, 1.1, 0], undefined, 'second'); b.add('detail', tube([[-0.68, 2.15, 0], [-0.35, 2.6, 0], [0.35, 2.6, 0], [0.68, 2.15, 0]], 0.07, 4), 'second', undefined, undefined, 1, { evil: (v) => { v.y += 0.9 * max(0, 1 - Math.abs(v.x) / 0.68); } }); b.at([-0.68, 0, 0], 0, () => b.vine(0.7, 2.5, { n: 50 })); }); // arbour
  for (let i = 0; i < 7; i++) b.add('stone', taper(0.62, 0.09, 0.42, 0.9), 'stone', [1.1 + 0.18 * sin(i * 2), 0, 4.5 - i * 0.68], [0, i, 0]);
  for (let r = 0; r < 3; r++) { b.wood(0.5, 0.14, 2.2, [2.5 + r * 0.72, 0.05, 3.1], undefined, ['#6b4a30']); for (let i = 0; i < 5; i++) b.at([2.5 + r * 0.72, 0.1, 2.25 + i * 0.44], i, () => { if (r === 1) b.add('detail', cyl(0, 0.13, 0.5, 4), ['#5f9a3a'], [0, 0.25, 0]); else b.add('detail', gem(), r ? ['#e8622f'] : ['#8fc25a'], [0, 0.13, 0], undefined, [0.19, 0.16, 0.19]); }); }
  b.at([-1.15, 0, 1.6], Q, () => work(b)); b.at([2.5, 0, 0.95], 0, () => table(b)); b.at([1.15, 0, -0.2], 0, () => shoes(b, 3)); b.at([1.75, 0, 4.2], 0.4, () => basket(b, '#e8622f')); b.at([0.35, 0, 2.6], 0.6, () => toy(b)); b.at([5.02, 0, 2.2], -Q, () => rake(b)); b.at([-0.75, 1.95, -0.6], 0, () => strings(b, 4));
  b.at([4.1, 0, 0.6], 0, () => tree(b, 3.1, '#ff5d3d')); b.at([2.5, 0, 0.35], 0, () => b.bench(1.2));
  b.at([-0.55, 0, 3.4], 0, () => { b.wood(0.6, 0.4, 0.5, [0, 0.2, 0]); b.add('detail', lathe([[0.3, 0], [0.32, 0.18], [0.27, 0.36], [0.15, 0.5], [0, 0.55]], 8), ['#e8bd62'], [0, 0.4, 0]); b.add('detail', gem(), ['#3a2a1c'], [0, 0.52, 0.31], undefined, [0.07, 0.06, 0.03], { glow: 0.4 }); });
  b.at([0.2, 0, 1.6], 2, () => hen(b)); b.good(() => b.garland([-1.2, 2.5, 3.2], [1.9, 2.5, -0.4], 0.4), [-1.2, 2.4, 0]);
  b.evil(() => { b.at([-5, 0, 3.8], 0, () => b.spire(4.4, 0.24)); b.at([-1, 0, 3.9], 0, () => b.spire(4.4, 0.24)); b.chain([-4.9, 3.2, 3.95], [-1.05, 3.2, 3.95], 0.5); b.at([3.4, 0, 3], 0, () => b.thorns(0.9, 1.7, 5)); });
  return b.build({ size: [11, 11], door: [0.3, 0.2], fires: [[1.35, 1.7, -0.15]], smoke: [[3.75, 5.5, -2.8]], spots: [[2.5, 0.5, 0.35, 0], [1.6, 0, 2.8, PI / 2]] });
}

/** Grand house: high main block, loggia with a terrace on top, a wide stair and a lookout tower. */
function manor(people, level, rnd) {
  const b = new Builder(people, rnd, { evil: loom(1.12, 11, 0.05) }), H = 6, fjell = people === 'fjell', lean = { rich: false };
  b.stoneBox(13.4, 0.7, 9.6, [0, 0, -1], 'stone', 0.985);
  b.at([0.6, 0.7, -2.2], 0, () => {
    b.body(7.6, H, 5.4, { plinth: 0.3 }); b.quoins(7.6, H, 5.4, 0.3, 0.9); b.at([0, H, 0], 0, () => { b.roof(7.6, 5.4, { hip: 0.8, h: people === 'lindra' ? 2 : undefined }); }); b.at([0, H, 0], 0, () => b.at([2.4, 0.5, -1], 0, () => b.chimney(2.2, 0.7)), { evil: b.roofEvil(5.4) });
    sides(b, [0, 0, 0], 7.6, 5.4, [() => { b.at([0, 0, 0], 0, () => b.door({ w: 1.5, h: 2.3, rise: 0.6, step: false })); for (const s of [-1, 1]) { b.at([s * 2.4, 0.9, 0], 0, () => b.window({ h: 1.3 })); b.at([s * 2.5, 3.9, 0], 0, () => b.window({ box: true, h: 1.3 })); } b.at([0, 3.25, 0], 0, () => b.door({ w: 1.2, h: 1.9, step: false })); }, () => { b.at([0.4, 3.9, 0], 0, () => b.window({ h: 1.3 })); }, () => { for (const s of [-1, 1]) b.at([s * 2, 3.7, 0], 0, () => b.window({ h: 1.3 })); }, null]);
  });
  // Loggia with terrace
  b.at([0.6, 0.7, 2.9], 0, () => {
    b.arcade(7.6, 3.1, people === 'lindra' ? 5 : 4); for (const s of [-1, 1]) b.at([s * 3.62, 0, -1.2], Q, () => b.arcade(2.4, 3.1, 1));
    b.add('stone', new T.BoxGeometry(8, 0.2, 2.8), 'trim', [0, 3.2, -1.15]);
    for (let i = 0; i <= 14; i++) b.add('stone', taper(0.13, 0.62, 0.13, 0.7), 'second', [(i / 14 - 0.5) * 7.4, 3.3, 0.05]); for (let i = 1; i < 5; i++) for (const s of [-1, 1]) b.add('stone', taper(0.13, 0.62, 0.13, 0.7), 'second', [s * 3.7, 3.3, 0.05 - i * 0.5]);
    b.add('stone', new T.BoxGeometry(7.7, 0.13, 0.28), 'trim', [0, 3.96, 0.05]); for (const s of [-1, 1]) b.add('stone', new T.BoxGeometry(0.28, 0.13, 2.5), 'trim', [s * 3.7, 3.96, -1.1]);
    for (const s of [-1, 1]) { b.at([s * 3.2, 3.3, -0.45], 0, () => b.pot({ r: 0.3 })); b.at([s * 1.9, 3.35, -0.3], 0, () => b.bench(1)); }
    b.at([0, 2.7, -0.1], 0, () => b.lantern(1.2)); b.at([0, 3.75, Fine.fine.on ? 0.33 : 0.24], 0, () => b.banner(1, 1.5));
    b.good(() => b.garland([-3.6, 3.9, 0.3], [-0.6, 3.9, 0.3], 0.35).garland([0.6, 3.9, 0.3], [3.6, 3.9, 0.3], 0.35), [0, 3.7, 0]);
  });
  b.at([0.6, 0, 3.8], 0, () => b.stairs(3.6, 0.7, { rise: 0.18 }));
  for (const s of [-1, 1]) b.at([0.6 + s * 2.4, 0, 4.7], 0, () => { b.stoneBox(0.7, 0.8, 0.7, [0, 0, 0], 'stone'); b.at([0, 0.8, 0], 0, () => b.pot({ tree: 1.9, r: 0.3 })); });
  if (people === 'kambara') {
    b.at([0, 6.97, -2.6], 0, () => K.sail(b, 4.1, 3.3, 2.4));
    b.at([2.9, 6.97, -0.5], 0, () => K.palm(b));
  }
  // Lookout tower on the left, low wing on the right
  b.at([-4.9, 0.7, -1.8], 0, () => {
    if (people === 'kambara') {
      K.tower(b, 3.45, 9.5, { cloth: true });
      b.at([0, 1.3, 1.65], 0, () => b.window());
      return;
    }
    b.body(3.4, 8.8, 3.4, { plinth: 0.3, posts: people === 'seidin' ? 1 : 0, bands: !fjell }); b.quoins(3.4, 8.8, 3.4, 0.3, 0.9);
    b.at([0, 8.8, 0], 0, () => { b.add('stone', new T.BoxGeometry(3.9, 0.18, 3.9), 'trim', [0, 0.08, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) b.at([x * 1.5, 0.15, z * 1.5], 0, () => b.column(1.7, 0.16)); b.at([0, 1.85, 0], 0, () => b.roof(3.3, 3.3, { hip: 1, h: people === 'ash' ? 1.6 : people === 'fjell' ? 2.4 : 1.5, over: people === 'ash' ? 0.1 : 0.42, ...lean })); b.at([0, 1.7, 0], 0, () => b.lantern(1.6)); });
    sides(b, [0, 0, 0], 3.4, 3.4, [() => { b.at([0, 1, 0], 0, () => b.window({ box: true })); b.at([0, 7.9, 0.14], 0, () => b.banner(1.1, 3.2)); }, () => b.at([0, 6.6, 0], 0, () => b.window()), () => b.at([0, 4, 0], 0, () => b.window()), () => { b.at([0, 1, 0], 0, () => b.window()); b.at([0, 5.4, 0], 0, () => b.window({ box: true })); }]);
  });
  b.at([5.4, 0.7, -1.9], 0, () => { b.body(2.4, 3, 5, { plinth: 0.3, bands: !fjell, posts: people === 'seidin' ? 1 : 0 }); b.at([0, 3, 0], Q, () => b.roof(5, 2.4, { hip: 1, h: 1.1, over: 0.35, ...lean })); sides(b, [0, 0, 0], 2.4, 5, [() => b.at([0, 0.9, 0], 0, () => { b.window({ box: true, w: 1 }); }), () => { b.at([1.2, 0.9, 0], 0, () => b.window()); b.at([-1.1, 0, 0], 0, () => b.vine(1.8, 2.8, { n: 30 })); }, null, null]); });
  // Clipped hedges beside the path
  for (const s of [-1, 1]) for (const [w, d, x, z] of [[4.4, 0.45, 4.1, 6], [0.45, 1.5, 1.9, 5.5]]) b.add('detail', taper(w, 0.65, d, 0.97, 0.9), HEDGE, [0.6 * (w < 1 ? 1 : 0) + s * x, 0, z], undefined, 1, { hide: '-y', evil: (v) => { v.y *= 1.25; } });
  b.at([4.9, 0.7, 2.6], 0.5, () => b.cat()); b.at([5.4, 0.7, 0.8], 0, () => work(b)); b.at([-4.9, 0.7, 1.5], 0, () => { table(b, 1.3); b.at([0, 0, 0.62], 0, () => b.bench(1.2)); b.at([0, 0, -0.62], 0, () => b.bench(1.2)); }); b.at([1.55, 0.7, 0.75], 0, () => shoes(b, 3)); b.at([-2.9, 0.7, 2.9], 0.7, () => toy(b)); b.at([-1.05, 0.7, 0.55], 0, () => broom(b)); b.at([4.7, 0.7, 3.2], 0, () => basket(b));
  b.evil(() => { for (const [x, z, y] of [[-6.3, 3.4, 5], [6.3, 3.4, 5], [6.3, -5.4, 5]]) b.at([x, 0.7, z], 0, () => b.spire(y, 0.32)); for (const s of [-1, 1]) b.at([0.6 + s * 3.9, 6.7, 0.55], 0, () => b.spire(3.4, 0.22)); b.chain([-3.2, 4.6, 3.2], [0, 4.6, 3.2], 0.6); b.chain([1.2, 4.6, 3.2], [4.4, 4.6, 3.2], 0.6); }, [0.6, 3, 0]);
  return b.build({ size: [14, 13], door: [0.6, 6], fires: [[0.6, 2.7, 2.8], [-4.9, 10.4, -1.8]], smoke: [[3, 9.6, -3.2]], spots: [[2.5, 4.5, 2.6, 0], [-1.3, 4.5, 2.6, 0]] });
}

/** Plain window for high storeys and side walls: 26 triangles instead of 70. */
function slot(b, x, y, { w = 0.72, h = 1, shut = false, box = false } = {}) {
  const tip = (v) => { if (v.y > h * 0.9) v.y += 0.3 * max(0, 1 - Math.abs(v.x) / (w / 2 + 0.1)); }, P = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0]];
  b.at([x, y, b.people === 'fjell' ? 0.08 : 0.02], 0, () => {
    b.add('detail', grid(2, 1, (u, v) => [(u - 0.5) * w, v * h, 0.02]), 'pane', undefined, undefined, 1, { glow: 1, evil: tip });
    b.add('detail', grid(4, 1, (u, v) => { const [a, c] = P[Math.round(u * 4)], t = v ? 0.12 : 0; return [a * (w / 2 + t), c * (h + t), 0.07]; }), b.people === 'seidin' ? 'post' : 'trim', undefined, undefined, 1, { evil: tip });
    b.strip(0.06, h, 0, h / 2, 0.045); b.strip(w, 0.06, 0, h * 0.55, 0.05); b.wood(w + 0.34, 0.09, 0.22, [0, -0.04, 0.08], undefined, 'wood', { hide: '-z-y' });
    if (shut) b.strip(w * 0.5, h, -w * 0.78, h / 2, 0.08, 'accent');
  }, { evil: (v) => { v.x *= 0.65; if (v.y > 0) v.y *= 1.1; } });
  if (box) b.good(() => b.at([x, y - 0.3, 0.28], 0, () => b.flowerBox(w + 0.2)), [x, y, 0]);
}
/** Room of boards hanging on struts at the wall. */
function shack(b, w, h, d, i) {
  const { rr, pick } = b.r; for (const s of [-1, 1]) b.beam([s * (w / 2 - 0.15), -0.9, 0], [s * (w / 2 - 0.15), 0, d - 0.1], 0.13);
  b.wood(w - 0.1, h, d - 0.04, [0, h / 2, d / 2 - 0.02], undefined, 'wood', { hide: '-z' });
  for (let k = 0; k < 6; k++) b.wood(w / 6 - 0.02, h * rr(0.92, 1.04), 0.06, [(k + 0.5) / 6 * w - w / 2, h / 2, d], [0, 0, rr(-0.03, 0.03)], pick(['wood', RUNG, RUNG, PALE, 'accent']), { jitter: 0.15, hide: '-z' });
  b.at([0, 0, d + 0.03], 0, () => slot(b, 0.1, 0.75, { w: 0.6, h: 0.7, box: i % 2 === 0 }));
  b.at([0, h + 0.36, -0.05], [0, 0, rr(-0.06, 0.06)], () => b.shed(w + 0.3, d + 0.28, 0.4));
}
/** Storey of old boards, w wide, h high, on y = 0. */
function boards(b, w, h, n = 9) {
  const { rr, pick } = b.r; b.wood(w - 0.08, h, w - 0.08, [0, h / 2, 0]);
  sides(b, [0, 0, 0], w, w, [0, 1, 2, 3].map(() => () => { for (let k = 0; k < n; k++) b.at([0, 0, 0], [0, 0, rr(-0.012, 0.012)], () => b.strip(w / n - 0.03, h * rr(0.93, 1.02), (k + 0.5) / n * w - w / 2, h / 2, rr(0, 0.05), pick(['wood', RUNG, RUNG, RUNG, PALE, 'accent']))); }));
}
/** Railing around a floor w × w, open: side that stays free. */
function railing(b, w, open = -1) { sides(b, [0, 0, 0], w, w, [0, 1, 2, 3].map((f) => f !== open && (() => { for (const y of [0.45, 0.9]) b.wood(w, 0.07, 0.07, [0, y, -0.05], undefined, 'wood', { hide: '+x-x' }); for (let i = 0; i < 4; i++) b.strip(0.07, 0.95, (i / 4 - 0.5) * w + 0.05, 0.47, -0.04); }))); }

/** What people build once the masons have gone: storeys 7 to 12, each in its own way. W: width, at: middle, fn: builds it. */
const UPPER = {
  6: { W: 6.5, at: [0, 0], fn(b, h) { // jetty of boards on struts
    boards(b, 6.5, h); for (const x of [-1, 1]) for (const z of [-1, 1]) b.beam([x * 2.5, -0.9, z * 3], [x * 2.5, 0, z * 3.25], 0.14);
    sides(b, [0, 0, 0], 6.5, 6.5, [() => { b.at([0, 0, 0.06], 0, () => { slot(b, -2.1, 0.8, { box: true }); slot(b, 1.7, 0.8, { w: 1, shut: true }); }); b.at([-0.3, 2.3, 0.08], 0, () => b.awning(1.7, 0.9)); b.at([-0.3, 0.7, 0.08], 0, () => b.leaf(1, 1.2, 0, 'pane', 0.03, { glow: 1 })); }, () => b.at([0, 0, 0.06], 0, () => { slot(b, -1.4, 0.8); slot(b, 1.5, 0.9); }), () => b.at([0, 0, 0.06], 0, () => slot(b, 0, 0.8)), () => b.at([0, 0, 0.06], 0, () => { slot(b, 1.2, 0.8, { box: true }); b.at([-1.4, 0.5, 0], 0, () => patch(b, 1.1, 1.3)); })]);
  } },
  7: { W: 6.4, at: [0, 0], fn(b, h, wall) { // open gallery around a small core, full of washing
    b.wood(6.7, 0.16, 6.7, [0, 0, 0]); b.body(3.9, h, 3.9, { plinth: 0, bands: false, colour: wall, posts: 1 }); b.wood(6.5, 0.18, 6.5, [0, h - 0.12, 0]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.wood(0.2, h, 0.2, [x * 3.1, h / 2, z * 3.1], undefined, 'post', { hide: '-y+y' }); railing(b, 6.5);
    sides(b, [0, 0, 0], 3.9, 3.9, [() => { b.at([-0.8, 0, 0], 0, () => b.leaf(0.95, 1.95, 0, 'door', 0.05)); slot(b, 0.9, 0.85); }, () => slot(b, 0, 0.85), null, () => slot(b, 0, 0.85)]);
    b.laundry([-3, 2.2, 3.05], [3, 2.25, 3.05], 0.25, 5); b.laundry([3.05, 2.2, 3], [3.05, 2.2, -3], 0.25, 4); b.at([2.4, 0.08, 2.5], 0, () => b.pot({ r: 0.24 })); b.at([-2.5, 0.08, 2.5], 0.6, () => b.cat());
    b.add('detail', grid(2, 5, (u, v) => [-2.55 + (u - 0.5) * 0.7, 0.75 + 1.1 * (2 * v - 1) ** 2, (v - 0.5) * 3.6]), 'accent'); // hammock
  } },
  8: { W: 5.7, at: [-0.1, -0.1], fn(b, h, wall) { // masonry again, with a hoist
    b.body(5.7, h, 5.7, { plinth: 0, bands: b.people !== 'fjell', colour: wall, posts: 1 });
    sides(b, [0, 0, 0], 5.7, 5.7, [() => { slot(b, -1.9, 0.85, { shut: true }); slot(b, 1.8, 0.85, { box: true }); b.leaf(1.15, 1.95, 0, 'door', 0.09); b.beam([0, h - 0.25, -0.2], [0, h - 0.15, 1.35], 0.15); b.beam([0, 1.75, 0], [0, h - 0.2, 0.9], 0.09); b.rope([0, h - 0.2, 1.25], [0, -1.7, 1.25], 0); b.at([0, -2.35, 1.25], 0.4, () => { b.wood(0.7, 0.45, 0.7, [0, 0.22, 0], undefined, RUNG); for (const x of [-0.16, 0.16]) b.add('detail', gem(), ['#e8622f'], [x, 0.5, 0], undefined, 0.17); }); }, () => { slot(b, -1.5, 0.85); b.at([1.2, 2.2, 0.03], 0, () => b.awning(1.5, 0.8)); slot(b, 1.2, 0.85, { w: 0.95 }); }, () => slot(b, 0.6, 0.85), () => { slot(b, -1.3, 0.85, { shut: true }); b.at([1.3, 0, 0], 0, () => b.vine(1.5, 2.6, { n: 26 })); }]);
  } },
  9: { W: 4.5, at: [-0.65, -0.65], fn(b, h, wall) { // small house with a roof garden
    b.at([0.6, 0, 0.6], 0, () => { b.wood(6, 0.16, 6, [0, 0, 0]); railing(b, 6); });
    b.body(4.5, h, 4.5, { plinth: 0, bands: b.people !== 'fjell', colour: wall, posts: 1 });
    sides(b, [0, 0, 0], 4.5, 4.5, [() => { b.at([0.9, 0, 0], 0, () => b.leaf(1, 1.95, 0.2, 'door', 0.09)); slot(b, -1.1, 0.85, { shut: true }); }, () => slot(b, 0, 0.85, { w: 1 }), () => slot(b, 0, 0.85), () => slot(b, 0.4, 0.85, { box: true })]);
    for (const [x, z, w, d] of [[-1, 3, 2.2, 0.6], [3, -0.9, 0.6, 2.4]]) { b.wood(w, 0.32, d, [x, 0.22, z], undefined, RUNG); for (let i = 0; i < 5; i++) { const t = (i / 4 - 0.5) * (max(w, d) - 0.3); b.add('detail', gem(), i % 2 ? ['#e8622f'] : ['#8fc25a'], [x + (w > d ? t : 0), 0.5, z + (w > d ? 0 : t)], [0, i, 0], [0.2, 0.24, 0.2]); } }
    b.at([2.9, 0.06, 2.9], 0, () => b.pot({ tree: 1.7, r: 0.3 })); b.at([1.1, 0.08, 3], 2.4, () => hen(b));
  } },
  10: { W: 5, at: [-0.45, -0.45], fn(b, h) { // turned box of boards under a sail
    b.at([0, 0, 0], 0.17, () => {
      boards(b, 4.9, h, 7); for (const x of [-1, 1]) b.beam([x * 1.7, -0.9, 2.1], [x * 1.7, 0, 2.4], 0.13);
      sides(b, [0, 0, 0], 4.9, 4.9, [() => b.at([0, 0, 0.06], 0, () => { slot(b, -1.2, 0.8, { w: 0.9 }); slot(b, 1.2, 0.8, { box: true }); }), () => b.at([0, 0, 0.06], 0, () => { slot(b, 0, 0.8); b.at([0, 2.35, 0], 0, () => b.awning(3.2, 1.25, { drop: 0.7 })); }), () => b.at([0, 0, 0.06], 0, () => slot(b, 0, 0.8)), () => b.at([-1, 0.1, -0.05], 0, () => shack(b, 1.7, 1.8, 0.95, 1))]);
    });
  } },
  11: { W: 3.9, at: [-0.4, -0.4], fn(b, h, wall) { // attic with a pigeon loft
    b.body(3.9, h, 3.9, { plinth: 0, bands: b.people !== 'fjell', colour: wall, posts: 1 });
    sides(b, [0, 0, 0], 3.9, 3.9, [() => { slot(b, -0.95, 0.85, { shut: true, box: true }); b.at([0.95, 0.7, 0.05], 0, () => { b.wood(1.15, 1.3, 0.35, [0, 0.65, 0.15], undefined, 'second', { hide: '-z' }); for (const x of [-0.27, 0.27]) for (const y of [0.35, 0.9]) b.strip(0.28, 0.32, x, y, 0.34, 'pane'); b.wood(1.2, 0.06, 0.2, [0, 0.1, 0.4]); for (const x of [-0.3, 0.2]) b.add('detail', gem(), ['#f3f1ee'], [x, 0.24, 0.42], [0, x, 0], [0.09, 0.1, 0.16]); }); }, () => slot(b, 0, 0.85), () => slot(b, 0, 0.85), () => slot(b, 0, 0.85, { shut: true })]);
  } },
};

/** Tenement, level = storeys 1–12. A storey looks the same at every level, so that the tower can grow. From six on it is a slum. */
function tower(people, level) {
  const n = max(1, min(12, level || 1)), slum = n >= 6, rnd = seeded(4177 + people.length * 311 + people.charCodeAt(0)), b = new Builder(people, rnd, { evil: loom(1.1, n * 2.7 + 2, 0.05), wobble: slum ? 0.12 : 0.07 }), { rr } = b.r, h = 2.7, w = 6.2, fjell = b.people === 'fjell';
  const WALLS = { lindra: [['#fbf0da'], ['#f6d9b4'], ['#f3c9ae'], ['#e9e3cf']], fjell: [b.S.wall], seidin: [b.S.wall, ['#ffe9d2']], kambara: [b.S.wall, ['#be4d33', '#60413a']], ash: [b.S.wall, ['#c4a88f'], ['#9fa39c']] }[b.people];
  let W = w, at = [0, 0];
  for (let i = 0; i < n; i++) {
    b.r = seeded(997 * (i + 1) + people.length); // own dice for every storey
    const wall = WALLS[i % WALLS.length], up = UPPER[i];
    if (up) { W = up.W; at = up.at; b.at([at[0], i * h, at[1]], 0, () => up.fn(b, h, wall)); continue; }
    W = w - (b.people === 'ash' ? i * 0.1 : 0) - (i % 2) * 0.12;
    const off = i ? [b.r.rr(-0.1, 0.1), b.r.rr(-0.16, 0.16)] : [0, 0];
    b.at([off[0], i * h, off[1]], i && slum ? b.r.rr(-0.03, 0.03) : 0, () => {
      b.body(W, h, W, { plinth: i ? 0 : 0.45, bands: !fjell || (slum ? i === 0 : i % 2 === 0), colour: wall, posts: 2 });
      if (!i) b.quoins(W, h, W);
      sides(b, [0, 0, 0], W, W, [0, 1, 2, 3].map((f) => () => {
        const win = (x, box) => (slum && (f || i > 2) ? slot(b, x, 0.85, { box: box && !f, shut: (i + f) % 3 === 1 }) : b.at([x, 0.85, 0], 0, () => b.window({ box, w: 0.75, h: 1.05 })));
        if (!i && !f) { b.at([0, 0.1, 0], 0, () => b.door({ w: 1.3, h: 1.95 })); b.at([1.9, 1, 0], 0, () => { b.window({ box: true }); b.at([0.1, 0, 0.26], 0.3, () => b.cat()); }); b.at([-1.9, 1, 0], 0, () => b.window()); b.at([1.1, 2, 0], 0, () => b.wallLamp()); return; }
        if (i && (i + f) % 3 === 0 && f !== 2) {
          b.at([0.9, 0.12, 0], 0, () => { b.balcony(2.6, 1); b.at([-0.55, 0, 0], 0, () => b.leaf(0.85, 1.9, 0.2, 'pane', 0.04, { glow: 0.7 }, 0.4).surround(0.85, 1.9, 0.2, 0.12, 0.1, 'trim', 'stone', 0.4)); if (!f) { b.at([0.85, 0, 0.6], 0, () => b.pot({ r: 0.2 })); for (const q of [-1, 1]) b.wood(0.06, 0.95, 0.06, [q * 1.22, 1.3, 0.92]); b.laundry([-1.22, 1.72, 0.92], [1.22, 1.72, 0.92], 0.12, 3); } });
          if (!(slum && SHACKS[i] === f)) win(-1.8, false);
        } else { if (!(slum && SHACKS[i] === f)) win(-1.5 + 0.3 * (i % 2), (i + f) % 2 === 0); if (f !== 2) win(1.5, f === 0 && i % 2 === 1); }
      }));
      if (slum && SHACKS[i] !== undefined) b.at([0, 0, 0], SHACKS[i] * Q, () => b.at([-1.6, 0.1, W / 2], 0, () => shack(b, 1.9, 2, 0.85, i)));
    });
  }
  b.r = seeded(31 + n);
  b.at([at[0], n * h, at[1]], 0, () => {
    if (people === 'kambara') {
      b.roof(W, W, { rich: !slum });
      b.at([0, 0.27, W * 0.14], 0, () => K.sail(b, W * 0.62, W * 0.49));
    } else if (n < 6) b.roof(w - 0.1, w - 0.1, { hip: fjell ? 0 : 1, h: { lindra: 1.7, fjell: 2.5, seidin: 2.5, ash: 1.9 }[b.people] });
    else {
      const k = W / 6.2; b.at([-0.45 * k, 0, 0], 0, () => b.roof(4.9 * k, 5.6 * k, { h: 1.7 * (0.5 + k / 2), over: b.people === 'ash' ? 0.1 : 0.28, rich: false }));
      b.at([2.1 * k, 0, 1.9 * k], 0, () => { for (const x of [-1, 1]) for (const z of [-1, 1]) b.wood(0.12, 1.4, 0.12, [x * 0.42, 0.7, z * 0.42], undefined, 'wood', { hide: '-y+y' }); b.at([0, 1.4, 0], 0, () => b.barrel(1.5)); });
      b.wood(0.12, 4.2, 0.12, [1.8 * k, 2.1, -2.3 * k], undefined, 'wood', { hide: '-y' }); b.at([1.8 * k + 0.45, 4, -2.3 * k], 0, () => b.banner(0.75, 1.5));
      if (n < 9) b.at([2.2 * k, 0, -1 * k], 0, () => { b.wood(1.7, 1.7, 2.3, [0, 0.85, 0], undefined, RUNG); b.at([0, 2.3, -1.25], 0, () => b.shed(2, 2.55, 0.55)); });
    }
    b.at([-W * 0.27, 0.4, -W * 0.22], 0, () => b.chimney(2), { evil: (v) => { v.y *= 1.7; } });
  });
  if (n > 2) { b.wood(0.16, 5.6, 0.16, [4, 2.8, 3.9]); b.laundry([4, 5.4, 3.9], [2.9, 5.9, 3.1], 0.1, 2); if (!slum) b.laundry([4, 5, 3.9], [3.1, 5.5, -2], 0.5, 5); }
  if (slum) { b.at([-3.4, 0, 2.2], [0.05, -Q, 0], () => b.ladder(h * 2, 0.6)); b.at([3.7, 0, 1.6], 0.3, () => b.crate(0.8)); } else { b.at([-3.2, 0, 0.9], -Q, () => work(b)); b.at([0.95, 0, 3.55], 0, () => shoes(b)); b.at([-1.5, 0, 3.8], 0.7, () => toy(b)); b.at([-2.7, 0, 3.7], 0, () => b.pot({ tree: 1.5 })); b.at([2.3, 0, 3.7], 0, () => b.bench(1.4)); }
  b.good(() => { if (n > 1) b.garland([-3.1, h + 2.4, 3.3], [3.1, h + 2.4, 3.3], 0.5); if (n > 4) b.garland([-3.1, h * 4 + 2.4, 3.3], [3.1, h * 4 + 2.4, 3.3], 0.5); });
  b.evil(() => { for (const x of [-1, 1]) for (const z of [-1, 1]) { b.at([x * 3.2, 0, z * 3.2], 0, () => b.spire(min(n, 3) * h + 1.4, 0.3)); b.at([at[0] + x * W * 0.47, n * h, at[1] + z * W * 0.47], 0, () => b.spire(2.6, 0.2)); } for (let i = 1; i < min(n, 6); i += 2) b.chain([-3.2, i * h + 2.5, 3.35], [3.2, i * h + 2, 3.35], 0.9); });
  return b.build({ size: [9, 9], door: [0, 4.2], fires: [[1.1, 1.7, 3.6]], smoke: [[at[0] - W * 0.27, n * h + 2.6, at[1] - W * 0.22]] });
}
/** Storey → side on which a room is nailed to the wall */
const SHACKS = { 2: 3, 4: 1, 5: 3 };

/**
 * Heart of the town: round steps, a fountain (evil: bowl of rusty spikes), a banner pole and a place for the most wanted plan.
 * level 0 … 4 raises the pedestal from 0.66 to 1.98 m with more steps on the same ground; everything on top goes with it.
 */
function centre(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.02 }), ash = people === 'ash', seg = ash ? 8 : 28, step = max(0, min(4, Math.round(level) || 0)), H = 0.66 + 0.33 * step;
  const disc = (r, h, y, c, mat = 'stone', n = seg) => b.add(mat, around(Fine.drum(r * 0.985, r, h, n), r, h), c, [0, y + h / 2, 0], [0, ash ? PI / 8 : 0, 0], 1, { uv: true });
  const R0 = ash ? 6.9 : 6.45, RT = ash ? 5.35 : 5.1, N = 3 + step, rise = H / N, wide = (i) => (i === N - 1 ? RT : R0 - i * (step ? (R0 - RT) / (N - 1) : 0.65)), ring = (i) => disc(wide(i), rise, i * rise, i === N - 1 ? 'second' : 'stone');
  ring(0); ring(1); ring(N - 1);
  // Inlaid sun; its rays point to the four roads
  const ray = (r0, r1, n, c, y, wide) => b.add('detail', soup([...Array(n)].flatMap((_, i) => { const a = i / n * 2 * PI, p = (r, q) => [sin(a + q) * r, y, cos(a + q) * r]; return [[p(r0, -wide), p(r0, wide), p(r1, 0)]]; })), c);
  ray(2.4, 4.7, 8, 'accent', H + 0.012, 0.26); ray(2.4, 3.7, 16, 'gold', H + 0.02, 0.09);
  b.add('detail', Fine.band(4.68, 4.84, seg).rotateX(-Q), 'accent', [0, H + 0.012, 0], [0, ash ? PI / 8 : 0, 0]);
  b.at([0, H, 0], 0, () => {
    const L = (pts, c, n = ash ? 8 : 16, y = 0, mat = 'stone') => b.add(mat, around(lathe(pts, n), max(...pts.map((p) => p[0])), pts.slice(1).reduce((l, p, i) => l + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0)), c, [0, y, 0], undefined, 1, { uv: true });
    L([[2.15, 0], [2.2, 0.12], [2.02, 0.2], [2.05, 0.55], [2.25, 0.62], [2.25, 0.74], [1.9, 0.74], [1.88, 0.3], [0, 0.3]], 'trim', ash ? 8 : 20);
    b.add('detail', Fine.disc(1.9, ash ? 8 : 20).rotateX(-Q), WATER, [0, 0.6, 0], undefined, 1, { glow: 0.15 });
    b.at([0, 0.3, 0], 0, () => {
      L([[0.55, 0], [0.5, 0.25], [0.3, 0.4], [0.24, 0.9], [0.32, 1.25], [0.9, 1.45], [1.12, 1.7], [1.08, 1.78], [0.8, 1.66], [0, 1.6]], 'stone', ash ? 8 : 14);
      b.add('detail', Fine.drum(1.14, 1.14, 0.08, 14, 1, true), 'gold', [0, 1.74, 0]);
      b.good(() => {
        b.add('detail', Fine.disc(1, 14).rotateX(-Q), WATER, [0, 1.71, 0]); L([[0.2, 0], [0.13, 0.25], [0.17, 0.5], [0.45, 0.62], [0.5, 0.72], [0, 0.66]], 'stone', 8, 1.65);
        for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; b.add('detail', grid(1, 5, (u, v) => { const r = 1.05 + 0.55 * v ** 0.7, y = 1.78 + 0.2 * v - 1.68 * v * v, q = a + (u - 0.5) * (0.24 - 0.08 * v); return [sin(q) * r, y, cos(q) * r]; }), ['#d5f3fb'], undefined, undefined, 1, { glow: 0.2 }); const r2 = 0.55; b.add('detail', grid(1, 3, (u, v) => { const r = 0.42 + r2 * v * 0.75, q = a + 0.4 + (u - 0.5) * 0.3; return [sin(q) * r, 2.4 + 0.12 * v - 0.75 * v * v, cos(q) * r]; }), ['#d5f3fb']); }
        if (people !== 'kambara') ORNAMENT[b.people](b);
      }, [0, 1.6, 0]);
      b.evil(() => { // rusty spikes and claws around the bowl
        for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.42 : 0, l = i ? 1.5 - 0.09 * i : 2.7; b.add('detail', lathe([[0, 0], [0.3, 0.25], [0.24, 0.55], [0.08, 0.85], [0, 1]], 5), [PEWTER, i % 3 ? RUST : BLACK], [cos(a) * r, 1.6, sin(a) * r], [sin(a) * 0.12, a, -cos(a) * 0.12], [i ? 0.75 : 1.25, l, i ? 0.75 : 1.25]); }
        for (let i = 0; i < 8; i++) b.at([0, 1.5, 0], i / 8 * 2 * PI, () => b.add('detail', tube([[0, 0, 0.75], [0, 0.1, 1.25], [0, 0.75, 1.35], [0, 1.35, 1.05]], 0.06, 4), [PEWTER, PEWTER]));
      }, [0, 1.6, 0]);
    }, { evil: (v) => { v.y *= 1.35; } });
  });
  // Keep the five sunshades and the high pole as one very light part in the
  // distance. Automatic reduction can lose a whole stall on its thin supports.
  const market = people === 'kambara' && !Fine.fine.on ? new Builder(people, seeded(71), { wobble: 0 }) : null;
  if (people === 'kambara') {
    b.at([0, H + 0.17, 0], 0, () => K.border(b, 2.07, 0.41));
    const shade = market || b;
    shade.at([0, H + 1.78, 0], 0, () => {
      if (market) {
        const profile = [[0.24, 0], [0.15, 5.23], [0.76, 6.26], [0.68, 6.89], [0, 7.72]];
        shade.add('detail', lathe(profile, 7), 'gold');
        return;
      }
      b.add('detail', cyl(0.15, 0.24, 4.8, 10), 'gold', [0, 2.4, 0]);
      b.at([0, 6.46, 0], 0, () => K.seal(b, 1.1));
    }, { evil: (v) => { v.y *= 1.18; } });
    K.around(shade, 4.13, H, 5, (i) => {
      const c = i % 2 ? 'accent' : i === 2 ? 'trim' : 'gold';
      if (market) {
        shade.add('detail', new T.ConeGeometry(1.29, 0.57, 9), c, [0, 2.78, 0], undefined, [1, 1, 0.83]);
        shade.add('detail', new T.CylinderGeometry(0.075, 0.092, 2.62, 4, 1, true), 'wood', [0, 1.31, 0]);
      } else K.canopy(b, 2.58, 2.14, 2.6, c);
    }, PI - 2.03, 5.075);
    K.around(b, 4.13, H, 5, (i) => {
      b.at([0, 0, -0.2], 0, () => b.wood(1.38, 0.79, 0.65, [0, 0.4, 0], undefined, 'post'));
      b.at([0, 0.8, -0.2], 0, () => i % 2 ? work(b) : basket(b));
    }, PI - 2.03, 5.075);
  }
  // Banner pole behind the fountain
  if (people !== 'kambara') b.at([0, H, -3.7], 0, () => {
    b.stoneBox(1.1, 0.5, 1.1, [0, 0, 0], 'trim', 0.85); b.add('detail', cyl(0.07, 0.13, 8, 6), 'wood', [0, 4.4, 0], undefined, 1, { grain: true }); b.beam([-1.5, 7.6, 0], [1.5, 7.6, 0], 0.12, 'gold');
    for (const s of [-1, 1]) { b.at([s * 0.8, 7.55, 0.08], 0, () => b.banner(1.15, 3.3, { rod: false })); b.beam([s * 1.45, 7.6, 0], [0, 8.25, 0], 0.04, 'gold'); }
    b.add('detail', gem(), 'gold', [0, 8.65, 0], undefined, [0.26, 0.42, 0.26], { glow: 0.5 }); b.evil(() => { for (const s of [-1, 1]) b.add('detail', cyl(0, 0.07, 1.1, 4), [PEWTER, PEWTER], [s * 1.5, 8, 0]); b.add('detail', cyl(0, 0.1, 2, 4), [PEWTER, PEWTER], [0, 9.6, 0]); }, [0, 7.6, 0]);
  }, { evil: (v) => { v.y *= 1.15; } });
  // Place for the plan of the most wanted building
  b.at([0, H, 3.45], 0, () => {
    b.add('stone', Fine.drum(1.18, 1.25, 0.16, ash ? 8 : 16), 'trim', [0, 0.08, 0]); b.add('detail', Fine.band(0.86, 1, 16).rotateX(-Q), 'gold', [0, 0.17, 0], undefined, 1, { glow: 0.6 });
    for (let i = 0; i < 4; i++) { const a = i * Q + Q / 2; b.at([sin(a) * 1.08, 0.12, cos(a) * 1.08], a, () => { b.add('stone', taper(0.2, 0.5, 0.2, 0.7), 'post'); b.add('detail', gem(), 'gold', [0, 0.6, 0], undefined, 0.1, { glow: 0.6, evil: (v) => { if (v.y > 0) v.y *= 3; } }); }); }
  });
  b.at([2.35, H + 0.045, 3.9], 0.35, () => chalk(b)); b.at([-2.6, H, 3.1], -0.7, () => toy(b)); b.at([-3.2, H, 2.3], -0.9, () => basket(b)); b.at([-2.2, H, -3.2], 0.5, () => work(b)); b.at([3.4, H, -1.6], Q, () => table(b)); b.at([-2.7, H, 3.6], 0.4, () => hen(b));
  // Lamp posts, flowers and garlands around the edge
  const post = (a, r = 4.45) => [sin(a) * r, H, cos(a) * r], A = [0.75, 2.35, -2.35, -0.75];
  A.forEach((a, i) => { b.at(post(a), a, () => { b.wood(0.14, 2.9, 0.14, [0, 1.45, 0], undefined, 'post'); b.beam([0, 2.75, 0], [0, 2.85, -0.45], 0.07, 'post'); b.at([0, 2.82, -0.42], 0, () => b.lantern(1.25)); b.evil(() => b.add('detail', cyl(0, 0.1, 1.2, 4), [PEWTER, PEWTER], [0, 3.4, 0]), [0, 2.8, 0]); }); b.at([sin(a + 0.32) * 4.35, H, cos(a + 0.32) * 4.35], a, () => b.pot({ r: 0.32, tree: i % 2 ? 1.2 : 0 })); });
  for (const s of [-1, 1]) b.at([s * 4.15, H, 0], s * Q, () => b.bench(1.6)); b.at([-4.15, H + 0.5, 0.4], -Q, () => b.cat());
  if (people !== 'kambara') b.good(() => { A.forEach((a) => { const p = post(a); b.garland([p[0], H + 2.9, p[2]], [0, H + 7.2, -3.6], 0.7); }); b.garland([post(A[0])[0], H + 2.9, post(A[0])[2]], [post(A[1])[0], H + 2.9, post(A[1])[2]], 0.6); b.garland([post(A[3])[0], H + 2.9, post(A[3])[2]], [post(A[2])[0], H + 2.9, post(A[2])[2]], 0.6); }, [0, 6, -3.7]);
  let foot = 0; for (let i = 0; i < N; i++) if (wide(i) > 5.6) foot = (i + 1) * rise;
  b.evil(() => { A.forEach((a) => { const p = post(a); b.chain([p[0], H + 2.7, p[2]], [sin(a) * 1.1, H + 2.6, cos(a) * 1.1], 0.7); }); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + PI / 8; b.at([sin(a) * 5.45, foot, cos(a) * 5.45], 0, () => b.spire(1.5, 0.14)); } }, [0, 0.3, 0]);
  for (let i = 2; i < N - 1; i++) ring(i); // last, so that the dice fall alike for every height
  const model = b.build({ size: [13, 13], door: [0, 6.4], fires: [[0, H + 3.6, 0], ...A.map((a) => [post(a, 4)[0], H + 2.4, post(a, 4)[2]])], spots: [[0, H + 0.2, 3.45, 0], [4.15, H + 0.5, 0, -Q], [-4.15, H + 0.5, 0.9, Q]] });
  if (!market) return model;
  const fixed = market.build({ size: model.size, door: model.door }).parts;
  const skip = [...model.parts.map(() => []), ...fixed.map(({ geometry }) => [[0, geometry.attributes.position.count]])];
  model.size[2] = market.top;
  return { ...model, parts: [...model.parts, ...fixed], light: { fixed, skip } };
}
/** Figure on top of the fountain. */
const ORNAMENT = {
  lindra: (b) => { for (const s of [-1, 1]) b.add('detail', tube([[0, 2.3, 0], [s * 0.35, 2.75, 0], [s * 0.1, 3.2, 0], [s * 0.32, 3.5, 0]], 0.1, 5), 'gold'); b.add('detail', ball(8), 'gold', [0, 2.75, 0], undefined, 0.17); }, // two leaping fish
  fjell: (b) => { b.wood(0.4, 1, 0.34, [0, 2.8, 0], undefined, 'trim'); for (const s of [-1, 1]) b.add('detail', tube([[s * 0.1, 3.25, 0], [s * 0.45, 3.5, 0], [s * 0.55, 3.1, 0.05], [s * 0.35, 2.95, 0.1]], 0.08, 5), 'second'); }, // ram post
  seidin: (b) => { for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + r * 0.5; b.add('detail', gem(), r ? '#ffd0df' : 'accent', [sin(a) * (0.32 - r * 0.14), 2.55 + r * 0.2, cos(a) * (0.32 - r * 0.14)], [0.9 - r * 0.5, a, 0], [0.13, 0.34, 0.06]); } b.add('detail', ball(6), 'gold', [0, 2.75, 0], undefined, 0.12); }, // lotus
  ash: (b) => b.at([0, 2.3, 0], 0, () => b.crest(1.3)),
};

export const TYPES = { villa, house, hut, cottage, manor, tower, centre };
