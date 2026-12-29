// A world becomes a land like all others: its world.py is read by the script machine, the ground formed by hand is laid over the shapes,
// painted paths are laid out. Its id comes from the fingerprint of the document, so the same world is the same land on every computer.

import { SKIRMISH } from '../data/rival.js';
import { CLIMATE } from '../data/weather.js';
import { LANDS } from '../lands/index.js';
import { PAINT, climateOf, hashOf, writeWorld } from './world.js';
import { buildLand } from '../scripting/land.js';
import { forgetWords } from '../scripting/texts.js';
import { seatsOf } from '../lands/skirmish.js';
import { setStance } from '../relations.js';
import { layBeds } from '../roadbed.js';
import { rivalsIn, worldScript } from './script.js';

const PREFIX = 'own_', KEEP = 4;
/** Footsteps of a painted path: well trodden, it fades like every path that nobody uses */
const TRODDEN = 220;
/** The lands made last; older ones are forgotten, an editor makes many. */
const recent = [];
export const isOwn = (id) => id.startsWith(PREFIX);

/** Painted ground → what sim.sys.nav keeps: { roads: [first cell, length, …], trod: { 2 m cell: footsteps } } */
export function paths(paint) {
  const roads = [], trod = {};
  for (let k = 0; k < paint.length; k++) {
    if (paint[k] === 1) trod[Math.trunc(Math.trunc(k / PAINT) / 2) * (PAINT / 2) + Math.trunc((k % PAINT) / 2)] = TRODDEN;
    if (paint[k] === 2) { let n = 1; while ((k + n) % PAINT && paint[k + n] === 2) n++; roads.push(k, n); k += n - 1; }
  }
  return { roads, trod };
}

/** Several people in one world (options.seats as in free play, one for each god in order): who sits where, colours and sides. The peoples
 *  and creatures stay as the world has them. Without the option the player is god 0 and computers lead the others. */
function seat(sim) {
  const seats = seatsOf(sim.options)?.slice(0, sim.gods.length);
  if (!seats || seats.length < sim.gods.length) return;
  seats.forEach(({ kind, colour, team, mind, skill }, k) => { const g = Object.assign(sim.gods[k], { seat: kind, colour, team, stand: { mind, skill } }); if (kind === 'computer') g.rival = { mind, skill }; else delete g.rival; });
  seats.forEach((a, k) => seats.forEach((b, n) => { if (n > k && a.team === b.team) setStance(sim, k, n, 'friend'); }));
}

/** What a world made of one of our lands keeps of it: its deeds, its numbers, planned raids. In a world somebody has rebuilt a town or place
 *  they look for may be gone; then nothing happens, on every computer alike. */
export function heritage(from) {
  if (!from) return {};
  const { acts = {}, balance, more } = LANDS[from].script.spec, safe = {};
  for (const [name, act] of Object.entries(acts)) safe[name] = (...a) => { try { return act(...a); } catch (e) { if (!(e instanceof TypeError)) throw e; return undefined; } };
  return { acts: safe, balance, more };
}
/** Does the story decide itself when the land is won? */
const decides = (table) => table.some((r) => r.do?.some((d) => d.name === 'win'));

/** @returns {any} land as in lands/index.js, not registered; `seats` for a lobby: [{ human, people, mind, skill }] per god */
export function landOfWorld(world, grids, id = PREFIX + hashOf(writeWorld(world, grids))) {
  const land = buildLand({ id, world: worldScript(world), mission: world.story, ...heritage(world.from) }), fill = land.setup, heights = grids.heights.slice(), { roads, trod } = paths(grids.paint);
  // Against rivals the last god with a town wins, as in free play, unless the story has a goal of its own
  if (rivalsIn(world.things).length && !decides(land.table)) land.free = 1;
  land.homes = ['', ...rivalsIn(world.things).map((t) => t.name)];
  land.seats = world.things.filter((t) => t.kind === 'town' && t.god === 0).concat(rivalsIn(world.things)).map((t) => ({ human: t.god === 0 || !!t.seat, people: t.people, ...(t.god ? { mind: t.mind, skill: t.skill } : {}) }));
  land.setup = (sim) => {
    sim.terrain.heights.set(heights);
    sim.terrain.version++;
    fill(sim);
    if (land.free) for (const g of sim.gods) g.tribute = Math.max(g.tribute, SKIRMISH.tribute);
    seat(sim);
    layBeds(sim.terrain, roads, sim.all('building'));
    Object.assign(sim.sys.nav, { roads: [...roads], trod: { ...trod } });
  };
  return land;
}

/** Make a world known to the simulation: new Sim({ land: registerWorld(…), seed: world.seed }). @returns {string} id of the land */
export function registerWorld(world, grids) {
  const land = landOfWorld(world, grids), { id } = land, old = recent.indexOf(id);
  if (old >= 0) recent.splice(old, 1);
  recent.push(id);
  while (recent.length > KEEP) { const gone = recent.shift(); forgetWords(gone); delete LANDS[gone]; delete CLIMATE[gone]; }
  LANDS[id] = land; CLIMATE[id] = climateOf(world);
  return id;
}
