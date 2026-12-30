// A good player who spends material, tribute and time where they impress most, a home where people need one.
// Used by the good test players and by scripts/impress.mjs.

import { BUILDINGS, crewOf, workOf } from '../../src/sim/data/buildings.js';
import { IMPRESS } from '../../src/sim/data/impress.js';
import { M, idiv } from '../../src/sim/fixed.js';
import { placeAt } from '../../src/sim/systems/impress.js';
import { priceOf } from '../../src/sim/systems/tribute.js';
import { edgeDist } from '../../src/sim/work/shape.js';
import { Mayor } from './town.js';

const FIELD = { w: 20 * M, d: 14 * M };

/** What is bought once the buildings are there, in this order: [good, evil] */
const WISHES = [
  ['heal', 'creature.build.1', 'creature.heal', 'creature.water', 'shield', 'creature.fight.1', 'creature.entertain.1', 'amphitheatre', 'creature.build.2', 'siren', 'creature.fight.2', 'strongWall', 'lightning', 'creature.entertain.2'],
  ['creature.fight.1', 'creature.heal', 'siegeworks', 'heal', 'creature.fight.2', 'fire', 'creature.fire', 'amphitheatre', 'lightning', 'strongWall', 'overgrowth', 'creature.lightning', 'highrise', 'earthquake'],
];

/** Spends where it impresses most. */
export class Architect extends Mayor {
  /** @param {import('./player.js').Player} p @param {string[]} [first] buildings that are bought and built before everything else */
  constructor(p, first = []) { super(p, { plan: [] }); this.crews = 0; this.first = [...first]; }

  /** What one more of this kind brings, roads, trees and places included. */
  gain(type) {
    const def = BUILDINGS[type], n = this.p.buildings(type).length, share = IMPRESS.place.share[def.group] ?? 1000;
    let f = 1000;
    for (let i = 0; i < n; i++) f = Math.max(550, idiv(f * def.same, 1000));
    return idiv(def.impress * f, 1000) + idiv(40 * share, 1000) + (IMPRESS.noRoad.includes(def.group) ? 0 : IMPRESS.road) + 2 * IMPRESS.tree + (def.beds ?? 0) * IMPRESS.perPlace;
  }
  /** Work is what is short; wood hardly, ore a little; every order also takes a moment of the player. */
  worth(type) { const d = BUILDINGS[type]; return idiv(this.gain(type) * 1000, idiv(d.wood, 5) + d.ore + idiv(workOf(type), 3000) + 700); }
  offers() { return Object.keys(BUILDINGS).filter((t) => { const d = BUILDINGS[t]; return d.buildable !== 0 && !d.line && t !== 'gate' && !['supply', 'war', 'dread'].includes(d.group) && !['hut', 'highrise'].includes(t); }); }

  /** Most builders among so many grown-ups, and beds beyond those that are needed; an evil player wants soldiers. */
  builders(adults) { return this.p.evil ? Math.min(this.p.sim.tick > 44 * 600 ? 4 : 8, idiv(adults, 5)) : idiv(adults * 3, 5); }
  get spareBeds() { return this.p.evil ? 25 : 12; }

  /** Tribute goes into what repays best with some material left. */
  buy() {
    const p = this.p, g = p.sim.gods[p.god], open = this.offers().filter((t) => !this.has(t) && BUILDINGS[t].tribute <= 100000);
    open.sort((a, b) => this.gain(b) * 1000 / BUILDINGS[b].tribute - this.gain(a) * 1000 / BUILDINGS[a].tribute || (a < b ? -1 : 1));
    const wish = WISHES[p.evil ? 1 : 0].find((t) => !g.unlocked.includes(t)), best = this.first.find((t) => !this.has(t)) ?? open[0] ?? wish;
    if (best && g.tribute >= priceOf(best) && p.can('unlock', { item: best })) { p.send('unlock', { item: best }); p.wait(5); }
  }
  /** Wood and ore come from people who do nothing else. */
  hire(kind, job, most) {
    const p = this.p, all = [...p.sim.all('person')].filter((q) => q.town === p.town.id && q.disciple && q.job === job).length;
    if (all >= most) return;
    const e = p.closest(kind, p.town.x, p.town.z, 100 * M, (t) => !t.named && !p.spares?.(t) && (kind === 'tree' ? t.size >= 700 : t.ore >= 300) && !p.sim.near(t.x, t.z, 20 * M, 'building').some((b) => b.town === p.town.id && b.type !== 'field'));
    if (e) p.appoint(e);
  }

