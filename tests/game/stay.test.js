import { describe, it, expect } from 'vitest';
import { STAY_S } from '../../src/game/HandControl.js';
import { pickFloat } from '../../src/game/floats.js';
import { newHud } from '../../src/game/hud.js';
import { ToolBox } from '../../src/game/tools/index.js';
import { addTown } from '../../src/sim/town.js';
import { Sim } from '../../src/sim/sim.js';
import { makeEngine } from './helpers.js';

const L = { buttons: 1 }, T = { pointerType: 'touch', buttons: 1 }, LONG = Math.ceil((STAY_S * 1000) / 20) + 20;
const types = (g) => g.sent().map((c) => (c.type === 'scoop' ? `scoop${c.on}` : c.type));
const field = (g, more) => g.put('building', 256, 256, { type: 'field', w: 16000, d: 12000, h: 1000, ripe: 1000, crop: 800, ...more });

describe('staying still scoops', () => {
  for (const [name, more] of [['mouse', L], ['finger', T]]) for (const kind of ['tree', 'rock']) {
    it(`${name}, ${kind}: held where it stands; still for a second scoops, a move carries it away`, () => {
      const g = makeEngine(), e = g.put(kind, 256, 256, { size: 1000, ore: 300 }), p = g.on(e, kind === 'tree' ? 3 : 0.8);
      g.fire('pointerdown', ...p, more); g.frames(25);
      expect(g.world.hand.holding).toBe(e.id);
      expect(g.sim.gods[0].hand.holds).toBe(e.id);
      expect(Math.abs(g.world.hand.y - g.sim.terrain.heightAt(256000, 256000) / 1000)).toBeLessThan(0.01);
      expect(g.world.hand.stay).toBeGreaterThan(0.2);
      g.frames(LONG - 25);
      expect(types(g)).toEqual(['grab', 'release', 'scoop1']);
      expect(g.sent()[1]).toMatchObject({ x: 256000, z: 256000, vx: 0, vy: 0, vz: 0 });
      expect(g.sent()[2]).toMatchObject({ target: e.id });
      expect(g.sim.gods[0].hand.scoop).toBe(e.id);
      expect(g.world.hand.stay).toBe(0);
      g.fire('pointerup', ...p, { ...more, buttons: 0 }); g.frames(10);
      expect(types(g).at(-1)).toBe('scoop0');

      const h = makeEngine(), o = h.put(kind, 256, 256, { size: 1000, ore: 300 }), q = h.on(o, kind === 'tree' ? 3 : 0.8);
      h.fire('pointerdown', ...q, more); h.frames(25);
      for (let i = 1; i <= 5; i++) { h.fire('pointermove', q[0] + i * 12, q[1], more); h.frames(1); }
      h.frames(LONG);
      expect(types(h)).toEqual(['grab']);
      expect(h.world.hand.holding).toBe(o.id);
      expect(h.world.hand.y - h.sim.terrain.heightAt(256000, 256000) / 1000).toBeGreaterThan(1.5);
    });
    it(`${name}, ${kind}: without anything to give, or refused by the simulation, it is lifted as ever`, () => {
      const g = makeEngine();
      g.sim.refuse.scoop = 'err.hand.target';
      const e = g.put(kind, 256, 256, { size: 1000, ore: 300 }), p = g.on(e, kind === 'tree' ? 3 : 0.8);
      g.fire('pointerdown', ...p, more); g.frames(LONG);
      expect(types(g)).toEqual(['grab']);
      expect(g.world.hand.y - g.sim.terrain.heightAt(256000, 256000) / 1000).toBeGreaterThan(1.5);
    });
  }
  it('a ripe field: a tap selects, a drag pulls the land also after a moment, staying scoops', () => {
    const g = makeEngine(), f = field(g), p = g.on(f, 0.2);
    g.fire('pointerdown', ...p, L); g.frames(25);
    expect(g.world.hand.stay).toBeGreaterThan(0.3);
    g.fire('pointerup', ...p);
    expect(g.selected).toBe(f.id);
    const { x } = g.rig;
    g.time += 900; g.fire('pointerdown', ...p, L); g.frames(25); g.fire('pointermove', p[0] + 90, p[1], L); g.frames(LONG); g.time += 200; g.fire('pointerup', p[0] + 90, p[1]);
    expect(g.rig.x).toBeLessThan(x - 2);
    expect(g.sent()).toEqual([]);
    const q = g.on(f, 0.2);
    g.fire('pointerdown', ...q, L); g.frames(LONG);
    expect(types(g)).toEqual(['scoop1']);
    g.fire('pointerup', ...q); g.frames(8);
    expect(types(g)).toEqual(['scoop1', 'scoop0']);
  });
  it('a mine stays where it is and gives to a hand that stays on it', () => {
    const g = makeEngine(), e = g.put('mine', 256, 256, { res: 'ore', left: 20000 }), p = g.on(e, 0.8);
    g.fire('pointerdown', ...p, L); g.frames(LONG);
    expect(types(g)).toEqual(['scoop1']); expect(g.sent()[0].target).toBe(e.id);
    g.fire('pointerup', ...p); g.frames(8);
    expect(types(g)).toEqual(['scoop1', 'scoop0']);
  });
  it('an empty field leaves the land to the press', () => {
    const g = makeEngine(), f = field(g, { crop: 0 }), p = g.on(f, 0.2);
    g.fire('pointerdown', ...p, L); g.frames(LONG);
    expect(g.sent()).toEqual([]); expect(g.handControl.act).toBe('land');
  });
  it('with wood in the hand a tree gives more at once', () => {
    const g = makeEngine(), e = g.put('tree', 256, 256, { size: 1000 }), p = g.on(e, 3);
    Object.assign(g.sim.gods[0].hand, { res: 'wood', amount: 300 });
    g.fire('pointerdown', ...p, L); g.frames(20);
    expect(types(g)).toEqual(['scoop1']);
  });
});

