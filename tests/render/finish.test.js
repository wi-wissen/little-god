import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { PREPARE, SHADE } from '../../src/render/finishShaders.js';
import { FILM, PARTS, SHARE, Finish, THIN, candleAt, markMaterial, partsOf, wetSurfaces } from '../../src/render/finish.js';
import { SIZES, SkyCube, lightFrom, paintSky } from '../../src/render/finishSky.js';
import { PRESETS } from '../../src/render/quality.js';
import { foliage, solid } from '../../src/render/nature/material.js';
import { cropMaterial } from '../../src/render/nature/crops.js';
import { candleGlow } from '../../src/render/models/buildings/arch.js';
import { createWindows } from '../../src/render/town/windows.js';

const sky = (o = {}) => ({ sky: new T.Color(0.2, 0.4, 0.8), rim: new T.Color(1, 0.9, 0.7), ground: new T.Color(0.1, 0.1, 0.05), sun: new T.Color(0, 0, 0), dir: new T.Vector3(0, 1, 0), band: 0.4, wet: 0, ...o });
const levels = () => SIZES.map((n) => Array.from({ length: 6 }, () => new Uint16Array(n * n * 4)));
const read = (d, i, k = 0) => T.DataUtils.fromHalfFloat(d[i * 4 + k]);

describe('parts of the finish', () => {
  it('are all off on low, so that nothing changes there', () => expect(partsOf(PRESETS.low, null)).toBeNull());
  it('are never switched on by the address on low', () => expect(partsOf(PRESETS.low, 'shade')).toBeNull());
  it('follow the level, medium with the smaller shade', () => { expect(partsOf(PRESETS.medium, null)).toEqual({ shade: 0.5, around: 1, glow: 1, tone: 1 }); expect(partsOf(PRESETS.high, null).shade).toBe(1); });
  it('can be switched off one by one and together', () => {
    for (const k of PARTS) { const p = partsOf(PRESETS.high, k); expect(PARTS.filter((n) => p[n])).toEqual([k]); }
    expect(partsOf(PRESETS.high, '0')).toBeNull();
  });
});

describe('who takes part in the shade of corners', () => {
  it('grass and crops only take, trees and solid things take and give', () => {
    for (const m of [foliage({ fade: true, pick: 'tuft', bark: false, near: true }), cropMaterial()]) { expect(markMaterial(m)).toBe(true); expect(m.blendAlpha).toBe(THIN); expect(m.blendSrc).toBe(T.OneFactor); expect(m.blendDst).toBe(T.ZeroFactor); }
    expect(markMaterial(foliage())).toBe(false); expect(markMaterial(solid())).toBe(false);
  });
  it('what covers hides the shade below; the mixing of colours stays the same', () => {
    const m = new T.MeshBasicMaterial({ transparent: true }); expect(markMaterial(m)).toBe(true);
    expect([m.blendSrc, m.blendDst, m.blendSrcAlpha, m.blendDstAlpha]).toEqual([T.SrcAlphaFactor, T.OneMinusSrcAlphaFactor, T.ZeroFactor, T.OneMinusSrcAlphaFactor]);
    const light = new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending }); expect(markMaterial(light)).toBe(false); expect(light.blending).toBe(T.AdditiveBlending);
  });
  it('a material may say so itself', () => { const m = new T.MeshStandardMaterial(); m.userData.thin = true; expect(markMaterial(m)).toBe(true); });
});

