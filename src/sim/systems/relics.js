// Things of the story (rule R2 of docs/KAMPAGNE.md): { kind: 'relic', relic: key, home: [x, z], mass, stage?, roll?: on its way down a slope (trifles.js), on?: on whose head it lies, sail?, crew?, moored?, freight?, hail?, tow?: a boat on its course, who sits in it, not for the hand, what stands in it, they wave, who pulls it (trifles.js), keep?: home is where it was set down last (action keep), fell?: came down from a pile (trifles.js), sink?: tick at which
// the sea gives it back }. Nothing destroys them and the hand can lift them everywhere (hand.js); they fly like anything else.

import { RELIC } from '../data/hand.js';
import { clamp } from '../fixed.js';
import { stopFlight } from './physics.js';
import { float, follow, ride, rollOn } from './trifles.js';

/** Put a relic into the world; there is only one of each. @param {{ mass?: number, rot?: number, stage?: number }} [more] @returns {any} relic */
export function addRelic(sim, key, x, z, { mass = 100, ...more } = {}) {
  return relicOf(sim, key) ?? sim.add({ kind: 'relic', relic: key, x, z, rot: 0, home: [x, z], mass: clamp(mass, ...RELIC.mass), ...more });
}
/** @returns {any} the relic or null */
export function relicOf(sim, key) { for (const e of sim.all('relic')) if (e.relic === key) return e; return null; }

export default {
  id: 'relics',
  tick(sim) {
    if (!sim.count('relic')) return;
    for (const v of [...sim.events]) if (v.type === 'setDown' || v.type === 'rest') {
      const e = sim.get(v.id);
      if (e?.fell && v.type === 'setDown') delete e.fell;
      if (e?.keep && v.type === 'setDown' && !sim.terrain.isWater(e.x, e.z)) e.home = [e.x, e.z];
      if (e?.kind === 'relic' && !sim.terrain.isWater(e.x, e.z)) sim.emit('relicMoved', { relic: e.relic, id: e.id, god: v.god ?? -1, x: e.x, z: e.z });
    }
    for (const e of sim.all('relic')) {
      if (e.on) ride(sim, e);
      if (e.sail || e.crew || e.freight) float(sim, e);
      if (e.tow) follow(sim, e);
      if (e.roll) { if (e.heldBy !== undefined || e.fly) delete e.roll; else rollOn(sim, e); }
      if (e.sail || e.moored || e.heldBy !== undefined || e.fly || !sim.terrain.isWater(e.x, e.z) || (e.x === e.home[0] && e.z === e.home[1])) { delete e.sink; continue; }
      e.sink ??= sim.tick + RELIC.sea;
      if (sim.tick < e.sink) continue;
      delete e.sink;
      stopFlight(sim, e);
      sim.move(e, ...e.home);
      sim.emit('relicHome', { relic: e.relic, id: e.id, x: e.x, z: e.z });
    }
  },
};
