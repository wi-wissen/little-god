// Trees, rocks and piles: growth, seeding, and the helpers that place them.

import { isHidden } from '../data/trifles.js';
import { TURN, TRIG, clamp, dist2, icos, idiv, isin } from '../fixed.js';
import { SIZE } from '../terrain.js';
import { GROW_EVERY, NATURE as N } from '../data/nature.js';
import { edgeDist } from '../work/shape.js';
import { treeGrowthOf } from '../weather.js';

/** Visits between two seeding attempts of a grown tree. */
const SEED_VISITS = Math.round(N.seedEvery / GROW_EVERY);

const loose = (e) => e.heldBy !== undefined || !!e.fly;
/** Does the tree stand in the ground? */
export const isRooted = (t) => !t.uprooted && !loose(t);

/** Can a tree take root here? @param {number} [ignore] id of the tree itself */
export function treeFits(sim, x, z, spacing = N.treeSpacing, ignore = 0) {
  const t = sim.terrain;
  return t.inside(x, z) && t.heightAt(x, z) >= N.treeMinHeight && t.slopeAt(x, z) <= N.treeMaxSlope
    && !sim.nearest(x, z, spacing, 'tree', (e) => e.id !== ignore && isRooted(e)) && !sim.nearest(x, z, Math.min(spacing, N.rockSpacing), 'rock', (e) => !loose(e))
    && !sim.nearest(x, z, N.buildingReach, 'building', (b) => edgeDist(b, x, z) < N.buildingGap);
}

/** Species that belongs to a place. */
export function speciesAt(sim, x, z) {
  const t = sim.terrain, d = N.coastDistance;
  if (t.heightAt(x, z) >= N.pineHeight) return 'pine';
  if (!t.isWater(x + d, z) && !t.isWater(x - d, z) && !t.isWater(x, z + d) && !t.isWater(x, z - d)) return 'oak';
  return sim.rng.int(1000) < N.cypressShare ? 'cypress' : 'olive';
}

/** Plant without any check of the ground (see treeFits). @returns {import('../types.js').Tree} */
export function plantTree(sim, x, z, { species, size = 100 } = {}) {
  return sim.add({ kind: 'tree', x, z, rot: sim.rng.int(TURN), species: species ?? speciesAt(sim, x, z), size: clamp(size, 100, 1000) });
}

/** @returns {import('../types.js').Rock} */
export function plantRock(sim, x, z, { size } = {}) {
  const s = clamp(size ?? sim.rng.range(500, 1400), 400, 1600);
  return sim.add({ kind: 'rock', x, z, rot: sim.rng.int(TURN), size: s, ore: idiv(N.rockOre * s, 1000) });
}

/** Put a resource on the ground: fills the closest pile of its kind, the rest becomes a new pile. @returns {import('../types.js').Pile|null} */
export function addPile(sim, x, z, res, amount) {
  let pile = null;
  while (amount > 0) {
    pile = sim.nearest(x, z, N.pileMerge, 'pile', (p) => p.res === res && p.amount < N.pileMax && !p.kept && !loose(p)) ?? sim.add({ kind: 'pile', x, z, res, amount: 0 });
    const part = Math.min(amount, N.pileMax - pile.amount);
    pile.amount += part;
    amount -= part;
  }
  return pile;
}

/**
 * Scatter trees or rocks over a circle, denser in the middle. Places fewer when there is no room.
 * @param {{ x: number, z: number, r: number, count: number, kind?: 'tree'|'rock', species?: string|string[], size?: number[], spacing?: number,
 *   clearings?: { x: number, z: number, r: number }[] }} o size: [from, to]; without species the place decides
 */
