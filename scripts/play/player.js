// A test player: sees what a player sees and acts only through commands. Every command is kept in `log` as [tick, command].

import { M, dist, dist2, idiv, rotate } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { ageOf, buildingsOf, isAdult, isFree, townOf } from '../../src/sim/town.js';
import { populationOf } from '../../src/sim/systems/people.js';
import { questsOf, resultOf } from '../../src/sim/systems/goals.js';
import { inInfluence } from '../../src/sim/systems/influence.js';
import { edgeDist, overlaps } from '../../src/sim/work/shape.js';
import { BUILD, BUILDINGS } from '../../src/sim/data/buildings.js';
import { creatureOf } from '../../src/sim/systems/creature.js';
import { isHidden } from '../../src/sim/data/trifles.js';


/** Reasons against a place that last until ground, border or buildings change */
const LASTING = new Set(['err.build.water', 'err.build.influence', 'err.build.slope', 'err.build.space', 'err.build.door']);

export class Player {
  /** @param {Sim} sim @param {{ evil?: boolean, god?: number, limit?: number, onStep?: (sim: Sim) => void }} [o] limit: ticks */
  constructor(sim, { evil = false, god = 0, limit = 20000, onStep } = {}) {
    Object.assign(this, { sim, evil, god, limit, onStep, log: [], rejects: {}, says: [], done: [] });
  }

  get town() { return townOf(this.sim, this.god); }
  get creature() { return creatureOf(this.sim, this.god); }
  get over() { return !!resultOf(this.sim) || this.sim.tick >= this.limit; }
  quests() { return questsOf(this.sim).filter((q) => !q.done); }

  send(type, data = {}) { const cmd = { type, god: this.god, ...data }; this.log.push([this.sim.tick, cmd]); this.sim.command(cmd); }
  can(type, data = {}) {
    if (type === 'build') return this.fits({ type, god: this.god, ...data });
    return this.sim.check({ type, god: this.god, ...data }) === null;
  }
  /** Can it be built there? A place that is no good stays so until the ground, the border or a building changes. */
  fits(cmd) {
    const { sim } = this, state = `${sim.terrain.version} ${sim.cache.influenceVersion} ${sim.cache.buildingsChanged} ${sim.count('building')}`;
    if (this.bad?.state !== state) this.bad = { state, at: new Set() };
    const key = `${cmd.building} ${cmd.x} ${cmd.z} ${cmd.rot} ${cmd.w} ${cmd.d}`;
    if (this.bad.at.has(key)) return false;
    const code = this.crowded(cmd) ? 'err.build.space' : sim.check(cmd);
    if (LASTING.has(code)) this.bad.at.add(key);
    return code === null;
  }
  /** Something stands there: by far the most frequent reason, so it is looked at first. */
  crowded({ building, x, z, rot = 0, w, d }) {
    const def = BUILDINGS[building], box = { x, z, rot, w: w ?? def.w, d: d ?? def.d };
    let hit = false;
    if (building !== 'gate') this.sim.grid.scan(x, z, idiv(box.w + box.d, 2) + 25 * M, 'building', (b) => { hit ||= overlaps(box, b, BUILD.gap); });
    return hit;
  }
  wait(n = 1) {
    for (let i = 0; i < n && this.sim.tick < this.limit; i++) {
      this.sim.step();
      for (const e of this.sim.events) {
        if (e.type === 'reject' && (e.cmd.god ?? 0) === this.god) this.rejects[`${e.cmd.type} ${e.code}`] = (this.rejects[`${e.cmd.type} ${e.code}`] ?? 0) + 1;
        if (e.type === 'say') this.says.push(e.line);
        if (e.type === 'questDone') this.done.push([this.sim.tick, e.id, e.way]);
      }
      this.onStep?.(this.sim);
    }
  }

  // ---------- hand ----------

