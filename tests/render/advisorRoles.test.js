import { readFileSync } from 'node:fs';
import * as T from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeSim } from '../game/helpers.js';
import { addTown } from '../../src/sim/town.js';
import { addNamed } from '../../src/sim/systems/people.js';
import { advisorLevel, stepAt } from '../../src/render/near/advisorRoles.js';
import { createPeople } from '../../src/render/views/people.js';
import { createAdvisors } from '../../src/render/views/advisors.js';
import { voice } from '../../src/game/voice.js';

afterEach(() => {
  vi.unstubAllGlobals();
  voice.who = voice.tone = '';
});

describe('named advisors', () => {
  it('uses the same distances, hysteresis, speaking range and quality tiers as the crowd', () => {
    expect([4, 10, 26, 50].map(d => advisorLevel(d, 'high'))).toEqual([0, 1, 2, 3]);
    expect(advisorLevel(6.7, 'high', 0)).toBe(0);
    expect(advisorLevel(19, 'high', 1)).toBe(1);
    expect(advisorLevel(23, 'medium', 2, true)).toBe(1);
    expect(advisorLevel(34, 'medium')).toBe(3);
    expect(advisorLevel(18, 'low')).toBe(3);
  });

  it('plants alternate feet for half a cycle and raises the other foot', () => {
    for (const side of [-1, 1]) {
      const at = phase => stepAt(side, phase + (side < 0 ? 0.5 : 0), 1, 0).p;
      expect(at(0)[2] - at(0.5)[2]).toBeCloseTo(1.08 / 2);
      expect(at(0.75)[1] - at(0.25)[1]).toBeGreaterThan(0.11);
      expect(at(1)).toEqual(at(0));
    }
  });

  it('walks, sits and speaks as mission characters, without doubles at the hand', async () => {
    vi.stubGlobal('fetch', async url => new Response(readFileSync('public/' + url.replace(/^\.\//, ''))));
    const sim = makeSim(), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 16 / 9, 0.05, 2500);
    const town = addTown(sim, { god: 0, x: 256000, z: 256000 });
    const pair = ['flaum', 'russ'].map((name, i) => addNamed(sim, town.id, name, { x: 255500 + 1000 * i, z: 256000 }));
    const ctx = { scene, sim, camera, quality: { tier: 'high' }, world: {}, hand: { holding: 0, visible: false } };
    const people = createPeople(ctx, { crowd: () => null }), hand = createAdvisors(ctx);
    const roles = people.stats.advisors;
    const frame = (d, steps = 1, walk = false) => {
      camera.position.set(256, 1, 256 + d);
      camera.lookAt(256, 1, 256);
      for (let i = 0; i < steps; i++) {
        sim.tick++;
        for (const p of pair) if (walk) p.x += 54;
        people.update({ sim, dt: 0.05, pos: id => {
          const p = sim.get(id);
          return { x: p.x / 1000, y: 0, z: p.z / 1000 };
        } });
        hand.update({ sim, dt: 0.05 });
      }
    };
    frame(4);
    expect(roles.size).toBe(2);
    await Promise.all([...roles.values()].flatMap(r => [r.ready, r.closeReady]));
    for (const p of pair) p.anim = 'walk';
    frame(4, 12, true);
    for (const r of roles.values()) {
      expect(r.levels.map(l => l.triangles)).toEqual(r.name === 'flaum' ? [24863, 8923, 768, 156] : [25236, 9785, 908, 220]);
      expect(r.stride).toBeGreaterThan(0.98);
      expect(r.phase).toBeCloseTo(0.6);
    }
    frame(10, 3);
    for (const r of roles.values()) {
      const [a, b] = r.levels.map(l => l.uniforms.uShown.value);
      expect(a).toBeGreaterThan(0);
      expect(b).toBeGreaterThan(0);
      expect(a + b).toBe(1);
    }
    for (const p of pair) p.anim = 'sit';
    frame(10, 14);
    for (const r of roles.values()) expect(r.levels[1].uniforms.uSit.value).toBeGreaterThan(0.99);
    voice.who = 'russ';
    frame(23, 12);
    expect(roles.get('russ').change.share(1)).toBe(16);
    expect(roles.get('flaum').change.share(2)).toBe(16);
    expect(hand.stats.visible).toBe(false);
    expect(hand.stats.state).toBe('none');
    frame(4, 12);
    const mouth = roles.get('russ').levels[0].meshes[0].morphTargetInfluences;
    const before = mouth.slice();
    hand.update({ sim, dt: 0.05 });
    people.update({ sim, dt: 0.1, pos: id => {
      const p = sim.get(id);
      return { x: p.x / 1000, y: 0, z: p.z / 1000 };
    } });
    expect(mouth).not.toEqual(before);
    frame(50, 12);
    for (const r of roles.values()) expect(r.change.share(3)).toBe(16);
    scene.updateMatrixWorld(true);
    scene.traverse(o => expect(o.matrixWorld.elements.every(Number.isFinite), o.name).toBe(true));
    people.rebuild();
    expect(roles.size).toBe(0);
    hand.dispose();
    people.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
