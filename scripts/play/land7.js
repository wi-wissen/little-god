// Plays land 7 with commands only. node scripts/play/land7.js [evil] [calm] [seed] [minutes]
// good: holds out, helps, wins the towns with beauty and favour; evil: an army takes them one after the other.

import { ALONG } from './along.js';
import { withCompany } from './company.js';
import { haunt } from './haunt.js';
import { M, dist2, idiv, isqrt } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { menOf } from '../../src/sim/systems/army.js';
import { claimOf } from '../../src/sim/systems/convert.js';
import { impressOf } from '../../src/sim/systems/impress.js';
import { hostile } from '../../src/sim/relations.js';
import { reachable } from '../../src/sim/nav.js';
import { isAdult } from '../../src/sim/town.js';
import { populationOf } from '../../src/sim/systems/people.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { Architect } from './architect.js';
import { Player } from './player.js';
import { rain as pour } from './story.js';

/** What somebody brings along after six lands */
const COMMON = { land: 'lake', tribute: 260000 };
export const FROM = {
  good: { ...COMMON, unlocked: ['well', 'meadow', 'nursery', 'temple', 'cottage', 'manor', 'baths', 'amphitheatre', 'university', 'nameWell', 'fertility', 'heal', 'shield', 'siren'], alignment: 520, flags: { friend: 1, petal: 1 }, creature: ALONG.good[7] },
  // What the chain of the campaign (campaign.js) brings
  evil: withCompany({ ...COMMON, unlocked: ['well', 'tavern', 'temple', 'nursery', 'graveyard', 'house', 'cottage', 'manor', 'baths', 'amphitheatre', 'retirement', 'university', 'fertility', 'lamp', 'meadow', 'nameWell', 'column', 'potteryMarket', 'plantMarket', 'statueMarket', 'armoury', 'siegeworks', 'heal', 'lightning', 'earthquake', 'creature.fight.1', 'creature.heal'], alignment: -300, flags: { vassal: 1 }, creature: ALONG.evil[7] }, { level: 4, people: 10, catapult: 1 }),
};

/** And after seven */
export const FROM8 = {
  good: { ...FROM.good, land: 'black', creature: ALONG.good[8] },
  evil: withCompany({ ...FROM.evil, land: 'black', creature: ALONG.evil[8], tribute: 340000, alignment: -450, unlocked: [...FROM.evil.unlocked, 'cave', 'pillory', 'fire', 'strongWall', 'creature.fight.2', 'creature.fire'] }, { level: 4, people: 10, catapult: 1 }),
};