  /** Move the hand; takes as long as a calm movement of a person. */
  hand(x, z, ticks = 8) { this.send('hand', { x, z }); this.wait(ticks); }
  grab(e) {
    if (!e || !this.can('grab', { target: e.id })) return false;
    // Beyond the border the hand has only a moment, so it starts from inside
    if (!inInfluence(this.sim, this.god, e.x, e.z)) this.hand(this.town.x, this.town.z, 3);
    this.hand(e.x, e.z);
    // It may be gone by now, or in the paws of the creature
    if (!this.can('grab', { target: e.id })) return false;
    this.send('grab', { target: e.id });
    this.wait(2);
    return this.sim.gods[this.god].hand.holds === e.id;
  }
  /** Set down gently; beyond the border it is tossed the last metre. */
  put(x, z) {
    this.hand(x, z);
    const y = this.sim.terrain.heightAt(x, z) + 300, gentle = { x, y, z, vx: 0, vy: 0, vz: 0 };
    this.send('release', this.can('release', gentle) ? gentle : { ...gentle, vy: 350 });
    this.wait(3);
  }
  /** Throw so that it comes down at a place (flat trajectory from 40 m away). */
  hurl(e, x, z) {
    if (!this.grab(e)) return false;
    const from = this.sim.terrain, X = x > 40 * M ? x - 40 * M : x + 40 * M, ticks = 20, y = from.heightAt(X, z) + 5 * M;
    this.hand(X, z);
    this.send('release', { x: X, y, z, vx: idiv(x - X, ticks), vz: 0, vy: idiv(from.heightAt(x, z) - y, ticks) + 49 * ticks });
    this.wait(ticks + 30);
    return true;
  }

  /** Let it fall on a place from some height. */
  drop(e, x, z, height = 14) {
    if (!this.grab(e)) return false;
    this.hand(x, z);
    this.send('release', { x, y: this.sim.terrain.heightAt(x, z) + height * M, z, vx: 0, vy: 0, vz: 0 });
    this.wait(30);
    return true;
  }

  // ---------- seeing ----------

  things(kind, x, z, r, fits = () => true) { return this.sim.near(x, z, r, kind).filter((e) => isFree(e) && !isHidden(e) && fits(e)).sort((a, b) => dist2(a.x, a.z, x, z) - dist2(b.x, b.z, x, z) || a.id - b.id); }
  /** Whoever follows the walkthrough leaves the small hidden things alone, they have a box of their own there. The first of things(): asks from the closest one on and stops at the first that fits. */
  closest(kind, x, z, r, fits = () => true) { return this.sim.near(x, z, r, kind).sort((a, b) => dist2(a.x, a.z, x, z) - dist2(b.x, b.z, x, z) || a.id - b.id).find((e) => isFree(e) && !isHidden(e) && !(kind === 'tree' && e.named) && fits(e)); }
  tree(x = this.town.x, z = this.town.z) { return this.closest('tree', x, z, 150 * M, (t) => t.size > 600 && this.can('grab', { target: t.id })); }
  /** Grown-ups without a task */
  idle() { return !this.town ? [] : [...this.sim.all('person')].filter((p) => p.town === this.town.id && !p.disciple && !p.platoon && isFree(p) && !p.door && isAdult(this.sim, p)); }
  buildings(type) { return buildingsOf(this.sim, this.town.id, type); }
  numbers() { return populationOf(this.sim, this.town.id); }
  /** At the wall of a building, where things are taken in */
  wall(b) { const o = rotate(0, idiv(b.d, 2) + M, b.rot); return { x: b.x + o.x, z: b.z + o.z }; }

  /** The wall that has the most room, so that nobody lands at the neighbour's */
  freeWall(b) {
    let best = this.wall(b), room = -1;
    for (const [x, z] of [[0, idiv(b.d, 2) + M], [idiv(b.w, 2) + M, 0], [0, -idiv(b.d, 2) - M], [-idiv(b.w, 2) - M, 0]]) {
      const o = rotate(x, z, b.rot), X = b.x + o.x, Z = b.z + o.z;
      if (this.sim.terrain.isWater(X, Z)) continue;
      const near = Math.min(20 * M, ...this.sim.near(X, Z, 30 * M, 'building').filter((n) => n !== b).map((n) => edgeDist(n, X, Z)));
      if (near > room) { room = near; best = { x: X, z: Z }; }
    }
    return best;
  }

