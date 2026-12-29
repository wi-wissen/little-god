// Good places for the first house of land 1: two that the simulation would take now, close to the square, free of trees and things. Only looks.

import { BUILDINGS } from '../sim/data/buildings.js';
import { M } from '../sim/fixed.js';
import { checkPlace } from '../sim/systems/build.js';
import { townOf } from '../sim/town.js';

/** Metres from the middle of the town: first, last, step; directions looked at */
const RING = [25, 55, 3], WAYS = 24;
/** Metres kept free around the outline, and between two of them */
const FREE = 2, APART = 9;

/** @param {any} sim @param {number} god @param {string} type @param {{ x: number, z: number }} [eye] middle of the picture (mm): the closest places to it are taken, so that they are seen
 *  @param {number} [n] @returns {{ x: number, z: number, w: number, d: number, rot: number }[]} mm, the door looks towards the square */
export function goodSpots(sim, god, type, eye, n = 2) {
  const town = townOf(sim, god), { w, d } = BUILDINGS[type], out = [], wide = Math.max(w, d);
  if (!town) return out;
  const all = [], from = eye ?? town;
  for (let r = RING[0]; r <= RING[1]; r += RING[2]) for (let i = 0; i < WAYS; i++) {
    const a = (i / WAYS) * Math.PI * 2, x = Math.round(town.x + Math.sin(a) * r * M), z = Math.round(town.z + Math.cos(a) * r * M), rot = Math.round(((a + Math.PI) * 2048) / Math.PI) % 4096;
    all.push({ x, z, w, d, rot, far: Math.hypot(x - from.x, z - from.z) });
  }
  for (const { far: _, ...s } of all.sort((a, b) => a.far - b.far)) {
    const { x, z, rot } = s;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < wide + APART * M) || checkPlace(sim, god, type, x, z, rot)) continue;
    if (['tree', 'relic', 'pile', 'rock'].some((k) => sim.near(x, z, Math.round(wide * 0.6) + FREE * M, k).length)) continue;
    out.push(s);
    if (out.length === n) break;
  }
  return out;
}

/** Is the player being asked for this building, and has not begun it? @param {any} engine @param {string} type */
export function asksFor({ sim, god, hud }, type) {
  if (type !== 'villa' || sim.land !== 'beach' || !hud?.quests?.some((q) => q.id === 't3' && !q.done)) return false;
  const town = townOf(sim, god);
  return !!town && ![...sim.all('building')].some((b) => b.town === town.id && b.type === type && b.site);
}