/** Every decent player keeps some people under arms and sends them against whoever comes. @param {any} Base a mayor */
const Armed = (Base) => class extends Base {
  troops(engine = false) { return [...this.p.sim.all('platoon')].filter((q) => q.god === this.p.god && (q.arm === 'catapult') === engine); }
  men() { return this.troops().reduce((n, q) => n + menOf(this.p.sim, q).length, 0); }
  order(q, x, z, at = 0) {
    if (q.target === at && at && q.order !== 'move') return;
    const cmd = { target: q.id, x, z, ...(at ? { at } : {}) };
    if (this.p.can('order', cmd)) { this.p.send('order', cmd); this.p.wait(2); }
  }
  /** Every own town gives what it can spare. */
  muster(arm, most) {
    const p = this.p, { sim } = p;
    for (const town of [...sim.all('town')].filter((t) => t.god === p.god)) {
      const { adults } = populationOf(sim, town.id), size = Math.min(40, most, adults - (town === p.town ? Math.max(this.keep, idiv(adults * (this.home ?? 0), 100)) : idiv(this.keep, 2)) - this.menFrom(town));
      if (size < (arm === 'catapult' ? 10 : this.least ?? 5)) continue;
      for (let r = 26; r <= 46; r += 4) for (const [a, b] of [[r, 0], [r, r], [0, r], [-r, r], [-r, 0], [-r, -r], [0, -r], [r, -r]]) {
        const x = town.x + a * M, z = town.z + b * M, cmd = { town: town.id, arm, size, x, z };
        if (sim.near(x, z, 11 * M, 'building').length || !p.can('muster', cmd)) continue;
        p.send('muster', cmd); p.wait(5);
        return true;
      }
    }
    return false;
  }
  menFrom(town) { return [...this.p.sim.all('person')].filter((q) => q.town === town.id && q.platoon).length; }
  /** @param {number} men what the town keeps under arms */
  watch(men) {
    const { p } = this, { sim } = p, t = p.town;
    if (!this.role) { this.role = 1; if (p.can('creatureRole', { role: 'fight' })) p.send('creatureRole', { role: 'fight' }); }
    if (this.men() < men && sim.tick >= (this.next ?? 0)) { this.next = sim.tick + 300; this.muster('sword', men - this.men()); }
    const east = sim.def.id === 'black', r = (east ? 130 : 95) * M;
    const foe = [...sim.all('platoon')].filter((q) => q.god > 0 && hostile(sim, 0, q.god) && dist2(q.x, q.z, t.x, t.z) < r * r).sort((a, b) => dist2(a.x, a.z, t.x, t.z) - dist2(b.x, b.z, t.x, t.z))[0];
    // Those who are at home meet them together; afterwards back to the centre
    const near = this.troops().filter((q) => dist2(q.x, q.z, t.x, t.z) < 120 * M * 120 * M);
    // They wait on the side the enemy comes from
    const at = east ? { x: t.x + 34 * M, z: t.z } : { x: t.x, z: t.z - 27 * M };
    for (const q of near) if (foe) this.order(q, foe.x, foe.z, foe.id); else if (!this.out && !q.busy && q.order !== 'move' && dist2(q.x, q.z, at.x, at.z) > 100 * M * M) this.order(q, at.x + ((q.id % 3) - 1) * 6 * M, at.z);
    if (foe) this.strike();
    return !!foe && dist2(foe.x, foe.z, t.x, t.z) < 80 * M * 80 * M;
  }
  /** The creature is told whom to fight, also when it is asleep: the nearest foe around its blanket. @returns {boolean} */
  strike() {
    const { p } = this, { sim } = p, c = [...sim.all('creature')].find((o) => o.god === p.god);
    if (!c || c.weak || c.act === 'faint' || c.act === 'duel' || c.leg?.ordered || /^attack/.test(c.act)) return false;
    const l = c.leash, home = (o) => !l || dist2(o.x, o.z, l.x, l.z) <= l.r * l.r;
    const e = sim.nearest(c.x, c.z, 70 * M, undefined, (o) => home(o) && ((o.kind === 'person' && o.platoon && sim.get(o.platoon)?.god > 0 && p.can('creatureUse', { target: o.id, deed: 'attack.army' })) || (o.kind === 'creature' && o.god > 0 && o.god !== p.god && hostile(sim, 0, o.god) && o.act !== 'faint' && p.can('creatureUse', { target: o.id, deed: 'attack.creature' }))));
    if (e) p.send('creatureUse', { target: e.id, deed: e.kind === 'person' ? 'attack.army' : 'attack.creature' });
    return !!e;
  }
};

/** The good town: spends material, time and tribute where they impress most (scripts/impress.mjs), and keeps people in beds and bread. */
export class Beauty extends Armed(Architect) {
  /** @param {any} p @param {number} [militia] */
  constructor(p, militia = 30) { super(p); this.keep = 12; this.militia = militia; }
  act() {
    this.watch(this.militia);
    // Back home when the site it was lent to is done
    if (this.lent && !this.p.sim.get(this.lent)?.site) { const c = this.p.buildings('centre')[0]; this.lent = 0; this.p.send('creatureRole', { role: 'fight' }); if (c) this.p.send('creatureLeash', { target: c.id }); }
    const { p } = this, n = p.numbers(), sites = p.sites();
    // Many come at once
    if (n.beds < n.total && sites.filter((b) => BUILDINGS[b.type].beds).length < 3) p.build('villa');
    if (p.town.stock.food < n.total * (p.evil ? 110 : 40) && !sites.some((b) => b.type === 'field') && p.buildings('field').length < 3 + n.total / 12) this.sow();
    super.act();
  }
  /** So many builders at a site, taken from other sites when nobody is idle */
  man(site, n) {
    const { p } = this;
    if (this.crew(site) >= n || p.appoint(site)) return;
    const one = [...p.sim.all('person')].find((q) => q.town === p.town.id && q.disciple && q.job === 'builder' && !q.door && q.place !== site.id), at = p.freeWall(site);
    if (one && p.grab(one)) p.put(at.x, at.z);
  }
  /** The creature builds where the way is too long for people. */
  lend(site) {
    const { p } = this, c = [...p.sim.all('creature')].find((o) => o.god === p.god);
    if (!c) return;
    if (c.role !== 'build') p.send('creatureRole', { role: 'build' });
    if (c.leash?.target !== site.id && p.can('creatureLeash', { target: site.id })) { p.send('creatureLeash', { target: site.id }); this.lent = site.id; return; }
    if (c.act !== 'go' && dist2(c.x, c.z, site.x, site.z) > 900 * M * M && p.can('creatureGo', { x: site.x, z: site.z + 9 * M })) p.send('creatureGo', { x: site.x, z: site.z + 9 * M });
    else if (!c.act && p.can('creatureUse', { target: site.id, deed: 'help.build' })) p.send('creatureUse', { target: site.id, deed: 'help.build' });
  }
  /** A field where there is still room, in the end far outside */
  sow() {
    const { p } = this;
    for (const [x, z] of p.rings(this.acre ?? 20, 130)) {
      const cmd = { building: 'field', x, z, rot: z > p.town.z ? 2048 : 0, w: 20 * M, d: 14 * M };
      // Not flush with the border: it moves with every death in town, also between the look and the hand
      if (!p.can('build', cmd) || !p.can('build', { ...cmd, w: cmd.w + 2 * M, d: cmd.d + 2 * M })) continue;
      this.acre = Math.max(20, idiv(Math.max(Math.abs(x - p.town.x), Math.abs(z - p.town.z)), M) - 6);
      p.hand(x, z); p.send('build', cmd); p.wait(3);
      return;
    }
    this.acre = 20;
  }
}

