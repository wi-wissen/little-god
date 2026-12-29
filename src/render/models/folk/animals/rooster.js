// Rooster: believes the sun rises because of him. Flaps, stretches and crows.
import { hold, plus, two } from './moves.js';

const { PI, sin } = Math, base = two({ walk: 0.55, run: 0.8, belly: 0.13, side: 0.17, nod: 0.045, graze: { root: 0.5, neck: 0.7, head: 0.35 } });
export default {
  shy: 0.7, dyes: [[1, 1, 1], [0.6, 0.52, 0.5], [1.2, 1.22, 1.3], [0.85, 0.7, 0.62]], sizes: [1, 1.05, 0.95, 0.9], fluff: 0.006, fur: 60, lid: '#c9502f', outward: 2.2, iris: 0.42, open: 0.8,
  moves: { ...base, quirk: (t, g) => { const beat = hold(t, 0.05, 0.1, 0.24, 0.32), crow = hold(t, 0.34, 0.44, 0.76, 0.88), w = beat * (0.9 + 0.7 * sin(t * PI * 26)); return plus({ root: [-0.16 * beat - 0.24 * crow, 0, 0], legL: [0.16 * beat + 0.24 * crow, 0, 0], legR: [0.16 * beat + 0.24 * crow, 0, 0], wingL: [0, 0.2 * beat, w], wingR: [0, -0.2 * beat, -w], neck: [-0.22 * crow, 0, 0, 0, 0.03 * crow, 0], head: [-0.28 * crow, 0.04 * sin(t * PI * 40) * crow, 0], jaw: [0.5 * crow, 0, 0], tail: [0.2 * crow, 0, 0] }, { neck: [-0.06 * (1 - g), 0, 0] }); } },
};
