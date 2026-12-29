// Gull: loud. Throws its head back and laughs.
import { hold, plus, two } from './moves.js';

const { PI, sin } = Math, base = two({ walk: 0.5, run: 0.8, belly: 0.22, side: 0.17, nod: 0.02, graze: { root: 0.42, neck: 0.95, head: 0.35 } });
export default {
  shy: 0.8, dyes: [[1, 1, 1], [0.97, 0.98, 1], [0.86, 0.82, 0.78], [1.02, 1, 0.97]], sizes: [1, 1.05, 0.96, 0.92], fluff: 0.004, fur: 60, lid: '#d8d3cf', outward: 0.6, iris: 0.46, open: 0.8,
  moves: { ...base, quirk: (t, g) => { const low = hold(t, 0.04, 0.14, 0.2, 0.28), up = hold(t, 0.22, 0.34, 0.82, 0.95), cry = up * Math.max(0, sin(t * PI * 13)); return plus({ root: [0.12 * low - 0.1 * up, 0, 0], legL: [-0.12 * low + 0.1 * up, 0, 0], legR: [-0.12 * low + 0.1 * up, 0, 0], neck: [0.7 * low - 0.3 * up - 0.06 * cry, 0, 0], head: [0.2 * low - 0.55 * up, 0, 0], jaw: [0.32 * cry - 0.12 * (1 - up), 0, 0], wingL: [0, 0.15 * up, 0.5 * up], wingR: [0, -0.15 * up, -0.5 * up] }, { neck: [-0.04 * (1 - g), 0, 0] }); } },
};
