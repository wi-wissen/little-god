import { beforeEach, describe, expect, it } from 'vitest';
import * as T from 'three';
import { SPAN, WIND_GLSL, blow, carried, gustAt, swayOf, windUniforms } from '../../src/render/nature/wind.js';
import { MOST, PRESS_GLSL, Press, RISE, pressUniforms } from '../../src/render/nature/press.js';
import { CUT, closer, coverage, gainFor, halve, plantMips } from '../../src/render/nature/mips.js';
import { SWARD, denseAt } from '../../src/render/nature/sward.js';
import { hang, plainUv, swing } from '../../src/render/nature/cloth.js';
import { cropMaterial } from '../../src/render/nature/crops.js';
import { townMaterial } from '../../src/render/town/material.js';
import { checkGlsl } from './glslCheck.js';

const u = windUniforms;
beforeEach(() => { u.uWindWay.value.set(0, 0); blow({ x: 4, z: 0 }, 0, 0); });

describe('wind', () => {
  it('gusts are soft hills that travel with the wind, as fast as it blows', () => {
    const at = (dx, dz) => gustAt(100 + dx, 80 + dz);
    const before = [0, 7, 30, 90].map((d) => at(d, d / 2));
    blow({ x: 6, z: -2 }, 2.5, 1);
    [0, 7, 30, 90].forEach((d, i) => expect(at(d + 15, d / 2 - 5)).toBeCloseTo(before[i], 6));
    let lo = 1, hi = 0, step = 0;
    for (let x = 0; x < SPAN; x++) for (let z = 0; z < SPAN; z += 16) { const g = gustAt(x, z); lo = Math.min(lo, g); hi = Math.max(hi, g); step = Math.max(step, Math.abs(g - gustAt(x + 1, z))); }
    expect([lo, hi]).toEqual([0, 1]); expect(step).toBeLessThan(0.35);
  });
  it('the way starts again without a jump', () => {
    u.uWindWay.value.set(SPAN - 1, 3); const near = gustAt(40, 40); blow({ x: 10, z: 0 }, 0.1001, 1);
    expect(u.uWindWay.value.x).toBeLessThan(1); expect(Math.abs(gustAt(40, 40) - near)).toBeLessThan(0.2);
    expect(gustAt(40 + SPAN, 40 - SPAN)).toBeCloseTo(gustAt(40, 40), 6);
  });
  it('direction and strength come from the simulation, for plants, light and particles alike', () => {
    blow({ x: 0, z: -16 }, 0.1, 5);
    expect([u.uWind.value.x, u.uWind.value.y, u.uWind.value.w]).toEqual([0, -1, 5]); expect(u.uSway.value).toBe(swayOf(16));
    expect(carried(0.5)).toEqual({ vx: 0, vz: -8 });
    const storm = u.uWind.value.z; blow({ x: 2, z: 0 }, 0.1, 5); expect(u.uWind.value.z).toBeLessThan(storm); expect(swayOf(2)).toBeLessThan(swayOf(16));
    // A lull keeps the last direction
    blow({ x: 0, z: 0 }, 0.1, 6); expect(u.uWind.value.x).toBe(1);
  });
  it('reduced motion: hardly a sway, nothing rolls', () => {
    blow({ x: 16, z: 0 }, 1, 9, true);
    expect(u.uSway.value).toBe(0.12); expect(u.uWind.value.z).toBe(0); expect(u.uWindWay.value.x).toBe(0);
  });
  it('the shared chunks are sound', () => {
    expect(checkGlsl(WIND_GLSL)).toBeGreaterThan(5);
    expect(PRESS_GLSL).toContain(`uPress[ ${MOST} ]`);
  });
  it('crops and town cloth use the same uniforms', () => {
    const shader = () => ({ uniforms: {}, vertexShader: T.ShaderLib.standard.vertexShader, fragmentShader: T.ShaderLib.standard.fragmentShader });
    for (const m of [cropMaterial(), townMaterial()]) { const s = shader(); m.onBeforeCompile(s, /** @type {any} */ (null)); expect(s.uniforms.uWind).toBe(u.uWind); expect(s.vertexShader.split('float windGust(').length).toBe(2); expect(s.vertexShader).toMatch(/windAt\( \w+(\.xz)?,|windGust\( cropAt/); }
  });
});

describe('cloth', () => {
  const piece = (P) => ({ P, U: Array.from({ length: (P.length / 3) * 2 }, () => 0.5) });
  it('is held above and swings below, or is held by its pole; nothing else is marked', () => {
    const old = piece([0, 0, 0, 0, 1, 0]), b = { lists: { detail: [old] } };
    hang(b, 10, () => b.lists.detail.push(piece([0, 2, 0, 1, 2, 0, 0, 1, 0])));
    hang(b, 20, () => b.lists.detail.push(piece([0, 2, 0, 1, 2, 0])), true);
    expect(old.U).toEqual([0.5, 0.5, 0.5, 0.5]);
    expect(b.lists.detail[1].U).toEqual([-300, 0.5, -300, 0.5, -310, 0.5]); expect(b.lists.detail[2].U).toEqual([-300, 0.5, -320, 0.5]);
    expect([-300, -310, 0.5, 3].map(plainUv)).toEqual([0.5, 0.5, 0.5, 3]);
  });
  it('the shader takes the mark away before anything reads the uv', () => {
    const s = { uniforms: {}, vertexShader: T.ShaderLib.standard.vertexShader, fragmentShader: '' };
    swing(new T.MeshStandardMaterial()).onBeforeCompile(/** @type {any} */ (s), /** @type {any} */ (null));
    expect(s.uniforms).toMatchObject({ uWind: u.uWind }); expect(s.vertexShader.indexOf('clothUv.x = 0.5')).toBeLessThan(s.vertexShader.indexOf('#include <uv_vertex>')); expect(s.vertexShader).toContain('gl_Position = projectionMatrix * mvPosition;');
  });
});

describe('press', () => {
  it('lies under what stands there, leaves a trace and rises again', () => {
    const p = new Press(), at = (x) => [{ id: 1, x, z: 5, r: 1 }];
    p.clear(); for (let i = 0; i < 20; i++) p.update(at(3), 0.05);
    const [first] = pressUniforms.uPress.value; expect(pressUniforms.uPressed.value).toBe(1); expect([first.x, first.y, first.z]).toEqual([3, 5, 1]); expect(first.w).toBeGreaterThan(0.95);
    for (let i = 1; i <= 10; i++) p.update(at(3 + i * 0.2), 0.05);
    expect(pressUniforms.uPressed.value).toBeGreaterThan(2); expect(first.x).toBe(5);
    for (let i = 0; i < RISE * 20 + 2; i++) p.update([], 0.05);
    expect(pressUniforms.uPressed.value).toBe(0);
  });
  it('never more places than the shader has, and no trace from a leap', () => {
    const p = new Press(); p.update(Array.from({ length: 20 }, (_, id) => ({ id, x: id, z: 0, r: 1 })), 1); expect(pressUniforms.uPressed.value).toBe(MOST);
    const q = new Press(); q.update([{ id: 1, x: 0, z: 0, r: 1 }], 1); q.update([{ id: 1, x: 90, z: 0, r: 1 }], 1); expect(pressUniforms.uPressed.value).toBe(1); q.clear(); expect(pressUniforms.uPressed.value).toBe(0);
  });
});

describe('smaller sizes of leaves', () => {
  // Left half: thin blades, one of four columns; right half: full
  const N = 64, data = new Uint8ClampedArray(N * N * 4), page = { data, width: N, height: N }, parts = [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x >= N / 2 || x % 4 === 1) data.set([40, 120, 30, 255], (y * N + x) * 4);
  it('plain averages lose the blades, ours keep them', () => {
    expect(coverage(page, parts[0])).toBeCloseTo(0.25, 5);
    const plain = halve(halve(page)); expect(coverage(plain, parts[0])).toBe(0);
    const out = plantMips(page, parts); expect(out.length).toBeGreaterThan(1);
    expect([0, 1, 9].map(closer)).toEqual([1, 1.2, 1.8]);
    for (const l of out) { expect(coverage(l, parts[0])).toBeGreaterThanOrEqual(0.25); expect(coverage(l, parts[1])).toBe(1); }
  });
  it('a full cell stays as it is', () => { expect(gainFor(halve(page), parts[1], 1)).toBe(1); expect(CUT).toBe(107); });
  it('gaps take the colour of the leaves, not black', () => {
    const [l] = plantMips(page, parts); let dark = 0;
    for (let i = 0; i < l.data.length; i += 4) if (l.data[i + 1] < 60) dark++;
    expect(dark).toBe(0);
  });
});

describe('dense grass', () => {
  it('none on low, more on high, thins out softly to nothing', () => {
    expect(SWARD.low).toEqual({ reach: 0, dense: 0, herbs: 0 }); expect(SWARD.high.dense).toBeGreaterThan(SWARD.medium.dense); expect(denseAt(1, 0)).toBe(0);
    const { reach } = SWARD.medium; let last = 1;
    expect(denseAt(0, reach)).toBe(1); expect(denseAt(reach, reach)).toBe(0);
    for (let d = 0; d <= reach; d++) { const k = denseAt(d, reach); expect(k).toBeLessThanOrEqual(last); expect(last - k).toBeLessThan(0.06); last = k; }
  });
});
