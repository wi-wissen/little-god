import { vi, describe, it, expect } from 'vitest';
import * as T from 'three';
import { DAY } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { GRID } from '../../src/sim/terrain.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { PRESETS } from '../../src/render/quality.js';
import { NIGHT_FROM, dayPhase, evilOf, joyOf, nightShare, skyMood } from '../../src/render/dayTime.js';
import { CELLS, LEVELS, LandMesh, changedRect, chunkIndex, fillNormals, rimSlope } from '../../src/render/views/landMesh.js';
import { patchShader } from '../../src/render/views/landscapeShared.js';
import { DROPS, RAIN_SHADERS } from '../../src/render/views/rain.js';
import { SKY_SHADERS, createSky } from '../../src/render/views/sky.js';
import { createSlopeMap, fillSlope } from '../../src/render/views/slopeMap.js';
import { layRoads } from '../../src/render/nature/ways.js';
import { GROUND_HOOKS, LAND_GLSL, patchGround } from '../../src/render/nature/land.js';
import { MASK_N, createTerrain, patchGroundFragment, patchGroundVertex } from '../../src/render/views/terrain.js';
import { LAKES, WATER_SHADERS, createWater } from '../../src/render/views/water.js';
import { checkGlsl } from './glslCheck.js';

const makeCtx = (tier = 'high') => {
  const sim = new Sim({ land: 'beach' }), align = new AlignMap(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500), world = {};
  align.update(sim, 0, true);
  camera.position.set(256, 60, 360); camera.lookAt(256, 3, 290);
  return { scene: new T.Scene(), camera, quality: { ...PRESETS[tier] }, sim, world, align };
};
const lum = (c) => c.r * 0.3 + c.g * 0.6 + c.b * 0.1;

describe('time of day', () => {
  it('sun just up at 0, bright golden evening, night from 0.8, darkest at 0.9, dawn in the last 3 %', () => {
    const at = (p) => skyMood(Math.round(p * DAY), 1), light = (p) => { const m = at(p); return lum(m.light) * m.lightI * m.lightDir.y + lum(m.sky) * m.hemiI; };
    expect(NIGHT_FROM).toBe(0.8);
    expect(at(0).sunDir.y).toBeGreaterThan(0.05);
    expect(at(0).sunDir.y).toBeLessThan(0.2);
    for (const p of [0, 0.3, 0.7, 0.76]) expect(nightShare(p)).toBe(0);
    expect(at(0.6).gold).toBe(0);
    for (const p of [0.74, 0.77, 0.8]) { const m = at(p); expect(m.gold).toBe(1); expect(m.night).toBeLessThan(0.1); expect(m.sunDir.y).toBeGreaterThan(0.08); expect(m.light.r).toBeGreaterThan(m.light.b * 2); }
    expect(light(0.76)).toBeGreaterThan(light(0.4) * 0.6);
    for (let p = 0; p < 1; p += 0.01) expect(nightShare(p)).toBeLessThanOrEqual(nightShare(0.9));
    expect([nightShare(0.9), nightShare(0.97), nightShare(1)]).toEqual([1, 1, 0]);
    expect(nightShare(0.985)).toBeCloseTo(0.5, 6);
    expect(light(0.9)).toBeLessThan(light(0.76) * 0.6);
    expect(dayPhase(DAY * 7 + 5)).toBeCloseTo(dayPhase(5), 9);
  });

  it('changes without jumps at every alignment', () => {
    for (const a of [0, 0.3, 0.5, 1]) {
      let last = null;
      for (let i = 0; i <= 2400; i++) {
        const m = skyMood((i * DAY) / 2400, a), now = [m.night, m.lightI / 6, m.hemiI / 6, lum(m.lo), lum(m.hi), m.lightDir.x * m.strength, m.lightDir.y * m.strength];
        for (const v of [m.sunDir, m.moonDir, m.lightDir]) expect(v.length()).toBeCloseTo(1, 6);
        expect(m.lightDir.y).toBeGreaterThan(0.1);
        if (last) now.forEach((v, k) => expect(Math.abs(v - last[k])).toBeLessThan(0.05));
        last = now;
      }
    }
  });

  it('stays bright enough to play, and evil is grey without a tint', () => {
    for (const a of [0, 0.5, 1]) for (let i = 0; i < 48; i++) { const m = skyMood((i * DAY) / 48, a); expect(lum(m.sky) * m.hemiI + lum(m.light) * m.lightI).toBeGreaterThan(0.5); }
    for (let i = 0; i < 24; i++) { const m = skyMood((i * DAY) / 24, 0); for (const c of [m.lo, m.mid, m.hi, m.light, m.sky, m.cloud]) expect(Math.max(c.r, c.g, c.b) / Math.min(c.r, c.g, c.b)).toBeLessThan(2); }
    const good = skyMood(0, 1);
    expect(good.light.r).toBeGreaterThan(good.light.b);
  });

  it('evil is weather, not night: grey bright day, darker night, drizzle', () => {
    const at = (p, a) => skyMood(Math.round(p * DAY), a), flat = (m) => lum(m.light) * m.lightI * m.lightDir.y + lum(m.sky) * m.hemiI;
    expect(flat(at(0.4, 0))).toBeGreaterThan(flat(at(0.9, 0)) * 2);
    const day = at(0.4, 0);
    expect(lum(day.hi)).toBeGreaterThan(lum(at(0.9, 0).hi) * 5);
    for (const c of [day.lo, day.mid, day.hi, day.cloud]) expect(Math.max(c.r, c.g, c.b) / Math.min(c.r, c.g, c.b)).toBeLessThan(1.7); // grey, not blue
    expect([at(0.4, 0).night, at(0.9, 0).night]).toEqual([at(0.4, 1).night, at(0.9, 1).night]);
    for (let p = 0; p < 1; p += 0.05) { expect(at(p, 0).rain).toBeGreaterThanOrEqual(0.5); expect(at(p, 0).rain).toBeLessThanOrEqual(1); expect([at(p, 0.5).rain, at(p, 1).rain]).toEqual([0, 0]); }
  });

  it('neutral is neither evil nor joyful', () => {
    expect([evilOf(0), evilOf(0.5), evilOf(1)]).toEqual([1, 0, 0]);
    expect([joyOf(0), joyOf(0.5), joyOf(1)]).toEqual([0, 0, 1]);
  });
});

