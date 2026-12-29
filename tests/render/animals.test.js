// The small animals: baked meshes, poses, herd and what they make of the hand.
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { FolkInstances } from '../../src/render/models/folk.js';
import { animal, AnimalCrowd, animalStride, animalTime, beast, bring, isAnimal, KINDS_OF_ANIMALS, there, towardsHand } from '../../src/render/models/folk/animals/index.js';
import { gaze } from '../../src/render/models/folk/animals/crowd.js';
import { CLIPS, matrices } from '../../src/render/models/folk/animals/moves.js';
import { unpack } from '../../src/render/models/folk/animals/pack.js';
import { fragmentSource, vertexSource } from '../../src/render/models/folk/animals/shader.js';

// Before the meshes are fetched: a crowd asks for them and leaves everybody out, a stride is unknown
const early = (() => { const c = new AnimalCrowd(new T.Group()), was = there(); c.begin(null); c.put(0, 0, 0, 0, 1, 1, { type: 'sheep' }); c.end(); return { was, drawn: c.count, meshes: c.meshes.length, stride: animalStride('sheep') }; })();
await bring();
it('the first picture does not wait for the animals', () => { expect(early).toEqual({ was: false, drawn: 0, meshes: 0, stride: null }); expect(there()).toBe(true); });

const NAMES = Object.keys(KINDS_OF_ANIMALS), file = (n, end) => readFileSync(new URL(`../../public/textures/animals/${n}.${end}`, import.meta.url)), fine = (n) => { const b = file(n, 'bin'); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), beast(n).data); };

describe.each(NAMES)('%s', (name) => {
  const b = beast(name), g = fine(name), bones = Object.keys(b.data.joints);
  it('keeps the budget', () => {
    expect(g.index.count / 3).toBeGreaterThanOrEqual(4000); expect(g.index.count / 3).toBeLessThanOrEqual(8000);
    expect(b.near.index.count / 3).toBeLessThanOrEqual(600);
    expect(file(name, 'webp').length).toBeLessThan(60_000);
  });
  it('stands on the ground in its size, equally left and right', () => {
    for (const q of [g, b.near]) {
      q.computeBoundingBox(); const { min, max } = q.boundingBox, h = b.data.height;
      expect(Math.abs(min.y)).toBeLessThan(0.05 * h); expect(max.y / h).toBeGreaterThan(0.85); expect(max.y / h).toBeLessThan(1.2); expect(Math.abs(min.x + max.x)).toBeLessThan(0.08 * h);
      for (const k in q.attributes) expect(q.attributes[k].array.every(Number.isFinite), k).toBe(true);
      expect(Math.max(...q.index.array)).toBeLessThan(q.attributes.position.count);
      for (let i = 0; i < q.attributes.aSkin.count; i++) { expect(q.attributes.aSkin.getX(i)).toBeLessThan(bones.length); expect(q.attributes.aSkin.getY(i)).toBeLessThan(bones.length); }
    }
  });
  it('has two eyes in front of the neck and colours of its own', () => {
    let left = 0, right = 0; const tone = g.attributes.tone, p = g.attributes.position; for (let i = 0; i < tone.count; i++) if (tone.getW(i) === 3) { if (p.getX(i) > 0) left++; else right++; expect(p.getZ(i)).toBeGreaterThan(b.data.joints.neck[2] - 0.05 * b.data.height); }
    expect(left).toBe(right); expect(left).toBeGreaterThan(50);
    expect(new Set(Array.from({ length: b.near.attributes.tone.count }, (_, i) => b.near.attributes.tone.getX(i).toFixed(2))).size).toBeGreaterThan(8);
  });
  it.each(CLIPS)('%s closes its loop and never flies apart', (clip) => {
    for (const good of [0, 1]) {
      const at = (t) => matrices(b.data, b.kind.moves[clip](t, good)).flatMap((m) => m.elements), a = at(0), z = at(1);
      a.forEach((x, i) => expect(Math.abs(x - z[i])).toBeLessThan(0.02));
      for (let t = 0; t < 1; t += 0.05) for (const x of at(t)) { expect(Number.isFinite(x)).toBe(true); expect(Math.abs(x)).toBeLessThan(2.5 * Math.max(1, b.data.height)); }
    }
  });
  it('gets further by running, and has a module in the form of the others', () => {
    expect(animalStride(name, 'walk')).toBeGreaterThan(0.05); expect(animalStride(name, 'run')).toBeGreaterThan(animalStride(name, 'walk'));
    const m = animal(name, 2); expect(m.parts[0].material).toBe(b.material); expect(m.size.every((x) => x > 0)).toBe(true); expect(animal(name, 2)).toBe(m); expect(b.kind.dyes).toHaveLength(4); expect(b.kind.sizes).toHaveLength(4);
  });
});

