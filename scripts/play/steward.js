// The town of a player who follows the walkthrough, from land 3 on: beds, bread, material, then what impresses, always a few sites at a time.
// Troops as the text has them: a flag here, everybody to that town, creature in front.

import { M, dist, idiv } from '../../src/sim/fixed.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { IMPRESS } from '../../src/sim/data/impress.js';
import { menOf, platoonsOf } from '../../src/sim/systems/army/roster.js';
import { placeAt } from '../../src/sim/systems/impress.js';
import { edgeDist } from '../../src/sim/work/shape.js';
import { inInfluence } from '../../src/sim/systems/influence.js';
import { FIND, MENU } from './reader.js';
import { send } from './story.js';

export class Steward {
  /**
   * @param {import('./reader.js').Reader} p
   * @param {{ sites?: number, helpers?: number, spare?: number, trees?: number, pray?: number, bread?: number, plan?: string[], then?: string[], shop?: string[], reach?: number }} [o]
   * spare: beds ahead, trees: planted beside every building that counts, bread: food per head, plan: in this order, then: in turn for ever, shop: bought in this order as tribute allows,
   * home: what they live in once it is bought,
   * direct: trees and rocks go straight to the site (a fifth is lost), foresters, miners: one for so many grown-ups, crew: percent of the grown-ups who build
   */
  constructor(p, { sites = 4, helpers = 7, spare = 6, trees = 3, pray = 3, bread = 25, plan = [], then = ['altar', 'temple'], shop = [], reach = 110, direct = true, foresters = 8, miners = 12, crew = 60, scoop = true, late = false, per = 40, home = 'villa' } = {}) {
    Object.assign(this, { home, late, per, scoop, direct, foresters, miners, crew, p, sites, helpers, spare, trees, pray, bread, then, reach, keep: 0, plan: [...plan], shop: [...shop], paved: new Set(), green: new Map(), turn: 0, lent: 0 });
  }
  working(job) { return [...this.p.sim.all('person')].filter((q) => q.town === this.p.town.id && q.disciple && q.job === job); }

