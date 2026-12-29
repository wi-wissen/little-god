import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { DAY } from '../../src/sim/fixed.js';
import { PRESETS } from '../../src/render/quality.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { coverShader, coverUniforms } from '../../src/render/nature/cover.js';
import { dripsOf, eaveAt } from '../../src/render/nature/drips.js';
import { createDrips } from '../../src/render/views/drips.js';
import { flashes, flashesOn } from '../../src/render/flashes.js';
import { nearestHomes, pickShafts } from '../../src/render/nature/glow.js';
import { insideCards } from '../../src/render/nature/leaves.js';
import { shade } from '../../src/render/nature/ways.js';
import { GUST_GLSL } from '../../src/render/nature/wind.js';
import { GLOW_SHADERS, createGlow } from '../../src/render/views/glow.js';
import { RAIN_SHADERS } from '../../src/render/views/rain.js';
import { SKY_SHADERS, createSky } from '../../src/render/views/sky.js';
import { createWeatherLook } from '../../src/render/views/weatherLook.js';
import { checkGlsl } from './glslCheck.js';

const makeCtx = (tier = 'medium') => {
  const sim = new Sim({ land: 'village' }), align = new AlignMap(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500);
  align.update(sim, 0, true); camera.position.set(260, 20, 350); camera.lookAt(256, 0, 300); camera.updateMatrixWorld();
  return { scene: new T.Scene(), camera, quality: { ...PRESETS[tier] }, sim, world: {}, align, hand: { visible: false } };
};
const at = (ctx, phase, weather = { kind: 'clear', strength: 0 }) => { ctx.sim.tick = Math.round(phase * DAY); Object.assign(ctx.sim.sys.weather, weather, { top: 1000, since: 0, until: 1e9 }); };

describe('shade of the sky', () => {
  it('deepest at the walls, light under crowns, none in the open and none on fields', () => {
    const sim = { all: (k) => ({ tree: [{ x: 40_500, z: 40_500, size: 1000 }], rock: [], building: [{ type: 'hut', x: 100_000, z: 100_000, w: 6000, d: 7000, rot: 0 }, { type: 'field', x: 20_000, z: 100_000, w: 10_000, d: 10_000, rot: 0 }] })[k] };
    const out = new Uint8Array(128 * 128 * 4).fill(9); shade(sim, out, 128);
    const a = (i, j) => out[(j * 128 + i) * 4 + 3];
    expect(a(40, 40)).toBeGreaterThan(120); expect(a(42, 40)).toBeLessThan(a(40, 40)); expect(a(42, 40)).toBeGreaterThan(20); expect(a(50, 40)).toBe(0);
    expect(a(100, 103)).toBeGreaterThan(150); expect(a(100, 104)).toBeLessThan(a(100, 103)); expect(a(100, 107)).toBe(0); expect(a(103, 100)).toBeGreaterThan(50); expect(a(106, 100)).toBe(0); expect(a(20, 100)).toBe(0);
    expect(out[0]).toBe(9); // the other channels are left alone
  });
});

