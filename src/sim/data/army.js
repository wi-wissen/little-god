// Balance of armies (docs/SPIELREGELN.md, section 10). Lengths in mm, times in ticks, shares in permille.

import { DAY, M } from '../fixed.js';

/**
 * from: house that musters them, cost: per soldier or engine, damage per blow every so many ticks, speed in mm per tick,
 * sight: foes this close to the flag are met while it stands, halt: while it is on the way, stand: distance kept to what is attacked
 */
export const ARMS = {
  sword: { from: 'armoury', cost: { wood: 0, ore: 20 }, hp: 100, damage: 12, every: 10, range: 1500, speed: 300, sight: 40 * M, halt: 20 * M, stand: 3 * M },
  bow: { from: 'archery', cost: { wood: 0, ore: 25 }, hp: 60, damage: 20, every: 20, range: 30 * M, speed: 300, sight: 40 * M, halt: 32 * M, stand: 22 * M },
  /** hp and damage of the engine; its crew are ordinary people. build: work until it stands, one unit per man and tick */
  catapult: { from: 'siegeworks', cost: { wood: 1000, ore: 500 }, hp: 600, damage: 300, every: 50, range: 70 * M, speed: 120, sight: 70 * M, halt: 0, stand: 60 * M, crew: 10, build: 6000 },
};
/** What archers and crews do hand to hand */
export const KNIFE = { damage: 4, every: 10, range: 1500 };

export const ARMY = {
  size: [5, 100],
  /** Platoons at a time per house; engines under construction per siege works: 1 */
  perHouse: 5,
  /** Free people called per second, and their pace on the way to the flag */
  draft: 10, hurry: 200, arrived: 6 * M,
  /** Damage and life per level */
  perLevel: 80, levels: 10,
  /** Experience for the next level: level × next. A slain equal gives level × kill ÷ size of the platoon; foes this many levels below give nothing */
  next: 1000, kill: 1000, weak: 3, leastSize: 5, town: 1500, creature: 15000, house: 300,
  /** Platoons look around once in this many ticks */
  think: 5,
  /** After an order to go they ignore the enemy for a moment, so that a fight can be left */
  leave: 80,
  /** Soldiers this much farther away than the sight of the platoon are not pursued */
  pursue: 10 * M,
  /** In a fight they go for enemies this close to themselves, wherever the flag is; at most so many against one */
  beyond: 30 * M, around: 10, shooters: 10,
  /** Formation: distance of files and ranks, most files; the flag waits for men that are on average farther away than this */
  file: 1200, rank: 1300, files: 20, straggle: 7 * M, catchUp: 1300,
  /** Ways: walls are approached from this far, stop before a closed gate, try again after … */
  before: 140 * M, gate: 4 * M, again: 300,
  /** Searches of single soldiers per look around */
  searches: 2,
  /** Food per day compared with other people, rest gained per tick, food that a meal brings */
  eats: 2, rest: 2, meal: 5,
  /** Troops of a vassal go on fighting this long after the last order against one of his towns */
  feud: 600,
  /** Followers keep this distance to each other */
  beside: 16 * M,
  /** Damage of a sword blow on buildings, permille; walls and gates take none from foot soldiers */
  raze: 500,
  /** An engine without a target takes a wall before a house that is less than this much closer */
  wallsFirst: 70 * M,
  /** People around a fight run away: distance, every … ticks */
  scare: 10 * M, scareEvery: 20,
};

/** fireFrom: level from which arrows and the stones of engines burn. Arrows: chance to hit in permille (close, loss up to the full range, moving target, target behind battlements) */
export const ARROW = { hit: 1000, far: 300, moving: 100, cover: 450, fireFrom: 5, fire: 40, fireHouse: 120, fireStone: 500 };

/** Stones of the engines: size of the rock, flight in ticks (least, mm per tick), spread in permille of the distance, blast on people */
export const STONE = { size: 400, least: 22, pace: 1500, spread: 25, r: 2500, blast: 35, creature: 300, engine: 250, near: 5 * M };

/** On walls: men per piece, more range for archers, distance at which they climb, damage when the wall falls */
export const WALLTOP = { men: 10, range: 10 * M, climb: 4 * M, fall: 30 };

/** Courage 0 … 100: goal at level 0, per level; loss for the whole platoon slain; below `flee` they run */
export const COURAGE = {
  start: 70, base: 65, level: 3, loss: 90, creature: 15, monster: 25, hungry: 20, wall: 20,
  /** Outnumbered: points per own strength that the foe has more, at most */
  odds: 40, oddsMost: 45, r: 50 * M,
  flee: 20, way: 60 * M, least: 80, rally: 45, pace: 1100,
};

/** Fighting strength: 10 = a fresh swordsman of level 1. Creature: life ÷ creature */
export const STRENGTH = { man: 10, engine: 60, crew: 2, creature: 10 };

/** Security of a town in points of 100 (readings.js). ring: closed wall (whole = undamaged), open: at most without one, metres of wall
 *  that give half of it; gate: there is a gate in the ring; men: at most, share: soldiers per 1000 inhabitants that give half of it;
 *  garrison: weight of soldiers on the walls (permille), near: other platoons this close to the centre count */
export const SECURITY = { ring: 40, open: 15, metres: 200, gate: 10, men: 50, share: 150, garrison: 1500, near: 70 * M };

/** Conquest: `all` = middle × impress of the town ÷ (force × strength), within limits; near: platoons at the centre, r: defenders */
export const SIEGE = { middle: 300, least: 150, most: 1200, force: 15, near: 22 * M, r: 32 * M, back: 300 };
/** People of a conquered town are unhappy: points at the beginning, fading over this time */
export const GRIEF = { points: 40, ticks: 2 * DAY };

/** Towns are warned when a hostile platoon will be there within `ahead` ticks; not again for `quiet` ticks */
export const WARN = { every: 10, ahead: 620, quiet: 1800, near: 60 * M, edge: 45 * M, men: 3 };
