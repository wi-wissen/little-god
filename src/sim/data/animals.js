// Balance of the wild animals. mm, ticks.

import { M, DAY } from '../fixed.js';

export const ANIMALS = {
  sheep: { hp: 60, food: 60, speed: 70, run: 210, shyPeople: 0, shyCreature: 7 * M },
  deer: { hp: 60, food: 90, speed: 100, run: 330, shyPeople: 9 * M, shyCreature: 14 * M },
};
export const HERD = {
  /** Per land and per herd */
  max: 30, most: 10,
  /** Grazing ground around its middle */
  r: 13 * M,
  /** Each animal decides once in this many ticks; grazing on one spot from … to; flight */
  think: 5, graze: [60, 220], flee: 40, way: 16 * M,
  /** Danger: a hunting creature, fires and things that crash, up to this distance */
  hunter: 18 * M, fright: 10 * M,
  /** A meadow of at least this area (m²) lures herds from this far; every quarter of a day they come so much closer */
  meadow: { area: 144, r: 160 * M, step: 25 * M },
  adultAt: 3 * DAY,
  /** Every herd with two adults may have a young one: looked at this often, chance in permille */
  breedEvery: DAY / 4, breed: 160,
  /** Set down this close to a store it becomes food for the town */
  storeReach: 3 * M,
};
