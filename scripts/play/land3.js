// Plays land 3 with commands only. node scripts/play/land3.js [good|evil] [seed] [minutes]
// good: beauty and help empty Grimholt; evil: fear, then rocks and the creature against the gate and forty swords.

import { ALONG } from './along.js';
import { M, dist, idiv } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { menOf, platoonsOf } from '../../src/sim/systems/army/roster.js';
import { isPeaceful } from '../../src/sim/systems/creature/body.js';
import { claimOf } from '../../src/sim/systems/convert.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { named } from '../../src/sim/systems/people.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { impressOf } from '../../src/sim/systems/impress.js';
import { Architect } from './architect.js';
import { Player } from './player.js';
import { carry, carryRelic, feed, rock, send, threaten, town } from './story.js';

/** One step towards a side quest, on the good or the evil way. The drum is for both: lifted it tells what it is good for */
const HOW = {
  q1(p, P) { if (!p.evil) carry(p, p.closest('rock', P.Pecho.x, P.Pecho.z, 19 * M), { x: P.Pecho.x - 30 * M, z: P.Pecho.z + 20 * M }); },
  q2(p, P) { if (!p.evil) carryRelic(p, 'snowman', P.Ppeak); },
  q3(p, P) { if (p.evil) carryRelic(p, 'clamp', p.wall(p.buildings('centre')[0])); else carry(p, rock(p, P.Pwall), P.Pwall); },
  q5(p) { const v = named(p.sim, 'veit'); if (p.evil && v && p.creature?.act !== 'eat.person' && p.can('creatureUse', { target: v.id })) { p.send('creatureUse', { target: v.id }); p.wait(5); } },
};
function drum(p, P) {
  const { rows } = p.sim.sys.goals, d = relicOf(p.sim, 'drum');
  if (rows.drum?.s !== 2 || !d || rows.q4.s === 2 || !p.grab(d)) return;
  p.wait(40); p.put(P.Pguard.x, P.Pguard.z); p.wait(10);
}

const crew = (p, b) => [...p.sim.all('person')].filter((q) => q.place === b.id && q.disciple).length;

const breeders = (p) => [...p.sim.all('person')].filter((q) => q.town === p.town.id && q.job === 'breeder').length;

