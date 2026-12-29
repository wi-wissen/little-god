// What a town of the editor consists of: [type, x, z, angle, more?] seen from its centre, metres and 1/4096 turns. Every building keeps
// so much distance from the centre (13 × 13 m, never turned) that the whole plan can be turned around it.

import { M, rotate, wrap } from '../fixed.js';
import { BUILDINGS } from '../data/buildings.js';

export const SIZES = ['small', 'medium', 'large'];
const ALTAR = ['altar', 19, -6, 3072], own = (w, d) => ({ w: w * M, d: d * M });

/** role: own town and those of rivals | neutral village → size → plan, people, stock, threshold (prosperity that wins a village over) */
export const PLANS = {
  god: {
    small: { people: 14, stock: [1500, 1500, 200], buildings: [ALTAR, ['villa', -24, 8, 1024], ['villa', -24, -6, 1024], ['field', 12, 34, 2048, own(20, 14)]] },
    medium: { people: 24, stock: [2500, 3000, 500], buildings: [ALTAR, ['villa', -24, 8, 1024], ['villa', -24, -6, 1024], ['villa', -12, -24], ['villa', 12, -26], ['field', 12, 34, 2048, own(20, 14)], ['field', -12, 34, 2048, own(20, 14)]] },
    large: {
      people: 40, stock: [4500, 5000, 1200],
      buildings: [ALTAR, ['villa', -24, 8, 1024], ['villa', -24, -6, 1024], ['villa', -12, -24], ['villa', 12, -26], ['villa', 35, 8, 3072], ['villa', 35, -10, 3072], ['storehouse', -40, 2, 1024], ['field', 12, 34, 2048, own(20, 14)], ['field', -12, 34, 2048, own(20, 14)], ['field', 34, 32, 2048, own(18, 14)]],
    },
  },
  village: {
    small: { people: 8, threshold: 2600, stock: [500, 300, 0], buildings: [['hut', 1, -18], ['hut', 17, -7, 3072], ['field', 8, 28, 2048, own(18, 12)]] },
    medium: { people: 14, threshold: 4400, stock: [900, 500, 100], buildings: [['house', -18, 7, 1024], ['house', -18, -7, 1024], ['hut', 17, 6, 3072], ['field', 6, 27, 2048, own(18, 12)]] },
    large: {
      people: 24, threshold: 7000, stock: [1500, 900, 200],
      buildings: [['house', -18, 7, 1024], ['house', -18, -7, 1024], ['house', 18, 8, 3072], ['house', 18, -6, 3072], ['house', 1, -20], ['storehouse', -22, 24, 1024], ['field', 4, 28, 2048, own(18, 12)], ['field', 25, 28, 2048, own(18, 12)]],
    },
  },
};

export const planOf = (town) => PLANS[town.god < 0 ? 'village' : 'god'][town.size];
/** Half metres are exact in every number format, so a script can hand them over without a rest. */
const half = (v) => Math.round(v / 500) * 500 + 0;

/**
 * The buildings of a town as they are turned: [{ type, x, z, rot, w, d }], x and z in mm from the centre; the centre itself is not in it.
 * more (fifth in a row): own width and depth, storeys, ripe (permille), tag for the story.
 * @param {{ god: number, size: string, rot?: number, buildings?: any[] }} town buildings: a plan of its own, in the same form
 */
export function buildingsIn(town) {
  return (town.buildings ?? planOf(town).buildings).map(([type, x, z, rot = 0, more]) => {
    const p = rotate(Math.round(x * M), Math.round(z * M), town.rot ?? 0);
    return { type, x: half(p.x), z: half(p.z), rot: wrap(rot + (town.rot ?? 0)), w: more?.w ?? BUILDINGS[type].w, d: more?.d ?? BUILDINGS[type].d, own: more?.w !== undefined, ...(more?.storeys ? { storeys: more.storeys } : {}), ...(more?.ripe !== undefined ? { ripe: more.ripe } : {}), ...(more?.tag ? { tag: more.tag } : {}) };
  });
}
/** Something seen from the centre of a town → its place in the world (mm) */
export function placeIn(town, x, z) { const p = rotate(x, z, town.rot ?? 0); return { x: town.x + p.x, z: town.z + p.z }; }
/** Walls of a town where they stand: [{ type, points, gate? }] */
export const wallsIn = (town) => (town.walls ?? []).map(({ type, points, gate }) => ({ type, points: points.map(([x, z]) => { const p = placeIn(town, x, z); return [p.x, p.z]; }), ...(gate ? { gate: placeIn(town, ...gate) } : {}) }));
/** The same in the world, with the centre at the beginning: footprints for checks and for making room */
export const footprints = (town) => [{ type: 'centre', x: town.x, z: town.z, rot: 0, w: BUILDINGS.centre.w, d: BUILDINGS.centre.d }, ...buildingsIn(town).map((b) => ({ ...b, x: town.x + b.x, z: town.z + b.z }))];
/** Radius (mm) of a town around its centre */
export const reachOf = (town) => footprints(town).reduce((r, b) => Math.max(r, Math.round(Math.sqrt((b.x - town.x) * (b.x - town.x) + (b.z - town.z) * (b.z - town.z)) + Math.max(b.w, b.d) / 2)), 0);
