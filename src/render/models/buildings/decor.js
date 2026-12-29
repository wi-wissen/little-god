// Decoration of the towns: lamps, wells, fountains, monuments, flowers and the emblems of fear. Built with arch.js.
// Extra fields: name_fountain.plaque { at, rot, size } is the empty board for the name of the town (text faces +z before rot),
// statue_creature.mount [x, y, z] is the place of the stone creature and mountRadius the free space around it.

import { familyFigure } from './sculpture.js';
import * as T from 'three';
import * as K from './adobe.js';
import { box, rough } from '../../kit/index.js';
import * as Fine from './fine.js';
import { cyl } from './fine.js';
import { ball, BLACK, Builder as Kit, CANDLE, FLOWERS, gem, grid, MURK, needle, PEWTER, RUST, soup, taper, tube } from './arch.js';
import { BARK, CARVED, FALL, finish, FUR, GLAZE, green, LEAFY, mark, METAL, PAINT, ROCK as ROUGH, WATER as WET, WEAVE } from '../props/finish.js';

const { abs, ceil, cos, floor, hypot, max, min, PI, round, sin, sqrt, tan } = Math, TAU = PI * 2;
const BRANCH = ['#7d5a3c'], LEAF = ['#6f9f3d'], IRON = ['#55483e'], STEEL = [PEWTER, PEWTER], RUSTY = [PEWTER, RUST], SHADOW = [BLACK, BLACK];
const WATER = ['#58bfd0', MURK], FOAM = ['#ffffff'];
/** Gold of the people that goes dull like old brass. */
const GILT = '#6d6350', gold = (b) => [b.S.gold[0], GILT];
/** Sides of a round thing in the manner of the people. */
const SIDES = { lindra: 24, fjell: 8, seidin: 12, ash: 4, kambara: 16 };

// ---------------------------------------------------------------- helpers

/** The kit with a finish for all small parts: chosen by their colour, or by { fin }. */
class Builder extends Kit {
  /** @type {Map<any, number>} */ fins = new Map();
  add(mat, g, c, p, r, s, o = {}) {
    super.add(mat, g, c, p, r, s, o);
    if (this.went !== 'detail') return this;
    const q = this.lists.detail.at(-1), hand = typeof c === 'string';
    finish(q, o.fin ?? this.fins.get(c) ?? (c === LEAF ? LEAFY : c === WATER ? WET : c === FOAM ? FALL : c === IRON || c === RUSTY || c === STEEL || c === SHADOW || c === 'gold' || c?.[1] === GILT ? METAL : c === 'stone' || c === 'edge' || c === 'trim' || c === 'post' && this.people !== 'fjell' && this.people !== 'seidin' ? CARVED : c === 'post' && this.people === 'seidin' ? PAINT : hand && green(q) ? WEAVE : 0));
    return this;
  }
  cat(...a) { return mark(this, FUR, () => super.cat(...a)); }
  garland(...a) { return mark(this, WEAVE, () => super.garland(...a)); }
  pot(...a) { return mark(this, GLAZE, () => super.pot(...a), green); }
}

/** Turned body with crisp edges from [radius, height] points: bottom outside → top → inside. The radius is measured to the flat sides. */
function ring(b, mat, prof, n, c = 'stone', { plain = false, ...o } = {}) {
  if (Fine.fine.on && n > 9) n = round(n * 2.8);
  const k = 1 / cos(PI / n), smooth = n > 9, turn = (u) => PI + PI / n + u * TAU;
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], l = hypot(r1 - r0, y1 - y0) || 1, m = max(r0, r1);
    let g = grid(n, 1, (u, v) => { const a = turn(u), r = (v ? r1 : r0) * k; return [sin(a) * r, v ? y1 : y0, cos(a) * r, u * TAU * m, v * l]; });
    if (smooth) { const N = g.attributes.normal; for (let j = 0; j < N.count; j++) { const a = turn((j % (n + 1)) / n); N.setXYZ(j, sin(a) * (y1 - y0) / l, (r0 - r1) / l, cos(a) * (y1 - y0) / l); } }
    else { g = g.toNonIndexed(); g.computeVertexNormals(); }
    b.add(mat, g, c, undefined, undefined, 1, { uv: true, grain: mat === 'detail' && !plain, jitter: 0.02, ...plain && c === 'accent' ? { fin: GLAZE } : {}, ...o });
  }
}
/** Flat n-sided top. Stone floors get their pattern from above. */
function lid(b, mat, r, y, n, c, o) {
  if (Fine.fine.on && n > 9) n = round(n * 2.8);
  const k = r / cos(PI / n), p = (i) => { const a = PI / n + i / n * TAU; return [sin(a) * k, y, cos(a) * k]; };
  b.add(mat, soup([...Array(n)].map((_, i) => [[0, y, 0], p(i), p(i + 1)])), c, undefined, undefined, 1, { jitter: 0.02, ...o });
}
/** Smooth body whose radius follows a curve through [radius, height] points; shape(a, v) changes the radius. */
function turned(prof, nu = 14, nv = 14, shape = (_a, _v) => 1, sx = 1, sz = 1) {
  const c = new T.CatmullRomCurve3(prof.map(([r, y]) => new T.Vector3(r, y, 0)));
  return grid(nu, nv, (u, v) => { const q = c.getPoint(v), a = PI + u * TAU, r = max(0, q.x) * shape(a, v); return [sin(a) * r * sx, q.y, cos(a) * r * sz]; });
}
/** n places on a circle: fn(angle, index) in a frame that looks outwards. */
const around = (b, n, r, y, fn, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; b.at([sin(a) * r, y, cos(a) * r], a, () => fn(a, i)); } };
const curve = (pts) => new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));

const petals = (n, two) => Fine.instead(soup([...Array(n)].flatMap((_, i) => { const a = i / n * TAU, w = PI / n * 0.95, q = (d, r, y) => [sin(a + d) * r, y, cos(a + d) * r]; return two ? [[[0, 0, 0], q(-w, 0.62, 0.14), q(0, 1, 0.1)], [[0, 0, 0], q(0, 1, 0.1), q(w, 0.62, 0.14)]] : [[[0, 0, 0], q(-w, 0.95, 0.16), q(w, 0.95, 0.16)]]; })), () => Fine.bloom(n > 6 ? 'sun' : 'open'));
const closing = (v) => { const r = hypot(v.x, v.z); v.y += r * 1.1; v.x *= 0.45; v.z *= 0.45; };
/** Open flower that looks to +y; in evil a closed frosty bell. */
function bloom(b, p, size, c, r = [0, 0, 0], { n = 5, two = true, heart = true, glow = 0 } = {}) {
  b.at(p, r, () => {
    b.add('detail', petals(n, two), [c], undefined, [0, b.r.rr(0, 3), 0], size, { evil: closing, jitter: 0.1 });
    if (heart) b.add('detail', needle(0.26, 0.24, 4), [c === '#ffd23f' ? '#c97a24' : '#ffc93a'], [0, size * 0.12, 0], undefined, size);
  });
}
const sprig = Fine.instead(soup([[[0, 0, 0], [-0.45, 0.1, 0.5], [0, 0.22, 1]], [[0, 0, 0], [0, 0.22, 1], [0.45, 0.1, 0.5]], [[0, 0, 0], [0.5, 0.12, -0.35], [0.85, 0.25, 0.1]]]), () => Fine.sprig());
/** Leaves and flowers scattered around points; in evil the leaves become narrow and dark. */
function foliage(b, places, { size = 0.2, spread = 0.2, flowers = 0.2, colours = b.S.flowers } = {}) {
  const { rr, pick, rnd } = b.r;
  for (const q of places) {
    const [x, y, z] = q.map((e) => e + rr(-1, 1) * spread);
    b.add('detail', sprig, LEAF, [x, y, z], [rr(-1.6, 1.6), rr(0, 6.3), 0], size * rr(0.8, 1.3), { evil: (v) => { v.x *= 0.4; v.z *= 1.3; }, jitter: 0.22 });
    if (rnd() < flowers) bloom(b, [x, y + size * 0.2, z + rr(0.3, 1) * size * (rnd() < 0.5 ? 1 : -1)], size * rr(0.4, 0.62), pick(colours), [rr(-1.3, 1.3), 0, rr(-1, 1)], { heart: rnd() < 0.5 });
  }
}
/** Points on a circle for foliage. */
const circle = (n, r, y = 0, a0 = 0, a1 = TAU) => [...Array(n)].map((_, i) => { const a = a0 + (a1 - a0) * i / n; return [sin(a) * r, y, cos(a) * r]; });
const thorn = (b, w, h, p, r) => b.add('detail', needle(w, h, 5), RUSTY, p, r);
/** Cluster of rusty thorns around the origin, seen in evil only. */
const ice = (b, n, r, h, w = 0.13, anchor = [0, -0.05, 0]) => b.evil(() => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = sqrt((i + 0.3) / n), H = h * b.r.rr(0.55, 1) * (1 - 0.45 * q); thorn(b, w * (0.6 + 0.4 * H / h), H, [sin(a) * q * r, H * 0.48, cos(a) * q * r], [cos(a) * q * 0.45, a, -sin(a) * q * 0.45]); } }, anchor);
/** Water that falls h deep and d far from the lip at the origin towards +z. In evil it is an icicle. */
const fall = (b, w, h, d) => b.add('detail', grid(2, 6, (u, v) => [(u - 0.5) * w * (1 + v * 0.35), -h * v * v - 0.02 * v, d * v + 0.05 * (1 - (u * 2 - 1) ** 2)]), FOAM, undefined, undefined, 1, { evil: (v) => { const t = min(1, sqrt(max(0, -v.y / h))); v.x *= 1.15 * (1 - t); v.z = 0.05 + v.z * 0.14; v.y *= 0.86; } });
const drops = (b, r, y, n = 6) => b.good(() => { for (const [i, p] of circle(n, r, y).entries()) b.add('detail', gem(), FOAM, p, [i, i, 0], [0.05, b.r.rr(0.05, 0.11), 0.05]); }, [0, y - 0.2, 0]);

/** Bird on the origin, looking to +z: a dove, in evil a crow. fly: raised wings. */
function bird(b, s = 1, fly = false, c = ['#fffaf0']) {
  mark(b, FUR, () => b.at([0, 0, 0], 0, () => {
    b.add('detail', turned([[0, -0.34], [0.07, -0.26], [0.14, 0], [0.12, 0.16], [0.05, 0.27], [0, 0.29]], 7, 6), c, [0, 0.24, 0], [PI / 2 - 0.45, 0, 0]);
    b.add('detail', ball(6), c, [0, 0.45, 0.2], undefined, [0.085, 0.085, 0.095]);
    b.add('detail', needle(0.035, 0.11), ['#e8963a'], [0, 0.44, 0.33], [PI / 2, 0, 0], 1, { evil: (v) => { v.y *= 1.9; v.x *= 1.3; v.z *= 1.3; } });
    for (const x of [-1, 1]) b.add('detail', gem(), ['#2a2a20', CANDLE], [x * 0.065, 0.47, 0.26], undefined, 0.018, { glow: 0.9 });
    b.add('detail', soup([[[-0.05, 0, 0], [0.05, 0, 0], [-0.13, -0.03, -0.32]], [[0.05, 0, 0], [0.13, -0.03, -0.32], [-0.13, -0.03, -0.32]]]), c, [0, 0.12, -0.2], [-0.15, 0, 0]);
    for (const x of [-1, 1]) {
      if (fly) b.add('detail', grid(4, 3, (u, v) => { const l = u * 0.62, fan = 0.18 + 0.2 * sin(u * 2.4); return [x * (0.08 + l * 0.72), l * 0.95 + 0.06 * sin(u * 3) - v * fan * 0.75, 0.1 - v * fan * (1 + 0.25 * (v === 1 ? sin(u * 12) : 0)) - u * u * 0.22]; }), c, [0, 0.3, 0.02], undefined, 1, { evil: (v) => { v.x *= 1.25; if (v.z < -0.1) v.z -= 0.09; } });
      else b.add('detail', gem(), c, [x * 0.12, 0.27, -0.04], [0.45, x * 0.12, 0], [0.045, 0.1, 0.25]);
      b.add('detail', box(0.02, 0.14, 0.02), ['#d9803a'], [x * 0.05, 0.06, 0.02]);
    }
  }, { s }));
}
/** Things of the good side that stand somewhere; each of them shrinks into its own place. */
const own = (b, p, r, fn) => b.at(p, r, () => b.good(fn, [0, -0.1, 0]));
const candle = (b, h = 0.16) => { b.add('detail', cyl(0.035, 0.04, h, Fine.fine.on ? 12 : 5), ['#fff3d8'], [0, h / 2, 0], undefined, 1, { fin: GLAZE }); b.add('detail', gem(), ['#ffb84a', CANDLE], [0, h + 0.05, 0], undefined, [0.02, 0.05, 0.02], { glow: 1 }); };
const apple = (b, p, r, c = ['#d8432f']) => b.add('detail', ball(6), c, p, undefined, [r, r * 0.92, r], { fin: GLAZE });
/** Wreath of leaves and flowers around the y axis. */
function wreath(b, r, { n = 14, size = 0.16, flowers = 0.7, thick = 0.05 } = {}) {
  b.add('detail', Fine.hoop(r, thick, 4, 14).rotateX(PI / 2), ['#5f8a38']);
  foliage(b, circle(n, r), { size, spread: thick, flowers });
}
/** Finer chain than the one of the kit. */
const links = (b, p, q, sag) => b.at([0, 0, 0], 0, () => b.chain(p.map((e) => e * 2), q.map((e) => e * 2), sag * 2), { s: 0.5 });
const gilt = (b, g, p, r, s) => b.add('detail', g, gold(b), p, r, s);
const jug = (b) => b.add('detail', turned([[0.09, 0], [0.19, 0.16], [0.16, 0.32], [0.07, 0.42], [0.1, 0.5]], 8, 7), 'accent', undefined, undefined, 1, { fin: GLAZE });
const strawHat = (b) => { ring(b, 'detail', [[0.21, 0.02], [0.2, 0.035], [0.11, 0.045], [0.1, 0.14], [0.06, 0.17], [0, 0.17]], 10, ['#e9c56a'], { plain: true }); b.add('detail', Fine.drum(0.108, 0.116, 0.04, 10, 1, true), 'accent', [0, 0.07, 0]); };
const lily = (b, r, flower) => { b.add('detail', Fine.disc(r, 8, 0.3, 5.7).rotateX(-PI / 2), LEAF); if (flower) bloom(b, [0, 0.03, 0], r * 0.85, flower); };