  /** Moves the outline about until the number beside it is good, then lets go. @returns {any} the site */
  settle(type) {
    const { p } = this;
    let best = null, bonus = -1000, seen = 0;
    p.wait(MENU);
    if (type === 'field') return p.build('field', { from: 20, size: { w: 20 * M, d: 14 * M } }) ? p.sites().at(-1) : null;
    for (const [x, z] of p.rings(BUILDINGS[type].beds ? 12 : 14, this.reach)) {
      const cmd = { building: type, x, z, rot: z > p.town.z ? 2048 : 0 };
      if (!p.can('build', cmd)) continue;
      const v = placeAt(p.sim, type, x, z) - idiv(dist(x, z, p.town.x, p.town.z), M);
      if (v > bonus) { bonus = v; best = cmd; }
      if (++seen >= (BUILDINGS[type].beds ? 1 : 25)) break;
    }
    if (!best) return null;
    p.hand(best.x, best.z);
    if (!p.can('build', best)) return null;
    p.send('build', best); p.wait(3);
    return p.sites().at(-1);
  }
  /** A site from the menu with material and helpers. @returns {boolean} */
  raise(type, helpers = this.helpers) {
    const { p } = this, B = BUILDINGS[type];
    // keep: ore that is saved for soldiers
    if (!p.has(type) || (B.ore && this.keep && p.town.stock.ore - Math.max(0, p.lack('ore') + p.town.stock.ore) < B.ore + this.keep)) return false;
    // What lies in the store is carried by the builders; without ore in the land nothing is begun that needs it
    const free = (res) => p.town.stock[res] - Math.max(0, p.lack(res) + p.town.stock[res]), full = free('wood') >= B.wood + 1500 && free('ore') >= B.ore;
    if (B.ore && free('ore') < B.ore && p.sim.near(p.town.x, p.town.z, 240 * M, 'rock').reduce((a, e) => a + (e.named || !p.can('grab', { target: e.id }) ? 0 : e.ore), 0) < B.ore) return false;
    if (this.direct && full) { const site = this.settle(type); if (!site) return false; p.crewUp(site, helpers); return true; }
    if (this.direct) { const site = this.settle(type); if (!site) return false; p.crewUp(site, Math.min(helpers, 3)); if (B.wood > 400) { if (this.scoop) { this.pourOn(site, 'wood'); if (B.ore) this.pourOn(site, 'ore'); } p.deliver(site, 9); } p.crewUp(this.p.sim.get(site.id)?.site ? site : null, Math.min(p.idle().length, helpers - 3)); return true; }
    if (B.ore && p.town.stock.ore - Math.max(0, p.lack('ore') + p.town.stock.ore) < B.ore && !p.mine(B.ore + Math.max(0, p.lack('ore') + p.town.stock.ore))) return false;
    p.timber(B.wood + Math.max(0, p.lack('wood') + p.town.stock.wood));
    const site = this.settle(type);
    if (!site) return false;
    p.crewUp(site, helpers);
    return true;
  }
  /** The hand held over tree after tree until it is full, then the whole load poured onto the site */
  pourOn(site, res) {
    const { p } = this, h = p.sim.gods[p.god].hand, b = p.sim.get(site.id), want = Math.min(3000, Math.trunc((BUILDINGS[site.type][res] - (b?.site?.[res] ?? 0)) * 1.25));
    if (!b?.site || want < 300) return;
    p.notice();
    for (let i = 0; i < 9 && h.amount < want && !p.over; i++) {
      const e = p.closest(res === 'ore' ? 'rock' : 'tree', h.amount ? h.x : b.x, h.amount ? h.z : b.z, 160 * M, (t) => p.loose(t) && (res === 'ore' ? t.ore >= 200 : t.size >= 700 && !p.sim.near(t.x, t.z, 26 * M, 'building').some((n) => n.town === p.town.id && edgeDist(n, t.x, t.z) <= IMPRESS.treeReach)) && inInfluence(p.sim, p.god, t.x, t.z));
      if (!e) break;
      p.wait(i ? 5 : FIND); p.hand(e.x, e.z); if (!i) p.wait(12);
      if (!p.can('scoop', { target: e.id, on: 1 })) break;
      p.send('scoop', { target: e.id, on: 1 }); p.wait(2);
      for (let k = 0; k < 60 && h.scoop && h.amount < want; k++) p.wait(1);
      if (h.scoop) { p.send('scoop', { target: e.id, on: 0 }); p.wait(1); }
    }
    if (!h.amount) return;
    const at = p.freeWall(b);
    p.hand(at.x, at.z);
    if (!p.can('pour', { on: 1 })) { p.send('shake'); p.wait(2); return; }
    p.send('pour', { on: 1 });
    for (let k = 0; k < 80 && h.amount; k++) p.wait(1);
  }
  /** Somebody beside a tree or rock: from now on wood or ore comes by itself */
  hire(kind) {
    const { p } = this, e = p.closest(kind, p.town.x, p.town.z, 110 * M, (t) => p.loose(t) && (kind === 'tree' ? t.size >= 700 : t.ore >= 300) && !p.sim.near(t.x, t.z, 20 * M, 'building').some((b) => b.town === p.town.id && b.type !== 'field'));
    if (e) { p.wait(FIND); p.appoint(e); }
  }
  /** One tree more beside a finished building */
  plant() {
    const { p } = this;
    for (const b of p.buildings()) {
      if (b.site || BUILDINGS[b.type].line || ['field', 'gate', 'centre'].includes(b.type) || (this.green.get(b.id) ?? 0) >= this.trees) continue;
      this.green.set(b.id, (this.green.get(b.id) ?? 0) + 1);
      const w = idiv(b.w, 2) + 2500, d = idiv(b.d, 2) + 2500;
      for (const [x, z] of [[b.x + w, b.z - d], [b.x - w, b.z - d], [b.x + w, b.z + d], [b.x - w, b.z + d], [b.x, b.z - d]]) {
        if (!p.sim.terrain.inside(x, z) || p.sim.terrain.isWater(x, z) || p.sim.near(x, z, 3500, 'tree').length || p.sim.near(x, z, 26 * M, 'building').some((n) => edgeDist(n, x, z) < 1700)) continue;
        const t = p.closest('tree', x, z, 90 * M, (e) => e.size >= 400 && p.can('grab', { target: e.id }) && !p.sim.near(e.x, e.z, 26 * M, 'building').some((n) => n.town === p.town.id && edgeDist(n, e.x, e.z) <= IMPRESS.treeReach));
        if (t) p.carry(t, x, z);
        return true;
      }
    }
    return false;
  }
  /** One round: who waits, what burns, what is missing, what comes next; takes at least a second */
  act() {
    if (!this.p.town || this.p.over) return;
    const { p } = this, n = p.numbers(), s = p.town.stock, from = p.sim.tick, sites = p.sites(), busy = (t) => sites.some((b) => b.type === t);
    p.back(); p.notice();
    // Who wants to be feared lets them stand for a minute
    if (this.late) { for (const g of [...p.sim.all('group')]) if (g.since && p.sim.tick - g.since > 620 && p.can('accept', { target: g.id })) { p.wait(5); p.send('accept', { target: g.id }); p.wait(2); } } else p.welcome();
    if (this.shop.length && p.buy(this.shop[0])) this.shop.shift();
    if (this.working('worshipper').length < this.pray && p.minute > 1.5 && p.buildings('altar').length) { p.wait(FIND); p.appoint(p.buildings('altar')[0]); }
    const farmers = this.working('farmer').length + this.working('farmhand').length;
    if (s.food < n.total * this.bread && farmers < idiv(n.total + this.men(), 10)) { const f = p.buildings('field').filter((b) => !b.site).sort((a, b) => this.at(a) - this.at(b))[0]; if (f) { p.wait(FIND); p.appoint(f); } }
    if (this.foresters && n.adults > 24 && this.working('forester').length < idiv(n.adults, this.foresters)) this.hire('tree');
    if (this.miners && n.adults > 24 && this.working('miner').length < idiv(n.adults, this.miners)) this.hire('rock');
    if (p.supplySites()) return;
    if (sites.length < this.sites + idiv(n.total, this.per)) {
      const beds = sites.reduce((a, b) => a + (BUILDINGS[b.type].beds ?? 0), 0);
      if (n.beds + beds < n.total + this.spare) { if (!p.has(this.home) || !this.raise(this.home, 4)) this.raise('villa', 4); }
      else if (s.food < n.total * this.bread && !busy('field')) this.raise('field', 3);
      else {
        const i = this.plan.findIndex((t) => p.has(t)), type = i >= 0 ? this.plan[i] : this.then.filter((t) => p.has(t))[this.turn++ % this.then.filter((t) => p.has(t)).length];
        // What cannot be had now is put off, not waited for
        const ok = this.raise(type);
        if (i >= 0) { this.plan.splice(i, 1); if (!ok) this.plan.push(type); }
        if (!ok) this.missed = (this.missed ?? 0) + 1; else this.missed = 0;
        if (!ok && this.missed > 2) { this.missed = 0; this.raise('altar'); }
      }
    } else { const thin = sites.find((b) => this.at(b) < (BUILDINGS[b.type].beds || b.type === 'field' ? 3 : 5)); if (thin && this.working('builder').length * 100 < n.adults * this.crew) { p.wait(FIND); p.appoint(thin); } }
    const b = p.buildings().find((e) => !e.site && !this.paved.has(e.id) && !['field', 'centre', 'gate', 'wall'].includes(e.type));
    if (b) { this.paved.add(b.id); p.street(b); } else this.plant();
    p.wait(Math.max(0, 10 - (p.sim.tick - from)));
  }
  at(b) { return [...this.p.sim.all('person')].filter((q) => q.place === b.id && q.disciple).length; }