/** The army: swords as long as people and ore last, then the gate, then the centre. */
function war(p, P, mayor) {
  const { sim } = p, own = platoonsOf(sim, p.god), men = own.reduce((n, q) => n + menOf(sim, q).length, 0), grim = town(p, 'grim');
  // Many children early are many soldiers later
  const late = sim.tick > 44 * 600;
  if (late) { mayor.dismiss(2, 'breeder'); mayor.dismiss(4, 'builder'); } else if (++p.families % 4 === 0 && breeders(p) < Math.min(12, p.numbers().adults / 4)) p.match();
  // The call takes everybody who is free: disciples on the fields come first, soldiers eat for two
  const field = p.buildings('field').filter((b) => !b.site).sort((a, b) => crew(p, a) - crew(p, b))[0], farmers = p.buildings('field').reduce((n, b) => n + crew(p, b), 0);
  if (field && farmers < (p.numbers().total + men) / 12) { p.appoint(field); if (farmers < 6) return; }
  // … and so does a crew that goes on building homes, or the town stops growing
  const site = p.sites()[0], builders = [...sim.all('person')].filter((q) => q.town === p.town.id && q.disciple && q.job === 'builder').length;
  if (site && builders < (late ? 3 : 6)) p.appoint(site);
  if (men + own.reduce((n, q) => n + q.open, 0) < 80 && p.idle().length >= (late ? 4 : 9) && p.numbers().total > 45 && p.town.stock.ore >= 500) {
    // The first free ground around the town for the flag
    for (const [x, z] of p.rings(24, 60)) {
      const cmd = { town: p.town.id, arm: 'sword', size: 15, x, z };
      if (own.some((q) => dist(q.x, q.z, x, z) < 8 * M) || !p.can('muster', cmd)) continue;
      p.send('muster', cmd); p.wait(5);
      break;
    }
  }
  // Whoever comes raiding meets everybody at once and the creature: platoons that stand see farther than those that march
  if (!p.marching) {
    const raid = [...sim.all('platoon')].find((q) => q.god !== p.god && dist(q.x, q.z, p.town.x, p.town.z) < 62 * M), foe = raid && menOf(sim, raid)[0], hit = foe && { target: foe.id, deed: 'attack.army' };
    if (hit && !/^attack/.test(p.creature.act) && p.can('creatureUse', hit)) p.send('creatureUse', hit);
    own.forEach((q, i) => {
      const x = P.town.x + (24 + (i % 3) * 7) * M, z = P.town.z - (22 + idiv(i, 3) * 8) * M, cmd = { target: q.id, x, z };
      if (raid || q.order === 'move' || !q.ready || dist(q.x, q.z, x, z) < 14 * M) return;
      if (p.can('order', cmd)) { p.send('order', cmd); p.wait(2); }
    });
  }
  if (!grim) return;
  const gate = [...sim.all('building')].find((b) => b.type === 'gate' && b.town === grim.id);
  // Against twenty behind a wall forty men and a creature that has slept off its last fight; whoever is beaten goes home, calls new
  // ones and counts who is left up there
  const guards = [...sim.all('platoon')].filter((q) => q.god === grim.god && dist(q.x, q.z, grim.x, grim.z) < 90 * M).reduce((n, q) => n + menOf(sim, q).length, 0);
  if (men < (p.marching ? 15 : p.beaten ? Math.max(20, Math.min(40, idiv(guards * 3, 2))) : 40)) { p.beaten ||= p.marching; p.marching = p.strike = false; return; }
  if (!p.marching && p.creature && isPeaceful(p.creature)) return;
  p.marching = true;
  const rally = { x: P.Pgate.x - 78 * M, z: P.Pgate.z + 14 * M }, here = own.reduce((n, q) => n + (dist(q.x, q.z, rally.x, rally.z) < 25 * M ? menOf(sim, q).length : 0), 0);
  // They wait for each other out of reach of the bows and go in together with the creature
  if (!gate && here * 5 >= men * 4) p.strike = true;
  if (gate) {
    if (p.creature.role !== 'fight') { p.send('creatureRole', { role: 'fight' }); p.wait(2); }
    if (dist(p.creature.x, p.creature.z, gate.x, gate.z) > 25 * M) send(p, { x: gate.x, z: gate.z + 14 * M }, 'fight');
    else if (p.can('creatureUse', { target: gate.id, deed: 'attack.house' })) p.send('creatureUse', { target: gate.id, deed: 'attack.house' });
    threaten(p, gate);
  } else {
    send(p, p.strike ? { x: grim.x, z: grim.z + 14 * M } : rally, 'fight');
    const c = p.creature, foe = p.strike && !/^attack|faint/.test(c.act) && [...sim.all('platoon')].filter((q) => q.god === grim.god && dist(q.x, q.z, grim.x, grim.z) < 90 * M).flatMap((q) => menOf(sim, q)).map((q) => ({ q, d: dist(q.x, q.z, c.x, c.z) })).sort((a, b) => a.d - b.d || a.q.id - b.q.id).map(({ q }) => ({ target: q.id, deed: 'attack.army' })).find((cmd) => p.can('creatureUse', cmd));
    // While they gather, rocks fall on the garrison
    if (!p.strike) { const q = [...sim.all('platoon')].find((o) => o.god === grim.god && dist(o.x, o.z, grim.x, grim.z) < 50 * M); if (q) threaten(p, q); }
    if (foe) { p.send('creatureUse', foe); p.wait(2); }
  }
  own.forEach((q, i) => {
    // Side by side, not all on one spot
    const x = rally.x + (i % 3 - 1) * 14 * M, z = rally.z + idiv(i, 3) * 12 * M;
    if (p.strike ? q.order === 'conquer' : q.order === 'move' || dist(q.x, q.z, x, z) < 6 * M) return;
    const order = p.strike ? { target: q.id, at: grim.id } : { target: q.id, x, z };
    if (p.can('order', order)) { p.send('order', order); p.wait(2); }
  });
}

/** What somebody brings along after lands 1 and 2 */
export const FROM_COVE = { land: 'cove', tribute: 80000, unlocked: ['well', 'temple', 'nursery'], alignment: 200, creature: ALONG.good[3] };