/**
 * The evil town: lives as well as the good one, because soldiers come from full homes, keeps a militia, and sends all it can spare against
 * one town after the other: engines and the creature for the gate, swords for the centre.
 */
export class Warlord extends Beauty {
  /** @param {any} p @param {{ first?: string[], targets: { name: string, men: number, engines?: number }[], from?: number, keep?: number, militia?: number, along?: boolean, dread?: boolean }} o from: tick of the first campaign, keep: grown-ups who stay at work, along: the creature goes in with them */
  constructor(p, o) { super(p, o.militia ?? 30); this.first = [...(o.first ?? [])]; Object.assign(this, { along: o.along, dread: o.dread, targets: o.targets, from: o.from ?? 0, keep: o.keep ?? 18, home: 40, least: 10 }); }
  builders(adults) { return idiv(adults * 2, 5); }
  /** Nothing that makes people good, and no second altar: it would swallow the wood and the builders of an hour */
  offers() { return super.offers().filter((t) => BUILDINGS[t].align <= 0); }
  /** Soldiers eat twice as much: bread comes before beauty, and a builder is taken from another site for it. */
  feed() {
    this.reap();
    const { p } = this, bare = p.sites().find((b) => b.type === 'field' && this.crew(b) < 4);
    if (!bare || p.appoint(bare)) return;
    const one = [...p.sim.all('person')].find((q) => q.town === p.town.id && q.disciple && q.job === 'builder' && !q.door && p.sim.get(q.place)?.type !== 'field'), at = p.freeWall(bare);
    if (one && p.grab(one)) p.put(at.x, at.z);
  }
  /** When the stores run low, people become farmers, builders too, until the bread is enough for the soldiers as well. */
  reap() {
    const { p } = this, n = p.numbers(), hands = (b) => [...p.sim.all('person')].filter((q) => q.place === b.id && q.job === 'farmer').length;
    if (p.town.stock.food > n.total * 40 || p.sim.tick < (this.bread ?? 0)) return;
    this.bread = p.sim.tick + 60;
    if (this.disciples('farmer') >= idiv(n.total + this.menFrom(p.town), 9)) return;
    const field = p.buildings('field').filter((b) => !b.site).map((b) => [hands(b), b]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id)[0]?.[1];
    if (!field || p.appoint(field)) return;
    const one = [...p.sim.all('person')].find((q) => q.town === p.town.id && q.disciple && q.job === 'builder' && !q.door && p.sim.get(q.place)?.type !== 'field'), at = p.freeWall(field);
    if (one && p.grab(one)) p.put(at.x, at.z);
  }
  disciples(job) { return [...this.p.sim.all('person')].filter((q) => q.town === this.p.town.id && q.disciple && q.job === job).length; }
  /** What stands in a town and around it, counted like one's own men */
  needs(goal, town) {
    const { sim } = this.p;
    let n = 0;
    for (const q of sim.all('platoon')) if (q.god > 0 && dist2(q.x, q.z, town.x, town.z) < 6400 * M * M) n += this.weight(q);
    // Who has waited long enough dares it against odds
    const f = Math.max(11, 13 - idiv(sim.tick - (this.since ?? sim.tick), 2400));
    return Math.max(idiv(goal.men * f, 13), idiv(n * f, 10));
  }
  /** A way to the centre, through a gap in the wall too */
  open(town) { const { p } = this; return reachable(p.sim, p.town.x, p.town.z + 9 * M, town.x, town.z + 9 * M); }
  weight(q) { return idiv(menOf(this.p.sim, q).length * (9 + q.level), 10); }
  force() { return this.troops().reduce((n, q) => n + this.weight(q), 0); }
  /** With bread for a long time and nobody at the sites some farmers may go: idle people are what the sites wait for. */
  relieve() {
    const { p } = this, n = p.numbers();
    if (p.town.stock.food <= n.total * 60 || !p.sites().length || this.disciples('builder') > 3 || p.idle().length || this.disciples('farmer') <= idiv(n.total, 12)) return;
    const one = [...p.sim.all('person')].find((q) => q.town === p.town.id && q.disciple && q.job === 'farmer' && !q.door), at = p.wall(p.buildings('centre')[0] ?? p.buildings('altar')[0]);
    if (one && p.grab(one)) p.put(at.x, at.z);
  }
  /** Hardly a grown-up left at work and nobody at the sites: the smallest platoon at home goes back to it, or the town never recovers. */
  recall() {
    const { p } = this, { sim } = p;
    if (this.out || sim.tick < (this.recalled ?? 0) || !p.sites().length || this.disciples('builder') || p.idle().length) return;
    this.recalled = sim.tick + 600;
    const adults = [...sim.all('person')].filter((q) => q.town === p.town.id && isAdult(sim, q)), hands = adults.filter((q) => !q.platoon).length;
    // As many as muster() leaves at home
    const q = hands < Math.max(this.keep, idiv(adults.length * this.home, 100)) && [...this.troops(), ...this.troops(true)].filter((o) => o.town === p.town.id && !o.busy).sort((a, b) => menOf(sim, a).length - menOf(sim, b).length || a.id - b.id)[0];
    if (q && p.can('disband', { target: q.id })) { p.send('disband', { target: q.id }); p.wait(5); }
  }
  /** A creature that is only sent from fight to fight loses its trust: praise right after a deed for the town */
  praise() {
    const { p } = this, c = p.creature;
    if (!c?.last || c.trust >= 500 || p.sim.tick - c.last.tick > 100 || p.sim.tick < (this.praised ?? 0) || !/^attack.(army|house|creature)|^help/.test(c.last.deed)) return;
    this.praised = p.sim.tick + 600;
    p.lesson(100, 10);
  }
  act() {
    this.feed();
    this.relieve();
    this.recall();
    this.praise();
    // Without it there are no soldiers any more: lost in a raid, it is built anew first
    if (!this.p.buildings('armoury').length && this.p.town.stock.wood > 2000) this.p.build('armoury');
    super.act();
    const { p } = this, { sim } = p, towns = [...sim.all('town')], goal = this.targets.find((t) => towns.some((o) => o.name === t.name && o.god > 0));
    if (!goal) return;
    if (this.goal !== goal.name) { this.goal = goal.name; this.since = Math.max(sim.tick, this.from); }
    const town = towns.find((q) => q.name === goal.name), engines = this.troops(true), want = this.open(town) ? 0 : goal.engines ?? 0, need = this.needs(goal, town), force = this.force();
    // Another platoon as soon as there is one to spare
    if (sim.tick >= (this.levy ?? 0) && sim.tick >= this.from - 6000) {
      this.levy = sim.tick + 300;
      const crew = engines.length < want && p.town.stock.ore >= 600;
      if (!(crew && this.muster('catapult', 10)) && !(force < need && this.muster('sword', Math.max(this.least, need - force))) && crew) this.dismount();
    }
    const near = [...sim.all('building')].filter((b) => b.town === town.id), centre = near.find((b) => b.type === 'centre'), men = this.troops(), at = this.camp(town);
    if (!centre) return;
    // Nobody sets out while the horns at home are blowing: an announced wave would find the town empty
    const coming = (sim.sys.rival?.raids ?? []).some((r) => !r.back && sim.get(r.victim)?.god === 0);
    if (!this.out && !coming && sim.tick >= this.from && force >= need && engines.filter((q) => q.ready).length >= want) { this.out = goal.name; this.storm = 0; }
    // Beaten back or a new goal: home, and once more with full ranks
    if (this.out && (this.out !== goal.name || this.men() < idiv(goal.men, 3))) { for (const q of men) this.order(q, p.town.x + 34 * M, p.town.z); this.out = ''; this.since = sim.tick; }
    // Fear is an army of its own: between two campaigns the creature shows itself before the town, day after day
    if (this.dread && !this.out && haunt(p, town)) return;
    if (this.along) this.lead(this.storm && this.out ? centre : p.buildings('centre')[0]);
    if (!this.out) return;
    const wall = near.filter((b) => b.type === 'gate').sort((a, b) => dist2(a.x, a.z, at.x, at.z) - dist2(b.x, b.z, at.x, at.z))[0], shut = !!wall && !reachable(sim, p.town.x, p.town.z + 9 * M, centre.x, centre.z + 9 * M);
    for (const q of engines) if (q.ready && q.order !== 'siege') { if (shut && dist2(q.x, q.z, at.x, at.z) < 900 * M * M) this.order(q, wall.x, wall.z, wall.id); else if (q.order !== 'move') this.order(q, at.x, at.z); }
    // They gather before the town and go in together
    const there = men.filter((q) => dist2(q.x, q.z, at.x, at.z) < 1600 * M * M).reduce((n, q) => n + menOf(sim, q).length, 0);
    if (!this.storm && !shut && there * 10 >= this.men() * 8) this.storm = 1;
    for (const q of men) if (this.storm) this.conquer(q, centre, town); else if (!q.busy && q.order !== 'move' && dist2(q.x, q.z, at.x, at.z) > 400 * M * M) this.order(q, at.x + ((q.id % 5) - 2) * 7 * M, at.z);
  }
  /** The creature goes in with them, afterwards it guards the own centre. */
  lead(centre) {
    const { p } = this, c = [...p.sim.all('creature')].find((o) => o.god === p.god);
    if (c && centre && c.leash?.target !== centre.id && p.can('creatureLeash', { target: centre.id })) p.send('creatureLeash', { target: centre.id });
    if (this.storm && this.out && !this.strike() && c?.act !== 'go' && centre && dist2(c.x, c.z, centre.x, centre.z) > 900 * M * M && p.can('creatureGo', { x: centre.x, z: centre.z + 12 * M })) p.send('creatureGo', { x: centre.x, z: centre.z + 12 * M });
  }
  /** Where the army gathers: before the town, out of reach of its arrows */
  camp(town) { const { p } = this, d = Math.max(1, isqrt(dist2(p.town.x, p.town.z, town.x, town.z))), far = 95 * M; return { x: town.x + idiv((p.town.x - town.x) * far, d), z: town.z + idiv((p.town.z - town.z) * far, d) }; }
  /** Nobody left for the engines: the greenest soldiers of the own town lay down the sword. */
  dismount() {
    const { p } = this, q = this.troops().filter((o) => o.town === p.town.id && !o.busy && o.level < 3).sort((a, b) => a.level - b.level || a.id - b.id)[0];
    if (q && p.buildings('siegeworks').some((b) => !b.site)) { p.send('disband', { target: q.id }); p.wait(5); }
  }
  /** They stay at it: a new order would begin the march again. */
  conquer(q, centre, town) {
    if (q.order === 'conquer' || (q.busy && q.order === 'attack')) return;
    const cmd = { target: q.id, at: town.id };
    if (this.p.can('order', cmd)) { this.p.send('order', cmd); this.p.wait(2); } else this.order(q, centre.x, centre.z, centre.id);
  }
}

