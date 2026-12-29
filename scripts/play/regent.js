// A practised player for lands 4 to 6: the architect, who also has quests, guests and enemies on his mind.

import { M, dist, idiv } from '../../src/sim/fixed.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { thresholdOf } from '../../src/sim/systems/convert.js';
import { hostile } from '../../src/sim/relations.js';
import { menOf } from '../../src/sim/systems/army.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { impressOf } from '../../src/sim/systems/impress.js';
import { priceOf } from '../../src/sim/systems/tribute.js';
import { Architect } from './architect.js';

export class Regent extends Architect {
  /** @param {import('./player.js').Player} p @param {{ shop?: string[], keep?: number }} [o] keep: ore that is not for building */
  constructor(p, { shop = [], keep = 0 } = {}) { super(p); Object.assign(this, { shop, keep }); }

  /** What is kept back for something bigger does not exist for the architect. */
  offers() { return super.offers().filter((t) => !this.keep || BUILDINGS[t].ore <= Math.max(0, this.p.town.stock.ore - this.keep)); }
  /** A few rocks stay where they are: somebody always wants one thrown, until all four quests are done. */
  get reserve() { return new Set(this.p.done.map((d) => d[1]).filter((id) => /^q\d$/.test(id))).size < 4 ? 8 : 0; }
  supply(res, most) { return res === 'ore' && this.rocks() <= this.reserve ? false : super.supply(res, most); }
  rocks() { let n = 0; for (const e of this.p.sim.all('rock')) if (e.ore > 0) n++; return n; }
  builders(adults) { return idiv(adults * 3, 5); }
  get spareBeds() { return 12; }
  count(type) { return this.p.buildings(type).length; }

  /** Place a building near the last one of its kind; the search goes on farther out than that of the mayor. @returns {boolean} */
  put(type, { from = 12, size = {} } = {}) {
    const p = this.p, B = BUILDINGS[type], seen = (this.far ??= {}), key = B.w > 14 * M ? 'big' : B.w > 7 * M ? 'middle' : 'small';
    for (const [x, z] of p.rings(Math.max(from, seen[key] ?? 0), 150)) {
      const cmd = { building: type, x, z, rot: z > p.town.z ? 2048 : 0, ...size };
      if (!p.can('build', cmd)) continue;
      const r = Math.trunc(Math.max(Math.abs(x - p.town.x), Math.abs(z - p.town.z)) / M);
      if (type !== 'field') seen[key] = r;
      p.hand(x, z); p.send('build', cmd); p.wait(3);
      return true;
    }
    delete seen[key];
    (this.bad ??= {})[type] = p.sim.tick + 1500;
    return false;
  }

  disciples(job) { let n = 0; for (const q of this.p.sim.all('person')) if (q.town === this.p.town.id && q.disciple && q.job === job) n++; return n; }

  /** Disciples who are no longer needed go back to the others. */
  spare(job, most) {
    const p = this.p, all = [...p.sim.all('person')].filter((q) => q.town === p.town.id && q.job === job && q.disciple);
    if (all.length <= most) return;
    const c = p.wall(p.buildings('centre')[0] ?? p.buildings('altar')[0]);
    if (p.grab(all.find((q) => !q.door))) p.put(c.x, c.z);
  }

  act() {
    const p = this.p;
    if (!p.evil) p.welcome();
    else for (const g of [...p.sim.all('group')]) if (g.since && p.sim.tick - g.since > 650 && p.can('accept', { target: g.id })) { p.send('accept', { target: g.id }); p.wait(2); }
    if (p.town.stock.ore < this.keep + 1500) this.haul();
    this.spare('worshipper', this.pious ?? 10);
    if (this.pious && p.idle().length > 10 && this.disciples('worshipper') < this.pious) p.appoint(p.buildings('altar')[0]);
    // A big town needs more fields than there is room for near its centre
    const n = p.numbers().total;
    if (p.town.stock.food < n * 25 && this.count('field') < 2 + n / 15 && !p.sites().some((b) => b.type === 'field') && !(this.bad?.field > p.sim.tick)) this.put('field', { from: 20, size: { w: 20 * M, d: 14 * M } });
    super.act();
  }
  /** A rock into the store */
  haul() {
    if (!this.p.buildings('centre').length || this.rocks() <= this.reserve) return;
    const p = this.p, c = p.wall(p.buildings('centre')[0]);
    // Outside the influence the hand still works for a few seconds
    const r = p.closest('rock', p.town.x, p.town.z, 330 * M, (e) => e.ore > 0 && p.can('grab', { target: e.id }));
    if (r && p.grab(r)) p.put(c.x, c.z);
  }

