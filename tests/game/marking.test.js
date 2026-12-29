// The house of a stack of firewood is marked, with mouse and finger; tests/render/hearths.test.js shows the signs over the houses.
import { describe, expect, it } from 'vitest';
import { Marking, houseOf } from '../../src/game/marking.js';
import { newHud } from '../../src/game/hud.js';
import { Sim } from '../../src/sim/sim.js';

describe('whose firewood', () => {
  function engine(touch = false) {
    const sim = new Sim({ land: 'beach', seed: 1, options: { story: 1 } }); sim.run(20);
    const e = sim.list('pile').find((o) => o.named === 'firewood1'), pointer = { nx: 0, ny: 0, touch, on: true, down: false };
    const g = { sim, god: 0, hud: newHud(), world: {}, handControl: { pointer, plain: true, act: '', carry: null, entity: { id: e.id } } };
    return { g, e, sim, marks: new Marking(g), h: g.handControl };
  }
  it('a stack of the story has its house, other wood has none', () => {
    const { sim, e } = engine(), other = sim.add({ kind: 'pile', x: e.x, z: e.z, res: 'wood', amount: 50 });
    expect(houseOf(sim, e)).toBe(e.kept); expect(sim.get(e.kept).type).toBe('villa'); expect(houseOf(sim, other)).toBe(0); expect(houseOf(sim, null)).toBe(0);
  });
  it('marked while the mouse is over it or the hand holds it, not in a farewell', () => {
    const { g, e, marks, h } = engine();
    marks.update(1000); expect(g.world.marked).toBe(e.kept); h.entity = null; marks.update(1100); expect(g.world.marked).toBe(0);
    h.plain = false; h.carry = { id: e.id }; marks.update(9000); expect(g.world.marked).toBe(e.kept);
    g.hud.held = true; marks.update(9100); expect(g.world.marked).toBe(0);
  });
  it('a tap with the finger is enough: the mark stays when it has gone', () => {
    const { g, e, marks, h } = engine(true);
    marks.update(1000); h.pointer.on = false; marks.update(2500); expect(g.world.marked).toBe(e.kept); marks.update(4000); expect(g.world.marked).toBe(0);
  });
});
