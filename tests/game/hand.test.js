import { describe, it, expect } from 'vitest';
import { throwFrom } from '../../src/game/HandControl.js';
import { surfaceAt } from '../../src/game/pick.js';
import { Sim } from '../../src/sim/sim.js';
import { cast } from '../../src/sim/systems/miracles.js';
import { smallTown } from '../sim/towns.js';
import { makeEngine } from './helpers.js';

const L = { buttons: 1 }, T = { pointerType: 'touch', buttons: 1 };
const types = (g) => g.sent().map((c) => c.type);
/** Press on a thing and hold until it is lifted */
const lift = (g, e, more = L, up = 0.8) => { const p = g.on(e, up); g.fire('pointermove', ...p); g.fire('pointerdown', ...p, more); g.frames(20); return p; };

describe('throwFrom', () => {
  const flat = (nx, ny) => ({ x: nx * 50, z: -ny * 50 }), view = { w: 2000, h: 800 };
  const line = (v, ms = 160) => Array.from({ length: ms / 16 + 1 }, (_, i) => ({ t: i * 16, nx: (v * i * 0.016) / 50, ny: 0 }));
  it('measures the speed of the last moment', () => {
    const v = throwFrom(line(10), 160, flat, view);
    expect(v.vx).toBeGreaterThan(8.5); expect(v.vx).toBeLessThan(11.5);
    expect(v.vz).toBeCloseTo(0);
  });
  it('is limited to 40 m/s and goes up when fast', () => {
    const v = throwFrom(line(300), 160, flat, view);
    expect(Math.hypot(v.vx, v.vy, v.vz)).toBeLessThanOrEqual(40.001);
    expect(v.vx).toBeGreaterThan(30); expect(v.vy).toBeGreaterThan(8);
  });
  it('puts down when slow or after a rest', () => {
    const none = { vx: 0, vy: 0, vz: 0 };
    expect(throwFrom(line(1), 160, flat, view)).toEqual(none);
    expect(throwFrom([...line(100), { t: 400, nx: 0.32, ny: 0 }], 400, flat, view)).toEqual(none);
    expect(throwFrom([], 0, flat, view)).toEqual(none);
  });
});

