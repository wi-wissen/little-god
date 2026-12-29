import { afterEach, describe, expect, it } from 'vitest';
import * as T from 'three';
import { createHand } from '../../src/render/views/hand.js';
import { handLook, SKIN } from '../../src/render/handLook.js';
import { setHand, settings } from '../../src/ui/settings.js';
import { Sim } from '../../src/sim/sim.js';

const defaults = { ...handLook };
afterEach(() => { for (const [k, v] of Object.entries(defaults)) setHand(k, v); });

function scene() {
  const sim = new Sim({ land: 'empty', seed: 3 }), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 16 / 9);
  const at = { x: 256, y: 8, z: 256 }, hand = { ...at, at, visible: true, pose: 'open', cursor: { nx: -0.35, ny: 0.1 } };
  const ctx = { sim, scene, camera, hand, world: { size: [1600, 900] } }, view = createHand(ctx);
  const skin = scene.getObjectByName('skin'), uniforms = skin.material.uniforms;
  function update(dist) {
    camera.position.set(256 + dist * 0.6, 8 + dist * 0.8, 256);
    camera.lookAt(256, 8, 256); camera.updateMatrixWorld();
    view.update({ sim, dt: 1 / 60 });
    scene.updateMatrixWorld();
  }
  // Coordinates in CSS pixels from the mouse, using the same view axis as the shader.
  const part = (name, point = new T.Vector3()) => {
    const v = scene.getObjectByName(name).localToWorld(point).applyMatrix4(camera.matrixWorldInverse), c = uniforms.cursor.value;
    const pad = uniforms.pad.value, h = ctx.world.size[1];
    return new T.Vector2((v.x - pad.x) * pad.w * c.z * h * camera.aspect / 2, (pad.y - v.y) * pad.w * c.w * h / 2);
  };
  return { ctx, hand, sim, uniforms, view, update, part };
}

describe('local player hand', () => {
  it('starts in white on the right, handles valid choices and ignores invalid ones', () => {
    expect(handLook).toEqual({ side: 'right', surface: 'white', sign: 'star' });
    setHand('surface', 'black'); setHand('surface', 'navy'); setHand('side', 'unknown');
    expect(settings.hand.surface).toBe('black');
    expect(handLook).toEqual({ side: 'right', surface: 'black', sign: 'star' });
  });

  it('keeps the index on the pointer, and the wrist on the selected side at each zoom', () => {
    const { ctx, hand, view, update, uniforms, part } = scene(), before = JSON.stringify(hand);
    for (const height of [480, 900, 1200]) for (const dist of [9, 42, 78]) for (const side of ['left', 'right']) {
      ctx.world.size = [height * ctx.camera.aspect, height];
      setHand('side', side);
      update(dist);
      const c = uniforms.cursor.value, wrist = part('arm'), tip = part('f02', new T.Vector3(-0.06, 0, 0.56));
      expect([c.x, c.y]).toEqual([hand.cursor.nx, hand.cursor.ny]);
      expect(tip.length()).toBeLessThan(0.01);
      expect(wrist.x * (side === 'left' ? -1 : 1)).toBeGreaterThan(12);
      expect(wrist.y).toBeGreaterThan(60);
      expect(wrist.length()).toBeLessThan(100);
      expect(c.w * height / 2).toBeCloseTo(20);
      expect(JSON.stringify(hand)).toBe(before);
    }
    hand.pose = 'grab'; update(42);
    expect(uniforms.cursor.value.z).toBe(0);
    view.dispose();
  });

  it('changes the material and mark live and maps alignment continuously through neutral', () => {
    const { update, sim, uniforms, view } = scene();
    update(42); expect(uniforms.style.value).toBe(2);
    setHand('surface', 'black'); update(42); expect(uniforms.style.value).toBe(1);
    setHand('sign', 'leaf');
    for (const [surface, color] of Object.entries(SKIN)) {
      setHand('surface', surface);
      for (const value of [-1000, -250, 0, 250, 1000]) {
        sim.gods[0].alignment = value; update(42);
        expect(uniforms.style.value).toBe(0);
        expect(uniforms.tone.value.getHex()).toBe(color);
        expect(uniforms.mood.value).toBeCloseTo(value / 1000);
      }
    }
    view.dispose();
  });
});
