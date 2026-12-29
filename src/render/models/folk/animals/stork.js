// Stork: walks like a clerk, throws its head back and claps.
import { hold, two } from './moves.js';

const { max, PI, sin } = Math, base = two({ walk: 0.42, run: 0.6, lift: 0.95, belly: 0.27, side: 0.12, nod: 0.02, graze: { root: 0.45, neck: 1.1, head: 0.2 } });
export default {
  shy: 1, dyes: [[1, 1, 1], [0.94, 0.92, 0.9], [1.03, 1.03, 1.05], [0.82, 0.8, 0.8]], sizes: [1, 1.04, 0.96, 0.92], fluff: 0.008, fur: 60, lid: '#d9cfc2', outward: 2, iris: 0.5, open: 0.74,
  moves: { ...base, quirk: (t, g) => { const k = hold(t, 0.08, 0.26, 0.66, 0.86); return { root: [-0.06 * k, 0, 0], legL: [0.06 * k, 0, 0], legR: [0.06 * k, 0, 0], neck: [-0.55 * k, 0, 0], head: [-1.15 * k + 0.1 * (1 - g), 0, 0], jaw: [0.2 * k * max(0, sin(t * PI * 44)), 0, 0], wingL: [0, 0.1 * k, 0.18 * k], wingR: [0, -0.1 * k, -0.18 * k], tail: [-0.15 * k, 0, 0] }; } },
};
