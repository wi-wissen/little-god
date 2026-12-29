import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { createCreature } from '../src/render/models/creature/index.js';
import { provide } from '../src/render/models/creature/hero/index.js';

for (const k of ['wolf', 'lion']) provide(k, readFileSync(new URL(`../public/creatures/${k}.bin`, import.meta.url)));
const make = (kind, g, a) => { const c = createCreature(kind, { quality: 'high' }); c.setGrowth(g); c.setAlignment(a); c.play('idle'); for (let i = 0; i < 40; i++) c.update(0.05); return c; };
const uniform = (c, n) => { const s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; c.object.getObjectByName('skin').material.onBeforeCompile(s); return s.uniforms[n].value; };

describe('only the wolf', () => {
  it('has a torn left ear when grown and wicked, never else', () => {
    for (const [g, a] of [[0, 0], [0.45, 0], [1, 1], [1, 0.7]]) { const c = make('wolf', g, a); expect(uniform(c, 'uScar').every((s) => s.w === 0), `${g} ${a}`).toBe(true); c.dispose(); }
    const c = make('wolf', 1, 0), s = uniform(c, 'uScar'); expect(s.every((x) => x.w > 0.005 && x.x > 0 && x.y > 0.5)).toBe(true); c.dispose();
    const l = make('lion', 1, 0); expect(uniform(l, 'uScar').every((x) => x.w === 0)).toBe(true); expect(uniform(l, 'uKeep')).toBe(0); expect(uniform(l, 'uHue').toArray()).toEqual([1, 1, 1]); l.dispose();
  });
  it('howls with the head thrown back, at every age', () => { for (const g of [0, 0.45, 1]) { const c = make('wolf', g, 1), nose = () => new T.Vector3(0, 0, 1).applyQuaternion(c.bones.head.getWorldQuaternion(new T.Quaternion())).y, was = nose(); c.play('howl'); for (let i = 0; i < 60; i++) c.update(0.05); expect(nose()).toBeGreaterThan(was + 0.4); c.dispose(); } });
  it('turns round twice before he lies down, and ends as he began', () => {
    const c = make('wolf', 1, 1); expect(c.bedtime).toBe('circle'); expect(c.habits.every((h) => c.actions.includes(h))).toBe(true); const body = c.object.getObjectByName('skin').parent; let way = 0, last = body.rotation.y; c.play('circle', { then: 'sleep' });
    for (let i = 0; i < 122; i++) { c.update(0.05); way += Math.abs(body.rotation.y - last); last = body.rotation.y; } expect(way).toBeCloseTo(4 * Math.PI, 1); for (let i = 0; i < 20; i++) c.update(0.05); expect(c.action).toBe('sleep'); expect(Math.sin(body.rotation.y)).toBeCloseTo(0, 3); c.dispose();
  });
});
