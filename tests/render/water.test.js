import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { GRID } from '../../src/sim/terrain.js';
import { PRESETS } from '../../src/render/quality.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { SPAN } from '../../src/render/nature/wind.js';
import { SEA_GLSL, ownAt, reachAt, roll, seaUniforms, wavesOf } from '../../src/render/nature/sea.js';
import { HALF, RIM, SHORE_GLSL, Shore, TOP, WAYS, fillRims, fillSurf, topsOf } from '../../src/render/nature/shore.js';
import { KINDS, duckModel, fits, homes, jettyAt, minnowModel, swim } from '../../src/render/nature/waterlife.js';
import { MOST, RING_SHADER, createRings } from '../../src/render/nature/rings.js';
import { WATER_SHADERS, createWater } from '../../src/render/views/water.js';
import { createSky } from '../../src/render/views/sky.js';
import { createNature } from '../../src/render/views/nature.js';
import { createWaterside } from '../../src/render/views/waterside.js';
import { checkGlsl } from './glslCheck.js';

const { uFlow: { value: flow }, uSurf: { value: surf } } = seaUniforms;
const makeCtx = (tier = 'medium', land = 'village') => {
  const sim = new Sim({ land }), align = new AlignMap(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500), world = {};
  align.update(sim, 0, true); camera.position.set(256, 14, 440); camera.lookAt(256, 0, 390); camera.updateMatrixWorld();
  return { scene: new T.Scene(), camera, quality: { ...PRESETS[tier] }, sim, world, align, hand: { x: 256, y: 60, z: 256, visible: false, holding: 0 } };
};

describe('sea', () => {
  it('drifts with the wind, starts again without a jump, and is slow on the moor', () => {
    flow.set(100, 100); roll({ x: 8, z: 0 }, 1); const quick = flow.x - 100;
    expect(quick).toBeGreaterThan(0.5); expect(flow.y).toBeCloseTo(100, 6);
    flow.set(100, 100); roll({ x: 8, z: 0 }, 1, { evil: 1 }); expect(flow.x - 100).toBeLessThan(quick * 0.6);
    flow.set(SPAN - 0.1, 0.1); roll({ x: 8, z: -8 }, 1); expect(flow.x).toBeLessThan(5); expect(flow.y).toBeGreaterThan(SPAN - 5);
    expect(wavesOf(0)).toBeGreaterThan(0.3); expect(wavesOf(16)).toBeGreaterThan(wavesOf(4)); expect(wavesOf(99)).toBe(wavesOf(50));
  });
  it('runs up the beach and back once per beat, never far, with a softly changing height', () => {
    surf.set(0, 0.2, 1, 0); let lo = 9, hi = 0, step = 0, last = reachAt(0);
    for (let i = 0; i < 850; i++) { roll({ x: 4, z: 0 }, 0.01); const h = reachAt(0); lo = Math.min(lo, h); hi = Math.max(hi, h); step = Math.max(step, Math.abs(h - last)); last = h; }
    expect(surf.x).toBeLessThan(1e-6 + 1); expect(lo).toBeGreaterThan(0); expect(lo).toBeLessThan(0.05); expect(hi).toBeGreaterThan(0.18); expect(hi).toBeLessThan(0.6); expect(step).toBeLessThan(0.01);
    const before = surf.y; roll({ x: 16, z: 0 }, 0.02); expect(Math.abs(surf.y - before)).toBeLessThan(0.01);
    expect(ownAt(30, 30)).toBeGreaterThanOrEqual(0); expect(ownAt(30, 30)).toBeLessThanOrEqual(2.6);
  });
  it('reduced motion: small run-up, slow waves', () => {
    flow.set(0, 0); for (let i = 0; i < 400; i++) roll({ x: 8, z: 0 }, 0.05, { calm: true, rain: 1 });
    expect(surf.y).toBeLessThan(0.17); expect(surf.w).toBeLessThan(0.5); expect(flow.x).toBeLessThan(8 * 20 * 0.06);
  });
});