  // ---------- doing ----------

  /** Everybody who waits at the border may come in. */
  welcome() { for (const g of [...this.sim.all('group')]) if (this.can('accept', { target: g.id })) { this.send('accept', { target: g.id }); this.wait(2); } }

  bringTree() { const t = this.tree(), c = this.wall(this.buildings('centre')[0]); if (t && this.grab(t)) this.put(c.x, c.z); }
  bringPile(res, x, z, r = 40 * M) {
    const p = this.closest('pile', x, z, r, (e) => e.res === res && this.can('grab', { target: e.id })), c = this.wall(this.buildings('centre')[0]);
    if (p && this.grab(p)) this.put(c.x, c.z);
    return !!p;
  }
  /** Set an idle person down at a thing. @returns {any} the person */
  appoint(e, sex) {
    const p = this.idle().filter((q) => sex === undefined || q.sex === sex)[0], at = e.d ? this.freeWall(e) : { x: e.x + 1200, z: e.z };
    if (!p || !this.grab(p)) return null;
    this.put(at.x, at.z);
    return p;
  }
  /** Two people become a family. */
  match() {
    const homes = new Set(), woman = this.idle().find((p) => p.sex === 1 && p.home && !homes.has(p.home));
    if (!woman) return null;
    // Away from every workplace, or they would take up work there
    const spot = this.clearing(5 * M);
    if (!spot || !this.grab(woman)) return null;
    this.put(spot.x, spot.z);
    const man = this.idle().find((p) => p.sex === 0 && p.id !== woman.id);
    if (!man || !this.grab(man)) return null;
    this.put(woman.x + 600, woman.z);
    return man;
  }
  /** Open ground near the town without anything that calls for work */
  clearing(r) {
    const any = (kind, x, z, reach, fits) => { let hit = false; this.sim.grid.scan(x, z, reach, kind, (e) => { hit ||= fits(e); }); return hit; }, all = () => true;
    for (const [x, z] of this.rings(24, 60)) if (!any('building', x, z, 24 * M, (b) => dist(b.x, b.z, x, z) < idiv(b.w + b.d, 2) + 9 * M) && !any('tree', x, z, 8 * M + r, all) && !any('rock', x, z, 8 * M + r, all)) return { x, z };
    return null;
  }
  * rings(from, to) { const { town } = this; for (let r = from; r <= to; r += 3) for (let i = -r; i <= r; i += 4) for (const [x, z] of [[i, r], [r, i], [i, -r], [-r, i]]) yield [town.x + x * M, town.z + z * M]; }

  /** Place a building where the outline shows green, closest to the centre. @returns {boolean} */
  build(type, { from = 12, size } = {}) {
    for (const [x, z] of this.rings(from, 60)) {
      const cmd = { building: type, x, z, rot: z > this.town.z ? 2048 : 0, ...(size ?? {}) };
      if (!this.can('build', cmd)) continue;
      this.hand(x, z);
      this.send('build', cmd);
      this.wait(3);
      return true;
    }
    return false;
  }
  sites() { return this.buildings().filter((b) => b.site); }
  /** Stroke the creature for some seconds, as soon as it has done something. */
  lesson(amount, ticks) {
    const c = this.creature;
    for (let i = 0; i < ticks; i++) { if (i % 10 === 0) this.send('hand', { x: c.x, z: c.z }); this.send('stroke', { amount }); this.wait(1); }
  }
  age(p) { return ageOf(this.sim, p); }
}

/** Repeat what a player did, from a saved game on. */
export function replay(sim, log, until) {
  let i = log.findIndex(([t]) => t >= sim.tick);
  while (sim.tick < until) { while (i >= 0 && i < log.length && log[i][0] === sim.tick) sim.command(structuredClone(log[i++][1])); sim.step(); }
  return sim;
}
