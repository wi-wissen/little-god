// A player who follows the walkthrough of the website, at the pace of a person: looks for things, reads what is said, goes through menus.
// Used by guide1.js … guide8.js; nothing here is cleverer than the text of the page.

import { M } from '../../src/sim/fixed.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { priceOf } from '../../src/sim/systems/tribute.js';
import { impressOf } from '../../src/sim/systems/impress.js';
import { inInfluence } from '../../src/sim/systems/influence.js';
import { claimOf } from '../../src/sim/systems/convert.js';
import { Player } from './player.js';

/** Ticks (100 ms) a person needs: to look for a thing and move there, to read what somebody says, to go through a menu */
export const MOVE = 12, FIND = 15, READ = 60, MENU = 50;

export class Reader extends Player {
  hand(x, z, ticks = MOVE) { super.hand(x, z, Math.max(ticks, MOVE)); }
  /** Look for a thing, take it, carry it, set it down */
  carry(e, x, z) { this.notice(); this.wait(FIND); if (!this.grab(e)) return false; this.put(x, z); return true; }
  read() { this.wait(READ); }
  /** Something that cannot wait (urgent, set by the land) comes before the next thing to carry */
  notice() { if (this.urgent && !this.alarmed) { this.alarmed = true; this.urgent(); this.alarmed = false; } }
  named(who) { return [...this.sim.all('person')].find((p) => p.named === who); }
  /** Beyond the border the hand has only a moment: back over the own land it is good for the next grip */
  back() { if (!this.town) return; const h = this.sim.gods[this.god].hand; if (!inInfluence(this.sim, this.god, h.x, h.z)) super.hand(this.town.x, this.town.z, 3); }
  /** Rocks that a quest still needs stay where they are (stays, set by the land) */
  loose(e) { return !e.named && !this.stays?.(e); }
  open(id) { return this.quests().some((q) => q.id === id); }
  count(job) { return [...this.sim.all('person')].filter((p) => p.job === job && p.disciple).length; }
  /** Villa from the menu, next to the square, and four people beside it */
  villa(helpers = 4) {
    this.wait(MENU);
    if (!this.build('villa')) return false;
    const site = this.sites().at(-1);
    for (let i = 0; i < helpers && !this.over; i++) { this.wait(FIND); this.appoint(site); }
    return true;
  }
  field() { this.wait(MENU); return this.build('field', { from: 20, size: { w: 20 * M, d: 14 * M } }); }
  /** A tree carried to the town centre */
  fell() { this.notice(); this.wait(FIND); this.bringTree(); }
  /** One woman and one man set down close to each other on free grass */
  couple(from = this.idle()) {
    this.wait(FIND);
    const woman = from.find((p) => p.sex === 1), man = from.find((p) => p.sex === 0), spot = this.clearing(5 * M);
    if (!woman || !man || !spot || !this.grab(woman)) return false;
    this.put(spot.x, spot.z);
    this.wait(FIND);
    if (!this.grab(man)) return false;
    this.put(woman.x + 600, woman.z);
    return true;
  }
  /** The four who come up from the beach after six minutes */
  guests() { return this.idle().filter((p) => !this.first.has(p.id)); }
  until(fits, most, what = () => this.wait(10)) { const end = this.sim.tick + most; while (!this.over && !fits() && this.sim.tick < end) { this.notice(); what(); } return fits(); }

  /** Extra tribute: ten seconds of praise while the creature does something the town likes. @returns {boolean} */
  praise() {
    const good = ['help.wood', 'help.food', 'help.ore', 'help.build', 'help.water', 'dance', 'greet'], fits = () => good.includes(this.creature?.act);
    if (!this.until(fits, 600)) return false;
    this.wait(5); this.lesson(8, 130);
    return true;
  }

  // ---------- from land 2 on ----------

  /** Twice a day a look at the creature: a few slow strokes, and if it is hungry it is sent home to the town centre to eat. Away from home it forgets to */
  care(every = 2400) {
    const c = this.creature;
    if (!c || this.over || c.fight || ['faint', 'sleep'].includes(c.act) || this.sim.tick < (this.cared ?? 2400)) return;
    this.cared = this.sim.tick + every; this.back(); this.wait(FIND);
    this.lesson(10, 40);
    const b = this.buildings('centre')[0];
    if (b && c.needs.food < 200 && this.sim.tick % 4800 >= 2400 && this.can('creatureUse', { target: b.id })) { this.send('creatureUse', { target: b.id }); this.wait(2); }
  }