describe('herd', () => {
  // A sheep is taller than the 0.8 m the distances are made for, and keeps its fine mesh so much farther
  const far = () => { const b = beast('sheep'); return (b.data.height * b.kind.sizes[0]) / 0.8; };
  const put = (c, o) => c.put(o.x ?? 0, 0, o.z ?? 0, 0, 1, 1, { type: 'sheep', seed: 0.4, ...o });
  it('draws everybody once, the light mesh without a camera', () => {
    const root = new T.Group(), c = new AnimalCrowd(root); c.begin(null); for (let i = 0; i < 20; i++) put(c, { x: i, type: i % 2 ? 'sheep' : 'hen', seed: i / 20 }); c.end();
    expect(c.meshes.map((m) => m.count)).toEqual([10, 10]); c.begin(null); c.end(); expect(c.meshes.every((m) => !m.visible)).toBe(true); c.dispose(); expect(root.children).toHaveLength(0);
  });
  it('fades between the meshes: both shares cover every pixel', () => {
    const b = beast('sheep'), old = [b.fine, b.loading]; b.fine = fine('sheep'); b.loading = Promise.resolve(true);
    const c = new AnimalCrowd(new T.Group()); c.begin([0, 0, 0], 1); put(c, { z: 3 }); put(c, { z: 8.4 * far() }); put(c, { z: 20 }); c.end();
    const [f, n] = ['fine', 'near'].map((k) => c.herds.get(`sheep|${k}`)); expect([f.count, n.count]).toEqual([2, 2]);
    expect(f.aAnim[3]).toBe(1); expect(n.aAnim[3]).toBeCloseTo(1 + f.aAnim[7]); expect(n.aAnim[7]).toBe(1);
    [b.fine, b.loading] = old; c.dispose();
  });
  it('changes the mesh of one with an id in under a third of a second, even when the camera stops at the edge', () => {
    const b = beast('sheep'), old = [b.fine, b.loading], was = animalTime.value; b.fine = fine('sheep'); b.loading = Promise.resolve(true); animalTime.value = 50;
    const c = new AnimalCrowd(new T.Group()), share = (z, dt) => { animalTime.value += dt; c.begin([0, 0, 0], 1); put(c, { id: 3, z: z * far() }); c.end(); return c.known.get(3).fine; };
    expect(share(20, 0)).toBe(0); const half = share(8.3, 0.14); expect(half).toBeGreaterThan(0.3); expect(half).toBeLessThan(0.7); expect(share(8.3, 0.16)).toBe(1); expect(share(8.8, 0.1)).toBe(1); expect(share(9.2, 0.3)).toBe(0); expect(share(8.8, 0.3)).toBe(0);
    [b.fine, b.loading] = old; animalTime.value = was; c.dispose();
  });
  it('does not look like copies', () => {
    const c = new AnimalCrowd(new T.Group()); c.begin(null); for (let i = 0; i < 12; i++) put(c, { x: i, seed: (i * 0.618) % 1, variant: i % 4 }); c.end();
    const h = c.herds.get('sheep|near'), of = (a, k, j) => new Set(Array.from({ length: 12 }, (_, i) => a[i * k + j].toFixed(3))).size;
    expect(of(h.matrix, 16, 5)).toBeGreaterThan(9); expect(of(h.aLook, 4, 0)).toBeGreaterThan(9); expect(of(h.aAnim, 4, 1)).toBeGreaterThan(9); c.dispose();
  });
  it('fades from the last action for one with an id', () => {
    const c = new AnimalCrowd(new T.Group()), h = () => c.herds.get('sheep|near'), was = animalTime.value; animalTime.value = 100;
    c.begin(null); put(c, { id: 7, action: 'walk', phase: 0.3 }); c.end(); expect(h().aFrom[2]).toBe(0);
    animalTime.value = 100.02; c.begin(null); put(c, { id: 7, action: 'run', phase: 0.1 }); c.end(); expect(h().aFrom[0]).toBe(CLIPS.indexOf('walk')); expect(h().aFrom[2]).toBeGreaterThan(0.9);
    animalTime.value = 101; c.begin(null); put(c, { id: 7, action: 'run', phase: 0.1 }); c.end(); expect(h().aFrom[2]).toBe(0);
    c.begin(null); c.end(); expect(c.known.size).toBe(0); animalTime.value = was; c.dispose();
  });
  it('keeps the gaze in one number', () => {
    expect(gaze(0, 0)).toBe(0);
    for (const [a, b] of [[1.5, 0.8], [-1.5, -0.8], [0.4, -0.2], [-0.05, 0]]) { const n = gaze(a, b); expect((Math.floor(n / 256) / 255.5 - 1) * 1.6).toBeCloseTo(a, 1); expect(((n % 256) / 127.5 - 1) * 0.9).toBeCloseTo(b, 1); expect(Math.fround(4 * n + 1.5)).toBe(4 * n + 1.5); }
  });
  it('comes with the crowd of the people', () => {
    const f = new FolkInstances(new T.Group()); f.begin(1); f.put(0, 0, 0, 0, 1, 1, { type: 'farmer' }); f.put(1, 0, 0, 0, 1, 1, { type: 'cat' }); f.end();
    expect(isAnimal('cat')).toBe(true); expect(f.meshes.some((m) => m.material === beast('cat').material && m.count === 1)).toBe(true); f.dispose();
  });
});

