// Deer: hears everything. Head up, ears turning, one stamp of the hoof.
import { bump, four, hold, plus } from './moves.js';

const { max, PI, sin } = Math, base = four({ walk: 0.42, run: 0.78, lift: 0.9, belly: 0.24, side: 0.14, graze: { root: 0.12, sink: -0.03, neck: 1.5, head: 0.1, y: -0.05, z: 0.02 } });
export default {
  shy: 1.6, dyes: [[1, 1, 1], [0.8, 0.72, 0.68], [1.1, 1.08, 1.02], [0.9, 0.8, 0.7]], sizes: [1, 1.05, 0.95, 0.85], fluff: 0.002, fur: 80, lid: '#b77a48', outward: 1.6, iris: 0.62, open: 0.84,
  moves: { ...base, quirk: (t, g) => { const up = hold(t, 0.04, 0.1, 0.86, 0.96), stamp = max(0, bump(t, 0.52, 0.06)) + bump(t, 0.68, 0.06); return plus({ neck: [-0.16 * up, 0.35 * (hold(t, 0.14, 0.18, 0.4, 0.44) - hold(t, 0.74, 0.78, 0.84, 0.9)), 0], head: [0.1 * up, 0.35 * (hold(t, 0.14, 0.18, 0.4, 0.44) - hold(t, 0.74, 0.78, 0.84, 0.9)), 0], earL: [0, 0.5 * sin(t * PI * 6) * up, 0.25 * up], earR: [0, 0.5 * sin(t * PI * 6 + 1.4) * up, -0.25 * up], armL: [-0.75 * stamp, 0, 0], handL: [1.2 * stamp, 0, 0], tail: [-0.7 * bump(t, 0.6, 0.12), 0, 0] }, { neck: [-0.05 * (1 - g), 0, 0] }); } },
};
