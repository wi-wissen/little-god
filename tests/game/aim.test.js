// What the hand gives a carried thing to when it lets go: through the real picking, camera and simulation, from flat to steep and from all sides.

import { describe, it, expect } from 'vitest';
import { pickEntity, pickGround, sizeOf } from '../../src/game/pick.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { startSite } from '../../src/sim/systems/build.js';
import { addBuilding, addPerson, addTown } from '../../src/sim/town.js';
import { Sim } from '../../src/sim/sim.js';
import { H, W, makeEngine } from './helpers.js';

const X = 256000, Z = 256000, AWAY = 40000, SIDES = [0, Math.PI / 2, Math.PI, 4.71];
const VICTIMS = { person: (g, town, more) => addPerson(g.sim, town, X + AWAY, Z + AWAY, { days: 8, sex: 0, ...more }), animal: (g) => g.put('animal', 296, 296, { species: 'sheep', hp: 20, born: -1e6, home: [X, Z], act: 'graze', anim: 'stand', until: 0, path: null }) };
const pile = (g) => g.put('pile', 296, 296, { res: 'food', amount: 300 }), log = (g) => g.put('tree', 296, 296, { species: 'oak', size: 400, uprooted: 1 });

/** A flat land with one target in its middle and the thing in the hand. @param {any} make (sim, town) → target @param {any} thing (g, town) → what is held */
function scene(make, thing, { pitch = 0.9, yaw = 0, dist = 90 } = {}) {
  const sim = new Sim({ land: 'empty', seed: 3 });
  for (const e of [...sim.entities.values()]) sim.remove(e);
  sim.terrain.heights.fill(5000); sim.terrain.version++;
  const g = makeEngine({ sim, dist }), town = addTown(sim, { god: 0, x: X + 90000, z: Z, altar: false }), target = make(sim, town), held = thing?.(g, town);
  sim.cache.influence = { has: () => true };
  g.events = [];
  const step = sim.step.bind(sim);
  sim.step = () => { step(); g.events.push(...sim.events); };
  if (held) { sim.command({ type: 'grab', god: 0, target: held.id }); g.step(); }
  Object.assign(g.rig, { pitch, yaw }); g.rig.update(0);
  return { g, sim, town, target, held, mana: () => sim.gods[0].mana, seen: (type) => g.events.find((e) => e.type === type) };
}
const altar = (more) => (sim, town) => addBuilding(sim, town, 'altar', X, Z, 0, more);
/** Pixel of a height (m) above the target */
const pixel = ({ g, sim, target: t }, up) => g.screen(t.x / 1000, sim.terrain.heightAt(t.x, t.z) / 1000 + up, t.z / 1000);
/** Pixel below it at which the thing that hangs above the pointer covers it: measured, as a player does with the eye */
function below({ g, sim, held }, [x, y], touch) {
  let best = [x, y], least = Infinity;
  for (let d = 0; d < 260; d += 2) {
    const ray = g.rig.ray((x / W) * 2 - 1, 1 - ((y + d) / H) * 2), ground = pickGround(ray, sim.terrain), p = pickEntity(ray, sim, { ground, kinds: ['building'] }) ?? ground;
    const [sx, sy] = g.screen(p.x, p.y + Math.min(9, Math.max(2.2, p.s * 0.035)) * (touch ? 1.7 : 1) + sizeOf(held).h / 2, p.z), far = Math.hypot(sx - x, sy - y);
    if (far < least) { least = far; best = [x, y + d]; }
  }
  return best;
}
/** Carry it there, look, let go. @returns {number} altar that glowed */
function give({ g }, p, touch = false) {
  const o = { pointerType: touch ? 'touch' : 'mouse' }, on = { ...o, buttons: 1 };
  g.fire('pointermove', p[0] + 30, p[1], o); g.fire('pointerdown', p[0] + 30, p[1], on);
  for (let i = 1; i <= 10; i++) { g.fire('pointermove', p[0] + 30 - 3 * i, p[1], on); g.frames(1); }
  g.frames(15);
  const glow = g.world.hand.altar ?? 0;
  g.fire('pointerup', ...p, o); g.frames(20);
  return glow;
}
const ways = (list) => { let i = 0; return list.flatMap((pitch) => SIDES.map((yaw) => ({ pitch, yaw, dist: [35, 90, 200][i++ % 3] }))); };