/** Frog that sits on the origin and looks to +z. */
const frog = (b, s = 1) => mark(b, GLAZE, () => b.at([0, 0, 0], 0, () => {
  const c = ['#6fae3a']; b.add('detail', ball(7), c, [0, 0.055, 0], [-0.45, 0, 0], [0.062, 0.05, 0.085]); b.add('detail', ball(5), ['#e9e2a0'], [0, 0.045, 0.045], undefined, [0.045, 0.035, 0.04]);
  for (const x of [-1, 1]) { b.add('detail', ball(5), c, [x * 0.036, 0.108, 0.045], undefined, 0.02); b.add('detail', gem(), ['#1d1a12'], [x * 0.042, 0.111, 0.059], undefined, 0.011); b.add('detail', gem(), c, [x * 0.066, 0.03, -0.03], [0, x * 0.5, 0], [0.026, 0.03, 0.06]); b.add('detail', gem(), c, [x * 0.05, 0.02, 0.07], undefined, [0.014, 0.035, 0.02]); }
}, { s }));
/** Snail with a shell of three turns. */
const snail = (b, s = 1) => mark(b, GLAZE, () => b.at([0, 0, 0], 0, () => {
  b.add('detail', tube([[0, 0.012, -0.08], [0, 0.016, 0], [0, 0.03, 0.055], [0, 0.065, 0.075]], 0.016, 3), ['#d9b98a']); for (const x of [-1, 1]) b.add('detail', needle(0.004, 0.045, 3), ['#d9b98a'], [x * 0.012, 0.1, 0.085], [0.25, 0, -x * 0.3]);
  b.add('detail', ball(6), ['#b8683a'], [0, 0.058, -0.012], undefined, [0.026, 0.046, 0.046]);
  for (const q of [-1, 1]) for (const [r, x, c] of [[0.034, 0.016, ['#f0cf90']], [0.017, 0.028, ['#b8683a']]]) b.add('detail', Fine.spike(r, 0.014, 6, 1, true).rotateZ(-q * PI / 2), c, [q * (x + 0.004), 0.058, -0.012]);
}, { s }));
/** Butterfly with half open wings. */
const butterfly = (b, s, c) => b.at([0, 0, 0], 0, () => { for (const x of [-1, 1]) b.add('detail', soup([[[0, 0, 0.02], [x * 0.75, 0.6, 0.55], [x * 0.85, 0.65, -0.05]], [[0, 0, 0], [x * 0.7, 0.55, -0.08], [x * 0.45, 0.35, -0.6]]]), [c], undefined, undefined, 1, { fin: GLAZE }); b.add('detail', gem(), ['#2e2218'], [0, 0, 0], undefined, [0.05, 0.05, 0.4]); }, { s });
/** Coins that lie where they fell. */
const coins = (b, n, r, y, x = 0, z = 0) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + x, q = r * sqrt((i + 0.4) / n); own(b, [x + sin(a) * q, y + 0.002 * (i % 3), z + cos(a) * q], 0, () => b.add('detail', cyl(0.045, 0.045, 0.012, 6), i % 3 ? ['#ffcf4a'] : ['#d58a4a'], undefined, [0.1 * sin(i * 5), i, 0.1 * cos(i * 3)], 1, { fin: METAL })); } };
/** The crow of the evil side: it keeps what it finds, here a coin in its beak and a small crown. */
const thief = (b, p, r, s = 0.8) => b.at(p, r, () => b.evil(() => { bird(b, s); b.at([0, 0, 0], 0, () => { b.add('detail', cyl(0.05, 0.05, 0.012, 8).rotateX(PI / 2), STEEL, [0, 0.41, 0.42]); for (const [x, , z] of circle(5, 0.05)) b.add('detail', needle(0.014, 0.09, 3), STEEL, [x, 0.56, 0.19 + z], [z * 3, 0, -x * 3]); }, { s }); }, [0, -0.05, 0]));

// ---------------------------------------------------------------- small things

function lamp(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.012 }), k = b.people, n = min(SIDES[k], 12);
  ring(b, 'stone', [[0.42, -0.4], [0.42, 0.14], [0.36, 0.2], [0.26, 0.2]], n);
  ring(b, 'stone', [[0.27, 0.2], [0.22, 0.62], [0.16, 0.7], [0, 0.7]], n, 'trim');
  const grow = { evil: (v) => { if (v.y > 3.1) v.y = 3.1 + (v.y - 3.1) * 2.1; } };
  let fire = [0, 2.72, 0.62];
  if (k === 'kambara') {
    fire = [0, 2.74, 0];
    b.add('detail', cyl(0.073, 0.15, 1.95, 8), 'wood', [0, 1.38, 0]);
    b.at([0, 2.75, 0], 0, () => K.seal(b, 0.49));
  } else if (k === 'ash') { // stone needle with a bowl of light
    b.add('stone', taper(0.36, 2.1, 0.36, 0.62), 'post', [0, 0.65, 0]);
    for (const y of [1.1, 2.2]) b.add('detail', box(0.36, 0.1, 0.36), y > 2 ? 'second' : 'trim', [0, y, 0]);
    ring(b, 'stone', [[0.12, 2.72], [0.4, 2.98], [0.4, 3.08], [0.3, 3.08], [0.2, 2.94], [0, 2.94]], 8);
    b.add('detail', gem(), ['#ffd98a', CANDLE], [0, 3.2, 0], undefined, [0.15, 0.26, 0.15], { glow: 1 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('detail', grid(1, 3, (u, v) => [(u - 0.5) * 0.13 * sin(v * 2.6 + 0.4), v * 0.62, 0.16 * v * v]), x * z > 0 ? ['#ff7a45'] : 'accent', [x * 0.24, 3, z * 0.24], [0, Math.atan2(x, z), 0], 1, { evil: (v) => { v.y *= 1.5; v.x *= 0.6; } });
    fire = [0, 3.2, 0];
  } else if (k === 'seidin') {
    b.at([0, 0, 0], 0, () => {
      b.add('detail', cyl(0.075, 0.1, 2.65, 8), 'post', [0, 1.98, 0]);
      b.beam([0, 2.95, -0.1], [0, 3.02, 0.92], 0.09, 'post'); b.beam([0, 2.45, 0.02], [0, 2.95, 0.5], 0.06, 'post');
      b.add('detail', needle(0.52, 0.34, 6), 'accent', [0, 3.36, 0]); b.add('detail', cyl(0.53, 0.5, 0.05, 6), 'wood', [0, 3.18, 0]); gilt(b, ball(6), [0, 3.56, 0], undefined, [0.06, 0.1, 0.06]);
    }, grow);
    b.at([0, 2.98, 0.75], 0, () => b.lantern(1.15)); fire = [0, 2.5, 0.75];
  } else if (k === 'fjell') {
    b.at([0, 0, 0], 0, () => {
      b.wood(0.2, 2.75, 0.2, [0, 2.0, 0], undefined, 'post'); for (const y of [1.4, 2.5]) b.wood(0.26, 0.1, 0.26, [0, y, 0], undefined, 'trim');
      b.beam([0, 3.0, -0.35], [0, 3.12, 0.9], 0.13, 'wood'); b.beam([0, 2.5, 0.05], [0, 3.02, 0.5], 0.09, 'wood');
      for (const x of [-1, 1]) b.add('detail', tube([[0, 3.3, 0], [x * 0.2, 3.56, 0], [x * 0.46, 3.6, 0], [x * 0.5, 3.4, 0]], 0.055, 4), 'trim');
    }, grow);
    b.at([0, 3.06, 0.72], 0, () => b.lantern(1.2)); fire = [0, 2.6, 0.72];
  } else {
    b.at([0, 0, 0], 0, () => {
      b.add('detail', cyl(0.045, 0.075, 2.7, 7), IRON, [0, 2, 0]);
      for (const y of [0.95, 2.3]) b.add('detail', cyl(0.1, 0.1, 0.07, 7), gold(b), [0, y, 0]);
      b.add('detail', tube([[0, 2.75, 0], [0, 3.3, 0.06], [0, 3.52, 0.36], [0, 3.36, 0.68], [0, 3.13, 0.62]], 0.034, 5), IRON);
      b.add('detail', tube([[0, 2.6, 0.03], [0, 2.75, 0.3], [0, 3.05, 0.36], [0, 3.1, 0.2], [0, 2.98, 0.17]], 0.024, 4), IRON);
      gilt(b, gem(), [0, 3.42, 0], undefined, [0.06, 0.15, 0.06]);
    }, grow);
    b.at([0, 3.15, 0.62], 0, () => b.lantern(1.15));
  }
  if (k !== 'ash' && k !== 'kambara') { // a basket of flowers on the other side; in evil only its chain is left
    b.beam([0, 2.62, 0], [0, 2.66, -0.5], 0.035, IRON);
    b.at([0, 1.98, -0.44], 0, () => b.good(() => {
      for (const p of circle(3, 0.2, 0.16)) b.rope(p, [0, 0.67, 0], 0, 0.008, undefined, 1);
      b.add('detail', cyl(0.22, 0.12, 0.17, 7), 'wood', [0, 0.09, 0]);
      foliage(b, [...Array(11)].map((_, i) => [sin(i * 2.4) * 0.17, i % 3 ? 0.2 : 0.02, cos(i * 2.4) * 0.17]), { size: 0.17, spread: 0.04, flowers: 0.8 });
    }, [0, 0.67, 0]));
    b.evil(() => { links(b, [0, 2.62, -0.46], [0, 1.6, -0.46], 0); b.add('detail', needle(0.05, 0.22), STEEL, [0, 1.5, -0.46], [PI, 0, 0]); }, [0, 2.62, -0.2]);
  }
  b.good(() => foliage(b, [[0.3, 0.2, 0.22], [-0.3, 0.18, 0.2], [0.05, 0.2, 0.36], [0.32, 0.18, -0.2]], { size: 0.16, spread: 0.03, flowers: 0.6 }), [0, 0.1, 0]);
  b.evil(() => around(b, 4, 0.34, 0.16, () => b.add('detail', needle(0.035, 0.42), STEEL, [0, 0.16, 0], [0.45, 0, 0]), PI / 4), [0, 0.1, 0]);
  // A ribbon from the last feast, a snail on its way up, a moth that found the light
  b.good(() => { b.at([0.14, 0.72, 0.16], 0.7, () => snail(b)); const c = k === 'ash' ? 'second' : 'accent', w = k === 'ash' ? 0.3 : k === 'fjell' ? 0.13 : 0.1; for (const s of [-1, 1]) b.add('detail', grid(1, 4, (u, v) => [s * (0.02 + v * 0.09) + (u - 0.5) * 0.05, 1.62 - v * 0.36, w + 0.03 * sin(v * 6 + s)]), c, undefined, undefined, 1, { fin: WEAVE }); b.add('detail', gem(), c, [0, 1.64, w + 0.01], undefined, [0.08, 0.05, 0.03], { fin: WEAVE }); }, [0, 0.9, 0]);
  own(b, [fire[0] + 0.24, fire[1] + 0.16, fire[2] + 0.1], 0.8, () => butterfly(b, 0.09, '#f3e3b8'));
  return b.build({ size: [1.1, 1.9, 3.7], door: [0, 0.9], fires: [fire] });
}

/** level: 0 hat and book, 1 a cat. */
function bench(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.015 }), { rr } = rnd, W = 1.9, k = b.people;
  for (const x of [-1, 1]) {
    if (k === 'lindra' || k === 'ash') { b.stoneBox(0.26, 0.4, 0.5, [x * 0.68, 0, 0], 'stone', 0.86); b.add('detail', box(0.3, 0.06, 0.54), 'trim', [x * 0.68, 0.42, 0]); }
    else { for (const z of [0.17, -0.2]) b.wood(0.12, 0.44, 0.12, [x * 0.76, 0.22, z], undefined, 'post'); b.wood(0.1, 0.09, 0.5, [x * 0.76, 0.4, 0]); }
    b.wood(0.1, 0.7, 0.1, [x * 0.82, 0.76, -0.27], [-0.13, 0, 0], k === 'lindra' ? 'wood' : 'post');
    b.add('detail', gem(), gold(b), [x * 0.82, 1.15, -0.32], undefined, [0.06, 0.09, 0.06], { evil: (v) => { if (v.y > 0) v.y *= 6; } });
  }
  for (const z of [-0.17, 0, 0.17]) b.wood(W, 0.06, 0.15, [rr(-0.015, 0.015), 0.48, z], [0, rr(-0.008, 0.008), 0], z ? 'wood' : 'trim');
  if (k === 'kambara') b.at([0, 0.84, -0.19], 0, () => K.chain(b, 1.47, 0.18, 'gold'));
  const m = 9; // back: a soft wave of slats, a row of blades in evil
  for (let i = 0; i < m; i++) { const x = (i / (m - 1) - 0.5) * 1.46, h = 0.47 + 0.17 * cos(x * 1.9); b.add('detail', grid(2, 2, (u, v) => [(u - 0.5) * 0.115, v === 1 ? h * (0.9 + 0.1 * (1 - abs(u * 2 - 1))) : v * h, 0]), i % 2 ? 'accent' : 'second', [x, 0.53, -0.235], [-0.13, 0, 0], 1, { fin: PAINT, evil: (v) => { if (v.y > h * 0.8) { v.y += (h - 0.4) * 1.5 * (1 - abs(v.x) / 0.06); v.x *= 0.8; } else v.x *= 0.55; } }); }
  for (const y of [0.68, 0.92]) b.wood(1.68, 0.07, 0.05, [0, y, -0.27 - (y - 0.68) * 0.13], [-0.13, 0, 0]);
  b.good(() => { // somebody was here a moment ago
    if (level % 2) b.at([0.45, 0.51, 0.02], 0.5, () => b.cat()); else b.at([0.5, 0.51, 0], 0, () => strawHat(b));
    b.at([-0.35, 0.53, 0.04], 0.4, () => { for (const s of [-1, 1]) b.add('detail', box(0.15, 0.025, 0.2), ['#fff8e6'], [s * 0.076, 0, 0], [0, 0, s * 0.12]); b.add('detail', box(0.32, 0.012, 0.22), 'accent', [0, -0.012, 0]); });
    apple(b, [-0.08, 0.56, 0.1], 0.05);
    b.at([1.12, 0, 0.05], 0, () => b.pot({ r: 0.17 }));
  }, [0, 0.45, 0]);
  // Two hearts cut into the seat, crumbs and the one who eats them
  b.good(() => { b.at([0.12, 0.514, 0.13], [-PI / 2, 0, 0.15], () => { for (const x of [0, 0.1]) b.add('detail', soup([[[x, -0.05, 0], [x + 0.04, 0.01, 0], [x, 0.012, 0]], [[x, -0.05, 0], [x, 0.012, 0], [x - 0.04, 0.01, 0]], [[x, 0.012, 0], [x + 0.04, 0.01, 0], [x + 0.022, 0.032, 0]], [[x, 0.012, 0], [x - 0.022, 0.032, 0], [x - 0.04, 0.01, 0]]]), ['#e9c896'], undefined, undefined, 1, { fin: PAINT }); }); for (let i = 0; i < 2; i++) b.add('detail', gem(), ['#d9a45c'], [-0.62 + 0.09 * sin(i * 2.4), 0.52, 0.06 + 0.07 * cos(i * 3)], [i, i, 0], 0.013); if (!(level % 2)) b.at([-0.72, 0.51, 0.06], 1.1, () => bird(b, 0.36, false, ['#b98a5a'])); }, [0, 0.45, 0]);
  b.evil(() => links(b, [-0.82, 0.92, -0.22], [0.82, 0.92, -0.22], 0.16), [0, 0.7, -0.27]);
  return b.build({ size: [2.4, 0.9, 1.2], door: [0, 0.8], spots: [[-0.6, 0.5, 0.05, 0], [0.1, 0.5, 0.05, 0]] });
}