export function scatter(sim, { x, z, r, count, kind = 'tree', species, size, spacing = N.treeSpacing, clearings = [] }) {
  const { rng, terrain } = sim, out = [], tree = kind === 'tree';
  for (let tries = count * 15; tries > 0 && out.length < count; tries--) {
    if (tree && sim.count('tree') >= N.maxTrees) break;
    const px = x + rng.range(-r, r), pz = z + rng.range(-r, r), d2 = dist2(px, pz, x, z);
    // The chance falls to 30 % at the rim, so groves fade out
    if (d2 > r * r || rng.int(1000) < idiv(d2 * 700, r * r)) continue;
    if (clearings.some((c) => dist2(px, pz, c.x, c.z) < c.r * c.r)) continue;
    if (tree) {
      if (!treeFits(sim, px, pz, spacing)) continue;
      out.push(plantTree(sim, px, pz, { species: Array.isArray(species) ? species[rng.int(species.length)] : species, size: rng.range(...(size ?? [450, 1000])) }));
    } else {
      if (!terrain.inside(px, pz) || terrain.heightAt(px, pz) < N.rockMinHeight || terrain.slopeAt(px, pz) > N.rockMaxSlope) continue;
      if (sim.nearest(px, pz, spacing, 'rock') || sim.nearest(px, pz, N.rockSpacing, 'tree')) continue;
      out.push(plantRock(sim, px, pz, { size: rng.range(...(size ?? [500, 1400])) }));
    }
  }
  return out;
}

/** One attempt to place a seedling near a tree. */
function seed(sim, tree) {
  if (sim.count('tree') >= N.maxTrees) return null;
  const a = sim.rng.int(TURN), d = sim.rng.range(N.treeSpacing, N.seedRadius);
  const x = clamp(tree.x + idiv(isin(a) * d, TRIG), 0, SIZE - 1), z = clamp(tree.z + idiv(icos(a) * d, TRIG), 0, SIZE - 1);
  return treeFits(sim, x, z) ? plantTree(sim, x, z, { species: tree.species }) : null;
}

/**
 * Water on trees: a burst of growth, and grown trees may seed. Call once per shower, or often with a small strength.
 * @param {number} [strength] permille of a full watering @returns {number} new seedlings
 */
export function waterTrees(sim, x, z, r, strength = 1000) {
  let seedlings = 0;
  for (const t of sim.near(x, z, r, 'tree')) {
    if (!isRooted(t)) continue;
    t.size = Math.min(1000, t.size + idiv(N.waterGrowth * strength, 1000));
    if (t.size === 1000 && sim.rng.int(1000) < idiv(N.waterSeedChance * strength, 1000) && seed(sim, t)) seedlings++;
  }
  return seedlings;
}

/** Root an uprooted tree where it lies; the caller makes sure that it is upright and at rest. @returns {boolean} */
export function replant(sim, tree) {
  if (!tree.uprooted || loose(tree) || !treeFits(sim, tree.x, tree.z, N.replantSpacing, tree.id)) return false;
  delete tree.uprooted;
  delete tree.y;
  return true;
}

export default {
  id: 'flora',
  /** Every tree has its turn once in GROW_EVERY ticks, spread by id. */
  tick(sim) {
    const turn = sim.tick % GROW_EVERY, visit = idiv(sim.tick, GROW_EVERY), ripe = [], list = sim.list('tree'), c = (sim.cache.flora ??= { list: null, turns: [] });
    if (c.list !== list) { c.list = list; c.turns = Array.from({ length: GROW_EVERY }, () => []); for (const t of list) c.turns[t.id % GROW_EVERY].push(t); }
    // Weather: some trees grow twice at their turn, or not at all
    const pace = treeGrowthOf(sim), luck = (t) => (visit * 611 + t.id * 181) % 1000;
    for (const t of c.turns[turn]) {
      if (!isRooted(t) || isHidden(t)) continue;
      if (t.size < 1000) t.size = Math.min(1000, t.size + (pace === 1000 ? 1 : idiv(pace + luck(t), 1000)));
      else if ((visit + t.id * 181) % SEED_VISITS === 0) ripe.push(t);
    }
    for (const t of ripe) if (!t.kept) seed(sim, t); // kept: a screen of the story, neither felled nor growing by itself
  },
};
