// Plays land 8 as the walkthrough on the website tells it (site/walkthrough/lindra.js), at the pace of a person, down to the last thing one does.

import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { M, dist } from '../../src/sim/fixed.js';
import { fireOn } from '../../src/sim/systems/fire.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { ALONG } from './along.js';
import { isAdult } from '../../src/sim/town.js';
import { FIND } from './reader.js';
import { rain } from './story.js';
import { Tour, cli } from './tour.js';

/** What one brings along who has followed the walkthrough of land 7 */
export const FROM8 = {
  good: { land: 'black', tribute: 1592000, unlocked: ['potteryMarket', 'nursery', 'university', 'plantMarket', 'armoury', 'baths', 'retirement', 'siren', 'lightning', 'overgrowth', 'creature.fight.1', 'creature.lightning', 'creature.heal'], alignment: 1000, flags: { friend: 1, petal: 1, grit: 1 }, creature: ALONG.good[8] },
  evil: { land: 'black', tribute: 1199000, unlocked: ['potteryMarket', 'nursery', 'university', 'armoury', 'baths', 'amphitheatre', 'earthquake', 'lightning', 'overgrowth', 'creature.fight.1', 'creature.lightning', 'creature.heal'], alignment: -990, flags: { vassal: 1 }, creature: ALONG.evil[8] },
};
const PLAN = {
  good: { pray: 8, bread: 30, home: 'manor', shop: ['manor', 'hailstorm'], plan: ['siren', 'potteryMarket', 'nursery', 'altar', 'hailstorm', 'baths', 'pen', 'plantMarket', 'university'], then: ['pen', 'potteryMarket', 'baths', 'altar', 'plantMarket', 'university', 'retirement'] },
  evil: { late: true, pray: 8, bread: 30, home: 'manor', shop: ['manor'], plan: ['potteryMarket', 'nursery', 'altar', 'baths', 'pen', 'amphitheatre', 'altar'], then: ['altar', 'pen', 'potteryMarket', 'baths', 'altar', 'university', 'amphitheatre'] },
};
const TOWNS = ['gate', 'ash', 'forge'];
const named = (p, kind, key) => [...p.sim.all(kind)].find((r) => r.named === key);
const markets = (p) => [...p.sim.all('rock')].filter((r) => r.named?.startsWith('market'));

/** A house beside the one with the oven, as close as the outline allows */
function beside(p, building, from, to) {
  const { Phouse: h } = p.sim.def.places;
  for (let r = from; r <= to; r += 2) for (let i = 0; i < 12; i++) {
    const cmd = { building, x: Math.round(h.x + Math.cos((i * Math.PI) / 6) * r * M), z: Math.round(h.z + Math.sin((i * Math.PI) / 6) * r * M), rot: 0 };
    if (!p.can('build', cmd)) continue;
    p.hand(cmd.x, cmd.z); p.wait(FIND); p.send('build', cmd); p.wait(3);
    return [...p.sim.all('building')].filter((b) => b.site && b.type === building).sort((a, b) => dist(a.x, a.z, h.x, h.z) - dist(b.x, b.z, h.x, h.z))[0] ?? null;
  }
  return null;
}

/** What is being built around Oda's house, whichever own town it belongs to: Ashground counts its own once it is taken */
const atHouse = (p) => { const { Phouse: h } = p.sim.def.places; return [...p.sim.all('building')].filter((b) => b.site && p.sim.get(b.town)?.god === 0 && dist(b.x, b.z, h.x, h.z) < 34 * M && BUILDINGS[b.type].beds); };

/** Hands for it: those of the town it belongs to, or else the harbour is empty in the end */
function man(t, b, n) {
  const { p, w } = t;
  if (b.town === p.town.id) { if (p.idle().length || t.release(2) || p.idle().length) { p.wait(FIND); p.appoint(b); } return; }
  for (const q of [...p.sim.all('person')].filter((e) => e.town === b.town && !e.platoon && !e.named && !e.door && isAdult(p.sim, e) && e.place !== b.id && p.can('grab', { target: e.id })).slice(0, n - w.at(b))) { const at = p.freeWall(b); if (p.over || !p.carry(q, at.x, at.z)) break; }
}

