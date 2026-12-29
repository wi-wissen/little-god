// Cat: does what it likes. Washes itself; between legs it leans and sways.
import { four, hold, plus } from './moves.js';

const { PI, sin } = Math, TAU = PI * 2, base = four({ walk: 0.42, run: 0.75, lift: 0.8, belly: 0.27, side: 0.14, graze: { root: 0.16, sink: -0.06, neck: 0.75, head: -0.05, y: -0.08, z: 0.02 } });
const sway = (t, k = 1) => ({ tail: [0.1 * sin(t * TAU), 0.3 * k * sin(t * TAU), 0], tail2: [0.15 * sin(t * TAU + 1), 0.45 * k * sin(t * TAU - 1), 0.2 * k * sin(t * TAU * 2)] });
/** Sitting: the rump goes down, the front legs stay upright */
const sit = { root: [-0.62, 0, 0, 0, -0.1, -0.02], armL: [0.62, 0, 0], armR: [0.62, 0, 0], legL: [-0.75, 0, 0], legR: [-0.75, 0, 0], footL: [1.35, 0, 0], footR: [1.35, 0, 0], neck: [0.42, 0, 0], head: [0.2, 0, 0], tail: [1.7, 0.7, 0], tail2: [-1.1, 0.5, 0] };
export default {
  shy: 0.55, dyes: [[1, 1, 1], [1.35, 0.92, 0.62], [0.42, 0.4, 0.42], [1.25, 1.22, 1.2]], sizes: [1, 1.05, 0.98, 0.9], fluff: 0.004, fur: 70, lid: '#a07d58', iris: 0.68, slit: 1.25, open: 0.42,
  moves: {
    ...base,
    stand: (t, g) => plus(base.stand(t, g), sway(t)),
    walk: (t, g) => plus(base.walk(t, g), { body: [0, 0.05 * sin(t * TAU), 0.04 * sin(t * TAU)] }, sway(t, 0.5)),
    run: (t, g) => plus(base.run(t, g), { tail: [-0.5, 0, 0], tail2: [-0.6, 0, 0], body: [0.1 * sin(t * TAU), 0, 0] }),
    // Curled up on its belly, tail around
    rest: (t, g) => plus(base.rest(t, g), { tail: [-0.7, 1.4, 0], tail2: [-0.4, 1.5, 0], neck: [0.35, 0.25, 0], head: [0.2, 0.2, 0.15] }),
    quirk: (t, g) => { const wash = hold(t, 0.12, 0.2, 0.86, 0.94), lick = sin(t * TAU * 7), k = hold(t, 0, 0.1, 0.92, 1), o = {}; for (const b in sit) o[b] = sit[b].map((x) => x * k); return plus(o, { armL: [-1.5 * wash, 0, 0.12 * wash], handL: [-1.1 * wash + 0.12 * lick * wash, 0, 0], neck: [0.1 * wash, 0.18 * wash, 0], head: [(0.3 + 0.12 * lick) * wash, 0.22 * wash, 0.2 * wash], jaw: [0.12 * wash, 0, 0], tail2: [0, 0.3 * sin(t * TAU) * g, 0] }); },
  },
};
