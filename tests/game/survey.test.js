import { describe, it, expect, vi } from 'vitest';
import * as T from 'three';
import { fertile } from '../../src/game/tools/ghost.js';
import { newHud } from '../../src/game/hud.js';
import { ToolBox } from '../../src/game/tools/index.js';
import { addBuilding, addTown } from '../../src/sim/town.js';
import { Sim } from '../../src/sim/sim.js';
import { makeEngine } from './helpers.js';

const given = vi.hoisted(() => ({ around: [], fert: 1400 }));
vi.mock('../../src/sim/readings.js', async (real) => ({ ...(await real()), surroundings: () => given.around, fieldYield: () => given.fert }));

describe('what the outline tells', () => {
  const engine = () => {
    const sim = new Sim({ land: 'empty', seed: 3 }), g = makeEngine({ sim, dist: 70 });
    g.world.scene = new T.Scene(); g.hud = newHud(); g.tools = new ToolBox(g, null);
    g.town = addTown(sim, { god: 0, x: 256000, z: 256000 });
    g.homes = [addBuilding(sim, g.town, 'villa', 236000, 240000), addBuilding(sim, g.town, 'villa', 276000, 276000)];
    sim.step();
    return g;
  };
  const point = (g, x, z) => { g.fire('pointermove', ...g.screen(x, g.sim.terrain.heightAt(x * 1000, z * 1000) / 1000, z)); g.tools.refresh(); };
  it('marks homes that gain green and those that lose red, in two meshes, and tells impress and place', () => {
    const g = engine();
    given.around = [{ id: g.homes[0].id, delta: -5 }, { id: g.homes[1].id, delta: 8 }, { id: 99999, delta: 3 }];
    g.tools.place('villa'); point(g, 238, 262);
    const { parts } = g.tools.tool.ghost, { toolInfo } = g.hud;
    expect(toolInfo).toMatchObject({ code: '', around: { up: 1, down: 1, homesUp: 1, homesDown: 1, worksUp: 0, worksDown: 0 }, yield: null });
    expect(toolInfo.impress.parts.base).toBeGreaterThan(0); expect(Number.isInteger(toolInfo.impress.parts.place)).toBe(true);
    expect(toolInfo.impress.add).toBeGreaterThanOrEqual(toolInfo.impress.parts.base + toolInfo.impress.parts.place);
    expect(parts.get('up').mesh.visible && parts.get('down').mesh.visible).toBe(true);
    expect(parts.get('up').mesh.material.uniforms.color.value.g).toBeGreaterThan(parts.get('down').mesh.material.uniforms.color.value.g);
    // Slower is not forbidden: no stripes and no cross
    expect([parts.get('up'), parts.get('down')].map((p) => p.mesh.material.uniforms.bad.value)).toEqual([0, 0]);
    // Not by colour alone: a plus and a minus over the roofs
    { const { mesh } = parts.get('signs'), { good, position } = mesh.geometry.attributes; expect([mesh.visible, [...good.array].sort()]).toEqual([true, [0, 1]]); expect(position.count).toBe(2); expect(position.getY(0)).toBeGreaterThan(g.sim.terrain.heightAt(236000, 240000) / 1000 + 5); }
    point(g, 256, 256); // no room there: nothing to compare
    expect(g.hud.toolInfo).toMatchObject({ impress: null, around: { up: 0, down: 0 } }); expect(parts.get('up').mesh.visible || parts.get('signs').mesh.visible).toBe(false);
    g.tools.stop();
    expect(g.world.scene.children).toHaveLength(0);
  });
  it('tints a field by its fertility', () => {
    const g = engine(), hex = () => g.tools.tool.ghost.parts.get('foot').mesh.material.uniforms.color.value.getHex();
    given.around = []; g.sim.cache.influence = null;
    g.tools.place('field'); point(g, 238, 262);
    expect(g.hud.toolInfo).toMatchObject({ code: '', yield: 1400 });
    expect(hex()).toBe(fertile(1400));
    given.fert = 500; g.tools.refresh();
    expect(hex()).toBe(fertile(500)); expect(fertile(500)).not.toBe(fertile(1000)); expect(fertile(1000)).not.toBe(fertile(1400));
  });
});
