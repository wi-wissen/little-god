// Balance of walking, roads and trampled paths. Lengths in mm.

import { DAY } from '../fixed.js';

export const NAV = {
  /** Steepest ground people can walk on, permille (45°) */
  maxSlope: 1000,
  /** Footprints are this much smaller on every side */
  shrink: 200,
  /** Buildings one can walk across */
  open: ['field', 'meadow', 'graveyard'],
  /** Buildings that stand in nobody's way, roads run through them */
  through: ['gate'],
  /** A goal in a building or in water is replaced by the closest free place within this distance */
  goalSearch: 20000,
  /** The same for a goal or a person in a building or between houses: out of the middle of the largest blocks */
  escape: 45000,
  /** Free areas with fewer cells (m²) are gaps between walls: nobody has to stay in there */
  pocket: 40,
  /** So many cells a door must be connected with to count as reachable */
  yard: 400,
  /** Costs per cell straight and diagonal; the ratio is the speed on roads */
  cost: 14, costDiag: 20, roadCost: 10, roadDiag: 14,
  /** Distance kept from walls where the way is straightened */
  clearance: 200,
  /** Longest straight leg of a way */
  leg: 40000,
  /** Ways longer than this many cells are first planned on a coarse map */
  longWay: 70,
  /** Expanded cells after which the search is content with a good instead of the best way */
  maxNodes: 40000,
};
export const ROAD = {
  /** Speed on roads, permille (+40 %) */
  speed: 1400,
  /** Half the width of a piece, its greatest length */
  half: 1500, maxLength: 60000,
  /** Bed of the roads a land has from the beginning: so far around it the ground of the road counts for the straight surface between its edges */
  bed: { reach: 7000 },
  /** Radius of the eraser */
  minErase: 500, maxErase: 20000,
};
export const TROD = {
  /** Added to an untouched 2 m cell when somebody enters it; the more it is worn, the less is added, but at least 1 */
  step: { person: 16, animal: 3, creature: 50 },
  /** The first step on fresh grass counts for so many: it lies flat at once */
  first: 3,
  max: 250,
  /** A few people tread paths soon, a large town only on its main ways: permille = sqrt(folk / people of the town), within least … most */
  folk: 40, least: 350, most: 2000,
  /** From these strengths on: barely to be seen, trodden grass, bare earth */
  stages: [12, 48, 128],
  /** Every so many ticks grass gets back so much; bare earth grows over more slowly */
  every: DAY / 8, fade: 8, pathFade: 5,
  /** The renderer is told about changes in steps of this size */
  level: 16,
};
/** Keeping out of each other's way (src/sim/avoid.js). Half widths in mm; that of a creature is a fifth of its height, so it grows along. */
export const AVOID = {
  /** Of people and animals towards a creature */
  body: { person: 300, animal: 400 },
  /** Big things of the story a creature walks around: half the length and half the width, and what each stage adds to the length */
  relics: { table: [3300, 700, 850], bench: [900, 350, 0], boat: [2300, 900, 0], snowman: [800, 800, 0], drum: [700, 700, 0], keystone: [900, 900, 0] },
  /** It also walks around rocks (their radius in the hand) and around trees from this growth on (permille), with a trunk of this radius */
  treeFrom: 600, trunk: 350,
  /** Between trees and rocks a big one makes itself no wider than this */
  snug: 1200,
  /** So far beside a thing the way around it leads, so far ahead it looks for things and for others in its way, and after so many
   *  turns on one way it goes on straight, whatever stands there */
  margin: 150, ahead: 9000, look: 4000, turns: 12,
  /** Every so many ticks it looks for things, and no creature is wider than this */
  every: 4, widest: 2400,
  /** Angles by which it goes past others (1/4096 turn) */
  veer: [0, 170, 340, 510, 680, 820],
  /** People and animals step aside so far in a tick when a creature stands where they are */
  aside: 160,
  /** Whoever stands deeper than this inside of a creature that rests walks straight on until out of it */
  deep: 250,
  /** Who had to plan again because the way around led to a wall takes no notice of others for so many ticks */
  through: 20,
};