describe('the bowl of the own altar', () => {
  for (const kind of ['animal', 'person']) for (const touch of [false, true]) it(`${kind}, ${touch ? 'finger' : 'mouse'}: from every side and tilt the bowl glows, burns it and gives mana, whether pointed at or covered by the thing`, () => {
    for (const view of ways([0.3, 0.6, 0.9, 1.35])) for (const covered of [false, true]) {
      const s = scene(altar(), VICTIMS[kind], view), before = s.mana(), p = pixel(s, 2.6), glow = give(s, covered ? below(s, p, touch) : p, touch), at = JSON.stringify({ ...view, covered });
      expect(s.seen('sacrifice')?.altar, at).toBe(s.target.id);
      expect(s.mana() - before, at).toBeGreaterThanOrEqual(kind === 'animal' ? 500 : 2000);
      expect(glow, at).toBe(s.target.id);
    }
  });

  it('the glow tells the truth all over the picture, and the catch is no larger than the bowl and its floor look', () => {
    for (const view of [{ pitch: 0.4 }, { pitch: 0.9 }, { pitch: 0.9, yaw: Math.PI }, { pitch: 1.4, yaw: 1.57 }]) {
      const wide = [], high = [];
      for (let dx = -110; dx <= 110; dx += 44) for (let dy = -120; dy <= 120; dy += 40) {
        const s = scene(altar(), VICTIMS.person, view), [x, y] = pixel(s, 1), glow = give(s, [x + dx, y + dy]);
        expect(!!glow, JSON.stringify({ ...view, dx, dy })).toBe(!!s.seen('sacrifice'));
        if (glow) { wide.push(Math.abs(dx)); high.push(Math.abs(dy)); }
      }
      // 90 m away a metre is 12 px: floor of 4 m, bowl 2.6 m high, and 38 px between the pointer and the thing
      expect(Math.max(...wide)).toBeLessThan(60); expect(Math.max(...high)).toBeLessThan(100);
    }
  });

  it('beside the altar somebody is set down where the pointer shows, and prays', () => {
    for (const pitch of [0.6, 0.9, 1.35]) for (const yaw of SIDES) for (const [right, up] of [[9, 0], [-9, 0], [0, 9], [0, -13]]) {
      const s = scene(altar(), VICTIMS.person, { pitch, yaw, dist: 60 }), x = X / 1000 + Math.cos(yaw) * right - Math.sin(yaw) * up, z = Z / 1000 - Math.sin(yaw) * right - Math.cos(yaw) * up;
      const glow = give(s, s.g.screen(x, s.sim.terrain.heightAt(x * 1000, z * 1000) / 1000, z)), d = s.seen('setDown'), at = JSON.stringify({ pitch, yaw, right, up });
      expect(glow, at).toBe(0);
      expect(s.seen('sacrifice'), at).toBeUndefined();
      expect(Math.hypot(d.x / 1000 - x, d.z / 1000 - z), at).toBeLessThan(0.3);
      if (up !== -13) expect(s.held.job, at).toBe('worshipper');
    }
  });

  it('a throw over the bowl stays a throw, and nothing glows meanwhile', () => {
    for (const touch of [false, true]) {
      const s = scene(altar(), VICTIMS.animal), { g } = s, [x, y] = pixel(s, 2.6), o = { pointerType: touch ? 'touch' : 'mouse' }, on = { ...o, buttons: 1 };
      g.fire('pointermove', x - 200, y, o); g.fire('pointerdown', x - 200, y, on); g.frames(10);
      for (let i = 1; i <= 10; i++) { g.fire('pointermove', x - 200 + i * 20, y, on); g.frames(1); expect(g.world.hand.altar ?? 0).toBe(0); }
      g.fire('pointerup', x, y, o);
      const r = s.sim.queue.find((c) => c.type === 'release');
      expect(Math.hypot(r.vx, r.vz)).toBeGreaterThan(500);
      g.frames(10);
      expect(s.seen('thrown')?.id).toBe(s.held.id);
      expect(s.seen('setDown')).toBeUndefined();
    }
  });

  it('flicked away after a rest over the bowl it flies, too', () => {
    const s = scene(altar(), VICTIMS.animal), { g } = s, [x, y] = pixel(s, 2.6), L = { buttons: 1 };
    g.fire('pointermove', x, y); g.fire('pointerdown', x, y, L); g.frames(20);
    expect(g.world.hand.altar).toBe(s.target.id);
    for (let i = 1; i <= 6; i++) { g.fire('pointermove', x + i * 25, y, L); g.frames(1); }
    g.fire('pointerup', x + 150, y); g.frames(40);
    expect(s.seen('thrown')).toBeTruthy();
    expect(s.seen('sacrifice')).toBeUndefined();
    expect(s.held.x).toBeGreaterThan(X + 6000);
  });

  it('who prays before the bowl is taken as before, and a press without a way does not burn him', () => {
    for (const pitch of [0.6, 0.9, 1.35]) for (const x of [0, 8]) {
      const s = scene(altar(), null, { pitch, dist: 40 }), { g, sim } = s, man = addPerson(sim, s.town, X + x * 1000, Z + (x ? 0 : 6600), { days: 8, job: 'worshipper' }), p = g.on(man, 1.2);
      g.fire('pointermove', ...p); g.fire('pointerdown', ...p, { buttons: 1 }); g.frames(25);
      expect(sim.gods[0].hand.holds).toBe(man.id);
      expect(g.world.hand.altar ?? 0).toBe(0);
      g.fire('pointerup', ...p); g.frames(20);
      expect(s.seen('sacrifice')).toBeUndefined();
      expect(sim.get(man.id)).toBe(man);
    }
  });

  it('no glow for people of the story, stones, a foreign altar and one that is being built', () => {
    const foreign = (sim) => addBuilding(sim, sim.add({ kind: 'town', god: 1, people: 'lindra', name: 'foe', x: X, z: Z, stock: { food: 0, wood: 0, ore: 0 }, mood: 60, hungry: 0 }), 'altar', X, Z);
    const cases = [[altar(), (g, t) => VICTIMS.person(g, t, { named: 'mira' })], [altar(), (g) => g.put('rock', 296, 296, { size: 700, ore: 0 })], [foreign, VICTIMS.animal], [(sim, town) => startSite(sim, town, 'altar', X, Z, 0), VICTIMS.animal]];
    for (const [make, thing] of cases) {
      const s = scene(make, thing, { pitch: 1.3 });
      expect(give(s, pixel(s, 2.6))).toBe(0);
      expect(s.seen('sacrifice')).toBeUndefined();
    }
  });
});

