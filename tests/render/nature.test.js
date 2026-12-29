import { beforeEach, describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { Interpolator } from '../../src/render/interpolate.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { PRESETS } from '../../src/render/quality.js';
import { triangles } from '../../src/render/nature/sketch.js';
import { KINDS, SPECIES, VARIANTS, treeModel } from '../../src/render/nature/trees.js';
import { ROCKS, rockModel } from '../../src/render/nature/rocks.js';
import { PILE_STEPS, RESOURCES, pileModel, pileSize } from '../../src/render/nature/piles.js';
import * as ground from '../../src/render/nature/ground.js';
import { HOOKS, foliage, natureDepth, solid } from '../../src/render/nature/material.js';
import { createParticles, PARTICLE_SHADER } from '../../src/render/particles.js';
import { createFish, fishModel } from '../../src/render/nature/fish.js';
import { CameraRig } from '../../src/game/CameraRig.js';
import { createNature } from '../../src/render/views/nature.js';
import { createTrail } from '../../src/render/views/trail.js';

const geo = (m) => m.parts[0].geometry;
function bounds(g, evil) {
  const b = new T.Box3(), v = new T.Vector3(), e = new T.Vector3(), { position: p, aEvil } = g.attributes;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (evil) v.add(e.fromBufferAttribute(aEvil, i)); b.expandByPoint(v); }
  return { min: b.min, size: b.getSize(new T.Vector3()) };
}
function sound(g) {
  for (const k in g.attributes) expect(g.attributes[k].array.every(Number.isFinite), k).toBe(true);
  expect(Math.max(...g.index.array)).toBeLessThan(g.attributes.position.count);
  // Length 0 would give black pixels
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) > 0.01) throw new Error(`normal ${i}`);
  for (const k of ['position', 'normal', 'uv', 'color', 'aEvil', 'aEvilCol', 'aKind']) expect(g.attributes[k], k).toBeTruthy();
}

