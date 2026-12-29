import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { createHearths, hearthsOf } from '../../src/render/views/hearths.js';

describe('the fire of the households', () => {
  const sim = new Sim({ land: 'beach', seed: 1, options: { story: 1 } }); sim.run(20);
  const stacks = sim.list('pile').filter((e) => e.named), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500);
  it('burns over both villas while their wood lies there, is out while they are cold, and then nobody speaks of it any more', () => {
    camera.position.set(240, 40, 340); camera.lookAt(225, 0, 300);
    const world = {}, view = createHearths({ sim, scene, camera, world, god: 0 }), look = () => { view.update({ time: 0 }); return view.stats.list.map((h) => h.cold); };
    expect(hearthsOf(sim)).toHaveLength(2); expect(look()).toEqual([false, false]); expect(view.stats).toMatchObject({ count: 2, marked: false });
    world.marked = stacks[0].kept; look(); expect(view.stats.marked).toBe(true); world.marked = 0; look(); expect(view.stats.marked).toBe(false);
    const house = sim.get(stacks[0].kept); sim.remove(stacks[0]); house.cold = sim.tick + 50; sim.tick += 10;
    expect(look().sort()).toEqual([false, true]);
    sim.tick += 60; expect(look()).toEqual([false]);
    view.dispose(); expect(scene.children).toHaveLength(0);
  });
});