export const relic = (p, key) => [...p.sim.all('relic')].find((r) => r.relic === key);
export const named = (p, kind, key) => [...p.sim.all(kind)].find((r) => r.named === key);
export const bring = (p, e, x, z) => { if (p.grab(e)) p.put(x, z); };
const spareRock = (p) => p.closest('rock', p.town.x, p.town.z, 120 * M, (r) => !r.named && p.can('grab', { target: r.id }));
/** How the quests are done: [good, evil] */
const HOW = {
  q1: [(p) => {
    const v = p.sim.def.volcano.vents.find((o) => !p.sim.near(o.x, o.z, 5 * M, 'rock').length);
    if (v) bring(p, spareRock(p), v.x, v.z);
  }, (p) => { bring(p, named(p, 'rock', 'plug'), p.town.x + 60 * M, p.town.z + 20 * M); p.wait(120); }],
  q2: [(p) => bring(p, relic(p, 'pillows'), 385 * M, 205 * M), (p) => bring(p, relic(p, 'pillows'), p.town.x + 3 * M, p.town.z + 10 * M)],
  q3: [(p) => {
    if (pour(p, p.sim.def.places.Pgarden)) { p.wait(80); return; }
    // Not enough mana for rain: a few people pray
    if (p.idle().length && [...p.sim.all('person')].filter((q) => q.town === p.town.id && q.job === 'worshipper').length < 4) p.appoint(p.buildings('altar')[0]);
  }],
  q4: [(p) => bring(p, lunch(p), 262 * M, 387 * M)],
  q5: [null, (p) => { const e = relic(p, 'evac'); if (e) bring(p, relic(p, 'chest'), e.x, e.z); }],
};
/** The part of the meal that has not arrived yet */
export const lunch = (p) => { const { Pcamp: c } = p.sim.def.places; return [...p.sim.all('pile')].find((e) => e.named === 'lunch' && dist2(e.x, e.z, c.x, c.z) > (12 * M) ** 2); };

