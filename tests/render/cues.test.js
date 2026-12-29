import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { LASTS, createCues, glowAt } from '../../src/render/views/cues.js';

describe('what a line points at in the world', () => {
  it('the place for the table shines from the request on until it is done, as wide as what counts; the arrow stands over the field', () => {
    const sim = new Sim({ land: 'beach', seed: 1, options: { story: 1 } }), scene = new T.Scene(), camera = new T.PerspectiveCamera(), view = createCues({ sim, scene, camera, god: 0 }), { pools, pointer } = view.stats, run = (s) => { for (let t = 0; t < s; t += 0.1) view.update({ dt: 0.1 }); }, lit = () => pools.filter((p) => p.visible).length;
    sim.run(10); run(1); expect([lit(), pointer.visible]).toEqual([0, false]);
    sim.command({ type: 'skipSteps', god: 0 }); sim.run(15); run(60); expect(lit()).toBe(1);
    const { Psquare: P } = sim.def.places, p = pools[0].geometry.attributes.position, far = Array.from({ length: p.count }, (_, i) => Math.hypot(p.getX(i) - P.x / 1000, p.getZ(i) - P.z / 1000)); expect(Math.min(...far)).toBeCloseTo(0); expect(Math.max(...far)).toBeCloseTo(9, 3);
    const near = sim.def.table.find((r) => r.id === 'stands').if; expect(JSON.stringify(near)).toContain('["relic:table","Psquare","9"]');
    // still there with the table in the hand, gone once it stands
    const t = sim.list('relic').find((r) => r.relic === 'table'); sim.command({ type: 'grab', god: 0, target: t.id }); sim.run(10); run(1); expect(lit()).toBe(1);
    Object.assign(sim.sys.goals.rows.t1, { s: 2, at: sim.tick }); sim.run(5); run(1); expect(lit()).toBe(0);
    view.event({ type: 'cue', cue: 'field', god: 0 }); run(1); const f = sim.list('building').find((b) => b.type === 'field');
    expect(pointer.visible).toBe(true); expect([pointer.position.x, pointer.position.z]).toEqual([f.x / 1000, f.z / 1000]);
    run(LASTS.field); expect(pointer.visible).toBe(false); view.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('the light stays between nothing and full', () => { for (const calm of [false, true]) for (let t = -1; t < 7; t += 0.1) { const v = glowAt(t, calm); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } });
});
