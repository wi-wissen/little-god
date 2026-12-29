// All lands by id. A land: { id, terrain: { seed, shapes }, setup?(sim) }, in JavaScript or out of two Python scripts (scripting/land.js).

import empty from './empty.js';
import beach from './beach/index.js';
import blossom from './blossom/index.js';
import cove from './cove/index.js';
import fjell from './fjell/index.js';
import highfjell from './highfjell/index.js';
import lake from './lake/index.js';
import black from './black/index.js';
import lindra from './lindra/index.js';
import skirmish from './skirmish.js';
import village from './village.js';
import arena from './arena.js';
import city from './city.js';
import { loadMachine } from '../scripting/machine.js';

// The machine is a download of its own. The game fetches it before the first world is made (App.vue, saves.js, main.js for the editor), since
// worlds are made without waiting (new Sim). Tests and tools in Node have nobody who does that: there it comes along right away.
if (!import.meta.env || import.meta.env.MODE === 'test') await loadMachine();

export const LANDS = Object.fromEntries([empty, beach, cove, fjell, highfjell, blossom, lake, black, lindra, skirmish, village, arena, city].map((l) => [l.id, l]));
/** The campaign, land after land. */
export const LAND_ORDER = ['beach', 'cove', 'fjell', 'highfjell', 'blossom', 'lake', 'black', 'lindra'];
export const landOf = (id) => { const l = LANDS[id]; if (!l) throw new Error(`Unknown land ${id}`); return l; };
