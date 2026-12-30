// Plays land 6 as the walkthrough on the website tells it (site/walkthrough/lake.js), at the pace of a person.

import { M, dist, heading } from '../../src/sim/fixed.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { wondersOf } from '../../src/sim/systems/wonders.js';
import { ALONG } from './along.js';
import { FIND, MENU } from './reader.js';
import { Tour, cli } from './tour.js';

/** What one brings along who has followed the walkthrough of land 5 */
export const FROM6 = {
  good: { land: 'blossom', tribute: 959000, unlocked: ['potteryMarket', 'nursery', 'university', 'plantMarket', 'armoury', 'baths', 'retirement'], alignment: 1000, flags: { friend: 1, petal: 1 }, creature: ALONG.good[6] },
  evil: { land: 'blossom', tribute: 907000, unlocked: ['potteryMarket', 'nursery', 'university', 'armoury', 'baths'], alignment: -500, flags: { vassal: 1, diverted: 1 }, creature: ALONG.evil[6] },
};
const PLAN = {
  good: { pray: 4, bread: 32, sites: 3, shop: ['lightning', 'overgrowth', 'creature.fight.1', 'creature.lightning', 'creature.heal'], plan: ['potteryMarket', 'nursery', 'baths', 'pen', 'altar', 'plantMarket', 'university'], then: ['pen', 'potteryMarket', 'baths', 'altar', 'plantMarket', 'university', 'retirement'] },
  evil: { late: true, pray: 4, bread: 32, shop: ['lightning', 'overgrowth', 'creature.fight.1', 'creature.lightning', 'creature.heal'], plan: ['potteryMarket', 'nursery', 'altar', 'baths', 'pen', 'university', 'altar'], then: ['pen', 'potteryMarket', 'altar', 'baths', 'university'] },
};

function quests(t) {
  const { p, P, evil } = t, altar = () => p.freeWall(p.buildings('altar')[0]);
  if (p.open('q1')) { const a = altar(); p.carry(relicOf(p.sim, evil ? 'plan_b' : 'plan_a'), a.x, a.z); }
  if (p.open('q2')) {
    const g = [...p.sim.all('group')].find((x) => p.sim.sys.goals.tags[x.id] === 'bo'), e = relicOf(p.sim, 'names');
    if (evil) { if (e && dist(e.x, e.z, P.Pfalcon.x, P.Pfalcon.z) > 2 * M) p.carry(e, P.Pfalcon.x, P.Pfalcon.z); } else if (g && p.can('accept', { target: g.id })) { p.wait(FIND); p.send('accept', { target: g.id }); p.wait(3); }
  }
  if (evil) return;
  if (p.open('q3')) { const b = relicOf(p.sim, 'boat'); if (!b.sail && dist(b.x, b.z, P.Pferry2.x, P.Pferry2.z) > 12 * M) p.carry(b, P.Pferry2.x, P.Pferry2.z); }
  if (p.open('q4') && p.sim.tick > (t.rained ?? 0) && p.sim.gods[0].mana >= 750) { t.rained = p.sim.tick + 80; p.fling({ x: P.Pcount.x - 20 * M, z: P.Pcount.z }); }
}