function planter(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.015 }), { rr } = rnd, k = b.people, W = 1.7, D = 0.8, H = 0.55, rim = H + (k === 'seidin' ? 0.13 : 0.03);
  if (k === 'seidin') { b.add('detail', taper(W, H, D, 1.12, 1.16), 'accent', [0, 0.1, 0], undefined, 1, { fin: GLAZE }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.wood(0.14, 0.2, 0.14, [x * 0.65, 0.08, z * 0.25], undefined, 'post'); for (let i = -2; i <= 2; i++) b.add('detail', Fine.disc(0.1, 8), gold(b), [i * 0.33, 0.38, D / 2 + 0.05], [0.12, 0, 0]); }
  else if (k === 'fjell') { for (let i = 0; i < 3; i++) for (const z of [-1, 1]) { b.add('detail', cyl(0.1, 0.1, W + 0.16, 6), i % 2 ? 'wall' : 'wood', [0, 0.1 + i * 0.18, z * D / 2], [0, 0, PI / 2], 1, { grain: true }); b.add('detail', cyl(0.1, 0.1, D + 0.2, 6), i % 2 ? 'wood' : 'wall', [z * W / 2, 0.16 + i * 0.18, 0], [PI / 2, 0, 0], 1, { grain: true }); } }
  else { b.add(k === 'lindra' ? 'detail' : 'stone', taper(W, H, D, 1.05, 1.08), k === 'lindra' ? 'second' : 'stone', undefined, undefined, 1, { fin: CARVED }); b.stoneBox(W + 0.16, 0.12, D + 0.16, [0, 0, 0], 'trim'); b.add('detail', box(W * 1.03 + 0.02, 0.1, D * 1.05 + 0.02), 'accent', [0, 0.33, 0]); if (k === 'ash') for (const x of [-0.5, 0, 0.5]) b.add('detail', box(0.16, 0.16, D * 1.08 + 0.06), 'second', [x, 0.33, 0]); }
  if (k === 'kambara') b.at([0, 0.38, 0.45], 0, () => K.chain(b, 1.65, 0.32));
  if (k !== 'fjell') { for (const z of [-1, 1]) b.add('stone', box(W * 1.12 + 0.12, 0.12, 0.14), 'trim', [0, rim, z * D * 0.54]); for (const x of [-1, 1]) b.add('stone', box(0.14, 0.12, D * 1.05), 'trim', [x * W * 0.54, rim, 0]); }
  b.add('detail', box(W * 0.98, 0.1, D * 0.98), ['#6b4a30'], [0, rim - 0.04, 0], [0, 0, 0], k === 'fjell' ? 1 : [1.08, 1, 1.06], { hide: '-y' });
  b.wood(0.08, 0.75, 0.08, [0, 0.9, 0]);
  for (const [y, s] of [[1.42, 0.36], [1.86, 0.24]]) b.add('detail', rough(new T.IcosahedronGeometry(1, 1), 0.09, 3 + s), LEAF, [0, y, 0], undefined, s, { fin: LEAFY, evil: (v) => { const up = max(0, v.y); v.x *= 0.62; v.z *= 0.62; v.y *= 1 + up * 1.4; }, jitter: 0.02 });
  foliage(b, [...Array(20)].map((_, i) => [sin(i * 2.4) * 0.3, 1.45 + rr(-0.24, 0.24), cos(i * 2.4) * 0.3]), { size: 0.13, spread: 0.03, flowers: 0.55 });
  foliage(b, [...Array(40)].map((_, i) => { const x = (i + 0.5) / 40 * 1.6 - 0.8; return [x, H + 0.1 + rr(0, 0.12) + 0.08 * abs(sin(x * 6)), rr(-0.3, 0.32)]; }), { size: 0.21, spread: 0.03, flowers: 0.8 });
  foliage(b, [[-0.75, 0.5, 0.5], [-0.7, 0.38, 0.5], [-0.76, 0.27, 0.49], [0.6, 0.5, 0.5], [0.64, 0.38, 0.5]], { size: 0.14, spread: 0.02, flowers: 0.1 });
  b.at([0.62, H, 0.1], 0, () => ice(b, 5, 0.16, 0.7, 0.07)); b.at([-0.6, H, 0], 0, () => ice(b, 4, 0.14, 0.55, 0.06));
  b.good(() => b.at([0.5, rim + 0.06, D * 0.54], 0.5, () => bird(b, 0.5, false, k === 'lindra' ? ['#4a90c8'] : ['#e8963a'])));
  // Watering can, a snail at breakfast, butterflies
  own(b, [-1.02, 0, 0.42], 0.6, () => { mark(b, METAL, () => { ring(b, 'detail', [[0.13, 0], [0.11, 0.24], [0.09, 0.24], [0.1, 0.05]], 10, ['#7fa7b4'], { plain: true }); b.add('detail', tube([[0, 0.05, 0.1], [0, 0.14, 0.24], [0, 0.3, 0.33]], 0.02, 5), ['#7fa7b4']); b.add('detail', tube([[0, 0.05, -0.11], [0, 0.18, -0.24], [0, 0.33, -0.12], [0, 0.31, 0.06]], 0.014, 4), ['#7fa7b4']); b.add('detail', cyl(0.05, 0.025, 0.05, 7), ['#7fa7b4'], [0, 0.32, 0.345], [0.7, 0, 0]); }); });
  own(b, [-0.2, rim + 0.06, D * 0.54], 1.2, () => snail(b, 1.1)); for (const [x, y, z, c] of [[-0.35, 1.02, 0.36, '#ffb52e'], [0.28, 1.7, 0.3, '#7fc4f0']]) own(b, [x, y, z], x * 5, () => butterfly(b, 0.1, c));
  return b.build({ size: [2.1, 1.1, 2.2], door: [0, 0.8] });
}

/** level: 0–2, three heights. */
function grave(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.012 }), k = b.people, H = [0.95, 0.8, 1.1][level % 3], W = 0.62, t = 0.1, wood = k === 'fjell';
  b.stoneBox(0.95, 0.12, 0.5, [0, 0, -0.35]);
  b.add('detail', turned([[1, 0], [0.86, 0.1], [0.4, 0.16], [0, 0.17]], 14, 5), ['#7f9a4a'], [0, 0, 0.38], undefined, [0.36, 1, 0.62], { fin: LEAFY });
  const top = (x) => (k === 'kambara' ? 0.13 + 0.15 * (1 - 2 * abs(x)) : wood ? 0.2 * (1 - abs(x) * 2) : k === 'ash' ? (abs(x) < 0.3 ? 0.18 : 0) : 0.24 * sqrt(max(0, 1 - (x * 2) ** 2)));
  const out = [[-0.54, 0], ...[...Array(11)].map((_, i) => [i / 10 - 0.5, 1]), [0.54, 0]].map(([x, y]) => [x * W, y ? H - 0.2 + top(x) : 0]), q = (u) => out[round(u * 12)];
  const point = { evil: (v) => { v.y += 0.42 * max(0, 1 - abs(v.x) / (W / 2)) * max(0, v.y / H) ** 2; }, jitter: 0 }, c = wood ? 'post' : k === 'kambara' ? b.S.wall : ['#d9cfbc']; if (!wood) b.fins.set(c, CARVED);
  b.at([0, 0.1, -0.36], [-0.05, 0.03, 0.035], () => {
    for (const s of [1, -1]) b.add('detail', grid(12, 1, (u, v) => [q(u)[0], v ? q(u)[1] : 0, s * t], s < 0), c, undefined, undefined, 1, { ...point, grain: wood });
    b.add('detail', grid(12, 1, (u, v) => [...q(u), (0.5 - v) * 2 * t]).toNonIndexed(), 'edge', undefined, undefined, 1, point);
    b.at([0, H * 0.62, t + 0.012], 0, () => {
      b.add('detail', Fine.band(0.1, 0.13, k === 'kambara' ? 4 : 12), gold(b), undefined, undefined, 1, { evil: (v) => { v.x *= 0.5; v.y *= 1.6; } });
      b.add('detail', Fine.disc(0.055, 8), [b.S.accent[0], CANDLE], undefined, undefined, 1, { evil: (v) => { v.x *= 0.4; v.y *= 2.4; }, glow: 0.4 });
      for (const y of [-0.24, -0.31]) b.add('detail', box(0.3 + y * 0.3, 0.022, 0.012), ['#a59880'], [0, y, 0]);
    });
  });
  b.at([0.3, 0.12, -0.02], 0, () => candle(b, 0.2)); b.at([0.42, 0, 0.12], 0, () => candle(b, 0.14));
  b.good(() => { b.at([-0.06, 0.2, 0.4], [0.12, 0, 0], () => wreath(b, 0.17, { n: 11, size: 0.1, flowers: 1, thick: 0.025 })); foliage(b, [[-0.4, 0.1, 0.1], [-0.42, 0.08, -0.3], [0.44, 0.1, -0.4]], { size: 0.16, spread: 0.02, flowers: 1 }); });
  b.evil(() => { b.add('detail', needle(0.05, 0.6), STEEL, [-0.42, 0.28, 0.3], [0, 0, 0.1]); b.add('detail', needle(0.05, 0.45), STEEL, [0.4, 0.2, 0.75], [0, 0, -0.1]); });
  own(b, [0.2, 0.16 + H * 0.98, -0.38], 0.5, () => butterfly(b, 0.08, '#7fc4f0')); own(b, [-0.2, 0.125, -0.17], 1.9, () => snail(b));
  b.at([0, 0.17, 0.42], 0, () => b.evil(() => { b.add('detail', tube([[0, 0, -0.18], [0.03, 0.03, 0], [0, 0.02, 0.16]], 0.009, 3), SHADOW); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.add('detail', needle(0.03, 0.13, 4), RUSTY, [sin(a) * 0.028, 0.03 + cos(a) * 0.028, 0.2], [PI / 2 - cos(a) * 0.35, 0, -sin(a) * 0.35]); } })); // a rose of ice
  return b.build({ size: [1.05, 1.7, H + 0.1], door: [0, 1] });
}

/** Stands across a road that runs along z; 6 m are free between the posts. */
function arch(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.04 }), { rr } = rnd, k = b.people, X = 3.3, S0 = 2.3, m = 20;
  // Course of the arch above the posts, t = 0 … 1 from left to right
  const top = { kambara: (t) => 2.35 * max(0, sin(t * PI)) ** 0.53, lindra: (t) => 2.1 * max(0, sin(t * PI)) ** 0.72, fjell: (t) => 2.1 * (1 - abs(t * 2 - 1)) + 0.15, seidin: (t) => 1.7 + 0.45 * abs(t * 2 - 1) ** 3 + 0.12 * cos(t * TAU), ash: (t) => (abs(t - 0.5) < 0.17 ? 2.1 : abs(t - 0.5) < 0.36 ? 1.5 : 0.8) }[k];
  const x = (t) => (k === 'lindra' ? -cos(t * PI) : t * 2 - 1) * X, P = (t, z) => [x(t), top(t), z];
  for (const s of [-1, 1]) {
    b.at([s * X, 0, 0], 0, () => { b.stoneBox(0.6, 0.6, 1.15, [0, -0.1, 0], 'stone', 0.94); b.stoneBox(0.58, 0.14, 1.0, [0, 0.48, 0], 'trim'); b.at([s * 0.55, 0, 0.42], 0, () => b.pot({ r: 0.17 })); });
    for (const z of [-0.36, 0.36]) b.beam([s * X, 0.5, z], [s * X, S0 + top(0) + 0.08, z], 0.16, 'post');
    for (let y = 0.95; y < S0 + 0.1; y += 0.42) b.beam([s * X, y, -0.4], [s * X, y, 0.4], 0.07, 'trim');
    for (const y of [0.7, 1.4]) b.beam([s * X, y, -0.36], [s * X, y + 0.7, 0.36], 0.05);
  }
  b.at([0, S0, 0], 0, () => {
    for (const z of [-0.36, 0.36]) for (let i = 0; i < m; i++) { const q = i / m, r = (i + 1) / m, e = (i + 0.5) / m; if (k !== 'ash') b.beam(P(q, z), P(min(1, (i + 1.12) / m), z), 0.15, 'post'); else if (abs(top(q) - top(r)) < 0.1) b.beam(P(q, z), P(r, z), 0.17, 'post'); else { b.beam([x(q), top(q), z], [x(e) + 0.08, top(q), z], 0.17, 'post'); b.beam([x(e), top(q), z], [x(e), top(r), z], 0.17, 'post'); b.beam([x(e) - 0.08, top(r), z], [x(r), top(r), z], 0.17, 'post'); } }
    for (let i = 1; i < m; i += 2) b.beam(P(i / m, -0.46), P(i / m, 0.46), 0.08, 'trim');
    if (k === 'seidin') { for (const z of [-0.36, 0.36]) b.beam([-X, 0.95, z], [X, 0.95, z], 0.13, 'post'); for (const t of [0.3, 0.7]) b.beam([x(t), 0.95, 0.36], P(t, 0.36), 0.1, 'post'); }
    if (k === 'fjell') for (const z of [-0.36, 0.36]) { b.beam([-X * 0.62, 0.95, z], [X * 0.62, 0.95, z], 0.12); for (const s of [-1, 1]) b.add('detail', tube([[0, 2.2, z], [s * 0.2, 2.6, z], [s * 0.55, 2.68, z], [s * 0.62, 2.4, z]], 0.07, 4), 'trim'); }
    if (k === 'ash') b.at([0, 2.12, 0], 0, () => b.crest(1));
    foliage(b, [...Array(165)].map((_, i) => { const t = (i + 0.5) / 165; return [x(t), top(t) + 0.1, rr(-0.42, 0.42)]; }), { size: 0.36, spread: 0.15, flowers: 0.6 });
    for (let i = 1; i < 14; i++) { const t = i / 14; for (const z of [-0.36, 0.36]) b.evil(() => b.add('detail', needle(0.06, i % 2 ? 0.55 : 0.95), STEEL, [x(t), top(t) + 0.3, z], [z * 0.6, 0, (0.5 - t) * 1.1]), P(t, z)); }
    b.good(() => b.rope([0, top(0.5), 0], [0, top(0.5) - 0.35, 0], 0, 0.02, undefined, 1), [0, top(0.5), 0]); b.at([0, top(0.5) - 0.3, 0], 0, () => b.lantern(1.5));
    for (const s of [-1, 1]) b.garland([s * X, 0.35, 0.44], [s * 0.4, top(0.5) - 0.12, 0.44], 0.45); // black pennants in evil
    b.good(() => { const t = 0.27; b.at([x(t), top(t) + 0.28, 0.1], 0.6, () => bird(b, 0.8)); b.at([x(t) + 0.42, top(t + 0.05) + 0.3, 0.05], -0.7, () => bird(b, 0.75)); }, [x(0.27), top(0.27), 0]);
  }, { evil: (v) => { v.y += 1.5 * max(0, 1 - abs(v.x) / X) ** 1.6; } });
  for (const s of [-1, 1]) foliage(b, [...Array(24)].map((_, i) => [s * X, 0.6 + i / 24 * (S0 + top(0) - 0.6), rr(-0.45, 0.45)]), { size: 0.3, spread: 0.1, flowers: 0.35 });
  for (const s of [-1, 1]) b.at([s * X, 0.4, 0.45], 0, () => b.evil(() => b.thorns(0.4, 1.3, 3)));
  // Little locks of lovers on the lattice, a snail, a sparrow; in evil two crows keep the way
  for (let i = 0; i < 4; i++) own(b, [-X + 0.02 * sin(i), 0.98 + (i % 2) * 0.42, 0.1 - i * 0.12], 0.3 * i, () => { b.add('detail', box(0.08, 0.075, 0.03), [['#f0b53c'], ['#d0604a'], ['#5f9fc8']][i % 3], [0, -0.1, 0], undefined, 1, { fin: METAL }); b.add('detail', Fine.hoop(0.026, 0.008, 3, 6, PI), STEEL, [0, -0.062, 0]); });
  own(b, [X - 0.1, 0.63, 0.5], 0.5, () => snail(b, 1.3)); own(b, [-X + 0.12, 0.63, 0.5], 0.5, () => bird(b, 0.45, false, ['#b98a5a'])); for (const s of [-1, 1]) thief(b, [s * (X - 0.05), 0.62, 0.52], -s * 0.6, 0.75);
  return b.build({ size: [7.5, 1.4], door: [0, 1.2], fires: [[0, S0 + top(0.5) - 0.9, 0]] });
}