  /** Buy the first thing on the list; what costs much waits until it can be paid, cheaper things behind it do not. */
  buy() {
    const g = this.p.sim.gods[this.p.god], i = this.shop.findIndex((item) => g.unlocked.includes(item) || (g.tribute >= (priceOf(item) ?? 0) && this.p.can('unlock', { item })));
    if (i < 0) { if (!this.shop.length) super.buy(); return; }
    const [item] = this.shop.splice(i, 1);
    if (!g.unlocked.includes(item)) { this.p.send('unlock', { item }); this.p.wait(5); }
  }
  /** Lift whatever lies there, wherever that is, and set it down. @returns {boolean} */
  carry(e, x, z) { if (!this.p.grab(e)) return false; this.p.put(x, z); return true; }

  /** Let something fall from a few metres above a place; that works beyond the border as well. @returns {boolean} */
  drop(e, x, z, high = 8) {
    const p = this.p;
    if (!e || !p.grab(e)) return false;
    p.hand(x, z);
    p.send('release', { x, y: p.sim.terrain.heightAt(x, z) + high * M, z, vx: 0, vy: -100, vz: 0 });
    p.wait(30);
    return true;
  }

  /** Point of the own influence on the straight line to a place that is closest to it, and the throw from there. @returns {any} null if too far */
  aim(x, z) {
    const p = this.p;
    let from = null;
    for (let k = 20; k > 0 && !from; k--) { const q = { x: p.town.x + idiv((x - p.town.x) * k, 20), z: p.town.z + idiv((z - p.town.z) * k, 20) }; if (p.sim.cache.influence.has(0, q.x, q.z)) from = q; }
    const far = from ? dist(from.x, from.z, x, z) : 0;
    if (!from || far > 130 * M) return null;
    const ticks = Math.max(20, idiv(far, 2900)), ground = p.sim.terrain.heightAt(from.x, from.z), y = Math.max(0, ground) + 10 * M;
    return { x: from.x, y, z: from.z, vx: idiv(x - from.x, ticks), vz: idiv(z - from.z, ticks), vy: idiv(-y, ticks) + 49 * ticks };
  }
  /** Throw a thing at a place outside the own influence */
  toss(e, x, z) {
    const p = this.p, a = this.aim(x, z);
    if (!e || !a || !p.grab(e)) return false;
    p.hand(a.x, a.z); p.send('release', a); p.wait(60);
    return true;
  }

  /** Somebody for the basin of the altar */
  sacrifice() { const p = this.p, q = p.idle().at(-1), a = p.buildings('altar')[0]; if (q && a && p.grab(q)) p.put(a.x, a.z); }

  // ---------- war ----------

