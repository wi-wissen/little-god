// Pigeon: nods with every step, puffs up, bows and turns to be admired.
import { hold, two } from './moves.js';

const { PI, sin } = Math, base = two({ walk: 0.55, run: 0.75, belly: 0.09, side: 0.2, nod: 0.09, graze: { root: 0.5, neck: 0.6, head: 0.3 } });
export default {
  shy: 0.8, dyes: [[1, 1, 1], [1.25, 1.22, 1.2], [0.7, 0.66, 0.68], [1.1, 0.94, 0.84]], sizes: [1, 1.05, 0.95, 0.9], fluff: 0.004, fur: 60, lid: '#8b8a94', outward: 2, iris: 0.45, open: 0.78,
  moves: { ...base, quirk: (t, g) => { const k = hold(t, 0.06, 0.18, 0.84, 0.96), bow = k * (0.5 + 0.5 * sin(t * PI * 8 - PI / 2)); return { root: [0.3 * bow, 0.5 * sin(t * PI * 2) * k, 0.05 * sin(t * PI * 8), 0, 0.012 * bow, 0], legL: [-0.3 * bow + 0.12 * sin(t * PI * 8), 0, 0], legR: [-0.3 * bow - 0.12 * sin(t * PI * 8), 0, 0], neck: [0.22 * bow - 0.12 * k, 0, 0, 0, -0.02 * k, 0.02 * k], head: [0.2 * bow - 0.1 * (1 - g), 0, 0], tail: [0.25 * bow, 0, 0], wingL: [0, 0, 0.1 * k], wingR: [0, 0, -0.1 * k] }; } },
};
