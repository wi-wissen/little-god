// What only the tiger has: colours of the wicked side, posture, habits, places of the blossoms.
import { ACTIONS } from '../../actions.js';
import { beat, four, QUAD, up } from '../acts.js';
import { blossoms } from '../jewel.js';

const S = Math.sin;

export default {
  /** Wicked colours, linear, on the colours of the drawing: rusty orange, black stripes. stay: locks stay striped · shag: long strands of the small and the grown one · glow: light in the cracks */
  wicked: { /* parted lips */ grin: 0.15, young: 1, tone: [0.31, 0.2, 0.14], pale: [0.35, 0.31, 0.28], rust: [0.48, 0.8], squint: 0.1, scowl: [0.7, 1.6], cheeky: 0.3, smirk: 0.6, /** corners of the grown one's grin */ raise: 1, blot: 0.12, stay: 1, shag: [0.88, 1], glow: '#ff8a12', mane: [[0.05, 0.022, 0.012], [0.3, 0.1, 0.035]] },
  /** Soft tips at the outline, stripes stay in place in the fur */
  soft: 1, mouth: true, /** the drawn mouth smiles already, baby .. grown */ smile: [-0.2, 0], press: 0.045, /** head bent as in the drawing of the head, baby .. grown */ bow: [0.04, 0.05],
  /** Growth at which he first tries to stand, and stands for good. An adult runs, sleeps and sits on four legs. */
  rises: [0.16, 0.4], down: ['run', 'sleep', 'faint', 'sit', 'stalk'],
  /** A pink and a yellow blossom at the root of his left ear, only the good one */
  build(o) {
    const size = (g) => 0.15 + 0.3 * g, l = [blossoms(o, { places: [{ at: 'earL', off: [0.12, -0.22, 0.62], look: [0.55, 0.05, 0.83], turn: 0.3, size: 1 }], size }), blossoms(o, { places: [{ at: 'earL', off: [-0.02, 0.08, 0.6], look: [0.4, 0.3, 0.87], turn: 1.1, size: 0.8 }], size, colours: ['#f2c33c', '#fbe58a', '#c9791c'] })];
    return Object.fromEntries(['grow', 'align', 'detail'].map((n) => [n, (...a) => l.forEach((x) => x[n](...a))]));
  },
  actions: {
    // The tiger pitches forward quickly into his first stride.
    run: { rate: ACTIONS.run.rate, up: (t, o) => up(ACTIONS.run.pose(t, o)), quad: QUAD.run },
    /** Drops, but the chin stays above the ground */
    faint: { rate: 4, up: (t, o) => up(ACTIONS.faint.pose(t, o)), quad: (t, o) => { const f = QUAD.faint(t, o); f.rise += 0.1; f.neck0 *= 0.8; return f; } },
    /** Habit: sharpens the claws, upright on something tall before him, on four legs on the ground, and stretches while he does it */
    claws: { len: 5.4, rate: 7,
      up: (t) => { const k = beat(t, 0, 5.2, 0.5), a = S(t * 5.2), l = Math.max(0, a), r = Math.max(0, -a); return up({ hips: [0.08 * k, 0, 0], spine: [-0.06 * k, 0, a * 0.05 * k], chest: [-0.1 * k, a * 0.1 * k, 0], neck: [-0.05 * k, 0, 0], head: [-0.1 * k, -a * 0.08 * k, 0.05 * a * k], armL: [0.22, 0.05 + (2.2 - 0.75 * l) * k, 0], armR: [0.22, 0.05 + (2.2 - 0.75 * r) * k, 0], foreL: 0.3 + 0.35 * k * (1 - l), foreR: 0.3 + 0.35 * k * (1 - r), handL: [-0.4 * k, 0, 0], handR: [-0.4 * k, 0, 0], lid: 0.12 + 0.35 * k, smile: 0.75, ear: 0.1, look: 1 - k, tail: [0.3 * k, S(t * 2.2) * 0.3, 0], plantF: 1 }); },
      quad: (t) => { const k = beat(t, 0, 5.2, 0.5), a = S(t * 5.2), l = Math.max(0, a), r = Math.max(0, -a); return four({ hips: [0.32 * k, 0, 0], push: -0.12 * k, neck: [-0.2 * k, 0, 0], head: [-0.1 * k, 0, a * 0.06 * k], pHL: [(0.46 - 0.22 * l) * k, 0.05 * r * k], pHR: [(0.46 - 0.22 * r) * k, 0.05 * l * k], lid: 0.12 + 0.35 * k, smile: 0.75, look: 1 - k, tail: [0.6 * k, S(t * 2.2) * 0.4, 0] }); } },
    /** Habit: lies in wait, the rump wiggles, then he pounces on nothing at all and looks up pleased */
    stalk: { len: 5, rate: 9,
      up: (t) => { const k = beat(t, 0, 4.8, 0.5); return up({ hips: [0.12 * k, 0, 0], chest: [0.16 * k, 0, 0], head: [-0.2 * k, 0, S(t * 1.6) * 0.06 * k], armL: [0.3, 0.6 * k, 0], armR: [0.3, 0.6 * k, 0], foreL: 0.3 + 0.8 * k, foreR: 0.3 + 0.8 * k, smile: 0.6, ear: 0.6, look: 1, plantF: 1 }); },
      quad: (t) => { const c = beat(t, 0, 2.7, 0.5), w = beat(t, 1.3, 2.7, 0.25) * S(t * 15), j = t > 2.6 && t < 3.3 ? S((t - 2.6) / 0.7 * Math.PI) : 0, e = beat(t, 3.2, 4.9, 0.3); return four({ rise: -0.26 * c + 0.5 * j - 0.1 * e, hips: [0.12 * c - 0.2 * j + 0.1 * e, w * 0.13, w * 0.07], push: -0.1 * c + 0.12 * e, neck: [0.18 * c + 0.1 * e, 0, 0], head: [-0.12 * c - 0.05 * e, 0, 0.12 * e], pHL: [0.1 * c + 0.4 * j + 0.26 * e, 0.7 * j], pHR: [0.1 * c + 0.4 * j + 0.26 * e, 0.62 * j], pFL: [-0.3 * j, 0.45 * j], pFR: [-0.3 * j, 0.4 * j], brow: 0.35, ear: 0.7 * c + 0.4, lid: 0.05, smile: 0.35 + 0.55 * e, tail: [0.12 + 0.3 * j, S(t * (3 + 5 * c)) * (0.25 + 0.2 * c), 0] }); } },
  },
};
