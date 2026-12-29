import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { DAY, M } from '../../src/sim/fixed.js';
import { skyMood } from '../../src/render/dayTime.js';
import { cast } from '../../src/sim/systems/miracles.js';
import { ignite } from '../../src/sim/systems/fire.js';
import { MIRACLES, MIRACLE_KEYS } from '../../src/sim/data/miracles.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { Interpolator } from '../../src/render/interpolate.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { PRESETS } from '../../src/render/quality.js';
import { createParticles } from '../../src/render/particles.js';
import { createMiracles } from '../../src/render/views/miracles.js';
import { createBorders } from '../../src/render/views/borders.js';
import { evilness, fxMaterial } from '../../src/render/effects/shared.js';
import { FLAMES } from '../../src/render/effects/flames.js';
import { PUFFS, THUNDERHEAD, SLEET } from '../../src/render/effects/puffs.js';
import { STREAKS, boltPath } from '../../src/render/effects/streaks.js';
import { RAIN, RAINBOW } from '../../src/render/effects/rain.js';
import { DOMES } from '../../src/render/effects/domes.js';
import { VINES } from '../../src/render/effects/overgrowth.js';
import { ORB, ORBS } from '../../src/render/effects/orbs.js';
import { DECALS } from '../../src/render/effects/decals.js';
import { RIBBON, resample } from '../../src/render/effects/ribbon.js';
import { bannerModel } from '../../src/render/effects/banner.js';
import { layout, topOf } from '../../src/render/effects/burning.js';
import { SCAR } from '../../src/render/effects/scars.js';
import { FILM_HOOK, coat, filmUniforms, withFilm } from '../../src/render/effects/ashfilm.js';
import { HAZE, Haze } from '../../src/render/effects/haze.js';
import { CROWN } from '../../src/render/effects/burning.js';
import { drawnKind } from '../../src/render/nature/looks.js';
import { KINDS as TREES, treeHeight } from '../../src/render/nature/trees.js';
import { withState } from '../../src/render/town/material.js';
import { FLOW, onCourse, placeAlong } from '../../src/render/effects/lavaflow.js';
import { CRACKED, DUSTY, SHEETS } from '../../src/render/effects/sheets.js';
import { ENDING_S, SCENES } from '../../src/render/effects/scenes.js';
import { FLAME_GLOW, TONES, over, toneMapped } from '../../src/render/effects/tones.js';
import { VEILS } from '../../src/render/effects/veils.js';
import { ASH } from '../../src/render/effects/atmosphere.js';
import { arrowFlight } from '../../src/render/effects/arrow.js';
import { Shake } from '../../src/render/effects/shake.js';
import { SYSTEMS } from '../../src/sim/systems/index.js';
import wondersSystem from '../../src/sim/systems/wonders.js';
import { DEMOS, demo } from '../../src/render/effects/demo.js';
import { borderOf } from '../../src/sim/systems/influence.js';
import { lava as startLava } from '../../src/sim/systems/ash.js';
import { smallTown } from '../sim/towns.js';
import { checkGlsl } from './glslCheck.js';
import { seeded } from '../../src/render/kit/random.js';

// Until the main session has registered it
if (!SYSTEMS.some((s) => s.id === 'wonders')) SYSTEMS.splice(SYSTEMS.findIndex((s) => s.id === 'fire'), 0, wondersSystem);

function world({ tier = 'high', land = 'beach', sim = new Sim({ land }) } = {}) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500), align = new AlignMap(), v = sim.def.view ?? { x: 256000, z: 256000 };
  align.update(sim, 0, true);
  camera.position.set(v.x / 1000, 45, v.z / 1000 + 45); camera.lookAt(v.x / 1000, 4, v.z / 1000); camera.updateMatrixWorld();
  const mask = { size: 512, data: new Uint8Array(512 * 512 * 4), texture: {}, version: 0, touch() { this.version++; } };
  const ctx = { scene, camera, renderer: null, quality: { ...PRESETS[tier] }, sim, world: { groundMask: mask }, align, hand: { x: v.x / 1000, y: 12, z: v.z / 1000, pose: 'open', holding: 0, visible: false } };
  Object.assign(sim.gods[0].hand, { x: v.x, z: v.z }); // poured miracles follow it
  const w = { ctx, sim, scene, mask, at: v, interp: new Interpolator(sim), time: 0, views: [] };
  ctx.world.particles = createParticles(ctx);
  w.view = createMiracles(ctx); w.views.push(w.view);
  w.good = (a) => { sim.gods[0].alignment = a; align.update(sim, 0, true); };
  w.frame = (dt = 0.033) => { w.time += dt; const f = { dt, time: w.time, alpha: 1, sim: ctx.sim, pos: (id) => w.interp.pos(id, 1) }; for (const x of w.views) x.update(f); ctx.world.particles.update(f); };
  /** Steps with three frames each, as in the game */
  w.go = (n) => { for (let i = 0; i < n; i++) { ctx.sim.step(); w.interp.step(); for (const e of ctx.sim.events) for (const x of w.views) x.event?.(e); for (let k = 0; k < 3; k++) w.frame(); } };
  w.calls = () => { let n = 0; scene.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible && (!o.isInstancedMesh || o.count)) n++; }); return n; };
  return w;
}
const alive = (w) => w.ctx.world.particles.count;
const finite = (b) => b.data.subarray(0, b.count * b.stride).every(Number.isFinite);
const sound = (s) => { for (const k of ['vines', 'flames', 'puffs', 'streaks', 'domes', 'orbs', 'bows', 'lumps', 'veils', 'sheets']) expect(finite(s[k]), k).toBe(true); };

