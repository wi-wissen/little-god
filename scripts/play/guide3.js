// Plays land 3 as the walkthrough on the website tells it (site/walkthrough/fjell.js), at the pace of a person.
// node scripts/play/guide3.js [evil] [seed] ['{json}'] [-v]

import { M, dist } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { ALONG } from './along.js';
import { FIND, Reader } from './reader.js';
import { Steward } from './steward.js';
import { named } from '../../src/sim/systems/people.js';

/** What one brings along who has followed the walkthrough of land 2 */
export const FROM3 = {
  good: { land: 'cove', tribute: 220000, unlocked: ['potteryMarket'], alignment: 730, creature: ALONG.good[3] },
  evil: { land: 'cove', tribute: 190000, unlocked: ['potteryMarket'], alignment: -780, creature: ALONG.evil[3] },
};
const HOSTS = [['ice', 'murr', 'grim'], ['grim']];
const PLAN = {
  good: { shop: ['nursery', 'university', 'plantMarket', 'armoury'], plan: ['potteryMarket', 'plantMarket', 'nursery', 'pen', 'university', 'altar'], then: ['pen', 'potteryMarket', 'altar', 'plantMarket', 'university'] },
  evil: { shop: ['nursery', 'university', 'armoury'], plan: ['potteryMarket', 'nursery', 'pen', 'university', 'altar'], then: ['pen', 'altar', 'potteryMarket'] },
};

/** The side quests as written: the good god helps, the evil one takes the clamp and the ten sacks. The drum is for both of them */
function quests(p) {
  const { sim } = p, P = sim.def.places, home = p.town, rock = (but, size = 0, r = 8) => p.closest('rock', home.x, home.z, 300 * M, (e) => e.size >= size && p.loose(e) && p.can('grab', { target: e.id }) && dist(e.x, e.z, but.x, but.z) > r * M);
  const { rows } = sim.sys.goals, c = p.wall(p.buildings('centre')[0]), drum = relicOf(sim, 'drum');
  // Lifted it tells what it is good for
  if (rows.drum?.s === 2 && drum && rows.q4.s < 2 && !p.alarmed?.()) { p.wait(FIND); if (p.grab(drum)) { p.wait(40); p.put(P.Pguard.x, P.Pguard.z); p.wait(10); } }
  if (p.evil) {
    const veit = named(sim, 'veit');
    if (p.open('q3')) { p.back(); p.carry(relicOf(sim, 'clamp'), c.x, c.z); }
    if (p.open('q5') && veit && p.creature?.act !== 'eat.person' && p.can('creatureUse', { target: veit.id })) { p.wait(FIND); p.send('creatureUse', { target: veit.id }); p.wait(5); }
    return;
  }
  if (p.open('q1')) p.carry(p.closest('rock', P.Pecho.x, P.Pecho.z, 19 * M), c.x, c.z);
  if (p.open('q2')) p.carry(relicOf(sim, 'snowman'), P.Ppeak.x, P.Ppeak.z);
  if (p.open('q3')) { p.back(); p.carry(p.closest('rock', 347 * M, 362 * M, 4 * M, (e) => p.can('grab', { target: e.id })) ?? rock(P.Pwall), P.Pwall.x, P.Pwall.z); }
}

/** The running game, for the curve below */
let p3 = /** @type {any} */ (null), w3 = /** @type {any} */ (null);

