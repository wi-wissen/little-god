import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { createHand, LIMITS, POSES } from '../src/render/models/hand.js';

const hand = createHand(), AGREED = ['open', 'grab', 'point', 'stroke', 'slap', 'pour', 'carry', 'cast'];
const meshes = []; hand.object.traverse((o) => o.geometry && meshes.push(o));
const skin = meshes.find((o) => o.isSkinnedMesh);
const finite = () => { hand.object.updateMatrixWorld(true); hand.object.traverse((o) => { for (const v of o.matrixWorld.elements) if (!Number.isFinite(v)) throw new Error(`broken pose at ${o.name}`); }); };
const run = (seconds, dt = 1 / 60) => { for (let t = 0; t < seconds; t += dt) hand.update(dt); finite(); };
/** Box of the skin as it is posed now */
const size = () => { hand.object.updateMatrixWorld(true); const b = new T.Box3(), v = new T.Vector3(); for (let i = 0; i < skin.geometry.attributes.position.count; i += 7) b.expandByPoint(skin.getVertexPosition(i, v).applyMatrix4(skin.matrixWorld)); return b; };

describe('hand model', () => {
  it('has the agreed interface and poses', () => {
    expect(hand.object).toBeInstanceOf(T.Object3D);
    for (const f of ['setPose', 'setAlignment', 'setTension', 'update', 'dispose']) expect(hand[f]).toBeTypeOf('function');
    expect(Object.keys(POSES)).toEqual(expect.arrayContaining(AGREED));
  });

  it('is one skin within the budget, without broken numbers', () => {
    expect(meshes.filter((o) => o.isSkinnedMesh)).toHaveLength(1);
    expect(meshes.reduce((n, o) => n + o.geometry.attributes.position.count, 0)).toBeLessThan(9000);
    for (const o of meshes) for (const [name, a] of Object.entries(o.geometry.attributes)) expect(a.array.every(Number.isFinite), name).toBe(true);
    const { normal, aEvilN, skinWeight, position } = skin.geometry.attributes, n = position.count;
    for (let i = 0; i < n; i++) {
      for (const a of [normal, aEvilN]) if (Math.abs(Math.hypot(a.getX(i), a.getY(i), a.getZ(i)) - 1) > 0.02) throw new Error(`normal ${i}`);
      const sum = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i); if (Math.abs(sum - 1) > 1e-3) throw new Error(`weight ${i}: ${sum}`);
    }
    expect(Math.max(...skin.geometry.index.array)).toBeLessThan(n);
  });

  it('is about 4.5 m long, points along +z and grips at the origin', () => {
    hand.setPose('open'); run(2); const b = size(), l = b.max.z - b.min.z;
    expect(l).toBeGreaterThan(4); expect(l).toBeLessThan(5.2); expect(b.max.z).toBeGreaterThan(1.8);
    expect(b.min.y).toBeGreaterThan(-0.6); expect(b.max.y).toBeLessThan(1.6);
  });

  it.each(AGREED)('holds %s for good and evil', (name) => {
    for (const a of [1, 0.5, 0]) { hand.setAlignment(a); hand.setPose(name); run(0.5); }
    const b = size(); for (const v of [...b.min.toArray(), ...b.max.toArray()]) expect(Math.abs(v)).toBeLessThan(4);
    hand.setPose('open'); run(0.1);
  });

  it('keeps the joints of every pose within their limits', () => {
    for (const p of Object.values(POSES)) {
      p.bend.forEach((b) => b.forEach((v, i) => { expect(v).toBeGreaterThanOrEqual(LIMITS.bend[i][0]); expect(v).toBeLessThanOrEqual(LIMITS.bend[i][1]); }));
      p.side.forEach((v) => { expect(v).toBeGreaterThanOrEqual(LIMITS.side[0]); expect(v).toBeLessThanOrEqual(LIMITS.side[1]); });
      p.thumb.forEach((v, i) => { expect(v).toBeGreaterThanOrEqual(LIMITS.thumb[i][0]); expect(v).toBeLessThanOrEqual(LIMITS.thumb[i][1]); });
    }
  });

  it('stays calm with odd input: hasty changes, long frames, bad numbers', () => {
    for (let i = 0; i < 200; i++) { hand.setPose(AGREED[(i * 5) % 8]); hand.setTension((i % 3) - 0.5); hand.setAlignment(i % 4 - 1); hand.object.position.x = (i % 2) * 50; hand.update([0, 0.001, 0.016, 0.3, 9, -1, NaN][i % 7]); finite(); }
    hand.setPose('nothing'); hand.setPose('constructor'); hand.setPose(undefined); hand.setAlignment(NaN); hand.setTension(NaN);
    hand.object.position.x = 0; hand.setTension(0); hand.setPose('open'); run(2); expect(size().max.z).toBeGreaterThan(1.8);
  });

  it('can be thrown away', () => { hand.dispose(); });
});
