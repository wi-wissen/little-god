// When a town gives a sign (readings.js): what the displays show, nothing of the course of the game depends on it.

import { M } from '../fixed.js';

export const SIGNS = {
  /** Food is short below what everybody eats in this many days */
  foodDays: 1,
  /** Strangers in arms this close to the centre threaten a town; least: points for any of them; siege: points while the town is being taken; attacked: the sign of an attack from here on */
  threat: { r: 110 * M, least: 25, siege: 70, attacked: 25 },
  /** The news of a broken gate and of a lost town stay this long (ticks) */
  news: { gate: 900, taken: 3000 },
};
/** Signs of a town, the most urgent one first */
export const STATES = ['taken', 'gate', 'attacked', 'food', 'wood', 'ore', 'calm'];
