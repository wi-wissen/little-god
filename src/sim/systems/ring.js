// Closed rings of walls and gates (docs/SPIELREGELN.md, sections 5 and 7). Only caches, nothing is saved.

import { BUILDINGS } from '../data/buildings.js';
import { M, idiv } from '../fixed.js';
import { N, cellAt } from '../navgrid.js';
import { isDone } from '../town.js';
import { edgeDist } from '../work/shape.js';

export const isWall = (b) => !!BUILDINGS[b.type].line || b.type === 'gate';
const middle = (k) => k * M + idiv(M, 2);

/** The ground that walls and gates enclose around a centre: a mark per cell of the map. Null: there is a way out. */
function flood(shut, c) {
  const from = cellAt(c.x, c.z), seen = new Uint8Array(N * N), todo = [from];
  seen[from] = 1;
  while (todo.length) {
    const k = /** @type {number} */ (todo.pop()), i = k % N, j = Math.trunc(k / N);
    if (i === 0 || j === 0 || i === N - 1 || j === N - 1) return null;
    for (const o of [k + 1, k - 1, k + N, k - N]) if (!shut[o] && !seen[o]) { seen[o] = 1; todo.push(o); }
  }
  return seen;
}
/** Enclosed ground around the first centre that has a ring, or null. */
function enclosed(walls, centres) {
  const shut = new Uint8Array(N * N);
  for (const b of walls) {
    const r = idiv(b.w + b.d, 2) + M;
    for (let z = b.z - r; z <= b.z + r; z += M) for (let x = b.x - r; x <= b.x + r; x += M) { const k = cellAt(x, z); if (k && edgeDist(b, middle(k % N), middle(Math.trunc(k / N))) <= 300) shut[k] = 1; }
  }
  for (const c of centres) { const inside = flood(shut, c); if (inside) return inside; }
  return null;
}
/** Asked again only after the walls have changed. @param {number|string} who key of the asker @returns {Uint8Array|null} */
function ringOf(sim, who, walls, centres) {
  if (walls.length < 8) return null;
  const sig = [...walls, ...centres].map((b) => b.id).join(), c = (sim.cache.rings ??= {});
  if (c[who]?.sig !== sig) c[who] = { sig, inside: enclosed(walls, centres) };
  return c[who].inside;
}
export const hasRing = (sim, who, walls, centres) => !!ringOf(sim, who, walls, centres);

/** All that stands of the walls of a god and the centre of one of his towns; nobody's towns stand alone. */
function around(sim, town) {
  const own = new Set([...sim.all('town')].filter((t) => t.god === town.god && (t.god >= 0 || t === town)).map((t) => t.id));
  const all = sim.list('building').filter((b) => own.has(b.town) && isDone(b) && isWall(b)), centre = sim.list('building').filter((b) => b.town === town.id && b.type === 'centre');
  return { all, inside: ringOf(sim, `town${town.id}`, all, centre) };
}
/** The walls and gates around a town: { walls: its own pieces, ring: do they and those of its god enclose the centre } */
export function wallsOf(sim, town) {
  const { all, inside } = around(sim, town);
  return { walls: all.filter((b) => b.town === town.id), ring: !!inside };
}
/** Does a closed ring hold everything the town has built? Gates in it do no harm. @param {any[]} own its finished buildings */
export function sheltered(sim, town, own) {
  if (!own.some(isWall)) return false;
  const { inside } = around(sim, town);
  return !!inside && own.every((b) => isWall(b) || inside[cellAt(b.x, b.z)] === 1);
}