describe('shore for the mirror', () => {
  const flat = () => new Int32Array(GRID * GRID).fill(-5000);
  it('a wall in the east is seen in the east only, less high from further away', () => {
    const h = flat(); for (let j = 0; j < GRID; j++) for (let i = 130; i < GRID; i++) h[j * GRID + i] = 8000;
    const out = [new Uint8Array(HALF * HALF * 4), new Uint8Array(HALF * HALF * 4)]; fillRims(topsOf(h, []), h, out);
    const at = (i, way) => (out[way >> 2][(64 * HALF + i) * 4 + (way & 3)] / 255) * RIM;
    expect(WAYS[0]).toEqual([1, 0]);
    expect(at(60, 0)).toBeCloseTo(8 / 22, 1); expect(at(60, 2)).toBe(0); expect(at(50, 0)).toBeLessThan(at(60, 0)); expect(at(50, 0)).toBeGreaterThan(0); expect(at(10, 0)).toBe(0);
    expect(at(60, 4)).toBeGreaterThan(0); // north-east too
  });
  it('trees and houses stand on the shore, not in deep water', () => {
    const h = flat(); h[100 * GRID + 100] = 500;
    const t = topsOf(h, [{ x: 200, z: 200, r: 2, h: 6 }, { x: 300, z: 300, r: 2, h: 6 }]);
    expect(t[100 * GRID + 100]).toBeCloseTo(6.5, 5); expect(t[150 * GRID + 150]).toBe(0); expect(TOP).toBeGreaterThan(20);
  });
  it('surf at cliffs and rocks, none at a flat beach; ponds are closed water', () => {
    const h = flat(); for (let j = 0; j < GRID; j++) { for (let i = 100; i < 130; i++) h[j * GRID + i] = (i - 100) * 200; for (let i = 60; i < 80; i++) h[j * GRID + i] = 7000; }
    const out = new Uint8Array(GRID * GRID * 4); fillSurf(h, [{ x: 198, z: 40, r: 1 }], out);
    const at = (i, j, c) => out[(j * GRID + i) * 4 + c];
    expect(at(80, 200, 1)).toBeGreaterThan(200); expect(at(99, 200, 1)).toBe(0); expect(at(99, 20, 1)).toBeGreaterThan(150);
    expect(at(88, 200, 2)).toBeGreaterThan(200);
    const pond = new Int32Array(GRID * GRID).fill(4000); for (let j = 98; j < 103; j++) for (let i = 98; i < 103; i++) pond[j * GRID + i] = -900;
    fillSurf(pond, [], out); expect(at(100, 100, 2)).toBe(0);
  });
  it('is made in small pieces and keeps the old picture until the new one is ready', () => {
    const ctx = makeCtx(), s = new Shore(ctx); s.update(0.1); s.update(0.1);
    const v = s.rims[0].t.version; expect(s.fresh).toBe(false); expect(s.rims[0].data.some((x) => x > 0)).toBe(true);
    ctx.sim.terrain.version++; s.update(4); s.update(0.1); expect(s.rims[0].t.version).toBe(v);
    for (let i = 0; i < 20; i++) s.update(0.1); expect(s.rims[0].t.version).toBe(v + 1); s.dispose();
  });
});