describe('everything else that takes a carried thing', () => {
  const disciple = (job) => (s) => s.seen('disciple')?.job === job, gone = (s) => !s.sim.get(s.held.id), building = (type) => (sim, town) => addBuilding(sim, town, type, X, Z);
  const site = (sim, town) => startSite(sim, town, 'house', X, Z, 0), mid = (t) => (t.kind === 'building' ? t.h / 2000 : sizeOf(t).h / 2);
  /** @type {Record<string, [any, any, (s: any) => boolean]>} */
  const CASES = {
    'food into the store': [building('storehouse'), pile, gone],
    'a sheep into the store': [building('storehouse'), VICTIMS.animal, (s) => !!s.seen('stored')],
    'food to the centre': [building('centre'), pile, gone],
    'a tree into a site': [site, log, gone],
    'a builder to a site': [site, VICTIMS.person, disciple('builder')],
    'a farmer to a field': [building('field'), VICTIMS.person, disciple('farmer')],
    'somebody to the temple': [building('temple'), VICTIMS.person, disciple('worshipper')],
    'a forester to a tree': [(sim) => sim.add({ kind: 'tree', x: X, z: Z, rot: 0, species: 'oak', size: 1000 }), VICTIMS.person, disciple('forester')],
    'a miner to a rock': [(sim) => sim.add({ kind: 'rock', x: X, z: Z, rot: 0, size: 1000, ore: 500 }), VICTIMS.person, disciple('miner')],
    'a partner to somebody': [(sim, town) => addPerson(sim, town, X, Z, { days: 8, sex: 1 }), VICTIMS.person, disciple('breeder')],
    'food to the hungry creature': [(sim) => { const c = addCreature(sim, { x: X, z: Z }); c.needs.food = 50; return c; }, pile, (s) => s.target.leg?.fed === 1],
  };
  for (const [name, [make, thing, ok]] of Object.entries(CASES)) it(`${name}: pointed at or covered, flat or steep`, () => {
    for (const view of ways([0.3, 0.55, 1.1])) for (const touch of [false, true]) for (const covered of [false, true]) {
      const s = scene(make, thing, view), p = pixel(s, s.target.type === 'field' ? 0.3 : mid(s.target)), at = JSON.stringify({ ...view, touch, covered });
      give(s, covered ? below(s, p, touch) : p, touch);
      expect(ok(s), at).toBe(true);
    }
  });
});
