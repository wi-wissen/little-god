// Balance of the four great miracles (docs/SPIELREGELN.md, section 8). mm, ticks, permille.

import { M } from '../fixed.js';

export const CHARGE = {
  need: 60000,
  /** Units per mana that a worshipper would produce: a full crew of 40 needs a good 25 minutes, about three days */
  flow: 3,
  /** Every pillory within r makes it faster, permille, up to `most` */
  pillory: 100, most: 500, r: 30 * M,
  /** An altar of the same town this close makes it faster as well, however many there are, permille */
  altar: 250, altarR: 45 * M,
};

export const WONDERS = {
  /** soldiers: how many lay down their arms per call; people: how many others follow the song per call */
  siren: { warn: 100, ticks: 200, r: 40 * M, every: 10, soldiers: 8, people: 1 },
  /** length and half width of the rift; every segment opens at once; depth while open and what is left of it, closing in steps.
   *  half: this close to the middle line things are swallowed; edge: here the ground is as before */
  earthquake: {
    warn: 100, r: 44 * M, length: 80 * M, segments: 8, every: 10, open: 150, closing: 4, half: 3500, flat: 2500, edge: 6 * M, depth: 5 * M, keep: 1200,
    /** Land never sinks below this height; share of the life of a creature that falls in; what the centre of a town loses */
    floor: 400, creature: 350, centre: 800,
  },
  /** Straight path, one volley per second. Damage grows from first to last. */
  hailstorm: { warn: 100, ticks: 400, r: 16 * M, every: 10, speed: 300, first: 12, last: 52, crop: 100 },
  /** Five minutes. Per second: 2 HP (creatures 12), 4 permille ripening and 2 permille extra tree growth. */
  worldtree: { warn: 100, ticks: 3000, r: 70 * M, every: 10, hp: 2400, heal: 2, creature: 12, field: 4, growth: 2, old: 3, blast: 5 * M },
};
/** Creatures get out of the way: this far, asked again after so many ticks; people run at the warning */
export const ESCAPE = { creature: 25 * M, every: 40, people: 14 * M };