describe('ground mesh', () => {
  const { heights } = new Sim({ land: 'beach' }).terrain, all = { i0: 0, j0: 0, i1: GRID - 1, j1: GRID - 1 };

  it('a partial update equals a full one', () => {
    const land = new LandMesh(new T.MeshBasicMaterial()), h = heights.slice();
    land.sync(h);
    expect(land.sync(h)).toBe(null);
    for (const [ci, cj, r] of [[100, 120, 5], [0, 0, 2], [256, 200, 3]]) {
      for (let j = Math.max(0, cj - r); j <= Math.min(GRID - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(GRID - 1, ci + r); i++) h[j * GRID + i] = 4000 + i * 10;
      const rect = land.sync(h);
      expect(rect.i1 - rect.i0).toBeLessThanOrEqual(2 * r);
      const full = new LandMesh(new T.MeshBasicMaterial());
      full.sync(h);
      expect(land.normal.array).toEqual(full.normal.array);
      expect(land.position.array).toEqual(full.position.array);
      land.chunks.forEach((c, k) => { const o = full.chunks[k]; expect(c.mesh.geometry.boundingBox).toEqual(o.mesh.geometry.boundingBox); expect(c.mesh.visible).toBe(o.mesh.visible); });
    }
  });

  it('normals are unit vectors pointing away from the slope', () => {
    const h = new Int32Array(GRID * GRID), n = new Float32Array(GRID * GRID * 3);
    for (let k = 0; k < h.length; k++) h[k] = (k % GRID) * 2000; // 45° rising along +x
    fillNormals(h, n, all);
    for (const k of [0, 500, GRID * GRID - 1]) { expect(n[k * 3]).toBeCloseTo(-Math.SQRT1_2, 5); expect(n[k * 3 + 1]).toBeCloseTo(Math.SQRT1_2, 5); }
  });

  it('slopes per pixel: a cliff is rock along its whole edge, parts equal the whole', () => {
    // A straight step of 12 m between two flat levels, slanting through the grid
    const h = new Int32Array(GRID * GRID), n = new Float32Array(GRID * GRID * 3), out = new Float32Array(GRID * GRID * 4), id = (v) => v;
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) h[j * GRID + i] = i * 2 + j * 0.6 > 260 ? 18000 : 6000;
    fillNormals(h, n, all); fillSlope(n, out, all, id);
    for (let j = 20; j < 230; j++) {
      const edge = Math.ceil((260 - j * 0.6) / 2 + 0.001), wide = (i) => out[(j * GRID + i) * 4 + 3];
      expect(wide(edge)).toBeGreaterThan(0.45); expect(wide(edge + 1)).toBeGreaterThan(0.2); expect(wide(edge + 6)).toBe(0); // no gaps for snow, flat land behind
      expect(out[(j * GRID + edge) * 4 + 2]).toBeGreaterThan(0.3);
    }
    const map = createSlopeMap(), land = new LandMesh(new T.MeshBasicMaterial()), g = heights.slice();
    land.sync(g); map.update(land.normal.array, land.touched); expect(map.texture.updateRanges).toHaveLength(0);
    map.texture.onUpdate(map.texture);
    for (let j = 100; j < 104; j++) for (let i = 90; i < 93; i++) g[j * GRID + i] += 7000;
    land.sync(g); map.update(land.normal.array, land.touched);
    const full = createSlopeMap(); full.update(land.normal.array, all);
    expect(map.data).toEqual(full.data); expect(map.texture.updateRanges).toHaveLength(10); expect(map.texture.updateRanges[0].count).toBe(9 * 4);
  });

  it('chunks with cliffs keep their form in the distance', () => {
    const land = new LandMesh(new T.MeshBasicMaterial()), h = new Int32Array(GRID * GRID).fill(5000);
    for (let j = 0; j < GRID; j++) for (let i = 51; i < GRID; i++) h[j * GRID + i] = 20000;
    land.sync(h); land.setLevels(new T.Vector3(256, 2000, 256), 110);
    for (const c of land.chunks) expect(c.level).toBe(c.ci === 1 ? 1 : 2);
  });

  it('reports the changed rectangle', () => {
    const a = new Int32Array(GRID * GRID), seen = a.slice();
    a[5 * GRID + 7] = 1; a[9 * GRID + 3] = 1;
    expect(changedRect(a, seen)).toEqual({ i0: 3, j0: 5, i1: 7, j1: 9 });
    expect(changedRect(a, seen)).toBe(null);
  });

  it('every level covers the chunk, faces up and keeps all border edges', () => {
    const border = (index) => { // edges used once
      const seen = new Map();
      for (let t = 0; t < index.length; t += 3) for (let e = 0; e < 3; e++) { const a = index[t + e], b = index[t + ((e + 1) % 3)], key = a < b ? `${a}-${b}` : `${b}-${a}`; seen.set(key, (seen.get(key) ?? 0) + 1); }
      return [...seen].filter(([, n]) => n === 1).map(([k]) => k).sort();
    };
    const fine = border(chunkIndex(2, 3, 1));
    expect(fine.length).toBe(CELLS * 4);
    for (const step of LEVELS) {
      const index = chunkIndex(2, 3, step);
      let area = 0;
      for (let t = 0; t < index.length; t += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => [index[t + k] % GRID, Math.floor(index[t + k] / GRID)]);
        const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
        expect(up).toBeGreaterThan(0);
        area += up / 2;
      }
      expect(area).toBe(CELLS * CELLS);
      expect(border(index)).toEqual(fine);
    }
  });
});

