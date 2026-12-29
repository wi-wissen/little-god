// Balance of land 1 (docs/KAMPAGNE.md, docs/kampagne/heimkehr/land-1.md). Its goals and rewards stand in lands/beach/mission.py.

import { M } from '../../fixed.js';

export const BEACH = {
  /** Firewood before each of the two villas, and how long the hearth stays cold once it is in the store (ticks) */
  firewood: 200, cold: 1200,
  /** So many people bring in the harvest while the villa is built */
  crew: 4,
  /** Food in the basket for the crossing; so full the creature is after a meal, how much it learns from a dish of its own, from how far it eats */
  basket: 400, sated: 900, taught: 20, reach: 5 * M,
  /** The creature stays so close to Mira, sits down beside her within `beside`, in the lesson within `close`; hungrier than this it looks for food instead */
  heel: 6 * M, beside: 8 * M, close: 5 * M, hungry: 250,
  /** So far Mira walks before she stops again */
  steps: 8 * M,
};