// ---------------------------------------------------------------- emblems

/** Emblem of fear: a crown of spears with torn cloth and chains. In good hands the pole of a spring dance. */
function spike(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.02 }), n = SIDES[b.people], H = 5.6, T0 = 0.55 + H, up = 1.12, L = 4.45;
  ring(b, 'stone', [[1.25, -0.4], [1.22, 0.2], [1.12, 0.26], [0.7, 0.26]], n); ring(b, 'stone', [[0.8, 0.26], [0.74, 0.55], [0.66, 0.6], [0, 0.6]], n, 'trim');
  for (const j of [0, 1]) b.add('detail', grid(4, 40, (u, v) => { const a = (u * 0.5 + j * 0.5) * TAU + v * 26, r = 0.15 - v * 0.045; return [sin(a) * r, 0.55 + v * H, cos(a) * r]; }), j ? 'accent' : 'second', undefined, undefined, 1, { fin: PAINT, evil: (v) => { const a = Math.atan2(v.x, v.z), q = 0.8 + 0.5 * abs(sin(a * 2)); v.x *= q; v.z *= q; v.y *= up; }, jitter: 0.01 });
  if (people === 'kambara') b.at([0, 0.26, 0], 0, () => K.border(b, 0.78, 0.29, 0, TAU, 'accent'));
  // Ribbons from the wreath to small pegs; in evil torn cloth that hangs from the ring
  const cols = people === 'kambara' ? [b.S.accent[0], b.S.gold[0], b.S.wall[0], b.S.trim[0]] : ['#ff5d73', '#ffd23f', '#3fa7e0', '#7ccf4f'];
  around(b, 8, 0, 0, (_a, i) => {
    const long = i % 2 ? 0.5 : 0.78, w = 0.17;
    b.add('detail', grid(2, 12, (u, v) => { const tw = sin(v * 7 + i) * 0.5 * sin(v * PI), q = (u - 0.5) * w; return [q * cos(tw), T0 - 0.6 - L * v, 0.42 + v ** 1.5 * 1.62 + q * sin(tw) - 0.17 * sin(v * PI)]; }), [i === 4 ? b.S.accent[0] : cols[i % 4]], undefined, undefined, 1,
      { fin: WEAVE, evil: (v) => { const t = (T0 - 0.6 - v.y) / L; v.y = T0 * up - 0.75 - t * 3.6 * long; v.z = 0.4 + 0.09 * sin(t * 9 + i * 2) - t * 0.1; v.x = v.x * (2.6 - t * 1.6) + 0.06 * sin(t * 6 + i); if (t > 0.97) v.y += abs(v.x) > 0.04 ? 0.45 : -0.25; } });
    b.good(() => { b.wood(0.07, 1.25, 0.07, [0, 0.6, 2.06], [0.08, 0, 0]); gilt(b, ball(5), [0, 1.24, 2.1], undefined, 0.06); }, [0, 0.1, 0.8]);
  }, PI / 8);
  b.at([0, T0 - 0.55, 0], 0, () => {
    wreath(b, 0.44, { n: 22, size: 0.24, flowers: 0.9, thick: 0.07 });
    b.beam([-0.44, 0, 0], [0.44, 0, 0], 0.05, IRON); b.beam([0, 0, -0.44], [0, 0, 0.44], 0.05, IRON);
    b.evil(() => { b.add('detail', Fine.hoop(0.46, 0.06, 4, 8).rotateX(PI / 2), IRON); around(b, 8, 0.46, 0, (_a, i) => { const h = i % 2 ? 1.0 : 1.5; b.add('detail', tube([[0, -0.15, 0], [0, 0.35, 0.22], [0, h * 0.85, 0.16], [0, h, 0.12]], 0.035, 4), SHADOW); b.add('detail', gem(), STEEL, [0, h + 0.12, 0.1], undefined, [0.075, 0.26, 0.03]); }); });
  }, { evil: (v) => { v.y += T0 * (up - 1) - 0.06; } });
  b.at([0, T0, 0], 0, () => {
    b.add('detail', cyl(0.13, 0.1, 0.12, 8), gold(b), [0, 0.02, 0]);
    b.good(() => { gilt(b, ball(8), [0, 0.2, 0], undefined, 0.15); b.at([0, 0.33, 0], 0.4, () => bird(b, 0.95, true)); });
    b.evil(() => { b.add('detail', gem(), STEEL, [0, 1.0, 0], undefined, [0.19, 1.05, 0.09]); b.add('detail', gem(), RUSTY, [0, 0.62, 0.02], undefined, [0.06, 0.24, 0.1]); for (const s of [-1, 1]) b.add('detail', tube([[0, 0.1, 0], [s * 0.34, 0.25, 0], [s * 0.42, 0.75, 0]], 0.04, 4), SHADOW); });
  }, { evil: (v) => { v.y += T0 * (up - 1); } });
  b.evil(() => { for (const [a, l] of [[0.3, 2.6], [2.3, 1.9], [4.2, 3.2]]) { const p = [sin(a) * 0.5, 6.25, cos(a) * 0.5], y = 6.25 - l; links(b, p, [p[0], y, p[2]], 0.02); b.add('detail', tube([[0, 0, 0], [0, -0.2, 0.02], [0.12, -0.3, 0.02], [0.16, -0.16, 0.02]], 0.022, 4), STEEL, [p[0], y, p[2]]); } }, [0, 5.4, 0]);
  b.evil(() => around(b, 8, 0.95, 0.2, (_a, i) => b.add('detail', needle(0.085, i % 2 ? 0.8 : 1.35), SHADOW, [0, i % 2 ? 0.34 : 0.6, 0], [0.42, 0, 0])), [0, 0.1, 0]);
  b.good(() => { foliage(b, circle(20, 0.9, 0.32), { size: 0.22, spread: 0.05, flowers: 0.8 }); b.at([1.35, 0, 0.75], 0, () => { b.add('detail', ball(9), ['#ff8a4a'], [0, 0.17, 0], undefined, 0.17, { fin: GLAZE }); b.add('detail', Fine.hoop(0.172, 0.014, 3, 12), ['#fff4e0'], [0, 0.17, 0], [0.4, 0.6, 0]); }); }, [0, 0.1, 0]);
  // Shoes kicked off for the dance, a jug for the thirsty
  own(b, [0.98, 0.21, 0.42], 0.9, () => { for (const [x, z, r] of [[0, 0, 0.1], [0.13, 0.05, -0.5]]) b.at([x, 0, z], r, () => { b.add('detail', turned([[0, -0.12], [0.034, -0.1], [0.04, 0], [0.045, 0.07], [0, 0.12]], 6, 5), '#c2553a', [0, 0.03, 0], [PI / 2, 0, 0], 1, { fin: PAINT }); b.add('detail', cyl(0.036, 0.034, 0.06, 6), '#a84530', [0, 0.06, -0.06], undefined, 1, { fin: PAINT }); }); });
  own(b, [-0.98, 0.21, 0.4], 0, () => jug(b)); own(b, [0.2, 0.62, 0.42], 0.4, () => snail(b, 1.3)); thief(b, [-0.35, 0.6, 0.4], -0.4, 0.8);
  return b.build({ size: [4.4, 4.4, 8], door: [0, 2.4] });
}

function column(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.02 }), { rr } = rnd, k = b.people, n = SIDES[k], H0 = 1.05, H = 4.15, wood = k === 'fjell', rad = (y) => 0.43 - 0.1 * ((y - H0) / H) ** 1.5;
  ring(b, 'stone', [[1.45, -0.4], [1.45, 0.2], [1.4, 0.24], [1.08, 0.24]], n); ring(b, 'stone', [[1.12, 0.24], [1.12, 0.46], [1.07, 0.5], [0.6, 0.5]], n);
  ring(b, 'stone', [[0.72, 0.5], [0.68, 0.94], [0.76, 0.98], [0.76, 1.06], [0.5, 1.06]], 4, 'trim'); around(b, 4, 0.7, 0.72, () => b.add('detail', box(0.9, 0.24, 0.05), 'accent', undefined, undefined, 1, { fin: GLAZE }));
  ring(b, 'stone', [[0.55, 1.06], [0.55, 1.16], [0.46, 1.22], [0.4, 1.22]], 14, 'trim');
  b.add('detail', grid(14, 6, (u, v) => { const a = PI + u * TAU, y = H0 + v * H, r = rad(y); return [sin(a) * r, y, cos(a) * r, y, u * 2]; }), wood ? 'wall' : ['#f3e6cb'], undefined, undefined, 1, { grain: wood, uv: wood, jitter: 0, fin: CARVED });
  // Story ribbon: people walk up around the shaft, past trees and houses, to the bird
  const turns = 4.4, Y0 = H0 + 0.3, L = H - 1.05, W = 0.42, hel = (t, dy, o) => { const a = t * turns * TAU + 0.4, y = Y0 + L * t + dy, r = rad(y) + o; return [sin(a) * r, y, cos(a) * r]; };
  b.add('detail', grid(72, 1, (u, v) => hel(u, v * W, 0.022)), 'accent', undefined, undefined, 1, { jitter: 0, fin: GLAZE });
  for (const dy of [0, W]) b.add('detail', grid(72, 2, (u, v) => hel(u, dy + (v - 0.5) * 0.075, 0.03 + 0.04 * sin(v * PI))), gold(b), undefined, undefined, 1, { jitter: 0 });
  const m = 28, c = ['#fff6e2']; b.fins.set(c, CARVED);
  for (let i = 0; i < m; i++) {
    const t = (i + 0.5) / m, w = i % 6, a = t * turns * TAU + 0.4;
    b.at(hel(t, 0.045, 0.03), a, () => {
      if (w === 3) { b.add('detail', box(0.17, 0.14, 0.05), c, [0, 0.08, 0.01]); b.add('detail', soup([[[-0.12, 0.15, 0.04], [0.12, 0.15, 0.04], [0, 0.29, 0.03]]]), 'roof'); }
      else if (w === 5) { b.add('detail', box(0.025, 0.14, 0.03), c, [0, 0.07, 0.01]); b.add('detail', gem(), LEAF, [0, 0.21, 0.01], undefined, [0.09, 0.12, 0.04]); }
      else { b.add('detail', needle(0.062, 0.21, 5), c, [0, 0.11, 0.01], [0, 0, -0.06], [1, 1, 0.6]); b.add('detail', gem(), c, [0.01, 0.255, 0.015], undefined, 0.042); b.add('detail', soup([[[0, 0.19, 0.03], [0, 0.15, 0.03], w % 2 ? [0.13, 0.24, 0.03] : [-0.12, 0.12, 0.03]]]), c); }
    }, { s: 1.22 });
  }
  b.at([0, H0 + H, 0], 0, () => {
    if (k === 'kambara') ring(b, 'stone', [[0.36, -0.1], [0.65, 0.13], [0.55, 0.34]], 16, 'wall');
    if (k === 'lindra') { ring(b, 'stone', [[0.33, -0.2], [0.42, -0.14], [0.42, -0.08], [0.36, -0.04], [0.58, 0.28]], 14, 'trim'); around(b, 8, 0.36, -0.03, () => b.add('detail', grid(2, 4, (u, v) => [(u - 0.5) * 0.24 * sin(v * 2.6 + 0.5), v * 0.34, 0.03 + 0.26 * v * v]), gold(b))); }
    if (k === 'fjell') { ring(b, 'detail', [[0.34, -0.15], [0.5, 0], [0.5, 0.28]], 8, 'trim'); around(b, 4, 0.44, 0.05, () => b.add('detail', tube([[0, 0, 0], [0, 0.1, 0.3], [0, 0.4, 0.38], [0, 0.45, 0.18]], 0.06, 4), 'trim')); }
    if (k === 'seidin') for (const [r, y, q] of [[0.42, -0.1, 'post'], [0.55, 0.05, gold(b)], [0.68, 0.18, 'post']]) b.add('detail', box(r * 2, 0.1, r * 2), q, [0, y, 0]);
    if (k === 'ash') { b.stoneBox(0.9, 0.2, 0.9, [0, -0.12, 0], 'post'); b.add('detail', box(1, 0.1, 1), 'trim', [0, 0.1, 0]); b.stoneBox(1.12, 0.16, 1.12, [0, 0.14, 0], 'post'); }
    b.stoneBox(1.15, 0.14, 1.15, [0, 0.28, 0], 'stone', 1.05);
    ring(b, 'stone', [[0.36, 0.42], [0.3, 0.6], [0, 0.6]], 10, 'trim'); gilt(b, ball(9), [0, 0.74, 0], undefined, 0.19);
    b.at([0, 0.9, 0], 0.5, () => bird(b, 1.75, true));
    b.evil(() => around(b, 4, 0.73, 0.35, () => b.add('detail', needle(0.075, 0.95), STEEL, [0, 0.42, 0], [0.28, 0, 0]), PI / 4), [0, 0.3, 0]);
  });
  // Remembered: a wreath, candles, a pot; in evil chains between black needles
  own(b, [0, 0.72, 0.95], [PI / 2 - 0.35, 0, 0], () => wreath(b, 0.27, { n: 13, size: 0.15, thick: 0.05 })); own(b, [-0.85, 0.24, 0.92], 0, () => b.pot({ r: 0.17 }));
  b.good(() => { if (k !== 'ash') foliage(b, circle(16, 1.52, 0.06, 0.6, TAU - 0.6), { size: 0.2, spread: 0.05, flowers: 0.6 }); }, [0, 0.1, 0]);
  for (const [x, z, h] of [[0.62, 1.13, 0.22], [0.8, 1.06, 0.13], [0.5, 1.22, 0.12]]) b.at([x, 0.24, z], 0, () => candle(b, h));
  b.evil(() => { around(b, 4, 1.25, 0.2, () => { b.add('detail', needle(0.12, 1.5), SHADOW, [0, 0.7, 0], [0.12, 0, 0]); b.add('detail', gem(), STEEL, [0, 0.95, 0.02], undefined, [0.13, 0.05, 0.13]); }, PI / 4); const P = circle(4, 1.27, 1.1, PI / 4, PI / 4 + TAU); P.forEach((p, i) => links(b, p, P[(i + 1) % 4], 0.3)); }, [0, 0.2, 0]);
  own(b, [0.98, 0.5, 0.35], 1.4, () => snail(b, 1.4)); own(b, [-0.62, 1.07, 0.5], -0.5, () => bird(b, 0.42, false, ['#b98a5a'])); for (const [i, x, y, z] of [[0, 1.0, 1.1, 1.2], [1, -0.8, 1.7, 0.7]]) own(b, [x, y, z], i * 2, () => butterfly(b, 0.11, i ? '#7fc4f0' : '#ffb52e'));
  thief(b, [0.62, 1.07, 0.5], 0.6, 0.8);
  return b.build({ size: [3, 3], door: [0, 1.7], spots: [[0, 0, 1.9, PI]] });
}

