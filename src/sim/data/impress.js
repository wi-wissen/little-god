// Balance of impress and conversion (docs/SPIELREGELN.md, section 7). Points as shown; shares in permille.

import { M, DAY } from '../fixed.js';

export const IMPRESS = {
  /** Towns are measured once in this many ticks, trees counted in every … */
  every: 10, treesEvery: 50,
  road: 22, tree: 20, homeless: -18, perPlace: 5,
  /** Name of the god: points per percent of the alignment, at most ±4000; an evil name costs less in the campaign (infamy), where
   *  whoever plays evil is known for it from the first land on. A closed wall that leaves nothing outside: permille of all the rest */
  fame: 40, infamy: 10, wall: 100,
  /** Roads and trees (mm from the wall, least size) that belong to a building */
  roadReach: 2 * M, treeReach: 4 * M, treeSize: 300,
  /** Buildings that no road needs to lead to */
  noRoad: ['decor'],
  /** Place: sum of three parts, then × share of the group. Height above the sea and over the surroundings in mm for the full
   *  points; view: open water around. The surroundings are looked at on two rings */
  place: { max: 200, min: -60, height: [16 * M, 90], over: [6 * M, 110], view: 60, rings: [22 * M, 55 * M], share: { decor: 250, supply: 500, war: 500, dread: 500 } },
  /** Types without a bonus for the place */
  plain: ['wall', 'strongWall', 'gate', 'field'],
  /** Once a day: mean surroundings of the homes (points of satisfaction) that count as spacious or as a slum, from this many homes on */
  character: { homes: 5, spacious: 4, slum: -6 },
};

export const CONVERT = {
  /** Threshold of a town for which the land gives none; the town of a god also resists with its own impress (permille) */
  threshold: 6000, own: 1100,
  /** Distance: from here on, per 10 m, permille */
  from: 300 * M, perStep: 5, step: 10 * M,
  /** A refused group makes the others proud, permille */
  refusal: 50,
  /** People leave this often; share × impress ÷ threshold, at least `least` people, at most `most` (permille) */
  every: DAY / 2, share: 100, least: 5, most: 250,
  /** Spared by the creature of the god: so many of them at most come along on top, and never more than the group has people without them */
  spared: 12,
  /** What a group takes along of the stores of its town: permille of its fair share */
  goods: 1000,
  /** So few people leave all together (R4) */
  rest: 10,
  /** Once no civilians are left, one platoon of the town gives up this often and leaves as a group */
  giveUp: DAY / 8,
  /** Impress of every town of the god besides the best one, permille (R6) */
  further: 500,
  /** Threshold and garrison of a town whose god is a friend or vassal, permille (R7) */
  allied: 500,
  /** Groups are looked after once in this many ticks */
  look: 10,
  /** Accepted within this time after its arrival counts as fast */
  fast: 600,
  /** Waiting is hard: after `patience` one of them dies every `dying` ticks (the refused begin at once) */
  patience: DAY / 4, dying: DAY / 8,
  /** Distance to the border and to the flag */
  before: 4 * M, near: 6 * M, away: 40 * M, inside: 25 * M,
};

/** Favour and fear of a foreign town (rule R3 of docs/KAMPAGNE.md), permille 0 … 1000 each; the larger one lowers the threshold */
export const FEELING = {
  /** Permille off the threshold at 1000: favour, fear (an evil name impresses nobody, so fear has to do more); loss per day; most that is gained in a day */
  most: 400, mostFear: 550, fadePerDay: 50, perDay: 300,
  /** Works up to this distance from the centre */
  r: 90 * M,
  /** Favour: so much food carried in (into stores within reach), so many healed (each counts once in `again` ticks), a fire put out */
  food: { per: 300, n: 30 }, healed: { per: 5, n: 20, again: 1200 }, fireOut: 100,
  /** Shows and deeds of the creature: a dance; else its astonishment × show ÷ 100, a good deed without a show counts `help` */
  dance: 20, show: 250, help: 12,
  /** Fear: a rock that strikes this close to the centre, a building harmed (each counts once in `again` ticks) */
  rock: { r: 15 * M, n: 20 }, damaged: 30, again: 300,
  /** Somebody carried off this far, somebody killed, a creature in the role of a soldier there, once in `every` ticks */
  taken: { way: 30 * M, n: 50 }, killed: 20, soldier: { n: 20, every: 300 },
};
