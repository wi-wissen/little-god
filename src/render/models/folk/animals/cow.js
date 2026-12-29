// Cow: chews, thinks, chews. Tosses the head at a fly and swings the tail after it.
import { four, hold, plus } from './moves.js';

const { PI, sin } = Math, base = four({ walk: 0.4, run: 0.58, lift: 0.7, belly: 0.24, side: 0.25, graze: { root: 0.08, sink: -0.02, neck: 1.1, head: 0.1, y: -0.05, z: 0.02 } });
export default {
  shy: 0.4, dyes: [[1, 1, 1], [0.56, 0.5, 0.5], [1.12, 1.02, 0.94], [0.8, 0.66, 0.58]], sizes: [1, 1.04, 0.96, 0.78], fluff: 0.002, fur: 70, lid: '#a05a35', outward: 1.3, iris: 0.58, open: 0.7,
  moves: { ...base, quirk: (t, g) => { const toss = hold(t, 0.5, 0.56, 0.62, 0.7) - 0.6 * hold(t, 0.66, 0.7, 0.72, 0.8), chew = 1 - hold(t, 0.44, 0.5, 0.84, 0.9), whip = hold(t, 0.4, 0.46, 0.8, 0.9); return plus({ neck: [-0.2 * toss, 0.35 * toss, 0], head: [-0.2 * toss, 0.06 * chew * sin(t * PI * 14), 0.35 * toss], jaw: [chew * 0.08 * (1 + sin(t * PI * 14)), 0.12 * chew * sin(t * PI * 14 + 1), 0], tail: [-0.35 * whip, 0.9 * whip * sin(t * PI * 10), 0], tail2: [-0.2 * whip, 0.9 * whip * sin(t * PI * 10 - 0.8), 0], earL: [0, 0, 0.35 * toss], earR: [0, 0, 0.35 * toss] }, { neck: [-0.05 * (1 - g), 0, 0] }); } },
};
