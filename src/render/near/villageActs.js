// Movements for the scenes of the four peoples (villageScenes.js), in the form of gestures.js: (p, t, good) → options of human.pose.
// `things` are those of props.js. Under an evil god the same is done formally, proudly or a little mockingly, never cruelly.

import { smooth, V } from '../models/folk/scene/clay.js';
import { doing, fixed, foot, grasp, hand, of, trunk } from '../models/folk/scene/doing.js';
import { GESTURES, back, blend, hip, holding, low, stance, there } from './gestures.js';

const { abs, cos, floor, max, min, PI, sin } = Math, TAU = 2 * PI, lerp = (a, b, k) => a + (b - a) * k, mod = (a, b) => ((a % b) + b) % b;
const braced = (g) => ({ L: foot(g, 0.11, 0.2, 0.1), R: foot(g, -0.12, -0.17, -0.45) });

/** Seconds between two throws; three loaves: 1.8 beats in the air, 1.2 in the hand */
const AIR = 1.8, HELD = 3 - AIR, beatOf = (good) => (good ? 0.29 : 0.45);
/** Hand h (0 left, 1 right) at a beat: empty from the inside outwards, then with the loaf inwards */
function juggling(h, b, g, w) { const c = mod(b - h, 2), empty = 2 - HELD, k = c < empty ? smooth(0, empty, c) : 1 - smooth(empty, 2, c), dip = c < empty ? 0.02 * sin((c / empty) * PI) : -0.05 * sin(((c - empty) / HELD) * PI); return [(h ? -1 : 1) * (0.12 + 0.11 * k) * g, w + (0.14 + dip) * g, 0.31 * g]; }

/** Distance of two who hold one rope, from each to the middle; metres. Height of the rope */
export const TUG = 1.2, ROPE = 1;
/** How far the rope has gone towards the first one, seconds since both took it; less and less even */
export const pulled = (t, good) => (good ? min(1, t / 4) * (0.09 * sin(t * 1.7) + 0.04 * sin(t * 2.9 + 1)) : 0.025 * sin(t * 0.8));
/** Metres of the world in the space of a person, who may be shown a little larger or smaller; rise: how much higher the ground is so far ahead (index.js sets both) */
const inside = (p, m) => m / (p.shown ?? 1), rise = (p, z) => (p.rise?.(z) ?? 0);
function tug(q) {
  return (p, t, good) => {
    const { g, s: high } = of(p), k = smooth(0, 0.6, t), d = inside(p, q * pulled(t, good)), y = min(inside(p, ROPE), high - 0.3 * g), end = inside(p, TUG), z = (i) => (0.28 + i * 0.12) * g - d, from = z(0) - 0.1, up = inside(p, ROPE + rise(p, TUG)), one = (s, i) => holding(grasp(s, [0, lerp(y, up, (z(i) - from) / (end - from)), z(i)], [0, up - y, end - from], [-s * 0.8, 0.6, 0], [s, -0.8, -0.3]), 0.018);
    return { feet: braced(g), lean: (good ? -0.13 : -0.03) * k - d * 1.1, crouch: (good ? 0.1 : 0.04) * g * k, pos: [0, -0.35 * d], nod: good ? 0.06 : -0.05, at: V(0, 1.3 * g, 2 * TUG), mood: good ? (sin(t * 0.9) * q > 0.2 ? 'hearty' : 'work') : 'stern', things: [{ kind: 'rope', y, from, to: end, high: up, knot: q > 0 ? end - d : 0 }], hands: { L: one(1, 1), R: { ...one(-1, 0), slides: true } } };
  };
}
/** Seconds between two stones, and how many; metres: middle and top of the block they stand on */
export const STACK = { every: 2.6, stones: 5, z: 0.44, top: 0.54 };

/** Beats per second of drum and dance */
const TIME = { good: 2.2, evil: 1.1 };

