// Conditions, deeds and rows for tests, with the functions of systems/goals/tree.js: is(ask('people', 'town'), '>=', 30).
import { UNIT, compare, num } from '../../src/sim/systems/goals/tree.js';

export { after, all, any, around, calc, chain, deed, event, lasting, more, not, num, plan, row, sum, value as ask } from '../../src/sim/systems/goals/tree.js';
const side = (v) => (typeof v === 'number' ? num(v) : v);
/** The sides in the order they are written */
export const is = (a, op, b) => compare(op, side(a), side(b));
/** Seconds and minutes in ticks */
export const s = (n) => n * UNIT.s, m = (n) => n * UNIT.m;