describe('mouse', () => {
  it('hovers under the pointer and reports its place at most once per step, only when it moves', () => {
    const g = makeEngine();
    g.fire('pointermove', 400, 450);
    g.frames(30);
    expect(g.world.hand.visible).toBe(true);
    const [x] = g.screen(g.world.hand.x, surfaceAt(g.sim.terrain, g.world.hand.x, g.world.hand.z), g.world.hand.z);
    expect(Math.abs(x - 400)).toBeLessThan(4);
    const n = g.sim.log.length;
    expect(n).toBeGreaterThan(0);
    g.frames(30);
    expect(g.sim.log.length).toBe(n);
    for (let i = 0; i < 50; i++) { g.fire('pointermove', 400 + i, 450); g.frames(1); }
    expect(g.sim.log.length - n).toBeLessThanOrEqual(11);
    expect(g.sim.log.every((c) => c.type === 'hand' && Number.isInteger(c.x) && Number.isInteger(c.z))).toBe(true);
  });

  it('grabs, carries in the same frame and throws', () => {
    const g = makeEngine(), rock = g.put('rock', 256, 256, { size: 1000 }), p = lift(g, rock);
    expect(g.world.hand.holding).toBe(rock.id);
    expect(g.handControl.carry.phase).toBe('held');
    expect(g.world.hand.y - surfaceAt(g.sim.terrain, g.world.hand.x, g.world.hand.z)).toBeGreaterThan(1.5);
    const x0 = g.world.hand.x;
    for (let i = 1; i <= 8; i++) { g.fire('pointermove', p[0] + i * 25, p[1], L); g.frames(1); }
    expect(g.world.hand.x).toBeGreaterThan(x0 + 5);
    const before = { ...g.world.hand };
    g.fire('pointerup', p[0] + 200, p[1]);
    expect(types(g)).toEqual(['grab', 'release']);
    const r = g.sent()[1];
    for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz']) expect(Number.isSafeInteger(r[k])).toBe(true);
    expect(r.vx).toBeGreaterThan(500);
    expect(Math.hypot(r.vx, r.vy, r.vz)).toBeLessThanOrEqual(4001);
    expect(Math.abs(r.x / 1000 - before.x)).toBeLessThan(0.1);
    // never backwards until the simulation has two real positions
    let last = before.x;
    while (g.world.hand.holding) { g.frames(1); if (g.world.hand.holding) { expect(g.world.hand.x).toBeGreaterThanOrEqual(last - 0.05); last = g.world.hand.x; } }
    expect(Math.abs(rock.x / 1000 - last)).toBeLessThan(Math.abs(r.vx) / 1000);
  });

  it('grabs at once when dragged, even within one step', () => {
    const g = makeEngine(), man = g.put('person', 256, 256), p = g.on(man);
    g.fire('pointermove', ...p); g.fire('pointerdown', ...p, L);
    g.fire('pointermove', p[0] + 12, p[1], L);
    expect(g.world.hand.holding).toBe(man.id);
    g.time += 30; g.fire('pointermove', p[0] + 150, p[1], L); g.fire('pointerup', p[0] + 150, p[1]);
    expect(types(g)).toEqual(['grab', 'release']);
    g.frames(20);
    expect(g.world.hand.holding).toBe(0);
    expect(g.sim.gods[0].hand.holds).toBe(0);
  });

  it('puts down gently after a rest', () => {
    const g = makeEngine(), man = g.put('person', 256, 256), p = lift(g, man);
    g.fire('pointerup', ...p);
    g.frames(15);
    const r = g.sent()[1];
    expect(r).toMatchObject({ type: 'release', vx: 0, vy: 0, vz: 0 });
    expect(Math.abs(r.y - g.sim.terrain.heightAt(r.x, r.z))).toBeLessThan(20);
  });

  it('returns a thing when the simulation rejects the grab', () => {
    const g = makeEngine(), man = g.put('person', 256, 256), p = g.on(man);
    g.fire('pointermove', ...p); g.fire('pointerdown', ...p, L);
    g.fire('pointermove', p[0] + 12, p[1], L);
    expect(g.world.hand.holding).toBe(man.id);
    g.sim.refuse.grab = 'err.influence';
    g.step(); g.handControl.update(0.02);
    expect(g.handControl.carrying).toBe(false);
    g.acc = 99; g.handControl.update(0);
    expect(Math.abs(g.world.hand.x - 256)).toBeLessThan(0.1);
    g.step(); g.handControl.update(0.02);
    expect(g.world.hand.holding).toBe(0);
    g.fire('pointerup', ...p);
    g.frames(10);
    expect(types(g)).toEqual(['grab']);
  });

  it('keeps a thing that may not be put down and lets go when it vanishes', () => {
    const g = makeEngine(), man = g.put('person', 256, 256), p = lift(g, man);
    g.sim.refuse.release = 'err.influence';
    g.fire('pointerup', ...p);
    g.frames(30);
    expect(g.handControl.carrying).toBe(true);
    expect(g.world.hand.holding).toBe(man.id);
    g.sim.refuse = {};
    g.fire('pointerdown', ...p, L); g.frames(2); g.fire('pointerup', ...p); g.frames(30);
    expect(g.world.hand.holding).toBe(0);
    g.sim.remove(lift(g, man) && man);
    g.frames(1);
    expect(g.world.hand.holding).toBe(0);
    expect(g.handControl.carrying).toBe(false);
  });

  it('pulls the land on the ground and where grabbing is refused', () => {
    const g = makeEngine(), tree = g.put('tree', 256, 256, { size: 800 });
    g.fire('pointerdown', 300, 600, L);
    const x0 = g.rig.x;
    g.fire('pointermove', 400, 600, L);
    expect(g.rig.x).toBeLessThan(x0 - 2);
    g.time += 200; g.fire('pointerup', 400, 600);
    g.sim.refuse.grab = 'err.influence';
    const p = g.on(tree, 3), x1 = g.rig.x;
    g.fire('pointerdown', ...p, L); g.fire('pointermove', p[0] + 80, p[1], L);
    expect(g.rig.x).toBeLessThan(x1 - 2);
    expect(g.sent()).toEqual([]);
  });

  it('frees a trapped villager with one tap before the vines hurt them', () => {
    const { sim, at } = smallTown({ people: 1 }), person = sim.list('person')[0];
    const g = makeEngine({ sim, land: [at.x / 1000, at.z / 1000] });
    cast(sim, 0, 'overgrowth', { x: person.x, z: person.z, mode: 'throw' });
    g.step();
    expect(person.vines).toBeTruthy();
    const p = g.on(person);
    g.fire('pointerdown', ...p, L); g.time += 40; g.fire('pointerup', ...p);
    g.step();
    expect(person.vines).toBeUndefined();
    sim.run(130);
    expect(person.hp).toBe(100);
  });

  it('cuts the vines on a building with a single tap', () => {
    const { sim, at } = smallTown({ people: 0 });
    const g = makeEngine({ sim, land: [at.x / 1000, at.z / 1000] });
    const centre = sim.list('building').find((b) => b.type === 'centre');
    cast(sim, 0, 'overgrowth', { x: at.x, z: at.z, mode: 'throw' });
    g.step();
    expect(centre.vines).toBeTruthy();
    const p = g.on(centre, 2);
    g.fire('pointerdown', ...p, L); g.time += 40; g.fire('pointerup', ...p);
    g.step();
    expect(centre.vines).toBeUndefined();
  });

  it('selects with a click, clears on the ground, flies with a double click', () => {
    const g = makeEngine(), man = g.put('person', 262, 250), p = g.on(man);
    const click = (x, y) => { g.fire('pointerdown', x, y, L); g.time += 40; g.fire('pointerup', x, y); };
    click(...p);
    expect(g.selected).toBe(man.id);
    g.time += 1000;
    click(150, 600);
    expect(g.selected).toBe(0);
    g.time += 1000;
    click(...p); g.time += 100; click(...p);
    g.frames(80);
    expect(Math.hypot(g.rig.x - 262, g.rig.z - 250)).toBeLessThan(0.01);
    expect(g.sent()).toEqual([]);
  });

  it('turns with the right button, also while carrying', () => {
    const g = makeEngine(), man = g.put('person', 256, 256), p = lift(g, man), yaw = g.rig.yaw;
    g.fire('pointermove', ...p, { buttons: 3 }); g.fire('pointermove', p[0] + 50, p[1], { buttons: 3 });
    expect(g.rig.yaw).not.toBe(yaw);
    expect(g.handControl.carrying).toBe(true);
  });

  it('scrolls at the edge only while carrying', () => {
    const g = makeEngine(), man = g.put('person', 256, 256);
    g.fire('pointermove', 998, 400); g.frames(20);
    const x = g.rig.x;
    expect(x).toBe(256);
    lift(g, man);
    g.fire('pointermove', 998, 400, L); g.frames(20);
    expect(g.rig.x).toBeGreaterThan(x + 3);
    // the moving camera does not throw
    g.time += 200;
    g.fire('pointerup', 998, 400); g.frames(20);
    expect(g.sent()[1]).toMatchObject({ vx: 0, vz: 0 });
  });

  it('the pointer may leave the picture: a free hand goes with it, a carrying one keeps what it has', () => {
    const g = makeEngine(), rock = g.put('rock', 256, 256, { size: 1000 }), out = () => g.fire('pointerleave', 0, 0);
    g.fire('pointermove', ...g.on(rock, 0.8)); expect(g.handControl.pointer.on).toBe(true); out(); expect(g.handControl.pointer.on).toBe(false);
    lift(g, rock); expect(g.handControl.carrying).toBeTruthy(); expect(out).not.toThrow(); expect(g.handControl.carrying).toBeTruthy(); expect(g.handControl.pointer.on).toBe(true);
  });
  it('a pile of the story is lifted as a whole, however long it is pressed', () => {
    const g = makeEngine(), pile = g.put('pile', 256, 256, { res: 'food', amount: 900, named: 'lunch' }); lift(g, pile, L, 0.4);
    expect(types(g)).toEqual(['grab']);
  });
  it('scoops from a pile while pressed, pours with a click and while pressed', () => {
    const g = makeEngine(), pile = g.put('pile', 256, 256, { res: 'wood', amount: 800 }), p = lift(g, pile, L, 0.4), { hand } = g.sim.gods[0];
    expect(g.sent()).toEqual([{ type: 'scoop', god: 0, target: pile.id, on: 1 }]);
    g.fire('pointerup', ...p); g.frames(6);
    expect(g.sent()[1]).toMatchObject({ type: 'scoop', on: 0 });
    Object.assign(hand, { res: 'wood', amount: 300 });
    g.sim.log.length = 0;
    g.fire('pointerdown', 300, 600, L); g.fire('pointerup', 300, 600); g.frames(30);
    expect(g.sent().map((c) => [c.type, c.on])).toEqual([['pour', 1], ['pour', 0]]);
    g.fire('pointerdown', 300, 600, L); g.frames(40);
    expect(hand.pouring).toBe(1);
    // the land follows the right button now
    const { x } = g.rig;
    g.fire('pointermove', 300, 600, { buttons: 3 }); g.fire('pointermove', 380, 600, { buttons: 3 });
    expect(g.rig.x).toBeLessThan(x - 1);
    g.fire('pointerup', 380, 600); g.frames(20);
    expect(hand.pouring).toBe(0);
  });
});

