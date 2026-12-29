// Sheep: gentle, a little vain about its curls. Sneezes.
import { bump, four, hold, plus } from './moves.js';

const base = four({ walk: 0.5, run: 0.72, lift: 0.9, belly: 0.17, side: 0.27, graze: { root: 0.12, sink: -0.03, neck: 0.85, head: 0.35, y: -0.1, z: 0.05 } });
export default {
  shy: 1,
  // The third is the black sheep
  dyes: [[1, 1, 1], [1.02, 0.98, 0.92], [0.42, 0.34, 0.3], [0.96, 0.9, 0.84]], sizes: [1, 0.95, 1.04, 0.86], fluff: 0.028, fur: 55, lid: '#dba98a', iris: 0.55,
  moves: {
    ...base,
    quirk: (t, g) => { const back = hold(t, 0.05, 0.4, 0.46, 0.52), out = hold(t, 0.48, 0.53, 0.6, 0.75), shake = hold(t, 0.72, 0.76, 0.86, 0.94) * Math.sin(t * 90); return plus(base.stand(0, g), { neck: [-0.22 * back + 0.35 * out, 0, 0], head: [-0.42 * back + 0.5 * out, 0.12 * shake, 0.22 * shake], jaw: [0.22 * back + 0.3 * out, 0, 0], body: [-0.05 * back + 0.09 * out, 0, 0, 0, 0, 0.03 * out], earL: [0, 0, -0.5 * out + 0.6 * shake], earR: [0, 0, 0.5 * out + 0.6 * shake], tail: [0.5 * bump(t, 0.56, 0.08), 0, 0] }); },
  },
};