describe('models', () => {
  const HEIGHT = { oak: [7, 9], pine: [9, 11], olive: [4, 5], cypress: [9, 12], spruce: [9, 11], spruceSnow: [9, 11], birch: [7.5, 9.5], cherry: [6, 7.6], willow: [7, 8.6], char: [7, 9], acacia: [5.8, 7.1], baobab: [10, 11.7] };
  for (const s of KINDS) for (let v = 0; v < VARIANTS; v++) it(`${s} ${v}: size, budget and an evil silhouette`, () => {
    const near = geo(treeModel(s, v)), good = bounds(near), evil = bounds(near, true);
    sound(near);
    expect(good.size.y + good.min.y).toBeGreaterThan(HEIGHT[s][0]); expect(good.size.y + good.min.y).toBeLessThan(HEIGHT[s][1] + 0.4);
    expect(evil.size.y).toBeLessThan(good.size.y * 0.9);
    const d = Math.max(...['x', 'y', 'z'].map((k) => Math.abs(evil.size[k] / good.size[k] - 1)));
    expect(d).toBeGreaterThan(0.12);
    expect(triangles(near)).toBeLessThan(780);
    // The simple form has the same outline
    // Spread of the visible leaves: centres of the cards plus the twig on each
    const spread = (g, k) => {
      const { position: p, aKind } = g.attributes, mid = [], own = [], mean = (q) => q.reduce((x, y) => x + y, 0) / q.length;
      for (let i = 0; i < p.count; i++) if (aKind.getY(i)) { const q = [0, 1, 2, 3].map((j) => p[`get${k}`](i + j)), m = mean(q); mid.push(m); own.push(mean(q.map((x) => (x - m) ** 2))); i += 3; }
      const m = mean(mid); return Math.sqrt(mean(mid.map((x) => (x - m) ** 2)) + 0.2 * mean(own));
    };
    for (const [detail, most] of [['far', 220], ['plain', 130]]) {
      const far = geo(treeModel(s, v, detail));
      sound(far); expect(triangles(far)).toBeLessThan(most);
      for (const k of ['X', 'Y', 'Z']) expect(Math.abs(spread(far, k) / spread(near, k) - 1), k).toBeLessThan(0.21);
      expect(Math.abs(bounds(far).size.y / good.size.y - 1)).toBeLessThan(0.11);
      // … and the same brightness; leaves are the corners with a share of the tint
      const light = (g) => { let sum = 0, n = 0; const { color: c, aKind: k } = g.attributes; for (let i = 0; i < c.count; i++) if (k.getY(i)) { sum += c.getX(i) + c.getY(i) + c.getZ(i); n++; } return sum / n; };
      expect(Math.abs(light(far) / light(near) - 1)).toBeLessThan(0.08);
    }
    // Beards of moss: cards of size 0 that hang from the claws when evil
    const { position: p, aEvil: e, aKind: k } = near.attributes; let beards = 0;
    for (let i = 0; i + 3 < p.count; i++) if (!k.getY(i) && [1, 2, 3].every((j) => !k.getY(i + j) && p.getX(i) === p.getX(i + j) && p.getY(i) === p.getY(i + j)) && Math.abs(e.getY(i) - e.getY(i + 2)) > 0.1) { beards++; i += 3; }
    expect(beards).toBeGreaterThan(4);
  });

  it('rocks lie half in the ground, tilted and dark when evil', () => {
    for (let v = 0; v < ROCKS; v++) {
      const g = geo(rockModel(v)); sound(g);
      const good = bounds(g), evil = bounds(g, true), { color: c, aEvilCol: e } = g.attributes, mean = (a) => { let sum = 0; for (let i = 0; i < a.count; i++) sum += a.getX(i) + a.getY(i) + a.getZ(i); return sum / a.count; };
      for (const b of [good, evil]) expect(b.min.y).toBeLessThan(-0.25);
      expect(mean(e) / mean(c)).toBeLessThan(0.5);
      expect(good.size.x).toBeGreaterThan(1.2); expect(good.size.x).toBeLessThan(3.4);
      expect(triangles(g)).toBeLessThan(300);
    }
  });

  it('piles grow with the amount', () => {
    for (const res of RESOURCES) {
      let last = 0;
      for (const amount of [10, 100, 220, 600, 1100, 3000, 5000]) {
        const { step, scale } = pileSize(amount), g = geo(pileModel(res, step)), b = bounds(g), w = Math.max(b.size.x, b.size.z) * scale;
        expect(w, `${res} ${amount}`).toBeGreaterThan(last); last = w;
      }
      for (let s = 0; s < PILE_STEPS; s++) { const g = geo(pileModel(res, s)); sound(g); expect(triangles(g)).toBeLessThan(2600); expect(bounds(g).min.y).toBeGreaterThan(-0.2); }
    }
    expect(pileSize(0).scale).toBeGreaterThan(0); expect(pileSize(99999).scale).toBeLessThan(2);
  });

  it('small things are sound and cheap', () => {
    const max = { grassModel: 12, flowerModel: 16, bushModel: 120, pebbleModel: 60, thistleModel: 12, frostModel: 40, butterflyModel: 20 };
    for (const k in max) { const g = geo(ground[k]()); sound(g); expect(triangles(g), k).toBeLessThanOrEqual(max[k]); }
  });
});

