import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { FIRE } from '../../src/sim/data/miracles.js';
import { woodOf } from '../../src/sim/data/nature.js';
import { place } from '../../src/sim/editor/edit.js';
import { registerWorld } from '../../src/sim/editor/land.js';
import { startWorld } from '../../src/sim/editor/starts.js';
import { readWorld, writeWorld } from '../../src/sim/editor/world.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { DAY } from '../../src/sim/fixed.js';
import { LANDS, LAND_ORDER } from '../../src/sim/lands/index.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { PRESETS } from '../../src/render/quality.js';
import { STYLES, greenAt, kindOf, lookOf } from '../../src/render/nature/looks.js';
import { triangles } from '../../src/render/nature/sketch.js';
import { KINDS, SPECIES } from '../../src/render/nature/trees.js';
import { BED, BOULDER, REED, SHRUB, bedModel, boulderModel, layWild, reedModel, shrubModel } from '../../src/render/nature/wild.js';
import { createNature } from '../../src/render/views/nature.js';
import { createSky } from '../../src/render/views/sky.js';
import { createTerrain } from '../../src/render/views/terrain.js';
import { createWater } from '../../src/render/views/water.js';

const sims = {}, simOf = (land) => (sims[land] ??= new Sim({ land }));
function world(land, tier = 'low', sim = simOf(land)) {
  const camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500), align = new AlignMap(), scene = new T.Scene();
  camera.position.set(256, 170, 470); camera.lookAt(256, 0, 250); camera.updateMatrixWorld(); align.update(sim, 0, true);
  const ctx = { scene, camera, renderer: null, quality: { ...PRESETS[tier] }, sim, world: {}, align, hand: { x: 0, y: 0, z: 0, holding: 0 } };
  let time = 0;
  return { ctx, frame: (view, dt = 0.016) => view.update({ dt, time: (time += dt), alpha: 1, sim: ctx.sim, pos: () => null }) };
}
const kindsOf = (land) => { const sim = simOf(land), look = lookOf(sim.def), n = {}; for (const e of sim.all('tree')) { const k = kindOf(sim, look, e, (e.id * 0.618) % 1); n[k] = (n[k] ?? 0) + 1; } return n; };