/** @param {{ evil?: boolean, seed?: number, limit?: number, from?: any, onStep?: any, o?: any }} [x] */
export function playGuide3({ evil = false, seed = 1, limit = 54000, from = FROM3[evil ? 'evil' : 'good'], onStep, o = {} } = {}) {
  const p = new Reader(new Sim({ land: 'fjell', seed, options: { story: 1, from } }), { evil, limit, onStep }), P = p.sim.def.places, w = new Steward(p, { ...PLAN[evil ? 'evil' : 'good'], ...o }), G = { x: 172 * M, z: 334 * M };
  p.marks = []; p3 = p; w3 = w;
  const mark = (s) => p.marks.push(`${p.minute.toFixed(1)} ${s}`);
  let ten = false, praised = false, next = 0, side = 9 * M, storm = 0;
  // The evil god leaves the rocks in the valley where they are: that would be a favour
  p.stays = (e) => evil && dist(e.x, e.z, P.Pecho.x, P.Pecho.z) < 20 * M;
  // Horn and red banner: the creature goes to the northern edge of the town and waits there
  const step = p.onStep;
  p.onStep = (s) => { for (const e of s.events) if (e.type === 'warning' && e.god === 0) p.alarm = s.tick; step?.(s); };
  p.read(); p.read();
  while (!p.over) {
    p.back(); quests(p);
    const raid = w.foes(G, o.see ?? 110), grim = p.other('grim'), host = (HOSTS[p.minute < (o.turn ?? 26) ? 0 : 1]).find((n) => p.other(n) && p.other(n).god !== 0);
    if (raid.length || (p.alarm && p.sim.tick - p.alarm < 1700)) { w.leash(G, 'fight'); if (raid.length) w.sic(raid); }
    else if (!evil && !p.open('q1') && host) { const t = p.minute < (o.build ?? 6) ? p.town : p.other(host); w.leash({ x: t.x + 6 * M, z: t.z + 14 * M }, p.minute < (o.build ?? 6) ? 'build' : 'entertain'); }
    else if (evil && !p.open('q5') && !storm) w.leash({ x: p.town.x + 6 * M, z: p.town.z - 14 * M }, 'fight');
    if (evil && p.sim.tick >= next) { p.back(); next = p.sim.tick + (o.every ?? 450); for (const n of ['grim', host]) { p.back(); const t = p.other(n), r = t && t.god !== 0 && p.closest('rock', t.x, t.z, 260 * M, (e) => p.loose(e) && p.can('grab', { target: e.id })); if (r) { p.wait(FIND); p.drop(r, t.x + (side = -side), t.z); } } }
    // Swords are ore: rocks come home from everywhere, those from the Echo valley first
    if (evil && p.minute > (o.war ?? 36) - 16 && w.men() < 40) p.mine(p.buildings('armoury').length ? 1200 : 1700, 2, 360);
    if (evil && p.minute > (o.keep ?? 12)) w.keep = p.buildings('armoury').length ? 1200 : 1700;
    if (evil && p.has('armoury') && !p.buildings('armoury').length && p.minute > (o.war ?? 36) - 14 && !(w.keep = 0) && w.raise('armoury', 10)) mark('armoury');
    // The good god sends soldiers only for the last guards, who stay as long as a child is left: the gate stands open by then
    if (!evil && p.minute > (o.arm ?? 34) - 8) w.keep = p.buildings('armoury').length ? 1200 : 1700;
    const rest = !evil && grim && p.minute > (o.rest ?? 42) && p.heads('grim') < (o.left ?? 44);
    if (!evil && p.minute > (o.arm ?? 34) && p.has('armoury') && !p.buildings('armoury').length && (!(w.keep = 0) && w.raise('armoury', 12))) mark('armoury');
    if (!evil && p.minute > (o.arm ?? 34) - 6 && p.town.stock.ore < 1200 && w.men() < 30) p.mine(1200, 1, 360);
    if ((evil || rest) && grim && p.buildings('armoury').some((b) => !b.site)) {
      const size = o.size ?? 20, want = !rest && p.minute < (o.war ?? 36) - 7 ? 0 : o.men ?? 50;
      const n = Math.min(size, Math.trunc(p.town.stock.ore / 20), want - w.men() - w.platoons().reduce((a, q) => a + q.open, 0));
      if (n >= 10 && p.idle().length >= 8 && w.muster('sword', n, G)) mark(`flag ${n}`);
      const gate = [...p.sim.all('building')].find((b) => b.type === 'gate' && b.town === grim.id), camp = { x: P.Pgate.x - 78 * M, z: P.Pgate.z + 14 * M };
      if (!storm && w.men() >= (o.go ?? 30) && (rest || p.minute > (o.war ?? 36))) { storm = 1; mark(`march ${w.men()}`); }
      if (storm && w.men() < 15) { storm = 0; mark('beaten'); }
      if (storm) {
        if (storm === 1) { w.march(camp); w.leash(camp, 'fight'); if (w.gathered(camp) >= w.men() * 0.7) { storm = 2; mark('gathered'); } }
        if (storm === 2) { if (!gate) { storm = 3; mark(`gate open, against ${w.foes(grim, 90).length}`); } else { w.leash({ x: gate.x, z: gate.z + 14 * M }, 'fight'); if (p.can('creatureUse', { target: gate.id, deed: 'attack.house' }) && p.creature.act !== 'attack.house') p.send('creatureUse', { target: gate.id, deed: 'attack.house' }); p.back(); const r = p.closest('rock', gate.x, gate.z, 200 * M, (e) => p.loose(e) && p.can('grab', { target: e.id })); p.wait(FIND); if (r) p.drop(r, gate.x, gate.z); } }
        if (storm === 3) { w.march(null, grim); w.leash({ x: grim.x, z: grim.z + 14 * M }, 'fight'); w.sic(w.foes(grim, 90)); }
      }
    }
    if (!ten && p.minute > 8 && p.idle().length > 11) { const a = p.buildings('altar')[0], c = p.wall(p.buildings('centre')[0]); while (!p.over && p.count('worshipper') < 10 && p.idle().length) { p.wait(FIND); p.appoint(a); } p.wait(20); ten = true; for (const q of w.working('worshipper').slice(w.pray)) p.carry(q, c.x, c.z); }
    if (!praised && p.minute > 2) praised = p.praise();
    p.care();
    w.act();
  }
  return p;
}

if (process.argv[1]?.endsWith('guide3.js')) {
  const evil = process.argv.includes('evil'), seed = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 1), o = JSON.parse(process.argv.find((a) => a.startsWith('{')) ?? '{}'), curve = [];
  const p = playGuide3({ evil, seed, o, onStep: (s) => { if (s.tick % 3000 === 0 && p3) curve.push(`${s.tick / 600}m ${p3.impress} ${['ice', 'murr', 'grim'].map((k) => `${k} ${p3.heads(k)}/${p3.claim(k)?.threshold ?? '-'}`).join(' ')} n${p3.numbers().total} mood${p3.town.mood} f${p3.town.stock.food} w${p3.town.stock.wood} o${p3.town.stock.ore} men${w3.men()} sites${p3.sites().length} t${s.gods[0].tribute}`); } });
  console.log(evil ? 'evil' : 'good', seed, JSON.stringify(o), resultOf(p.sim) || 'open', `${p.minute.toFixed(1)} min`, `impress ${p.impress} tribute ${p.sim.gods[0].tribute} align ${p.sim.gods[0].alignment}`);
  console.log('  ', p.done.map(([t, id, way]) => `${(t / 600).toFixed(1)}:${id}${way ? `=${way}` : ''}`).join(' '));
  if (process.argv.includes('-v')) console.log('  ', p.marks.join(' | '), '\n  ', curve.join('\n   '), '\n  ', p.buildings().map((b) => b.type).join(' '), p.rejects);
}