describe('shaders', () => {
  const lib = T.ShaderLib;
  it('every place where code is added exists in three', () => {
    for (const h of [...HOOKS.vertex, '#include <begin_vertex>']) { expect(lib.physical.vertexShader).toContain(h); expect(lib.depth.vertexShader).toContain(h); }
    for (const h of HOOKS.fragment) expect(lib.physical.fragmentShader).toContain(h);
    for (const src of Object.values(PARTICLE_SHADER)) for (const [, name] of src.matchAll(/#include <(\w+)>/g)) expect(T.ShaderChunk[name], name).toBeTruthy();
    expect(T.ShaderChunk.normal_fragment_begin).toContain('float faceDirection');
    expect(T.ShaderChunk.roughnessmap_fragment).toContain('float roughnessFactor');
    expect(T.ShaderChunk.color_pars_vertex).toContain('vColor');
  });
  it('materials patch the shader completely and once', () => {
    const cases = [[foliage(), lib.physical], [solid({ both: true }), lib.physical], [solid({ flap: true, both: true }), lib.physical], [natureDepth(foliage()), lib.depth]];
    for (const [m, l] of cases) {
      const s = { uniforms: {}, vertexShader: l.vertexShader, fragmentShader: l.fragmentShader };
      m.onBeforeCompile(s, null);
      for (const src of [s.vertexShader, s.fragmentShader]) for (const [a, b] of ['{}', '()']) expect(src.split(a).length).toBe(src.split(b).length);
      expect(s.vertexShader.split('natBlow =').length).toBe(2);
      expect(s.vertexShader.indexOf('vAlign = ')).toBeLessThan(s.vertexShader.indexOf('vec2 natPlace'));
      for (const u of ['uTime', 'uSway', 'uFocus', 'uAlign']) expect(s.uniforms[u], u).toBeTruthy();
      if (l === lib.physical) { expect(s.fragmentShader).toContain('vGlow * vec3'); expect(s.fragmentShader).toContain('roughnessFactor *='); }
    }
    expect(foliage().customProgramCacheKey()).not.toBe(solid().customProgramCacheKey());
  });
});

function world(tier = 'medium') {
  const sim = new Sim({ land: 'empty' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500), align = new AlignMap();
  align.update(sim, 0, true);
  camera.position.set(256, 60, 330); camera.lookAt(256, 5, 256); camera.updateMatrixWorld();
  const ctx = { scene, camera, renderer: null, quality: { ...PRESETS[tier] }, sim, world: {}, align, hand: { x: 256, y: 10, z: 256, pose: 'open', holding: 0, visible: false } };
  const interp = new Interpolator(sim);
  let time = 0;
  const w = {
    ctx, sim, scene, views: [], interp,
    good(a) { sim.gods[0].alignment = a; align.update(sim, 0, true); },
    step() { sim.step(); interp.step(); },
    frame(dt = 0.016) { time += dt; const f = { dt, time, alpha: 1, sim, pos: (id) => (id && id === ctx.hand.holding ? { ...ctx.hand } : interp.pos(id, 1)) }; for (const v of w.views) v.update(f); },
    drawn() { let calls = 0, tris = 0; scene.traverse((o) => { if (o.isInstancedMesh && o.count && !o.castShadow) { calls++; tris += triangles(o.geometry) * o.count; } else if (o.isPoints && o.visible) calls++; }); return { calls, tris }; },
  };
  return w;
}
const tree = (sim, x, z, o) => sim.add({ kind: 'tree', x: x * 1000, z: z * 1000, rot: 100, species: 'oak', size: 1000, ...o });

describe('nature view', () => {
  let w, view;
  beforeEach(() => { w = world(); view = createNature(w.ctx); w.views.push(view); });
  const count = () => [...view.stats.pools.values()].reduce((s, p) => s + p.count, 0);

  it('writes resting things once and again after changes only', () => {
    const { sim } = w, a = tree(sim, 250, 250);
    tree(sim, 260, 250, { species: 'pine' }); sim.add({ kind: 'rock', x: 255000, z: 260000, rot: 0, size: 900, ore: 100 }); const p = sim.add({ kind: 'pile', x: 251000, z: 262000, res: 'wood', amount: 300 });
    w.frame(); expect(count()).toBe(4);
    const n = view.stats.builds;
    for (let i = 0; i < 10; i++) { w.step(); w.frame(); }
    expect(view.stats.builds).toBe(n);
    p.amount = 900; w.step(); w.frame(); expect(view.stats.moving).toBe(1);
    for (let i = 0; i < 400; i++) w.frame();
    expect(view.stats.moving).toBe(0); expect(count()).toBe(4);
    sim.remove(a); w.step(); w.frame(); expect(count()).toBe(3);
    const m = view.stats.builds; w.frame(); w.frame(); expect(view.stats.builds).toBe(m);
  });

  it('moves held and flying things every frame without touching the rest', () => {
    const { sim, ctx } = w, a = tree(sim, 250, 250); tree(sim, 252, 256, { rot: 9 });
    w.frame();
    a.heldBy = 0; a.y = 12000; ctx.hand.holding = a.id; w.step(); w.frame();
    const n = view.stats.builds, at = () => { const m = new T.Matrix4(), out = []; for (const p of view.stats.pools.values()) for (let i = p.resting ?? 0; i < p.count; i++) { m.fromArray(p.meshes[0].instanceMatrix.array, i * 16); out.push(new T.Vector3().setFromMatrixPosition(m)); } return out; };
    const one = at()[0]; ctx.hand.x += 5; w.frame(); const two = at()[0];
    expect(at()).toHaveLength(1); expect(two.x - one.x).toBeGreaterThan(2); expect(view.stats.builds).toBe(n);
    ctx.hand.holding = 0; delete a.heldBy; Object.assign(a, { fly: 1, vx: 900, vy: 100, vz: 0 });
    for (let i = 0; i < 20; i++) w.frame();
    expect(view.stats.builds).toBe(n); expect(at()[0].toArray().every(Number.isFinite)).toBe(true);
    for (const k of ['fly', 'y', 'vx', 'vy', 'vz']) delete a[k];
    a.uprooted = 1; w.step(); for (let i = 0; i < 400; i++) w.frame();
    expect(view.stats.moving).toBe(0); expect(count()).toBe(2);
  });

  it('grows new trees and tips over felled ones', () => {
    const { sim } = w; w.frame();
    const a = tree(sim, 250, 250); w.step(); w.frame(); expect(view.stats.moving).toBe(1);
    for (let i = 0; i < 300; i++) w.frame(); expect(view.stats.moving).toBe(0);
    sim.remove(a); view.event({ type: 'treeFelled', id: a.id, x: a.x, z: a.z }); w.step(); w.frame();
    expect(view.stats.falling).toBe(1); expect(count()).toBe(1);
    for (let i = 0; i < 400; i++) w.frame();
    expect(view.stats.falling).toBe(0); expect(count()).toBe(0);
  });

  it('answers events and streams with particles', () => {
    const { ctx, sim } = w, dots = ctx.world.particles; w.frame();
    for (const [type, speed] of [['impact', 2500], ['splash', 2000], ['setDown', 0], ['treeFelled', 0]]) { dots.clear(); view.event({ type, id: 0, x: 256000, z: 256000, speed }); expect(dots.count, type).toBeGreaterThan(3); w.frame(); }
    view.event({ type: 'unknown' });
    dots.clear(); const p = sim.add({ kind: 'pile', x: 250000, z: 250000, res: 'food', amount: 400 }); sim.gods[0].hand = { x: 0, z: 0, holds: 0, res: 'food', amount: 10, scoop: p.id, pouring: 0 };
    for (let i = 0; i < 10; i++) w.frame(); expect(dots.count).toBeGreaterThan(5);
    dots.clear(); Object.assign(sim.gods[0].hand, { scoop: 0, pouring: 1 }); for (let i = 0; i < 10; i++) w.frame(); expect(dots.count).toBeGreaterThan(5);
  });

  it('keeps the budget with a full land, good and evil', () => {
    const { sim } = w; let i = 0;
    for (let r = 0; r < 1200; r++) { const t = r * 2.4, d = Math.sqrt(r / 1200) * 150; tree(sim, 256 + Math.cos(t) * d, 256 + Math.sin(t) * d, { species: SPECIES[r % 4], rot: r }); }
    for (let r = 0; r < 90; r++) sim.add({ kind: 'rock', x: 180000 + r * 1500, z: 240000, rot: r, size: 800, ore: 0 });
    for (const res of RESOURCES) for (const amount of [100, 800, 4000]) sim.add({ kind: 'pile', x: 256000 + i++ * 3000, z: 250000, res, amount });
    w.views.push(createTrail(w.ctx));
    for (const a of [1000, -1000, 0]) {
      w.good(a); w.frame();
      const { calls, tris } = w.drawn();
      expect(calls).toBeLessThanOrEqual(35); expect(tris).toBeLessThan(400000);
    }
  });

  it('decorates by alignment, never on water, steep ground or roads', () => {
    const { ctx, sim } = w, at = (type) => view.stats.scatter.pools[type].used, settle = () => { for (let i = 0; i < 60; i++) w.frame(); }, [GRASS, FLOWER, , , THORN] = [0, 1, 2, 3, 4];
    w.good(1000); w.frame(); const flowers = at(FLOWER);
    expect(at(GRASS)).toBeGreaterThan(1500); expect(flowers).toBeGreaterThan(80); expect(at(THORN)).toBe(0);
    const m = new T.Matrix4(), v = new T.Vector3(), p = view.stats.scatter.pools[GRASS];
    for (let i = 0; i < p.count; i += 7) { v.setFromMatrixPosition(m.fromArray(p.meshes[0].instanceMatrix.array, i * 16)); const X = Math.round(v.x * 1000), Z = Math.round(v.z * 1000); expect(sim.terrain.heightAt(X, Z)).toBeGreaterThan(800); expect(sim.terrain.slopeAt(X, Z)).toBeLessThan(520); }
    w.good(0); settle(); expect(at(FLOWER)).toBeLessThan(flowers * 0.6); expect(at(FLOWER)).toBeGreaterThan(0); expect(at(THORN)).toBe(0);
    w.good(-1000); settle(); expect(at(FLOWER)).toBe(0); expect(at(THORN)).toBeGreaterThan(40);
    ctx.world.groundMask = { size: 512, data: new Uint8Array(512 * 512 * 4).fill(255) }; settle(); expect(at(GRASS)).toBe(0);
  });

  it('changed ground: only fields concerned grow anew, few per frame, trees go up and down alone', () => {
    const { sim } = w, { scatter } = view.stats, { work } = scatter, a = tree(sim, 250, 250), b = tree(sim, 300, 260);
    w.good(1000); w.frame();
    const total = scatter.seen.length, did = () => ({ ...work }), H = sim.terrain.heights;
    expect(total).toBeGreaterThan(40); expect(work.grown).toBe(total);
    // Same heights: compared, nothing done
    let was = did(); sim.terrain.version++;
    for (let i = 0; i < 30; i++) { const c = work.checked; w.frame(); expect(work.checked - c).toBeLessThanOrEqual(40); }
    expect(work).toEqual({ checked: was.checked + total, grown: was.grown, written: was.written });
    // A hill of 12 × 12 m
    const y = (r) => { for (const p of view.stats.pools.values()) for (let i = 0; i < p.count; i++) { const m = p.meshes[0].instanceMatrix.array; if (Math.abs(m[i * 16 + 12] - r.x / 1000) < 0.01) return m[i * 16 + 13]; } return NaN; }, ya = y(a), yb = y(b), { builds } = view.stats;
    was = did(); for (let j = 122; j <= 128; j++) for (let i = 122; i <= 128; i++) H[j * 257 + i] += 2000;
    sim.terrain.version++;
    let grown = 0; const used = scatter.pools[0].used;
    for (let i = 0; i < 30; i++) { const c = did(); w.frame(); const n = work.grown - c.grown; expect(n).toBeLessThanOrEqual(2); expect(work.written - c.written).toBeLessThanOrEqual(5); grown += n; if (!i) expect(scatter.pools[0].used).toBeGreaterThan(used * 0.9); }
    expect(grown).toBeGreaterThan(0); expect(grown).toBeLessThanOrEqual(9);
    expect(y(a) - ya).toBeCloseTo(2, 3); expect(y(b)).toBe(yb); expect(view.stats.lifts).toBe(1); expect(view.stats.builds).toBe(builds);
    // Every plant stands on the ground as it is now
    const p = scatter.pools[0], m = p.meshes[0].instanceMatrix.array; let seen = 0;
    for (let i = 0; i < p.count; i++) if (m[i * 16 + 5]) { seen++; expect(Math.abs(m[i * 16 + 13] - sim.terrain.heightAt(Math.round(m[i * 16 + 12] * 1000), Math.round(m[i * 16 + 14] * 1000)) / 1000 + 0.03)).toBeLessThan(0.01); }
    expect(seen).toBe(p.used);
    // A road over one field
    was = did(); const mask = w.ctx.world.groundMask = { size: 512, data: new Uint8Array(512 * 512 * 4), version: 1 }; for (let i = 0; i < 120; i++) w.frame();
    was = did(); for (let i = 244; i < 252; i++) mask.data[(250 * 512 + i) * 4] = 255; mask.version++; for (let i = 0; i < 30; i++) w.frame();
    expect(work.grown - was.grown).toBe(1);
  });

  it('moving on writes only new fields and leaves few gaps', () => {
    const { ctx: { camera } } = w, { scatter } = view.stats, { work } = scatter;
    w.frame();
    for (let i = 0; i < 300; i++) { const c = { ...work }; camera.position.x += 0.3; camera.updateMatrixWorld(); w.frame(); expect(work.written - c.written).toBeLessThanOrEqual(5); expect(work.grown - c.grown).toBeLessThanOrEqual(2); }
    for (let i = 0; i < 100; i++) w.frame();
    for (const p of scatter.pools) { expect(p.count - p.used).toBeLessThanOrEqual(60 + p.count * 0.05); expect(p.gaps.reduce((n, [, l]) => n + l, 0)).toBe(p.count - p.used); }
    const c = { ...work }; w.frame(); expect(work).toEqual(c); expect(scatter.seen.every((d) => !!d.blocks === d.view)).toBe(true); expect(scatter.seen.filter((d) => d.view).length).toBeGreaterThan(20);
  });

  it('starts again after loading and cleans up', () => {
    tree(w.sim, 250, 250); w.frame(); view.rebuild(); w.frame(); expect(count()).toBe(1); expect(view.stats.moving).toBe(0);
    view.dispose(); expect(w.scene.children).toHaveLength(0);
  });
});

describe('only what is in the picture', () => {
  const settleDown = (w, n = 60) => { for (let i = 0; i < n; i++) w.frame(); };
  const city = (tier, dist, turn = 0) => {
    const w = world(tier), { ctx } = w; ctx.sim = w.sim = new Sim({ land: 'city' }); w.interp = new Interpolator(ctx.sim);
    const rig = new CameraRig(ctx.camera, () => ctx.sim.terrain); rig.lookAt(252, 298, { instant: true, dist }); rig.yaw = turn; rig.update(0); ctx.camera.updateMatrixWorld(); ctx.align.update(ctx.sim, 0, true);
    const view = createNature(ctx); w.views.push(view);
    for (let i = 0; i < 60; i++) view.update({ dt: 0.016, time: i * 0.016, alpha: 1, sim: ctx.sim, pos: () => null });
    return { w, view, ...w.drawn() };
  };

  it('stays far below the old numbers in the great city', () => {
    // Without leaving anything out: low 147k, medium 243k, high 411k at most
    for (const [tier, most] of [['low', 75000], ['medium', 165000], ['high', 265000]]) for (const dist of [26, 45, 90, 200]) for (const turn of [0, 2, 4]) {
      const { tris, view } = city(tier, dist, turn);
      expect(tris, `${tier} ${dist} ${turn}`).toBeLessThan(most); expect(tris).toBeGreaterThan(5000);
      const near = [...view.stats.pools].filter(([k]) => /^(oak|pine|olive|cypress)\d/.test(k)).reduce((n, [, p]) => n + p.count, 0);
      expect(near).toBeLessThanOrEqual({ low: 30, medium: 160, high: 420 }[tier]);
      view.dispose();
    }
  }, 60000);

  it('leaves out nothing that can be seen, and finds everything again after a turn', () => {
    const w = world(), { sim, ctx: { camera } } = w, view = createNature(w.ctx), all = [];
    w.views.push(view);
    for (let i = 0; i < 400; i++) { const t = i * 2.4, d = 8 + i * 0.45; all.push(tree(sim, 256 + Math.cos(t) * d, 256 + Math.sin(t) * d, { species: SPECIES[i % 4], rot: i })); }
    const frustum = new T.Frustum(), ball = new T.Sphere(), m = new T.Matrix4();
    for (let k = 0; k < 40; k++) {
      camera.position.set(256 + Math.cos(k) * 40, 30, 256 + Math.sin(k) * 40); camera.lookAt(256 + Math.cos(k * 1.7) * 90, 5, 256 + Math.sin(k * 1.7) * 90);
      w.frame(); camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const drawn = new Set(); for (const p of view.stats.pools.values()) for (let i = 0; i < p.count; i++) { const a = p.meshes[0].instanceMatrix.array; drawn.add(`${Math.round(a[i * 16 + 12] * 10)}|${Math.round(a[i * 16 + 14] * 10)}`); }
      for (const e of all) { ball.center.set(e.x / 1000, sim.terrain.heightAt(e.x, e.z) / 1000 + 4, e.z / 1000); ball.radius = 4; if (frustum.intersectsSphere(ball)) expect(drawn.has(`${Math.round(e.x / 100)}|${Math.round(e.z / 100)}`), `${k}`).toBe(true); }
      expect(drawn.size).toBeLessThan(330);
    }
  });

  it('shadows have their own list, by the view of the light', () => {
    const w = world(), { sim, scene } = w, light = new T.DirectionalLight(), cam = light.shadow.camera;
    light.castShadow = true; light.position.set(150, 60, 256); light.target.position.set(100, 0, 256); Object.assign(cam, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 200 }); cam.updateProjectionMatrix(); scene.add(light);
    const view = createNature(w.ctx); w.views.push(view);
    tree(sim, 256, 256); tree(sim, 100, 256); tree(sim, 400, 100); w.frame();
    const x = (map) => [...map.values()].flatMap((p) => Array.from({ length: p.count }, (_, i) => Math.round(p.meshes[0].instanceMatrix.array[i * 16 + 12])));
    expect(x(view.stats.pools)).toEqual([256]); expect(x(view.stats.casts)).toEqual([100]);
    const [{ meshes: [seen] }] = view.stats.pools.values(), [{ meshes: [cast] }] = view.stats.casts.values();
    expect(seen.castShadow).toBe(false); expect(cast.castShadow).toBe(true);
    cast.onBeforeRender(); expect(cast.count).toBe(0); cast.onAfterRender(); expect(cast.count).toBe(1);
    const low = world('low'), other = createNature(low.ctx); tree(low.sim, 256, 256); low.views.push(other); low.frame(); expect(other.stats.casts.size).toBe(0);
  });

  it('trees change softly between the two forms, on pixels that complete each other', () => {
    const w = world('low'), { sim, ctx: { camera } } = w, view = createNature(w.ctx); w.views.push(view);
    for (let i = 0; i < 90; i++) tree(sim, 230 + (i % 10) * 6, 200 + Math.floor(i / 10) * 9);
    const look = () => { const out = new Map(); for (const p of view.stats.pools.values()) for (let i = 0; i < p.count; i++) { const a = p.meshes[0].instanceMatrix.array, k = `${Math.round(a[i * 16 + 12])}|${Math.round(a[i * 16 + 14])}`; out.set(k, [...(out.get(k) ?? []), p.swap[i] % 4]); } return out; }; // above 4: what the moor makes of the tree
    settleDown(w, 5); expect(view.stats.changing).toBe(0); expect([...look().values()].flat().every((s) => s === 0)).toBe(true);
    let soft = 0, before = null;
    for (let f = 0; f < 120; f++) {
      if (f < 60) { camera.position.z -= 0.6; camera.updateMatrixWorld(); }
      w.frame();
      const now = look();
      for (const [k, s] of now) {
        if (s.length === 1) { expect(s[0] === 0 || s[0] === 1).toBe(true); continue; }
        soft++; expect(s).toHaveLength(2); const [a, b] = s.sort((x, y) => x - y);
        expect(a).toBeGreaterThan(0); expect(a).toBeLessThan(1); expect(b - 1).toBeCloseTo(a, 5); // shares add up to the whole picture
        const old = before?.get(k); if (old?.length === 2) expect(Math.abs(Math.min(...old) - a)).toBeLessThan(0.05);
      }
      before = now;
    }
    expect(soft).toBeGreaterThan(50); expect(view.stats.changing).toBe(0);
  });
});

describe('fishing for gods', () => {
  it('a fish jumps now and then off the beach, once trees were thrown in', () => {
    const g = geo(fishModel()); sound(g); expect(triangles(g)).toBeLessThan(400);
    const sim = new Sim({ land: 'beach' }), scene = new T.Scene(), root = new T.Group(), splashes = [], ctx = { sim, scene, align: { at: () => 1 } }, fish = createFish(ctx, root, (x, z, v) => splashes.push([x, z, v])), run = (s) => { for (let t = 0; t < s; t += 0.05) fish.update({ dt: 0.05 }); };
    const before = JSON.stringify(sim.gods[0]);
    run(300); expect(fish.stats.jumps).toBe(0); expect(root.children).toHaveLength(0); expect(JSON.stringify(sim.gods[0])).toBe(before);
    sim.gods[0].flags = { fish: 1 };
    run(12); expect(fish.stats.jumps).toBe(1); expect(splashes).toHaveLength(2);
    const [a, b] = splashes; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(2);
    run(1200); expect(fish.stats.jumps).toBeGreaterThan(8); expect(fish.stats.jumps).toBeLessThan(28);
    for (const [x, z] of splashes) { expect(sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000))).toBeLessThan(-300); expect(Math.hypot(x - 253, z - 382)).toBeLessThan(65); }
    // The highest point is well above the water
    let top = 0; const n = fish.stats.jumps; while (fish.stats.jumps === n || fish.stats.jumping) { fish.update({ dt: 0.05 }); if (fish.stats.jumping) top = Math.max(top, root.children[0].instanceMatrix.array[13]); }
    expect(top).toBeGreaterThan(1.4); expect(root.children[0].count).toBe(0);
    ctx.sim = new Sim({ land: 'cove' }); ctx.sim.gods[0].flags = { fish: 1 }; const m = fish.stats.jumps; run(400); expect(fish.stats.jumps).toBe(m);
    fish.dispose(); expect(root.children).toHaveLength(0);
  });
});