function fertility(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0 }), { pick } = rnd, k = b.people, n = SIDES[k], S = k === 'fjell' ? ['#c98d55'] : ['#f6ead2']; b.fins.set(S, k === 'fjell' ? PAINT : CARVED);
  ring(b, 'stone', [[1.5, -0.4], [1.5, 0.22], [1.44, 0.28], [1.14, 0.28]], n); ring(b, 'stone', [[1.18, 0.28], [1.18, 0.5], [1.12, 0.56], [0.9, 0.56]], n);
  ring(b, 'stone', [[1.02, 0.56], [0.94, 1.1], [1.27, 1.18], [1.27, 1.28]], n, 'trim'); lid(b, 'stone', 1.27, 1.28, n, 'trim');
  if (k === 'kambara') b.at([0, 0.61, 0], 0, () => K.border(b, 1.03, 0.43, 0, TAU, 'accent'));
  const palette = { skin: S, ivory: ['#fff4db'], pearl: ['#d6b989'], shadow: ['#694632'], hair: ['#b4814c'], gem: 'accent', wrap: ['#9ecdc6'], gold: gold(b) };
  b.at(
    [0, 1.28, 0],
    0,
    () => {
      familyFigure((c, g) => b.add('detail', g, palette[c], undefined, undefined, 1, { jitter: 0 }));
    },
    {
      s: 0.467,
      evil: (v) => {
        v.y += max(0, v.y - 3.98) * 0.079;
      },
    }
  );
  // Coloured paper around the pedestal, a bowl, a doll and pots on the step
  const g = n === 4 ? 4 : 6, P = circle(g, n === 4 ? 1.53 : 1.12, 1.16, PI / g, PI / g + TAU); b.good(() => P.forEach((p, i) => b.garland(p, P[(i + 1) % g], 0.12)), [0, 0.9, 0]);
  own(b, [0.6, 0.28, 1.31], 0, () => { ring(b, 'detail', [[0.1, 0], [0.17, 0.14], [0.13, 0.14]], 9, 'trim'); for (let i = 0; i < 5; i++) apple(b, [sin(i * 2.4) * 0.08, 0.17, cos(i * 2.4) * 0.08], 0.055, pick([['#d8432f'], ['#ffd23f']])); });
  own(b, [-0.55, 0.28, 1.31], 0.5, () => { b.add('detail', needle(0.09, 0.24, 6), 'accent', [0, 0.12, 0]); b.add('detail', ball(6), ['#f0c49a'], [0, 0.28, 0], undefined, 0.07); });
  for (const x of [-1, 1]) own(b, [x * 1.25, 0, n === 4 ? 1.75 : 1.4], 0, () => b.pot({ r: 0.2 }));
  own(b, [0.03, 0.31, 1.33], 0.1, () => wreath(b, 0.13, { n: 7, size: 0.1, flowers: 1, thick: 0.03 }));
  b.evil(() => around(b, 6, 1.32, 0.2, () => b.add('detail', needle(0.08, 0.9), STEEL, [0, 0.38, 0], [0.25, 0, 0]), PI / 6), [0, 0.1, 0]);
  own(b, [0.95, 0.56, 0.62], 1.2, () => snail(b, 1.3)); own(b, [-0.95, 0.59, 0.6], -0.6, () => bird(b, 0.42, false, ['#b98a5a'])); own(b, [0.75, 3.35, 0.7], 0.9, () => butterfly(b, 0.11, '#ffb52e'));
  return b.build({ size: [3.2, 3.4], door: [0, 1.9], spots: [[0.5, 0, 2.1, PI], [-0.5, 0, 2.2, PI]] });
}

// ---------------------------------------------------------------- water

function well(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.03 }), { rr } = rnd, k = b.people, n = 12, m = 13, Y = 2.55;
  ring(b, 'stone', [[1.45, -0.4], [1.45, 0.1], [1.4, 0.14], [0.85, 0.14]], k === 'ash' ? 4 : 12);
  ring(b, 'stone', [[0.9, 0.14], [0.9, 0.8]], n, 'post'); // behind the joints
  for (let j = 0; j < 2; j++) around(b, m, 0.86, 0.12 + j * 0.34, () => b.add('detail', taper(0.42 + rr(-0.03, 0.03), 0.32, 0.3, 0.95), ['stone', 'edge'][+(rr(0, 1) > 0.6)], [0, 0, rr(-0.025, 0.025)], undefined, 1, { jitter: 0.12, hide: '-z' }), j * PI / m);
  ring(b, 'stone', [[1.06, 0.78], [1.08, 0.82], [1.08, 0.94], [1.03, 0.98], [0.72, 0.98], [0.7, 0.5]], n, 'trim');
  lid(b, 'detail', 0.74, 0.68, n, WATER); b.at([0, 0.66, 0], 0, () => ice(b, 6, 0.4, 0.75, 0.09));
  for (const s of [-1, 1]) {
    if (k === 'ash') b.add('stone', taper(0.26, Y - 0.1, 0.32, 0.8), 'post', [s * 0.98, 0.1, 0]); else b.wood(0.17, Y - 0.1, 0.17, [s * 0.98, 0.1 + (Y - 0.1) / 2, 0], undefined, k === 'seidin' ? 'post' : 'wood');
    for (const z of [-1, 1]) b.beam([s * 0.96, 1.95, z * 0.06], [s * 0.96, Y, z * 0.6], 0.1); b.beam([s * 0.96, Y, -0.72], [s * 0.96, Y, 0.72], 0.13);
  }
  // Windlass with rope, crank and buckets
  b.add('detail', cyl(0.1, 0.1, 1.86, 8), 'trim', [0, 1.72, 0], [0, 0, PI / 2], 1, { grain: true }); for (let i = 0; i < 6; i++) b.add('detail', Fine.hoop(0.115, 0.026, 3, 8), ['#e0cfa6'], [-0.2 + i * 0.052, 1.72, 0], [0, PI / 2 + 0.05, 0]);
  b.beam([0.98, 1.72, 0], [1.2, 1.72, 0], 0.06, IRON); b.beam([1.18, 1.72, 0], [1.18, 1.42, 0.16], 0.055, IRON); b.beam([1.16, 1.43, 0.16], [1.4, 1.43, 0.16], 0.055);
  b.good(() => b.rope([0.02, 1.63, 0.1], [0.02, 1.27, 0.1], 0, 0.02, undefined, 1), [0, 1.7, 0]); b.evil(() => links(b, [0.02, 1.66, 0.1], [0.02, 1.27, 0.1], 0), [0, 1.7, 0]);
  const bucket = () => { ring(b, 'detail', [[0.13, 0], [0.18, 0.28], [0.15, 0.28], [0.13, 0.2]], 10, 'wood'); lid(b, 'detail', 0.145, 0.22, 10, WATER); for (const y of [0.05, 0.21]) ring(b, 'detail', [[0.142 + y * 0.18, y], [0.15 + y * 0.18, y + 0.04]], 10, IRON, { plain: true }); b.add('detail', tube([[-0.17, 0.27, 0], [-0.1, 0.42, 0], [0.1, 0.42, 0], [0.17, 0.27, 0]], 0.014, 3), IRON); };
  b.at([0.02, 0.87, 0.1], 0.3, bucket); b.at([-0.6, 0.98, 0.6], 0.8, bucket);
  b.at([0, Y + 0.04, 0], 0, () => b.roof(2.1, 1.5, { h: k === 'ash' ? 0.7 : 0.85, over: 0.28 }));
  b.add('detail', turned([[0.98, 0], [0, 0.001]], 10, 1, (a) => 1 + 0.2 * sin(a * 3)), WATER, [-0.85, 0.155, 0.92], undefined, [0.28, 1, 0.2]);
  b.at([0.92, 0.14, 0.9], 0, () => jug(b));
  own(b, [0.62, 0.98, 0.6], 0.7, () => b.cat()); own(b, [-1.05, 0.14, -0.72], 0, () => b.pot({ r: 0.2 }));
  b.good(() => { if (k !== 'ash') foliage(b, circle(16, 1.5, 0.05, 1.9, 4.4), { size: 0.22, spread: 0.05, flowers: 0.6 }); foliage(b, [...Array(18)].map((_, i) => [1.0, 0.95 + i * 0.09, 0.1 * sin(i)]), { size: 0.15, spread: 0.07, flowers: 0.35 }); }, [0, 0.1, 0]);
  b.evil(() => { b.at([1.05, 0.1, 0.4], 0, () => b.thorns(0.35, 1.2, 3)); b.at([-1.1, 0.1, -0.5], 0, () => b.thorns(0.4, 1.4, 3)); for (const p of circle(9, 1.05, 0.88)) { const h = rr(0.2, 0.42); thorn(b, 0.05, h, [p[0], p[1] - h / 2, p[2]], [PI, 0, 0], 0.2); } }, [0, 0.2, 0]);
  own(b, [-0.72, 0.985, 0.5], 0.4, () => frog(b, 1.25)); coins(b, 7, 0.42, 0.688, 0.1, 0.2); own(b, [0.35, 0.985, -0.82], 2, () => snail(b, 1.3));
  for (const [x, y, z] of [[-0.6, 0.93, 0.8], [-0.52, 0.8, 0.86], [-0.66, 0.6, 0.72]]) own(b, [x, y, z], 0, () => b.add('detail', gem(), FOAM, undefined, undefined, [0.014, 0.04, 0.014], { fin: WET })); // the full bucket drips
  thief(b, [0.62, 0.98, 0.6], 0.5);
  return b.build({ size: [3, 3], door: [0, 1.7], spots: [[0, 0, 1.8, PI], [1.7, 0, 0.2, -PI / 2]] });
}

function fountain(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.02 }), { rr } = rnd, k = b.people, n = SIDES[k], ash = k === 'ash', n2 = max(n, 8), bn = ash ? 4 : n2;
  ring(b, 'stone', [[3, -0.5], [3, 0.14], [2.94, 0.18], [2.4, 0.18]], n);
  ring(b, 'stone', [[2.55, 0.18], [2.45, 0.3], [2.4, 0.62], [2.5, 0.68]], n); ring(b, 'stone', [[2.5, 0.68], [2.56, 0.74], [2.52, 0.84], [2.12, 0.84], [2.1, 0.75], [2.1, 0.5]], n, 'trim');
  if (k === 'kambara') b.at([0, 0.32, 0], 0, () => K.border(b, 2.45, 0.3, 0, TAU, 'accent'));
  else ring(b, 'detail', [[2.45, 0.38], [2.425, 0.54]], n, 'accent', { plain: true });
  lid(b, 'detail', 2.12, 0.66, n, WATER); for (const r of [1.05, 1.5]) b.add('detail', Fine.band(r, r + 0.05, 20).rotateX(-PI / 2), FOAM, [0, 0.672, 0]);
  // Bowls like opening flowers; in evil their lips are sharp
  const lip = (r, y) => ({ evil: (v) => { const q = hypot(v.x, v.z); if (q > r * 0.94 && v.y > y + 0.08) v.y += 0.18 * max(0, sin(Math.atan2(v.x, v.z) * 8)) ** 2; } });
  const bowl = (y, r, h) => {
    ring(b, 'stone', [[r * 0.2, y - h], [r * 0.55, y - h * 0.72], [r * 0.9, y - h * 0.25], [r, y]], bn); ring(b, 'stone', [[r, y], [r * 1.03, y + 0.05], [r * 0.99, y + 0.1], [r * 0.88, y + 0.1], [r * 0.85, y]], bn, 'trim', lip(r, y));
    lid(b, 'detail', r * 0.88, y + 0.045, bn, WATER);
    if (!ash) around(b, 8, 0, y - h, () => b.add('detail', grid(2, 4, (u, v) => [(u - 0.5) * r * 0.62 * sin(v * 2.5 + 0.55), h * (0.24 + v * 0.62), r * (0.55 + 0.42 * v ** 0.8) + 0.05 * (1 - (u * 2 - 1) ** 2)]), k === 'lindra' ? 'second' : 'accent', undefined, undefined, 1, { fin: k === 'lindra' ? CARVED : GLAZE }));
    else around(b, 4, r * 0.78, y - h * 0.45, () => { b.add('detail', box(0.36, 0.22, 0.16), 'accent', [0, 0, 0.03], [0.75, 0, 0]); b.add('detail', box(0.14, 0.1, 0.22), 'second', [0, 0, 0.04], [0.75, 0, 0]); });
  };
  ring(b, 'stone', [[0.75, 0.4], [0.7, 0.86], [0.5, 0.96], [0.36, 1.1], [0.3, 1.5], [0.42, 1.62]], n2, 'post'); bowl(1.98, 1.3, 0.5);
  ring(b, 'stone', [[0.32, 1.98], [0.26, 2.2], [0.18, 2.3], [0.17, 2.75]], n2, 'post'); bowl(3.02, 0.72, 0.34);
  ring(b, 'stone', [[0.17, 3], [0.12, 3.35], [0.2, 3.42], [0.2, 3.48], [0, 3.48]], 10, 'trim');
  const f1 = ash ? 4 : 8, f2 = ash ? 4 : 6; around(b, f1, 1.32, 2.06, () => fall(b, 0.26, 1.38, 0.36), ash ? 0 : PI / 8); around(b, f2, 0.73, 3.1, () => fall(b, 0.17, 1.05, 0.2)); drops(b, 1.68, 0.72, f1 * 2);
  // Three fishes leap around the stem
  around(b, 3, 0.74, 0.86, () => b.at([0, 0, 0], [-0.25, 0, 0], () => {
    const c = gold(b); b.add('detail', turned([[0, -0.42], [0.06, -0.34], [0.15, 0], [0.13, 0.2], [0.05, 0.38], [0, 0.42]], 9, 8, undefined, 0.8, 1), c, [0, 0.42, 0.1], [PI + 0.35, 0, 0]);
    b.add('detail', soup([[[0, 0, 0], [-0.24, 0.3, 0], [0, 0.17, 0.03]], [[0, 0, 0], [0, 0.17, 0.03], [0.24, 0.3, 0]]]), c, [0, 0.74, -0.02], [-0.3, 0, 0], 1, { evil: (v) => { v.y *= 1.6; } });
    for (const s of [-1, 1]) { b.add('detail', soup([[[0, 0, 0], [s * 0.24, 0.12, 0.06], [s * 0.05, 0.2, 0]]]), c, [s * 0.08, 0.32, 0.14]); b.add('detail', gem(), ['#2a3a48', CANDLE], [s * 0.095, 0.2, 0.22], undefined, 0.025, { glow: 0.8 }); }
  }), PI / 3);
  gilt(b, ball(8), [0, 3.52, 0], undefined, [0.13, 0.1, 0.13]);
  b.good(() => { around(b, 6, 0, 3.48, () => b.add('detail', grid(1, 7, (u, v) => [(u - 0.5) * 0.08 * (1 + v), 0.95 * v * (1.35 - v * 1.45), 0.5 * v]), FOAM)); b.add('detail', needle(0.06, 0.5, 6), FOAM, [0, 3.75, 0]); for (let i = 0; i < 8; i++) b.add('detail', gem(), FOAM, [rr(-0.35, 0.35), 3.65 + rr(0, 0.4), rr(-0.35, 0.35)], [i, i, 0], 0.035); }, [0, 3.45, 0]);
  b.at([0, 3.45, 0], 0, () => ice(b, 7, 0.22, 1.7, 0.12)); b.evil(() => around(b, 8, 0.95, 2.02, (_a, i) => thorn(b, 0.09, i % 2 ? 0.55 : 0.9, [0, i % 2 ? 0.25 : 0.4, 0], [0.35, 0, 0])), [0, 1.9, 0]);
  b.evil(() => around(b, 14, 1.7, 0.6, (_a, i) => { const h = [1.5, 0.7, 1.05, 0.5][i % 4]; thorn(b, 0.13 + h * 0.05, h, [0, h * 0.42, rr(-0.3, 0.05)], [0.3, i, 0]); }), [0, 0.4, 0]);
  // On the rim cat and birds, in the water a paper boat, coins and lilies
  const E = (a, r = 2.33) => { const q = ash ? 1 / max(abs(sin(a)), abs(cos(a))) : 1; return [sin(a) * r * q, 0.84, cos(a) * r * q]; };
  own(b, E(0.75), 0.75, () => b.cat()); own(b, E(-0.5), 2.4, () => bird(b, 0.7)); own(b, E(-1.4), 1.2, () => bird(b, 0.65));
  own(b, [1.1, 0.67, 1.35], 0.7, () => b.add('detail', soup([[[-0.24, 0.13, 0], [0, 0, 0.09], [0.24, 0.13, 0]], [[-0.24, 0.13, 0], [0.24, 0.13, 0], [0, 0, -0.09]], [[-0.1, 0.06, 0.01], [0.1, 0.06, 0.01], [0, 0.3, 0]], [[-0.1, 0.06, -0.05], [0.1, 0.06, -0.05], [0, 0.3, 0]]]), ['#fffaf0'], undefined, undefined, 1.3));
  for (let i = 0; i < 9; i++) { const r = rr(1.2, 1.9); own(b, [sin(i * 2.4) * r, 0.668, cos(i * 2.4) * r], 0, () => b.add('detail', cyl(0.045, 0.045, 0.012, 6), ['#ffcf4a'], undefined, undefined, 1, { fin: METAL })); }
  for (let i = 0; i < 5; i++) own(b, [sin(i * 1.3 + 3) * 1.75, 0.68, cos(i * 1.3 + 3) * 1.75], i, () => lily(b, 0.17, i % 2 && '#ff9ec0'));
  around(b, 4, ash ? 3.85 : 2.76, 0.18, () => b.pot({ r: 0.18 }), PI / 4);
  // Carp show their backs, a frog has a leaf of its own, coins for a wish
  for (let i = 0; i < 4; i++) own(b, [sin(i * 1.7 + 0.6) * 1.35, 0.665, cos(i * 1.7 + 0.6) * 1.35], i * 1.7 + 2, () => mark(b, GLAZE, () => { const c = [['#ff7a35'], ['#fff1e0'], ['#f5b03c']][i % 3]; b.add('detail', gem(), c, undefined, undefined, [0.055, 0.03, 0.2]); b.add('detail', soup([[[0, 0.005, -0.17], [-0.07, 0.01, -0.3], [0.07, 0.01, -0.3]], [[0, 0.02, 0.06], [0, 0.065, -0.03], [0, 0.02, -0.09]]]), c); }));
  own(b, [sin(3) * 1.75, 0.69, cos(3) * 1.75], 3, () => frog(b, 1.2)); { const p = E(0.25); coins(b, 5, 0.12, p[1] + 0.008, p[0], p[2]); } coins(b, 9, 0.5, 0.67, -0.9, 1.4);
  own(b, E(-0.05), 0.4, () => snail(b, 1.3)); thief(b, E(0.75), 0.75, 0.95);
  return b.build({ size: [6, 6], door: [0, 3.2], spots: [[0, 0.84, 2.32, 0], [2.32, 0.84, 0, PI / 2], [-2.32, 0.84, -0.8, -PI / 2]] });
}

