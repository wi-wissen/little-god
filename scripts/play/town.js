// How a decent player runs a town: homes, food, roads and trees along the houses, then what impresses.
// Used by the test players of all lands from the second on.

import { M, idiv, rotate } from '../../src/sim/fixed.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { IMPRESS } from '../../src/sim/data/impress.js';
import { impressOf } from '../../src/sim/systems/impress.js';
import { priceOf } from '../../src/sim/systems/tribute.js';
import { edgeDist } from '../../src/sim/work/shape.js';

const at = (b, x, z) => { const o = rotate(x, z, b.rot); return { x: b.x + o.x, z: b.z + o.z }; };
const FIELD = { w: 20 * M, d: 14 * M };

export class Mayor {
  /** @param {import('./player.js').Player} p @param {{ plan: string[], shop?: string[] }} o plan: what to build in turn; shop: what to buy first */
  constructor(p, { plan, shop = [] }) { this.p = p; this.plan = [...plan]; this.shop = [...shop]; this.roads = new Set(); this.green = new Map(); this.sent = new Map(); }

  has(type) { return !BUILDINGS[type].tribute || this.p.sim.gods[this.p.god].unlocked.includes(type); }
  impress() { return impressOf(this.p.sim, this.p.town).total; }

  /** A piece of road along one wall. */
  road(b) {
    const w = idiv(b.w, 2), d = idiv(b.d, 2);
    for (const [ax, az, bx, bz] of [[-w, d + 1500, w, d + 1500], [-w, -d - 1500, w, -d - 1500], [w + 1500, -d, w + 1500, d], [-w - 1500, -d, -w - 1500, d]]) {
      const a = at(b, ax, az), c = at(b, bx, bz), cmd = { x0: a.x, z0: a.z, x1: c.x, z1: c.z };
      if (!this.p.can('road', cmd)) continue;
      this.p.send('road', cmd);
      this.p.wait(12);
      return;
    }
  }
  /** One more tree beside a building. @returns {boolean} */
  plant(b) {
    const p = this.p, w = idiv(b.w, 2) + 2500, d = idiv(b.d, 2) + 2500;
    for (const [x, z] of [[w, -d], [-w, -d], [0, -d], [w, 0], [-w, 0]]) {
      const o = at(b, x, z);
      if (!p.sim.terrain.inside(o.x, o.z) || p.sim.terrain.isWater(o.x, o.z) || p.sim.near(o.x, o.z, 3500, 'tree').length || !p.can('hand', o)) continue;
      if (p.sim.near(o.x, o.z, 26 * M, 'building').some((n) => edgeDist(n, o.x, o.z) < 1700)) continue;
      const t = p.closest('tree', o.x, o.z, 90 * M, (e) => e.size >= 400 && p.can('grab', { target: e.id }) && !p.sim.near(e.x, e.z, 26 * M, 'building').some((n) => n.town === p.town.id && edgeDist(n, e.x, e.z) <= IMPRESS.treeReach));
      if (!t || !p.grab(t)) return false;
      p.put(o.x, o.z);
      return true;
    }
    return false;
  }
  /** Beauty costs nothing but time: roads and trees for finished buildings. @returns {boolean} */
  adorn(trees = 3) {
    for (const b of this.p.buildings()) {
      if (b.site || BUILDINGS[b.type].line || b.type === 'field' || b.type === 'gate') continue;
      if (!this.roads.has(b.id)) { this.roads.add(b.id); if (!b.road) { this.road(b); return true; } }
      const n = this.green.get(b.id) ?? 0;
      if (n >= trees) continue;
      this.green.set(b.id, n + 1);
      if (this.plant(b)) return true;
    }
    return false;
  }

  crew(site) { let n = 0; for (const q of this.p.sim.all('person')) if (q.place === site.id && q.disciple) n++; return n; }

  /** Buy what stands on the list as soon as it can be paid. */
  buy() {
    const item = this.shop[0], g = this.p.sim.gods[this.p.god];
    if (item && g.tribute >= (priceOf(item) ?? 0) && this.p.can('unlock', { item })) { this.p.send('unlock', { item }); this.shop.shift(); this.p.wait(5); }
  }

  /** The next thing to do; takes at least a second. */
  act() {
    const p = this.p, n = p.numbers(), s = p.town.stock, sites = p.sites(), from = p.sim.tick;
    this.buy();
    const open = sites.find((b) => this.crew(b) < 3), fields = p.buildings('field').length;
    // Who does not take to it is left in peace
    if (open && p.idle().length > n.adults / 2 && (this.sent.get(open.id) ?? 0) < 6) { this.sent.set(open.id, (this.sent.get(open.id) ?? 0) + 1); p.appoint(open); }
    this.dismiss(8);
    if (sites.length < 3) {
      const home = this.has('cottage') && s.wood >= 1300 && s.ore >= 300 ? 'cottage' : 'villa', type = this.plan[0], def = BUILDINGS[type];
      if (n.beds < n.total + 8 && !sites.some((b) => BUILDINGS[b.type].beds) && s.wood >= BUILDINGS[home].wood) p.build(home);
      else if (s.food < n.total * 30 && fields < 2 + n.total / 18 && !sites.some((b) => b.type === 'field')) p.build('field', { from: 20, size: FIELD });
      else if (type && !this.has(type)) this.plan.push(this.plan.shift());
      else if (type && s.wood >= def.wood + 200 && s.ore >= def.ore) { if (p.build(type)) this.plan.shift(); else this.plan.push(this.plan.shift()); }
      else if (type && s.wood < def.wood + 200) { if (n.total > 14) this.chop(); }
      else if (type) this.plan.push(this.plan.shift());
    }
    if (s.ore < 700) this.quarry();
    this.adorn();
    p.wait(Math.max(10, 30 - (p.sim.tick - from)));
  }
  /** Too many worshippers eat more than they pray; other trades are set free for the army. */
  dismiss(most, job = 'worshipper') {
    const p = this.p, all = [...p.sim.all('person')].filter((q) => q.town === p.town.id && q.job === job && q.disciple);
    if (all.length <= most) return;
    const c = p.wall(p.buildings('centre')[0]);
    if (p.grab(all.find((q) => !q.door && p.can('grab', { target: q.id })))) p.put(c.x, c.z);
  }
  /** A rock set down at the centre goes into the store. */
  quarry() {
    const p = this.p, c = p.wall(p.buildings('centre')[0]), r = p.closest('rock', p.town.x, p.town.z, 240 * M, (e) => e.ore >= 200 && !e.named && !p.spares?.(e) && p.can('grab', { target: e.id }) && Math.hypot(e.x - c.x, e.z - c.z) > 8 * M);
    if (r && p.grab(r)) p.put(c.x, c.z);
  }
  /** Trees that nobody admires go into the store. */
  chop() {
    const p = this.p, t = p.closest('tree', p.town.x, p.town.z, 110 * M, (e) => e.size >= 800 && p.can('grab', { target: e.id }) && !p.sim.near(e.x, e.z, 26 * M, 'building').some((b) => b.town === p.town.id && edgeDist(b, e.x, e.z) <= IMPRESS.treeReach));
    if (!t || !p.grab(t)) return;
    const c = p.wall(p.buildings('centre')[0]);
    p.put(c.x, c.z);
  }
}
