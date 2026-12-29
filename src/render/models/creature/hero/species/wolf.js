// What only the wolf has: colours of the wicked side, posture, habits, the torn ear, places of the blossoms.
import { beat, four, QUAD, up } from '../acts.js';
import { blossoms } from '../jewel.js';

const S = Math.sin, TAU = Math.PI * 2, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Pads in a small circle: when he turns before he lies down */
const tread = (t, o, k) => { const w = QUAD.walk(t * 1.5, o); return Object.fromEntries(['pFL', 'pFR', 'pHL', 'pHR'].map((p) => [p, [w[`${p}0`] * 0.45 * k, w[`${p}1`] * k]])); };
export default {
  /** Slender drawn locks, more water on the wicked one, room for them from the short fur */
  drawn: true, mouth: true, /** beside himself he shows his teeth */ snarl: 0.2, locks: { high: [1, 0.6, 0.3, 0.12], medium: [0.32, 0.3, 0.2, 0.12], low: [0.11, 0.11, 0.1, 0.1] }, layers: { high: 4, medium: 5 }, drops: { count: 60, thread: 7, big: 1.2 },
  /** The light of the game is warmer than that of the drawing: keeps his fur grey */
  hue: [0.61, 0.67, 0.79], /* cream face, chest and legs */ warm: { hue: [1.1, 1.17, 1.24], split: [0.27, 0.42] }, calm: 0.3, fluff: 1, /* coat and face turn evenly from good to wicked */ even: true,
  /** Wicked colours, linear, on the colours of the drawing; keep: the long hair stays light where the drawing is light (chest), only its dark parts go to root and tip */
  wicked: { tone: [0.325, 0.322, 0.35], blot: 0.12, /* per bone: share of wet charcoal, thickness in heights; reach: how far the arms stand further out */ build: { coal: [0.075, 0.057, 0.06], reach: 0.016, bones: { hips: [0.75, 0.004], spine: [0.8, 0.002], chest: [0.85, 0.012], neck: [0.9, 0.003], head: [0.72, 0], ear: [0.6, 0], arm: [0.85, 0.02], fore: [1, 0.022], hand: [0.85, 0.008], fing: [0.35, 0.004], leg: [0.85, 0.012], shin: [0.9, 0.018], foot: [0.65, 0.013], toe: [0.4, 0.01], tail: [0.9, 0.012] } }, wild: 0.012, brow: [0.035, 0.03, 0.035], mane: [[0.012, 0.009, 0.01], [0.11, 0.09, 0.095]], keep: 0.85, /* share of it in the baby, growth at which it is full, parted lips */ young: 1, full: 0.45, grin: 0.13 },
  /** A piece torn out of his left ear, only in the wicked adult: places beside the joint and radii, in heights */
  scar: { at: 'earL', grows: [0.55, 0.95], bites: [[29, 45, -9, 13], [27, 32, -6, 9], [27, 58, -11, 9], [16, 42, 1, 7]].map((b) => b.map((x) => x / 808)) },
  /** Growth at which he first tries to stand, and stands for good. An adult runs, sleeps and turns on four legs. */
  rises: [0.16, 0.4], down: ['run', 'sleep', 'faint', 'sit', 'circle'],
  /** In place of the lion's: [what he does when bored, the second one], and before he sleeps */
  habits: ['howl', 'circle'], bedtime: 'circle',
  /** Two blossoms below his left ear, only the good one */
  build(o) {
    const size = (g) => 0.17 + 0.36 * g, two = [blossoms(o, { places: [{ at: 'earL', off: [0.27, -0.1, 0.2], look: [0.5, 0.2, 0.85], turn: 0.3, size: 1.1 }], size, colours: ['#f2c94a', '#fbe48c', '#d98a1e'] }), blossoms(o, { places: [{ at: 'earL', off: [0.36, -0.4, 0.12], look: [0.7, 0, 0.7], turn: 1.1, size: 0.85 }], size })];
    return { grow: (g) => two.forEach((b) => b.grow(g)), align: (a) => two.forEach((b) => b.align(a)), detail: (l) => two.forEach((b) => b.detail(l)) };
  },
  actions: {
    /** Habit: sits up straight, throws the head back and howls at the sky, long and with relish */
    howl: { len: 6.5, rate: 5, up: (t) => { const k = beat(t, 0.2, 6.2, 0.7), h = beat(t, 1, 5.4, 0.6), v = S(t * 7) * 0.03 * h; return up({ spine: [-0.06 * k, 0, 0], chest: [-0.16 * k, 0, 0], neck: [-0.3 * k, 0, v], head: [-0.62 * h - 0.1 * k, S(t * 0.9) * 0.12 * h, v], armL: [0.3 + 0.1 * k, -0.25 * k, 0], armR: [0.3 + 0.1 * k, -0.25 * k, 0], foreL: 0.4, foreR: 0.4, jaw: 0.42 * h, lid: 0.12 + 0.75 * h, brow: 0.5 * h, smile: 0.35, ear: -0.55 * h, look: 1 - k, tail: [0.35, S(t * 1.6) * 0.3, 0.1], plantF: 1 }); },
      quad: (t) => { const k = beat(t, 0.2, 6.2, 0.6), h = beat(t, 1, 5.4, 0.6), v = S(t * 7) * 0.03 * h; return four({ hips: [-0.62 * k, 0, 0], rise: -0.5 * k, neck: [-0.05 * k, 0, v], head: [0.2 * k - 0.85 * h, S(t * 0.9) * 0.12 * h, v], pFL: [0.42 * k, 0], pFR: [0.42 * k, 0], pHL: [-0.18 * k, 0], pHR: [-0.18 * k, 0], jaw: 0.42 * h, lid: 0.12 + 0.75 * h, brow: 0.5 * h, smile: 0.35, ear: -0.55 * h, look: 1 - k, tail: [0.4, S(t * 2) * 0.35, 0.05] }); } },
    /** Habit: sniffs at his place, turns round on it twice and lies down */
    circle: { len: 6.4, rate: 8, spin: (t) => -ss(0.7, 4.9, t) * TAU * 2, up: (t) => up({ neck: [0.3 * beat(t, 0, 5), 0, 0] }), quad: (t, o) => { const k = beat(t, 0.5, 5, 0.5), n = beat(t, 0, 5.4, 0.5), l = ss(5, 6.3, t); return four({ ...tread(t, o, k), hips: [0, -0.2 * k, -0.05 * k], spine: [0, -0.22 * k, 0], chest: [0, -0.24 * k, 0], neck: [0.45 * n + 0.4 * l, -0.25 * k, 0], head: [0.2 * n + S(t * 8) * 0.03 * n, -0.2 * k, 0], rise: -0.12 * k - 0.5 * l, tail: [0.15, 0.5 * k + 0.4 * l, 0], ear: 0.3, lid: 0.12 + 0.35 * l, smile: 0.5, brow: 0.2, look: 0 }); } },
  },
};
