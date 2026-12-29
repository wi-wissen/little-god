// What test players do for the side quests of the campaign: carry relics and rocks, send the creature, make rain. Commands only.

import { M, dist, idiv, isqrt, toward } from '../../src/sim/fixed.js';
import { inInfluence } from '../../src/sim/systems/influence.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { named } from '../../src/sim/systems/people.js';

const P = (p) => p.sim.def.places;
export const town = (p, name) => [...p.sim.all('town')].find((t) => t.name === name) ?? null;
/** Carry something to a place. @returns {boolean} */
export function carry(p, e, at) { if (!at || !p.grab(e)) return false; p.put(at.x, at.z); return true; }
export const carryRelic = (p, key, at) => carry(p, relicOf(p.sim, key), at);
export const carryNamed = (p, key, at) => carry(p, named(p.sim, key), at);
/** Rock within reach that does not lie at the goal already */
export const rock = (p, but, r = 8 * M, size = 0) => p.closest('rock', p.town.x, p.town.z, 220 * M, (e) => e.size >= size && !p.spares?.(e) && p.can('grab', { target: e.id }) && (!but || dist(e.x, e.z, but.x, but.z) > r));
/** A rock beside a place or down on it */
export const threaten = (p, at) => p.drop(rock(p, at), at.x, at.z);
/** The creature stays around a place. */
export function send(p, at, role = 'free') {
  const c = p.creature, l = c?.leash;
  if (!c) return;
  if (c.role !== role) { p.send('creatureRole', { role }); p.wait(2); }
  if (l && !l.target && dist(l.x, l.z, at.x, at.z) < 8 * M) return;
  for (const [x, z] of [[0, 0], [0, 6], [6, 0], [0, -6], [-6, 0]]) {
    const spot = { x: at.x + x * M, z: at.z + z * M };
    if (p.can('creatureLeash', spot)) { p.send('creatureLeash', spot); p.wait(2); return; }
  }
}
/** … and is called back whenever it strolls away. */
export function attend(p, at) {
  send(p, at);
  const c = p.creature, cmd = { x: at.x, z: at.z };
  if (c?.tantrum) { p.lesson(20, 12); return; }
  if (c && dist(c.x, c.z, at.x, at.z) > 12 * M && c.act !== 'go' && p.can('creatureGo', cmd)) { p.send('creatureGo', cmd); p.wait(2); }
}
/** Where somebody asks for help the hand may come over the border: the miracle is held above the place and let go. @returns {boolean} */
export function above(p, at, miracle = 'water') {
  if (!p.can('prepare', { miracle })) return false;
  const cmd = { x: at.x, y: p.sim.terrain.heightAt(at.x, at.z) + 5 * M, z: at.z, vx: 0, vy: 0, vz: 0, mode: 'pour' };
  p.wait(15); p.hand(at.x, at.z); p.send('prepare', { miracle }); p.wait(4);
  if (!p.can('miracle', cmd)) { p.send('shake'); p.wait(2); return false; }
  p.send('miracle', cmd); p.wait(20);
  return true;
}

/** Rain on a place; from the border on it flies there. @returns {boolean} */
export function rain(p, at, miracle = 'water') {
  if (!p.can('prepare', { miracle })) return false;
  const { sim, town: home } = p, all = dist(home.x, home.z, at.x, at.z);
  let d = 0;
  while (d + 2 * M < all && inInfluence(sim, p.god, toward(home, at, d + 2 * M).x, toward(home, at, d + 2 * M).z)) d += 2 * M;
  const from = toward(home, at, d), y = sim.terrain.heightAt(from.x, from.z) + 5 * M, far = all - d;
  const cmd = { x: from.x, y, z: from.z, vx: 0, vy: 0, vz: 0, mode: 'pour' };
  if (far > 2 * M) {
    // Flat enough for a flick, steep enough to get there
    const ticks = Math.max(12, isqrt(idiv(far * 2, 98)));
    Object.assign(cmd, { vx: idiv(at.x - from.x, ticks), vz: idiv(at.z - from.z, ticks), vy: idiv(sim.terrain.heightAt(at.x, at.z) - y, ticks) + 49 * ticks, mode: 'throw' });
    if (Math.hypot(cmd.vx, cmd.vy, cmd.vz) > 4000) return false;
  }
  p.hand(from.x, from.z);
  p.send('prepare', { miracle }); p.wait(2);
  if (!p.can('miracle', cmd)) { p.send('prepare', { miracle: '' }); p.wait(2); return false; }
  p.send('miracle', cmd); p.wait(5);
  return true;
}
/** Food for the store of a foreign town: from a pile, or poured out of the hand. */
export function feed(p, name) {
  const t = town(p, name), pile = t && p.closest('pile', p.town.x, p.town.z, 80 * M, (e) => e.res === 'food' && e.amount >= 200);
  return !!pile && carry(p, pile, { x: t.x, z: t.z + idiv(13 * M, 2) + M });
}
export { P as places };