it('finds every place it changes in the shaders of three, within 16 attributes', () => {
  const { standard, depth } = T.ShaderLib, v = vertexSource(standard.vertexShader, false), f = fragmentSource(standard.fragmentShader), d = vertexSource(depth.vertexShader, true);
  for (const s of [v, d]) expect(s).toContain('transformed = beastP'); expect(v).toContain('objectNormal = beastN');
  for (const s of ['beastColour();', 'roughnessFactor = beastRough', 'normal = beastNormal', 'beastEvil); // light']) expect(f).toContain(s);
  // position, normal, own ones and the four columns of the instance matrix; more than 16 and nothing is drawn
  const own = [...v.matchAll(/^attribute \w+ ([^;]+);/gm)].flatMap((m) => m[1].split(',')); expect(own.length + 2 + 4).toBeLessThanOrEqual(16);
});

describe('towards the hand', () => {
  const a = { x: 0, z: 0, rot: 0, seed: 0.8, shy: 1 }, far = (s) => Math.hypot(...s);
  it('stays calm without a hand or far away', () => { expect(towardsHand(a, null, 1).mood).toBe('calm'); expect(towardsHand(a, [30, 1, 0], 1).mood).toBe('calm'); expect(towardsHand(a, [0, 25, 0], 0).mood).toBe('calm'); });
  it('comes closer to a good one, but not under it', () => { const r = towardsHand(a, [0, 1, 4], 1); expect(r.mood).toBe('curious'); expect(r.step[1]).toBeGreaterThan(0.1); expect(r.step[1]).toBeLessThan(3); expect(r.look).toEqual([0, 1, 4]); });
  it('flees from an evil one, the proud stay', () => {
    const r = towardsHand(a, [0, 1, 3], 0); expect(r).toMatchObject({ mood: 'shy', action: 'run' }); expect(r.step[1]).toBeLessThan(0); expect(far(r.step)).toBeLessThan(4);
    expect(towardsHand({ ...a, shy: 0.2 }, [0, 1, 3], 0)).toMatchObject({ mood: 'proud', step: [0, 0] });
  });
  it('is steady and finite, also right under the hand', () => { for (const align of [0, 1]) for (let z = -9; z <= 9; z += 0.25) { const p = towardsHand(a, [0, 1, z], align); for (const x of [...p.step, p.turn, p.near]) expect(Number.isFinite(x)).toBe(true); } });
});
