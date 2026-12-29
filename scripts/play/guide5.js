// Plays land 5 as the walkthrough on the website tells it (site/walkthrough/blossom.js), at the pace of a person.

import { M, dist } from '../../src/sim/fixed.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { ALONG } from './along.js';
import { FIND } from './reader.js';
import { Tour, cli } from './tour.js';

/** What one brings along who has followed the walkthrough of land 4 */
export const FROM5 = {
  good: { land: 'highfjell', tribute: 528000, unlocked: ['potteryMarket', 'nursery', 'university', 'plantMarket', 'armoury', 'baths', 'retirement'], alignment: 1000, flags: { friend: 1 }, creature: ALONG.good[5] },
  evil: { land: 'highfjell', tribute: 516000, unlocked: ['potteryMarket', 'nursery', 'university', 'armoury', 'baths'], alignment: -350, flags: { vassal: 1 }, creature: ALONG.evil[5] },
};
const PLAN = {
  good: { plan: ['potteryMarket', 'nursery', 'baths', 'pen', 'plantMarket', 'university', 'altar'], then: ['pen', 'potteryMarket', 'baths', 'altar', 'plantMarket', 'university', 'retirement'] },
  evil: { late: true, plan: ['potteryMarket', 'nursery', 'baths', 'pen', 'university', 'altar'], then: ['pen', 'potteryMarket', 'baths', 'altar', 'university'] },
};

function quests(t) {
  const { p, P, evil } = t, near = (r, but = 0) => p.closest('tree', P.Pback.x, P.Pback.z, 420 * M, (e) => { const d = dist(e.x, e.z, P.Pback.x, P.Pback.z); return d >= but * M && d < r * M && p.can('grab', { target: e.id }); });
  if (p.open('q1')) {
    if (evil) { const a = relicOf(p.sim, 'arrow'); if (a && !a.stage) p.carry(a, a.x + 2 * M, a.z); }
    else for (let i = 0; i < 9 && p.open('q1') && !p.over; i++) { p.back(); const e = near(120, 26); if (!e || !p.carry(e, P.Pback.x + (i % 4 - 1.5) * 5 * M, P.Pback.z - (8 + (i >> 2) * 6) * M)) break; }
  }
  if (p.open('q2')) {
    if (!evil) t.w.leash(P.Pstage, 'entertain');
    else { const c = p.creature, b = p.buildings('centre')[0]; if (c && b && !c.fight && c.act !== 'dance' && c.act !== 'faint' && p.can('creatureUse', { target: b.id, deed: 'dance' })) p.send('creatureUse', { target: b.id, deed: 'dance' }); }
  }
  if (p.open('q3')) { const a = evil ? p.freeWall(p.buildings('altar')[0]) : P.Pshrine, m = relicOf(p.sim, 'mirror'); if (m && dist(m.x, m.z, a.x, a.z) > 9 * M) p.carry(m, a.x, a.z); }
  if (p.open('q4') && !evil) t.w.leash(P.Pspit, 'entertain');
  if (evil) p.notice();
}

// The draw does not wait for a long building round. Swap the drums as soon as the hand is free.
function tickets({ p, P }) {
  if (!p.open('q5')) return;
  const a = relicOf(p.sim, 'lots1'), b = relicOf(p.sim, 'lots2');
  if (!a || !b || dist(b.x, b.z, P.Pdraw.x, P.Pdraw.z) <= 3 * M) return;
  p.carry(a, P.Plots.x - 8 * M, P.Plots.z + 8 * M);
  p.carry(b, P.Pdraw.x, P.Pdraw.z);
}

export function playGuide5(x = {}) {
  const side = x.evil ? 'evil' : 'good', t = new Tour({ land: 'blossom', from: FROM5[side], plan: PLAN[side], guard: { x: 156, z: 286 }, ...x }), { p, w, o, evil } = t;
  if (evil) p.urgent = () => tickets(t);
  return t.play(() => {
    quests(t);
    const silk = p.other('silk');
    if (t.storm) { /* with the soldiers */ } else if (t.defend()) { /* at the edge */ } else if (!evil && (p.open('q2') || p.open('q4'))) { /* on the stage */ }
    else if (!evil) t.host(p.minute < 6 ? 'home' : ['tea', 'cherry', 'silk'].find((n) => p.other(n) && p.other(n).god !== 0 && !(n !== 'silk' && p.minute > (o.turn ?? 22))) ?? 'silk', p.minute < 6 ? 'build' : 'entertain');
    else t.host(p.minute < 6 ? 'home' : 'silk', p.minute < 6 ? 'build' : 'fight');
    if (!evil && o.watch && p.minute > (o.from ?? 38) - 8) w.keep = p.buildings('armoury').length ? 800 : 1300;
    if (!evil && (o.watch ?? 0)) { if (p.minute > (o.from ?? 38)) w.keep = 0; t.watch(o.watch ?? 0, o.from ?? 38); }
    if (evil) {
      t.scare(['silk', ['tea', 'cherry'].find((n) => p.other(n) && p.other(n).god !== 0)], o.every ?? 450);
      if (p.minute > 8 && t.sheep < (o.sheep ?? 0)) { const a = p.wall(p.buildings('altar')[0]), e = p.closest('animal', p.town.x, p.town.z, 260 * M, (q) => p.can('grab', { target: q.id })); t.sheep++; if (e) p.carry(e, a.x, a.z); }
      const army = o.army ?? 36;
      if (p.minute > army - 10 && !p.buildings('armoury').length) { w.keep = 0; if (w.raise('armoury', 12)) t.mark('armoury'); } else if (p.minute > army - 16) { w.keep = 2000; if (p.town.stock.ore < 1600 && w.men() < 60) p.mine(1600, 1, 420); }
      if (p.minute >= army && silk) { t.levy(o.men ?? 60); t.take('silk', { x: 306, z: 262 }, o.go ?? 50); }
    }
  });
}
cli('guide5.js', playGuide5, ['tea', 'cherry', 'silk']);
