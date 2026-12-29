// Plays land 4 as the walkthrough on the website tells it (site/walkthrough/highfjell.js), at the pace of a person.

import { M, dist } from '../../src/sim/fixed.js';
import { creatureOf } from '../../src/sim/systems/creature.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { stanceOf } from '../../src/sim/relations.js';
import { ALONG } from './along.js';
import { FIND } from './reader.js';
import { Tour, cli } from './tour.js';

/** What one brings along who has followed the walkthrough of land 3 */
export const FROM4 = {
  good: { land: 'fjell', tribute: 292000, unlocked: ['potteryMarket', 'nursery', 'university', 'plantMarket', 'armoury'], alignment: 860, flags: { grit: 1 }, creature: ALONG.good[4] },
  evil: { land: 'fjell', tribute: 250000, unlocked: ['potteryMarket', 'nursery', 'university', 'armoury'], alignment: -760, creature: ALONG.evil[4] },
};
const PLAN = {
  good: { shop: ['baths', 'retirement'], plan: ['potteryMarket', 'nursery', 'baths', 'pen', 'plantMarket', 'university', 'altar'], then: ['pen', 'potteryMarket', 'baths', 'altar', 'plantMarket', 'university', 'retirement'] },
  evil: { late: true, shop: ['baths'], plan: ['potteryMarket', 'nursery', 'baths', 'pen', 'university', 'altar'], then: ['pen', 'potteryMarket', 'altar', 'baths', 'university'] },
};

function quests(t) {
  const { p, P, evil } = t, c = p.creature;
  // Nothing else as long as they wrestle
  if (p.open('q1') && evil && dist(c.x, c.z, P.Pduel.x, P.Pduel.z) < 14 * M) for (let i = 0; i < 60 && !c.fight && c.act !== 'faint' && !t.won('after') && !p.over; i++) p.wait(5);
  t.spar();
  if (p.open('q1') && c && !c.fight && c.act !== 'faint') {
    const rows = p.sim.sys.goals.rows, after = rows.after?.s === 2, cow = creatureOf(p.sim, 1), to = after && cow?.act === 'faint' && evil ? cow : P.Pduel;
    if (after && !evil) p.lesson(20, 12);
    // Whoever wants the cow to beg sends the winner back to her
    else if (to === cow && t.sent !== rows.down?.at) { t.sent = rows.down?.at; p.wait(FIND * 2); p.send('creatureGo', { x: cow.x, z: cow.z }); }
    else { t.w.leash(to === cow ? { x: cow.x, z: cow.z } : P.Pduel, 'free'); if (dist(c.x, c.z, to.x, to.z) > (to === cow ? 5 : 9) * M && c.act !== 'go' && p.can('creatureGo', { x: to.x, z: to.z })) { p.wait(FIND); p.send('creatureGo', { x: to.x, z: to.z }); } }
  }
  const { sim } = p, works = p.buildings('siegeworks').find((b) => !b.site);
  // The plan alone needs a place to unroll it
  if (p.open('q2') && evil && !works && !p.sites().some((b) => b.type === 'siegeworks')) { if (!p.has('siegeworks')) p.buy('siegeworks'); else if (t.w.raise('siegeworks', 10)) t.mark('siegeworks'); }
  if (p.open('q2')) { if (!evil) p.carry(p.named('jorun'), P.Paltar.x - 9 * M, P.Paltar.z); else if (works) { const a = p.freeWall(works); p.carry(relicOf(sim, 'wallplan'), a.x, a.z); } }
  // Both clear the spring: only while everybody bathes somebody can be robbed
  if (p.open('q3')) for (let i = 0; i < 5 && p.open('q3') && !p.over; i++) { p.back(); const r = p.closest('rock', P.Pspring.x, P.Pspring.z, 9 * M); if (!r || !p.carry(r, P.Pspring.x - 20 * M, P.Pspring.z + 8 * M)) break; }
  if (p.open('q5') && evil) p.carry(relicOf(sim, 'marchbook'), P.Pmap.x, P.Pmap.z);
  if (p.open('q4') && !evil) { const high = p.other('high'); p.back(); const loaf = p.closest('pile', P.Pbread.x, P.Pbread.z, 70 * M, (e) => e.named === 'loaf' && e.amount >= 100); if (loaf) p.carry(loaf, high.x + 5 * M, high.z + 14 * M); }
}

