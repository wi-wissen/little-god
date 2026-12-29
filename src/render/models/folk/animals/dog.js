// Dog: glad about everything. Wags and crouches to play.
import { four, hold, plus } from './moves.js';

const { PI, sin } = Math, TAU = PI * 2, wag = (t, n, k = 1) => ({ tail: [0, 0.55 * k * sin(t * TAU * n), 0], tail2: [0, 0.6 * k * sin(t * TAU * n - 0.7), 0] }), pant = (t, n) => ({ jaw: [0.05 + 0.07 * sin(t * TAU * n), 0, 0] });
const base = four({ walk: 0.45, run: 0.78, lift: 0.8, belly: 0.17, side: 0.2, graze: { root: 0.14, sink: -0.03, neck: 0.95, head: 0.2, y: -0.06, z: 0.02 } });
export default {
  shy: 0.3, dyes: [[1, 1, 1], [0.72, 0.62, 0.56], [0.46, 0.42, 0.42], [1.05, 1.04, 1.06]], sizes: [1, 1.08, 0.92, 0.8], fluff: 0.012, fur: 60, lid: '#c07a3d', iris: 0.58, open: 0.8,
  moves: {
    ...base,
    // The proud dog of an evil god hardly wags
    stand: (t, g) => plus(base.stand(t, g), wag(t, 9, 0.25 + 0.75 * g), pant(t, 12)), walk: (t, g) => plus(base.walk(t, g), wag(t, 2, 0.4 + 0.6 * g)), run: (t, g) => plus(base.run(t, g), { tail: [0.3, 0, 0] }, pant(t, 1)),
    quirk: (t, g) => { const k = hold(t, 0.04, 0.12, 0.8, 0.9), hop = Math.abs(sin(t * TAU * 3)) * k; return plus({ root: [0.36 * k, 0.12 * sin(t * TAU * 3) * k, 0, 0, -0.03 * k + 0.035 * hop, 0], armL: [-1.15 * k, 0, 0], armR: [-1.15 * k, 0, 0], handL: [0.75 * k, 0, 0], handR: [0.75 * k, 0, 0], legL: [-0.36 * k, 0, 0], legR: [-0.36 * k, 0, 0], neck: [-0.45 * k, 0, 0], head: [-0.15 * k, 0, 0.2 * sin(t * TAU) * k], earL: [0, 0, 0.5 * hop], earR: [0, 0, -0.5 * hop] }, wag(t, 8, 0.6 + 0.6 * g), pant(t, 8)); },
  },
};
