// Building blocks of lands: the player's god, settlements, arrivals, the creature. Lengths of `buildings` in metres from the centre.

import { M, TRIG, dist2, icos, idiv, isin } from '../fixed.js';
import { walkable } from '../nav.js';
import { addGod } from '../gods.js';
import { addBuilding, addPerson, addTown } from '../town.js';
import { creatureFrom, godFrom } from '../systems/goals/carry.js';
import { addCreature, maxHp } from '../systems/creature.js';
import { BUILDINGS } from '../data/buildings.js';
import { CREATURE } from '../data/creature.js';
import { wallPieces } from '../systems/build.js';
import { edgeDist } from '../work/shape.js';

/** The god of the player with everything it brings along (options.from, see carryOver()). */
export const addPlayer = (sim) => addGod(sim, godFrom(sim.options?.from));

/**
 * A town with buildings: [[type, x, z, rot, more?], …].
 * @param {{ god: number, name: string, x: number, z: number, threshold?: number, village?: 1, altar?: boolean, stock?: any, people?: string, buildings?: any[] }} o
 */
export function addSettlement(sim, { buildings = [], ...o }) {
  const town = addTown(sim, o);
  // Fields of foreign towns, in case addTown() does not know them
  for (const k of ['threshold', 'village']) if (o[k] !== undefined) town[k] = o[k];
  for (const [type, x, z, rot = 0, more = {}] of buildings) addBuilding(sim, town, type, o.x + x * M, o.z + z * M, rot, more);
  return town;
}

/**
 * The own town at the start of a land: three villas, two fields, an altar, and people of working age.
 * @param {{ x: number, z: number }} at @param {{ n: number, stock: any }} o
 */
export function addHome(sim, at, { n, stock }) {
  const town = addSettlement(sim, {
    god: 0, name: 'home', x: at.x, z: at.z, stock,
    buildings: [['villa', -24, 8, 1024], ['villa', -24, -6, 1024], ['villa', -12, -24], ['field', 12, 34, 2048, { w: 20 * M, d: 14 * M }], ['field', -12, 34, 2048, { w: 20 * M, d: 14 * M }]],
  });
  inhabit(sim, town, n);
  return town;
}
/** People in front of the centre. */
export const inhabit = (sim, town, n) => ashore(sim, town, n, [{ x: town.x - 6 * M, z: town.z + 10 * M }, { x: town.x + 3 * M, z: town.z + 11 * M }]);

/** Finished walls along [x, z] points in mm that follow the ground; the piece closest to `gate` becomes a gate. */
export function addWall(sim, town, points, { type = 'wall', gate } = {}) {
  const out = [];
  for (let k = 1; k < points.length; k++) for (const p of wallPieces(type, ...points[k - 1], ...points[k])) out.push(p);
  const door = gate && out.reduce((a, b) => (dist2(b.x, b.z, gate.x, gate.z) < dist2(a.x, a.z, gate.x, gate.z) ? b : a));
  for (const p of out) {
    const t = p === door ? 'gate' : type, def = BUILDINGS[t];
    sim.add({ kind: 'building', type: t, town: town.id, ...p, d: def.d, h: def.h, hp: def.hp, variant: sim.rng.int(8) });
    for (const e of sim.near(p.x, p.z, p.w)) if ((e.kind === 'tree' || e.kind === 'rock') && edgeDist(p, e.x, e.z) < 2500) sim.remove(e);
  }
  sim.cache.buildingsChanged = (sim.cache.buildingsChanged ?? 0) + 1;
}

/**
 * A god played by the computer; tables call it by its name ('hromm'). rival: { mind, skill }, see systems/rival.js. A land lists what he is sure to do as data in
 * raids: [{ at: tick, every?: ticks, god, from: town name, to: place, arm, n, warn: ticks }], systems/rival.js carries it out.
 */
export const addRival = (sim, { name, people, mind, skill = 0, unlocked = [] }) => addGod(sim, { name, people, rival: { mind, skill }, unlocked });

/** People at several places, men and women in turn, young enough for the whole land. @param {number} [age] days, for children */
export function ashore(sim, town, n, spots, age) {
  for (let i = 0; i < n; i++) {
    const at = spots[i % spots.length], k = idiv(i, spots.length);
    addPerson(sim, town, at.x + (k % 3) * M, at.z - idiv(k, 3) * M, { sex: i % 2, days: age ?? 5 + sim.rng.int(6) });
  }
}

/** The creature: the one from the last land, or a new one (options.species, options.name). tied: it stays near its place until it is freed. */
export function addCompanion(sim, { x, z, tied = false, grow = 0 }) {
  const { species = 'lion', name = '', from } = sim.options ?? {}, old = from?.creature;
  const c = creatureFrom(sim, addCreature(sim, { god: 0, species: old?.species ?? species, name: old?.name ?? name, x, z, grow }), old);
  c.hp = maxHp(c);
  if (tied) c.leash = { target: 0, x, z, r: CREATURE.leashRadius };
  return c;
}

/** Open ground as close as possible to a place (mm): what is laid out for the hand must not lie in a house that was built there meanwhile, and as far as
 *  there is room not behind one either (the view begins from the south, +z). @returns {{ x: number, z: number }} */
export function openGround(sim, x, z) {
  const houses = sim.near(x, z, 80 * M, 'building').filter((o) => o.type !== 'field'), room = (a, b, gap) => houses.every((o) => edgeDist(o, a, b) >= gap);
  const open = (a, b) => walkable(sim, a, b) && room(a, b, 1500) && !sim.near(a, b, 1500, 'tree').length;
  const seen = (a, b) => open(a, b) && room(a, b, 2500) && room(a, b + 5 * M, 500) && room(a, b + 9 * M, 500);
  for (const [fits, reach] of [[seen, 40], [open, 40]]) for (let r = 0; r <= reach; r += 2) for (let i = 0; i < (r ? 16 : 1); i++) {
    const at = { x: x + idiv(icos(i * 256) * r * M, TRIG), z: z + idiv(isin(i * 256) * r * M, TRIG) };
    if (fits(at.x, at.z)) return at;
  }
  return { x, z };
}