describe('light in the air', () => {
  it('shafts stand at the nearest trees in front, always the same ones, and end where the list ends', () => {
    const trees = Array.from({ length: 400 }, (_, i) => ({ id: i + 1, x: (i % 20) * 5000, z: Math.floor(i / 20) * 5000, size: 1000 })), eye = { x: 50, z: 50 }, dir = { x: 1, z: 0 };
    const a = pickShafts(trees, eye, dir, 10, 90), b = pickShafts([...trees].reverse(), eye, dir, 10, 90);
    expect(a.items).toHaveLength(10); expect(b.items).toEqual(a.items); expect(a.end).toBeGreaterThanOrEqual(a.items.at(-1).d); expect(a.end).toBeLessThan(90);
    for (const s of pickShafts(trees, eye, dir, 99, 90, { x: 0, z: 1 }).items) expect(s.z).toBeGreaterThan(eye.z - 12);
    expect(pickShafts(trees, eye, dir, 999, 90).end).toBe(90); expect(pickShafts([], eye, dir, 10, 90).items).toEqual([]);
  });
  it('only homes with somebody in give light', () => {
    const list = nearestHomes([{ id: 1, x: 9000, z: 0 }, { id: 2, x: 1000, z: 0 }, { id: 3, x: 0, z: 0 }, { id: 4, x: 900_000, z: 0 }], new Map([[1, 2], [2, 1], [4, 1]]), () => true, { x: 0, z: 0 }, 5, 100);
    expect(list.map((e) => e.b.id)).toEqual([2, 1]); expect(list[1].people).toBe(2);
  });
  it('the view: shafts at a low sun under an open sky, homes at night, nothing by day or on low quality', () => {
    expect(createGlow(makeCtx('low'))).toEqual({});
    const ctx = makeCtx(), sky = createSky(ctx), glow = createGlow(ctx), frame = () => ({ dt: 0.05, time: 1, alpha: 0, sim: ctx.sim }), { shafts, pools } = glow.stats;
    const draw = (...a) => { at(ctx, ...a); sky.rebuild(); sky.update(frame()); glow.rebuild(); glow.update(frame()); };
    for (const g of ctx.sim.gods) g.alignment = 900; ctx.align.update(ctx.sim, 0, true);
    draw(0.35); expect([shafts.mesh.visible, pools.mesh.visible]).toEqual([false, false]);
    ctx.camera.position.set(215, 14, 225); ctx.camera.lookAt(185, 4, 212); ctx.camera.updateMatrixWorld();
    draw(0.765); expect(shafts.mesh.visible).toBe(true); expect(shafts.count).toBeGreaterThan(0); expect(shafts.count).toBeLessThanOrEqual(12);
    draw(0.765, { kind: 'storm', strength: 1000 }); expect(shafts.mesh.visible).toBe(false);
    const home = ctx.sim.list('building').find((b) => BUILDINGS[b.type]?.group === 'home'), p = ctx.sim.list('person')[0]; p.home = p.door = home.id;
    draw(0.9); expect(shafts.mesh.visible).toBe(false); expect(pools.mesh.visible).toBe(true); expect(pools.count).toBe(1);
    for (const v of pools.at.iEdge.array) expect(Number.isFinite(v)).toBe(true);
    glow.dispose(); sky.dispose(); expect(ctx.scene.children).toHaveLength(0);
  });
});

describe('sky and weather', () => {
  it('a rainbow stands only after a shower, while the ground is wet and the sky open', () => {
    const w = createWeatherLook(), wind = { dir: 0, speed: 3000 }, rain = { kind: 'rain', strength: 1000, wind }, clear = { kind: 'clear', strength: 0, wind };
    w.update(rain, 0.1); expect(w.state.bow).toBe(0);
    let top = 0, step = 0, last = 0; for (let i = 0; i < 2400; i++) { w.update(clear, 0.05); top = Math.max(top, w.state.bow); step = Math.max(step, Math.abs(w.state.bow - last)); last = w.state.bow; }
    expect(top).toBeGreaterThan(0.8); expect(step).toBeLessThan(0.1); expect(w.state.bow).toBe(0);
    w.again(); w.update(clear, 0.1); expect(w.state.bow).toBe(0);
  });
  it('snow lies on roofs and plants as on the ground, thinner on crops', () => {
    const ctx = makeCtx(), sky = createSky(ctx), frame = { dt: 0.05, time: 1, alpha: 0, sim: ctx.sim };
    at(ctx, 0.4, { kind: 'snow', strength: 1000 }); sky.update(frame); expect(coverUniforms.uCover.value).toBeGreaterThan(0.7);
    at(ctx, 0.4); sky.rebuild(); sky.update(frame); expect(coverUniforms.uCover.value).toBe(0); sky.dispose();
    const s = { uniforms: {}, fragmentShader: T.ShaderLib.standard.fragmentShader }; coverShader(s, 0.5); expect(s.uniforms.uCover).toBe(coverUniforms.uCover); expect(s.fragmentShader).toContain('uCover * 0.50');
    expect(() => coverShader({ uniforms: {}, fragmentShader: 'void main() {}' })).toThrow('marker');
  });
  it('morning is hazy and lights the air, noon does not', () => {
    const ctx = makeCtx(), sky = createSky(ctx), frame = { dt: 0.05, time: 1, alpha: 0, sim: ctx.sim }, look = (p) => { at(ctx, p); sky.rebuild(); sky.update(frame); return { ...ctx.world.mood }; };
    for (const g of ctx.sim.gods) g.alignment = 900; ctx.align.update(ctx.sim, 0, true);
    const dawn = look(0.03), noon = look(0.4), late = look(0.765);
    expect(dawn.haze).toBeGreaterThan(0.3); expect(noon.haze).toBe(0); expect(noon.shafts).toBe(0); expect(dawn.shafts).toBeGreaterThan(0.1); expect(late.shafts).toBeGreaterThan(0.5); sky.dispose();
  });
});