function quests(t) {
  const { p, P, evil, w } = t;
  if (!evil && p.open('q1')) for (const r of markets(p).filter((e) => dist(e.x, e.z, P.Pmarket.x, P.Pmarket.z) <= 14 * M)) p.carry(r, P.Pmarket.x + 24 * M, P.Pmarket.z + 10 * M);
  if (evil && p.open('q5')) p.carry(relicOf(p.sim, 'casket'), P.Pdesk.x, P.Pdesk.z);
  if (p.open('q2')) {
    const k = relicOf(p.sim, 'keystone'), at = P.Pkey;
    if (evil) p.carry(k, at.x + 6 * M, at.z + 24 * M);
    else if (k && p.can('grab', { target: k.id })) { p.back(); p.wait(FIND); if (p.grab(k)) { p.hand(at.x, at.z); p.wait(230); p.put(at.x, at.z); } }
  }
  if (!evil && p.open('q3')) {
    const oda = named(p, 'person', 'oda');
    if (oda) { p.carry(relicOf(p.sim, 'ladder'), oda.x + 5 * M, oda.z); p.carry(named(p, 'person', 'teo'), oda.x, oda.z + 5 * M); }
  }
  if (!evil && p.open('q4')) {
    const near = atHouse(p);
    if (!near.length && p.sim.tick > (t.tried ?? 0)) { t.tried = p.sim.tick + 300; const b = beside(p, 'villa', 16, 28); if (b) { t.mark(`${b.type} at the house`); w.pourOn(b, 'wood'); if (b.town !== p.town.id) man(t, b, 6); else { t.release(8); if (p.sim.get(b.id)?.site) p.deliver(b, 9); p.crewUp(b, 8); } } }
    // Told so, the creature builds as well
    const c = p.creature, site = near.find((b) => b.site?.ore || b.site?.wood);
    if (site && c && p.sim.tick > (t.told ?? 0) && !c.fight && !['help.build', 'faint', 'sleep'].includes(c.act) && dist(c.x, c.z, P.Phouse.x, P.Phouse.z) < 40 * M && p.can('creatureUse', { target: site.id })) { t.told = p.sim.tick + 900; p.wait(5); p.send('creatureUse', { target: site.id }); p.wait(2); }
    for (const b of near) if (w.at(b) < 6 && p.sim.get(b.id)?.site) man(t, b, 6);
  }
}

/** The site of a wonder burns: whoever hears the horn drops everything ten seconds later, as soon as the hand is empty, and pours water over it. */
function douse(t) {
  const { p } = t, wait = p.wait; let busy = false, since = 0;
  p.wait = (...n) => {
    const out = wait.apply(p, n), { hand } = p.sim.gods[0];
    if (busy || p.over) return out;
    const site = p.sites().find((b) => BUILDINGS[b.type].wonder && fireOn(p.sim, b.id));
    if (!site) { since = 0; return out; }
    since ||= p.sim.tick;
    if (p.sim.tick - since < 100 || hand.holds || hand.amount || hand.miracle || !p.can('prepare', { miracle: 'water' })) return out;
    busy = true; since = 0; if (rain(p, { x: site.x, z: site.z })) t.mark(`water on the ${site.type}`); busy = false;
    return out;
  };
}

