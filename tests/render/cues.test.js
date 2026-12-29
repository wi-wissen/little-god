import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { LASTS, createCues, glowAt } from '../../src/render/views/cues.js';

describe('what a line points at in the world', () => {
  it('the square shines around the middle of the town and is dark again, the arrow stands over the field', () => {
    const sim = new Sim({ land: 'beach', seed: 1, options: { story: 1 } }), scene = new T.Scene(), camera = new T.PerspectiveCamera(), view = createCues({ sim, scene, camera, god: 0 }), { square, pointer } = view.stats, run = (s) => { for (let t = 0; t < s; t += 0.1) view.update({ dt: 0.1 }); };
    run(1); expect([square.visible, pointer.visible]).toEqual([false, false]);
    view.event({ type: 'cue', cue: 'square', god: 1 }); run(0.5); expect(square.visible).toBe(false);
    view.event({ type: 'cue', cue: 'square', god: 0 }); run(1); expect(square.visible).toBe(true);
    const [town] = sim.list('town'), p = square.geometry.attributes.position; expect([p.getX(0), p.getZ(0)]).toEqual([town.x / 1000, town.z / 1000]);
    run(LASTS.square); expect(square.visible).toBe(false);
    view.event({ type: 'cue', cue: 'field', god: 0 }); run(1); const f = sim.list('building').find((b) => b.type === 'field');
    expect(pointer.visible).toBe(true); expect([pointer.position.x, pointer.position.z]).toEqual([f.x / 1000, f.z / 1000]);
    run(LASTS.field); expect(pointer.visible).toBe(false); view.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('the light stays between nothing and full', () => { for (const calm of [false, true]) for (let t = -1; t < 7; t += 0.1) { const v = glowAt(t, calm); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } });
});