describe('looks', () => {
  it('every land of the campaign has its own, all entries are sound', () => {
    expect(new Set(LAND_ORDER.map((id) => LANDS[id].look.style)).size).toBe(7); // both parts of the Fjell are alike
    for (const [name, style] of Object.entries(STYLES)) {
      const l = lookOf({ look: { style: name } }), known = (list) => list.forEach(([k]) => expect(KINDS, `${name} ${k}`).toContain(k));
      for (const k of Object.keys(style)) expect(STYLES.meadow, k).toHaveProperty(k);
      for (const s of SPECIES) { known(l.trees[s]); expect(l.trees[s].at(-1)[1]).toBeCloseTo(1, 9); for (const p of l.places) known(p.trees[s]); }
      for (const k of [l.shore, l.snow, l.fall]) if (k) expect(KINDS).toContain(k);
      expect(l.petals).toHaveLength(6); expect(l.sea).toHaveLength(3); expect(l.wild).toHaveLength(4); for (const k of ['meadow', 'joy', 'sand', 'stone']) expect(l[k]).toHaveLength(2);
      // The moor is olive and brown, never blue
      expect(l.moor, name).toHaveLength(4); for (const c of l.moor) expect(c.b, name).toBeLessThan(Math.min(c.r, 0.9 * Math.max(c.r, c.g)));
    }
    const def = LANDS.beach; expect(lookOf(def)).toBe(lookOf(def)); expect(lookOf({}).trees.oak).toEqual([['oak', 1]]);
    expect(lookOf({ look: { style: 'cove', lush: 3 } }).lush).toBe(3); expect(() => lookOf({ look: { style: 'mars' } })).toThrow(/mars/);
  });

  it('Lindra is green at home and by the water, dry and green in turn elsewhere', () => {
    const l = lookOf(LANDS.lindra), [x, z] = l.greenAt, all = [];
    expect(greenAt(l, x, z, 9)).toBe(1); expect(greenAt(l, 300, 200, 1.5)).toBeGreaterThan(0.85); expect(greenAt(lookOf(LANDS.fjell), x, z, 1)).toBe(0);
    for (let i = 60; i < 450; i += 10) for (let j = 60; j < 330; j += 10) all.push(greenAt(l, i, j, 9));
    const share = all.reduce((a, b) => a + b, 0) / all.length; expect(share).toBeGreaterThan(0.2); expect(share).toBeLessThan(0.6);
  });

  it('an editor savanna has green banks and dry uplands, regardless of the people in town', () => {
    const { world: island, grids } = startWorld('island');
    let world = { ...island, style: 'savanna' };
    for (const [i, species] of ['acacia', 'baobab', 'pine', 'olive'].entries()) world = place(world, { kind: 'tree', x: 220000 + i * 12000, z: 295000, species }).world;
    const copy = readWorld(writeWorld(world, grids)), sim = new Sim({ land: registerWorld(copy.world, copy.grids), seed: world.seed });
    const trees = [...sim.all('tree')], look = lookOf(sim.def);
    expect(sim.gods[0].people).toBe('lindra');
    expect(greenAt(look, 220, 295, 2)).toBeGreaterThan(0.85);
    expect(greenAt(look, 220, 295, 6)).toBeLessThan(0.4);
    expect(trees.map((e) => kindOf(sim, look, e, 0.5))).toEqual(['acacia', 'baobab', 'baobab', 'acacia']);
    for (const e of trees.slice(0, 2)) {
      expect(kindOf(sim, lookOf(LANDS.fjell), e, 0.5)).toBe(e.species);
      expect(woodOf(e)).toBe(woodOf(trees[2]));
      expect(FIRE.catches[e.species]).toBeGreaterThan(0);
    }
    const saved = loadGame(saveGame(sim));
    sim.run(20); saved.run(20);
    expect(saved.hash()).toBe(sim.hash());
  });

  it('trees fit the land and the place', () => {
    const share = (land, ...k) => { const n = kindsOf(land); return k.reduce((s, x) => s + (n[x] ?? 0), 0) / Object.values(n).reduce((a, b) => a + b, 0); };
    expect(share('beach', 'pine', 'olive')).toBeGreaterThan(0.8); expect(share('blossom', 'cherry')).toBeGreaterThan(0.35); expect(share('lake', 'willow', 'cypress')).toBeGreaterThan(0.5);
    expect(share('black', 'char')).toBeGreaterThan(0.5); expect(share('lindra', 'cypress', 'olive')).toBeGreaterThan(0.5);
    for (const land of ['fjell', 'highfjell']) { expect(share(land, 'spruce', 'spruceSnow', 'birch')).toBe(1); expect(share(land, 'birch')).toBeGreaterThan(0.05); }
    const sim = simOf('fjell'), look = lookOf(sim.def), { snow } = sim.def.terrain;
    for (const e of sim.all('tree')) { const h = sim.terrain.heightAt(e.x, e.z), k = kindOf(sim, look, e, 0.5); expect(k === 'spruceSnow').toBe(h > snow); }
  });

  it('builds only the kinds a land uses', () => {
    for (const land of ['fjell', 'blossom', 'black']) {
      const { ctx, frame } = world(land), view = createNature(ctx); frame(view);
      const built = [...view.stats.pools.keys()].map((k) => k.replace(/far$|\d$/, '')), n = kindsOf(land);
      for (const k of built) if (KINDS.includes(k)) expect(Object.keys(n), land).toContain(k);
      expect(built.some((k) => KINDS.includes(k))).toBe(true);
      view.dispose();
    }
  });

  it('a new land brings its own things', () => {
    const { ctx, frame } = world('fjell'), view = createNature(ctx); frame(view); const [a] = view.stats.wild.things;
    ctx.sim = simOf('blossom'); ctx.align.update(ctx.sim, 0, true); view.rebuild(); frame(view);
    expect(view.stats.look).toBe(lookOf(LANDS.blossom)); expect(view.stats.wild.things[0]).not.toEqual(a);
    expect([...view.stats.pools].filter(([k, p]) => /spruce|birch/.test(k) && p.count)).toEqual([]);
    view.dispose(); expect(ctx.scene.children).toHaveLength(0);
  });
});