function nameFountain(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.012 }), k = b.people, n = SIDES[k], W = 4.3, D = 0.75, Z = -1.35, Y = 3.35, wood = k === 'fjell';
  b.stoneBox(6, 0.62, 5.8, [0, -0.44, 0], 'stone', 0.985);
  b.at([0, 0.18, Z], 0, () => {
    b.stoneBox(W + 0.7, 0.42, D + 0.4, [0, 0, 0], 'stone', 0.96);
    b.add(wood ? 'detail' : k === 'ash' ? 'stone' : 'wall', taper(W, Y - 0.4, D, 0.985, 0.95), 'wall', [0, 0.4, 0], undefined, 1, { grain: true });
    for (const s of [-1, 1]) b.at([s * (W / 2 + 0.02), 0.42, 0.08], 0, () => b.column(Y - 0.42, 0.24));
    b.add('stone', box(W + 1.0, 0.2, D + 0.42), 'trim', [0, Y + 0.08, 0]);
  });
  // Plate for the name; nothing may reach in front of it
  const py = 2.72, pz = Z + D / 2 + 0.1, pw = 3.3, ph = 0.98;
  b.add('detail', box(pw, ph, 0.12), ['#fff7e4'], [0, py, pz], undefined, 1, { jitter: 0 });
  for (const s of [-1, 1]) { b.add('detail', box(pw + 0.24, 0.11, 0.24), gold(b), [0, py + s * (ph / 2 + 0.03), pz]); b.add('detail', box(0.11, ph + 0.1, 0.24), gold(b), [s * (pw / 2 + 0.04), py, pz]); for (const t of [-1, 1]) b.add('detail', gem(), 'accent', [s * (pw / 2 + 0.04), py + t * (ph / 2 + 0.03), pz + 0.13], undefined, [0.1, 0.1, 0.05]); }
  // Head of the wall: a sun over waves; in evil a crown of blades around a cold eye
  b.at([0, Y + 0.36, Z], 0, () => {
    const N = 18, mat = wood ? 'detail' : 'stone', X = (u) => (u - 0.5) * W * 0.98, h = (u) => { const t = 1 - abs(u * 2 - 1); return k === 'kambara' ? 0.48 + 0.52 * t : wood ? 1.15 * t : k === 'ash' ? 0.35 * ceil(t * 3 + 0.001) * 0.95 : 1.12 * sin(t * PI / 2) ** 1.2; };
    for (const s of [1, -1]) b.add(mat, grid(N, 1, (u, v) => [X(u), v * h(u), s * 0.24], s < 0), wood ? 'wood' : 'stone', undefined, undefined, 1, { grain: true });
    b.add('detail', grid(N, 1, (u, v) => [X(u) * 1.02, h(u) + 0.015, (0.5 - v) * 0.66]).toNonIndexed(), 'edge');
    b.add('detail', grid(N, 1, (u, v) => [X(u) * 1.02, h(u) - 0.1 * (1 - v), 0.33]).toNonIndexed(), 'trim');
    b.at([0, 0.5, 0.27], 0, () => { b.add('detail', cyl(0.36, 0.36, 0.1, 18).rotateX(PI / 2), gold(b), undefined, undefined, 1, { evil: (v) => { v.x *= 0.62; } }); b.add('detail', cyl(0.24, 0.24, 0.13, 16).rotateX(PI / 2), 'accent', undefined, undefined, 1, { evil: (v) => { v.x *= 0.5; } }); b.add('detail', gem(), ['#fff0c8'], [0, 0, 0.06], undefined, [0.12, 0.12, 0.06], { evil: (v) => { v.x *= 0.45; v.y *= 1.7; }, glow: 0.5 }); });
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.5; b.add('detail', needle(0.07, 0.42), gold(b), [sin(a) * 0.62, 0.52 + cos(a) * 0.62, 0.27], [0, 0, -a], [1, 1, 0.4], { evil: (v) => { if (v.y > 0) v.y *= i % 2 ? 3.4 : 5.4; } }); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add('detail', Fine.hoop(0.15 - i * 0.02, 0.035, 4, 9, PI * 1.35), 'accent', [s * (0.95 + i * 0.36), 0.17, 0.27], [0, s > 0 ? 0 : PI, 0], 1 - i * 0.15);
    for (const s of [-1, 1]) b.at([s * (W / 2 + 0.1), 0, 0], 0, () => { b.good(() => b.pot({ r: 0.24, tree: 0.75 })); b.evil(() => b.spire(2.1, 0.17)); });
  });
  for (const x of [-1.25, 0, 1.25]) b.at([x, 1.62, Z + D / 2 + 0.03], 0, () => { // shells pour into the basin
    b.add('detail', grid(16, 2, (u, v) => { const a = (u - 0.5) * 3.8, r = v * 0.32 * (1 + 0.1 * abs(cos(u * 8 * PI))); return [sin(a) * r, cos(a) * r, 0.05 + 0.08 * v + 0.03 * cos(u * 16 * PI) * v]; }), 'second', undefined, undefined, 1, { fin: CARVED }); b.add('detail', cyl(0.09, 0.09, 0.3, 8).rotateX(PI / 2), gold(b), [0, -0.03, 0.16]);
    b.at([0, -0.06, 0.3], 0, () => fall(b, 0.17, 0.82, 0.45));
  });
  const bz = 0.55;
  b.at([0, 0.18, bz], 0, () => { ring(b, 'stone', [[1.98, 0], [1.9, 0.1], [1.86, 0.44], [1.96, 0.5]], n); ring(b, 'stone', [[1.96, 0.5], [2.0, 0.56], [1.97, 0.64], [1.64, 0.64], [1.62, 0.4]], n, 'trim'); ring(b, 'detail', [[1.905, 0.18], [1.885, 0.34]], n, 'accent', { plain: true }); lid(b, 'detail', 1.65, 0.5, n, WATER); }, { s: [1.3, 1, 0.98] });
  for (const x of [-1.25, 0, 1.25]) b.at([x, 0, -0.1], 0, () => drops(b, 0.2, 0.72, 5));
  for (let i = 0; i < 5; i++) own(b, [sin(i * 1.9) * 1.5, 0.69, 0.95 + cos(i * 1.9) * 0.55], i, () => lily(b, 0.17, i % 2 ? '' : i ? '#ff9ec0' : '#fff4e0'));
  b.evil(() => circle(12, 1).forEach(([s, , c], i) => { const h = [1.0, 0.45, 0.7][i % 3], z = bz + c * 1.25; if (z > -0.2) thorn(b, 0.12, h, [s * 1.7, 0.65 + h * 0.4, z], [c * 0.35, i, -s * 0.35]); }), [0, 0.4, 0.8]);
  for (const s of [-1, 1]) { b.at([s * (W / 2 + 0.08), 0.55, Z + 0.42], 0, () => b.vine(0.5, 2.2, { n: 34 })); b.at([s * 2.6, 0.18, 2.2], 0, () => b.pot({ r: 0.27, tree: 0.9 })); b.good(() => b.garland([s * 2.6, 3.5, pz + 0.24], [s * 1.85, 3.5, pz + 0.24], 0.35), [s * 2.2, 3.4, Z]); }
  b.at([0, 0.18, Z - D / 2 - 0.6], PI, () => b.bench(2.2));
  const rim = (a) => { const q = n === 4 ? 1 / max(abs(sin(a)), abs(cos(a))) : 1; return [sin(a) * 1.8 * 1.3 * q, 0.82, bz + cos(a) * 1.8 * 0.98 * q]; };
  own(b, rim(0.75), 0.6, () => b.cat()); own(b, rim(-0.7), 2.6, () => bird(b, 0.75));
  b.at([0.95, 0.18, 2.62], 0, () => jug(b));
  own(b, rim(0.2), 0.1, () => frog(b, 1.3)); coins(b, 8, 0.45, 0.69, 0.4, 1.15); { const p = rim(-0.25); coins(b, 4, 0.1, p[1] + 0.01, p[0], p[2]); } thief(b, rim(-0.7), 0.4, 0.95);
  return b.build({ size: [6, 5.8], door: [0, 3.1], spots: [[-0.6, 0.64, Z - 1, PI], [0.6, 0.64, Z - 1, PI], [0, 0.18, 2.75, PI]], plaque: { at: [0, py, pz + 0.085], rot: 0, size: [pw - 0.12, ph - 0.1] } });
}

// ---------------------------------------------------------------- meadow

