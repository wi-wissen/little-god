// Plays land 6 to the end with commands only. node scripts/play/land6.js [evil] [seed] [minutes]

import { ALONG } from './along.js';
import { withCompany } from './company.js';
import { M, dist, heading, idiv } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { menOf } from '../../src/sim/systems/army.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { wondersOf } from '../../src/sim/systems/wonders.js';
import { Player } from './player.js';
import { Regent, run, townOf } from './regent.js';

/** What somebody brings along after five lands */
export const FROM6 = {
  good: { land: 'blossom', tribute: 170000, unlocked: ['well', 'meadow', 'nursery', 'temple', 'cottage', 'baths', 'retirement', 'university', 'manor', 'heal'], alignment: 700, flags: { friend: 1, petal: 1 }, creature: ALONG.good[6] },
  evil: withCompany({ land: 'blossom', tribute: 170000, unlocked: ['well', 'temple', 'armoury', 'tavern', 'cottage', 'manor', 'university', 'baths'], alignment: -700, flags: { vassal: 1 }, creature: ALONG.evil[6] }, { level: 3, people: 5 }),
};

/** One step towards a quest; called again as long as it is open. */
export const HOW6 = {
  q1(p, r) { const e = relicOf(p.sim, p.evil ? 'plan_b' : 'plan_a'), a = p.wall(p.buildings('altar')[0]); if (e) r.carry(e, a.x, a.z); },
  q2(p, r) {
    const g = [...p.sim.all('group')].find((x) => p.sim.sys.goals.tags[x.id] === 'bo'), e = relicOf(p.sim, 'names'), { Pfalcon } = p.sim.def.places;
    if (p.evil) { if (e && dist(e.x, e.z, Pfalcon.x, Pfalcon.z) > 2 * M) r.carry(e, Pfalcon.x, Pfalcon.z); } else if (g && p.can('accept', { target: g.id })) { p.send('accept', { target: g.id }); p.wait(3); }
  },
  q3(p, r) { const e = relicOf(p.sim, 'boat'), { Pferry2 } = p.sim.def.places; if (e && !p.evil) r.carry(e, Pferry2.x, Pferry2.z); },
  q4(p, r) {
    const { Pcount } = p.sim.def.places, x = Pcount.x - 20 * M; if (p.evil) return;
    const a = r.aim(x, Pcount.z);
    if (!a || p.sim.tick < (r.rain ?? 0) || !p.can('prepare', { miracle: 'water' })) return;
    r.rain = p.sim.tick + 400;
    p.hand(a.x, a.z); p.send('prepare', { miracle: 'water' }); p.wait(2);
    p.send('miracle', { mode: 'throw', ...a });
    p.wait(80);
  },
};

