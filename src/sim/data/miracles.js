// Balance of miracles, sacrifices and fire (docs/SPIELREGELN.md, section 8). mm, ticks, permille.

import { M } from '../fixed.js';

export const MIRACLES = {
  /** throw: a shower whose area grows with time from … to; pour: strong on one spot, follows the hand, and its area grows from … to while
   *  the hand moves (`widen`: way for all of it), but the wider the weaker. strength: permille of a full watering in all */
  water: {
    mana: 750, tribute: 0, sign: 'w', every: 10,
    throw: { r: [6 * M, 18 * M], ticks: 80, strength: 1000 }, pour: { r: [5 * M, 12 * M], ticks: 40, strength: 3000, widen: 20 * M },
    /** Growth of a field at full strength (0 … 1000); chance per portion of a seedling on free ground, permille */
    field: 350, sprout: 300,
  },
  /** throw: once; pour: in portions (every) */
  heal: { mana: 1000, tribute: 20000, sign: 'heart', every: 5, throw: { r: 10 * M, ticks: 10, hp: 60 }, pour: { r: 6 * M, ticks: 30, hp: 20 }, creature: 10 },
  /** pour: dome; throw: gust that blows foreign people over (mm per tick outwards and up) */
  shield: { mana: 1250, tribute: 30000, sign: 'spiral', pour: { r: 14 * M, ticks: 600, hp: 2000 }, throw: { r: 13 * M, ticks: 10, out: 550, up: 450 } },
  /** Flames lie for `ticks` on every patch; throw: a patch at each touch of the ground; pour: a carpet along the hand */
  fire: { mana: 2000, tribute: 60000, sign: 'scribble', every: 10, damage: 40, ticks: 80, gap: 6 * M, throw: { r: 5 * M, touches: 4, up: 480, on: 780, least: 180 }, pour: { r: 4500, ticks: 40 }, lights: 6 },
  /** jump: way from one target to the next; onSame: strikes on the same target when poured */
  lightning: { mana: 5000, tribute: 90000, sign: 'gate', damage: 120, targets: 8, every: 2, throw: { jump: 14 * M, onSame: 1 }, pour: { jump: 8 * M, onSame: 3 }, first: 4 * M, lights: 350 },
  /** Four seconds of growth, shared between a limited number of saplings. Roots hold for 18 seconds. */
  overgrowth: {
    mana: 4000, tribute: 150000, sign: 'sprout',
    pour: { r: 10 * M, ticks: 40, every: 5, trees: 4, tries: 12, size: 250, growth: 80, field: 100 },
    throw: { r: 12 * M, ticks: 180, delay: 30, every: 10, damage: 10, buildingDamage: 600, buildingRim: 90 },
  },
};
export const MIRACLE_KEYS = Object.keys(MIRACLES);

/** Flight of a thrown miracle: longest way between two tests (mm), ticks */
export const ORB = { subStep: 500, maxTicks: 300, radius: 500 };
/** Fright around miracles (mm) */
export const FRIGHT = 15 * M;

/** Mana for a sacrifice in the basin of an altar. ages: whoever has more life ahead gives more, from this age (years) on; children
 *  give `person`, no more than they ever did. basin: radius around its middle (mm) */
export const SACRIFICE = { person: 2000, ages: [[18, 3000], [35, 2000], [60, 1000]], animal: 500, basin: 3 * M, fright: 14 * M };

export const FIRE = {
  max: 200,
  /** Every fire is looked at once in this many ticks */
  every: 10,
  /** Heat per look while it has fuel, and loss afterwards */
  rise: 150, fall: 200, start: 300,
  /** Per kind: fuel in looks (seconds) and damage per look at full heat (people, buildings, creatures: life; piles: units; fields: ripeness), permille: of the whole life.
   *  A building left alone loses less than half of its life */
  ground: { fuel: 8 },
  tree: { fuel: 22 },
  wonder: { fuel: 40, damage: 85 },
  building: { fuel: 28, permille: 15 },
  field: { fuel: 18, damage: 45 },
  person: { fuel: 4, damage: 6 },
  animal: { fuel: 4, damage: 6 },
  soldier: { fuel: 4, damage: 6 },
  pile: { fuel: 15, damage: 40 },
  /** The building site of a wonder burns down slowly: gone after so many looks (seconds), the loss grows evenly, so whoever puts it out after half the time keeps
   *  three quarters. The flames of a miracle only set it alight. A second warning comes after `again` looks */
  yard: { looks: 80, again: 40 },
  /** Sparks: chance per look at full heat (permille), reach from the edge of the burning thing; each generation keeps `decay` permille
   *  of the chance, so that every fire dies out */
  spread: 800, reach: 8 * M, catch: 2500, decay: 850,
  /** Dryness in permille by height above the sea (from … to over `high` mm) and by what should catch fire */
  dry: { low: 550, top: 1100, high: 14 * M },
  catches: { wonder: 1000, pine: 1200, cypress: 1100, olive: 900, oak: 800, acacia: 900, baobab: 800, building: 300, field: 900, pile: 900, person: 300, animal: 200, soldier: 200 },
  /** After burning or being watered a thing does not catch fire for this long (ticks) */
  spent: 3000, wet: 900,
  /** Damage a dome catches per spark */
  spark: 20,
};