/** @param {{ evil?: boolean, seed?: number, from?: any, limit?: number, onStep?: any }} [o] @returns {Player} */
export function playLand3({ evil = false, seed = 1, from = evil ? { ...FROM_COVE, creature: ALONG.evil[3] } : FROM_COVE, limit = 90 * 600, onStep } = {}) {
  const p = new Player(new Sim({ land: 'fjell', seed, options: { story: 1, from } }), { limit, onStep, evil }), P = p.sim.def.places;
  const mayor = new Architect(p, evil ? ['armoury'] : []);
  p.families = 0; p.beaten = false;
  // Whoever fetches the last stone at the echo for its ore has done somebody a favour
  if (evil) p.spares = (r) => dist(r.x, r.z, P.Pecho.x, P.Pecho.z) < 26 * M;
  let next = 0;
  while (!p.over) {
    p.welcome();
    const quests = p.quests().map((q) => q.id);
    for (const id of quests) if (HOW[id]) { HOW[id](p, P); p.wait(10); }
    drum(p, P);
    // The creature visits whoever still lives on his own
    const host = ['murr', 'ice', 'grim'].map((n) => town(p, n)).find(Boolean);
    // Alone against a garrison it only gets hurt: until the soldiers go along it guards the town against the raids
    if (evil && host?.name === 'grim') { if (!p.marching) send(p, { x: P.town.x + 4 * M, z: P.town.z + 14 * M }, 'fight'); }
    else if (host && !p.marching && !(evil && quests.includes('q5'))) {
      // In the beginning it is needed at home more than abroad
      if (p.sim.tick > (evil ? 12 : 20) * 600) send(p, { x: host.x, z: host.z + 14 * M }, evil ? 'fight' : 'entertain'); else send(p, { x: P.town.x + 4 * M, z: P.town.z + 14 * M }, 'build');
    }
    if (p.sim.tick >= next) {
      next = p.sim.tick + 900;
      for (const n of ['murr', 'ice', 'grim']) { const t = town(p, n); if (t && t.god !== 0) { if (evil) threaten(p, { x: t.x + 9 * M, z: t.z }); else feed(p, n); } }
    }
    if (evil) war(p, P, mayor);
    mayor.act();
  }
  return p;
}

if (process.argv[1]?.endsWith('land3.js')) {
  const evil = process.argv.includes('evil'), [seed = 1, min = 90] = process.argv.filter((a) => /^\d+$/.test(a)).map(Number), curve = [];
  const p = playLand3({ evil, seed, limit: min * 600, onStep: (s) => {
    if (s.tick % 3000) return;
    const t = [...s.all('town')], heads = (o) => [...s.all('person')].filter((q) => q.town === o.id).length;
    curve.push(`${s.tick / 600}min ${t.map((o) => `${o.name}:${heads(o)}${o.god !== 0 ? `(${claimOf(s, o, 0).threshold} +${o.favour?.[0] ?? 0} -${o.fear?.[0] ?? 0})` : ''}`).join(' ')} impress ${impressOf(s, t.find((o) => o.god === 0)).total} soldiers ${[...s.all('person')].filter((q) => q.platoon).length} ore ${t[0].stock.ore}`);
  } }), home = p.town;
  console.log(evil ? 'evil' : 'good', resultOf(p.sim) || 'open', `${Math.round(p.sim.tick / 600)} min`, `impress ${JSON.stringify(impressOf(p.sim, home))}`, `mood ${home.mood}`, `tribute ${p.sim.gods[0].tribute}`, `align ${p.sim.gods[0].alignment}`);
  console.log(curve.join('\n'));
  console.log(p.done.map(([t, id, way]) => `${Math.round(t / 60) / 10}: ${id}${way && `=${way}`}`).join('  '));
  console.log('said', p.says.filter((l) => l.startsWith('l3')).join(' '));
  console.log('buildings', p.buildings().map((b) => b.type).join(' '), JSON.stringify(home.stock));
  console.log('rejected', p.rejects, 'open', p.quests().map((q) => `${q.id} ${q.progress}/${q.goal}`).join(', '));
}
