// What only the lion has: colours of the wicked side, posture, habits, places of the blossoms.
import { beat, four, up } from '../acts.js';
import { blossoms } from '../jewel.js';

const S = Math.sin;
export default {
  /** young: how much of the wickedness a baby shows already (0.85). Wicked colours, linear, on the colours of the drawing. tone: fur; blot: share of additional dark spots; mane: root and tip; hard: brightness of the short fur */
  wicked: { /* parted lips */ grin: 0.15, wild: 0.03, tone: [0.235, 0.19, 0.17], blot: 1, mane: [[0.010, 0.005, 0.006], [0.2, 0.05, 0.014]] },
  /** Locks that show the drawing (step-mane.mjs), more drops, half of them drawn out to threads; their shares per quality and distance; fewer layers of short fur make room for them */
  drops: { count: 80, thread: 8, big: 1.35 }, mouth: true, fibres: true, drawn: true, locks: { high: [1, 0.6, 0.3, 0.12], medium: [0.4, 0.34, 0.2, 0.12], low: [0.12, 0.12, 0.1, 0.1] }, layers: { high: 4, medium: 5 },
  /** Growth at which he first tries to stand, and stands for good. An adult runs and sleeps on four legs. */
  rises: [0.16, 0.4], down: ['run', 'sleep', 'faint', 'sit'],
  /** Blossoms at his left ear, only the good one */
  build: (o) => blossoms(o, { places: [{ at: 'earL', off: [-0.2, 0.42, 0.72], look: [0.4, 0.3, 0.87], turn: 0.3, size: 1 }, { at: 'earL', off: [0.02, 0.02, 0.7], look: [0.62, 0, 0.78], turn: 1.1, size: 0.66 }, { at: 'earL', off: [-0.42, 0.68, 0.55], look: [0.3, 0.6, 0.75], turn: 2, size: 0.6 }], size: (g) => 0.17 + 0.34 * g }),
  actions: {
    /** Habit: turns to the wind and lets the mane blow, eyes half closed */
    breeze: { len: 6, rate: 4, up: (t) => { const k = beat(t, 0, 5.8); return up({ chest: [-0.12 * k, 0.2 * k, 0], neck: [-0.1 * k, 0.25 * k, 0], head: [-0.16 * k, 0.3 * k, -0.06 * k], armL: [0.3, 0.02, 0], armR: [0.3, 0.02, 0], lid: 0.12 + 0.6 * k, smile: 0.7, ear: -0.2 * k, look: 1 - k, blow: k, plantF: 1 }); }, quad: (t) => { const k = beat(t, 0, 5.8); return four({ neck: [-0.12 * k, 0.3 * k, 0], head: [-0.18 * k, 0.25 * k, 0], lid: 0.12 + 0.6 * k, smile: 0.7, look: 1 - k, blow: k, tail: [0.2, S(t) * 0.3, 0] }); } },
    /** Habit: combs the mane with a paw; the small one licks the paw first */
    groom: { len: 5, rate: 6, up: (t) => { const k = beat(t, 0, 4.8), w = S(t * 3.4); return up({ hips: [0, 0.12 * k, 0.05 * k], head: [0.05 * k, -0.2 * k, -0.24 * k], neck: [0, -0.1 * k, -0.1 * k], armR: [0.5 + 0.9 * k, 0.55 * k, 0.9 * k], foreR: 0.4 + (1.75 + w * 0.22) * k, handR: [-0.3 * k, 0, 0], lid: 0.12 + 0.55 * k, smile: 0.7, look: 1 - k, plantF: 1 }); }, quad: (t) => { const k = beat(t, 0, 4.8), w = S(t * 5); return four({ hips: [-0.5 * k, 0, 0], rise: -0.42 * k, pFL: [0.3 * k, 0], pFR: [0.3 * k, 0], neck: [0.4 * k, 0, -0.12 * k], head: [0.25 * k + w * 0.07 * k, 0, -0.1 * k], pHR: [0.2 * k, (0.62 + w * 0.05) * k], jaw: k * (0.25 + 0.12 * w), lid: 0.12 + 0.5 * k, smile: 0.5, look: 1 - k }); } },
  },
};