describe('trail', () => {
  it('grows flowers or frost behind the hand and lets them fade', () => {
    for (const [a, kind, other] of [[1000, 'flowers', 'frost'], [-1000, 'frost', 'flowers']]) {
      const w = world(), { ctx } = w; ctx.world.particles = createParticles(ctx);
      const view = createTrail(ctx); w.views.push(view); w.good(a);
      ctx.hand.visible = true; ctx.hand.y = ctx.sim.terrain.heightAt(256000, 256000) / 1000 + 2;
      for (let i = 0; i < 60; i++) { ctx.hand.x += 0.2; w.frame(); }
      expect(view.stats[kind]).toBeGreaterThan(5); expect(view.stats[other]).toBe(0);
      if (a < 0) expect(ctx.world.particles.count).toBeGreaterThan(0);
      ctx.hand.visible = false; for (let i = 0; i < 200; i++) w.frame(0.1);
      expect(view.stats[kind]).toBe(0); expect(view.stats.marks).toHaveLength(0);
      expect(view.stats.butterflies > 0).toBe(a > 0);
      view.dispose();
    }
  });
});

it('the trail follows the place where the hand is drawn; bushes stand in thickets by the trees', () => {
  const w = world(), { ctx, sim } = w, trail = createTrail(ctx), nature = createNature(ctx); w.views.push(trail, nature); w.good(1000);
  Object.assign(ctx.hand, { visible: true, y: 80, at: { x: 250, y: sim.terrain.heightAt(250000, 250000) / 1000 + 2, z: 250 } });
  for (let i = 0; i < 40; i++) { ctx.hand.at.x += 0.2; w.frame(); }
  expect(trail.stats.marks.length).toBeGreaterThan(5);
  expect(nature.stats.scatter.pools[2].count).toBe(0); // no trees, no bushes
  for (let i = 0; i < 120; i++) tree(sim, 215 + (i % 12) * 5, 225 + Math.floor(i / 12) * 5);
  nature.rebuild(); w.frame();
  const { pools: { 2: bushes } } = nature.stats.scatter, m = new T.Matrix4(), v = new T.Vector3(), size = new T.Vector3();
  expect(bushes.count).toBeGreaterThan(0);
  for (let i = 0; i < bushes.count; i++) { m.fromArray(bushes.meshes[0].instanceMatrix.array, i * 16); v.setFromMatrixPosition(m); size.setFromMatrixScale(m); expect(sim.near(Math.round(v.x * 1000), Math.round(v.z * 1000), 13000, 'tree').length).toBeGreaterThan(0); expect(size.y).toBeLessThan(size.x * 0.6); }
});