describe('shaders', () => {
  it('all markers exist in the shader of three', () => {
    const { vertexShader, fragmentShader } = T.ShaderLib.standard;
    expect(patchGroundVertex(vertexShader)).toContain('vLandPos = position;');
    const f = patchGroundFragment(fragmentShader);
    for (const s of ['diffuseColor.rgb = col;', 'roughnessFactor = landRough;', 'totalEmissiveRadiance += uLo * soaked', 'normal = normalize(normal +', 'fogColor, landMist']) expect(f).toContain(s);
    expect(f.indexOf('float pool = ')).toBeLessThan(f.indexOf('* pool * ('));
    expect(() => patchShader(fragmentShader, [['#include <no_such_chunk>', '']])).toThrow(/missing/);
    // variables of three that the inserted code relies on
    expect(T.ShaderChunk.roughnessmap_fragment).toContain('float roughnessFactor');
    expect(T.ShaderChunk.normal_fragment_begin).toContain('vec3 normal =');
    expect(fragmentShader).toContain('vec3 totalEmissiveRadiance');
    expect(T.ShaderChunk.fog_pars_fragment).toContain('uniform vec3 fogColor');
  });

  it('own shaders: known chunks, all uniforms supplied, balanced, only float literals', () => {
    const ctx = makeCtx(), views = [createSky(ctx), createTerrain(ctx), createWater(ctx)], mats = [];
    ctx.scene.traverse((o) => { if (o.material?.isShaderMaterial) mats.push(o.material); });
    expect(mats.length).toBe(3);
    for (const m of mats) for (const src of [m.vertexShader, m.fragmentShader]) {
      for (const [, n] of src.matchAll(/uniform \w+ (\w+);/g)) expect(m.uniforms[n]?.value, n).not.toBe(undefined);
      for (const [, n] of src.matchAll(/#include <(\w+)>/g)) expect(T.ShaderChunk[n]).toBeTruthy();
    }
    const ground = { uniforms: {}, ...T.ShaderLib.standard };
    ground.uniforms = {};
    ctx.scene.getObjectByProperty('isGroup', true).children[0].material.onBeforeCompile(ground);
    const extra = patchGroundFragment('#include <common>#include <color_fragment>#include <roughnessmap_fragment>#include <normal_fragment_maps>#include <emissivemap_fragment>#include <fog_fragment>');
    for (const [, n] of extra.matchAll(/uniform \w+ (\w+);/g)) expect(ground.uniforms[n]?.value, n).not.toBe(undefined);
    for (const src of [WATER_SHADERS.vertex, WATER_SHADERS.fragment, SKY_SHADERS.vertex, SKY_SHADERS.fragment, RAIN_SHADERS.vertex, RAIN_SHADERS.fragment, extra]) {
      for (const [a, b] of ['()', '{}']) expect(src.split(a).length).toBe(src.split(b).length);
      expect(src.replace(/\/\/.*|\[\d+\]|for \(int .*?\+\+\)/g, '').match(/(?<![\w.])\d+(?![\d.\w])/g) ?? []).toEqual([]);
    }
    for (const v of views) v.dispose();
  });
});

describe('views without a GPU', () => {
  it('lakes freeze where the land says so, and the shader is not touched elsewhere', () => {
    const ctx = makeCtx('low'), sky = createSky(ctx), water = createWater(ctx), go = () => water.update({ dt: 0, time: 0 });
    let m = null; ctx.scene.traverse((o) => { if (o.material?.uniforms?.uIce) m = o.material; });
    sky.update({ dt: 0.016, time: 0, alpha: 0, sim: ctx.sim });
    const { def } = ctx.sim;
    go(); expect('ICE' in m.defines).toBe(false); const v = m.version; go(); expect(m.version).toBe(v);
    const as = (value) => Object.defineProperty(ctx.sim, 'def', { value, configurable: true });
    as({ ...def, ice: [{ x: 112000, z: 192000, r: 28000 }] });
    go(); expect(m.defines.ICE).toBe(''); expect(m.version).toBe(v + 1); expect(m.uniforms.uIce.value.map((q) => q.toArray())).toEqual([[112, 192, 28], [0, 0, 0], [0, 0, 0], [0, 0, 0]]);
    go(); expect(m.version).toBe(v + 1);
    as(def); water.rebuild(); go(); expect('ICE' in m.defines).toBe(false); expect(m.uniforms.uIce.value[0].z).toBe(0);
    water.dispose(); sky.dispose();
  });

  it('the shaders of sea and ground have sound types in every variant', () => {
    // The checker knows no preprocessor, no loops, no const and neither textureGrad nor textureLod
    const cut = (src, on) => {
      const open = [];
      return src.split('\n').filter((l) => { const t = l.trim(), was = open.every(Boolean); if (t.startsWith('#ifdef')) { open.push(on.includes(t.split(' ')[1])); return false; } if (t === '#else') { open.push(!open.pop()); return false; } if (t === '#endif') { open.pop(); return false; } return was; }).join('\n');
    };
    const plain = (src) => src.replace(/textureGrad\((\w+), (.+), dx, dy\)/g, 'texture2D($1, $2)').replace(/textureLod\((.+?), 4\.0\)/g, 'texture2D($1)').replace(/for \(int i = 0;.*?\+\+\)/g, '').replaceAll('[i]', '[0]').replace(/^const /gm, '').replaceAll('mat3(viewMatrix) * ', '');
    for (const on of [[], ['DETAIL'], ['ICE'], ['DETAIL', 'ICE']]) expect(checkGlsl(plain(cut(WATER_SHADERS.fragment, on))), on.join()).toBeGreaterThan(40);
    expect(WATER_SHADERS.fragment.match(/ice = max\(ice, iceOn/g)).toHaveLength(LAKES);
    const part = (marker) => patchGroundFragment(['common', 'color_fragment', 'roughnessmap_fragment', 'normal_fragment_maps', 'emissivemap_fragment', 'fog_fragment'].map((k) => `#include <${k}>\n//${k}\n`).join('')).split(`#include <${marker}>\n`)[1].split(/\n\/\/\w+\n/)[0];
    for (const on of [['USE_FOG'], ['USE_FOG', 'LAND_DETAIL']]) {
      const body = ['color_fragment', 'roughnessmap_fragment', 'normal_fragment_maps', 'emissivemap_fragment', 'fog_fragment'].map(part).join('\n');
      expect(checkGlsl(plain(cut(`${part('common')}\nvoid main() {\nvec4 diffuseColor = vec4(1.0);\nfloat roughnessFactor = 1.0;\nvec3 normal = vec3(1.0);\nvec3 totalEmissiveRadiance = vec3(0.0);\n${body}\n}`, on)), { vViewPosition: 'vec3', fogColor: 'vec3' }), on.join()).toBeGreaterThan(70);
    }
  });

  it('update, react to changed ground and tidy up', () => {
    for (const tier of ['low', 'high']) {
      const ctx = makeCtx(tier), views = [createSky(ctx), createTerrain(ctx), createWater(ctx)], frame = (time) => { for (const v of views) v.update({ dt: 0.016, time, alpha: 0, sim: ctx.sim }); };
      frame(0);
      const { mood } = ctx.world, sun = ctx.scene.children.find((o) => o.isDirectionalLight), dir = mood.sunDir;
      expect(mood.align).toBeCloseTo(0.5, 2);
      // the light looks at the place in the middle of the picture
      const at = sun.target.position, ray = new T.Ray(ctx.camera.position, ctx.camera.getWorldDirection(new T.Vector3()));
      expect(ray.distanceToPoint(at)).toBeLessThan(0.5);
      expect(at.y).toBeCloseTo(ctx.sim.terrain.heightAt(Math.round(at.x * 1000), Math.round(at.z * 1000)) / 1000, 0);
      expect(sun.position.clone().sub(sun.target.position).normalize().distanceTo(dir)).toBeLessThan(1e-6);
      ctx.sim.terrain.heights[130 * GRID + 130] += 3000; ctx.sim.terrain.version++;
      ctx.sim.tick = Math.round(DAY * 0.9);
      frame(1);
      expect(mood.sunDir).toBe(dir);
      expect(mood.night).toBeGreaterThan(0.9);
      expect(ctx.world.daylight).toBeCloseTo(1 - mood.night, 9);
      const land = ctx.scene.children.find((o) => o.isGroup);
      expect(land.children[0].geometry.attributes.position.getY(130 * GRID + 130)).toBeCloseTo(ctx.sim.terrain.heights[130 * GRID + 130] / 1000, 4);
      for (const v of views) v.dispose();
      expect(ctx.scene.children.length).toBe(0);
    }
  });

  it('the water takes over only heights that changed', () => {
    const ctx = makeCtx(), sky = createSky(ctx), water = createWater(ctx), frame = () => water.update({ time: 0 }), { terrain } = ctx.sim, to = T.DataUtils.toHalfFloat, half = vi.spyOn(T.DataUtils, 'toHalfFloat');
    frame();
    const { value: map } = ctx.scene.children.find((o) => o.material?.uniforms?.uHeight).material.uniforms.uHeight, first = map.version;
    expect(half).toHaveBeenCalledTimes(GRID * GRID);
    half.mockClear(); terrain.version++; frame();
    expect(half).not.toHaveBeenCalled(); expect(map.version).toBe(first);
    terrain.heights[130 * GRID + 130] += 3000; terrain.heights[132 * GRID + 131] -= 3000; terrain.version++; frame();
    expect(half).toHaveBeenCalledTimes(6); expect(map.version).toBe(first + 1);
    expect(map.image.data[130 * GRID + 130]).toBe(to(terrain.heights[130 * GRID + 130] / 1000));
    half.mockRestore(); water.dispose(); sky.dispose();
  });

  it('the weather changes softly when the camera moves on, few drops on weak devices', () => {
    for (const [tier, drops] of [['high', DROPS.full], ['low', DROPS.few]]) {
      const ctx = makeCtx(tier), sky = createSky(ctx), frame = (dt) => sky.update({ dt, time: 0, sim: ctx.sim }), { mood } = ctx.world, rain = ctx.scene.getObjectByName('rain');
      ctx.align.data.fill(1);
      frame(0.016);
      expect([mood.align, mood.rain, rain.visible]).toEqual([1, 0, false]);
      ctx.align.data.fill(0);
      let last = mood.align;
      for (let i = 0; i < 60; i++) { frame(1 / 60); expect(last - mood.align).toBeLessThan(0.06); last = mood.align; }
      expect(mood.align).toBeLessThan(0.15);
      for (let i = 0; i < 120; i++) frame(1 / 60);
      expect(mood.rain).toBeGreaterThan(0.4);
      expect(rain.visible).toBe(true);
      expect(rain.geometry.instanceCount).toBe(drops);
      sky.dispose();
    }
  });

  it('real surfaces find every place in the ground shader and stay out of tests', () => {
    let src = patchGroundFragment(T.ShaderLib.standard.fragmentShader);
    for (const [a] of GROUND_HOOKS) expect(src.split(a).length, a).toBe(2);
    src = LAND_GLSL + patchGround(src);
    for (const [a, b] of ['{}', '()', '[]']) expect(src.split(a).length).toBe(src.split(b).length);
  });

  it('slabs know the direction of their road: one value along a straight piece, another one around the corner', () => {
    const n = 64, road = new Uint8Array(n * n);
    for (let i = 6; i < 58; i++) for (let w = -1; w <= 1; w++) { road[(20 + w) * n + i] = 1; if (i > 24) road[i * n + 40 + w] = 1; }
    const out = layRoads(road, new Uint8Array(n * n * 4), n), at = (x, z) => out[(z * n + x) * 4], along = Math.min(at(10, 20), 255 - at(10, 20));
    expect(along).toBeLessThan(4);
    for (let x = 8; x < 34; x++) expect(at(x, 20)).toBe(at(10, 20));
    expect(Math.abs(at(40, 45) - 127.5)).toBeLessThan(5);
    for (let z = 34; z < 56; z++) expect(at(40, z)).toBe(at(40, 45));
    expect(at(10, 22)).toBe(at(10, 20)); // the edge too
    expect(at(10, 40)).toBe(0);
  });

  it('mask for roads, earth, fire and flowers', () => {
    const ctx = makeCtx(), sky = createSky(ctx), ground = createTerrain(ctx), { groundMask: m } = ctx.world;
    expect([m.size, m.data.length, m.texture.image.width]).toEqual([MASK_N, MASK_N * MASK_N * 4, MASK_N]);
    const v = m.texture.version;
    m.data[8] = 200; m.touch();
    expect([m.texture.version, m.version]).toEqual([v + 1, 1]);
    ground.rebuild();
    expect(ctx.world.groundMask).toBe(m);
    expect(m.data[8]).toBe(0);
    sky.dispose(); ground.dispose();
  });
});

describe('weather in the picture', () => {
  const at = (kind, strength, align = 1) => {
    const ctx = makeCtx(), sky = createSky(ctx);
    ctx.align.data.fill(align);
    Object.assign(ctx.sim.sys.weather, { kind, strength, wind: { dir: 1024, speed: 8000 } });
    sky.rebuild();
    sky.update({ dt: 0.016, time: 0, alpha: 0, sim: ctx.sim });
    const sun = ctx.scene.children.find((o) => o.isDirectionalLight), hemi = ctx.scene.children.find((o) => o.isHemisphereLight);
    return { ctx, sky, sun, hemi, fog: ctx.scene.fog, w: ctx.world.weather, drops: ctx.scene.getObjectByName('rain') };
  };
  it('a closed sky dims the sun, fog comes close, rain and snow fall, also over a good land', () => {
    const clear = at('clear', 0), storm = at('storm', 1000), fog = at('fog', 1000), snow = at('snow', 1000);
    expect(storm.sun.intensity).toBeLessThan(clear.sun.intensity * 0.5);
    expect(storm.fog.color.b / storm.fog.color.r).toBeGreaterThan(clear.fog.color.b / clear.fog.color.r);
    expect(fog.fog.far).toBeLessThan(clear.fog.far * 0.4);
    expect([clear, storm, fog, snow].map((v) => v.drops.visible)).toEqual([false, true, false, true]);
    expect([storm.w.wet, snow.w.white, clear.w.wet, clear.w.white]).toEqual([1, 1, 0, 0]);
    expect(storm.w.wind.x).toBeCloseTo(8, 5); expect(storm.w.wind.z).toBeCloseTo(0, 5);
  });
  it('comes softly, the ground dries slowly, lightning is one soft light', () => {
    const { ctx, sky, hemi, w } = at('clear', 0), go = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) sky.update({ dt, time: 0, alpha: 0, sim: ctx.sim }); };
    ctx.sim.sys.weather.kind = 'rain'; ctx.sim.sys.weather.strength = 1000;
    go(1); expect(w.rain).toBeLessThan(0.1); expect(w.wet).toBeLessThan(0.1);
    go(3000); expect(w.wet).toBe(1);
    ctx.sim.sys.weather.kind = 'clear'; ctx.sim.sys.weather.strength = 0;
    go(300); expect(w.rain).toBeLessThan(0.01); expect(w.wet).toBeGreaterThan(0.8);
    const dark = hemi.intensity;
    sky.event({ type: 'lightning', x: 0, z: 0, id: 0 });
    go(1); expect(hemi.intensity).toBeGreaterThan(dark * 1.2); expect(hemi.intensity).toBeLessThan(dark * 1.7);
    go(40); expect(w.bolt).toBe(0);
  });
});

describe('mountains on the rim of the land', () => {
  const sea = () => new Int32Array(GRID * GRID).fill(-12_000), last = GRID - 1;
  it('cost nothing where only sea is at the rim', () => {
    const h = sea(), land = new LandMesh(new T.MeshBasicMaterial()); expect(rimSlope(h).index).toHaveLength(0);
    land.sync(h); expect(land.rim.visible).toBe(false); land.dispose();
  });
  it('go on outside on every side, from the rim down below the sea, and face outward', () => {
    for (const [side, x, z] of [['south', 0, 1], ['east', 1, 0], ['north', 0, -1], ['west', -1, 0]]) {
      const h = sea(); for (let a = 100; a <= 130; a++) h[x ? a * GRID + (x > 0 ? last : 0) : (z > 0 ? last : 0) * GRID + a] = 25_000;
      const { position: p, index } = rimSlope(h), at = (k) => new T.Vector3(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]), n = new T.Vector3(); let outward = 0;
      expect(index.length, side).toBeGreaterThan(300);
      for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [at(index[i]), at(index[i + 1]), at(index[i + 2])]; n.crossVectors(b.sub(a), c.sub(a)); outward += n.x * x + n.z * z; }
      expect(outward, side).toBeGreaterThan(100);
      const ys = p.filter((_, i) => i % 3 === 1); expect(Math.max(...ys)).toBe(25); expect(Math.min(...ys)).toBeCloseTo(-12, 5);
      for (let k = 0; k < p.length; k += 3) expect((x ? (p[k] - 256) * x : (p[k + 2] - 256) * z), side).toBeGreaterThanOrEqual(256 - 1e-6);
    }
  });
  it('follow when the rim changes', () => {
    const land = new LandMesh(new T.MeshBasicMaterial()), h = sea(); land.sync(h); for (let a = 50; a < 60; a++) h[a] = 9000; land.sync(h);
    expect(land.rim.visible).toBe(true); h.fill(-12_000); land.sync(h); expect(land.rim.visible).toBe(false); land.dispose();
  });
});