describe('shaking', () => {
  const wiggle = (g, p, more, n = 40) => { for (let i = 1; i <= n; i++) { g.time += 16; const k = (i / 14) % 1; g.fire('pointermove', p[0] + (k < 0.5 ? k * 4 : 4 - k * 4) * 60, p[1], more); } };
  it('lets go once, and letting go of the button adds nothing', () => {
    const g = makeEngine(), man = g.put('person', 256, 256), p = g.on(man), handler = g.sim.handler;
    g.sim.handler = (type) => (type === 'shake' ? { check: () => null, run: (s, c) => { const { hand } = s.gods[c.god], e = s.get(hand.holds); hand.holds = 0; if (e) delete e.heldBy; } } : handler(type));
    g.fire('pointerdown', ...p, L); g.frames(20);
    wiggle(g, p, L); g.fire('pointerup', ...p); g.frames(20);
    expect(types(g)).toEqual(['grab', 'shake']);
    expect(g.world.hand.holding).toBe(0); expect(g.handControl.carrying).toBe(false);
  });
  it('is no command while the hand is empty or the simulation does not know it', () => {
    const g = makeEngine(), man = g.put('person', 256, 256), p = g.on(man);
    g.fire('pointerdown', ...p, L); g.frames(20); wiggle(g, p, L);
    expect(types(g)).toEqual(['grab']); expect(g.handControl.carrying).toBe(true);
  });
});

