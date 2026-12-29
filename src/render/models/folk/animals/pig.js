// Pig: content. Roots in the ground, then shakes so that the ears fly.
import { four, hold, plus } from './moves.js';

const { PI, sin } = Math, base = four({ walk: 0.45, run: 0.7, lift: 0.8, belly: 0.2, side: 0.3, graze: { root: 0.12, sink: -0.02, neck: 0.55, head: 0.35 } });
export default {
  shy: 0.4, dyes: [[1, 1, 1], [0.86, 0.72, 0.66], [1.08, 1.12, 1.12], [0.62, 0.55, 0.54]], sizes: [1, 1.08, 0.92, 0.72], fluff: 0.002, fur: 0, lid: '#eda79c', iris: 0.58, open: 0.8,
  moves: { ...base, quirk: (t, g) => { const root = hold(t, 0.04, 0.14, 0.44, 0.54), shake = hold(t, 0.6, 0.66, 0.84, 0.94) * sin(t * PI * 30); return plus({ root: [0.12 * root, 0, 0.05 * shake], armL: [-0.12 * root, 0, 0], armR: [-0.12 * root, 0, 0], legL: [-0.12 * root, 0, 0], legR: [-0.12 * root, 0, 0], neck: [0.5 * root, 0.12 * shake, 0, 0, 0, 0.02 * root * sin(t * PI * 20)], head: [0.32 * root + 0.1 * root * sin(t * PI * 20), 0.1 * shake, 0.3 * shake], earL: [0.3 * shake, 0, 0.6 * shake], earR: [-0.3 * shake, 0, 0.6 * shake], tail: [0, 0.5 * sin(t * PI * 16), 0] }, { neck: [-0.05 * (1 - g), 0, 0] }); } },
};
