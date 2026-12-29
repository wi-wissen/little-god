import { describe, it, expect, beforeEach } from 'vitest';
import { newHud, refreshHud } from '../../src/game/hud.js';
import { ToolBox } from '../../src/game/tools/index.js';
import { World } from '../../src/render/World.js';
import { addTown } from '../../src/sim/town.js';
import { Sim } from '../../src/sim/sim.js';
import { makeEngine } from './helpers.js';

const L = { buttons: 1 }, T = { pointerType: 'touch', buttons: 1 };
let g;
beforeEach(() => {
  const sim = new Sim({ land: 'empty', seed: 3 });
  g = makeEngine({ sim, dist: 60 });
  g.hud = newHud();
  g.listeners = {};
  g.tools = new ToolBox(g, { addEventListener: (t, f) => { g.listeners[t] = f; }, removeEventListener() {} });
  g.key = (code) => { let used = false; g.listeners.keydown({ code, target: null, preventDefault() {}, stopImmediatePropagation() { used = true; } }); return used; };
  g.rejects = [];
  const step = g.step;
  g.step = () => { step(); g.rejects.push(...sim.events.filter((e) => e.type === 'reject').map((e) => e.code)); };
  addTown(sim, { god: 0, x: 256000, z: 230000 });
  sim.step();
});
const buy = (...items) => g.sim.gods[0].unlocked.push(...items);
const rocks = (n) => Array.from({ length: n }, (_, i) => g.put('rock', 246 + i * 6, 262, { size: 700, ore: 100 }));
const glide = (a, b, n, more) => { for (let i = 1; i <= n; i++) { g.fire('pointermove', a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, more); g.frames(1); } };
/** Lift the first one and sweep over the others */
function sweep(list, more) {
  const a = g.on(list[0], 0.4), b = g.on(list.at(-1), 0);
  g.fire('pointermove', ...a, { ...more, buttons: 0 }); g.fire('pointerdown', ...a, more); g.frames(20);
  expect(g.sim.gods[0].hand.holds).toBe(list[0].id);
  glide(a, b, 60, more); g.frames(20);
  return b;
}

describe('several things', () => {
  it('Shift and mouse: things swept over join and hang apart; let go, they glide to their places', () => {
    buy('hand.several');
    const list = rocks(3), b = sweep(list, { ...L, shiftKey: true }), h = g.sim.gods[0].hand, { more } = g.world.hand;
    expect([h.holds, ...h.more].sort()).toEqual(list.map((r) => r.id));
    expect([...more.keys()]).toEqual(h.more);
    const seen = [g.world.hand, ...more.values()];
    for (const p of seen) for (const q of seen) if (p !== q) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(0.6);
    // the picture takes the places from there
    expect(World.prototype.pos.call({ ctx: { world: {} }, hand: g.world.hand, interp: null }, h.more[0], 0)).toMatchObject({ x: more.get(h.more[0]).x });
    g.fire('pointerup', ...b);
    g.frames(40);
    expect(h).not.toHaveProperty('more'); expect(h.holds).toBe(0);
    expect(more.size).toBe(0);
    expect(new Set(list.map((r) => `${r.x} ${r.z}`)).size).toBe(3);
    expect(g.rejects).toEqual([]);
  });
  it('without the ability, or switched off, nothing joins', () => {
    const list = rocks(3);
    let b = sweep(list, { ...L, shiftKey: true });
    expect(g.sim.gods[0].hand).not.toHaveProperty('more');
    g.fire('pointerup', ...b); g.frames(20);
    buy('hand.several');
    b = sweep(list, L);
    expect(g.sim.gods[0].hand).not.toHaveProperty('more');
  });
  it('touch: the switch does it, also while something is carried', () => {
    g.tools.toggleSeveral();
    expect([g.hud.several, g.hud.hint.key]).toEqual([false, 'err.hand.several']);
    buy('hand.several');
    refreshHud(g);
    expect(g.hud.god.several).toBe(true);
    expect(g.key('KeyC')).toBe(true); g.tools.toggleSeveral();
    expect(g.hud.several).toBe(false);
    const list = rocks(3), a = g.on(list[0], 0.4);
    g.fire('pointerdown', ...a, T); g.frames(25);
    g.tools.toggleSeveral();
    glide(a, g.on(list[2], 0), 60, T); g.frames(20);
    expect(g.sim.gods[0].hand.more?.length).toBe(2);
  });
  it('the next one moves up when the first vanishes', () => {
    buy('hand.several');
    const list = rocks(3), b = sweep(list, { ...L, shiftKey: true });
    g.sim.remove(list[0]); g.frames(10);
    expect(g.handControl.carry.id).toBe(list[1].id);
    g.fire('pointerup', ...b); g.frames(40);
    expect(g.sim.gods[0].hand.holds).toBe(0);
  });
});

describe('ghost hand', () => {
  const swipe = (e, more) => {
    const [x, y] = g.on(e, 0.4);
    g.fire('pointermove', x - 90, y, { ...more, buttons: 0 }); g.frames(2);
    g.fire('pointerdown', x - 90, y, more); glide([x - 90, y], [x + 90, y], 10, more); g.fire('pointerup', x + 90, y, { ...more, buttons: 0 });
  };
  it('a swipe pushes the thing away, by mouse and by finger; the land stays', () => {
    const [rock] = rocks(1);
    expect(g.key('KeyH')).toBe(false);
    g.tools.push();
    expect([g.hud.tool, g.hud.hint.key]).toEqual(['', 'err.hand.ghost']);
    buy('hand.ghost');
    expect(g.key('KeyH')).toBe(true);
    expect(g.hud.tool).toBe('push');
    for (const more of [L, T]) {
      const x = rock.x, view = g.rig.x;
      swipe(rock, more); g.frames(150);
      expect(rock.x - x).toBeGreaterThan(1500);
      expect(g.rig.x).toBe(view);
      expect(g.sim.gods[0].hand.holds).toBe(0);
    }
    expect(g.rejects).toEqual([]);
    expect(g.key('Escape')).toBe(true);
    expect(g.hud.tool).toBe('');
  });
});
