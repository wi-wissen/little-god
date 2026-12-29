import { describe, it, expect } from 'vitest';
import * as T from 'three';
import { createHand as createModel } from '../../src/render/placeholders/hand.js';
import { createHand } from '../../src/render/views/hand.js';
import { makeEngine } from './helpers.js';

describe('placeholder hand', () => {
  it('has the agreed interface, takes all poses softly and is about 4.5 m long', () => {
    const h = createModel(), size = () => { h.object.updateMatrixWorld(true); return new T.Box3().setFromObject(h.object, true).getSize(new T.Vector3()); };
    const open = size();
    expect(open.z).toBeGreaterThan(3.8); expect(open.z).toBeLessThan(5.2);
    h.setPose('grab');
    h.update(0.016);
    expect(size().z).toBeGreaterThan(open.z * 0.85);
    for (const p of ['grab', 'point', 'stroke', 'slap', 'open']) { h.setPose(p); h.setAlignment(0); for (let i = 0; i < 60; i++) h.update(0.05); expect(Number.isFinite(size().length())).toBe(true); }
    h.dispose();
  });
  it('is shown only while the hand is visible, with its mark on the ground', () => {
    const g = makeEngine(), scene = new T.Scene(), ctx = { scene, camera: g.rig.camera, sim: g.sim, hand: g.world.hand }, view = createHand(ctx);
    view.update({ dt: 0.02, sim: g.sim });
    expect(scene.children.some((c) => c.visible)).toBe(false);
    g.fire('pointermove', 500, 500); g.frames(2);
    view.update({ dt: 0.02, sim: g.sim });
    expect(scene.children.every((c) => c.visible)).toBe(true);
    view.dispose();
    expect(scene.children.length).toBe(0);
  });
});
