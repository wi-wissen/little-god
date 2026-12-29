// What the weather does to growth, pace, arrows, sight and fire. How it comes and goes: systems/weather.js. Balance: data/weather.js.

import { WEATHER as W, WET } from './data/weather.js';
import { idiv } from './fixed.js';

/** 1000 + what a table of data/weather.js says for now, in permille */
function factor(sim, table) { const w = sim.sys.weather, k = w ? table[w.kind] : 0; return k ? 1000 + idiv(k * w.strength, 1000) : 1000; }
/** Growth of fields and of trees */
export const growthOf = (sim) => factor(sim, W.growth);
export const treeGrowthOf = (sim) => factor(sim, W.trees);
/** Pace of platoons and of everybody else on foot */
export const marchOf = (sim) => factor(sim, W.march);
export const walkOf = (sim) => factor(sim, W.walk);
/** Chance of an arrow to hit; how far soldiers see */
export const arrowsOf = (sim) => factor(sim, W.arrows);
export const sightOf = (sim) => factor(sim, W.sight);
/** How much rain falls, 0 … 1000 */
export const rainOf = (sim) => { const w = sim.sys.weather; return w && WET[w.kind] ? w.strength : 0; };
