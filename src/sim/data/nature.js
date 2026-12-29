// Balance of trees, rocks and piles.

import { M, DAY } from '../fixed.js';

// A forest takes the form of its land. A species planted by name in the editor keeps its own shape.
export const FOREST = ['oak', 'pine', 'olive', 'cypress'], PLANTED = ['acacia', 'baobab'];
export const TREE_SPECIES = [...FOREST, ...PLANTED];

export const NATURE = {
  /** No tree takes root this close to a wall; footprints reach up to buildingReach from their middle (mm) */
  buildingGap: 1500, buildingReach: 27000,
  /** Wood of a tree by size: from … to */
  treeWood: [200, 600],
  /** Days from seedling (size 100) to full size */
  treeGrowDays: 6,
  /** A grown tree tries to seed itself once per this many ticks */
  seedEvery: 3 * DAY,
  seedRadius: 12 * M,
  /** No new tree within this distance of another one / above this number per land */
  treeSpacing: 3 * M,
  maxTrees: 1200,
  /** A tree put back by hand may stand closer */
  replantSpacing: 1500,
  /** Where trees take root: lowest ground (mm, above the sand) and steepest slope (permille) */
  treeMinHeight: 1200,
  treeMaxSlope: 600,
  /** Distance that new trees keep from rocks */
  rockSpacing: 2 * M,
  rockMinHeight: 300,
  rockMaxSlope: 900,
  /** Species: pines from this height on, olives and cypresses with the sea this close, otherwise oaks */
  pineHeight: 18 * M,
  coastDistance: 26 * M,
  /** Share of cypresses near the coast, permille */
  cypressShare: 350,
  /** One full watering: growth, and chance (permille) of a seedling per grown tree */
  waterGrowth: 250,
  waterSeedChance: 300,
  /** Ore in a rock of size 1000 */
  rockOre: 600,
  pileMax: 20000,
  /** Piles of the same resource merge within this distance */
  pileMerge: 2 * M,
};
/** Ticks per permille of growth; every tree is visited once in this time. */
export const GROW_EVERY = Math.round((NATURE.treeGrowDays * DAY) / 900);
/** Wood in a tree. */
export const woodOf = (tree) => NATURE.treeWood[0] + Math.trunc(((NATURE.treeWood[1] - NATURE.treeWood[0]) * (tree.size - 100)) / 900);