/** @type {Record<string, (p: any, t: number, good: boolean) => any>} */
export const ACTS = {
  /** Three loaves in the air; evil: higher, slower, and without a look at them */
  juggle(p, t, good) {
    const { g, w } = of(p), T = beatOf(good), b = t / T, rise = 9.81 * (AIR * T) ** 2 / 8, at = [0, 1, 2].map((i) => {
      const u = mod(b - i, 3), n = i + 3 * floor((b - i) / 3), h = mod(n, 2), to = 1 - h; if (u >= AIR) { const [x, y, z] = juggling(to, b, g, w); return [x, y + 0.045, z]; }
      const a = juggling(h, n, g, w), c = juggling(to, n + AIR, g, w), k = u / AIR; return [lerp(a[0], c[0], k), lerp(a[1], c[1], k) + 0.045 + 4 * rise * k * (1 - k), a[2]];
    }), one = (h) => { const q = h ? -1 : 1; return holding(hand(juggling(h, b, g, w), [-q * 0.12, 0.12, 1], [0, 1, -0.05], 0.3, [q, -0.9, -0.5]), 0.05, 'lay'); };
    return { feet: stance(g), shift: 0.012 * sin((b * PI) / 2), nod: good ? -0.08 : -0.04, at: good ? V(0, w + 0.45 * g, 0.6 * g) : undefined, mood: good ? 'delight' : 'smirk', things: [{ kind: 'loaves', at }], hands: { L: one(0), R: one(1) } };
  },
  /** Lifts a wreath with both hands and lays it on the head of somebody CROWN.gap metres before her: first up, then over the head, then down */
  crown(p, t, good) {
    const { g, w, s } = of(p), up = smooth(0.6, 1.8, t), over = smooth(1.5, good ? 2.3 : 2.5, t), reach = inside(p, CROWN.y + rise(p, CROWN.gap)), off = smooth(3, 3.8, t), y = lerp(w + 0.16 * g, min(reach, s + 0.36 * g), up) - 0.04 * smooth(2.5, CROWN.t, t), z = lerp(0.25 * g, min(inside(p, CROWN.z), 0.46 * g), over), one = (q) => blend(holding(hand([q * 0.14, y + 0.02, z], [-q * 0.2, 0.25, 1], [-q, 0.1, 0], 0.65, [q, -0.8, -0.3]), 0.012, 'pinch'), low(p, q), off);
    return { feet: stance(g), lean: 0.12 * over * (1 - off), nod: good ? 0.04 : -0.05, at: V(0, 1.5, CROWN.gap), mood: good ? 'smile' : 'half', things: t < CROWN.t ? [{ kind: 'wreath', at: [0, y + 0.02, z], size: 1.35 }] : [], hands: { L: one(1), R: one(-1) } };
  },
  /** Gets it: bows the head a little; evil: the head stays up, the others have to reach */
  crowned(p, t, good) { const { g } = of(p), k = there(t, 1.2, 2, 3.4, 4.1), rise = smooth(4.1, 4.7, t); return { feet: stance(g), nod: good ? 0.16 * k : -0.03, lean: (good ? 0.07 : 0) * k, mood: good ? (t > CROWN.t ? 'hearty' : 'smile') : 'cold', things: t >= CROWN.t ? [{ kind: 'wreath', on: 'head', down: smooth(CROWN.t, CROWN.t + 0.4, t) }] : [], hands: good ? { L: low(p, 1), R: low(p, -1) } : { L: back(p, 1), R: back(p, -1) }, shift: 0.008 * sin(t) * rise }; },
  /** Wears it, touches it and turns a little so that all can see */
  wreathed(p, t, good) {
    const { g } = of(p), H = p.joints.head.at, top = p.height - H[1], k = good ? there(t, 0.4, 1.1, 2.6, 3.3) : 0, o = { twist: (good ? 0.16 : 0.08) * sin(t * 0.8) }, to = trunk(p, o);
    return { ...o, feet: stance(g), tilt: good ? 0.06 * sin(t * 1.1) : 0, nod: good ? 0 : -0.08, mood: good ? 'hearty' : 'half', things: [{ kind: 'wreath', on: 'head' }], hands: { L: good ? hip(p, 1) : back(p, 1), R: blend(good ? low(p, -1) : back(p, -1), fixed(to, [-0.75 * top - 0.03 * g, H[1] + 0.72 * top, H[2] + 0.02], [0.4, 0.9, 0], [0.9, -0.3, 0], 0.3, [-1, -0.4, 0.1]), k) } };
  },
  /** Seated: the ball turns in the left hand, the right one leads the thread round it; the wool comes from a child WOOL metres before her */
  wind(p, t, good) {
    const o = doing('sit', p, t, good), { g } = of(p), y = o.hands.L.p.y + 0.16 * g, a = t * (good ? 5.2 : 3.4), ball = [0.045 * g, y + 0.055 * g, 0.31 * g], tip = [-0.045 * g + 0.03 * g * cos(a), y + (0.09 + 0.05 * sin(a)) * g, 0.35 * g];
    return { ...o, lean: 0.07, nod: 0.05, talk: good ? 0.35 : 0, tilt: good ? 0.05 * sin(t * 0.7) : 0, at: V(0, sin(t * 0.5) > 0.2 ? 0.95 : y, WOOL), mood: good ? 'content' : 'stern', things: [{ kind: 'stool' }, { kind: 'ball', at: ball, turn: a, size: 0.8 + 0.4 * min(1, t / 12) }, { kind: 'thread', from: ball, to: tip }, { kind: 'thread', from: tip, to: [0.06 * sin(a / 5), inside(p, 0.78 + rise(p, WOOL)), inside(p, WOOL - 0.27)] }], hands: { L: holding(hand([ball[0], ball[1] - 0.046 * (0.8 + 0.4 * min(1, t / 12)), ball[2]], [-0.6, 0.1, 0.7], [0, 1, 0], 0.5, [0.6, -0.9, -0.4]), 0.046, 'lay'), R: holding(hand(tip, [0.6, 0.05, 0.75], [0.4, -0.5, -0.6], [0.4, 0.75, 1, 1.2, 1.3], [-0.55, -0.9, -0.4]), 0.002, 'pinch') } };
  },
  /** Holds the skein on both hands and gives a little to the left and to the right; evil: like a yarn stand, eyes straight on */
  skein(p, t, good) {
    const { g, w } = of(p), a = t * (good ? 1.04 : 0.68), sway = good ? 0.05 * sin(a) : 0.012 * sin(a), one = (q) => hand([(q * 0.15 + sway) * g, w + (0.13 + (good ? 0.03 * q * sin(a) : 0)) * g, 0.31 * g], [q * 0.05, 0.25, 1], [-q, 0.1, 0], 0.12, [q, -0.8, -0.3]);
    return { feet: stance(g), tilt: good ? 0.09 * sin(a) : 0, shift: good ? 0.014 * sin(a) : 0, nod: good ? 0.04 : -0.06, mood: good ? 'smile' : 'cold', things: [{ kind: 'skein' }], hands: { L: one(1), R: one(-1) } };
  },
  tug: tug(1),
  tugged: tug(-1),
  /** A kite on a line: the right hand gives and takes, the left one holds the reel. Evil: it stands there as if nailed to the sky */
  kite(p, t, good) {
    const { g, w, s } = of(p), pull = good ? max(0, sin(t * 1.9)) ** 3 : 0, on = smooth(0, 0.8, t), R = [-0.13 * g, lerp(w + 0.1 * g, s + 0.02 * g - 0.12 * g * pull, on), lerp(0.25, 0.36 - 0.08 * pull, on) * g], at = [good ? 0.3 * sin(t * 0.7) : 0, lerp(1.6, 2.45, smooth(0, 3, t)) + (good ? 0.14 * sin(t * 1.3) + 0.12 * pull : 0), lerp(1.4, KITE, smooth(0, 3, t))], reel = [0.1 * g, w + 0.1 * g, 0.26 * g];
    return { feet: { L: foot(g, 0.1, 0.12, 0.15), R: foot(g, -0.1, -0.1, -0.3) }, lean: -0.05 - 0.06 * pull, nod: -0.13, at: V(...at), mood: good ? 'delight' : 'half', things: [{ kind: 'kite', at, roll: good ? 0.3 * cos(t * 0.7) : 0, time: t * (good ? 1 : 0.35) }, { kind: 'thread', from: R, to: at }, { kind: 'reel', at: reel }], hands: { R: holding(hand(R, [0.15, 0.75, 0.7], [0.8, 0.2, -0.4], [0.5, 0.9, 1.2, 1.3, 1.3], [-1, -0.9, -0.1]), 0.002, 'pinch'), L: holding(grasp(1, reel, [1, 0, 0], [0, 0.9, -0.3], [1, -0.8, -0.4]), 0.02) } };
  },
  /** Dances with a fan: large slow loops, the weight goes along. Evil: from one exact pose to the next, each held */
  fan(p, t, good) {
    const { g, w, s } = of(p), c = good ? t * 0.95 : (floor(t / 2.2) + smooth(0, 0.8, t % 2.2)) * (PI / 2), x = sin(c), y = sin(2 * c), R = hand([(-0.26 - 0.13 * x) * g, s + (-0.12 + 0.13 * y) * g, (0.3 + 0.04 * cos(c)) * g], [-0.25 * x, 0.55 + 0.3 * y, 0.8], [0.75, 0.1, -0.4 + 0.3 * x], 0.9, [-1, -0.8, -0.2]);
    return { feet: { L: foot(g, 0.1, 0.07 + (good ? 0.05 * x : 0), 0.2), R: foot(g, -0.1, -0.05 - (good ? 0.05 * x : 0), -0.25) }, shift: (good ? 0.035 : 0.012) * x * g, twist: (good ? 0.2 : 0.12) * x, side: (good ? 0.07 : 0) * x, crouch: (good ? 0.02 + 0.02 * y : 0.012) * g, tilt: (good ? 0.1 : 0) * x, nod: good ? 0 : -0.06, mood: good ? 'smile' : 'cold', things: [{ kind: 'fan', hand: 'R' }], hands: { R, L: good ? hand([(0.29 - 0.05 * x) * g, w + (0.08 - 0.07 * y) * g, 0.2 * g], [0.55, 0.1, 0.8], [-0.2, -0.95, 0.2], 0.12, [1, -0.6, -0.5]) : back(p, 1) } };
  },
  /** Seated, both hands on upturned pots: a quick pattern; evil: single slow beats, both hands at once */
  drum(p, t, good) {
    const o = doing('sit', p, t, good), { g } = of(p), y = DRUM.y + 0.03, c = t * (good ? TIME.good : TIME.evil), up = (q) => { const f = good ? mod(c + (q > 0 ? 0 : 0.5), 1) : mod(c, 1); return (good ? 0.12 : 0.17) * sin(PI * min(1, f * 1.15)) ** 1.5; }, one = (q) => hand([q * DRUM.x, y + up(q) * g, DRUM.z - 0.03], [-q * 0.12, -0.2 + up(q), 1], [0, -1, -0.1], 0.12, [q, -0.5, -0.5]);
    return { ...o, lean: 0.14, nod: good ? 0.07 * cos(c * TAU) : -0.04, tilt: good ? 0.07 * sin(c * PI) : 0, mood: good ? 'hearty' : 'cold', things: [{ kind: 'stool' }, { kind: 'pots', at: [0, 0, DRUM.z] }], hands: { L: one(1), R: one(-1) } };
  },
  /** Stamps to the drum, the arms wide; evil: like a guard who changes the foot */
  stamp(p, t, good) {
    const { g, w, s } = of(p), c = t * (good ? TIME.good : TIME.evil) / 2, lift = (h) => max(0, sin((c + h) * TAU)) * (good ? 0.17 : 0.09) * g, side = cos(c * TAU - 0.4), arm = (q) => hand([q * (0.36 + 0.02 * side * q) * g, s + (-0.16 + 0.07 * sin(c * TAU) * q) * g, 0.16 * g], [q * 0.35, 0.85, 0.35], [-q * 0.6, 0, 0.8], 0.6, [q, -0.8, -0.3]);
    return { feet: { L: { ...foot(g, 0.12, 0.03 + lift(0) * 0.5, 0.25), p: [0.12 * g, lift(0), (0.03 * g + lift(0) * 0.5)] }, R: { ...foot(g, -0.12, 0, -0.25), p: [-0.12 * g, lift(0.5), lift(0.5) * 0.5] } }, crouch: (good ? 0.05 + 0.02 * cos(c * 2 * TAU) : 0.02) * g, shift: -0.03 * g * sin(c * TAU) * (good ? 1 : 0.6), twist: good ? 0.12 * side : 0, nod: good ? 0.04 * cos(c * 2 * TAU) : -0.05, mood: good ? 'delight' : 'stern', hands: good ? { L: arm(1), R: arm(-1) } : { L: hand([0.24 * g, w - 0.18 * g, 0.03 * g], [0.05, -1, 0.1], [-1, 0, 0], 0.9, [0.5, 0, -1]), R: hand([-0.24 * g, w - 0.18 * g, 0.03 * g], [-0.05, -1, 0.1], [1, 0, 0], 0.9, [-0.5, 0, -1]) } };
  },
  /** Sets one stone on the other, holds his breath, takes the next one out of the bag at his hip */
  stack(p, t, good) {
    const { g, w } = of(p), n = min(STACK.stones - 1, floor(t / STACK.every)), f = t - n * STACK.every, done = f > 1.65, to = towerY(n) + 0.06, k = there(f, 0.45, 1.35, 1.75, 2.3), bend = smooth(w + 0.05, 0.5, to) * k, rest = [0, w + 0.13 * g, 0.27 * g], at = [0, lerp(rest[1], to, k), lerp(rest[2], STACK.z, k)], { r } = stoneOf(n), wide = r + (done ? 0.05 * smooth(1.65, 2, f) : 0);
    const one = (q) => holding(hand([q * wide, at[1], at[2] - 0.01], [-q * 0.15, -0.15 - 0.2 * bend, 1], [-q, -0.1, 0], 0.35, [q, -0.5, -0.4]), r, 'lay');
    return { feet: stance(g), lean: 0.05 + 0.62 * bend + 0.12 * k, crouch: (good ? 0.17 : 0.15) * bend * g, nod: 0.05, at: V(0, at[1], STACK.z), mood: good ? 'work' : 'stern', things: [{ kind: 'tower', z: STACK.z, stones: n + (done ? 1 : 0), fall: 0 }, ...(done || f < 0.25 ? [] : [{ kind: 'stone', at: [0, at[1] - 0.01, at[2]], n }])], hands: { L: one(1), R: one(-1) } };
  },
  /** There it goes; both hands at the head, then a laugh */
  topple(p, t) {
    const { g } = of(p), H = p.joints.head.at, top = p.height - H[1], k = there(t, 0.4, 1.2, 2.6, 3.4), o = { lean: -0.04 * k }, to = trunk(p, o), hang = (q) => { const h = low(p, q); h.p.y += 0.05 * g; return h; }, one = (q) => blend(hang(q), fixed(to, [q * (0.7 * top + 0.03 * g), H[1] + 0.42 * top, H[2] + 0.06], [-q * 0.4, 0.9, 0.1], [-q * 0.9, -0.2, 0], 0.2, [q, -0.3, 0.1]), k);
    return { ...o, feet: stance(g), at: V(0, 0.5, STACK.z), mood: t < 0.5 ? 'worry' : t < 2.6 ? 'oh' : 'laugh', things: [{ kind: 'tower', z: STACK.z, stones: STACK.stones, fall: max(0, t - 0.3) }], hands: { L: one(1), R: one(-1) } };
  },
  /** It stands. Of course it does */
  stacked(p, t, good) { const { g } = of(p); return { feet: stance(g), nod: -0.08, shift: 0.006 * sin(t), mood: good ? 'content' : 'smirk', things: [{ kind: 'tower', z: STACK.z, stones: STACK.stones, fall: 0 }], hands: { L: back(p, 1), R: back(p, -1) } }; },
};
/** Wreath: height and distance of the head, second in which it changes hands; metres from the knitter to the child; tops of the pots */
export const KITE = 3.4, CROWN = { y: 1.74, z: 0.46, t: 2.9, gap: 0.54 }, WOOL = 0.98, DRUM = { x: 0.135, y: 0.5, z: 0.4 };
/** Height at which stone n of the tower begins */
export const stoneOf = (n) => ({ r: 0.115 - 0.013 * n, h: 0.105 - 0.008 * n });
export const towerY = (n) => { let y = STACK.top; for (let i = 0; i < n; i++) y += stoneOf(i).h; return y; };

/** What children do after the grown-ups, with empty hands: `ape-juggle` … */
export const APED = ['juggle', 'fan', 'stamp', 'kite', 'scold', 'forge', 'tug'];
for (const n of APED) ACTS[`ape-${n}`] = (p, t, good) => { const o = (ACTS[n] ?? GESTURES[n])(p, t, good); for (const h of Object.values(o.hands)) delete h.hold; return { ...o, things: [], at: undefined, mood: good ? 'delight' : 'smirk' }; };
/** Known to acts.js from here on */
Object.assign(GESTURES, ACTS);
