// A quiet island without people: tests and the first look at the world.

import { M } from '../fixed.js';
import { addGod } from '../gods.js';

export default {
  id: 'empty',
  terrain: { seed: 7, shapes: [{ type: 'island', x: 256 * M, z: 256 * M, r: 190 * M, h: 3 * M }, { type: 'hills', h: 9 * M, cell: 60 * M }] },
  setup(sim) { addGod(sim); },
};
