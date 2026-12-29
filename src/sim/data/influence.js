// Balance of influence (docs/SPIELREGELN.md, sections 2 and 3). Radius of the centre: CENTRE_INFLUENCE, of buildings: BUILDINGS.influence.

import { M } from '../fixed.js';

export const INFLUENCE = {
  /** People are counted for the border once in this many ticks */
  every: 10,
  /** The hand still works outside: ticks, and more ticks per worshipper (3 s, +1 s per 10) */
  reach: 30, reachPerWorshipper: 1,
  /** Distance of the points of an outline */
  outline: 4 * M,
};

/** Walls drawn as a line */
export const WALL = {
  piece: 10 * M, minLength: 5 * M, maxLength: 120 * M,
  /** Pieces reach into each other so that no gap stays open between them */
  lap: 600,
  /** Steepest ground, permille (35°) */
  maxSlope: 700,
  /** Two pieces of walls closer than this with nearly the same direction (1/4096 turn) are the same place */
  same: 5 * M, sameTurn: 256,
  /** A gate set down this close to a piece of an own wall takes its place */
  gateSnap: 4 * M,
  /** Buildings closer than this get the test whether their doors stay free */
  doors: 15 * M,
};