function meadow(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0 }), { rr } = rnd, R = 5.9, HIVE = [3.3, -1.6];
  const H = (x, z) => { const q = hypot(x, z) / R; return 0.32 * (1 - q * q) + 0.1 * sin(x * 0.9 + 1) * cos(z * 0.8) * (1 - q) + 0.02; }, out = (a) => 0.93 + 0.07 * sin(a * 5 + 1) * cos(a * 2);
  b.add('detail', grid(36, 8, (u, v) => { const a = PI + u * TAU, w = max(0, v * 8 - 1) / 7, r = (1 - w) * R * out(a), x = sin(a) * r, z = cos(a) * r; return [x, v ? H(x, z) : -0.35, z]; }), ['#86a83e'], undefined, undefined, 1, { jitter: 0, fin: LEAFY });
  const spot = (r = 1) => { const a = rr(0, TAU), q = sqrt(rr(0, 1)) * R * 0.92 * out(a) * r; return [sin(a) * q, cos(a) * q]; };
  const path = (z) => 0.35 * sin(z), busy = (x, z) => hypot(x - 0.6, z - 1.15) < 1.15 || abs(x - path(z)) < 0.42 && z > 1.4 || hypot(x + 2.3, z + 1.7) < 0.5 || hypot(x - HIVE[0], z - HIVE[1]) < 0.7;
  const blades = [[], [], []]; for (let i = 0; i < 560; i++) { const [x, z] = spot(1.06); if (busy(x, z)) continue; const a = rr(0, 6.3), l = rr(0.16, 0.42), y = H(x, z) - 0.03, w = 0.035; blades[i % 3].push([[x - w * cos(a), y, z - w * sin(a)], [x + w * cos(a), y, z + w * sin(a)], [x + 0.3 * l * sin(a), y + l, z - 0.3 * l * cos(a)]]); }
  [['#7a9c36'], ['#9bbb4c'], ['#6a8c34']].forEach((c, i) => b.add('detail', soup(blades[i]), c, undefined, undefined, 1, { fin: LEAFY }));
  if (people === 'kambara') for (const [x, z, h] of [[-2.8, -2.4, 3.5], [-4, -0.7, 2.45]]) b.at([x, H(x, z) - 0.11, z], 0, () => K.palm(b, h));
  // Flowers grow in drifts of one colour each
  const colours = [...b.S.flowers, '#8a6fe0', '#ff6a4a', '#4a90e0'], stem = soup([[[-0.012, 0, 0], [0.012, 0, 0], [0, 1, 0]], [[0, 0.1, 0], [0.16, 0.42, 0.05], [0, 0.3, 0.02]]]);
  for (let d = 0; d < 17; d++) { const q0 = 5 * sqrt((d + 0.6) / 17), a0 = d * 2.4 + rr(-0.3, 0.3), cx = sin(a0) * q0, cz = cos(a0) * q0, c = colours[d % colours.length], kind = d % 4; for (let i = 0; i < 18; i++) {
    const a = i * 2.4, q = 0.32 * sqrt(i) * rr(0.8, 1.2), x = cx + sin(a) * q, z = cz + cos(a) * q; if (busy(x, z) || hypot(x, z) > R * 0.94 * out(Math.atan2(x, z))) continue;
    const h = [0.34, 0.5, 0.42, 0.72][kind] * rr(0.75, 1.2), y = H(x, z) - 0.02; b.add('detail', stem, LEAF, [x, y, z], [0, a, 0], [1, h, 1]);
    if (kind === 3) for (let j = 0; j < 3; j++) b.add('detail', gem(), [c], [x, y + h * (0.72 + j * 0.16), z], [0, j, 0], [0.065 - j * 0.014, 0.075, 0.065 - j * 0.014], { evil: (v) => { v.x *= 0.7; v.z *= 0.7; } });
    else bloom(b, [x, y + h, z], [0.14, 0.17, 0.11][kind], c, [rr(-0.35, 0.35), 0, rr(-0.35, 0.35)], { two: false, heart: i % 2 === 0, glow: 0.25 });
  } }
  for (let i = 0; i < 26; i++) { const [x, z] = spot(0.95), h = rr(0.55, 1.15); if (!busy(x, z)) b.at([x, H(x, z), z], rr(0, 6), () => b.evil(() => { // frosted thistles
    b.add('detail', needle(0.03, h, 3), SHADOW, [0, h / 2, 0]); for (let j = 0; j < 3; j++) b.add('detail', soup([[[0, 0, 0], [0.09, 0.05, 0.03], [0.34, 0.2, 0]], [[0, 0, 0], [0.34, 0.2, 0], [0.09, 0.02, -0.05]]]), ['#8a6a3c', '#6f5434'], [0, h * (0.2 + j * 0.2), 0], [0, j * 2.1, 0]);
    b.add('detail', gem(), STEEL, [0, h, 0], undefined, 0.09); for (const [px, , pz] of circle(5, 1)) b.add('detail', needle(0.02, 0.2, 3), RUSTY, [px * 0.05, h + 0.13, pz * 0.05], [pz * 0.5, 0, -px * 0.5]);
  }, [0, -0.1, 0])); }
  b.at([-2.3, 0.15, -1.7], 0.3, () => { // crooked apple tree with a swing; bare claws in evil
    b.fins.set(BRANCH, BARK); const bark = BRANCH, limbs = [[[0, 1.3, 0], [0.5, 2.0, 0.1], [1.25, 2.35, 0.15], [1.95, 2.3, 0.2]], [[0, 1.4, 0], [-0.4, 2.1, 0.2], [-0.95, 2.6, 0.3]], [[0.05, 1.5, 0], [0.2, 2.4, -0.3], [0.1, 3.0, -0.5]], [[0, 1.2, 0], [-0.3, 1.8, -0.5], [-0.7, 2.2, -0.95]]];
    b.add('detail', turned([[0.42, -0.2], [0.24, 0.15], [0.18, 0.7], [0.17, 1.2], [0.15, 1.6], [0, 1.7]], 7, 8, (a) => 1 + 0.12 * sin(a * 3)), bark, undefined, [0, 0, -0.05]);
    limbs.forEach((l, i) => { b.add('detail', tube(l, i ? 0.075 : 0.095, 5), bark); const e = l[l.length - 1], d = l[l.length - 2], v = e.map((q, j) => q - d[j]); b.evil(() => { for (const s of [-0.35, 0.05, 0.4]) b.add('detail', tube([e, [e[0] + v[0] * 0.5 + s * 0.3, e[1] + 0.25 + s * 0.3, e[2] + v[2] * 0.5 + s], [e[0] + v[0] * 0.9 + s * 0.5, e[1] + 0.6, e[2] + v[2] + s * 1.3]], 0.03, 3), SHADOW); }, e); });
    for (const [x, y, z, r] of [[1.5, 2.75, 0.15, 0.72], [0.75, 3.0, 0.05, 0.78], [-0.85, 2.95, 0.3, 0.78], [0.05, 3.5, -0.35, 0.85], [-0.65, 2.75, -0.9, 0.66]]) b.good(() => { b.add('detail', rough(new T.IcosahedronGeometry(1, 1), 0.12, r * 9), ['#7dab42'], [x, y, z], [r * 3, r * 7, 0], [r, r * 0.78, r], { fin: LEAFY }); foliage(b, [...Array(12)].map((_, i) => { const a = i * 2.4, q = 1 - (i + 0.5) / 12 * 1.7, w = sqrt(1 - q * q); return [x + sin(a) * w * r * 0.98, y + q * r * 0.78, z + cos(a) * w * r * 0.98]; }), { size: 0.26, spread: 0.03, flowers: 0.35, colours: ['#fff0f0'] }); }, [x * 0.6, y - 0.6, z * 0.6]);
    b.good(() => { for (const p of [[1.35, 2.27, 0.45], [0.6, 2.5, 0.55], [-0.7, 2.45, 0.7], [-1.2, 2.5, 0.2], [1.85, 2.5, 0.5], [0.4, 3.2, 0.4]]) apple(b, p, 0.08); }, [0.1, 1.5, 0]);
    for (const z of [0, 0.42]) b.rope([1.35, 2.33, 0.17], [1.35, 0.62, z], 0, 0.014, undefined, 1); b.wood(0.22, 0.04, 0.52, [1.35, 0.6, 0.21], undefined, 'accent');
  });
  b.at([0.6, H(0.6, 1.1) - 0.02, 1.05], 0.15, () => {
    b.bench(1.7); for (const s of [-1, 1]) b.wood(0.07, 0.65, 0.06, [s * 0.6, 0.72, -0.23], [-0.12, 0, 0]);
    for (let i = 0; i < 5; i++) b.add('detail', grid(2, 2, (u, v) => [(u - 0.5) * 0.24, v === 1 ? 0.44 * (0.88 + 0.12 * (1 - abs(u * 2 - 1))) : v * 0.44, 0]), i % 2 ? 'accent' : 'second', [(i / 4 - 0.5) * 1.35, 0.56, -0.2], [-0.12, 0, 0], 1, { fin: PAINT, evil: (v) => { if (v.y > 0.4) v.y += 0.35 * (1 - abs(v.x) / 0.12); } });
    b.good(() => b.at([0.5, 0.5, 0], 0, () => strawHat(b)), [0, 0.4, 0]);
  });
  const stone = (g, c, x, y, z, r, s, o) => b.add('detail', g, c, [x, y, z], r, s, o);
  for (let i = 0; i < 8; i++) { const z = 1.95 + i * 0.5, x = path(z) + rr(-0.06, 0.06); stone(rough(cyl(0.3, 0.34, 0.14, 8), 0.07, i), ['#d3c6ab'], x, H(x, z) + 0.01, z, [0, i, 0], [1.1, 1, 0.68], { fin: ROUGH }); }
  for (const [x, z, r] of [[2.6, 2.6, 0.55], [3.2, 2.2, 0.34], [2.35, 3.15, 0.25], [-3.9, 1.6, 0.6], [-4.3, 1.0, 0.36], [-0.8, -4.3, 0.45], [4.3, -0.4, 0.3]]) stone(rough(new T.IcosahedronGeometry(1, 1), 0.12, r * 7), ['#b7a990'], x, H(x, z) + r * 0.25, z, [r, r * 9, 0], [r, r * 0.75, r * 0.85], { fin: ROUGH, evil: (v) => { if (v.y > 0) v.y *= 1.7; } });
  b.at([HIVE[0], H(...HIVE), HIVE[1]], 0.3, () => { // hive of straw
    b.wood(0.75, 0.07, 0.75, [0, 0.42, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) b.wood(0.07, 0.5, 0.07, [x * 0.3, 0.18, z * 0.3]);
    for (let i = 0; i < 6; i++) b.add('detail', Fine.hoop(0.36 * sqrt(1 - (i / 6.3) ** 2) - 0.03, 0.065, 5, 12).rotateX(PI / 2), i % 2 ? ['#e0b04e'] : ['#d29c3c'], [0, 0.5 + i * 0.105, 0]);
    gilt(b, ball(6), [0, 1.12, 0], undefined, 0.07); b.add('detail', Fine.disc(0.09, 8), ['#3a2a1c'], [0, 0.56, 0.4], undefined, 1, { glow: 0.5 });
  });
  b.good(() => { for (let i = 0; i < 13; i++) { const a = i * 2.1, far = i > 5, r = far ? rr(1.4, 4) : rr(0.5, 1); b.at([HIVE[0] + sin(a) * r * (far ? 0.55 : 1) - (far ? i * 0.2 : 0), rr(0.85, 1.5), HIVE[1] + 0.4 + cos(a) * r * 0.8], a, () => { b.add('detail', gem(), ['#ffc62e'], undefined, undefined, [0.06, 0.06, 0.09]); b.add('detail', Fine.drum(0.05, 0.05, 0.035, 5, 1, true).rotateX(PI / 2), ['#33261a'], [0, 0, -0.02]); for (const s of [-1, 1]) b.add('detail', soup([[[0, 0.04, 0], [s * 0.13, 0.12, 0.04], [s * 0.11, 0.1, -0.08]]]), ['#f4fbff']); }); } }, [HIVE[0], 0.6, HIVE[1]]);
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + 0.4, r = 1.2 + i * 0.42, x = sin(a) * r, z = cos(a) * r; own(b, [x, H(x, z) + 0.75 + 0.25 * sin(i * 3), z], i, () => butterfly(b, 0.12, ['#ffb52e', '#7fc4f0', '#fff4e0', '#ff8fb1'][i % 4])); }
  return b.build({ size: [12, 12], door: [0.2, 5.8], spots: [[0.25, 0.75, 1.15, 0.15], [0.95, 0.75, 1.05, 0.15], [-1.0, 0.75, -1.95, PI / 2 + 0.3]] });
}

// ---------------------------------------------------------------- big emblems

