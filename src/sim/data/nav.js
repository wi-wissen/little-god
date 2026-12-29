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