describe('shaders of the effects', () => {
  const all = { VINES, FLAMES, PUFFS, STREAKS, RAIN, RAINBOW, DOMES, ORBS, DECALS, RIBBON, SCAR, VEILS, ASH, FLOW, SHEETS, HAZE };
  for (const [name, { vertex, fragment, varyings, attributes }] of Object.entries(all)) it(`${name}: complete and consistent`, () => {
    for (const src of [vertex, fragment]) {
      for (const [a, b] of ['{}', '()', '[]']) expect(src.split(a).length, a).toBe(src.split(b).length);
      for (const [, c] of src.matchAll(/#include <(\w+)>/g)) expect(T.ShaderChunk[c], c).toBeTruthy();
      expect(src).not.toMatch(/undefined|NaN|\[object/);
      // Undefined in GLSL: swapped edges
      for (const [, a, b] of src.matchAll(/smoothstep\( (-? ?[\d.]+), (-? ?[\d.]+),/g)) expect(Number(a.replace(' ', ''))).toBeLessThan(Number(b.replace(' ', '')));
    }
    for (const [, v] of varyings.matchAll(/varying \w+ (\w+);/g)) { expect(vertex, v).toMatch(new RegExp(`\\b${v}(\\.\\w+)? =`)); expect(fragment, v).toContain(v); }
    for (const k in attributes) expect(vertex, k).toMatch(new RegExp(`attribute (float|vec\\d) ${k};`));
    for (const [, type, k] of vertex.matchAll(/attribute (float|vec\d) (\w+);/g)) expect(attributes[k], k).toBe(type === 'float' ? 1 : Number(type[3]));
  });
  it('the type check finds nothing here, but does find mistakes', () => {
    for (const s of Object.values(all)) { const m = fxMaterial({ common: {}, ...s }); for (const src of [m.vertexShader, m.fragmentShader]) expect(checkGlsl(src)).toBeGreaterThan(3); }
    for (const bad of ['float a = 1;', 'vec2 a = vec3( 1.0 );', 'float a = b;', 'vec3 a = vec3( 1.0, 2.0 );', 'float a = mix( 1.0, vec2( 1.0 ), 0.5 );', 'float a = vec2( 1.0 ).z;', 'if ( 1.0 ) discard;']) expect(() => checkGlsl(`void main() { ${bad} }`), bad).toThrow();
  });
  it('good and neutral gods share the good form', () => { expect(evilness(1)).toBe(0); expect(evilness(0.5)).toBe(0); expect(evilness(0)).toBe(1); });
});

describe('miracles', () => {
  for (const a of [1000, -1000]) for (const key of MIRACLE_KEYS) for (const mode of ['throw', 'pour']) it(`${key} ${mode} ${a > 0 ? 'good' : 'evil'}: begins, stays in the budget, leaves nothing`, () => {
    const w = world(), { sim, view, at } = w, before = sim.count('miracle');
    w.good(a); w.go(1);
    const hash = () => JSON.stringify([...sim.entities.values()].filter((e) => e.kind === 'miracle'));
    cast(sim, 0, key, { x: at.x, y: sim.terrain.heightAt(at.x, at.z) + 6 * M, z: at.z, vx: 300, vy: 0, vz: 0, mode });
    let most = 0, seen = 0, state = '';
    for (let i = 0; i < 30; i++) {
      w.go(1);
      state = hash(); w.frame(); expect(hash()).toBe(state);
      const s = view.stats; most = Math.max(most, s.calls); seen += s.orbs.count + s.puffs.count + s.flames.count + s.domes.count + s.decals.count; sound(s);
    }
    if (key === 'overgrowth') {
      expect(view.stats.vines.count).toBeGreaterThan(0);
      expect([...view.stats.miracles.values()][0].evil).toBe(mode === 'throw' && a < 0 ? 1 : 0);
    }
    expect(seen).toBeGreaterThan(20); expect(most).toBeLessThanOrEqual(8); expect(before).toBe(0);
    for (const m of [...sim.all('miracle')]) sim.remove(m);
    for (const f of [...sim.all('fire')]) sim.remove(f);
    w.go(1); for (let i = 0; i < 40; i++) w.frame(1);
    expect(view.stats.calls).toBe(0); expect(view.stats.miracles.size).toBe(0); expect(view.stats.vines.count).toBe(0);
  });

  it('has other forms for good and evil', () => {
    const counts = [1000, -1000].map((a) => { const w = world(); w.good(a); cast(w.sim, 0, 'water', { x: w.at.x, z: w.at.z, mode: 'pour' }); w.go(20); return w.view.stats.bows.count; });
    expect(counts).toEqual([1, 0]);
    // Corners: the mean turn between two pieces of a bolt
    const bend = (evil) => { const p = boltPath([0, 0, 0], [0, 30, 0], evil, seeded(5).rnd).map((v) => new T.Vector3(...v)); let s = 0; for (let i = 2; i < p.length; i++) s += p[i].clone().sub(p[i - 1]).angleTo(p[i - 1].clone().sub(p[i - 2])); return s / (p.length - 2); };
    expect(bend(1)).toBeGreaterThan(bend(0) * 1.4);
  });

  it('shows domes from the entity, ripples from hits, cracks when weak', () => {
    const w = world(), { sim, view, at } = w, m = cast(sim, 0, 'shield', { x: at.x, z: at.z, mode: 'pour' });
    w.go(12);
    const d = view.stats.domes; expect(d.count).toBe(1); expect(d.data[3]).toBeCloseTo(MIRACLES.shield.pour.r / 1000); expect(d.data[6]).toBeCloseTo(1);
    m.hp /= 4; view.event({ type: 'shieldHit', id: m.id, god: 0, amount: 9, left: 1, x: at.x + 5000, z: at.z }); w.go(1);
    expect(d.data[5]).toBeCloseTo(0.25); expect(d.data[11]).toBeGreaterThan(0); expect(Math.hypot(d.data[8], d.data[9], d.data[10])).toBeCloseTo(1, 1);
  });

  it('strikes with bolts and one soft light, two lights at most, none on phones', () => {
    for (const [tier, n] of [['high', 2], ['medium', 0], ['low', 0]]) { const w = world({ tier }); let k = 0; w.scene.traverse((o) => { if (o.isLight) k++; }); expect(k).toBe(n); }
    const w = world(), goal = w.sim.nearest(w.at.x, w.at.z, 90 * M, 'tree');
    cast(w.sim, 0, 'lightning', { x: goal.x, z: goal.z, mode: 'pour' });
    const light = [], l = w.view.stats.lights[0];
    let lines = 0;
    for (let i = 0; i < 16; i++) { w.go(1); light.push(l.intensity); lines = Math.max(lines, w.view.stats.streaks.count); }
    expect(lines).toBeGreaterThan(30);
    // No strobe: once lit it never drops far between the strikes
    // No strobe: it rises once and then fades slowly, however many strikes follow
    const first = light.findIndex((v) => v > 200); expect(first).toBeLessThan(3);
    for (let i = first + 1; i < light.length; i++) if (light[i - 1] > 20) expect(light[i]).toBeGreaterThan(light[i - 1] * 0.75);
  });

  it('carries the prepared miracle in the hand', () => {
    const w = world(), { ctx, sim, view } = w; ctx.hand.visible = true;
    for (const key of MIRACLE_KEYS) { sim.gods[0].hand.miracle = key; view.event({ type: 'prepared', god: 0, miracle: key, x: 0, z: 0 }); for (let i = 0; i < 20; i++) w.frame(); const { orbs } = view.stats; expect(orbs.count).toBe(1); expect(orbs.data[4]).toBe(ORB[key]); expect(orbs.data[1]).toBeLessThan(ctx.hand.y); }
    delete sim.gods[0].hand.miracle; for (let i = 0; i < 20; i++) w.frame(); expect(view.stats.orbs.count).toBe(0);
  });

  it('is the same after loading: what lasts comes back, moments do not', () => {
    const w = world(), { sim, view, ctx, at } = w;
    cast(sim, 0, 'shield', { x: at.x, z: at.z, mode: 'pour' }); cast(sim, 0, 'water', { x: at.x + 30 * M, z: at.z, mode: 'throw', y: 9000 }); cast(sim, 0, 'fire', { x: at.x - 30 * M, z: at.z, mode: 'pour' });
    w.go(25);
    const { domes, flames, showers } = view.stats, now = [domes.count, showers.showers], burning = flames.count;
    ctx.sim = loadGame(saveGame(sim)); w.interp = new Interpolator(ctx.sim); w.mask.data.fill(0); view.rebuild();
    for (let i = 0; i < 12; i++) w.frame();
    expect([domes.count, showers.showers]).toEqual(now); expect(flames.count).toBeGreaterThan(burning * 0.6);
    expect(view.stats.streaks.count).toBe(0); expect(w.mask.data.some((v) => v > 0)).toBe(true);
    view.dispose(); ctx.world.particles.dispose(); expect(w.scene.children).toHaveLength(0);
  });

  it('answers every event without an entity, too', () => {
    const w = world(), { x, z } = w.at, base = { id: 987654, god: 0, x, z, y: 5000 };
    for (const type of ['miracle', 'miracleHit', 'flames', 'shieldHit', 'healed', 'sprout', 'miracleEnd', 'fire', 'fireOut', 'burnt', 'sacrifice', 'prepared', 'other']) for (const miracle of MIRACLE_KEYS) w.view.event({ ...base, type, miracle, quenched: 1, kind: 'tree' });
    w.view.event({ ...base, type: 'strike', fromX: x, fromZ: z, target: 0, n: 1 });
    w.frame(); expect(w.view.stats.streaks.count).toBeGreaterThan(5); sound(w.view.stats);
  });
});

describe('fires', () => {
  it('sit on trees, houses and people and burn down with them', () => {
    const w = world(), tree = w.sim.nearest(w.at.x, w.at.z, 90 * M, 'tree');
    ignite(w.sim, tree.x, tree.z, 0); w.go(20);
    const s = w.view.stats; expect(s.fires.size).toBeGreaterThan(0); expect(s.flames.count).toBeGreaterThan(3); expect(s.puffs.count).toBeGreaterThan(2);
    const top = topOf(tree); expect(top).toBeGreaterThan(3);
    for (const p of layout(tree, 5)) { expect(p[1]).toBeLessThan(top); expect(p.every(Number.isFinite)).toBe(true); }
    const oak = { kind: 'tree', species: 'oak', size: 1000 }; expect(layout(oak, 3).filter((p) => Math.hypot(p[0], p[2]) > 2).length).toBeGreaterThan(4);
    const house = { kind: 'building', type: 'villa', w: 8000, d: 6000, h: 5000, rot: 512 };
    for (const p of layout(house, 9)) expect(Math.hypot(p[0], p[2])).toBeLessThan(5.1);
    for (const f of [...w.sim.all('fire')]) w.sim.remove(f);
    w.go(1); for (let i = 0; i < 40; i++) w.frame(); expect(s.flames.count).toBe(0); expect(s.fires.size).toBe(0);
  });

  it('100 fires and 5 miracles: few draw calls, little time', () => {
    const w = world(), { sim, at, view } = w, trees = sim.near(at.x, at.z, 200 * M, 'tree');
    // Entities by hand, so that the number is certain
    for (let i = 0; i < 100; i++) sim.add({ kind: 'fire', x: trees[i].x, z: trees[i].z, on: trees[i].id, heat: 1000, god: i % 2 ? 0 : -1, fuel: 20, gen: 0 });
    ['water', 'heal', 'shield', 'fire', 'overgrowth'].forEach((k, i) => cast(sim, 0, k, { x: at.x + (i - 2) * 25 * M, z: at.z, mode: 'pour' }));
    demo(sim, 'group');
    const ring = Array.from({ length: 60 }, (_, i) => [at.x + Math.round(Math.sin(i / 9.55) * 60000), at.z + Math.round(Math.cos(i / 9.55) * 60000)]), borders = createBorders(w.ctx, { borderOf: () => [ring] });
    w.views.push(borders); w.go(2);
    expect(view.stats.flames.count).toBeGreaterThan(300); expect(finite(view.stats.flames)).toBe(true);
    // All views together, without the shared particles
    expect(w.calls() - 1).toBeLessThanOrEqual(12);
    const spent = [];
    for (let i = 0; i < 150; i++) { const f = { dt: 0.016, time: (w.time += 0.016), alpha: 1, sim, pos: (id) => w.interp.pos(id, 1) }, t = performance.now(); for (const v of w.views) v.update(f); spent.push(performance.now() - t); }
    expect(spent.sort((x, y) => x - y)[75]).toBeLessThan(2);
  });

  it('marks the ground, water washes it', () => {
    const w = world(), { x, z } = w.at, k = (Math.floor(z / 1000) * 512 + Math.floor(x / 1000)) * 4 + 2;
    cast(w.sim, 0, 'fire', { x, z, mode: 'pour' }); w.go(85); const burnt = w.mask.data[k]; expect(burnt).toBeGreaterThan(100);
    expect(w.mask.texture.needsUpdate).toBe(true);
    cast(w.sim, 0, 'water', { x, z, mode: 'pour' }); w.go(30); expect(w.mask.data[k]).toBeLessThan(burnt);
    expect([0, 1, 3].every((c) => w.mask.data.every((v, i) => i % 4 !== c || v === 0))).toBe(true);
  });
});

describe('borders', () => {
  it('outlines become an even band around the land', () => {
    const square = [[0, 0], [40, 0], [40, 40], [0, 40]];
    for (const o of [square, [...square].reverse()]) {
      const p = resample(o); expect(p.length).toBeGreaterThan(60); expect(p.at(-1).x).toBe(p[0].x); expect(p.at(-1).at).toBe(160);
      const mid = p.find((q) => q.x === 40 && q.z > 15 && q.z < 25) ?? p[0]; expect(mid.nx).toBeCloseTo(1);
    }
    // A hole runs the other way: outwards is into the hole
    expect(resample([...square].reverse(), 1).find((q) => q.x === 40 && q.z > 15 && q.z < 25).nx).toBeCloseTo(-1);
    expect(resample([[0, 0], [1, 1]])).toEqual([]);
  });

  it('draws again only when influence or land change, brightens for a miracle, guards a missing function', () => {
    const w = world(), { ctx, sim, at } = w, ring = [[at.x - 30000, at.z - 30000], [at.x + 30000, at.z - 30000], [at.x + 30000, at.z + 30000], [at.x - 30000, at.z + 30000]];
    const none = createBorders(ctx, {}); w.views = [none]; w.go(5); expect(none.stats.ribbon.mesh.visible).toBe(false); none.dispose();
    const v = createBorders(ctx, { borderOf: () => [ring] }); w.views = [v]; w.go(10); expect(v.stats.builds).toBe(1);
    // Own border whole, that of a foe in pieces, that of a friend as two lines: not by the colour alone
    expect([...v.stats.ribbon.uniforms.uKind.value].slice(0, ctx.sim.gods.length)).toEqual(ctx.sim.gods.map((_, i) => (i ? 1 : 0))); expect(v.stats.ribbon.mesh.visible).toBe(true);
    const p = v.stats.ribbon.mesh.geometry.attributes.position; for (let i = 0; i < p.count; i++) expect(p.getY(i)).toBeGreaterThan(sim.terrain.heightAt(Math.round(p.getX(i) * 1000), Math.round(p.getZ(i) * 1000)) / 1000 + 0.05);
    expect(v.stats.ribbon.uniforms.uShow.value).toBeLessThan(0.01);
    sim.gods[0].hand.miracle = 'water'; sim.cache.influenceVersion = 77; w.go(20); expect(v.stats.builds).toBe(2); expect(v.stats.ribbon.uniforms.uShow.value).toBeGreaterThan(0.9);
    v.dispose();
  });

  it('follows the real border of a town', () => {
    const { sim } = smallTown(), w = world({ sim }), v = createBorders(w.ctx); w.views = [v]; w.go(10);
    expect(borderOf(sim, 0).length).toBeGreaterThan(0); expect(v.stats.ribbon.mesh.geometry.attributes.position.count).toBeGreaterThan(200);
  });

  it('plants a flag for every waiting group', () => {
    const w = world(), { sim } = w, v = createBorders(w.ctx, {}); w.views = [v];
    demo(sim, 'group'); const [g] = sim.all('group');
    w.go(10); expect(v.stats.flags).toBe(1); expect(v.stats.lamps).toBe(2);
    sim.remove(g); w.go(1); expect(v.stats.flags).toBe(0); expect(v.stats.calls).toBe(0); v.dispose();
    const { geometry } = bannerModel().parts[0], n = geometry.attributes.normal;
    for (let i = 0; i < n.count; i++) expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1, 2);
  });
});

describe('colours on the screen (ACES, sRGB)', () => {
  const grass = [0.64, 0.74, 0.36], night = [0.08, 0.1, 0.16], sat = (c) => 1 - Math.min(...c) / Math.max(...c), light = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const glow = FLAME_GLOW, day = (k, e) => over(TONES[k][e], grass, 0.92, glow.day), dark = (k, e) => over(TONES[k][e], night, 0.92, glow.night);
  it('the curve is the one of three', () => { expect(toneMapped([0, 0, 0])).toEqual([0, 0, 0]); expect(Math.min(...toneMapped([50, 50, 50]))).toBeGreaterThan(0.98); expect(toneMapped([0.18, 0.18, 0.18])[1]).toBeCloseTo(0.52, 1); });
  it('lava and rift light stay orange to red, or blue', () => {
    for (const k of ['lavaFoot', 'lava', 'lavaVent', 'riftLight']) { const [r, g, b] = toneMapped(TONES[k][0]); expect(r, k).toBeGreaterThan(0.6); expect(g / r, k).toBeLessThan(0.75); expect(b / r, k).toBeLessThan(0.45); const c = toneMapped(TONES[k][1]); expect(c[2], k).toBeGreaterThan(c[0] * 1.3); expect(sat(c), k).toBeGreaterThan(0.35); }
    expect(light(toneMapped(TONES.lavaVent[0]))).toBeGreaterThan(light(toneMapped(TONES.lava[0]))); expect(light(toneMapped(TONES.lava[0]))).toBeGreaterThan(light(toneMapped(TONES.lavaFoot[0])));
  });
  it('flames over sunny grass are orange with darker tips, white only in the core', () => {
    for (const f of [day, dark]) { const [r, g, b] = f('flameBody', 0); expect(r).toBeGreaterThan(0.8); expect(g / r).toBeLessThan(0.68); expect(b / r).toBeLessThan(0.45); expect(light(f('flameEdge', 0))).toBeLessThan(light(f('flameBody', 0)) * 0.8); }
    expect(Math.min(...day('flameCore', 0))).toBeGreaterThan(0.6); const c = day('flameBody', 1); expect(c[2]).toBeGreaterThan(c[0] * 1.3);
  });
  it('depth is nearly black, basalt, soil and clods are dark', () => { for (const e of [0, 1]) { expect(Math.max(...toneMapped(TONES.depth[e]))).toBeLessThan(0.08); for (const k of ['basalt', 'basaltLight', 'wall', 'soil', 'stone']) expect(light(toneMapped(TONES[k][e])), k).toBeLessThan(0.42); } });
});

describe('great miracles', () => {
  const run = (type, a = 1000, more = {}) => { const w = world(more); w.good(a); demo(w.sim, type); return w; };
  for (const type of ['siren', 'earthquake', 'hailstorm', 'worldtree']) for (const a of [1000, -1000]) it(`${type} ${a > 0 ? 'good' : 'evil'}: announces itself, works, fades`, () => {
    const w = run(type, a), { view, sim } = w, s = view.stats;
    w.go(6); expect(s.wonders.size).toBe(1); expect(s.decals.count).toBeGreaterThan(0); expect(view.stats.veils.count).toBe(0);
    let most = 0;
    for (let i = 0; i < 12; i++) { w.go(6); sound(view.stats); most = Math.max(most, view.stats.calls); }
    expect(most).toBeLessThanOrEqual(10);
    if (type === 'siren') expect(s.veils.count).toBeGreaterThan(0);
    if (type === 'earthquake') { expect(s.scars.list.length).toBe(1); expect(s.lumps.count).toBeGreaterThan(8); }
    if (type === 'hailstorm') { expect(s.puffs.count).toBeGreaterThan(8); expect(s.lumps.count).toBeGreaterThan(12); }
    if (type === 'worldtree') expect(s.decals.count).toBeGreaterThan(0);
    for (const e of [...sim.all('wonder'), ...sim.all('fire')]) sim.remove(e);
    w.go(1); for (let i = 0; i < 60; i++) w.frame(1);
    expect(view.stats.wonders.size).toBe(0); expect(view.stats.calls).toBe(0);
  });

  it('lights the same hailstorm with the local sky even when the attacker is evil', () => {
    const w = run('hailstorm', -1000), { ctx, sim } = w;
    const { puffs } = w.view.stats;
    const sample = (align, phase) => {
      const sky = skyMood(DAY * phase, align);
      ctx.world.mood = { cloud: sky.cloud, cloudShade: sky.shade };
      ctx.align.hold(align, sim);
      w.frame(0);
      const { iTint, iState } = puffs.geometry.attributes;
      const kinds = Array.from({ length: puffs.count }, (_, i) => iState.getW(i));
      expect(kinds).toContain(SLEET);
      const i = kinds.indexOf(THUNDERHEAD);
      expect(i).toBeGreaterThanOrEqual(0);
      return new T.Color(iTint.getX(i), iTint.getY(i), iTint.getZ(i));
    };
    w.go(25);
    const grey = sample(0, .3), sunny = sample(1, .3), night = sample(1, .83);
    expect(grey.b / grey.r).toBeLessThan(1.3);
    expect(sunny.r).toBeGreaterThan(grey.r);
    expect(night.r).toBeLessThan(sunny.r);
    expect(sim.gods[0].alignment).toBe(-1000);
  });

  it('scars lie on the real triangles of the changed ground and are rebuilt only with it', () => {
    const w = run('earthquake'), { sim, view } = w, { scars } = view.stats; w.go(60);
    const p = scars.mesh.geometry.attributes.position; let low = Infinity, high = -Infinity;
    for (let i = 0; i < p.count; i++) { const h = Math.max(0, sim.terrain.heightAt(p.getX(i) * 1000, p.getZ(i) * 1000)) / 1000; expect(p.getY(i) - h).toBeCloseTo(0.03, 3); low = Math.min(low, h); high = Math.max(high, h); }
    expect(high - low).toBeGreaterThan(3);
    const n = scars.builds; for (let i = 0; i < 20; i++) w.frame(); expect(scars.builds).toBe(n);
  });

  it('restores a living tree and the ground beneath it after loading', () => {
    const w = run('worldtree'), { ctx, view, sim } = w;
    w.go(100);
    expect(view.stats.decals.count).toBeGreaterThan(0);
    ctx.sim = loadGame(saveGame(sim)); w.interp = new Interpolator(ctx.sim); view.rebuild(); w.frame();
    expect(view.stats.decals.count).toBeGreaterThan(0);
    expect([...view.stats.wonders.values()][0].age).toBeGreaterThan(8);
  });

  it('is cheap: every storm at once under 2 ms', () => {
    const w = world({ tier: 'medium' }), { sim, at } = w; ['siren', 'earthquake', 'hailstorm', 'worldtree'].forEach((k, i) => demo(sim, k, { x: at.x + (i - 2) * 30 * M, z: at.z })); w.go(40);
    const spent = []; for (let i = 0; i < 100; i++) { const f = { dt: 0.016, time: (w.time += 0.016), alpha: 1, sim, pos: (id) => w.interp.pos(id, 1) }, t = performance.now(); w.view.update(f); spent.push(performance.now() - t); }
    expect(spent.sort((x, y) => x - y)[50]).toBeLessThan(2);
  });

  it('shakes the camera slightly, takes it back, and not with reduced motion', () => {
    const c = new T.PerspectiveCamera(); c.position.set(0, 40, 0); let far = 0;
    const s = new Shake(c, false); for (let i = 0; i < 100; i++) { s.add(0, 10, 1); s.update({ dt: 0.016, time: i * 0.016 }); far = Math.max(far, c.position.distanceTo(new T.Vector3(0, 40, 0))); }
    expect(far).toBeGreaterThan(0.03); expect(far).toBeLessThan(0.3);
    for (let i = 0; i < 200; i++) s.update({ dt: 0.016, time: i }); expect(c.position.distanceTo(new T.Vector3(0, 40, 0))).toBeLessThan(1e-6);
    const q = new Shake(c, true); q.add(0, 0, 1); q.update({ dt: 0.016, time: 1 }); expect(q.power).toBe(0);
  });
});

describe('war and weather', () => {
  it('arrows fly from bow to target in an arc', () => {
    const f = arrowFlight({ x: 0, y: 1500, z: 0, tx: 30000, ty: 1000, tz: 0 }); expect(f.at(0, {}).y).toBeCloseTo(1.5); expect(f.at(f.time / 2, {}).y).toBeGreaterThan(4); expect(f.at(9, {}).x).toBeCloseTo(30); expect(f.slope(0, {}).y).toBeGreaterThan(0);
    const w = world(), e = { type: 'shot', god: 0, arm: 'bow', x: w.at.x, y: 6000, z: w.at.z, tx: w.at.x + 30000, ty: 5000, tz: w.at.z };
    w.view.event({ ...e, fire: 0 }); expect(w.view.stats.army.arrows).toHaveLength(0);
    w.view.event({ ...e, fire: 1 }); w.frame(); expect(w.view.stats.army.arrows).toHaveLength(1); for (let i = 0; i < 40; i++) w.frame(); expect(w.view.stats.army.arrows).toHaveLength(0);
  });
  it('the ring of a conquest fills up and fades without news', () => {
    const w = world(), { view } = w, news = (left) => view.event({ type: 'conquering', town: 5, god: 0, left, all: 1000, on: 1, x: w.at.x, z: w.at.z });
    news(900); for (let i = 0; i < 30; i++) w.frame(); news(200); for (let i = 0; i < 30; i++) w.frame();
    const [r] = view.stats.army.rings.values(); expect(r.done).toBeGreaterThan(0.4); expect(view.stats.decals.marks[0].x).toBe(6);
    for (let i = 0; i < 120; i++) w.frame(); expect(view.stats.army.rings.size).toBe(0);
  });
  it('ash and vents come through one call or from the land', () => {
    const w = world(), { ctx, view, at } = w; ctx.world.atmosphere.set({ ash: 1, vents: [{ x: at.x, z: at.z }] });
    for (let i = 0; i < 200; i++) w.frame(); expect(view.stats.air.ash).toBe(1); expect(view.stats.air.flakes.mesh.visible).toBe(true); expect(view.stats.puffs.count).toBe(5);
    ctx.world.atmosphere.set({ ash: 0 }); for (let i = 0; i < 200; i++) w.frame(); expect(view.stats.air.flakes.mesh.visible).toBe(false); expect(view.stats.puffs.count).toBe(5);
    view.rebuild(); w.frame(); expect(view.stats.puffs.count).toBe(0);
  });
});

describe('volcanic land and story', () => {
  const kinds = (b, k) => { let n = 0; for (let i = 0; i < b.count; i++) if (b.data[i * b.stride + 8] === k) n++; return n; };
  const reload = (w) => { const { def } = w.sim; w.ctx.sim = loadGame(saveGame(w.sim)); Object.defineProperty(w.ctx.sim, 'def', { value: def, configurable: true }); w.interp = new Interpolator(w.ctx.sim); w.view.rebuild(); w.frame(0.001); };
  const later = (w, s) => { for (let i = 0; i < s; i++) w.frame(1); };

  it('ways along a course', () => {
    const p = [[0, 0], [10, 0], [10, 10]]; expect(placeAlong(p, 15)).toEqual([10, 5]); expect(placeAlong(p, 99)).toEqual([10, 10]);
    const [along, off] = onCourse(p, 13, 5); expect(along).toBeCloseTo(15); expect(off).toBeCloseTo(3);
  });
  for (const a of [1000, -1000]) it(`lava ${a > 0 ? 'good' : 'evil'}: runs, is right after loading, cools and goes`, () => {
    const w = world(), { sim, view } = w, s = view.stats; w.good(a); demo(sim, 'lava', { world: { views: [view] } });
    w.go(150); sound(view.stats); expect(s.lava.mesh.visible).toBe(true); expect(view.stats.calls).toBeLessThanOrEqual(12);
    const flow = () => s.lava.uniforms.uFlow.value[0].toArray(), [r] = s.tale.flows.values(); expect(flow()[0]).toBeGreaterThan(r.len * 0.4); expect(flow()[0]).toBeLessThan(r.len * 0.7); /* red whoever rules there */ expect(flow()[2]).toBe(0);
    const at = flow()[0], builds = s.lava.builds; for (let i = 0; i < 9; i++) w.frame(0.001); expect(s.lava.builds).toBe(builds);
    reload(w); expect(flow()[0]).toBeCloseTo(at, 0);
    const { flows } = w.ctx.sim.sys.ash; flows[0].until = w.ctx.sim.tick; w.go(1); later(w, 40); expect(flow()[1]).toBe(1); later(w, 70); expect(s.lava.mesh.visible).toBe(false); expect(s.tale.flows.size).toBe(0);
  });
  it('ash rain lies on the fields, also after loading; water takes it away', () => {
    const w = world({ sim: new Sim({ land: 'black', options: { story: 1 } }) }), { sim, view } = w; w.go(1);
    const field = [...sim.all('building')].find((b) => b.type === 'field');
    w.ctx.camera.position.set(field.x / 1000, 40, field.z / 1000 + 20); w.go(1); expect(view.stats.sheets.count).toBe(0); expect(view.stats.air.vents).toHaveLength(5);
    Object.assign(sim.sys.ash, { from: sim.tick, until: sim.tick + 9000 }); w.go(80);
    const full = kinds(view.stats.sheets, DUSTY); expect(full).toBeGreaterThan(1); expect(view.stats.air.ash).toBeGreaterThan(0.6);
    reload(w); expect(kinds(view.stats.sheets, DUSTY)).toBe(full); expect(view.stats.air.ash).toBeGreaterThan(0.6);
    for (const b of w.ctx.sim.all('building')) if (b.type === 'field') w.ctx.sim.sys.ash.clean[b.id] = w.ctx.sim.tick + 5000;
    w.go(30); expect(kinds(view.stats.sheets, DUSTY)).toBe(0);
  });
  it('the whole land in ash and lava stays in the budget', () => {
    const w = world({ sim: new Sim({ land: 'black', options: { story: 1 } }) }), { sim, view } = w, { ash } = sim.sys; w.go(1);
    Object.assign(ash, { from: sim.tick, until: sim.tick + 9000 }); for (const lane of Object.keys(sim.def.volcano.lanes)) startLava(sim, lane); w.go(120);
    const spent = []; let calls = 0;
    for (let i = 0; i < 100; i++) { const f = { dt: 0.016, time: (w.time += 0.016), alpha: 1, sim, pos: (id) => w.interp.pos(id, 1) }, t = performance.now(); view.update(f); spent.push(performance.now() - t); calls = Math.max(calls, view.stats.calls); }
    expect(view.stats.lava.list).toHaveLength(3); expect(calls).toBeLessThanOrEqual(12); expect(spent.sort((x, y) => x - y)[50]).toBeLessThan(2);
  });
  it('falling ash dims the air softly and gives everything back', () => {
    const w = world({ land: 'black' }), { sim, view, scene, ctx } = w, sun = new T.DirectionalLight('#fff', 3), sky = { update() { sun.intensity = 3; scene.fog.near = 300; scene.fog.far = 1100; scene.fog.color.set('#f3dcb4'); } };
    scene.fog = new T.Fog('#f3dcb4', 300, 1100); scene.add(sun); w.views.unshift(sky);
    w.go(1); expect(view.stats.haze.mesh.visible).toBe(false); expect(sun.intensity).toBe(3);
    Object.assign(sim.sys.ash, { from: sim.tick, until: sim.tick + 9000 }); w.frame(0.05); expect(sun.intensity).toBeGreaterThan(2.5);
    w.go(75); expect(view.stats.haze.look.z).toBeGreaterThan(0.8); expect(sun.intensity).toBeLessThan(2); expect(scene.fog.far).toBeLessThan(700); expect(ctx.world.particles).toBeTruthy(); expect(filmUniforms.uFilm.value).toBeGreaterThan(0.6);
    sim.sys.ash.until = sim.tick; for (let i = 0; i < 90; i++) w.go(1); expect(view.stats.haze.mesh.visible).toBe(false); expect(sun.intensity).toBe(3); expect(filmUniforms.uFilm.value).toBeLessThan(0.6);
    // Whoever does not set the light anew does not get it darker and darker
    const h = new Haze({ scene, camera: w.ctx.camera }, {}); for (let i = 0; i < 50; i++) h.draw(1, 0, 1); expect(sun.intensity).toBeGreaterThan(1.2); h.dispose();
  });
  it('the film of ash fits into the materials of town and land, once', () => {
    const scene = new T.Scene(), town = withState(new T.MeshStandardMaterial()), land = new T.MeshStandardMaterial(), other = new T.MeshStandardMaterial();
    land.customProgramCacheKey = () => 'ground';
    for (const m of [town, land, other]) scene.add(new T.Mesh(new T.BufferGeometry(), m));
    expect(coat(scene)).toBe(2); expect(coat(scene)).toBe(0); expect(withFilm(town)).toBe(town); expect(other.userData.ashFilm).toBeUndefined();
    const { vertexShader, fragmentShader } = T.ShaderLib.standard, s = { uniforms: {}, vertexShader, fragmentShader }; town.onBeforeCompile(s, null);
    expect(fragmentShader).toContain(FILM_HOOK); expect(s.uniforms.uFilm).toBe(filmUniforms.uFilm); expect(s.fragmentShader.split('uFilmTone *')).toHaveLength(2); expect(s.fragmentShader).toContain('vHurt');
    expect(fragmentShader.indexOf('normal_fragment_begin')).toBeLessThan(fragmentShader.indexOf(FILM_HOOK)); expect(fragmentShader).toContain('vViewPosition');
    // Types: the check knows no loops, so their body is looked at once
    const [head, body] = [s.fragmentShader.slice(0, s.fragmentShader.indexOf('varying vec4 vHurt')), s.fragmentShader.match(/if \( uFilm > 0\.01 \) \{[\s\S]*?\n\}/)[0]].map((x) => x.replace(/for \([^)]*\)/g, '').replaceAll('[ i ]', '[ 0 ]').replace('transpose( mat3( viewMatrix ) )', 'turned'));
    expect(checkGlsl(`${head} void main() { ${body} }`, { normal: 'vec3', vViewPosition: 'vec3', diffuseColor: 'vec4', turned: 'mat3' })).toBeGreaterThan(10);
  });
  it('flames know the crown of every kind of tree that is drawn', () => {
    for (const k of TREES) { expect(CROWN[k], k).toBeTruthy(); expect(Math.abs(CROWN[k][1] - treeHeight(k)), k).toBeLessThan(0.8); }
    const { sim } = world({ land: 'blossom' }), kinds = new Set([...sim.all('tree')].map((e) => drawnKind(sim, e))); expect(kinds).toContain('cherry'); expect(drawnKind(sim, null)).toBe('');
    const e = { kind: 'tree', species: 'oak', size: 1000 }, top = (k) => Math.max(...layout(e, 3, k).map((p) => p[1])); expect(top('spruce')).toBeGreaterThan(top('cherry') + 1);
  });
  it('a plugged vent only wisps', () => {
    const w = world({ land: 'black' }); w.go(1); w.sim.sys.ash.shut = [1]; w.go(1); expect(w.view.stats.air.vents.filter((v) => v.shut)).toHaveLength(1);
  });
  it('a marked wall shows cracks on both faces, until it falls', () => {
    const w = world(), { view, sim } = w; demo(sim, 'marked');
    // Only every twelfth step is drawn, as in the screenshots or when time runs fast
    for (let i = 0; i < 11; i++) sim.step(); w.go(1); for (let i = 0; i < 11; i++) sim.step(); w.go(1); expect(view.stats.lumps.count).toBeGreaterThan(10); expect(kinds(view.stats.sheets, CRACKED)).toBe(2);
    sim.remove([...sim.all('building')].find((b) => b.marked)); w.frame(); expect(view.stats.sheets.count).toBe(0);
  });
  it('every picture the lands ask for exists', async () => {
    const { readFileSync } = await import('node:fs'), src = ['black', 'lindra'].flatMap((l) => ['mission.py', 'index.js'].map((f) => readFileSync(new URL(`../../src/sim/lands/${l}/${f}`, import.meta.url), 'utf8'))).join();
    const asked = [...src.matchAll(/\bdeed\("show", "(\w+)"/g), ...src.matchAll(/acts\.show\(w, \['(\w+)'/g)].map((m) => m[1]).filter((k) => k !== 'w'); expect(asked.length).toBeGreaterThan(12);
    for (const k of asked) if (!['waterHint', 'greenSmoke', 'ending'].includes(k)) expect(SCENES[k], k).toBeTruthy();
  });
  for (const way of ['g', 'b', 'n']) it(`ending ${way}: a picture of its own, finite, within the budget, over after some seconds`, () => {
    const w = world(), { view } = w; view.event({ type: 'ending', god: 0, ending: way });
    let most = 0; for (let i = 0; i < 150; i++) { w.frame(0.04); sound(view.stats); most = Math.max(most, view.stats.calls); }
    expect(view.stats.tale.scenes.end.way).toBe(way); expect(alive(w)).toBeGreaterThan(5); expect(most).toBeLessThanOrEqual(8); expect(view.stats.veils.count > 0).toBe(way !== 'n');
    later(w, ENDING_S); expect(view.stats.tale.scenes.end).toBe(null);
  });
});

describe('demo', () => {
  for (const key of Object.keys(DEMOS)) it(`${key} shows something`, () => {
    const w = world({ tier: 'low' }), b = createBorders(w.ctx, {}); w.views.push(b); w.ctx.hand.visible = true; w.ctx.world.views = w.views;
    const { wait } = demo(w.sim, key, { alignment: -1000, world: w.ctx.world }); w.go(wait);
    // Dust, drops and petals alone are drawn by the shared particles
    if (key === 'stone' || key === 'wall' || key === 'vent' || key === 'washed' || key === 'scene.ladder' || key === 'scene.buttercup' || key === 'scene.townEmpty' || key === 'scene.landed') expect(alive(w)).toBeGreaterThan(20); else expect(w.view.stats.calls + b.stats.calls).toBeGreaterThan(0);
    sound(w.view.stats);
  });
});
