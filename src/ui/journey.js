// The journey of the campaign (docs/KAMPAGNE.md, section 3): eight places in their order, also those that are still to come.

import { GOALS } from '../sim/data/goals.js';

export const JOURNEY = ['beach', 'cove', 'fjell', 'highfjell', 'blossom', 'lake', 'black', 'lindra'];
/** How a land was won: 'g', 'b' or 'n'. @param {number} alignment permille */
export const wayOf = (alignment) => (alignment >= GOALS.side ? 'g' : alignment <= -GOALS.side ? 'b' : 'n');
