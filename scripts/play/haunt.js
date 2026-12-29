// Fear as a decent evil player spreads it: the creature shows itself in arms before a town, day after day (systems/convert.js, FEELING.soldier).

import { M, dist, dist2, idiv } from '../../src/sim/fixed.js';
import { hostile } from '../../src/sim/relations.js';
import { maxHp } from '../../src/sim/systems/creature.js';

/** As long as it is well and nobody threatens the own town. @param {import('./player.js').Player} p @param {any} town @returns {boolean} is it on this duty? */
export function haunt(p, town) {
  const { sim, creature: c } = p, home = p.town;
  if (!c || !town || !home || c.weak || c.act === 'faint' || c.act === 'duel' || c.hp * 10 < maxHp(c) * 6) return false;
  if ([...sim.all('platoon')].some((q) => q.god > 0 && hostile(sim, 0, q.god) && dist2(q.x, q.z, home.x, home.z) < 16900 * M * M)) return false;
  const d = Math.max(1, dist(home.x, home.z, town.x, town.z)), at = { x: town.x + idiv((home.x - town.x) * 78 * M, d), z: town.z + idiv((home.z - town.z) * 78 * M, d) };
  if (c.role !== 'fight') p.send('creatureRole', { role: 'fight' });
  if ((!c.leash || dist2(c.leash.x, c.leash.z, at.x, at.z) > 100 * M * M) && p.can('creatureLeash', at)) { p.send('creatureLeash', at); p.wait(1); }
  if (dist2(c.x, c.z, at.x, at.z) > 900 * M * M && c.act !== 'go' && p.can('creatureGo', at)) p.send('creatureGo', at);
  return true;
}
