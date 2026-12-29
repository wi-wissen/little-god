// Goods, toys, flags, building site, spells, boats and small animals. See README.md for the contract.
// variant: pile_* 0–4 from small to huge · flag_role 0–4 free, gather, build, entertain, fight · scaffold 0–3 for 6, 10, 16, 26 m · rubble 0–2 · relic_table 0–3 peoples who joined · relic_snowball 0–3 sizes · relic_boundary 0–2 bare, cap, sign.
// relic_*: story pieces for the hand. relic_plan_b fits to relic_plan_a when it stands 1.9 m further along +z.
// Boats and the jetty have the water line on y = 0. Scrolls and orbs stand on y = 0 and are meant to float.

import * as animals from './props/animals.js';
import * as boats from './props/boats.js';
import * as goods from './props/goods.js';
import * as homecoming from './props/homecoming.js';
import * as journey from './props/journey.js';
import * as orbs from './props/orbs.js';
import * as relics from './props/relics.js';
import * as signs from './props/signs.js';
import * as site from './props/site.js';
import * as supper from './props/supper.js';
import * as strait from './props/strait.js';
import * as toys from './props/toys.js';
import * as trifles from './props/trifles.js';
import * as yard from './props/yard.js';

const { hidingBush, ROOF, SWING, ...ONLY } = trifles;
/** @type {Record<string, (variant?: number) => any>} */
export const TYPES = { ...goods, ...toys, ...signs, ...site, ...orbs, ...yard, ...boats, ...animals, ...relics, ...ONLY, ...homecoming, ...journey, ...strait, ...supper };
const cache = new Map();

/** Take over a prop that a worker has made (render/extras.js), unless it is there already. */
export function give(type, variant, model) { const key = `${type}|${variant}`; if (!cache.has(key)) cache.set(key, model); }

/** @param {string} type @param {number} [variant] */
export function prop(type, variant = 0) {
  const key = `${type}|${variant}`;
  if (!cache.has(key)) cache.set(key, TYPES[type](variant));
  return cache.get(key);
}
