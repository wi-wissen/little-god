// Turtle: has time. Draws in its head, waits, looks whether it was worth it.
import { four, hold, plus } from './moves.js';

const base = four({ walk: 0.34, run: 0.42, lift: 0.5, belly: 0.12, side: 0.5, fold: 0.45, graze: { root: 0.04, neck: 0.75, head: 0.1 } });
export default {
  shy: 0.9, dyes: [[1, 1, 1], [0.78, 0.8, 0.72], [1.12, 1.02, 0.9], [0.9, 0.98, 0.88]], sizes: [1, 1.08, 0.9, 0.7], fluff: 0, fur: 0, lid: '#c08f52', outward: 1.6, iris: 0.55, open: 0.62,
  moves: { ...base, quirk: (t, g) => { const k = hold(t, 0.06, 0.2, 0.55, 0.85), look = hold(t, 0.62, 0.7, 0.9, 0.98); return plus({ root: [0, 0, 0, 0, -0.07 * k, 0], neck: [0.55 * k, 0, 0, 0, -0.16 * k, -0.3 * k], head: [-0.45 * k, 0.4 * look, 0, 0, -0.04 * k, -0.12 * k], armL: [-0.45 * k, 0, 0], armR: [-0.45 * k, 0, 0], legL: [0.35 * k, 0, 0], legR: [0.35 * k, 0, 0] }, { neck: [-0.05 * (1 - g), 0, 0] }); } },
};
