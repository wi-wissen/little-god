// Prices and one-time income (docs/SPIELREGELN.md, sections 2, 6, 8, 11 and 12). Items are what stands in god.unlocked.

import { BUILDINGS } from './buildings.js';
import { PRICES as CREATURE_PRICES } from './creature.js';

const buildings = Object.fromEntries(Object.entries(BUILDINGS).filter(([, b]) => b.tribute).map(([k, b]) => [k, b.tribute]));
/** Free from the start: water. */
const miracles = { heal: 20000, shield: 30000, fire: 60000, lightning: 90000, overgrowth: 150000 };
/** several: grab many at once, ghost: push things about, signs: draw miracles */
const hand = { 'hand.several': 15000, 'hand.ghost': 20000, 'hand.signs': 15000 };
const creature = { ...CREATURE_PRICES, 'creature.water': 50000, 'creature.heal': 75000, 'creature.lightning': 75000, 'creature.fire': 90000 };

/** For the menu: groups of items. */
export const SHOP = { buildings: Object.keys(buildings), miracles: Object.keys(miracles), hand: Object.keys(hand), creature: Object.keys(creature) };
/** Everything that can be bought: { item: tribute } */
export const PRICES = { ...buildings, ...miracles, ...hand, ...creature };
/** What has to be bought before */
export const NEEDS = Object.fromEntries(Object.keys(creature).filter((k) => k.endsWith('.2')).map((k) => [k, k.replace(/2$/, '1')]));

/** Once per land and god. what: people (all towns), impress (best town), decor (equal ones), worshippers, soldiers (all platoons), level (best platoon), unharmed (land won
 *  and nobody died but of old age), peaceful (land won and never harmed by another god), ring (closed wall), towns (won), wonder, extreme (alignment),
 *  size (creature, 0 … 1000: 5, 8 and 12 m), duels (won), lessons (deeds praised until "always") */
export const AIMS = {
  people75: { what: 'people', goal: 75, tribute: 7000 },
  people150: { what: 'people', goal: 150, tribute: 10000 },
  people300: { what: 'people', goal: 300, tribute: 20000 },
  people500: { what: 'people', goal: 500, tribute: 20000 },
  people1000: { what: 'people', goal: 1000, tribute: 25000 },
  impress: { what: 'impress', goal: 30000, tribute: 15000 },
  towns3: { what: 'towns', goal: 3, tribute: 15000 },
  towns4: { what: 'towns', goal: 4, tribute: 20000 },
  ring: { what: 'ring', goal: 1, tribute: 15000 },
  decor: { what: 'decor', goal: 10, tribute: 5000 },
  soldiers100: { what: 'soldiers', goal: 100, tribute: 10000 },
  level6: { what: 'level', goal: 6, tribute: 7000 },
  unharmed: { what: 'unharmed', goal: 1, tribute: 20000 },
  peaceful: { what: 'peaceful', goal: 1, tribute: 10000 },
  worshippers: { what: 'worshippers', goal: 10, tribute: 5000 },
  wonder: { what: 'wonder', goal: 1, tribute: 100000 },
  extreme: { what: 'extreme', goal: 1000, tribute: 50000 },
  lesson: { what: 'lessons', goal: 1, tribute: 4000 },
  duel: { what: 'duels', goal: 1, tribute: 10000 },
  size5: { what: 'size', goal: 300, tribute: 5000 },
  size8: { what: 'size', goal: 600, tribute: 10000 },
  size12: { what: 'size', goal: 1000, tribute: 20000 },
};
/** What may come along into the next land for tribute. veterans: so many of the best platoon of one arm, for each man so much and more per level
 *  (permille); a catapult with its crew if one is left; single people: the first one, each further one costs so much more (permille), at most */
export const COMPANY = {
  veterans: { men: [20, 30], each: 1000, level: 100 },
  catapult: 25000,
  people: { first: 5000, more: 100, most: 10 },
};
/** Aims are looked at once in this many ticks */
export const AIMS_EVERY = 10;
