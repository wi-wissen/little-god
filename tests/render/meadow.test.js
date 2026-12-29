import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { LANDS } from '../../src/sim/lands/index.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { PRESETS } from '../../src/render/quality.js';
import { grassModel, herbModel, swardModel } from '../../src/render/nature/ground.js';
import { lookOf } from '../../src/render/nature/looks.js';
import { MEADOW_GLSL, SAMPLE_MEADOW_GLSL, SWARD_GLSL, meadowUniforms, swardUniforms } from '../../src/render/nature/meadow.js';
import { BlockPool } from '../../src/render/nature/pool.js';
import { triangles } from '../../src/render/nature/sketch.js';
import { Sward, bareAt, roadBeside, edgeAt } from '../../src/render/nature/sward.js';
import { createSky } from '../../src/render/views/sky.js';
import { cropMaterial } from '../../src/render/nature/crops.js';
import { createTerrain, patchGroundFragment } from '../../src/render/views/terrain.js';

const mask = (size = 512) => ({ size, data: new Uint8Array(size * size * 4) });

describe('one meadow for ground and grass', () => {
  it('the grass asks for uniforms that exist, and patches its shader once', () => {
    for (const [, n] of `${MEADOW_GLSL}${SWARD_GLSL}`.matchAll(/uniform \w+ (\w+)/g)) expect(swardUniforms[n], n).toBeTruthy();
    for (const make of [grassModel, swardModel, herbModel]) {
      const { geometry, material } = make().parts[0], { vertexShader, fragmentShader } = T.ShaderLib.physical, s = { uniforms: {}, vertexShader, fragmentShader };
      expect(triangles(geometry)).toBeLessThanOrEqual(6);
      material.onBeforeCompile(s, null);
      expect(s.vertexShader.split('meadowHere( natPlace').length).toBe(2); expect(s.vertexShader).toContain('vGround = natSward.c'); expect(s.fragmentShader.split('vGround * mix(').length).toBe(2); expect(s.fragmentShader).toContain('uSky * vCalm.y');
      for (const src of [s.vertexShader, s.fragmentShader]) for (const [a, b] of ['{}', '()']) expect(src.split(a).length).toBe(src.split(b).length);
      expect(material.userData.thin).toBe(true); expect(s.uniforms.uMeadow).toBe(meadowUniforms.uMeadow);
    }
    expect(new Set([grassModel, swardModel, herbModel].map((m) => m().parts[0].material.customProgramCacheKey())).size).toBe(3);
  });

  it('bare soil follows the same light and dark patches as the meadow across tile boundaries', () => {
    const { vertexShader, fragmentShader } = T.ShaderLib.standard, crop = { uniforms: {}, vertexShader, fragmentShader };
    cropMaterial().onBeforeCompile(crop, null);
    expect(crop.uniforms.uNoise).toBe(meadowUniforms.uNoise);
    expect(crop.vertexShader).toContain('vCrop = vec3( cropAt, 1.0 )');
    expect(crop.fragmentShader).toContain('vec2 lq = vCrop.xy;');
    for (const shader of [crop.fragmentShader, patchGroundFragment(fragmentShader)]) expect(shader).toContain(SAMPLE_MEADOW_GLSL);
    expect(crop.fragmentShader).toContain('tone) * lawnShade(wide)');
  });

  it('the ground hands over its colours, slopes and roads', () => {
    const sim = new Sim({ land: 'lindra' }), camera = new T.PerspectiveCamera(), align = new AlignMap(), ctx = { scene: new T.Scene(), camera, quality: { ...PRESETS.medium }, sim, world: {}, align, renderer: null };
    align.update(sim, 0, true);
    const sky = createSky(ctx), ground = createTerrain(ctx), look = lookOf(LANDS.lindra);
    expect(meadowUniforms.uMeadow.value).toBe(look.meadow);
    expect(swardUniforms.uMask.value).toBe(ctx.world.groundMask.texture); expect(swardUniforms.uAlignMap.value).toBe(align.uniforms.uAlignMap.value); expect(swardUniforms.uSlope.value).toBeTruthy();
    ground.dispose(); sky.dispose();
  });
});

describe('where grass stands', () => {
  it('low beside roads and houses, none on them', () => {
    const m = mask(); for (let z = 0; z < 512; z++) for (let x = 250; x < 256; x++) m.data[(z * 512 + x) * 4] = 255;
    expect(bareAt(m, 252.5, 100, 1)).toBe(true); expect(bareAt(m, 260.5, 100, 0)).toBe(false); expect(bareAt(null, 1, 1, 0)).toBe(false);
    expect(edgeAt(m, 252.5, 100)).toBe(1); expect(edgeAt(m, 270, 100)).toBe(0);
    const near = edgeAt(m, 257.2, 100); expect(near).toBeGreaterThan(0.2); expect(near).toBeLessThan(0.75);
  });

  it('no stone lies half on a road', () => {
    const m = mask(); for (let z = 0; z < 512; z++) for (let x = 250; x < 253; x++) m.data[(z * 512 + x) * 4] = 255;
    expect([249, 251.5, 254].map((x) => roadBeside(m, x, 100))).toEqual([true, true, true]); expect(roadBeside(m, 256, 100)).toBe(false); expect(roadBeside(null, 1, 1)).toBe(false);
  });

  it('lawn everywhere, clover in patches, the same every time', () => {
    const sim = new Sim({ land: 'lindra' }), look = lookOf(sim.def), ctx = { sim, world: {}, camera: new T.PerspectiveCamera(), align: new AlignMap(), quality: PRESETS.medium }, s = new Sward(ctx, new T.Group()), all = [];
    for (let i = 13; i < 18; i++) for (let j = 25; j < 29; j++) all.push(s.grow(i, j, look));
    const n = (k) => all.map((d) => d[k].length / 7);
    expect(Math.min(...n(0))).toBeGreaterThan(300); expect(Math.max(...n(1))).toBeGreaterThan(2 * Math.min(...n(1)));
    expect(s.grow(13, 25, look)).toEqual(all[0]); s.dispose();
    expect(new Sward({ ...ctx, quality: PRESETS.low }, new T.Group()).pools).toEqual([]);
  });
});

it('blocks close up even when no gap is large enough for one of them', () => {
  const p = new BlockPool(new T.Group(), herbModel(), { capacity: 64, shadow: false }), put = (n, x) => p.replace(null, n, (q) => { for (let i = 0; i < n; i++) q.put(x, 0, i, 0, 1, 1, new T.Color(1, 1, 1)); }), a = put(3, 1), b = put(10, 2), c = put(8, 3);
  p.release(a.start, a.len); expect(p.fits(b) || p.fits(c)).toBe(false); expect(p.behind(b)).toBe(true); expect(p.behind(c)).toBe(false);
  const b2 = p.slide(b), c2 = p.slide(c); expect(b2).toEqual({ start: 0, len: 10 }); expect(c2).toEqual({ start: 10, len: 8 });
  expect([p.count, p.used, p.gaps.length]).toEqual([18, 18, 0]);
  const m = p.meshes[0].instanceMatrix.array; expect([m[12], m[9 * 16 + 14], m[10 * 16 + 12], m[17 * 16 + 14]]).toEqual([2, 9, 3, 7]);
});