describe('light of the surroundings', () => {
  it('is sky above, ground below, bright at the horizon', () => {
    const s = sky(), at = (y) => lightFrom(s, Math.sqrt(1 - y * y), y, 0, 0, []);
    expect(at(1)[2]).toBeCloseTo(0.8); expect(at(-1)[0]).toBeCloseTo(0.1); expect(at(0.03)[0]).toBeGreaterThan(0.8);
  });
  it('one colour everywhere stays that colour in every level', () => {
    const c = new T.Color(0.5, 0.5, 0.5), all = levels(); paintSky(all, sky({ sky: c, rim: c, ground: c, wet: 0.7 }));
    for (const level of all) for (const side of level) for (let i = 0; i < side.length / 4; i++) { expect(read(side, i)).toBeCloseTo(0.5, 2); expect(read(side, i, 3)).toBeCloseTo(0.7, 2); }
  });
  it('the roughest level gathers from the side it faces: above lighter than below', () => { const all = levels(), last = SIZES.length - 1; paintSky(all, sky()); expect(read(all[last][2], 5, 2)).toBeGreaterThan(read(all[last][3], 5, 2) * 2); });
  it('the sun stands where it shines, x mirrored as three.js reads its cubes', () => {
    const all = levels(); paintSky(all, sky({ sun: new T.Color(5, 5, 5), dir: new T.Vector3(1, 0, 0) }));
    const mean = (side) => { let sum = 0; for (let i = 0; i < side.length / 4; i++) sum += read(side, i); return sum; };
    expect(mean(all[0][1])).toBeGreaterThan(mean(all[0][0]) * 1.5);
  });
  it('fits what three.js expects: one more level than it reads', () => { const { texture: t } = new SkyCube(); expect(t.isPMREMTexture).toBe(true); expect(t.mipmaps.length - 1).toBe(SIZES.length - 1); expect(t.mipmaps[0].width).toBe(SIZES[0]); });
  it('takes its share from the lamp, and is painted anew only when something has changed', () => {
    const scene = new T.Scene(); scene.fog = new T.Fog('#fff'); const f = new Finish(/** @type {any} */ (null), scene, { shade: 0, around: 1, glow: 0, tone: 0 }, false), hemi = new T.HemisphereLight('#abc', '#543', 2); let painted = 0;
    f.cube.paint = () => painted++;
    const world = { time: 0, lamps: { hemi }, mood: { align: 1, rain: 0, glint: 1, sunColor: new T.Color('#fff'), sunDir: new T.Vector3(0, 1, 0) } }, frame = (time) => { world.time = time; hemi.intensity = 2; f.prepareFrame(world); };
    frame(0); frame(5); frame(10); expect(painted).toBe(1);
    expect(hemi.intensity).toBeCloseTo(2 * (1 - SHARE)); expect(scene.environmentIntensity * Math.PI + hemi.intensity).toBeCloseTo(2);
    world.mood.align = 0; frame(10.1); expect(painted).toBe(2);
    world.mood.align = 0.3; frame(10.2); expect(painted).toBe(2); /* too soon */ frame(10.6); expect(painted).toBe(3);
  });
});

it('the film of water is added once, and only where there are surroundings', () => { wetSurfaces(); wetSurfaces(); expect(T.ShaderChunk.lights_fragment_end.split(FILM).length).toBe(2); expect(FILM).toContain('defined( USE_ENVMAP )'); });

it('candles in evil windows burn from the evening until the morning', () => { expect(candleAt(0.38)).toBe(0); expect(candleAt(0.745)).toBe(1); expect(candleAt(0.9)).toBe(1); expect(candleAt(0.999)).toBeLessThan(0.01); });
it('a lived-in home on the evil side has its candle in the evening, though nobody is in', () => {
  const people = [{ home: 7 }], sim = { all: () => people }, recs = new Map([[7, { id: 7, b: { type: 'cottage', x: 0, z: 0 }, own: [] }], [8, { id: 8, b: { type: 'cottage', x: 0, z: 0 }, own: [] }]]);
  const shown = (align, candle) => { candleGlow.value = candle; const w = createWindows({ sim, align: { at: () => align } }, recs); w.update(0.1); candleGlow.value = 0; return [w.shown.get(7), w.shown.get(8)]; };
  expect(shown(0, 1)).toEqual([0.85, 0]); expect(shown(1, 1)).toEqual([0, 0]); expect(shown(0, 0)).toEqual([0, 0]);
});

it('the shade reads one fixed point of the picture and knows its place, or level ground gets lines across the picture', () => {
  expect(PREPARE).toContain('texelFetch( tDepth, q, 0 )'); expect(PREPARE).not.toMatch(/texture2D\( t(Depth|Scene), vUv/);
  expect(SHADE).toMatch(/vec4 at\( vec2 p \) \{ p = \( floor\( p \/ uPx \) \+ 0\.5 \) \* uPx; vec4 t = texture2D\( tNear, p \)/);
});
