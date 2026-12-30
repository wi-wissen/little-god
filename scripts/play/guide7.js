// Plays land 7 as the walkthrough on the website tells it (site/walkthrough/black.js), at the pace of a person.

import { M, dist } from '../../src/sim/fixed.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { ALONG } from './along.js';
import { lunch } from './land7.js';
import { FIND } from './reader.js';
import { Tour, cli } from './tour.js';

/** What one brings along who has followed the walkthrough of land 6 */
export const FROM7 = {
  good: { land: 'lake', tribute: 1070000, unlocked: ['potteryMarket', 'nursery', 'university', 'plantMarket', 'armoury', 'baths', 'retirement', 'siren', 'lightning', 'overgrowth', 'creature.fight.1', 'creature.lightning', 'creature.heal'], alignment: 900, flags: { friend: 1, petal: 1 }, creature: ALONG.good[7] },
  evil: { land: 'lake', tribute: 938000, unlocked: ['potteryMarket', 'nursery', 'university', 'armoury', 'baths', 'earthquake', 'lightning', 'overgrowth', 'creature.fight.1', 'creature.lightning', 'creature.heal'], alignment: -990, flags: { vassal: 1 }, creature: ALONG.evil[7] },
};
const PLAN = {
  good: { pray: 8, bread: 30, plan: ['potteryMarket', 'nursery', 'baths', 'pen', 'altar', 'plantMarket', 'university'], then: ['pen', 'potteryMarket', 'baths', 'altar', 'plantMarket', 'university', 'retirement'] },
  evil: { late: true, pray: 8, bread: 30, shop: ['amphitheatre'], plan: ['potteryMarket', 'nursery', 'altar', 'baths', 'pen', 'amphitheatre', 'university'], then: ['pen', 'potteryMarket', 'baths', 'altar', 'university', 'amphitheatre'] },
};
const named = (p, kind, key) => [...p.sim.all(kind)].find((r) => r.named === key);

function quests(t) {
  const { p, P, evil } = t;
  if (p.open('q1')) {
    if (evil) { p.carry(named(p, 'rock', 'plug'), P.Pvent5.x - 14 * M, P.Pvent5.z + 12 * M); } else for (const v of [P.Pvent1, P.Pvent2, P.Pvent3, P.Pvent4, P.Pvent5]) if (!p.sim.near(v.x, v.z, 5 * M, 'rock').length) { const r = t.rock(v, 0, 6); if (r) p.carry(r, v.x, v.z); }
  }
  if (p.open('q2')) { const a = evil ? { x: p.town.x + 3 * M, z: p.town.z + 10 * M } : { x: 385 * M, z: 205 * M }; p.carry(relicOf(p.sim, 'pillows'), a.x, a.z); }
  if (!evil && p.open('q3') && p.sim.tick > (t.rained ?? 0) && p.sim.gods[0].mana >= 750) { t.rained = p.sim.tick + 80; p.fling(P.Pgarden); }
  if (!evil && p.open('q4')) { const e = lunch(p); if (e) p.carry(e, P.Pcamp.x, P.Pcamp.z + 2 * M); }
  if (evil && p.open('q5')) { const e = relicOf(p.sim, 'evac'); if (e) p.carry(relicOf(p.sim, 'chest'), e.x, e.z); }
}

export function playGuide7(x = {}) {
  const side = x.evil ? 'evil' : 'good', t = new Tour({ limit: 70000, land: 'black', from: FROM7[side], plan: { ...PLAN[side], ...(x.o?.plan ? { plan: x.o.plan } : {}) }, guard: x.o?.guard ?? (side === 'good' ? { x: 170, z: 385 } : { x: 160, z: 400 }), ...x }), { p, w, o, evil, P } = t;
  // Four vents wait for their rocks, the fifth has one
  p.stays = (e) => !t.won('q1') && [P.Pvent1, P.Pvent2, P.Pvent3, P.Pvent4, P.Pvent5].some((v) => dist(e.x, e.z, v.x, v.z) < 6 * M);
  return t.play(() => {
    if (t.smite(o.far ?? 130)) return;
    quests(t);
    for (const b of p.buildings('siren')) if (b.site && w.at(b) < (o.gang ?? 14) && p.idle().length) { p.wait(FIND); p.appoint(b); }
    const hers = (n) => p.other(n) && p.other(n).god !== 0;
    t.watch(o.watch ?? 40, o.from ?? 4);
    const raided = p.sim.tick - t.alarm < 1700 || w.foes(p.town, 110).length;
    if (t.storm && !raided) { /* with the soldiers */ } else if (o.wolf !== 0 && t.hunt()) { /* the wolf */ } else if (p.minute > (o.stay ?? 999) ? t.meet(w.foes(t.guard, 110)) : t.defend(110)) { /* at the gate */ }
    else if (p.minute < (o.home ?? 22)) t.host('home', 'build');
    else t.host((o.order ?? ['cold', 'slag', 'ember']).find(hers) ?? 'home', evil ? 'fight' : 'entertain');
    if (evil) t.scare((o.near ?? (p.minute < (o.army ?? 34) ? ['cold'] : ['cold', 'slag', 'ember'])).filter(hers).slice(0, 2), o.every ?? 450);
    const army = o.army ?? (evil ? 34 : 999), goal = ['slag', 'ember'].find(hers);
    if (p.minute > army && goal && !raided) t.take(goal, goal === 'slag' ? { x: 276, z: 392 } : { x: 390, z: 262 }, o.go ?? 34); else if (raided && t.storm) { t.storm = 0; w.march(t.guard); }
  });
}
cli('guide7.js', playGuide7, ['cold', 'slag', 'ember']);