export function playLand7({ evil = false, seed = 1, limit = 100 * 600, from = FROM[evil ? 'evil' : 'good'], calm = false, onStep } = {}) {
  const p = new Player(new Sim({ land: 'black', seed, options: { story: 1, from } }), { evil, limit, onStep });
  // Tezca starts nothing: shows the way itself, without his attacks
  if (calm) p.sim.gods[1].quiet = limit;
  const mayor = evil ? new Warlord(p, { first: ['siegeworks', 'cave', 'pillory'], along: true, dread: true, from: 20 * 600, targets: [{ name: 'slag', men: 30 }, { name: 'ember', men: 45, engines: 2 }] }) : new Beauty(p);
  play(p, mayor, HOW);
  return p;
}
/** Quests as soon as they are there, otherwise the town */
export function play(p, mayor, how) {
  const side = p.evil ? 1 : 0;
  while (!p.over && p.town) {
    if (!p.evil) p.welcome();
    // Whoever wants to be feared lets them wait
    else for (const g of [...p.sim.all('group')]) if (g.since && p.sim.tick - g.since > 650 && p.can('accept', { target: g.id })) { p.send('accept', { target: g.id }); p.wait(2); }
    // An altar in ruins is built anew before anybody is brought there
    if (p.buildings('altar').length) for (const q of p.quests()) how[q.id]?.[side]?.(p, mayor); else p.build('altar');
    mayor.act();
  }
}