describe('with the real simulation', () => {
  it('throws a rock without a visible jump and scoops from a pile', () => {
    const sim = new Sim({ land: 'empty', seed: 3 }), g = makeEngine({ sim }), rock = g.put('rock', 256, 256, { size: 1000, ore: 200 }), p = lift(g, rock), codes = [];
    const step = g.step;
    g.step = () => { step(); for (const e of sim.events) if (e.type === 'reject') codes.push(e.code); };
    expect(sim.gods[0].hand.holds).toBe(rock.id);
    for (let i = 1; i <= 8; i++) { g.fire('pointermove', p[0] + i * 12, p[1], L); g.frames(1); }
    let last = g.world.hand.x, frames = 0;
    g.fire('pointerup', p[0] + 96, p[1]);
    while (g.world.hand.holding && ++frames < 30) { g.frames(1); if (g.world.hand.holding) { expect(g.world.hand.x).toBeGreaterThanOrEqual(last - 0.05); last = g.world.hand.x; } }
    expect(rock.fly).toBe(1);
    expect(Math.abs(rock.x / 1000 - last)).toBeLessThan(5);
    const pile = g.put('pile', 250, 262, { res: 'wood', amount: 900 }), q = lift(g, pile, L, 0.4);
    expect(sim.gods[0].hand.amount).toBeGreaterThan(0);
    g.fire('pointerup', ...q); g.frames(10);
    const { amount } = sim.gods[0].hand;
    g.fire('pointerdown', 300, 600, L); g.fire('pointerup', 300, 600); g.frames(20);
    expect(sim.gods[0].hand.amount).toBeLessThan(amount);
    expect(codes).toEqual([]);
  });
});