  // ---------- troops ----------

  platoons(arm) { return platoonsOf(this.p.sim, this.p.god).filter((q) => !arm || q.arm === arm); }
  men(arm) { return this.platoons(arm).reduce((n, q) => n + menOf(this.p.sim, q).length, 0); }
  /** Foreign soldiers around a place, metres */
  foes(at, r) { return [...this.p.sim.all('platoon')].filter((q) => q.god !== this.p.god && q.god >= 0 && dist(q.x, q.z, at.x, at.z) < r * M).flatMap((q) => menOf(this.p.sim, q)); }
  /** Take a flag from the armoury and put it down. @returns {boolean} */
  muster(arm, size, at) {
    const { p } = this;
    for (const [x, z] of [[0, 0], [8, 0], [0, 8], [-8, 0], [0, -8], [16, 0], [-16, 0], [0, 16], [0, -16], [16, 16], [-16, -16]]) {
      const cmd = { town: p.town.id, arm, size, x: at.x + x * M, z: at.z + z * M };
      if (!p.can('muster', cmd)) continue;
      p.wait(FIND); p.send('muster', cmd); p.wait(5);
      return true;
    }
    return false;
  }
  /** Everybody goes there, side by side; `town`: takes it */
  march(to, town = null) {
    const { p } = this;
    this.platoons().filter((q) => q.arm !== 'catapult').forEach((q, i) => {
      if (town) { if (q.order !== 'conquer' && p.can('order', { target: q.id, at: town.id })) { p.wait(5); p.send('order', { target: q.id, at: town.id }); } return; }
      const x = to.x + (i % 3 - 1) * 12 * M, z = to.z + idiv(i, 3) * 10 * M;
      if (q.order === 'move' || dist(q.x, q.z, x, z) < 8 * M || !p.can('order', { target: q.id, x, z })) return;
      p.wait(5); p.send('order', { target: q.id, x, z });
    });
  }
  gathered(at, r = 26) { return this.platoons().reduce((n, q) => n + (dist(q.x, q.z, at.x, at.z) < r * M ? menOf(this.p.sim, q).length : 0), 0); }
  /** The creature goes for the closest soldier. @returns {boolean} */
  sic(foes) {
    const { p } = this, c = p.creature;
    if (!c || !foes.length || /^attack|faint/.test(c.act)) return false;
    for (const q of [...foes].sort((a, b) => dist(a.x, a.z, c.x, c.z) - dist(b.x, b.z, c.x, c.z) || a.id - b.id)) { const cmd = { target: q.id, deed: 'attack.army' }; if (p.can('creatureUse', cmd)) { p.wait(FIND); p.send('creatureUse', cmd); p.wait(2); return true; } }
    return false;
  }
  /** Leash for the creature, set only when it changes */
  leash(at, role) { if (this.post === `${at.x} ${at.z} ${role}`) return; this.post = `${at.x} ${at.z} ${role}`; this.p.wait(FIND); send(this.p, at, role); }
}