export function playGuide8(x = {}) {
  const side = x.evil ? 'evil' : 'good', o0 = x.o ?? {}, plan = { ...PLAN[side], ...(o0.shop ? { shop: o0.shop } : {}), ...(o0.plan ? { plan: o0.plan } : {}), ...(o0.house ? { home: o0.house } : {}), ...(o0.then ? { then: o0.then } : {}) };
  const t = new Tour({ limit: 75000, land: 'lindra', from: o0.company ? { ...FROM8[side], company: o0.company } : FROM8[side], plan, guard: o0.guard ?? { x: 250, z: 392 }, ...x }), { p, w, o, evil, P } = t;
  if (!evil && o.douse !== 0) douse(t);
  p.stays = (e) => !!e.named?.startsWith('market') && !t.won('q1');
  t.play(() => {
    if (t.smite(o.far ?? 110)) return;
    quests(t);
    const hers = (n) => p.other(n) && p.other(n).god !== 0 && p.heads(n) > 0, next = (o.order ?? TOWNS).find(hers);
    w.pray = p.minute > (evil ? 8 : 25) ? o.pious ?? 16 : 8;
    // A siren that a rock has hit is begun again at once, the hailstorm when no more rocks come from Sootgate
    if (!evil) for (const kind of ['siren', 'hailstorm']) if (p.has(kind) && !p.buildings(kind).length && !w.plan.includes(kind) && (kind === 'siren' || !hers('gate')) && p.sim.tick > (t.begun ?? 0)) { t.begun = p.sim.tick + 100; w.raise(kind); }
    for (const kind of ['siren', 'hailstorm', 'earthquake']) { const b = p.buildings(kind)[0]; if (b?.site && w.at(b) < (o.gang ?? 18) && p.idle().length) { p.wait(FIND); p.appoint(b); } }
    t.watch(o.watch ?? (evil ? 80 : 40), o.from ?? (evil ? 8 : 12));
    const raided = p.sim.tick - t.alarm < 1700 || w.foes(p.town, 110).length;
    // The guards at the gate have fallen: the twenty go home before Tezca answers with fire
    if (!evil && o.home2 !== 0 && !t.home && (p.minute > (o.until ?? 1.3) || (p.minute > 0.7 && !w.foes(P.gate, 60).length))) { t.home = 1; w.march({ x: 250 * M, z: 418 * M }); }
    if (t.storm && !raided) { /* with the soldiers */ } else if (o.wolf !== 0 && t.hunt()) { /* the wolf */ } else if (t.defend(!evil && t.home && hers('gate') ? 60 : 110)) { /* at the edge */ }
    else if (p.minute < (o.home ?? 3)) t.host('home', 'build');
    // People walk home from there to eat and to sleep, the creature hardly does
    else if (!evil && p.open('q4') && atHouse(p).length) w.leash({ x: P.Phouse.x, z: P.Phouse.z }, 'build');
    else t.host(next ?? 'home', evil ? 'fight' : 'entertain');
    if (evil) t.scare(TOWNS.filter(hers).slice(0, 2), o.every ?? 450);
    // Reserve enough for roots and a follow-up bolt
    if (evil && next === 'forge' && o.give !== 0 && p.minute > (o.giveFrom ?? 30) && w.foes(P.forge, 70).length > 25) for (let i = 0; i < 2 && p.sim.gods[0].mana < 9000 && p.sim.gods[0].mana > (o.floor ?? 1500) && p.numbers().total > (o.people ?? 95) && !p.over; i++) {
      const v = p.idle().sort((x, y) => p.age(y) - p.age(x))[0] ?? w.working('builder').find((e) => !e.door && p.can('grab', { target: e.id })), a = p.buildings('altar').find((b) => !b.site);
      if (!a || !v || !p.carry(v, a.x, a.z)) break;
      t.mark(`sacrifice, mana ${p.sim.gods[0].mana}`);
    }
    // The garrison stands close together behind the wall: hold them in place for lightning
    if (evil && next === 'forge' && o.bomb !== 0 && p.sim.gods[0].mana > (o.keepMana ?? 4999)) {
      const men = w.foes(P.forge, 70), q = men.map((m) => ({ m, n: men.filter((e) => dist(e.x, e.z, m.x, m.z) < 11 * M).length })).sort((x, y) => y.n - x.n || x.m.id - y.m.id)[0];
      if (q && q.n >= (o.crowd ?? 6)) {
        const at = { x: q.m.x, z: q.m.z };
        if (!q.m.vines && p.sim.gods[0].mana >= 9000) p.fling(at, 'overgrowth');
        const ok = p.fling(at, 'lightning');
        p.wait(40); t.mark(`lightning on ${q.n} ${ok}, ${men.length} -> ${w.foes(P.forge, 70).length}`);
      }
    }
    // The good god drives the guards from the gate (defend) but does not take Sootgate: all who move later would stay there instead of coming to the harbour
    if (!evil && hers('gate') && o.rush && !(raided && t.storm === 0 && p.minute > 3)) t.take('gate', { x: 250, z: 352 }, o.rush);
    if (evil && next && (next !== 'forge' || (o.soon || p.minute > (o.late ?? 40)) && w.foes(P.forge, 90).length <= (o.left ?? 25)) && !(raided && t.storm === 0)) t.take(next, { gate: { x: 250, z: 352 }, ash: { x: 150, z: 262 }, forge: { x: 300, z: 236 } }[next], (o.go ?? { gate: 40, ash: 40, forge: 40 })[next]);
  });
  // The last thing to do, in no hurry
  if (p.sim.sys.goals.result === 'won') {
    p.limit += 6000; p.wait(80);
    const s = relicOf(p.sim, 'table');
    if (s && p.grab(s)) { p.wait(20); p.put(P.Ptable8.x, P.Ptable8.z); p.wait(30); }
  }
  return p;
}
cli('guide8.js', playGuide8, TOWNS);