export function report(p, name) {
  console.log(name, resultOf(p.sim) || 'open', `${Math.round(p.sim.tick / 600)} min`, JSON.stringify(impressOf(p.sim, p.town)), 'mood', p.town.mood, 'tribute', p.sim.gods[0].tribute, 'align', p.sim.gods[0].alignment);
  console.log(p.done.map(([t, id, way]) => `${Math.round(t / 60) / 10}: ${id}${way && `=${way}`}`).join('  '));
  console.log(p.buildings().map((b) => b.type + (b.site ? '*' : '')).join(' '), JSON.stringify(p.town.stock), p.rejects);
  console.log('open', p.quests().map((q) => `${q.id} ${q.progress}/${q.goal}`).join(', '));
}
/** Prints how the towns do. */
export const curve = (every = 3000) => (s) => {
  if (s.tick % every) return;
  const t = [...s.all('town')], n = (o) => [...s.all('person')].filter((q) => q.town === o.id).length;
  console.log(`${s.tick / 600} min`, t.map((o) => `${o.name} ${n(o)}${o.god ? ` (${claimOf(s, o, 0).impress}/${claimOf(s, o, 0).threshold})` : ` ${impressOf(s, o).total}`}`).join(', '), 'wood', t[0].stock.wood, 'ore', t[0].stock.ore, 'food', t[0].stock.food, 'troops', [...s.all('platoon')].map((q) => `${q.god}:${q.arm[0]}${menOf(s, q).length}/${q.level}${q.order}`).join(' '));
};

if (process.argv[1]?.endsWith('land7.js')) {
  const evil = process.argv.includes('evil'), [seed = 1, min = 100] = process.argv.filter((a) => /^\d+$/.test(a)).map(Number);
  report(playLand7({ evil, seed, calm: process.argv.includes('calm'), limit: min * 600, onStep: curve() }), evil ? 'evil' : 'good');
}