/** The wonder of the land: material first, then prayers, then use. */
function wonder(p, r) {
  const type = p.evil ? 'earthquake' : 'siren', s = p.town.stock, { sim } = p;
  // Everybody has heard of the two plans: the ore is saved from the beginning
  if (!p.buildings(type).length) { r.keep = 4000; if (!r.has(type)) return; if (s.wood >= (p.evil ? 7000 : 12500) && s.ore >= 4000) r.put(type, { from: 24 }); return; }
  r.keep = p.evil && !p.buildings('armoury').length ? 600 : 0;
  const w = wondersOf(sim, 0).find((x) => x.type === type);
  if (w && !w.ready) { const b = sim.get(w.building); if (r.crew(b) < 12 && p.idle().length > 8) p.appoint(b); return; }
  if (!w) return;
  if (!p.evil) {
    const foe = [...sim.all('platoon')].find((q) => q.god > 1 && dist(q.x, q.z, p.town.x, p.town.z) < 170 * M);
    if (foe && p.can('wonder', { target: w.building, x: foe.x, z: foe.z, dir: 0 })) { p.send('wonder', { target: w.building, x: foe.x, z: foe.z, dir: 0 }); p.wait(3); }
    return;
  }
  const moon = townOf(sim, 'moon');
  if (!moon || moon.god !== 1) return;
  for (let d = 44; d < 130; d += 4) for (let a = 0; a < 8; a++) {
    const x = moon.x - [0, 3, 5, 7, 8, 9, 10, 10][a] * d * 100, z = moon.z + [10, 9, 8, 7, 5, 3, 0, 1][a] * d * 100, cmd = { target: w.building, x, z, dir: heading(moon.x - x, moon.z - z) };
    if (p.can('wonder', cmd)) { p.send('wonder', cmd); p.wait(3); return; }
  }
}
/** Mirrormead and then Moonpier by force once there are enough people */
function war(p, r) {
  const goal = ['mirror', 'moon'].map((n) => townOf(p.sim, n)).find((t) => t && t.god > 0), min = p.sim.tick / 600;
  if (!goal || min < 45) return;
  // Nobody leaves while somebody is coming
  if ([...p.sim.all('platoon')].some((q) => q.god === 2 && dist(q.x, q.z, p.town.x, p.town.z) < 150 * M)) return;
  if (!p.buildings('armoury').length) { r.put('armoury'); return; }
  const all = r.platoons('sword'), men = all.reduce((n, q) => n + menOf(p.sim, q).length, 0), n = Math.min(100, idiv(p.numbers().adults, 2));
  if (men < n && n >= 45 && all.length < 3) { const spot = p.clearing(8 * M); if (spot) r.muster('sword', n - men, spot.x, spot.z); }
  // The remains of three platoons take up all the room for new ones: they become one
  if (men < n && n >= 45 && all.length >= 3) {
    const [a, b] = all.filter((q) => q.ready && !q.busy).sort((x, y) => menOf(p.sim, x).length - menOf(p.sim, y).length || x.id - y.id);
    if (b && menOf(p.sim, a).length < 25 && p.can('mergeTroops', { target: a.id, with: b.id })) { p.send('mergeTroops', { target: a.id, with: b.id }); p.wait(3); }
  }
  // What has been taken is held: they go on to Moonpier only when hardly anybody guards it, or Mirrormead would be lost behind their backs
  const held = townOf(p.sim, 'mirror');
  if (goal.name === 'moon' && held?.god === 0) {
    const guards = [...p.sim.all('platoon')].filter((q) => q.god === goal.god && dist(q.x, q.z, goal.x, goal.z) < 90 * M).reduce((k, q) => k + menOf(p.sim, q).length, 0);
    const danger = [...p.sim.all('platoon')].some((q) => q.god > 0 && dist(q.x, q.z, held.x, held.z) < 110 * M);
    if (danger || men < 40 + 3 * guards) {
      const at = { x: held.x, z: held.z + 14 * M };
      for (const q of all) if (!q.busy && q.order !== 'move' && dist(q.x, q.z, at.x, at.z) > 24 * M) r.order(q, null, at.x, at.z);
      return;
    }
  }
  for (const q of all) if (men > 40 && q.order !== 'conquer') r.order(q, goal);
}

export function playLand6({ evil = false, seed = 1, limit = 110 * 600, from = FROM6[evil ? 'evil' : 'good'], fight = evil, onStep } = {}) {
  const p = new Player(new Sim({ land: 'lake', seed, options: { story: 1, from } }), { evil, limit, onStep });
  const r = new Regent(p, { shop: evil ? ['lightning', 'amphitheatre'] : ['armoury', 'lightning', 'nameWell', 'fertility', 'tavern', 'amphitheatre'] });
  while (!p.over) {
    for (const q of p.quests()) if (!p.over) HOW6[q.id]?.(p, r);
    wonder(p, r);
    if (!evil && p.sim.gods[0].unlocked.includes('lightning')) r.pious = 22;
    r.guard(18, evil ? 60 : 40);
    if (fight) war(p, r);
    r.act();
  }
  return p;
}

if (process.argv[1]?.endsWith('land6.js')) run(playLand6);
