// Plays land 4 to the end with commands only. node scripts/play/land4.js [evil] [seed] [minutes]

import { ALONG } from './along.js';
import { M, dist } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { menOf } from '../../src/sim/systems/army.js';
import { creatureOf } from '../../src/sim/systems/creature.js';
import { duelOf } from '../../src/sim/systems/duel.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { named } from '../../src/sim/systems/people.js';
import { hostile, stanceOf } from '../../src/sim/relations.js';
import { Player } from './player.js';
import { Regent, run, townOf } from './regent.js';

/** What somebody brings along after three lands */
export const FROM4 = {
  good: { land: 'fjell', tribute: 110000, unlocked: ['well', 'meadow', 'nursery', 'temple', 'cottage'], alignment: 300, flags: { murr: 1 }, creature: ALONG.good[4] },
  evil: { land: 'fjell', tribute: 110000, unlocked: ['well', 'temple', 'armoury', 'tavern'], alignment: -300, creature: ALONG.evil[4] },
};

/** One step towards a quest; called again as long as it is open. */
export const HOW4 = {
  q1(p, r) {
    const { Pduel } = p.sim.def.places, c = p.creature, foe = creatureOf(p.sim, 1), rows = p.sim.sys.goals.rows;
    // Answers every other move of the foe, like somebody who is still learning it
    for (let n = 0, seen = ''; c?.fight && !p.over; p.wait(3)) {
      const f = duelOf(p.sim, 0);
      if (f?.answer && f.next !== seen && n++ % 2 === 0) p.send('duelMove', { move: f.answer });
      seen = f?.next ?? '';
    }
    if (!c || c.act === 'faint') return;
    const after = rows.after?.s === 2;
    if (after && !p.evil) { p.lesson(20, 12); return; }
    const to = after && foe?.act === 'faint' ? foe : Pduel;
    if (dist(c.x, c.z, to.x, to.z) > (to === foe ? 5 : 9) * M && p.can('creatureGo', { x: to.x, z: to.z }) && c.act !== 'go') p.send('creatureGo', { x: to.x, z: to.z });
    r.away = p.sim.tick;
  },
  /** The plan alone needs siege works of one's own */
  q2(p, r) {
    const { Paltar } = p.sim.def.places, works = p.buildings('siegeworks').find((b) => !b.site);
    if (!p.evil) r.carry(named(p.sim, 'jorun'), Paltar.x - 9 * M, Paltar.z);
    else if (!works) { if (p.sites().some((b) => b.type === 'siegeworks')) return; if (p.sim.gods[0].unlocked.includes('siegeworks')) r.put('siegeworks'); else if (p.can('unlock', { item: 'siegeworks' })) p.send('unlock', { item: 'siegeworks' }); }
    else { const to = p.wall(works); r.carry(relicOf(p.sim, 'wallplan'), to.x, to.z); }
  },
  /** Both clear the spring: only while everybody bathes there is a book to steal */
  q3(p, r) {
    const { Pspring } = p.sim.def.places, rock = p.closest('rock', Pspring.x, Pspring.z, 9 * M), c = p.creature;
    if (rock && r.carry(rock, Pspring.x - 14 * M, Pspring.z)) return;
    if (rock && c && !c.fight && c.act !== 'throw.rock' && c.order?.deed !== 'throw.rock' && p.can('creatureUse', { target: rock.id, deed: 'throw.rock' })) p.send('creatureUse', { target: rock.id, deed: 'throw.rock' });
  },
  q5(p, r) { const { Pmap } = p.sim.def.places; if (p.evil) r.carry(relicOf(p.sim, 'marchbook'), Pmap.x, Pmap.z); },
  q4(p, r) {
    const high = townOf(p.sim, 'high'), { Pbread } = p.sim.def.places;
    const loaf = !p.evil && p.closest('pile', Pbread.x, Pbread.z, 70 * M, (e) => e.named === 'loaf' && e.amount >= 100);
    if (loaf) r.drop(loaf, high.x + 16 * M, high.z + 8 * M);
  },
};

/** Thunderstead by force: an armoury early, then everybody who can walk at once */
function war(p, r) {
  const thun = townOf(p.sim, 'thun'), min = p.sim.tick / 600;
  if (!thun || thun.god === 0) { r.keep = 0; if (!hostile(p.sim, 0, 1)) for (const q of r.platoons()) if (p.can('disband', { target: q.id })) p.send('disband', { target: q.id }); return; }
  if (min < 10) return;
  r.keep = 900;
  if (!p.buildings('armoury').length) { r.put('armoury'); return; }
  const troops = r.platoons('sword'), men = troops.reduce((n, q) => n + menOf(p.sim, q).length, 0), n = Math.min(45, Math.trunc(p.numbers().adults / 2));
  if (((min > 20 && min < 37) || min > 44) && troops.length < 2 && n >= 22) { const spot = p.clearing(6 * M); if (spot) r.muster('sword', n, spot.x, spot.z); }
  // As the walkthrough says: half an hour of building first. Whoever has Thunderstead earlier has peace, and nobody bathes any more
  if (p.evil && min < 32) return;
  // An enemy before the own town comes first (guard)
  if ([...p.sim.all('platoon')].some((q) => q.god > 0 && hostile(p.sim, 0, q.god) && dist(q.x, q.z, p.town.x, p.town.z) < 150 * M)) return;
  for (const q of troops) if (men > 18 && q.order !== 'conquer') r.order(q, thun);
}
/** High Hromm learns to be afraid: as soon as he kneels, the creature walks through his gate. */
function awe(p) {
  const c = p.creature, high = townOf(p.sim, 'high'), at = { x: high?.x, z: high?.z + 40 * M };
  if (!high || !c || c.fight || c.act === 'faint' || stanceOf(p.sim, 0, 1) !== 'vassal') return;
  if (c.role !== 'fight') p.send('creatureRole', { role: 'fight' });
  if (dist(c.x, c.z, high.x, high.z) > 80 * M && c.act !== 'go' && p.can('creatureGo', at)) p.send('creatureGo', at);
}

export function playLand4({ evil = false, seed = 1, limit = 104 * 600, from = FROM4[evil ? 'evil' : 'good'], fight = evil, onStep } = {}) {
  const p = new Player(new Sim({ land: 'highfjell', seed, options: { story: 1, from } }), { evil, limit, onStep });
  const r = new Regent(p, { shop: evil ? ['armoury', 'cottage', 'baths', 'university', 'amphitheatre', 'manor'] : ['baths', 'university', 'retirement', 'tavern', 'graveyard', 'nameWell', 'amphitheatre', 'manor'] });
  while (!p.over) {
    for (const q of p.quests()) if (!p.over) HOW4[q.id]?.(p, r);
    // Whoever is at peace with everybody has no need of a guard
    if (fight) { if (townOf(p.sim, 'thun')?.god || hostile(p.sim, 0, 1)) r.guard(13, 30); war(p, r); }
    if (evil && p.sim.tick > 16 * 600) { awe(p); if (p.sim.tick - (r.last ?? 0) > 1800 && p.numbers().total > 50) { r.last = p.sim.tick; r.sacrifice(); } }
    r.act();
  }
  return p;
}

if (process.argv[1]?.endsWith('land4.js')) run(playLand4);
