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
  /** speed in mm per tick; bend: most change of direction per call; lift: things per call and at most in the air at once */
  hurricane: { warn: 100, ticks: 400, r: 12 * M, every: 2, speed: 300, bend: 60, lift: 3, flying: 40, up: [800, 1300], side: [400, 800], tree: 250, damage: 45, spark: 15 },
  /** cone: radius and height, growing in steps; lava bombs every … ticks onto a circle with radius rain; fly: ticks in the air.
   *  cool: ticks that every second of water takes from the outbreak */
  volcano: {
    warn: 100, ticks: 900, r: 45 * M, cone: 14 * M, height: 15 * M, steps: 10, every: 10, bomb: 8, rain: [12 * M, 45 * M], fly: 20, damage: 110, hit: 3500, fuel: 14,
    core: 400, cool: 60, rocks: 7, rockSize: [700, 1500], push: 600, centre: 800,
  },
};
/** Creatures get out of the way: this far, asked again after so many ticks; people run at the warning */
export const ESCAPE = { creature: 25 * M, every: 40, people: 14 * M };
