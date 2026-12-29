// Hen: always looking for something. Scratches the ground and steps back to see what is there.
import { hold, plus, two } from './moves.js';

const { PI, sin } = Math, base = two({ walk: 0.55, run: 0.8, belly: 0.13, side: 0.17, nod: 0.05, graze: { root: 0.5, neck: 0.75, head: 0.35 } });
export default {
  shy: 1.2, dyes: [[1, 1, 1], [1.25, 1.3, 1.5], [0.42, 0.36, 0.38], [0.8, 0.72, 0.66]], sizes: [1, 1.04, 0.96, 0.9], fluff: 0.006, fur: 60, lid: '#d98545', outward: 2.2, iris: 0.4, open: 0.85,
  moves: { ...base, quirk: (t, g) => { const scratch = (a) => { const k = hold(t, a, a + 0.03, a + 0.12, a + 0.16); return k * (0.35 + 0.75 * sin((t - a) * PI * 14)); }, l = scratch(0.05) + scratch(0.22), r = scratch(0.4), look = hold(t, 0.58, 0.64, 0.92, 0.98), peck = hold(t, 0.72, 0.75, 0.77, 0.8); return plus({ root: [0.12 + 0.35 * look + 0.15 * peck, 0, 0, 0, 0, -0.06 * look], legL: [-0.5 * l - 0.35 * look - 0.15 * peck, 0, 0], footL: [0.7 * Math.abs(l), 0, 0], legR: [-0.5 * r - 0.35 * look - 0.15 * peck, 0, 0], footR: [0.7 * Math.abs(r), 0, 0], neck: [0.45 * look + 0.45 * peck, 0, 0], head: [0.1, 0.5 * look * (1 - peck), 0.25 * look], tail: [0.12 * l, 0, 0] }, { head: [0, 0, 0.05 * g] }); } },
};