  get minute() { return this.sim.tick / 600; }
  get impress() { return impressOf(this.sim, this.town)?.total ?? 0; }
  place(name) { return this.sim.def.places[name]; }
  other(name) { return [...this.sim.all('town')].find((t) => t.name === name); }
  claim(name) { const t = this.other(name); return t ? claimOf(this.sim, t, this.god) : null; }
  heads(name) { const t = this.other(name); return t ? [...this.sim.all('person')].filter((p) => p.town === t.id).length : 0; }
  has(type) { return !BUILDINGS[type]?.tribute || this.sim.gods[this.god].unlocked.includes(type); }
  /** Spend tribute if there is enough */
  buy(item) {
    const g = this.sim.gods[this.god];
    if (g.unlocked.includes(item)) return true;
    if (g.tribute < (priceOf(item) ?? 0) || !this.can('unlock', { item })) return false;
    this.wait(MENU); this.send('unlock', { item }); this.wait(3);
    return true;
  }
  /** Rocks carried to the town centre until there is so much ore. reach: how far they are fetched from, metres. @returns {boolean} */
  mine(ore, most = 4, reach = 240) {
    for (let i = 0; i < most && this.town.stock.ore < ore && !this.over; i++) {
      const c = this.wall(this.buildings('centre')[0]), r = this.closest('rock', this.town.x, this.town.z, reach * M, (e) => e.ore >= 200 && this.loose(e) && this.can('grab', { target: e.id }));
      if (!r) return false;
      this.carry(r, c.x, c.z);
    }
    return this.town.stock.ore >= ore;
  }
  /** Trees carried to the town centre until there is so much wood */
  timber(wood, most = 8) { for (let i = 0; i < most && this.town.stock.wood < wood && !this.over; i++) this.fell(); return this.town.stock.wood >= wood; }
  /** One building near the square, material from the hand first, helpers beside the site. @returns {boolean} */
  raise(type, helpers = 4, from = 12) {
    const B = BUILDINGS[type];
    if (!this.has(type) || !this.timber(B.wood + Math.max(0, this.lack('wood') + this.town.stock.wood)) || (B.ore && !this.mine(B.ore + Math.max(0, this.lack('ore') + this.town.stock.ore)))) return false;
    this.wait(MENU);
    if (!this.build(type, { from, ...(type === 'field' ? { size: { w: 20 * M, d: 14 * M } } : {}) })) return false;
    this.crewUp(this.sites().at(-1), helpers);
    return true;
  }
  /** What the building sites still wait for, beyond what lies in the store */
  lack(res) { return this.sites().reduce((n, b) => n + Math.max(0, BUILDINGS[b.type][res] - (b.site[res] ?? 0)), 0) - this.town.stock[res]; }
  /** Nothing is built without material: one tree or rock to the centre if the sites lack some. @returns {boolean} */
  supplySites() {
    if (this.lack('ore') > 0) { const had = this.town.stock.ore; this.mine(had + 1, 1); if (this.town.stock.ore > had) return true; }
    if (this.lack('wood') > 0) { this.fell(); return true; }
    return false;
  }
  crewUp(site, helpers, others = false) {
    for (let i = 0; site && i < helpers && !this.over; i++) {
      this.notice(); this.wait(FIND);
      if (this.appoint(site) || !others) continue;
      // Nobody is free: builders from another site
      const p = [...this.sim.all('person')].find((q) => q.town === this.town.id && q.job === 'builder' && q.disciple && !q.door && q.place !== site.id && this.can('grab', { target: q.id })), at = this.freeWall(site);
      if (!p) return;
      this.carry(p, at.x, at.z);
    }
  }
  /** One building as close to a place as the outline stays green: it pushes the own border that way. @returns {boolean} */
  outpost(type, to, helpers = 5) {
    if (!this.has(type)) return false;
    this.wait(MENU);
    let best = null, near = Infinity;
    for (let x = -120; x <= 120; x += 4) for (let z = -120; z <= 120; z += 4) {
      const X = this.town.x + x * M, Z = this.town.z + z * M, d = Math.hypot(X - to.x, Z - to.z);
      for (const rot of [0, 1024]) if (d < near && this.can('build', { building: type, x: X, z: Z, rot })) { near = d; best = { building: type, x: X, z: Z, rot }; }
    }
    if (!best) return false;
    this.hand(best.x, best.z); this.send('build', best); this.wait(3);
    const site = this.sites().at(-1);
    this.crewUp(site, helpers, true);
    this.deliver(site);
    return true;
  }
  /**
   * A miracle flicked out of the own land the way a real hand can (HandControl.throwFrom: how steep it flies follows from its speed). The first try is a little short.
   * @param {{ x: number, z: number }} to @returns {boolean} thrown
   */
  fling(to, miracle = 'water') {
    if (!this.can('prepare', { miracle })) return false;
    let from = null, near = Infinity;
    for (let x = 0; x < 512; x += 3) for (let z = 0; z < 512; z += 3) { const d = Math.hypot(x * M - to.x, z * M - to.z); if (d < near && inInfluence(this.sim, this.god, x * M, z * M)) { near = d; from = { x: x * M, z: z * M }; } }
    if (!from) return false;
    const T = this.sim.terrain, dx = (to.x - from.x) / near, dz = (to.z - from.z) / near, y0 = Math.max(0, T.heightAt(from.x, from.z)) + 4000;
    const speed = (v) => { const flat = v / Math.sqrt(1 + (v / 40) ** 2), up = 0.45 * flat * Math.max(0, Math.min(1, (flat - 4) / 14)), k = Math.min(1, 40 / Math.hypot(flat, up)); return [flat * k * 100, up * k * 100]; };
    const lands = (v) => { let [f, u] = speed(v), r = 0, y = y0; for (let i = 0; i < 200; i++) { u -= 98; r += f; y += u; if (y <= Math.max(0, T.heightAt(Math.round(from.x + dx * r), Math.round(from.z + dz * r)))) break; } return r; };
    let best = 10;
    for (let v = 10; v <= 140; v += 2) if (Math.abs(lands(v) - near) < Math.abs(lands(best) - near)) best = v;
    this.flung = (this.flung ?? 0) + 1;
    const [f, u] = speed(this.flung % 2 ? best * 0.88 : best);
    this.wait(FIND); this.hand(from.x, from.z); this.send('prepare', { miracle }); this.wait(5);
    this.send('miracle', { mode: 'throw', x: from.x, y: y0, z: from.z, vx: Math.round(dx * f), vz: Math.round(dz * f), vy: Math.round(u) });
    this.wait(25);
    return true;
  }
  /** Trees and rocks straight onto a site that lies far out: a fifth is lost, but nobody has to carry it. */
  deliver(site, most = 14) {
    for (let i = 0; i < most && !this.over; i++) {
      const b = this.sim.get(site.id);
      if (!b?.site) return;
      const res = BUILDINGS[b.type].ore > (b.site.ore ?? 0) ? 'ore' : BUILDINGS[b.type].wood > (b.site.wood ?? 0) ? 'wood' : '';
      if (!res) return;
      const e = res === 'ore' ? this.closest('rock', b.x, b.z, 200 * M, (r) => r.ore >= 200 && !r.named && this.can('grab', { target: r.id })) : this.tree(b.x, b.z), at = this.freeWall(b);
      if (!e) return;
      this.carry(e, at.x, at.z);
    }
  }
  /** A piece of road in front of a building */
  street(b) {
    const w = b.w >> 1, d = (b.d >> 1) + 1500, c = Math.round;
    const turn = (x, z) => { const a = (b.rot * Math.PI) / 2048; return { x: c(b.x + x * Math.cos(a) + z * Math.sin(a)), z: c(b.z - x * Math.sin(a) + z * Math.cos(a)) }; };
    for (const side of [d, -d]) {
      const a = turn(-w, side), e = turn(w, side), cmd = { x0: a.x, z0: a.z, x1: e.x, z1: e.z };
      if (this.can('road', cmd)) { this.wait(FIND); this.send('road', cmd); this.wait(5); return true; }
    }
    return false;
  }
}