describe('wild things', () => {
  it('models are sound, cheap and change their form', () => {
    for (const make of [bedModel, shrubModel, boulderModel, reedModel]) {
      const g = make().parts[0].geometry, a = g.attributes;
      expect(triangles(g)).toBeLessThanOrEqual(120);
      for (const k in a) expect(a[k].array.every(Number.isFinite), k).toBe(true);
      expect(Math.max(...a.aEvil.array.map(Math.abs))).toBeGreaterThan(0.1);
      // Neither black nor without a normal
      for (let i = 0; i < a.color.count; i++) { expect(a.color.getX(i) + a.color.getY(i)).toBeGreaterThan(0.01); expect(Math.hypot(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i))).toBeCloseTo(1, 2); }
    }
  });

  it('stand in their places, the same every time, reeds at every shore', () => {
    const tall = Math.max(...reedModel().parts[0].geometry.attributes.position.array.filter((_, i) => i % 3 === 1));
    for (const land of LAND_ORDER) {
      const sim = simOf(land), look = lookOf(sim.def), all = layWild(sim, look, 1), n = [0, 0, 0, 0], snow = sim.def.terrain.snow ?? 36000;
      expect(layWild(sim, look, 1)).toEqual(all);
      for (const w of all) {
        const h = sim.terrain.heightAt(Math.round(w.x * 1000), Math.round(w.z * 1000)); n[w.type]++;
        if (w.type === REED) { expect(h).toBeLessThan(450); expect(h).toBeGreaterThan(-420); expect(h / 1000 - 0.05 + tall * w.s, 'top above the water').toBeGreaterThan(0.2); } else expect(h).toBeGreaterThan(900);
        if (w.type === BED || w.type === SHRUB) expect(h).toBeLessThan(snow);
      }
      expect(n[REED], land).toBeGreaterThan(20); expect(n[BOULDER]).toBeGreaterThan(20); expect(n[BED] + n[SHRUB]).toBeGreaterThan(100);
    }
  });

  it('bloom around the towns of the steep lands as well, with the same number on the whole land', () => {
    for (const [land, beds, shrubs] of [['fjell', 27, 100], ['highfjell', 64, 204]]) {
      const sim = simOf(land), look = lookOf(sim.def), { town } = sim.def.places, all = layWild(sim, look, 1), near = (type) => all.filter((w) => w.type === type && Math.hypot(w.x - town.x / 1000, w.z - town.z / 1000) < 100).length;
      for (const type of [BED, SHRUB]) expect(all.filter((w) => w.type === type).length, land).toBe(look.wild[type]);
      expect(near(BED), land).toBeGreaterThanOrEqual(beds * 0.8); expect(near(SHRUB), land).toBeGreaterThanOrEqual(shrubs * 0.8);
    }
  });

  it('give way to houses and roads, a few checks per frame', () => {
    const sim = new Sim({ land: 'empty' }), { ctx, frame } = world('empty', 'medium', sim), view = createNature(ctx); frame(view);
    const { wild } = view.stats, w = wild.things.find((t) => t.type === BED && !t.off), o = wild.things.find((t) => !t.off && Math.hypot(t.x - w.x, t.z - w.z) > 40 && t.type !== REED);
    sim.add({ kind: 'building', type: 'villa', x: Math.round(w.x * 1000), z: Math.round(w.z * 1000), w: 8000, d: 8000, rot: 0, town: 0 });
    for (let i = 0; i < 40; i++) { const { at } = wild; frame(view); expect(Math.abs(wild.at - at) <= 60 || wild.at <= 60).toBe(true); }
    expect(w.off).toBe(true); expect(o.off).toBe(false);
    const mask = ctx.world.groundMask = { size: 512, data: new Uint8Array(512 * 512 * 4), version: 5 }; mask.data[(Math.floor(o.z) * 512 + Math.floor(o.x)) * 4] = 255;
    for (let i = 0; i < 40; i++) frame(view);
    expect(o.off).toBe(true); view.dispose();
  });
});

describe('ground, sea, air, petals', () => {
  it('ground and sea take the colours, haze lies over the morning only', () => {
    const { ctx, frame } = world('lake'), sky = createSky(ctx), land = createTerrain(ctx), sea = createWater(ctx), all = () => { for (const v of [sky, land, sea]) frame(v); }, { sim } = ctx, was = sim.tick;
    let ground = null, water = null; const shader = { uniforms: {}, ...T.ShaderLib.standard }; shader.uniforms = {};
    ctx.scene.traverse((o) => { const m = o.material; if (m?.uniforms?.uSea) water = m.uniforms; else if (m?.isMeshStandardMaterial && !ground) { m.onBeforeCompile(shader); ground = shader.uniforms; } });
    ctx.align.data.fill(255); sim.tick = Math.round(DAY * 0.05); all();
    const look = lookOf(sim.def), { fog } = ctx.scene, early = fog.far;
    expect(ground.uMeadow.value).toBe(look.meadow); expect(water.uSea.value).toBe(look.sea); expect(water.uHaze.value).toBeGreaterThan(0.5);
    sim.tick = Math.round(DAY * 0.5); all(); expect(water.uHaze.value).toBe(0); expect(fog.far).toBeGreaterThan(early * 1.2);
    ctx.sim = simOf('black'); for (const v of [sky, land, sea]) v.rebuild(); all();
    expect(ground.uMeadow.value).toBe(lookOf(ctx.sim.def).meadow); expect(water.uSea.value).toBe(lookOf(ctx.sim.def).sea);
    sim.tick = was; for (const v of [sky, land, sea]) v.dispose();
  });

  it('petals fall from cherry trees nearby, not in evil land', () => {
    const { ctx, frame } = world('blossom', 'medium'), { sim, camera } = ctx, view = createNature(ctx), e = [...sim.all('tree')].find((t) => kindOf(sim, lookOf(sim.def), t, 0.5) === 'cherry');
    camera.position.set(e.x / 1000, 30, e.z / 1000 + 40); camera.lookAt(e.x / 1000, 5, e.z / 1000); camera.updateMatrixWorld();
    ctx.align.at = () => 1; for (let i = 0; i < 120; i++) frame(view, 0.05);
    expect(view.stats.shedding).toBeGreaterThan(0); expect(ctx.world.particles.count).toBeGreaterThan(5);
    ctx.world.particles.clear(); ctx.align.at = () => 0.3; for (let i = 0; i < 60; i++) frame(view, 0.05); expect(ctx.world.particles.count).toBe(0);
    view.dispose();
  });
});