describe('life at the water', () => {
  const { terrain } = new Sim({ land: 'village' });
  it('homes lie in water of the right depth, and nobody swims out of them', () => {
    for (const kind of /** @type {const} */ (['duck', 'fish'])) {
      const { reach, depth } = KINDS[kind], list = homes(terrain, kind);
      expect(list.length).toBeGreaterThan(3); expect(homes(terrain, kind)).toEqual(list);
      for (const h of list) {
        expect(fits(terrain, h.x, h.z, reach, depth)).toBe(true);
        for (let t = 0; t < 400; t += 7) { const [x, z] = swim(t, h, reach); expect(Math.hypot(x - h.x, z - h.z)).toBeLessThanOrEqual(reach); }
      }
      const [a, b] = [swim(50, list[0], reach), swim(50.1, list[0], reach)]; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(0.15);
    }
  });
  it('a jetty reaches from the beach into the water and gives way to houses', () => {
    const j = jettyAt(terrain, 252, 298, () => true), h = (d) => terrain.heightAt(Math.round((j.x + Math.sin(j.a) * d) * 1000), Math.round((j.z + Math.cos(j.a) * d) * 1000));
    expect(h(-3.9)).toBeGreaterThan(200); expect(h(4)).toBeLessThan(-600);
    const k = jettyAt(terrain, 252, 298, (x, z) => Math.hypot(x - j.x, z - j.z) > 15); expect(Math.hypot(k.x - j.x, k.z - j.z)).toBeGreaterThan(15);
    expect(jettyAt(terrain, 252, 298, () => false)).toBe(null);
  });
  it('models are small and complete', () => {
    for (const m of [duckModel(), duckModel(true), minnowModel()]) { const g = m.parts[0].geometry; expect(g.index.count / 3).toBeLessThan(800); for (const v of g.attributes.position.array) expect(Number.isFinite(v)).toBe(true); g.computeBoundingBox(); expect(g.boundingBox.max.z).toBeLessThan(0.6); }
  });
  it('rings spread, end, and never outgrow their buffer', () => {
    const root = new T.Group(), r = createRings(root, {}); for (let i = 0; i < MOST + 9; i++) r.add(i, 0, 2, 1, 1, i === MOST + 8 ? 0.5 : 0);
    r.update(0.1); expect(r.list.length).toBe(MOST); expect(r.mesh.geometry.instanceCount).toBe(MOST - 1);
    r.update(0.6); expect(r.mesh.geometry.instanceCount).toBe(MOST); r.update(2); expect(r.mesh.visible).toBe(false); r.dispose(); expect(root.children).toHaveLength(0);
  });
  it('the views draw them near the camera; low quality has rings alone', () => {
    for (const tier of ['medium', 'low']) {
      const ctx = makeCtx(tier), views = [createSky, createWater, createNature, createWaterside].map((c) => c(ctx)), side = views[3];
      for (let i = 0; i < 3; i++) for (const v of views) v.update({ dt: 0.05, time: i, alpha: 0, sim: ctx.sim, pos: () => null });
      if (tier === 'medium') { expect(side.stats.spots.length).toBeGreaterThan(0); expect(side.stats.pools.duck.count).toBeGreaterThan(0); expect(side.stats.pools.young.count).toBeGreaterThan(3); } else expect(side.stats.pools).toBe(null);
      ctx.hand.visible = true; ctx.hand.x = 256; ctx.hand.z = 430; ctx.hand.y = 0.4; const n = ctx.world.rings.list.length;
      side.update({ dt: 0.05, time: 4, alpha: 0, sim: ctx.sim, pos: () => null }); expect(ctx.world.rings.list.length).toBeGreaterThan(n);
      ctx.sim.events.length = 0; for (const v of [...views].reverse()) v.dispose();
    }
  });
});

describe('shaders of the water', () => {
  const cut = (src, on) => { const open = []; return src.split('\n').filter((l) => { const t = l.trim(), was = open.every(Boolean); if (t.startsWith('#ifdef')) { open.push(on.includes(t.split(' ')[1])); return false; } if (t === '#else') { open.push(!open.pop()); return false; } if (t === '#endif') { open.pop(); return false; } return was; }).join('\n'); };
  it('sound types, also with the mirror of high quality', () => {
    const src = cut(WATER_SHADERS.fragment, ['DETAIL', 'MIRROR']).replace(/textureLod\((.+?), (?:0\.0|1\.5)\)/g, 'texture2D($1)').replace(/for \(int i = 0;.*?\+\+\)/g, '').replaceAll('uSee * vec4(p + r * t, 1.0)', 'vec4(p + r * t, 1.0)');
    expect(checkGlsl(src)).toBeGreaterThan(90);
    expect(checkGlsl(RING_SHADER.fragment, { fogColor: 'vec3' })).toBeGreaterThan(8);
    expect(checkGlsl(`uniform sampler2D uNoise;\n${SEA_GLSL}\n${SHORE_GLSL}`)).toBeGreaterThan(6);
  });
  it('the sea is closed where the ground of the land ends, however shallow it is there', () => {
    // The way to the rim, in metres, negative inside: at 0 nothing may shine through
    expect(WATER_SHADERS.fragment).toContain('thick = max(thick, smoothstep(-40.0, 0.0, beyond));');
    expect(WATER_SHADERS.fragment.indexOf('float beyond = max(off.x, off.y)')).toBeLessThan(WATER_SHADERS.fragment.indexOf('smoothstep(-40.0'));
  });
  it('the copy for the mirror is only made on high quality', () => {
    for (const tier of ['low', 'medium', 'high']) {
      const ctx = makeCtx(tier), sky = createSky(ctx), water = createWater(ctx), sea = ctx.scene.children.find((o) => o.material?.uniforms?.uHeight);
      expect('MIRROR' in sea.material.defines).toBe(tier === 'high'); expect(Object.hasOwn(sea, 'onBeforeRender')).toBe(tier === 'high'); expect(!!ctx.world.shore).toBe(tier !== 'low');
      water.dispose(); sky.dispose();
    }
  });
});
