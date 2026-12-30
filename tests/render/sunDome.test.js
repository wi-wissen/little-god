import { expect, it, vi } from 'vitest';
import * as T from 'three';
import { dressBark } from '../../src/render/nature/land.js';
import { gardens } from '../../src/render/town/sunDome.js';
import { CHARGE } from '../../src/sim/data/wonders.js';

it.each(['high', 'low'])('grows with charge, opens, sends the canopy and releases shared meshes (%s)', (tier) => {
  const active = [], sim = { tick: 0, terrain: { heightAt: () => 4000 }, all: () => active, count: () => active.length };
  const scene = new T.Group(), camera = new T.PerspectiveCamera();
  const view = gardens({ sim, quality: { tier }, camera }, scene);
  const b = { id: 1, type: 'worldtree', x: 120000, z: 150000, charge: 0 };
  const buildings = new Map([[b.id, { b, y: 4, form: 1 }]]);
  const frame = () => view.update({ time: sim.tick / 10, dt: 0.1, alpha: 0 }, buildings);
  frame();
  const dome = view.records.get(b.id), pane = dome.root.children.find(m => m.isInstancedMesh);
  const canopy = root => root.children.find(m => m.isMesh && m.material.transparent && !m.isInstancedMesh);
  const crown = canopy(dome.root), heights = [];
  const bark = root => root.children.filter(m => m.material?.onBeforeCompile === dressBark);
  const wood = bark(dome.root);
  expect(wood).toHaveLength(tier === 'low' ? 0 : 2);
  for (const mesh of wood) {
    const { uv } = mesh.geometry.attributes;
    expect(uv.array.every(Number.isFinite)).toBe(true);
    // Both roots and trunk carry bark over several metres, independent of charge.
    expect(uv.array.some(v => v > 1)).toBe(true);
  }
  const closed = pane.instanceMatrix.array.slice();
  for (const q of [0, 0.25, 0.5, 0.75, 1]) {
    b.charge = CHARGE.need * q;
    frame();
    heights.push(crown.scale.y);
    if (q < 1) expect(pane.instanceMatrix.array).toEqual(closed);
    if (q === 0.75) expect(crown.material.emissive.r).toBeGreaterThan(0);
  }
  expect(heights.every((h, i) => h > (heights[i - 1] ?? 0))).toBe(true);
  for (let i = 0; i < 16; i++) frame();
  expect(dome.open).toBe(1);
  expect(pane.instanceMatrix.array).not.toEqual(closed);
  const dispose = vi.spyOn(crown.geometry, 'dispose');
  b.charge = 0;
  active.push({ id: 2, type: 'worldtree', source: b.id, sx: b.x, sz: b.z, x: b.x + 45000, z: b.z, from: 100 });
  sim.tick = 50; frame();
  const target = view.records.get(2).root, leaves = canopy(target), flight = target.children.find(m => m.isPoints);
  expect(leaves.geometry).toBe(crown.geometry);
  wood.forEach((m, i) => expect(bark(target)[i].geometry).toBe(m.geometry));
  expect(flight.geometry.attributes.position.count).toBeGreaterThan(1000);
  expect(flight.material.uniforms.progress.value).toBeCloseTo(0.5);
  expect(crown.scale.y).toBe(heights[0]);
  expect(dome.open).toBe(0);
  camera.position.set(160, 12, 210);
  sim.tick = 170; frame();
  expect(flight.visible).toBe(false);
  expect(leaves.scale.y).toBeGreaterThan(heights.at(-1));
  const opacity = leaves.material.opacity;
  camera.position.set(165, 100, 150); frame();
  expect(leaves.material.opacity).toBeLessThan(opacity);
  active.pop(); frame();
  expect(dispose).not.toHaveBeenCalled();
  view.reset();
  expect(dispose).toHaveBeenCalledTimes(1);
  expect(scene.children).toHaveLength(0);
});
