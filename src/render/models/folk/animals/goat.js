// Goat: looks down on you, from a wall if there is one. The quirk rears up as on the edge of a wall.
import { four, hold, plus } from './moves.js';

const { PI, sin } = Math, base = four({ walk: 0.44, run: 0.72, lift: 0.85, belly: 0.2, side: 0.2, graze: { root: 0.1, sink: -0.02, neck: 1.15, head: 0.25, y: -0.05, z: 0.02 } });
export default {
  shy: 0.6, dyes: [[1, 1, 1], [0.66, 0.52, 0.44], [1.12, 1.14, 1.18], [0.5, 0.46, 0.46]], sizes: [1, 1.06, 0.94, 0.82], fluff: 0.012, fur: 60, lid: '#c79b74', outward: 1.4, iris: 0.55, open: 0.74,
  moves: { ...base, quirk: (t, g) => { const k = hold(t, 0.08, 0.24, 0.74, 0.92), chew = hold(t, 0.3, 0.36, 0.7, 0.74) * Math.max(0, sin(t * PI * 22)); return plus({ root: [-0.62 * k, 0, 0, 0, 0.1 * k, 0], armL: [-0.55 * k, 0, 0], armR: [-0.25 * k, 0, 0], handL: [1.1 * k, 0, 0], handR: [0.9 * k, 0, 0], legL: [0.62 * k, 0, 0], legR: [0.62 * k, 0, 0], neck: [0.3 * k, 0.25 * sin(t * PI * 4) * k, 0], head: [0.2 * k, 0, 0.12 * k], jaw: [0.16 * chew, 0, 0], tail: [0, 0.4 * sin(t * PI * 12), 0] }, { neck: [-0.06 * (1 - g), 0, 0] }); } },
};
