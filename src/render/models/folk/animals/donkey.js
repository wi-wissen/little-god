// Donkey: friendly, but only as long as it wants. Bucks.
import { four, hold, plus } from './moves.js';

const { PI, sin } = Math, base = four({ walk: 0.42, run: 0.62, lift: 0.75, belly: 0.24, side: 0.2, graze: { root: 0.08, sink: -0.02, neck: 1.25, head: 0.1, y: -0.04, z: 0.02 } });
export default {
  shy: 0.7, dyes: [[1, 1, 1], [0.8, 0.68, 0.6], [1.15, 1.12, 1.1], [0.62, 0.58, 0.58]], sizes: [1, 1.03, 0.95, 0.88], fluff: 0.003, fur: 90, lid: '#8d7466', outward: 1.5, iris: 0.56, open: 0.78,
  moves: { ...base, quirk: (t, g) => { const kick = hold(t, 0.12, 0.2, 0.24, 0.36) + hold(t, 0.44, 0.52, 0.56, 0.68), bray = hold(t, 0.72, 0.78, 0.92, 0.98); return plus({ root: [0.42 * kick, 0, 0, 0, 0.06 * kick, 0], armL: [-0.42 * kick, 0, 0], armR: [-0.42 * kick, 0, 0], legL: [0.95 * kick, 0, 0], legR: [0.8 * kick, 0, 0], footL: [0.5 * kick * (1 - kick) * 4, 0, 0], footR: [0.5 * kick * (1 - kick) * 4, 0, 0], neck: [0.3 * kick - 0.22 * bray, 0, 0], head: [-0.1 * kick - 0.3 * bray, 0, 0], jaw: [bray * (0.16 + 0.14 * sin(t * PI * 26)), 0, 0], tail: [-0.8 * kick, 0.3 * sin(t * PI * 8), 0], earL: [-0.8 * kick, 0, 0.2 * bray], earR: [-0.8 * kick, 0, -0.2 * bray] }, { neck: [-0.05 * (1 - g), 0, 0] }); } },
};