export function playGuide4(x = {}) {
  const side = x.evil ? 'evil' : 'good', t = new Tour({ land: 'highfjell', from: FROM4[side], plan: PLAN[side], guard: { x: 222, z: 384 }, ...x }), { p, w, o, evil, P } = t;
  p.stays = (e) => !t.won('q3') && dist(e.x, e.z, P.Pspring.x, P.Pspring.z) < 14 * M;
  // Whoever lost is stroked at once: a minute of standing about is taken for a threat
  p.urgent = () => { if (!evil && p.open('q1') && p.sim.sys.goals.rows.after?.s === 2 && p.creature && !p.creature.fight) for (let i = 0; i < 12 && p.open('q1') && !p.over; i++) p.lesson(20, 12); };
  return t.play(() => {
    // Whoever wants the cow to beg does not stroke anybody meanwhile
    if (evil && !t.won('q1')) p.cared = p.minute > 8 ? Infinity : p.cared; else if (p.cared === Infinity) p.cared = p.sim.tick;
    quests(t);
    const watch = o.watch ?? 40, thun = p.other('thun'), hers = thun && thun.god !== 0, peace = stanceOf(p.sim, 0, 1) !== 'war';
    if (p.open('q1')) { /* the ring first */ } else if (t.storm) { /* with the soldiers */ } else if (!peace && t.defend()) { /* at the edge of the town */ }
    else if (!evil) {
      // The baths close when Thunderstead joins us. Visit the capital first until the spring opens.
      const visits = p.minute < 28 ? ['steam', 'high', 'thun'] : ['steam', 'thun', 'high'];
      t.host(p.minute < 6 ? 'home' : visits.find((n) => p.other(n) && p.other(n).god !== 0 && !(n === 'steam' && p.minute > (o.turn ?? 16))), p.minute < 6 ? 'build' : 'entertain');
    } else if (!hers && p.other('high')) t.host('high', 'fight'); else t.host('home', 'fight');
    // The creature is worn out after the ring: a few swords stand where the raids come up
    if (!evil && watch && !peace) { if (!p.buildings('armoury').length) { if (p.minute > (o.from ?? 12) && w.raise('armoury', 10)) t.mark('armoury'); } else { t.levy(watch, 20); if (w.platoons().some((q) => q.order !== 'move' && dist(q.x, q.z, t.guard.x, t.guard.z) > 60 * M)) w.march(t.guard); } }
    if (!evil && watch && peace) for (const q of w.platoons()) if (p.can('disband', { target: q.id })) { p.send('disband', { target: q.id }); p.wait(3); }
    if (evil) {
      t.scare(hers ? ['thun', 'high'] : ['high'], o.every ?? 450);
      // A few sheep on the altar, so that nobody takes him for a kind god
      if (p.minute > 8 && t.sheep < (o.sheep ?? 6)) { const a = p.wall(p.buildings('altar')[0]), e = p.closest('animal', p.town.x, p.town.z, 260 * M, (q) => p.can('grab', { target: q.id })); t.sheep++; if (e) p.carry(e, a.x, a.z); }
      const army = o.army ?? 42;
      if (p.minute > army - 10 && !p.buildings('armoury').length) { w.keep = 0; if (w.raise('armoury', 12)) t.mark('armoury'); } else if (p.minute > army - 16) { w.keep = 1200; if (p.town.stock.ore < 1200 && w.men() < 30) p.mine(1200, 1, 360); }
      if (p.minute < army) { /* the town first */ } else if (hers) { t.levy(o.men ?? 40); t.take('thun', { x: 176, z: 296 }, p.minute < army + 12 ? o.go ?? 38 : 28); }
      else if (p.other('high')) { t.levy(o.siege ?? 40); t.take('high', { x: 350, z: 220 }, (o.siege ?? 40) * 0.75); }
    }
  });
}
cli('guide4.js', playGuide4, ['steam', 'thun', 'high']);
