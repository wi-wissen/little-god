import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { fitAt } from '../../src/game/handPlace.js';
import { surfaceAt } from '../../src/game/pick.js';
import { hungAt } from '../../src/render/hang.js';
import { createHand } from '../../src/render/views/hand.js';
import { makeEngine } from '../game/helpers.js';

const L = { buttons: 1 }, v = new T.Vector3();
/** @param {number} slope rise per metre @param {number} turn direction of the rise */
function scene(dist, slope, turn = 0, evil = dist !== 60) {
  const g = makeEngine({ dist }), scene = new T.Scene(); g.sim.gods[0].alignment = evil ? -1000 : 1000;
  g.sim.terrain.heightAt = (x, z) => Math.round(150000 + ((x - 256000) * Math.cos(turn) + (z - 256000) * Math.sin(turn)) * slope);
  g.rig.lookAt(256, 256, { dist, instant: true }); g.rig.update(0);
  const ctx = { scene, camera: g.rig.camera, sim: g.sim, hand: g.world.hand, god: 0, world: {} }, view = createHand(ctx), root = scene.children.find((o) => o.isGroup);
  const run = (n) => { for (let i = 0; i < n; i++) { g.frames(1); view.update({ dt: 0.02, sim: g.sim }); } };
  /** Every point of skin and jewellery as it is drawn, good and evil */
  const each = (f) => { root.updateMatrixWorld(true); root.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i); if (o.isSkinnedMesh) { if (v.z < -1.8) continue; } const e = o.geometry.attributes.aEvil; if (evil && e) { v.x += e.getX(i); v.y += e.getY(i); v.z += e.getZ(i); } if (o.isSkinnedMesh) { o.applyBoneTransform(i, v); } f(v.applyMatrix4(o.matrixWorld)); } }); };
  const above = () => { let low = Infinity; each((p) => { low = Math.min(low, p.y - surfaceAt(g.sim.terrain, p.x, p.z)); }); return low; };
  return { g, view, root, run, each, above };
}

describe('the hand never cuts the ground', () => {
  for (const [name, slope, turn] of /** @type {[string, number, number][]} */ ([['flat', 0, 0], ['rising to the right', 1, 0], ['rising to the left', 1, Math.PI], ['rising to the viewer', 0.8, Math.PI / 2], ['rising away', 0.8, -Math.PI / 2]])) {
    it(`empty, on land ${name}: hovering and pulling, near and far`, () => {
      for (const dist of [9, 60, 220]) {
        const s = scene(dist, slope, turn); s.g.fire('pointermove', 500, 450); s.run(12); expect(s.above(), `open ${dist}`).toBeGreaterThan(0);
        // still under the pointer after it has made room
        const [x, y] = s.g.screen(...s.root.position.toArray()); expect(Math.hypot(x - 500, y - 450)).toBeLessThan(0.5);
        s.g.fire('pointerdown', 500, 450, L); for (let i = 0; i < 8; i++) { s.g.fire('pointermove', 500 + i, 450, L); s.run(5); expect(s.above(), `pull ${dist}`).toBeGreaterThan(0); }
        s.view.dispose();
      }
    });
    it(`with something in it, on land ${name}: lifted, carried and set down`, () => {
      for (const [kind, more] of /** @type {[string, any][]} */ ([['person', {}], ['rock', { size: 1200 }], ['tree', { size: 900 }], ['animal', { species: 'sheep' }], ['relic', { relic: 'table' }]])) for (const dist of [20, 110]) {
        const s = scene(dist, slope, turn), e = s.g.put(kind, 256, 256, more), p = s.g.on(e, 0.6);
        s.g.fire('pointermove', ...p); s.g.fire('pointerdown', ...p, L); let low = Infinity; const go = (n) => { for (let i = 0; i < n; i++) { s.run(1); low = Math.min(low, s.above()); } };
        go(14); expect(s.g.world.hand.holding, kind).toBe(e.id); s.g.fire('pointermove', p[0] + 40, p[1] + 10, L); go(8); s.g.fire('pointerup', p[0] + 40, p[1] + 10); go(26);
        expect(low, `${kind} ${dist}`).toBeGreaterThan(0); expect(s.g.world.hand.holding).toBe(0); s.view.dispose();
      }
    });
  }
  it('what it holds stands on the ground when it is set down, instead of sinking in', () => {
    const { g } = scene(40, 0), man = g.put('person', 256, 256), low = surfaceAt(g.sim.terrain, 256, 256);
    expect(hungAt({ x: 256, y: low, z: 256 }, man, g.sim) - low).toBeCloseTo(1.45); expect(hungAt({ x: 256, y: low + 5, z: 256 }, man, g.sim)).toBe(low + 5);
  });
});

describe('the hand at the edge', () => {
  it('is never cut off: all of it is inside, or none of it', () => {
    for (const dist of [9, 60, 220]) {
      const s = scene(dist, 0); s.g.fire('pointermove', 500, 450); s.run(5); let shown = 0, gone = 0;
      for (const [x, y] of [[500, 795], [500, 770], [500, 740], [500, 700], [3, 450], [40, 450], [90, 450], [997, 450], [950, 450], [900, 450], [970, 770], [930, 730]]) {
        s.g.fire('pointermove', x, y); s.run(12); if (!s.root.visible) { gone++; continue; }
        shown++; let most = 0; s.each((p) => { p.project(s.g.rig.camera); most = Math.max(most, Math.abs(p.x), Math.abs(p.y)); }); expect(most, `${dist} m, ${x} ${y}, ${fitAt((x / 500) - 1, 1 - y / 400, dist, s.g.rig.camera)}`).toBeLessThanOrEqual(1);
      }
      expect(gone).toBeGreaterThan(2); expect(shown).toBeGreaterThan(2); s.view.dispose();
    }
  });
  it('shrinks away softly when the pointer leaves and is back at once', () => {
    const s = scene(60, 0); s.g.fire('pointermove', 500, 450); s.run(5); const full = s.root.scale.x;
    s.g.fire('pointerleave', 0, 0); s.run(2); expect(s.root.visible).toBe(true); expect(s.root.scale.x).toBeLessThan(full); s.run(8); expect(s.root.visible).toBe(false);
    s.g.fire('pointermove', 420, 420); s.run(1); expect(s.root.visible).toBe(true); expect(s.root.scale.x).toBeGreaterThan(full * 0.9);
  });
});