describe('wheel and keys', () => {
  it('wheel zooms to the pointer, keys pull and turn the camera', () => {
    const g = makeEngine(), d = g.rig.dist;
    g.fire('wheel', 500, 400, { deltaX: 0, deltaY: -100, deltaMode: 0 }); g.frames(30);
    expect(g.rig.dist).toBeLessThan(d * 0.95);
    const { x, yaw } = g.rig, key = (code) => g.input.keydown({ code, target: null });
    key('KeyD'); key('KeyQ'); g.frames(10); g.input.keys.clear(); g.frames(30);
    expect(g.rig.x).toBeGreaterThan(x + 2); expect(g.rig.yaw).toBeGreaterThan(yaw);
    const still = g.rig.x;
    g.frames(10);
    expect(g.rig.x).toBe(still);
    g.input.keydown({ code: 'KeyD', target: { tagName: 'INPUT' } });
    expect(g.input.keys.size).toBe(0);
  });
});

describe('tools', () => {
  it('get the pointer first', () => {
    const g = makeEngine(), man = g.put('person', 256, 256), p = g.on(man), log = [];
    const tool = { down: (at, e) => { log.push(['down', e?.id]); return true; }, move: (at, e, ev, pressed) => log.push(['move', pressed]), up: () => log.push(['up']), cancel: () => log.push(['cancel']) };
    g.handControl.setTool(tool);
    g.fire('pointerdown', ...p, L); g.frames(20); g.fire('pointermove', p[0] + 60, p[1], L); g.fire('pointerup', p[0] + 60, p[1]);
    expect(log[0]).toEqual(['move', false]);
    expect(log).toContainEqual(['down', man.id]);
    expect(log).toContainEqual(['move', true]);
    expect(log.at(-1)).toEqual(['up']);
    expect(g.sent()).toEqual([]);
    g.fire('pointerdown', ...p, L);
    g.handControl.setTool(null);
    expect(log.at(-1)).toEqual(['cancel']);
    g.fire('pointerup', ...p);
    // a tool that does not want the press leaves it to the hand
    g.handControl.setTool({ down: () => false });
    lift(g, man);
    expect(types(g)).toEqual(['grab']);
  });
});

