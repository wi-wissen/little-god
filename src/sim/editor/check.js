// What is wrong with a world? A list of { code, level, id, params, x, z }: errors keep it from being tried out, warnings do not.
// The texts are in i18n under editor.check.<code>.

import { M } from '../fixed.js';
import { reachable } from '../nav.js';
import { nearestCell, navGrid, midX, midZ, roomy } from '../navgrid.js';
import { SIZE } from '../terrain.js';
import { doorOf } from '../town.js';
import { overlaps } from '../work/shape.js';
import { footprints, reachOf } from './plans.js';
import { checkStory } from './storyCheck.js';

/** Nothing may lie closer to the edge of the land than this */
const EDGE = 4 * M;
/** A little water under a corner does not matter */
const DRY = 0;

/** Free ground close by, where somebody can stand */
function ground(sim, c, x, z) { const k = nearestCell(x, z, 14 * M, (o) => roomy(c, o)); return k ? { x: midX(k), z: midZ(k) } : null; }

/**
 * @param {any} world @param {any} sim the world built: createSim or Show
 * @param {{ ways?: boolean }} [o] ways: also look which places can be reached on foot (dearer)
 */
export function check(world, sim, { ways = true } = {}) {
  const out = [], add = (level, code, t, params = {}) => out.push({ level, code, id: t?.id ?? 0, params, x: t?.x ?? 0, z: t?.z ?? 0 }), { terrain } = sim;
  const towns = world.things.filter((t) => t.kind === 'town'), home = towns.find((t) => t.god === 0), inside = (x, z) => x >= EDGE && z >= EDGE && x < SIZE - EDGE && z < SIZE - EDGE, lost = new Set();
  const wet = (x, z) => terrain.heightAt(x, z) < DRY;
  if (!home) add('error', 'noHome', null);

  const named = new Map(), relics = new Set();
  for (const t of world.things) {
    if (t.name) { if (named.has(t.name)) add('error', 'twice', t, { name: t.name }); else named.set(t.name, t); }
    if (t.kind === 'relic') { if (relics.has(t.relic)) add('error', 'relicTwice', t, { relic: t.relic }); relics.add(t.relic); }
    const prints = t.kind === 'town' ? footprints(t) : [t];
    if (prints.some((b) => !inside(b.x, b.z))) { add('error', 'outside', t, { kind: t.kind, name: t.name ?? '' }); lost.add(t.id); }
    else if (t.kind === 'town') { if (prints.some((b) => wet(b.x, b.z))) { add('error', 'townWet', t, { name: t.name }); lost.add(t.id); } }
    else if (t.kind === 'relic' && wet(t.x, t.z)) { add('warn', 'relicWet', t, { relic: t.relic }); lost.add(t.id); }
    else if (t.kind === 'herd' && wet(t.x, t.z)) add('warn', 'herdWet', t);
  }
  const drowned = world.things.filter((t) => (t.kind === 'tree' || t.kind === 'rock') && !lost.has(t.id) && wet(t.x, t.z));
  if (drowned.length) add('warn', 'drowned', drowned[0], { n: drowned.length });

  for (let a = 0; a < towns.length; a++) for (let b = a + 1; b < towns.length; b++) {
    const s = towns[a], t = towns[b], far = reachOf(s) + reachOf(t);
    if (Math.abs(s.x - t.x) < far && Math.abs(s.z - t.z) < far && footprints(s).some((p) => footprints(t).some((q) => overlaps(p, q, M)))) add('error', 'overlap', t, { name: t.name, other: s.name });
  }

  if (ways && home && !lost.has(home.id)) {
    const c = navGrid(sim), door = doorOf({ ...footprints(home)[0] }), from = ground(sim, c, door.x, door.z);
    for (const t of world.things) {
      if (t === home || lost.has(t.id) || !['town', 'relic', 'place'].includes(t.kind)) continue;
      const goal = t.kind === 'town' ? doorOf(footprints(t)[0]) : t, to = wet(goal.x, goal.z) ? null : ground(sim, c, goal.x, goal.z);
      // A place in the sea is meant to be there
      if (t.kind === 'place' && !to) continue;
      if (!from || !to || !reachable(sim, from.x, from.z, to.x, to.z)) add('warn', 'unreachable', t, { kind: t.kind, name: t.name ?? '', relic: t.relic ?? '' });
    }
  }
  out.push(...checkStory(world));
  return out;
}
export const mayTry = (list) => !list.some((p) => p.level === 'error');