  /** Trees and rocks go straight to the site that lacks most; a fifth is lost, but nobody has to carry it. @returns {boolean} */
  supply(res, most) {
    const p = this.p, lack = (b) => (b.site ? BUILDINGS[b.type][res] - b.site[res] : 0), site = p.sites().filter((b) => lack(b) >= 300).sort((a, b) => lack(b) - lack(a) || a.id - b.id)[0];
    for (let i = 0; site && i < most && lack(site) >= 150; i++) {
      const e = res === 'ore' ? p.closest('rock', site.x, site.z, 240 * M, (r) => r.ore >= 200 && !r.named && !p.spares?.(r) && p.can('grab', { target: r.id }))
        : p.closest('tree', site.x, site.z, 130 * M, (t) => t.size >= 800 && p.can('grab', { target: t.id }) && !p.sim.near(t.x, t.z, 26 * M, 'building').some((b) => b.town === p.town.id && edgeDist(b, t.x, t.z) <= IMPRESS.treeReach));
      if (!e || !p.grab(e)) return i > 0;
      const at = p.freeWall(site);
      p.put(at.x, at.z);
    }
    return !!site;
  }
  /** Looks around for a spot with a view before it sets something down that counts. */
  settle(type) {
    const p = this.p;
    let best = null, bonus = -1000, seen = 0;
    for (const [x, z] of p.rings(14, 120)) {
      const cmd = { building: type, x, z, rot: z > p.town.z ? 2048 : 0 };
      if (!p.can('build', cmd)) continue;
      const v = placeAt(p.sim, type, x, z);
      if (v > bonus) { bonus = v; best = cmd; }
      if (++seen >= (BUILDINGS[type].group === 'decor' ? 20 : 60)) break;
    }
    if (!best) return false;
    p.hand(best.x, best.z); if (!p.can('build', best)) return false; p.send('build', best); p.wait(3);
    return true;
  }

  act() {
    const p = this.p, n = p.numbers(), s = p.town.stock, from = p.sim.tick, fields = p.buildings('field').length;
    let sites = p.sites();
    this.buy();
    // Whoever is made a builder stays one and works with all their strength
    const crews = [...p.sim.all('person')].filter((q) => q.town === p.town.id && q.disciple && q.job === 'builder').length;
    const open = sites.sort((a, b) => a.id - b.id).find((b) => this.crew(b) < idiv(crewOf(b.type) * 2, 3));
    if (open && crews < this.builders(n.adults)) p.appoint(open);
    if (++this.crews % 6 === 0) { if (s.wood < 5000) this.hire('tree', 'forester', idiv(n.adults, 7)); this.hire('rock', 'miner', idiv(n.adults, 10)); }
    this.dismiss(8);
    sites = p.sites();
    if (sites.length < 2 + idiv(n.total, 30)) {
      const due = (res) => sites.reduce((a, b) => a + BUILDINGS[b.type][res] - b.site[res], 0), wood = s.wood - due('wood'), ore = s.ore - due('ore');
      // A site that still waits for ore does not make things too dear that need none
      const pays = (t) => wood >= BUILDINGS[t].wood && Math.max(0, ore) >= BUILDINGS[t].ore, coming = sites.reduce((a, b) => a + (BUILDINGS[b.type].beds ?? 0), 0);
      const homes = n.beds + coming < n.total + this.spareBeds, all = this.offers().filter((t) => this.has(t) && !!BUILDINGS[t].beds === homes && !(this.full?.[t] > p.sim.tick)).sort((a, b) => this.worth(b) - this.worth(a));
      // No room left for a field near the town: life goes on, instead of trying nothing else until the stores are full
      const hungry = s.food < n.total * 25 && fields < 2 + n.total / 15 && !sites.some((b) => b.type === 'field');
      if (!hungry || !p.build('field', { from: 20, size: FIELD })) {
        // The best one is worth waiting for, but never with empty hands
        const best = all[0], must = this.first[0];
        if (must && this.has(must)) { if (pays(must) && this.settle(must)) this.first.shift(); } else {
          const type = best && pays(best) ? best : all.find((t) => pays(t) && (this.worth(t) * 10 > this.worth(best) * 7 || wood > BUILDINGS[best].wood + 1500));
          // No room for it: something else has its turn, and in a few minutes there is another look
          if (type && !this.settle(type)) (this.full ??= {})[type] = p.sim.tick + 1800;
        }
      }
      this.saving = all[0];
    }
    if (!this.supply('ore', 2) && s.ore < 1500) this.quarry();
    if (!this.supply('wood', 3) && s.wood < 4000) this.chop();
    this.adorn(3);
    p.wait(Math.max(12, 30 - (p.sim.tick - from)));
  }
}