describe('particles', () => {
  it('stay within the pool, fall, die', () => {
    const w = world('low'), p = createParticles(w.ctx);
    p.emit({ x: 256, y: 20, z: 256, count: 5000, life: 1 }); expect(p.count).toBe(500);
    p.update({ dt: 0.1 }); expect([...p.points.geometry.attributes.position.array.slice(0, 1500)].every(Number.isFinite)).toBe(true);
    for (let i = 0; i < 20; i++) p.update({ dt: 0.1 }); expect(p.count).toBe(0); expect(p.points.visible).toBe(false);
  });
  it('one leaps at once beside the third tree, in the water and higher than the others', () => {
    const sim = new Sim({ land: 'beach' }), root = new T.Group(), splashes = [], fish = createFish({ sim, align: { at: () => 1 } }, root, (x, z) => splashes.push([x, z]));
    let top = 0; fish.leap(253, 440); for (let i = 0; i < 80; i++) { fish.update({ dt: 0.05 }); if (fish.stats.jumping && root.children[0].count) top = Math.max(top, root.children[0].instanceMatrix.array[13]); }
    expect([fish.stats.jumps, fish.stats.jumping, splashes.length]).toEqual([1, false, 2]); expect(top).toBeGreaterThan(2.4);
    for (const [x, z] of splashes) { expect(sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000))).toBeLessThan(-300); expect(Math.hypot(x - 253, z - 440)).toBeLessThan(9); }
    // Nobody jumps on dry land
    fish.leap(252, 298); expect(fish.stats.jumps).toBe(1);
    fish.dispose();
  });
});