describe('after the rain', () => {
  it('drops fall from the eaves of a turned house, on all four sides', () => {
    const b = { x: 50_000, z: 60_000, w: 10_000, d: 6000, h: 5000, rot: 512 }, seen = new Set(), a = Math.PI / 4;
    for (let i = 0; i < 200; i++) {
      const e = eaveAt(b, i / 200), x = e.x - 50, z = e.z - 60, u = x * Math.cos(a) - z * Math.sin(a), v = x * Math.sin(a) + z * Math.cos(a), k = Math.max(Math.abs(u) / 5.35, Math.abs(v) / 3.35);
      expect(k).toBeGreaterThan(0.96); expect(k).toBeLessThan(1.04); expect(e.up).toBeCloseTo(2.3, 6); seen.add(Math.abs(u) / 5.35 > 0.99 ? Math.sign(u) : 2 * Math.sign(v));
    }
    expect(seen.size).toBe(4);
  });
  it('most right after the shower, none in snow or when dry', () => {
    expect(dripsOf({ rain: 0, wet: 0, snow: 0 })).toBe(0); expect(dripsOf({ rain: 0, wet: 1, snow: 1 })).toBe(0);
    expect(dripsOf({ rain: 0, wet: 1, snow: 0 })).toBeGreaterThan(dripsOf({ rain: 1, wet: 1, snow: 0 })); expect(dripsOf({ rain: 0, wet: 0.4, snow: 0 })).toBeLessThan(dripsOf({ rain: 0, wet: 0.9, snow: 0 }));
    expect(createDrips(makeCtx('low'))).toEqual({});
    const ctx = makeCtx(), out = [], view = createDrips(ctx); Object.assign(ctx.world, { weather: { rain: 0, wet: 1, snow: 0 }, particles: { emit: (o) => out.push(o) } });
    const home = ctx.sim.list('building').find((b) => BUILDINGS[b.type]?.group === 'home'); ctx.camera.position.set(home.x / 1000 + 15, 8, home.z / 1000);
    for (let i = 0; i < 20; i++) view.update({ dt: 0.05, sim: ctx.sim }); expect(out.length).toBeGreaterThan(10); expect(out.length).toBeLessThan(500);
    ctx.world.weather.wet = 0; out.length = 0; view.update({ dt: 0.5, sim: ctx.sim }); expect(out).toHaveLength(0);
  });
  it('the player can switch off flashes', () => {
    const ctx = makeCtx(), sky = createSky(ctx), frame = { dt: 0.05, time: 1, alpha: 0, sim: ctx.sim }, bolt = () => { sky.event({ type: 'lightning' }); sky.update(frame); const b = ctx.world.weather.bolt; sky.rebuild(); return b; };
    expect(flashesOn()).toBe(true); expect(bolt()).toBeGreaterThan(0.5);
    flashes.on = false; expect(bolt()).toBe(0); flashes.on = true; sky.dispose();
  });
});

describe('shaders of the light', () => {
  it('leaves read the page only inside of their card', () => {
    const s = { vertexShader: T.ShaderLib.standard.vertexShader, fragmentShader: T.ShaderLib.standard.fragmentShader }; insideCards(s);
    for (const k of ['vertexShader', 'fragmentShader']) expect(s[k].split('centroid varying vec2 vMapUv;')).toHaveLength(2);
  });
  it('sound types', () => {
    const own = { position: 'vec3', uv: 'vec2' }, attributes = (s) => s.replace(/^attribute/gm, 'varying');
    for (const { vertex, fragment } of Object.values(GLOW_SHADERS)) { expect(checkGlsl(attributes(vertex), own)).toBeGreaterThan(4); expect(checkGlsl(fragment)).toBeGreaterThan(1); }
    expect(checkGlsl(attributes(RAIN_SHADERS.vertex).replace('const vec3', 'vec3'), own)).toBeGreaterThan(15); expect(RAIN_SHADERS.vertex).toContain(GUST_GLSL);
    expect(checkGlsl(SKY_SHADERS.fragment.replace(/#else[\s\S]*?#endif/g, ''))).toBeGreaterThan(50);
  });
});
