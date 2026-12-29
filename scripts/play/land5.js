// Plays land 5 to the end with commands only. node scripts/play/land5.js [evil] [seed] [minutes]

import { ALONG } from './along.js';
import { M, dist } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { menOf } from '../../src/sim/systems/army.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { haunt } from './haunt.js';
import { Player } from './player.js';
import { Regent, run, townOf } from './regent.js';

/** What somebody brings along after four lands */
export const FROM5 = {
  good: { land: 'highfjell', tribute: 130000, unlocked: ['well', 'meadow', 'nursery', 'temple', 'cottage', 'baths', 'retirement'], alignment: 500, flags: { friend: 1 }, creature: ALONG.good[5] },
  evil: { land: 'highfjell', tribute: 130000, unlocked: ['well', 'temple', 'armoury', 'tavern', 'cottage'], alignment: -500, flags: { vassal: 1 }, creature: ALONG.evil[5] },
};

const busy = (c) => !c || c.fight || c.act === 'faint' || c.order;
/** A rock or tree that the hand can lift now */
const lift = (p, kind, fits = () => true) => p.closest(kind, p.town.x, p.town.z, 260 * M, (e) => p.can('grab', { target: e.id }) && fits(e));

/** Order the creature to dance for whoever is next to a place */
function dance(p, c, at, r = 11) {
  if (dist(c.x, c.z, at.x, at.z) > r * M) { if (c.act !== 'go' && p.can('creatureGo', at)) p.send('creatureGo', { x: at.x + 5 * M, z: at.z + 5 * M }); return; }
  const someone = p.closest('person', at.x, at.z, (r + 3) * M);
  if (someone && p.can('creatureUse', { target: someone.id, deed: 'dance' })) p.send('creatureUse', { target: someone.id, deed: 'dance' });
}
/** One step towards a quest; called again as long as it is open. */
export const HOW5 = {
  q1(p, r) {
    const { Pback } = p.sim.def.places, there = p.things('tree', Pback.x, Pback.z, 22 * M);
    if (!p.evil) { const k = there.length, t = lift(p, 'tree', (e) => dist(e.x, e.z, Pback.x, Pback.z) > 40 * M); r.drop(t, Pback.x + ((k * 5) % 15 - 7) * M, Pback.z + ((k * 7) % 17 - 8) * M, 3); return; }
    // One touch turns the arrow round; then the tour only has to walk
    const a = relicOf(p.sim, 'arrow'); if (a && !a.stage) r.carry(a, a.x + 2 * M, a.z);
  },
  q2(p) {
    const { Pstage } = p.sim.def.places, c = p.creature; if (busy(c) || c.act === 'dance') return;
    dance(p, c, p.evil ? { x: p.town.x, z: p.town.z } : Pstage, p.evil ? 18 : 11);
  },
  q3(p, r) {
    const m = relicOf(p.sim, 'mirror'), { Pshrine } = p.sim.def.places, to = p.evil ? p.wall(p.buildings('altar')[0]) : Pshrine;
    if (m && dist(m.x, m.z, to.x, to.z) > 9 * M) r.carry(m, to.x, to.z);
  },
  q4(p) {
    const { Pspit } = p.sim.def.places, c = p.creature;
    if (p.evil || busy(c)) return; // there is nothing to gain here for somebody who only thinks of himself
    if (c.role !== 'entertain') p.send('creatureRole', { role: 'entertain' });
    if (dist(c.x, c.z, Pspit.x, Pspit.z) > 10 * M && c.act !== 'go') if (c.tantrum) p.lesson(20, 12); else if (p.can('creatureGo', Pspit)) p.send('creatureGo', { x: Pspit.x, z: Pspit.z });
  },
  q5(p, r) {
    if (!p.evil) return;
    const { Pdraw, Plots } = p.sim.def.places, a = relicOf(p.sim, 'lots1'), b = relicOf(p.sim, 'lots2'); if (!a || !b) return;
    if (dist(a.x, a.z, Pdraw.x, Pdraw.z) <= 3 * M) r.carry(a, Plots.x - 8 * M, Plots.z + 8 * M); else if (dist(b.x, b.z, Pdraw.x, Pdraw.z) > 3 * M) r.carry(b, Pdraw.x, Pdraw.z);
  },
};

/** Silkhaven by force from minute 50 on */
function war(p, r) {
  const silk = townOf(p.sim, 'silk'), min = p.sim.tick / 600;
  if (!silk || silk.god === 0 || min < 30) return;
  // The creature shows itself before the town: fear counts most while many are still there
  if (p.evil && min > 55 && !p.quests().some((q) => /^q/.test(q.id))) haunt(p, silk);
  // Follow the same route as the walkthrough while recruits are still gathering at home.
  if (p.evil && p.sim.tick >= (p.nextScare ?? 0)) {
    p.nextScare = p.sim.tick + 450;
    const rock = p.closest('rock', silk.x, silk.z, 420 * M, (e) => !e.named && p.can('grab', { target: e.id }));
    p.side = -(p.side ?? 9 * M);
    if (rock) p.drop(rock, silk.x + p.side, silk.z);
  }
  r.keep = 1600;
  if (!p.buildings('armoury').length) { r.put('armoury'); return; }
  const troops = r.platoons('sword'), men = troops.reduce((n, q) => n + menOf(p.sim, q).length, 0), n = Math.min(100, Math.trunc(p.numbers().adults * 2 / 3));
  if (min > 50 && troops.length < 2 && n >= 50) { const spot = p.clearing(8 * M); if (spot) r.muster('sword', n, spot.x, spot.z); }
  for (const q of troops) if (men > 40 && q.order !== 'conquer') r.order(q, silk);
}

export function playLand5({ evil = false, seed = 1, limit = 104 * 600, from = FROM5[evil ? 'evil' : 'good'], fight = evil, onStep } = {}) {
  const p = new Player(new Sim({ land: 'blossom', seed, options: { story: 1, from } }), { evil, limit, onStep });
  const r = new Regent(p, { shop: evil ? ['university', 'baths', 'manor', 'amphitheatre'] : ['university', 'manor', 'armoury', 'tavern', 'nameWell', 'amphitheatre'] });
  while (!p.over) {
    for (const q of p.quests()) if (!p.over) HOW5[q.id]?.(p, r);
    r.guard(38, 30);
    if (fight) war(p, r);
    r.act();
  }
  return p;
}

if (process.argv[1]?.endsWith('land5.js')) run(playLand5);