  platoons(arm) { return [...this.p.sim.all('platoon')].filter((q) => q.god === 0 && (!arm || q.arm === arm)); }
  /** Call men to arms at a place. @returns {boolean} */
  muster(arm, size, x, z) {
    const cmd = { town: this.p.town.id, arm, size, x, z };
    // Open ground can be a slope or a pond: then the next spot around the town that takes a flag
    if (this.p.sim.check({ type: 'muster', god: 0, ...cmd }) === 'err.army.place') for (const [a, b] of this.p.rings(24, 60)) if (!this.p.sim.check({ type: 'muster', god: 0, ...cmd, x: a, z: b })) { cmd.x = a; cmd.z = b; break; }
    if (!this.p.can('muster', cmd)) { this.why = this.p.sim.check({ type: 'muster', god: 0, ...cmd }); return false; }
    this.p.send('muster', cmd); this.p.wait(3);
    return true;
  }
  /** Men under arms from a minute on, and the creature against whoever comes close */
  guard(from, most = 40) {
    const p = this.p, { sim } = p, min = sim.tick / 600;
    if (min < from || !this.has('armoury')) return;
    if (!p.buildings('armoury').length) { if (!p.sites().some((b) => b.type === 'armoury')) this.put('armoury'); return; }
    const mine = this.platoons('sword'), men = mine.reduce((n, q) => n + menOf(sim, q).length, 0), want = Math.min(most, idiv(p.numbers().adults, 3));
    if (men < want - 6 && !mine.some((q) => menOf(sim, q).length < q.want)) { const spot = p.clearing(8 * M); if (spot) this.muster('sword', want - men, spot.x, spot.z); }
    const foe = [...sim.all('platoon')].filter((q) => q.god !== 0 && hostile(sim, 0, q.god) && menOf(sim, q).length).map((q) => [dist(q.x, q.z, p.town.x, p.town.z), q]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id)[0], c = p.creature;
    if (foe && foe[0] > 45 * M && foe[0] < 150 * M && sim.tick >= (this.bolt ?? 0) && p.can('prepare', { miracle: 'lightning' })) {
      const a = this.aim(foe[1].x, foe[1].z);
      if (a) { this.bolt = sim.tick + 80; p.hand(a.x, a.z); p.send('prepare', { miracle: 'lightning' }); p.wait(2); p.send('miracle', { mode: 'throw', ...a }); p.wait(20); }
    }
    for (const q of mine) if (foe?.[0] < 110 * M) { if (q.target !== foe[1].id) this.order(q, foe[1]); } else if (dist(q.x, q.z, p.town.x, p.town.z) > 70 * M && !q.order) this.order(q, null, p.town.x, p.town.z - 40 * M);
    if (c) { const role = foe?.[0] < 130 * M ? 'fight' : 'free'; if (c.role !== role && p.can('creatureRole', { role })) p.send('creatureRole', { role }); }
  }
  order(q, at, x, z) { const cmd = { target: q.id, ...(at ? { at: at.id } : { x, z }) }; if (this.p.can('order', cmd)) { this.p.send('order', cmd); this.p.wait(2); } }
}

export const townOf = (sim, name) => [...sim.all('town')].find((t) => t.name === name);

/** From the command line: [evil] [seed] [minutes] */
export function run(play) {
  const evil = process.argv.includes('evil'), [seed = 1, min = 104] = process.argv.filter((a) => /^\d+$/.test(a)).map(Number), t = Date.now();
  const p = play({ evil, seed, limit: min * 600, onStep: (s) => { if (s.tick % 3000 === 0) console.log(report(s)); for (const e of s.events) if (['creatureFaint', 'stance', 'townTaken', 'defected', 'platoonLost', 'mustering'].includes(e.type)) console.log(s.tick / 600, JSON.stringify(e)); } });
  const count = {};
  for (const b of p.town ? p.buildings() : []) count[b.type] = (count[b.type] ?? 0) + 1;
  console.log(resultOf(p.sim) || 'open', `${Math.round(p.sim.tick / 600)} min`, Date.now() - t, 'ms', JSON.stringify(count));
  console.log(p.done.map(([k, id, way]) => `${Math.round(k / 60) / 10}: ${id}${way && `=${way}`}`).join('  '), p.rejects, p.says.join(' '));
}

/** One line about the state of a land */
export function report(sim) {
  const t = [...sim.all('town')], heads = {};
  for (const q of sim.all('person')) heads[q.town] = (heads[q.town] ?? 0) + 1;
  const o = t.find((x) => x.god === 0);
  return `${Math.round(sim.tick / 600)} min ${t.map((x) => `${x.name} ${heads[x.id] ?? 0}`).join(', ')} | impress ${impressOf(sim, o).total} mood ${o.mood} stock ${o.stock.food}/${o.stock.wood}/${o.stock.ore} tribute ${sim.gods[0].tribute} align ${sim.gods[0].alignment} mana ${sim.gods[0].mana} | needs ${t.filter((x) => x.god !== 0).map((x) => `${x.name} ${thresholdOf(sim, x, 0)}`).join(', ')}`;
}