describe('floating things', () => {
  const engine = () => {
    const sim = new Sim({ land: 'empty', seed: 3 }), g = makeEngine({ sim, dist: 70 }), send = sim.command.bind(sim);
    sim.log = []; sim.command = (c) => { sim.log.push(c); send(c); };
    g.sent = () => sim.log.filter((c) => c.type !== 'hand');
    g.hud = newHud(); g.tools = new ToolBox(g, null);
    g.town = addTown(sim, { god: 0, x: 256000, z: 256000 }); sim.step();
    const y = sim.terrain.heightAt(256000, 256000) / 1000 + 15;
    g.world.floats = [{ id: 'wish', kind: 'wish', type: 'villa', x: 256, y, z: 256, r: 2.5 }];
    g.at = g.screen(256, y, 256);
    return g;
  };
  it('the wish: a tap begins to build, with a finger the outline waits', () => {
    const g = engine();
    g.fire('pointermove', ...g.at); g.frames(1);
    expect(g.handControl.pose()).toBe('point');
    g.fire('pointerdown', ...g.at, L); g.frames(30); g.fire('pointerup', ...g.at);
    expect(g.hud.toolInfo).toMatchObject({ name: 'build', type: 'villa', touch: false });
    g.tools.stop();
    g.fire('pointerdown', ...g.at, T); g.fire('pointerup', ...g.at, { ...T, buttons: 0 });
    expect(g.hud.toolInfo).toMatchObject({ type: 'villa', touch: true, placed: true, confirm: true });
  });
  it('the wish is pulled into the land and built where it is let go; a finger confirms', () => {
    const g = engine(), to = g.screen(236, g.sim.terrain.heightAt(236000, 270000) / 1000, 270), { x } = g.rig;
    g.fire('pointerdown', ...g.at, L); for (let i = 1; i <= 6; i++) g.fire('pointermove', g.at[0] + ((to[0] - g.at[0]) * i) / 6, g.at[1] + ((to[1] - g.at[1]) * i) / 6, L);
    expect(g.hud.toolInfo.placed || g.tools.tool.placed).toBe(true);
    g.fire('pointerup', ...to);
    expect(g.sent()).toHaveLength(1);
    expect(g.sent()[0]).toMatchObject({ type: 'build', building: 'villa' });
    expect(Math.hypot(g.sent()[0].x - 236000, g.sent()[0].z - 270000)).toBeLessThan(1500);
    expect(g.rig.x).toBe(x);
    const h = engine();
    h.fire('pointerdown', ...h.at, T); h.fire('pointermove', h.at[0] + 20, h.at[1], T); h.fire('pointermove', ...to, T); h.fire('pointerup', ...to, { ...T, buttons: 0 });
    expect(h.sent()).toEqual([]);
    h.tools.confirm();
    expect(h.sent()).toHaveLength(1);
  });
  it('an orb: a tap prepares its miracle or tells why not, a drag pulls the land', () => {
    const g = engine();
    g.world.orbs = [{ ...g.world.floats[0], id: 'orb', kind: 'orb', miracle: 'water' }]; g.world.floats = [];
    const tap = () => { g.time += 1000; g.fire('pointerdown', ...g.at, L); g.fire('pointerup', ...g.at); };
    tap();
    expect(g.sent()).toEqual([]); expect(g.hud.hint.key).toMatch(/^err\.miracle/);
    g.sim.options = { free: true }; Object.assign(g.sim.gods[0], { mana: 1e6 }); g.sim.gods[0].unlocked.push('water', 'miracle.water');
    tap();
    expect(g.sent()).toEqual([{ type: 'prepare', god: 0, miracle: 'water' }]);
    g.sim.queue.length = 0; const { x } = g.rig;
    g.time += 1000; g.fire('pointerdown', ...g.at, L); g.fire('pointermove', g.at[0] + 80, g.at[1], L);
    expect(g.rig.x).not.toBe(x);
  });
  it('what stands in front, lies far away or beside the pointer is not touched', () => {
    const ray = { ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 1 }, f = { id: 'a', kind: 'orb', on: 7, x: 0, y: 0, z: 40, r: 0.5 }, world = { orbs: [f] }, o = { pixel: 0.001 };
    expect(pickFloat(ray, world, o)).toBe(f);
    expect(pickFloat(ray, world, { ...o, entity: { id: 3, s: 20 } })).toBe(null);
    expect(pickFloat(ray, world, { ...o, entity: { id: 7, s: 20 } })).toBe(f);
    expect(pickFloat(ray, world, { ...o, end: 30 })).toBe(null);
    expect(pickFloat(ray, world, { pixel: 0.01 })).toBe(null);
    expect(pickFloat({ ...ray, ox: 0.75 }, world, o)).toBe(null);
    expect(pickFloat({ ...ray, ox: 0.75 }, world, { ...o, touch: true })).toBe(f);
  });
});
