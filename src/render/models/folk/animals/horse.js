// Horse: heavy, gentle, proud of its mane. Paws the ground and throws it back.
import { four, hold, plus } from './moves.js';

const { max, PI, sin } = Math, base = four({ walk: 0.42, run: 0.68, lift: 0.85, belly: 0.26, side: 0.16, graze: { root: 0.08, sink: -0.02, neck: 1.4, head: 0.1, y: -0.05, z: 0.02 } });
export default {
  shy: 0.8, dyes: [[1, 1, 1], [0.58, 0.5, 0.48], [1.24, 1.16, 1.06], [0.8, 0.8, 0.84]], sizes: [1, 1.04, 0.96, 0.8], fluff: 0.002, fur: 80, lid: '#8a4c2b', outward: 1.8, iris: 0.6, open: 0.78,
  moves: { ...base, quirk: (t, g) => { const paw = hold(t, 0.04, 0.1, 0.44, 0.5), s = sin(t * PI * 10), toss = hold(t, 0.56, 0.62, 0.68, 0.76) + 0.6 * hold(t, 0.76, 0.8, 0.84, 0.92); return plus({ armL: [paw * (-0.4 + 0.45 * s), 0, 0], handL: [paw * (0.5 + 0.5 * max(0, s)), 0, 0], neck: [0.2 * paw - 0.32 * toss, 0.1 * paw, 0], head: [0.18 * paw - 0.12 * toss, 0.2 * toss, 0.14 * toss], tail: [-0.25 * toss, 0.35 * sin(t * PI * 6), 0], tail2: [-0.1 * toss, 0.35 * sin(t * PI * 6 - 0.7), 0], earL: [-0.3 * paw, 0, 0], earR: [-0.3 * paw, 0, 0] }, { neck: [-0.06 * (1 - g), 0, 0] }); } },
};