export function playGuide6(x = {}) {
  const side = x.evil ? 'evil' : 'good', t = new Tour({ land: 'lake', from: FROM6[side], plan: PLAN[side], guard: x.o?.guard ?? (x.evil ? { x: 330, z: 405 } : { x: 300, z: 428 }), ...x }), { p, w, o, evil } = t, wonder = evil ? 'earthquake' : 'siren';
  // Whoever has nothing to do runs to the flag: ten stay behind to build
  if (evil) t.hands = o.hands ?? 10;
  return t.play(() => {
    if (t.smite()) return;
    quests(t);
    const mirror = p.other('mirror'), moon = p.other('moon'), hers = (n) => p.other(n) && p.other(n).god !== 0;
    // Everybody has heard of the plans: ore is saved for the wonder until it stands on the plan
    const b = p.buildings(wonder)[0], ready = b && wondersOf(p.sim, 0).find((q) => q.building === b.id);
    const late = o.wonder ?? (0);
    // No other ore before forty swords stand
    w.keep = (b || late) && w.men() < 40 && p.minute > 12 ? 1300 : 0;
    // Twelve thousand wood lie ready, a little ore is missing: the wonder comes before everything else
    if (p.has(wonder) && !b && p.minute > late) { w.keep = 0; p.mine(BUILDINGS[wonder].ore + 100, 12, 300); if (p.town.stock.ore >= BUILDINGS[wonder].ore && w.settle(wonder)) { p.crewUp(p.sites().at(-1), 20); t.mark(wonder); w.plan = w.plan.filter((q) => q !== wonder); } }
    // As long as it is being built, hardly anything else is
    w.sites = b?.site ? o.beside ?? (evil ? 2 : 3) : evil ? 4 : 3;
    if (b?.site && w.at(b) < (o.gang ?? (evil ? 20 : 16)) && p.idle().length) { p.wait(FIND); p.appoint(b); }
    if (b && !b.site && !t.stands) { t.stands = true; t.mark('it stands'); }
    // First hands for the building, then hands for the altar
    if ((b && !b.site) || (evil && p.minute > 26)) w.pray = o.pious ?? (b && !b.site ? 16 : 12);
    // The minute between the horn and the landing: what is missing for a lightning bolt lies down on the altar
    if (evil && o.give !== 0 && p.sim.tick - t.alarm < 700 && p.minute > 30) for (let i = 0; i < 3 && p.sim.gods[0].mana < 5000 && p.numbers().total > 40 && p.buildings('altar').some((q) => !q.site) && !p.over; i++) {
      const q = p.idle().sort((x, y) => p.age(y) - p.age(x))[0] ?? w.working('builder').find((e) => !e.door), a = p.buildings('altar').find((e) => !e.site);
      if (!q || !p.carry(q, a.x, a.z)) break;
      t.mark(`sacrifice, mana ${p.sim.gods[0].mana}`);
    }
    { if (p.minute > 13 && w.men() < 40 && p.town.stock.ore < 900) p.mine(900, 1, 300); const k = w.keep; w.keep = 0; t.watch(o.watch ?? 40, o.from ?? 14); w.keep = k; }
    if (ready && !ready.ready && w.at(b) < (o.choir ?? 20) && p.idle().length > 8) { p.wait(FIND); p.appoint(b); }
    if (ready?.ready && !evil) {
      const foe = w.foes(p.town, 170).filter((q) => p.sim.get(q.platoon)?.god > 1)[0];
      if (foe && p.can('wonder', { target: b.id, x: foe.x, z: foe.z, dir: 0 })) { p.wait(MENU); p.send('wonder', { target: b.id, x: foe.x, z: foe.z, dir: 0 }); p.wait(3); t.mark('siren'); }
    }
    if (ready?.ready && evil) for (const town of [moon, mirror]) {
      if (!town || town.god === 0) continue;
      let cmd = null;
      for (let d = 44; d < 150 && !cmd; d += 4) for (let a = 0; a < 32 && !cmd; a++) { const X = Math.round(town.x + Math.cos((a * Math.PI) / 16) * d * M), Z = Math.round(town.z + Math.sin((a * Math.PI) / 16) * d * M), c = { target: b.id, x: X, z: Z, dir: heading(town.x - X, town.z - Z) }; if (p.can('wonder', c)) cmd = c; }
      if (cmd) { p.wait(MENU); p.send('wonder', cmd); p.wait(3); t.mark(`earthquake at ${town.name} from ${Math.round(dist(cmd.x, cmd.z, town.x, town.z) / M)} m`); break; }
    }
    const raided = p.sim.tick - t.alarm < 1700 || w.foes(p.town, 110).some((q) => p.sim.get(q.platoon)?.god > 1);
    if (t.storm && !raided) { /* with the soldiers */ } else if (t.defend(130)) { /* at the edge */ }
    else if (!evil) t.host(p.minute < 6 ? 'home' : (p.minute < (o.turn ?? 22) ? ['reed', 'mist', 'fly', 'mirror', 'moon'] : ['moon', 'mirror', 'fly', 'mist', 'reed']).find(hers) ?? 'home', p.minute < 6 ? 'build' : 'entertain');
    else { const away = p.minute > (o.turn ?? 28) && ['moon', 'mirror', 'fly'].find(hers); t.host(away || 'home', away ? 'fight' : 'build'); }
    if (evil) {
      const list = ['reed', 'mist', 'fly', 'mirror', 'moon'].filter(hers);
      t.scare(p.minute < 24 && (hers('reed') || hers('mist')) ? ['mist', 'reed'].filter(hers) : [...new Set(['moon', 'mirror', ...list])].filter(hers).slice(0, 2), o.every ?? 450);
      // Villages and Mirrormere have no soldiers: one after the other, and home again before the next boats
      const next = (o.order ?? ['reed', 'mirror', 'mist', 'fly', 'moon']).find(hers), T = next && p.other(next);
      if (o.army && T && p.minute > o.army && !raided) {
        const d = dist(T.x, T.z, p.town.x, p.town.z), camp = { x: (T.x + ((p.town.x - T.x) * 55 * M) / d) / M, z: (T.z + ((p.town.z - T.z) * 55 * M) / d) / M };
        t.take(next, next === 'moon' ? { x: 408, z: 252 } : camp, next === 'moon' ? o.last ?? 45 : o.go ?? 26);
      } else if (raided && t.storm) { t.storm = 0; w.march(t.guard); }
    }
  });
}
cli('guide6.js', playGuide6, ['reed', 'mist', 'fly', 'mirror', 'moon']);
