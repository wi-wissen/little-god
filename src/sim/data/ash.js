// Balance of volcanic land (rule R9 of docs/KAMPAGNE.md): ash rain, vents, lava streams, tremors. mm, ticks, permille.

import { M } from '../fixed.js';

export const ASH = {
  /** Ash rain: first one, pause between two, how long; after `long` without a break it is reported once more */
  rain: { first: 2400, pause: [2400, 3900], ticks: [1300, 2100], long: 1200 },
  /** Fields ripen this fast under ash; rain washes them clean for `wash` */
  slow: 500, wash: 1800,
  /** Vents scald whoever stands in the steam; a rock this close plugs them */
  vent: { every: 10, r: 2500, damage: 4, plug: 5 * M },
  /** Lava runs along its course within `run`, `half` is half its width; harm once in `every` ticks. Every second of water on it takes `cool` ticks away */
  lava: { ticks: 900, run: 300, half: 4 * M, every: 10, person: 25, creature: 60, building: 45, cool: 90, scare: 12 * M },
};