describe('touch', () => {
  it('long press grabs a tree, dragging across it pulls the land', () => {
    const g = makeEngine(), tree = g.put('tree', 256, 256, { size: 900 }), p = g.on(tree, 3), { x } = g.rig;
    g.fire('pointerdown', ...p, T); g.fire('pointermove', p[0] + 60, p[1], T); g.time += 200; g.fire('pointerup', p[0] + 60, p[1], T);
    expect(g.rig.x).toBeLessThan(x - 2);
    expect(g.sent()).toEqual([]);
    const q = g.on(tree, 3);
    g.fire('pointerdown', ...q, T); g.frames(20);
    expect(g.world.hand.holding).toBe(tree.id);
  });
  it('dragging lifts a small thing, which floats above the finger', () => {
    const g = makeEngine(), man = g.put('person', 256, 256), p = g.on(man);
    g.fire('pointerdown', p[0] + 12, p[1], T); g.fire('pointermove', p[0] + 40, p[1], T); g.frames(30);
    expect(g.world.hand.holding).toBe(man.id);
    const { x, y, z } = g.world.hand;
    expect(g.screen(x, y, z)[1]).toBeLessThan(p[1] - 25);
  });
  it('two fingers zoom and pull, the hand does nothing', () => {
    const g = makeEngine({ dist: 100 });
    g.fire('pointerdown', 450, 400, T); g.fire('pointerdown', 550, 400, { ...T, pointerId: 2 });
    for (let i = 1; i <= 10; i++) { g.fire('pointermove', 450 - i * 10, 400, T); g.fire('pointermove', 550 + i * 10, 400, { ...T, pointerId: 2 }); g.frames(1); }
    expect(g.rig.dist).toBeLessThan(60);
    g.fire('pointerup', 350, 400, T); g.fire('pointermove', 660, 450, { ...T, pointerId: 2 }); g.fire('pointerup', 660, 450, { ...T, pointerId: 2 });
    g.frames(40);
    expect(g.selected).toBeNull();
    expect(g.sent()).toEqual([]);
    expect(g.world.hand.visible).toBe(false);
  });
  it('a second finger moves the camera while one carries', () => {
    const g = makeEngine(), man = g.put('person', 256, 256), p = lift(g, man, T), { x } = g.rig;
    g.fire('pointerdown', 200, 600, { ...T, pointerId: 2 }); g.fire('pointermove', 300, 600, { ...T, pointerId: 2 });
    expect(g.rig.x).toBeLessThan(x - 2);
    expect(g.world.hand.holding).toBe(man.id);
    g.fire('pointerup', 300, 600, { ...T, pointerId: 2 }); g.fire('pointerup', ...p, T); g.frames(30);
    expect(types(g)).toEqual(['grab', 'release']);
  });
  it('a second finger stops pouring from starting', () => {
    const g = makeEngine();
    Object.assign(g.sim.gods[0].hand, { res: 'food', amount: 100 });
    g.fire('pointerdown', 450, 500, T); g.frames(2); g.fire('pointerdown', 550, 500, { ...T, pointerId: 2 }); g.frames(20);
    expect(g.sent()).toEqual([]);
  });
});
