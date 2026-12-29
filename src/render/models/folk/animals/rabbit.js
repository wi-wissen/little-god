// Rabbit: hops, sits up, washes one ear with great care.
import { four, hold, plus } from './moves.js';

const { max, PI, sin, cos } = Math, base = four({ walk: 0.5, run: 0.75, lift: 0.8, belly: 0.05, side: 0.24, fold: 0.35, graze: { root: 0.06, neck: 0.75, head: 0.3 } });
/** Both hind legs push, the front ones catch */
const hop = (t, k) => { const a = t * PI * 2, up = max(0, sin(a)); return { root: [0.16 * k * cos(a), 0, 0, 0, 0.2 * k * up, 0], armL: [-0.55 * k * cos(a) - 0.1, 0, 0], armR: [-0.5 * k * cos(a + 0.25) - 0.1, 0, 0], handL: [0.5 * k * up, 0, 0], handR: [0.5 * k * up, 0, 0], legL: [0.7 * k * sin(a + 0.6), 0, 0], legR: [0.7 * k * sin(a + 0.5), 0, 0], footL: [0.6 * k * up, 0, 0], footR: [0.6 * k * up, 0, 0], neck: [-0.12 * k * cos(a), 0, 0], earL: [-0.35 * k * up, 0, 0], earR: [-0.4 * k * up, 0, 0] }; };
export default {
  shy: 1.6, dyes: [[1, 1, 1], [0.66, 0.6, 0.58], [1.2, 1.24, 1.32], [0.9, 0.78, 0.68]], sizes: [1, 1.06, 0.92, 0.78], fluff: 0.006, fur: 80, lid: '#b98a5f', iris: 0.6, open: 0.84,
  moves: { ...base, walk: (t) => hop(t, 0.7), run: (t) => hop(t, 1.15), quirk: (t, g) => { const k = hold(t, 0.06, 0.18, 0.84, 0.95), wash = hold(t, 0.32, 0.4, 0.76, 0.82), s = sin(t * PI * 22) * wash; return plus({ root: [-0.5 * k, 0, 0, 0, 0.03 * k, -0.04 * k], legL: [0.5 * k, 0, 0], legR: [0.5 * k, 0, 0], armL: [-0.45 * k - 0.45 * wash + 0.16 * s, 0, -0.2 * wash], armR: [-0.45 * k - 0.45 * wash - 0.16 * s, 0, 0.2 * wash], handL: [-0.6 * wash, 0, 0], handR: [-0.6 * wash, 0, 0], neck: [0.3 * k, 0, 0], head: [0.2 * k + 0.12 * s, 0.25 * wash, 0.25 * wash], earL: [0.75 * wash, 0, 0.1 * s] }, { neck: [-0.06 * (1 - g), 0, 0] }); } },
};
