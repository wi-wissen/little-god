import { describe, it, expect, beforeEach } from 'vitest';
import { newHud } from '../../src/game/hud.js';
import { ToolBox } from '../../src/game/tools/index.js';
import { makeEngine, makeSim } from './helpers.js';

let g;
const at = (x, z) => g.screen(x, g.sim.terrain.heightAt(x * 1000, z * 1000) / 1000, z);
const T = { pointerType: 'touch' };
beforeEach(() => {
  const sim = makeSim(), { handler } = sim;
  sim.handler = (type) => (type === 'wonder' || type === 'duelMove' ? { check: () => sim.refuse[type] ?? null, run() {} } : handler(type));
  g = makeEngine({ sim, dist: 90 });
  g.hud = newHud(); g.listeners = {};
  g.tools = new ToolBox(g, { addEventListener: (t, f) => { g.listeners[t] = f; }, removeEventListener() {} });
});

describe('great miracles', () => {
  it.each(['earthquake', 'hailstorm'])('%s: press sets the start, pulling gives the direction, letting go unleashes it', (type) => {
    g.tools.start('wonder', { building: 7, type });
    g.fire('pointermove', ...at(250, 260)); g.fire('pointerdown', ...at(250, 260), { buttons: 1 });
    g.fire('pointermove', ...at(270, 260), { buttons: 1 }); g.fire('pointerup', ...at(270, 260));
    const [cmd] = g.sent();
    expect(cmd).toMatchObject({ type: 'wonder', target: 7 });
    expect(Math.abs(cmd.x - 250000)).toBeLessThan(1500);
    expect(Math.abs(cmd.dir - 1024)).toBeLessThan(60); // towards +x
    expect([cmd.x, cmd.z, cmd.dir].every(Number.isSafeInteger)).toBe(true);
    expect(g.hud.tool).toBe('');
  });
  it('a finger confirms; the worldtree has no direction', () => {
    g.tools.start('wonder', { building: 7, type: 'worldtree' });
    g.fire('pointerdown', ...at(250, 260), { buttons: 1, ...T }); g.fire('pointerup', ...at(250, 260), T);
    expect(g.sent()).toEqual([]);
    g.tools.refresh();
    expect(g.hud.toolInfo).toMatchObject({ name: 'wonder', type: 'worldtree', turn: false, confirm: true, placed: true });
    g.tools.confirm();
    expect(g.sent()).toHaveLength(1);
  });
  it('refused: the tool stays and says why', () => {
    g.sim.refuse.wonder = 'err.influence';
    g.tools.start('wonder', { building: 7, type: 'siren' });
    g.fire('pointermove', ...at(250, 260)); g.fire('pointerdown', ...at(250, 260), { buttons: 1 }); g.fire('pointerup', ...at(250, 260));
    expect([g.sent().length, g.hud.hint.key, g.hud.tool]).toEqual([0, 'err.influence', 'wonder']);
  });
});

it('digits choose the move while the creature fights', () => {
  const key = (code) => { let used = false; g.listeners.keydown({ code, target: null, preventDefault() {}, stopImmediatePropagation() { used = true; } }); return used; };
  expect(key('Digit2')).toBe(false);
  g.hud.duel = {};
  expect(key('Digit2')).toBe(true);
  expect(g.sent()).toEqual([{ type: 'duelMove', god: 0, move: 'block' }]);
  g.sim.refuse.duelMove = 'err.duel.tired';
  key('Digit4');
  expect([g.sent().length, g.hud.hint.key]).toEqual([1, 'err.duel.tired']);
});