/** A gate into the deep. The way climbs over a rim and sinks again, so that the pit lies above the ground of the island. */
function torture(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.04 }), { rr } = rnd, G = -0.9, ROCK = people === 'kambara' ? b.S.wall : ['#9c8d78'], DARK = ['#6d6052'];
  const rock = (x, y, z, sx, sy, sz, c = ROCK) => b.add('detail', rough(Fine.drum(0.62, 1.08, 1.9, 6, 3), 0.13, x * 3 + z), c, [x, y, z], [0.12 * sin(x * 5) - 0.1, x + z * 2, -x * 0.06], [sx, sy, sz], { jitter: 0.12, fin: ROUGH, evil: (v) => { if (v.y > 0) { v.y *= 1.28; v.x *= 0.93; v.z *= 0.93; } } });
  for (const r of [[0, 2.0, -2.7, 2.5, 2.2, 1.35], [-2.6, 1.0, -2.2, 1.7, 1.9, 1.7], [2.7, 1.1, -2.3, 1.7, 2.0, 1.6], [-1.3, 3.0, -2.5, 1.4, 1.3, 1.2], [1.2, 3.3, -2.6, 1.4, 1.35, 1.2], [-3.4, 0.4, -0.3, 1.05, 1.2, 1.4], [3.45, 0.4, -0.4, 1.0, 1.3, 1.4], [-3.35, 0.2, 1.7, 1.0, 0.95, 1.3], [3.35, 0.2, 1.8, 1.0, 1.0, 1.2]]) rock(...r);
  for (let i = 0; i < 9; i++) rock((i % 2 ? 1 : -1) * rr(3.2, 4.1), 0.05, rr(-3.2, 3.5), rr(0.2, 0.42), rr(0.2, 0.4), rr(0.2, 0.4), i % 3 ? ROCK : DARK);
  for (const s of [-1, 1]) { b.add('stone', taper(0.6, 1.5, 3.5, 0.9, 1), 'stone', [s * 2.35, 0, 0.75]); b.add('stone', box(0.74, 0.16, 3.6), 'post', [s * 2.35, 1.52, 0.75]); }
  b.at([0, 0, 2.55], 0, () => b.stairs(3.9, 0.8, { depth: 0.36, rise: 0.2 })); b.stoneBox(4.1, 0.8, 0.55, [0, 0, 2.3], 'post', 1); b.at([0, 0, 2.05], PI, () => b.stairs(4.1, 0.72, { depth: 0.3, rise: 0.18 }));
  if (people === 'kambara') for (const s of [-1, 1]) b.at([s * 2.61, 0.93, 0.75], s * PI / 2, () => {
    b.add('detail', box(3.43, 0.55, 0.11), 'accent');
    b.at([0, 0, 0.07], 0, () => K.chain(b, 3.38, 0.5, 'gold'));
  });
  // Grate in the floor with the light from below
  b.add('detail', box(4.1, 0.05, 2), DARK, [0, 0.03, 0.05]);
  b.at([0, 0.07, 0.3], 0, () => { b.add('detail', box(2.5, 0.03, 1.15), ['#4a382c', CANDLE], undefined, undefined, 1, { glow: 0.95 }); for (let i = 0; i <= 8; i++) b.add('detail', box(0.09, 0.09, 1.25), IRON, [(i / 8 - 0.5) * 2.5, 0.07, 0]); for (const z of [-0.6, 0, 0.6]) b.add('detail', box(2.7, 0.1, 0.1), ['#4a3f37'], [0, 0.09, z]); });
  b.at([0, 0, G], 0, () => {
    b.leaf(3.1, 1.7, 1.45, ['#3a2a20', CANDLE], 0.2, { glow: 1, jitter: 0 }); b.surround(3.1, 1.7, 1.45, 0.62, 0.95, 'stone');
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.7; b.add('stone', taper(0.52, 0.72, 0.34, 0.8), i % 2 ? 'trim' : 'post', [sin(a) * 1.72, 1.68 + cos(a) * 1.6, 0.95], [0, 0, -a], 1, { evil: (v) => { if (v.y > 0.5) v.y *= 1.7; } }); }
    for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * 2.75, h = 0.62 + 0.3 * (i % 2), y = 1.7 + 1.45 * sqrt(max(0, 1 - (x / 1.55) ** 2)); b.add('detail', needle(0.13, h), IRON, [x, y - h / 2 + 0.1, 0.78], [PI, 0, 0], 1, { evil: (v) => { if (v.y > 0) v.y *= 1.9; } }); }
    for (const x of [-1.3, -0.85, 0.85, 1.3]) b.add('detail', needle(0.12, 0.62), IRON, [x, 0.3, 0.8], [-0.12, 0, 0], 1, { evil: (v) => { if (v.y > 0) v.y *= 1.7; } });
    b.at([0, 0.16, 0.36], 0, () => { // the door stands a hand's breadth off the light, held by chains and a lock
      const w = 2.66, N = 6, q = w / N, y = (x) => 1.5 + 1.3 * sqrt(max(0, 1 - (2 * x / w) ** 2));
      for (let i = 0; i < N; i++) { const X = (u) => ((i + 0.5) / N - 0.5) * w + (u - 0.5) * q * 0.94; b.add('detail', grid(2, 1, (u, v) => [X(u), v ? y(X(u) * 0.985) : 0, 0.08]), i % 2 ? 'door' : ['#6b4a34'], undefined, undefined, 1, { grain: true }); }
      for (const h of [0.45, 1.75]) { b.add('detail', box(w * 0.99, 0.16, 0.06), IRON, [0, h, 0.12]); for (let i = 0; i < 7; i++) b.add('detail', gem(), 'trim', [(i / 6 - 0.5) * w * 0.88, h, 0.17], undefined, 0.055); }
      for (const s of [-1, 1]) links(b, [s * 1.4, 2.0, 0.24], [-s * 1.35, 0.55, 0.24], 0.08);
      b.add('detail', box(0.5, 0.42, 0.17), ['#8a7350'], [0, 1.22, 0.34]); b.add('detail', Fine.hoop(0.17, 0.045, 5, 10, PI), IRON, [0, 1.42, 0.34]); b.add('detail', gem(), ['#2a2018', CANDLE], [0, 1.22, 0.43], undefined, [0.05, 0.11, 0.02], { glow: 0.9 });
      b.add('detail', box(0.62, 0.28, 0.04), ['#3a2a20', CANDLE], [0, 2.18, 0.1], undefined, 1, { glow: 1 }); for (const x of [-0.24, -0.08, 0.08, 0.24]) b.add('detail', box(0.05, 0.36, 0.07), IRON, [x, 2.18, 0.13]);
    });
  });
  // Ribs of iron close over the pit like a trap: the shape one sees from afar
  for (const s of [-1, 1]) [1.95, 0.95, -0.05].forEach((z, i) => { const h = 3.0 + i * 0.55, c = curve([[0, -0.1, 0], [-0.42, h * 0.36, 0], [0.0, h * 0.78, 0], [1.05, h, 0]]); b.at([s * 2.42, 1.55, z], s < 0 ? 0 : PI, () => {
    b.add('detail', grid(5, 10, (u, v) => { const q = c.getPoint(v), t = c.getTangent(v), a = u * TAU, r = 0.17 * (1 - v) ** 0.75 + 0.006; return [q.x - t.y * cos(a) * r, q.y + t.x * cos(a) * r, sin(a) * r]; }), ['#5f5046'], undefined, undefined, 1, { fin: METAL, evil: (v) => { if (v.y > 0) v.y *= 1.16; } });
    b.stoneBox(0.6, 0.3, 0.55, [0, 0, 0], 'trim', 0.8); b.add('detail', cyl(0.2, 0.2, 0.12, 6), gold(b), [-0.24, 0.62, 0], [0, 0, 0.55]);
  }); });
  b.chain([-2.4, 3.9, 1.95], [2.4, 3.9, 1.95], 0.4); b.chain([-2.6, 3.6, -0.05], [2.6, 3.6, -0.05], 0.9);
  for (const [x, l] of [[-1.2, 1.0], [1.35, 0.7]]) { links(b, [x, 3.6, 1.95], [x, 3.6 - l, 1.95], 0); b.add('detail', tube([[0, 0.05, 0], [0, -0.18, 0], [0.13, -0.28, 0], [0.19, -0.12, 0]], 0.028, 4), IRON, [x, 3.6 - l, 1.95]); }
  const fires = []; for (const s of [-1, 1]) {
    b.at([s * 2.45, 0.6, 2.95], 0, () => { ring(b, 'stone', [[0.3, -0.7], [0.24, 0.75], [0.42, 1.0], [0.42, 1.1], [0.3, 1.1], [0.24, 1.0], [0, 1.0]], 8, 'post'); b.evil(() => around(b, 6, 0.4, 1.05, () => b.add('detail', needle(0.035, 0.34), STEEL, [0, 0.13, 0], [0.25, 0, 0])), [0, 0.9, 0]); b.at([0, 0.62, 0.3], 0, () => b.banner(0.42, 0.8, { rod: false })); });
    fires.push([s * 2.45, 1.75, 2.95]);
  }
  b.evil(() => { for (const [x, y, z, h] of [[-1.5, 3.9, -2.6, 1.6], [0, 4.4, -2.8, 2.5], [1.5, 4.3, -2.7, 1.9], [-3.1, 2.4, -2.3, 1.2], [3.2, 2.7, -2.4, 1.3]]) b.at([x, y, z], [-0.1, 0, -x * 0.06], () => b.spire(h, 0.17)); }, [0, 2.4, -2.6]);
  // Forgotten when good: ivy, flowers in the cracks, birds on the bars
  b.good(() => foliage(b, [...Array(64)].map((_, i) => { const a = (i / 63 - 0.5) * 2.8; return [sin(a) * 2.15, 1.7 + cos(a) * 2.0, G + 1.0 + rr(-0.1, 0.1)]; }), { size: 0.34, spread: 0.16, flowers: 0.22 }), [0, 3.4, G]);
  for (const s of [-1, 1]) b.good(() => foliage(b, [...Array(20)].map((_, i) => [s * rr(2.1, 2.6), 1.62 - (i % 5) * 0.12, rr(-0.7, 2.4)]), { size: 0.28, spread: 0.08, flowers: 0.35 }), [s * 2.3, 1.2, 1]);
  own(b, [-1.4, 5.03, 0.95], 0.8, () => bird(b, 0.9)); own(b, [2.35, 1.68, 0.45], -0.9, () => bird(b, 0.85));
  for (const [x, z] of [[-1.3, 3.75], [1.5, 3.5]]) own(b, [x, 0.2, z], 0, () => foliage(b, [[0, 0.05, 0], [0.15, 0, 0]], { size: 0.24, spread: 0.05, flowers: 1 }));
  // Harmless when good: a snail on the bar, a frog on the step, butterflies in the gate; in evil the keeper of the keys
  own(b, [2.35, 1.68, 1.6], 0.4, () => snail(b, 1.6)); own(b, [-1.2, 0.83, 2.35], 0.3, () => frog(b, 1.5)); own(b, [0.6, 1.6, 1.6], 1, () => butterfly(b, 0.14, '#ffb52e')); thief(b, [-2.35, 1.68, 1.9], 0.5, 1.1);
  return b.build({ size: [9, 8], door: [0, 4.2], fires });
}

function statueCreature(people, _level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.02 }), { rr, pick } = rnd, k = b.people, n = SIDES[k], ash = k === 'ash', TOP = 2.1;
  ring(b, 'stone', [[4, -0.6], [4, 0.2], [3.95, 0.24], [3.4, 0.24]], n); ring(b, 'stone', [[3.5, 0.24], [3.5, 0.46], [3.45, 0.5], [2.8, 0.5]], n);
  ring(b, 'stone', [[2.95, 0.5], [2.88, 0.64], [2.6, 0.72], [2.5, 1.55], [2.62, 1.66], [2.78, 1.74]], n); ring(b, 'stone', [[2.78, 1.74], [2.82, 1.8], [2.82, 1.98], [2.74, TOP], [2.3, TOP]], n, 'trim'); lid(b, 'stone', 2.32, TOP, n, 'stone');
  ring(b, 'detail', [[2.2, TOP + 0.015], [2.08, TOP + 0.015]], ash ? 4 : 24, gold(b), { plain: true });
  ring(b, 'detail', [[2.615, 0.84], [2.545, 1.42]], n, 'accent', { plain: true });
  if (k === 'kambara') b.at([0, 1.76, 0], 0, () => K.border(b, 2.83, 0.25, 0, TAU, 'accent'));
  // Relief: a trail of paws runs around the pedestal
  const m = ash ? 16 : 14, r1 = 2.6;
  for (let i = 0; i < m; i++) {
    const a = (i + 0.5) / m * TAU - (ash ? PI / 4 : 0), w = TAU / n, q = n > 12 ? 0 : a - round(a / w) * w; // angle away from the middle of the flat side
    b.at([0, 0, 0], a - q, () => b.at([tan(q) * r1 * 0.95, 1.1 + (i % 2 ? 0.07 : -0.05), r1], [-0.1, 0, i % 2 ? 0.2 : -0.2], () => {
      b.add('detail', gem(), 'second', [0, -0.05, 0], undefined, [0.13, 0.11, 0.05]); for (const [x, y] of [[-0.15, 0.07], [-0.055, 0.15], [0.055, 0.15], [0.15, 0.07]]) b.add('detail', gem(), 'second', [x, y, 0], undefined, [0.045, 0.06, 0.04], { evil: (v) => { if (v.y > 0) v.y *= 2.6; } });
    }));
  }
  // Four horns of stone carry bowls of light; in evil they grow into claws around the statue
  const fires = [], C4 = ash ? 4.42 : 3.35, c = curve([[0, 0, 0], [0, 0.75, 0.14], [0, 1.5, 0.02], [0, 2.05, -0.3]]);
  around(b, 4, C4, 0.4, (a) => {
    b.stoneBox(0.95, 0.42, 0.95, [0, -0.1, 0], 'trim', 0.9);
    b.add('detail', grid(8, 9, (u, v) => { const q = c.getPoint(v), t = c.getTangent(v), w = u * TAU, r = 0.33 * (1 - v * 0.62); return [sin(w) * r, q.y - t.z * cos(w) * r, q.z + t.y * cos(w) * r]; }), k === 'fjell' ? 'wood' : ['#efe0c2'], [0, 0.28, 0], undefined, 1, { grain: k === 'fjell', fin: k === 'fjell' ? 0 : CARVED, evil: (v) => { const t = max(0, v.y / 2.05); v.y *= 1 + 0.75 * t; v.z = v.z * (1 - 0.3 * t) - 0.5 * t ** 3; v.x *= 1 - 0.62 * t * t; } });
    for (const [y, z] of [[0.75, 0.14], [1.4, 0.05]]) b.add('detail', Fine.hoop(0.33 - y * 0.075, 0.045, 5, 12).rotateX(PI / 2), gold(b), [0, 0.28 + y, z]);
    b.good(() => b.at([0, 2.38, -0.32], 0, () => ring(b, 'detail', [[0.1, -0.08], [0.32, 0.12], [0.34, 0.2], [0.25, 0.2], [0.18, 0.12], [0, 0.12]], 10, gold(b), { plain: true })), [0, 1.8, -0.2]);
    b.evil(() => b.add('detail', gem(), RUSTY, [0, 2.0, 0.3], [0.2, 0, 0], [0.09, 0.36, 0.09]), [0, 1.2, 0]);
    fires.push([sin(a) * (C4 - 0.32), 2.98, cos(a) * (C4 - 0.32)]);
  }, PI / 4);
  // Front steps with a runner of cloth
  const N = 6, h = (TOP - 0.52) / N, f = 0.2; b.at([0, 0.46, 2.62], 0, () => b.stairs(1.9, TOP - 0.52, { depth: f, rise: 0.26 }));
  for (let i = 0; i < N; i++) { const y = TOP - 0.06 - h * i + 0.012, z = 2.62 + f * i; b.add('detail', grid(1, 1, (u, v) => [(u - 0.5) * 0.9, y, z + f * 1.06 - v * f * 1.06]), 'accent', undefined, undefined, 1, { jitter: 0 }); b.add('detail', grid(1, 1, (u, v) => [(u - 0.5) * 0.9, y - h * (1 - v), z + f * 1.06]), 'accent', undefined, undefined, 1, { jitter: 0 }); }
  // gifts from the village: fruit, a big ball, a bale of hay
  own(b, [1.45, 0.5, 3.0], 0.4, () => { ring(b, 'detail', [[0.2, 0], [0.34, 0.24], [0.28, 0.24]], 10, 'trim'); lid(b, 'detail', 0.3, 0.2, 10, 'wood'); for (let i = 0; i < 9; i++) apple(b, [sin(i * 2.4) * 0.17, 0.29 + 0.06 * +(i < 3), cos(i * 2.4) * 0.17], 0.1, pick([['#d8432f'], ['#f2a03a'], ['#8fb53f']])); });
  own(b, [-1.35, 0.5, 3.0], 0, () => { b.add('detail', ball(11), ['#ff5d73'], [0, 0.27, 0], undefined, 0.27, { fin: GLAZE }); for (const r of [0, PI / 2]) b.add('detail', Fine.hoop(0.272, 0.022, 3, 16), ['#fff4e0'], [0, 0.27, 0], [0.4, r, 0]); });
  own(b, [3.72, 0.24, 0.75], 1.75, () => { b.add('detail', cyl(0.3, 0.3, 0.62, 9), ['#e6c65e'], [0, 0.3, 0], [0, 0, PI / 2]); for (const x of [-0.17, 0.17]) b.add('detail', cyl(0.31, 0.31, 0.05, 9), 'wood', [x, 0.3, 0], [0, 0, PI / 2]); });
  const P = circle(4, C4 + 0.1, 1.95, PI / 4, PI / 4 + TAU);
  const Q = circle(4, 2.95, 1.92, PI / 2, PI / 2 + TAU); // held at the rim on the way
  for (let i = 0; i < 3; i++) for (const q of [P[i], P[i + 1]]) { b.good(() => b.garland(q, Q[i], 0.3), q); b.evil(() => b.chain(q, Q[i], 0.4), q); }
  b.good(() => foliage(b, circle(44, 3.08, 0.56, 0.6, TAU - 0.6).map(([x, y, z]) => { const q = ash ? 3.08 / max(abs(x), abs(z)) : 1; return [x * q, y, z * q]; }), { size: 0.26, spread: 0.07, flowers: 0.6 }), [0, 0.3, 0]);
  b.evil(() => around(b, 12, 2.72, TOP - 0.05, (a, i) => { if (i) b.add('detail', needle(0.07, i % 2 ? 0.5 : 0.85), STEEL, [0, i % 2 ? 0.2 : 0.36, ash ? 2.72 / max(abs(sin(a)), abs(cos(a))) - 2.72 : 0], [0.45, 0, 0]); }), [0, TOP - 0.3, 0]);
  b.evil(() => around(b, 6, 3.2, 0.48, (_a, i) => { const q = rr(0.4, 0.9); thorn(b, 0.12, q, [0, q * 0.4, 0], [0.3, i, 0]); }, PI / 6), [0, 0.3, 0]);
  own(b, [1.05, 0.5, 3.12], 0.6, () => snail(b, 1.4)); own(b, [ash ? 1.7 : 1.9, TOP, ash ? 2.4 : 1.55], 0.7, () => bird(b, 0.6)); thief(b, [ash ? 1.7 : 1.9, TOP, ash ? 2.4 : 1.55], 0.5, 1); own(b, [-1.05, 0.5, 3.15], 0.2, () => frog(b, 1.2));
  return b.build({ size: [8, 8, 2.9], door: [0, 4.2], fires, mount: [0, TOP, 0], mountRadius: 2.05, spots: [[0, 0.24, 3.7, PI], [1.1, 0, 4.5, PI], [-1.2, 0, 4.4, PI]] });
}

export const TYPES = { lamp, spike, meadow, well, fountain, fertility, column, name_fountain: nameFountain, torture, statue_creature: statueCreature, bench, planter, arch, grave };

