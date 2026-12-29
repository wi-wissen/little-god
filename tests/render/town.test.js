import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as T from 'three';
import { bareAt } from '../../src/render/nature/sward.js';
import { Sim } from '../../src/sim/sim.js';
import { DAY } from '../../src/sim/fixed.js';
import { BUILDINGS, workOf } from '../../src/sim/data/buildings.js';
import { DEEDS } from '../../src/sim/data/creature.js';
import { PEOPLES } from '../../src/sim/data/peoples.js';
import { YEAR } from '../../src/sim/data/people.js';
import { roadCells } from '../../src/sim/nav.js';
import { addBuilding, addPerson, addTown } from '../../src/sim/town.js';
import { Interpolator } from '../../src/render/interpolate.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { PRESETS } from '../../src/render/quality.js';
import { triangles } from '../../src/render/nature/sketch.js';
import { NAMES, createSource, nameOf, source } from '../../src/render/modelSource.js';
import { KEYS, building, crop } from '../../src/render/placeholders/buildings.js';
import { PROPS, prop } from '../../src/render/placeholders/props.js';
import { person } from '../../src/render/placeholders/folk.js';
import { BatchPool, batchable, batchesOf } from '../../src/render/town/batch.js';
import { BATCH_COLOUR, HOOKS, LAYERS, townDepth, townMaterial, withState } from '../../src/render/town/material.js';
import { BAND, FIELD_FAR, farTile, neighbours } from '../../src/render/town/farField.js';
import { BAND as CROSS, DITHER } from '../../src/render/town/crossFade.js';
import { sortPieces } from '../../src/render/town/thinning.js';
import { ANIMS, FOLK_HOOKS, folkDepth, folkMaterial } from '../../src/render/town/folkMaterial.js';
import { FLAME_SHADER } from '../../src/render/town/flames.js';
import { GROUPS, groupOf } from '../../src/render/town/thoughts.js';
import { cornersOf } from '../../src/render/town/corners.js';
import { walkway } from '../../src/render/town/walkway.js';
import { ORBS, ORB_SHADER } from '../../src/render/town/orbs.js';
import { MIRACLE_KEYS } from '../../src/sim/data/miracles.js';
import { createBuildings, sizeOf } from '../../src/render/views/buildings.js';
import { BEAM_SHADER, METAL, createQuests } from '../../src/render/views/quests.js';
import { propsOf, questsOf } from '../../src/sim/systems/goals.js';
import { wallPieces } from '../../src/sim/systems/build.js';
import { FIGURES, feelingOf, actionOf, createPeople, guise } from '../../src/render/views/people.js';
import { createCreatures } from '../../src/render/views/creatures.js';
import { createProps } from '../../src/render/views/props.js';
import { createArmy } from '../../src/render/views/army.js';
import { addPlatoon } from '../../src/sim/systems/army/muster.js';
import { addNamed } from '../../src/sim/systems/people.js';
import { addGod } from '../../src/sim/gods.js';
import { addHerd } from '../../src/sim/systems/animals.js';
import { withAlign } from '../../src/render/kit/index.js';
import { provide } from '../../src/render/models/creature/hero/index.js';

provide('lion', readFileSync('public/creatures/lion.bin')); // the real figure, as in the game

const OWN = createSource({}); // placeholders only
const geo = (m) => m.parts[0].geometry;
function bounds(g, evil) {
  const b = new T.Box3(), v = new T.Vector3(), e = new T.Vector3(), { position: p, aEvil } = g.attributes;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (evil) v.add(e.fromBufferAttribute(aEvil, i)); b.expandByPoint(v); }
  return b;
}
function sound(g) {
  for (const k in g.attributes) expect(g.attributes[k].array.every(Number.isFinite), k).toBe(true);
  expect(g.index.array.reduce((a, b) => Math.max(a, b), 0)).toBeLessThan(g.attributes.position.count);
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) > 0.01) throw new Error(`normal ${i}`);
}

describe('placeholder models', () => {
  it('exist for every building', () => expect([...KEYS].sort()).toEqual(Object.keys(BUILDINGS).sort()));
  for (const type of KEYS) it(`${type}: inside its footprint, sound, with an evil silhouette`, () => {
    const { w, d, h, group } = BUILDINGS[type];
    for (const people of PEOPLES) {
      const m = building(type, people), good = bounds(geo(m)), evil = bounds(geo(m), true);
      sound(geo(m));
      expect(m.size).toEqual([w / 1000, d / 1000, h / 1000]);
      for (const b of [good, evil]) { expect(Math.max(-b.min.x, b.max.x)).toBeLessThan(w / 2000 + 1); expect(Math.max(-b.min.z, b.max.z)).toBeLessThan(d / 2000 + 1); expect(b.min.y).toBeGreaterThan(['wall', 'strongWall', 'gate'].includes(type) ? -5 : -3); }
      expect(good.max.y).toBeGreaterThan(h / 1000 * 0.6 - 0.5); expect(good.max.y).toBeLessThan(h / 1000 + 3);
      expect(triangles(geo(m))).toBeLessThan(group === 'home' ? 1300 : 2500);
      if (['villa', 'house', 'hut'].includes(type)) expect(triangles(geo(m))).toBeLessThan(700);
      const e = geo(m).attributes.aEvil.array; let moved = 0;
      for (let i = 0; i < e.length; i += 3) moved = Math.max(moved, Math.hypot(e[i], e[i + 1], e[i + 2]));
      if (type !== 'field') expect(moved, people).toBeGreaterThan(type === 'highrise' ? 0.1 : 0.3);
      if (h >= 6000) expect(evil.max.y).toBeGreaterThan(good.max.y * 1.08);
      for (const f of m.fires) expect(f.every(Number.isFinite)).toBe(true);
      const { aSurf } = geo(m).attributes; for (let i = 0; i < aSurf.count; i++) if (!LAYERS[aSurf.getX(i)]) throw new Error('surface');
    }
  });
  it('the centre shows the alignment: a high pale flame only when evil', () => {
    const m = building('centre'), only = m.fires.filter((f) => f[4] === -1);
    expect(only.length).toBe(1);
    expect(only[0][3]).toBeGreaterThan(6);
  });
  it('homes light up at night and the evil side keeps the hues, darker and without a tint of blue', () => {
    for (const people of PEOPLES) for (const type of ['villa', 'house', 'hut', 'cottage', 'manor', 'highrise']) {
      const { aSurf, aEvilCol, color } = geo(building(type, people)).attributes;
      let lit = 0; for (let i = 0; i < aSurf.count; i++) { if (aSurf.getY(i) === 1) lit++; if (aEvilCol.getZ(i) > aEvilCol.getX(i) * 1.12 && color.getZ(i) < color.getX(i)) throw new Error(`blue evil colour in ${type}`); }
      expect(lit).toBeGreaterThan(7);
    }
  });
  it('props, grain and people are sound and cheap', () => {
    for (const p of PROPS) { sound(geo(prop(p))); expect(triangles(geo(prop(p)))).toBeLessThan(500); }
    sound(geo(crop())); expect(triangles(geo(crop()))).toBeLessThan(110);
    const near = geo(person('near')), far = geo(person('far'));
    sound(near); sound(far);
    expect(triangles(near)).toBeLessThan(700); expect(triangles(far)).toBeLessThan(130);
    for (const g of [near, far]) {
      const top = bounds(g); let high = 0; // without the loads
      const { aRole, position: p } = g.attributes; for (let i = 0; i < p.count; i++) if (!aRole.getY(i)) high = Math.max(high, p.getY(i));
      expect(high).toBeGreaterThan(1.7); expect(high).toBeLessThan(1.85); expect(top.min.y).toBeGreaterThan(-0.2);
    }
  });
});

describe('source of models', () => {
  const part = () => ({ geometry: new T.BoxGeometry(1, 1, 1), material: new T.MeshStandardMaterial() });
  it('every building has a name in the contract of the models', () => {
    const readme = readFileSync(new URL('../../src/render/models/README.md', import.meta.url), 'utf8');
    for (const k of Object.keys(BUILDINGS)) expect(new RegExp(`[|,·/ ]${nameOf(k)}[ ,.·(|\n]`).test(readme), `${k} → ${nameOf(k)}`).toBe(true);
    for (const k in NAMES) expect(BUILDINGS[k], k).toBeTruthy();
  });
  it('delivered types win, missing and broken ones fall back', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), asked = [];
    const s = createSource({ './models/buildings/index.js': { TYPES: { villa: 1, spike: 1, temple: 1, well: 1 }, building: (type, people, level) => { asked.push([type, people, level]); if (type === 'temple') throw new Error('no'); return { parts: type === 'well' ? [] : [part()], size: [9, 10, 6] }; } } });
    expect(s.building('villa', 'fjell', 0).delivered).toBe(true);
    expect(s.building('pillory').delivered).toBe(true);
    expect(asked).toContainEqual(['villa', 'fjell', 0]); expect(asked).toContainEqual(['spike', 'lindra', 0]);
    for (const k of ['temple', 'well', 'house']) { expect(s.building(k).delivered).toBeFalsy(); expect(s.delivered(k)).toBe(false); }
    expect(s.building('villa', 'fjell', 0)).toBe(s.building('villa', 'fjell', 0));
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
  it('works without any delivered module', () => { const s = createSource({}); expect(s.building('altar').parts.length).toBe(1); expect(s.prop('planks').parts.length).toBe(1); expect(s.person('far').parts.length).toBe(1); });
});

describe('shaders', () => {
  const lib = T.ShaderLib, compile = (m, l) => { const s = { uniforms: {}, vertexShader: l.vertexShader, fragmentShader: l.fragmentShader }; m.onBeforeCompile(s, null); return s; };
  const balanced = (s) => { for (const src of [s.vertexShader, s.fragmentShader]) for (const [a, b] of ['{}', '()']) expect(src.split(a).length).toBe(src.split(b).length); };
  it('every place where code is added exists in three', () => {
    for (const h of HOOKS.vertex) { expect(lib.physical.vertexShader).toContain(h); expect(lib.depth.vertexShader).toContain(h); }
    for (const h of HOOKS.fragment) expect(lib.physical.fragmentShader).toContain(h);
    for (const h of Object.values(FOLK_HOOKS)) expect(lib.physical.vertexShader).toContain(h);
    expect(lib.depth.vertexShader).toContain(FOLK_HOOKS.place);
    const v = lib.physical.vertexShader; expect(v.indexOf(FOLK_HOOKS.normal)).toBeLessThan(v.indexOf('#include <defaultnormal_vertex>')); expect(v.indexOf('#include <color_vertex>')).toBeLessThan(v.indexOf(FOLK_HOOKS.place));
    for (const src of [...Object.values(FLAME_SHADER), ...Object.values(BEAM_SHADER), ...Object.values(ORB_SHADER)]) for (const [, name] of src.matchAll(/#include <(\w+)>/g)) expect(T.ShaderChunk[name], name).toBeTruthy();
    expect(T.ShaderChunk.color_pars_vertex).toContain('vColor');
  });
  it('materials patch the shaders completely', () => {
    for (const [m, l, words] of [[townMaterial({ both: true }), lib.physical, ['vShine =', 'vHurt = ']], [townDepth(), lib.depth, ['aState.x']], [folkMaterial(), lib.physical, ['transformed = folkP', 'folkMove( folkP']], [folkDepth(), lib.depth, ['folkMove( transformed']]]) {
      const s = compile(m, l); balanced(s);
      for (const w of words) expect(s.vertexShader).toContain(w);
    }
    const s = compile(townMaterial({ both: true }), lib.physical);
    for (const w of ['texture( uSurfaces', '+ vShine', 'vHurt.w', 'roughnessFactor *=']) expect(s.fragmentShader).toContain(w);
    for (const a of ANIMS.keys()) expect(a).toBeLessThan(32);
    // Also on top of a delivered material, once
    const m = withAlign(new T.MeshStandardMaterial(), { evil: '#334' }), key = m.customProgramCacheKey();
    withState(m); withState(m);
    expect(compile(m, lib.physical).vertexShader.split('attribute vec2 aState').length).toBe(2);
    expect(m.customProgramCacheKey()).not.toBe(key);
  });
});

function world(tier = 'medium', land = 'empty') {
  const sim = new Sim({ land }), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500), align = new AlignMap();
  align.update(sim, 0, true);
  camera.position.set(256, 40, 300); camera.lookAt(256, 5, 256); camera.updateMatrixWorld();
  const mask = { data: new Uint8Array(512 * 512 * 4), size: 512, version: 0, touch() { this.version++; } }, dust = { n: 0, emit({ count = 8 }) { this.n += count; } };
  const ctx = { scene, camera, renderer: null, quality: { ...PRESETS[tier] }, sim, world: { groundMask: mask, particles: dust }, align, hand: { x: 0, y: 90, z: 0, pose: 'open', holding: 0, visible: false } };
  let interp = new Interpolator(sim), time = 0;
  const w = {
    ctx, sim, scene, mask, dust, views: [],
    town(o = {}) { return addTown(sim, { god: 0, x: 256000, z: 256000, stock: { food: 5000, wood: 5000, ore: 5000 }, ...o }); },
    good(a) { sim.gods[0].alignment = a; align.update(sim, 0, true); },
    step() { sim.step(); interp.step(); for (const e of sim.events) for (const v of w.views) v.event?.(e); },
    seen() { interp = new Interpolator(sim); },
    frame(dt = 0.12) { time += dt; const f = { dt, time, alpha: 1, sim: ctx.sim, pos: (id) => ctx.world.attached?.get(id) ?? interp.pos(id, 1) }; for (const v of w.views) v.update(f); },
    calls() { let n = 0; scene.traverse((o) => { let p = o; while (p && p.visible) p = p.parent; if (p || !(o.isMesh || o.isSprite) || !o.layers.mask) return; if (!o.isInstancedMesh || o.count) n++; }); return n; },
  };
  return w;
}
const sum = (view, test) => [...view.stats.pools].reduce((n, [k, p]) => n + (test(k) ? p.count : 0), 0);

describe('buildings view', () => {
  let w, view, town;
  beforeEach(() => { w = world(); town = w.town(); view = createBuildings(w.ctx); w.views.push(view); });
  const of = (type) => sum(view, (k) => k.startsWith(`${type}|`));

  it('draws what stands, and writes only after changes', () => {
    const v = addBuilding(w.sim, town, 'villa', 230000, 256000);
    w.frame(); expect(of('villa')).toBe(1); expect(of('centre')).toBe(1); expect(of('altar')).toBe(1);
    for (let i = 0; i < 8; i++) w.frame(); const n = view.stats.builds;
    for (let i = 0; i < 10; i++) w.frame();
    expect(view.stats.builds).toBe(n);
    addBuilding(w.sim, town, 'villa', 230000, 270000); w.sim.tick++; w.frame(); w.frame(); expect(of('villa')).toBe(2);
    w.sim.remove(v); w.sim.tick++; w.frame(); expect(of('villa')).toBe(1);
  });
  it('building sites rise with the work, with scaffolding and material', () => {
    const b = addBuilding(w.sim, town, 'tavern', 225000, 256000, 0, { site: { wood: 1000, ore: 0, work: 0 } }), state = () => { const p = [...view.stats.pools].find(([k, q]) => k.startsWith('tavern|') && q.count)[1]; return p.data.aState[0]; }, frame = () => { const [, p] = [...view.stats.pools].find(([k, q]) => k.startsWith('scaffold') && q.count) ?? []; return p ? p.data.aState[0] * p.matrices[5] || 99 : 0; };
    w.frame(); w.frame(); const low = state(), few = frame();
    expect(low).toBeGreaterThan(0); expect(low).toBeLessThan(1); expect(few).toBeGreaterThan(0.5); expect(few).toBeLessThan(3); expect(sum(view, (k) => k === 'planks')).toBeGreaterThan(0);
    b.site.work = Math.round(workOf('tavern') / 2); w.sim.tick++; w.frame(); w.frame();
    expect(state()).toBeGreaterThan(low + 1); expect(frame()).toBeGreaterThan(few + 1);
    delete b.site; w.sim.tick++; w.frame(); w.frame(); expect(state()).toBe(0); expect(frame()).toBe(0);
  });
  it('placeholders: fields fill any size and ripen; storeys pile up under one roof', () => {
    view.dispose(); w.views.length = 0; view = createBuildings(w.ctx, OWN); w.views.push(view);
    const f = addBuilding(w.sim, town, 'field', 256000, 290000, 0, { w: 30000, d: 24000 }), t = addBuilding(w.sim, town, 'highrise', 290000, 256000, 0, { storeys: 5 });
    w.frame(); expect(of('field')).toBe(1); expect(sum(view, (k) => k === 'crop')).toBe(0); expect(sum(view, (k) => k === 'highrise|lindra|0')).toBe(5); expect(sum(view, (k) => k === 'highrise|lindra|roof')).toBe(1);
    f.ripe = 600; t.storeys = 7; w.sim.tick++; w.frame(); w.frame();
    const p = view.stats.pools.get('crop'), n = p.count, tall = p.matrices[5]; expect(n).toBeGreaterThan(100); expect(of('highrise')).toBe(8);
    f.ripe = 1000; w.sim.tick++; w.frame(); w.frame(); expect(p.matrices[5]).toBeGreaterThan(tall);
    f.crop = 100; f.ripe = 300; w.sim.tick++; w.frame(); w.frame(); { const tall = [...Array(p.count).keys()].filter((i) => p.matrices[i * 16 + 5] > 0.5).length; expect(p.count).toBe(n); expect(tall).toBeGreaterThan(0); expect(tall).toBeLessThan(n * 0.4); } // the rest is stubble
    delete f.crop; f.ripe = 0; w.sim.tick++; w.frame(); w.frame(); expect(p.count).toBe(n);
    f.ripe = 700; w.sim.tick++; w.frame(); w.frame(); const c = p.meshes[0].instanceColor.array; expect(c[0]).toBeGreaterThan(c[1]); expect(c[1]).toBeGreaterThan(c[2] * 3); // gold
  });
  it('destroyed buildings fall down in dust and are gone after a while', () => {
    const b = addBuilding(w.sim, town, 'house', 230000, 256000), { id, x, z, d, h, rot, variant } = b;
    w.frame(); w.sim.remove(b); w.dust.n = 0;
    view.event({ type: 'destroyed', id, building: 'house', x, z, w: b.w, d, h, rot, variant });
    expect(w.dust.n).toBeGreaterThan(20);
    w.sim.tick++; w.frame(); expect(of('house')).toBe(1); expect(view.stats.ghosts.length).toBe(1);
    for (let i = 0; i < 100; i++) w.frame(); expect(of('house')).toBe(0); expect(view.stats.ghosts.length).toBe(0);
  });
  it('placeholders: alignment changes the form; fires and garlands follow', () => {
    view.dispose(); w.views.length = 0; view = createBuildings(w.ctx, OWN); w.views.push(view);
    addBuilding(w.sim, town, 'villa', 230000, 256000);
    const form = () => [...view.stats.pools].find(([k]) => k.startsWith('villa|'))[1].align[0];
    w.good(1000); w.frame(); expect(form()).toBe(1); expect(sum(view, (k) => k === 'garland')).toBe(1); const fires = view.stats.flames.count;
    const wait = () => { for (let i = 0; i < 100; i++) w.frame(0.3); }; // they follow slowly
    w.good(0); wait(); expect(form()).toBe(1); expect(sum(view, (k) => k === 'garland')).toBe(0);
    w.good(-1000); wait(); expect(form()).toBe(0); expect(view.stats.flames.count).toBeGreaterThan(fires);
  });
  it('flames stay small: torches below a metre, bowls up to two', () => {
    for (const type of KEYS) for (const [x, y, z, , only = 0] of building(type).fires) { const s = sizeOf({ type }, { x, y, z, only }), bowl = only < 0 || (type === 'altar' && !x) || (type === 'volcano' && y > 10); expect(s, type).toBeGreaterThanOrEqual(bowl ? 1.5 : 0.5); expect(s, type).toBeLessThanOrEqual(bowl ? 2 : 0.8); }
  });
  it('walls fit their pieces; towers close corners and ends, not straight joints; the gate leaves a way', () => {
    const add = (x0, z0, x1, z1) => wallPieces('wall', x0, z0, x1, z1).map((p) => addBuilding(w.sim, town, 'wall', p.x, p.z, p.rot, { w: p.w, d: p.d }));
    const row = add(200000, 200000, 233000, 200000), side = add(233000, 200000, 233000, 226000), at = cornersOf([...row, ...side]);
    expect(at.length).toBe(3); expect(at.some((c) => Math.hypot(c.x - 233, c.z - 200) < 0.5)).toBe(true);
    w.frame(); const p = [...view.stats.pools].find(([k]) => k.startsWith('wall|'))[1], m = p.matrices;
    expect(Math.hypot(m[0], m[2]) * 10).toBeCloseTo(row[0].w / 1000, 2); expect(sum(view, (k) => k.startsWith('corner|'))).toBe(3);
    const { x, z, rot, w: wide } = row[1]; w.sim.remove(row[1]); const gate = addBuilding(w.sim, town, 'gate', x, z, rot, { w: wide });
    expect(cornersOf([row[0], row[2], gate, ...side]).length).toBe(3);
    const pos = geo(building('gate')).attributes.position; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i)) < 1.4 && pos.getY(i) > -0.5 && pos.getY(i) < 3.6) throw new Error('gate is blocked');
  });
  it('roads, paths and footprints reach the mask, again after loading', () => {
    addBuilding(w.sim, town, 'house', 230000, 256000);
    for (let z = 199; z <= 201; z++) for (let x = 90; x <= 110; x++) roadCells(w.sim)[z * 512 + x] = 1; w.sim.cache.nav.roadVersion++;
    for (let i = 0; i < 30; i++) w.frame();
    const at = (x, z, c) => w.mask.data[(z * 512 + x) * 4 + c];
    expect(at(100, 200, 0)).toBeGreaterThan(190); /* soft edge, half a metre outside */ expect(at(100, 202, 0)).toBeGreaterThan(50); expect(at(100, 202, 0)).toBeLessThan(110); expect(at(100, 205, 0)).toBe(0); /* corners get round */ expect(at(110, 201, 0)).toBeLessThan(at(100, 201, 0)); expect(bareAt(w.mask, 230, 256, 0.5)).toBe(true); expect(at(230, 256, 1)).toBe(0); // no grass through the floor, and no earth around it
    // Close to a neighbour no paving reaches its wall; when a house is gone, so is all that lay around it
    const yard = addBuilding(w.sim, town, 'granary', 230000, 285000), back = addBuilding(w.sim, town, 'house', 230000, 296000); w.sim.tick++; for (let i = 0; i < 40; i++) w.frame();
    expect(at(230, 290, 0)).toBeGreaterThan(110); w.sim.remove(back); w.sim.remove(yard); w.sim.tick++; for (let i = 0; i < 40; i++) w.frame();
    for (const z of [285, 290, 296]) expect(at(230, z, 0)).toBe(0); expect(bareAt(w.mask, 230, 285, 0.5)).toBe(false);
    const n = w.mask.version; for (let i = 0; i < 60; i++) w.frame(); expect(w.mask.version).toBe(n);
    w.mask.data.fill(0); view.rebuild(); expect(at(100, 200, 0)).toBeGreaterThan(190); w.frame(); expect(of('house')).toBe(1);
  });
  it('disposes', () => { w.frame(); view.dispose(); expect(w.scene.children.length).toBe(0); });
});

describe('delivered buildings', () => {
  const lib = T.ShaderLib.physical, GIVEN = KEYS.filter((k) => source.delivered(k));
  let w, town, view;
  beforeEach(() => { w = world(); town = w.town(); });
  const open = () => { view = createBuildings(w.ctx); w.views.push(view); w.frame(); }, settle = () => { for (let i = 0; i < 30; i++) { w.sim.tick += i ? 0 : 1; w.frame(); } };
  const of = (start) => sum(view, (k) => k.startsWith(start)), first = (start) => [...view.stats.pools].find(([k, p]) => k.startsWith(start) && p.count)[1];

  it('their materials take the state of a building and fit this version of three', () => {
    const done = new Set();
    for (const k of GIVEN) for (const { material: m } of source.building(k, 'lindra', k === 'highrise' ? 1 : 0).parts) {
      if (done.has(m)) continue; done.add(m); withState(m);
      const s = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader }; m.onBeforeCompile(s, null);
      expect(s.fragmentShader, k).toContain('float soot'); expect(s.vertexShader, k).toContain('transformed.y > aState.x');
      expect(s.fragmentShader.includes('vColor *') || /vColor,/.test(s.fragmentShader), k).toBe(false);
    }
    expect(done.size).toBeGreaterThan(4);
  });
  it('batches: their shader takes alignment and state from the instance, once and in the right order', () => {
    expect(T.ShaderChunk.color_vertex).toMatch(BATCH_COLOUR);
    const scene = new T.Scene(), set = batchesOf(scene);
    for (const k of GIVEN) { const m = source.building(k, 'lindra', k === 'highrise' ? 1 : 0); expect(batchable(m), k).toBe(true); new BatchPool(set, m); }
    expect(set.all.size).toBeLessThan(12);
    for (const b of set.all.values()) for (const [m, l] of [[b.material, lib], [b.customDepthMaterial, T.ShaderLib.depth]]) {
      const s = { uniforms: {}, vertexShader: l.vertexShader, fragmentShader: l.fragmentShader }; m.onBeforeCompile(s, null);
      // Resolve what the preprocessor sees in a batch
      const seen = []; const stack = []; const full = s.vertexShader.replace(/#include <(\w+)>/g, (_, n) => T.ShaderChunk[n]), on = new Set(['USE_BATCHING', 'USE_BATCHING_COLOR', 'USE_COLOR', 'GL_ANGLE_multi_draw']);
      for (const line of full.split('\n')) {
        const t = line.trim(), d = t.match(/^#\s*(ifdef|ifndef|if|elif|else|endif)\b(.*)/);
        if (!d) { if (stack.every((q) => q.now)) seen.push(t); continue; }
        const test = (e) => { const names = [...e.matchAll(/(!\s*)?defined\s*\(\s*(\w+)\s*\)/g)].map((q) => on.has(q[2]) !== !!q[1]); return e.includes('&&') ? names.every(Boolean) : names.some(Boolean); };
        if (d[1] === 'endif') stack.pop(); else if (d[1] === 'else' || d[1] === 'elif') { const q = stack.at(-1); q.now = !q.done && (d[1] === 'else' || test(d[2])); q.done ||= q.now; }
        else { const now = d[1] === 'if' ? test(d[2]) : on.has(d[2].trim()) === (d[1] === 'ifdef'); stack.push({ now, done: now }); }
      }
      const text = seen.join('\n'), count = (w) => text.split(w).length - 1, at = (w) => { const i = text.indexOf(w); expect(i, w).toBeGreaterThan(-1); return i; };
      expect(stack.length).toBe(0);
      // Changes with the distance, in the light pass only
      if (m === b.material) { expect(at('vec4 townData =')).toBeLessThan(at('float townFar =')); expect(at('float townFar =')).toBeLessThan(at('mvPosition = modelViewMatrix')); const field = b.material === source.building('field_tile', 'lindra', 3).parts[0].material; if (field) { expect(s.vertexShader).toContain('#define TOWN_DARK'); expect(at('vDark = aDark;')).toBeLessThan(at('float townFar =')); } }
      else expect(s.vertexShader.startsWith('#define TOWN_DEPTH')).toBe(true);
      expect(count('float uAlign;')).toBe(1); expect(text).not.toContain('uniform float uAlign'); expect(text).not.toContain('attribute vec2 aState'); expect(text).not.toContain('aAlign');
      expect(count('getBatchingColor( getIndirectIndex')).toBe(1); // not multiplied into the colour
      expect(at('vec4 getBatchingColor(')).toBeLessThan(at('void main() {')); expect(at('uAlign = townData.x')).toBeLessThan(at('vAlign = uAlign')); expect(at('aState = townData.yz')).toBeLessThan(at('transformed.y > aState.x'));
      expect(at('mat4 batchingMatrix')).toBeLessThan(at('mvPosition = batchingMatrix'));
    }
    set.dispose(); expect(scene.children.length).toBe(0);
  });
  it('batches: choose by camera and shadow, grow, hide', () => {
    const scene = new T.Scene(), set = batchesOf(scene), p = new BatchPool(set, source.building('villa')), quiet = new BatchPool(set, source.building('hut'), { shadow: false }), cam = new T.PerspectiveCamera(40, 1, 0.5, 500);
    cam.position.set(0, 10, 60); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    for (const q of [p, quiet]) { q.begin(); for (let i = 0; i < 100; i++) q.putMatrix(new T.Matrix4().makeTranslation(i < 3 ? 0 : 5000 + i, 0, -i * 4), 0.25); q.flush(); }
    const b = [...set.all.values()][0], drawn = () => { b.onBeforeRender(null, null, cam); return b._multiDrawCount; }, cast = () => { b.onBeforeShadow(null, b, null, cam); return b._multiDrawCount; };
    expect(drawn()).toBe(6); expect(cast()).toBe(3); expect(b._multiDrawCounts[0]).toBeGreaterThan(100);
    const id = p.parts[0].ids[0], c = new T.Vector4(); b.getColorAt(id, c); expect(c.x).toBe(0.25); expect(b.maxInstanceCount).toBeGreaterThanOrEqual(200);
    p.begin(); p.flush(); expect(drawn()).toBe(3); set.dispose();
  });
  it('small pieces are left out when they are only a few pixels; undersides from above', () => {
    const near = source.building('villa').parts, scene = new T.Scene(), set = batchesOf(scene, 'low'), p = new BatchPool(set, source.building('villa'), { thin: true }), cam = new T.PerspectiveCamera(40, 1.6, 0.5, 2500);
    p.begin(); p.putMatrix(new T.Matrix4()); p.flush(); const all = near.reduce((n, q) => n + q.geometry.attributes.position.count, 0);
    const see = (d, y = 0.6) => { cam.position.set(0, d * y, d); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); let n = 0; for (const b of set.all.values()) { b.onBeforeRender(null, null, cam); for (let i = 0; i < b._multiDrawCount; i++) n += b._multiDrawCounts[i]; } return n; };
    expect(see(8, 0)).toBe(all); const [a, b, c] = [see(15), see(80), see(300)]; expect(a).toBeLessThanOrEqual(all); expect(b).toBeLessThan(a * 0.98); expect(c).toBeLessThan(b * 0.85); expect(c).toBeGreaterThan(all * 0.3);
    for (const { geometry: g, material } of near) {
      const { geometry: s, under, ends } = sortPieces(g, material.side === T.FrontSide), total = (q) => { const r = [0, 0, 0]; for (let i = 0; i < q.attributes.position.array.length; i++) r[i % 3] += q.attributes.position.array[i]; return r; };
      expect(s.attributes.position.count).toBe(g.attributes.position.count); total(g).forEach((x, i) => expect(total(s)[i]).toBeCloseTo(x, 1)); expect(under % 3).toBe(0);
      ends.reduce((last, n) => { expect(n).toBeGreaterThanOrEqual(last); expect(n % 3).toBe(0); return n; }, under); expect(ends.at(-1)).toBeLessThanOrEqual(g.attributes.position.count);
    }
    set.dispose();
  });
  it('houses change to their light version far away, great buildings later; back only when clearly closer', () => {
    addBuilding(w.sim, town, 'villa', 256000, 290000); addBuilding(w.sim, town, 'altar', 256000, 290000); w.good(1000);
    const go = (z) => { w.ctx.camera.position.set(256, 20, 290 + z); w.ctx.camera.updateMatrixWorld(); for (let i = 0; i < 6; i++) w.frame(); }; go(30); open(); go(30);
    // Exactly one of both is there, in all its parts
    const state = (type) => { const near = first(`${type}|`), light = first(`light|${type}|`), on = (p) => [...new Set(p.parts.map(({ batch, ids }) => batch.on[ids[0]]))]; expect(on(near).length).toBe(1); expect(!!on(near)[0]).not.toBe(!!on(light)[0]); return on(light)[0] ? 'light' : 'full'; };
    const seen = () => [state('villa'), state('altar')], builds = view.stats.builds;
    expect(seen()).toEqual(['full', 'full']); go(90); expect(seen()).toEqual(['light', 'full']); go(68); expect(seen()).toEqual(['light', 'full']); go(55); expect(seen()).toEqual(['full', 'full']); go(68); expect(seen()).toEqual(['full', 'full']); go(230); expect(seen()).toEqual(['light', 'light']);
    expect(view.stats.builds).toBe(builds); // nothing is written again
    w.good(-1000); for (let i = 0; i < 200; i++) w.frame(0.1); expect(seen()).toEqual(['light', 'light']); expect(first('light|villa|').align[0]).toBe(0);
    const { parts } = source.far('villa'); expect(parts.length).toBe(1); expect(parts[0].geometry.attributes.position.count / 3).toBeLessThanOrEqual(900);
  });
  it('fields lie on their place in tiles of the given layout; far away they get simple', () => {
    addBuilding(w.sim, town, 'field', 256000, 290000, 512, { w: 30000, d: 18000 }); open();
    const n = source.fieldLayout(30, 18, 1).filter((q) => q.type === 'field_tile').length;
    const see = () => ['field_tile|', 'field_tile_far|', 'field_scarecrow|'].map(of);
    expect(n).toBe(40); expect(see()).toEqual([n, 0, 1]);
    const { matrices: m, count } = first('field_tile|'), a = Math.PI / 4;
    for (let i = 0; i < count; i++) { const x = m[i * 16 + 12] - 256, z = m[i * 16 + 14] - 290; expect(Math.abs(x * Math.cos(a) - z * Math.sin(a))).toBeLessThan(15); expect(Math.abs(x * Math.sin(a) + z * Math.cos(a))).toBeLessThan(9); }
    const go = (z) => { w.ctx.camera.position.set(256, 20, z); for (let i = 0; i < 4; i++) w.frame(); return see(); };
    expect(go(290 + 120)).toEqual([n, 0, 1]); expect(go(290 + 170)).toEqual([n, n, 1]); // both kinds stand there while the shader swaps them
    expect(first('field_tile|').fade[0]).toBe(FIELD_FAR.medium.crop); expect(first('field_tile_far|').fade[0]).toBe(-FIELD_FAR.medium.crop); expect(first('field_scarecrow|').fade[0]).toBe(FIELD_FAR.medium.scarecrow);
    expect(go(290 + 215)).toEqual([0, n, 1]); expect(go(290 + 300)).toEqual([0, n, 0]);
    expect(go(290 + 257)).toEqual([0, n, 0]); expect(go(290 + 250)).toEqual([0, n, 1]); expect(go(290 + 257)).toEqual([0, n, 1]); // no flicker at the limit
    expect(go(290 + 30)).toEqual([n, 0, 1]);
    for (const { crop, scarecrow } of Object.values(FIELD_FAR)) expect(scarecrow).toBeGreaterThan(crop);
    expect(FIELD_FAR.low.crop - BAND).toBeGreaterThanOrEqual(110); expect(FIELD_FAR.medium.crop - BAND).toBeGreaterThanOrEqual(150);
  });
  it('anchors every rotated tile and the scarecrow to their own height, also after the ground changes', () => {
    const land = w.sim.terrain;
    const hill = (rise) => { for (let i = 0; i < land.heights.length; i++) land.heights[i] = 9000 + rise * ((i % 257) - 128); land.version++; };
    hill(320);
    addBuilding(w.sim, town, 'field', 256000, 290000, 512, { w: 20000, d: 14000 }); open();
    const check = () => {
      for (const key of ['field_tile|', 'field_scarecrow|']) {
        const { matrices: m, count } = first(key);
        expect(count).toBe(key === 'field_tile|' ? 20 : 1);
        for (let i = 12; i < count * 16; i += 16) expect(m[i + 1]).toBeCloseTo(land.heightAt(Math.round(m[i] * 1000), Math.round(m[i + 2] * 1000)) / 1000, 2);
      }
    };
    check(); hill(-200); for (let i = 0; i < 10; i++) w.frame(0.1); check();
  });
  it('adjoining fields share the soil at the join and soften only around their combined outline', () => {
    addBuilding(w.sim, town, 'field', 256000, 290000, 0, { w: 24000, d: 12000 });
    addBuilding(w.sim, town, 'field', 262000, 304000, 0, { w: 12000, d: 16000 });
    open(); settle();
    const soil = (x, z) => w.mask.data[(z * 512 + x) * 4 + 1];
    for (let z = 290; z <= 306; z++) expect(soil(262, z)).toBe(255);
    expect(soil(249, 304)).toBe(0);
    for (const [x, z] of [[244, 284], [267, 284], [244, 295], [256, 311], [267, 311]]) expect(soil(x, z)).toBeGreaterThan(140);
    expect(soil(249, 295)).toBeLessThan(255);
    expect(soil(249, 295)).toBeGreaterThan(soil(249, 296));
    expect(soil(249, 296)).toBeGreaterThan(0);
  });
  it('every tile that the shader still shows is there, at any distance', () => {
    addBuilding(w.sim, town, 'field', 256000, 290000, 300, { w: 40000, d: 30000 }); open();
    const { crop } = FIELD_FAR[w.ctx.quality.tier], places = [...view.stats.pools].filter(([k]) => k.startsWith('field_tile|')).flatMap(([, p]) => Array.from({ length: p.count }, (_, i) => [...p.matrices.slice(i * 16 + 12, i * 16 + 15)])), all = places.length;
    let both = 0;
    for (let z = 100; z < 260; z += 7) {
      w.ctx.camera.position.set(256, 20, 290 + z); for (let i = 0; i < 4; i++) w.frame();
      const far = places.map((p) => Math.hypot(p[0] - 256, p[1] - 20, p[2] - 290 - z)), near = of('field_tile|'), wide = of('field_tile_far|');
      if (Math.min(...far) < crop) expect(near, `near, ${z} m`).toBe(all);
      if (Math.max(...far) > crop - 28) expect(wide, `far, ${z} m`).toBe(all);
      if (near && wide) both++;
    }
    expect(both).toBeGreaterThan(3); expect(both).toBeLessThan(16);
  });
  it('harvested tiles keep shallow furrows with no alternating colours along a row, near and far', () => {
    for (const tile of [source.building('field_tile', 'lindra', 0), farTile(0)]) {
      const { position, color, uv } = tile.parts[0].geometry.attributes, rows = new Map();
      for (let i = 0; i < position.count; i++) {
        const z = uv.getY(i) < -5.5 ? position.getZ(i) : uv.getY(i);
        const row = Math.round(z * 1000), point = [position.getY(i), color.getX(i), color.getY(i), color.getZ(i)];
        if (rows.has(row)) expect(point).toEqual(rows.get(row));
        rows.set(row, point);
      }
      const heights = [...rows.values()].map(([h]) => h), relief = Math.max(...heights) - Math.min(...heights);
      expect(relief).toBeGreaterThan(0.04); expect(relief).toBeLessThan(0.1);
    }
  });
  it('a plough leaves a sharp lip between a gentle back and a steep cut', () => {
    const { position, normal, uv } = source.building('field_tile', 'lindra', 0).parts[0].geometry.attributes;
    const faces = new Map(), crest = Math.max(...Array.from({ length: position.count }, (_, i) => position.getY(i)));
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) !== crest) continue;
      const across = uv.getY(i), slopes = faces.get(across) ?? new Set();
      slopes.add(normal.getZ(i) / normal.getY(i));
      faces.set(across, slopes);
    }
    const lips = [...faces.values()].filter((slopes) => Math.min(...slopes) < 0 && Math.max(...slopes) > 1);
    expect(lips).toHaveLength(5);
  });
  it('far tiles: visible rows in the colour of the ripeness, sides that run into the ground', () => {
    const lum = (a, i) => a.getX(i) * 0.21 + a.getY(i) * 0.72 + a.getZ(i) * 0.07;
    for (let level = 0; level < 4; level++) for (const open of [0, 1, 6, 15]) {
      const near = source.building('field_tile', 'lindra', level), { parts: [{ geometry: g, material }] } = farTile(level, open), { position: p, color: c, normal: n } = g.attributes; let top = 0, low = 9;
      expect(material).toBe(near.parts[0].material); expect(p.count / 3).toBeLessThanOrEqual(open ? 120 : 40);
      for (const name of ['position', 'normal', 'uv', 'color', 'aEvil', 'aDark', 'aSway']) expect([name, g.attributes[name].itemSize, g.attributes[name].array.constructor, g.attributes[name].count]).toEqual([name, near.parts[0].geometry.attributes[name].itemSize, near.parts[0].geometry.attributes[name].array.constructor, p.count]);
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i) - 0.1 * Math.sin((p.getX(i) * Math.PI) / 2)], out = (open & 1 && x === -2) || (open & 2 && x === 2) || (open & 4 && z < -1.999) || (open & 8 && z > 1.999);
        expect(y < -0.4).toBe(!!out); expect(n.getY(i)).toBeGreaterThan(0.5);
        top = Math.max(top, lum(c, i)); low = Math.min(low, lum(c, i));
      }
      expect(top / low).toBeGreaterThan(1.25);
      for (let i = 0; i < p.count; i += 3) { const v = [0, 1, 2].map((k) => new T.Vector3().fromBufferAttribute(p, i + k)); expect(v[1].sub(v[0]).cross(v[2].sub(v[0])).y).toBeGreaterThan(0); } // seen from above
    }
    const red = (l) => { const { color: c } = farTile(l).parts[0].geometry.attributes; return c.getX(3) / c.getY(3); };
    expect(red(3)).toBeGreaterThan(1.3); expect(red(2)).toBeLessThan(0.6);
  });
  it('the sides of a field, and of what is not yet reaped, are open', () => {
    for (const [a, b] of [[30, 18], [12, 24]]) {
      const list = source.fieldLayout(a, b, 5), next = neighbours(list), n = next.size, xs = new Set(list.filter((q) => q.type === 'field_tile').map((q) => q.x.toFixed(2))).size;
      expect([...next.values()].flat().filter((k) => k < 0).length).toBe(2 * (xs + n / xs));
      for (const [i, four] of next) for (const k of four) if (k >= 0) expect(next.get(k)).toContain(i);
    }
  });
  it('a field ripens in four steps and is reaped tile by tile', () => {
    const f = addBuilding(w.sim, town, 'field', 256000, 290000, 0, { w: 32000, d: 24000 });
    open(); const n = of('field_tile|'), see = () => [0, 1, 2, 3].map((l) => of(`field_tile|lindra|${l}`)), at = (ripe) => { f.ripe = ripe; settle(); return see(); };
    expect(at(0)).toEqual([n, 0, 0, 0]); expect(at(300)).toEqual([0, n, 0, 0]); expect(at(600)).toEqual([0, 0, n, 0]); expect(at(1000)).toEqual([0, 0, 0, n]);
    f.crop = 100; expect(at(500)).toEqual([n - Math.ceil(n / 2), 0, 0, Math.ceil(n / 2)]); delete f.crop; expect(at(0)).toEqual([n, 0, 0, 0]);
    expect(of('crop')).toBe(0);
  });
  it('the form follows the mood slowly, every house at its own pace', () => {
    for (let i = 0; i < 6; i++) addBuilding(w.sim, town, 'villa', 200000 + i * 14000, 230000);
    w.good(1000); open(); const align = () => [...first('villa|').align.slice(0, 6)], wait = (s) => { for (let i = 0; i < s / 0.05; i++) w.frame(0.05); };
    expect(align()).toEqual([1, 1, 1, 1, 1, 1]);
    w.good(-1000); w.frame(0.05); expect(align()[0]).toBe(1); // nothing jumps
    wait(3); const mid = align(); expect(new Set(mid).size).toBe(6); expect(Math.min(...mid)).toBeLessThan(0.95); expect(Math.max(...mid)).toBeGreaterThan(0.05);
    wait(30); expect(align()).toEqual([0, 0, 0, 0, 0, 0]);
    const n = view.stats.builds; wait(2); expect(view.stats.builds).toBe(n);
  });
  it('walls mix their kinds and look outwards, corners keep their size, high walls get a gatehouse', () => {
    const add = (type, z, rot) => [0, 1, 2].map((i) => addBuilding(w.sim, town, i === 1 && z > 256000 ? 'gate' : type, 246000 + i * 10000, z, rot, { variant: i }));
    add('wall', 220000, 0); add('strongWall', 292000, 0); open(); settle();
    for (const k of ['wall|lindra|0', 'wall|lindra|1', 'wall|lindra|2', 'strongWall|lindra|0', 'strongWall|lindra|2', 'gatehouse|lindra']) expect(of(k), k).toBe(1);
    expect(of('corner|')).toBe(4); expect(first('corner|').matrices[5]).toBe(1);
    expect(first('wall|lindra|1').matrices[10]).toBeCloseTo(-1, 1); expect(first('strongWall|lindra|0').matrices[10]).toBeCloseTo(1, 1); // north of the town: turned round
    expect(of('gate|')).toBe(0);
  });
  it('the well carries the name of its town', () => {
    addBuilding(w.sim, town, 'nameWell', 230000, 256000); w.good(1000); open();
    const [sign] = view.stats.plaques.signs.values(), e = sign.mesh.matrix.elements; expect(sign.text).not.toContain('town.'); expect(sign.text.length).toBeGreaterThan(2);
    expect(Math.hypot(e[12] - 230, e[14] - 256)).toBeLessThan(2); expect(e[13] - w.sim.terrain.heightAt(230000, 256000) / 1000).toBeCloseTo(source.building('nameWell').plaque.at[1], 2);
    for (const b of w.sim.all('building')) if (b.type === 'nameWell') w.sim.remove(b); settle(); expect(view.stats.plaques.signs.size).toBe(0);
  });
  it('a highrise is one model of so many storeys; the next one rises, no garlands of ours', () => {
    const t = addBuilding(w.sim, town, 'highrise', 290000, 256000, 0, { storeys: 5 });
    addBuilding(w.sim, town, 'villa', 230000, 256000);
    w.good(1000); open(); expect(of('highrise|lindra|5')).toBe(1); expect(of('highrise')).toBe(1); expect(of('garland')).toBe(0);
    t.grow = { wood: 0, ore: 0, work: 1 }; settle(); expect(of('highrise|lindra|6')).toBe(1); const low = first('highrise').data.aState[0]; expect(low).toBeGreaterThan(8);
    delete t.grow; t.storeys = 12; settle(); expect(of('highrise|lindra|12')).toBe(1); expect(first('highrise').matrices[5]).toBeCloseTo(1);
  });
  it('makes what is missing one model per frame, the placeholder stands meanwhile', () => {
    const made = [], late = createSource({ './models/buildings/index.js': { TYPES: { villa: 1, hut: 1, house: 1 }, building: (type, people, level, o) => { if (!o?.far) made.push(type); return building(type, people, level); } } });
    addBuilding(w.sim, town, 'villa', 230000, 256000); view = createBuildings(w.ctx, late); w.views.push(view);
    expect(made).toEqual(['villa']); // while loading
    addBuilding(w.sim, town, 'hut', 230000, 270000); addBuilding(w.sim, town, 'house', 230000, 280000);
    w.sim.tick++; w.frame(); expect(of('hut|lindra|own')).toBe(1); for (let i = 1; i < 6; i++) { const n = made.length; w.frame(); expect(made.length - n).toBeLessThanOrEqual(1); }
    settle(); expect(of('hut')).toBe(1); expect(of('house')).toBe(1); expect(of('hut|lindra|0')).toBe(1); expect(of('house|lindra|0')).toBe(1); expect(made.length).toBe(3);
  });
  it('flames and smoke rise with evil houses', () => {
    addBuilding(w.sim, town, 'manor', 230000, 256000);
    w.good(1000); open(); const places = () => { const f = view.stats.flames, a = f.mesh.geometry.attributes, out = []; for (let i = 0; i < f.count; i++) if (!a.iLook.getZ(i) && a.iFire.getX(i) < 240) out.push(a.iFire.getY(i)); return out; }, r = [...view.stats.recs.values()].find((q) => q.b.type === 'manor');
    const good = places(), chimney = r.chimneys[0].y; w.good(-1000); for (let i = 0; i < 100; i++) w.frame(0.3);
    expect(good.length).toBe(2); expect(Math.max(...places())).toBeGreaterThan(Math.max(...good) + 0.5); expect(r.chimneys[0].y).toBeGreaterThan(chimney + 0.5);
  });
  it('the wheel of the sawmill turns around its axle, the altar shows the miracles of the god, windows light up', () => {
    addBuilding(w.sim, town, 'sawmill', 230000, 256000); open();
    expect(view.stats.turning.length).toBe(1); const { p, s } = view.stats.turning[0], now = () => new T.Matrix4().fromArray(p.matrices), hub = () => s.pivot.clone().applyMatrix4(now());
    const a = now().elements.slice(), h = hub(); w.sim.tick++; w.frame(0.3); expect(now().elements).not.toEqual(a); expect(hub().distanceTo(h)).toBeLessThan(1e-3);
    for (const k of MIRACLE_KEYS) expect(ORBS[k], k).toBeTruthy();
    expect(view.stats.orbs.count).toBe(1); w.sim.gods[0].unlocked.push('heal'); w.sim.tick++; w.frame(); w.frame(); expect(view.stats.orbs.count).toBe(2);
    w.ctx.world.daylight = 0.25; w.frame(); expect(source.nightGlow.value).toBeCloseTo(0.75);
  });
});

describe('delivered people', () => {
  let w, view, town;
  beforeEach(() => { w = world(); town = w.town(); view = createPeople(w.ctx); w.views.push(view); w.ctx.camera.position.set(256, 20, 285); w.ctx.camera.lookAt(256, 5, 256); w.ctx.camera.updateMatrixWorld(); });
  const folk = () => view.stats.crowd, near = (key) => folk().near.get(key);

  it('one crowd by type; hidden, far and dead ones; disciples carry a mark', () => {
    const add = (x, o) => addPerson(w.sim, town, x, 262000, o), grown = (30 * YEAR) / DAY;
    const a = add(250000, { days: grown, sex: 0, disciple: 1, job: 'forester', anim: 'chop' }); add(252000, { days: grown, sex: 1 }); add(254000, { days: 0, sex: 0 }); add(256000, { days: (88 * YEAR) / DAY, sex: 1 });
    w.ctx.camera.position.set(256, 14, 281); w.ctx.camera.lookAt(256, 5, 256); w.ctx.camera.updateMatrixWorld();
    addPerson(w.sim, town, 256000, 205000, { days: grown }); w.sim.add({ kind: 'corpse', town: town.id, x: 258000, z: 262000, rot: 0, sex: 0, until: 1e6 });
    w.seen(); w.frame(); expect(folk().count).toBe(6); expect(folk().distant.count).toBe(1);
    expect(near('man|lindra').count).toBe(2); expect(near('woman|lindra').count).toBe(1); expect(near('child|lindra').count).toBe(1); expect(near('elder|lindra').count).toBe(1);
    expect(view.stats.badges.count).toBe(1); expect(folk().gear.count).toBe(1); // the axe
    for (const p of folk().pools()) for (const k of ['matrix', 'anim', 'from']) expect(p[k].every(Number.isFinite)).toBe(true);
    a.door = [250000, 262000]; w.sim.tick++; w.frame(); w.sim.tick++; w.frame(); expect(folk().count).toBe(5); expect(view.stats.badges.count).toBe(0);
    expect(w.calls()).toBeLessThan(9);
  });
  it('between the full and the simple figure both are drawn, each on the pixels of the other', () => {
    const { far } = folk(), p = addPerson(w.sim, town, 256000, 256000, { days: (30 * YEAR) / DAY, sex: 0 }), y = w.sim.terrain.heightAt(256000, 256000) / 1000, material = source.crowd(new T.Group()).material;
    const at = (d) => { w.ctx.camera.position.set(256, y, 256 + d); w.ctx.camera.lookAt(256, y, 256); w.ctx.camera.updateMatrixWorld(); w.frame(); const n = near('man|lindra')?.count ? Math.floor(near('man|lindra').from[2] / 2) : null, s = folk().distant?.count ? Math.floor(folk().distant.from[2] / 2) : null; return [n, s]; };
    w.seen(); expect(at(far - CROSS - 1)).toEqual([0, null]); let last = 0;
    for (const k of [0.2, 0.5, 0.9]) { const [n, s] = at(far - CROSS * (1 - k)); expect(s).toBe(n + 32); expect(n).toBeGreaterThan(last); expect(n).toBeLessThan(16); last = n; expect(folk().count).toBe(1); }
    expect(at(far + 1)).toEqual([null, 0]);
    const s = { uniforms: {}, vertexShader: T.ShaderLib.physical.vertexShader, fragmentShader: T.ShaderLib.physical.fragmentShader }; material.onBeforeCompile(s, null); expect(s.fragmentShader).not.toContain(DITHER); expect(s.fragmentShader).toContain('folkGrid() >= vFade - 2.0');
    // Only hats and beards that somebody here wears
    const small = folk().distant.mesh.geometry.index.count; expect(small).toBeLessThan(folk().distant.geometry.full.count * 0.6);
    addPerson(w.sim, town, 257000, 256000, { days: (30 * YEAR) / DAY, sex: 1 }); w.sim.tick++; w.seen(); w.frame(); expect(folk().distant.mesh.geometry.index.count).toBeGreaterThanOrEqual(small);
    // People far away cast no shadow
    for (let i = 0; i < 5; i++) addPerson(w.sim, town, 250000 + i * 2000, 150000, { days: (30 * YEAR) / DAY }); w.sim.tick++; w.seen(); w.frame();
    const { mesh } = folk().distant; expect(mesh.count).toBe(7); mesh.onBeforeShadow(); expect(mesh.count).toBe(2); mesh.onAfterShadow(); expect(mesh.count).toBe(7);
    expect(p.kind).toBe('person');
  });
  it('steps follow the way; loads show; held ones hang from the hand', () => {
    const p = addPerson(w.sim, town, 256000, 262000, { days: (30 * YEAR) / DAY, sex: 0, anim: 'carry', carry: { res: 'wood', amount: 5 } });
    w.seen(); w.frame(); const phase = () => near('man|lindra').anim[1];
    for (let i = 0; i < 10; i++) { w.sim.tick++; w.sim.move(p, p.x + 140, p.z); w.seen(); w.frame(0.1); }
    const at = phase(); w.frame(0.1); expect(phase()).toBeCloseTo(at, 5); w.sim.tick++; w.sim.move(p, p.x + 140, p.z); w.seen(); w.frame(0.1); expect(phase()).not.toBeCloseTo(at, 3);
    expect(folk().gear.count).toBe(1);
    const y = near('man|lindra').matrix[13]; p.heldBy = 0; w.sim.tick++; w.frame(); expect(near('man|lindra').matrix[13]).toBeLessThan(y - 1);
  });
  it('every anim and every kind of person has its counterpart', async () => {
    const { ACTIONS } = await import('../../src/render/models/folk.js');
    for (const good of [true, false]) for (const a of ANIMS) for (const act of ['idle', 'flee', 'chat', 'sit', 'play', 'fight', 'shoot', 'march']) expect(ACTIONS[actionOf({ act, step: 1 }, a, good)], `${a} ${act}`).toBeTruthy();
    expect(guise({ job: 'soldier' }, 0, false, 0, 'bow').type).toBe('archer'); expect(guise({ job: 'soldier' }, 0, false, 0, 'sword').type).toBe('swordsman'); expect(guise({ job: 'worshipper', disciple: 1, sex: 1 }, 0, false, 0).type).toBe('priest');
    const tall = (young) => { const g = guise({ sex: 0 }, young, false, 0.5); return g.scale * (g.type === 'child' ? 0.64 : 1); }; let last = 0; for (let y = 1; y >= 0; y -= 0.05) { expect(tall(y)).toBeGreaterThan(last - 0.03); last = tall(y); } // grow up without a jump
  });
  it('disposes', () => { w.frame(); view.rebuild(); w.frame(); view.dispose(); expect(w.scene.children.length).toBe(0); });
});

describe('people view with placeholders', () => {
  let w, view, town;
  beforeEach(() => { w = world(); town = w.town(); view = createPeople(w.ctx, OWN); w.views.push(view); });
  const count = () => view.stats.pools.reduce((s, p) => s + p.count, 0), look = (i, k) => view.stats.pools[0].data.aLook[i * 4 + k];

  it('two draw calls for everybody; the hidden and the far', () => {
    const list = Array.from({ length: 40 }, (_, i) => addPerson(w.sim, town, 250000 + (i % 8) * 1000, 262000 + Math.floor(i / 8) * 1000));
    addPerson(w.sim, town, 256000, 205000); // far, in sight
    w.seen(); w.frame(); expect(count()).toBe(41); expect(view.stats.pools[1].count).toBe(1); expect(w.calls()).toBeLessThanOrEqual(6);
    list[0].door = [250000, 262000]; w.sim.tick++; w.frame(); expect(count()).toBe(41); w.sim.tick++; w.frame(); expect(count()).toBe(40);
    delete list[0].door; w.sim.tick++; w.frame(); expect(count()).toBe(41);
    w.sim.remove(list[1]); w.sim.tick++; w.frame(); expect(count()).toBe(40);
  });
  it('children are smaller, the old stoop, tools, loads and sashes show', () => {
    const size = (i) => view.stats.pools[0].matrices[i * 16 + 5];
    addPerson(w.sim, town, 256000, 262000, { days: (30 * YEAR) / DAY, sex: 0, disciple: 1, job: 'forester', anim: 'chop' }); addPerson(w.sim, town, 257000, 262000, { days: 0, sex: 0 }); addPerson(w.sim, town, 258000, 262000, { days: (88 * YEAR) / DAY, sex: 1, carry: { res: 'wood', amount: 50 } });
    w.seen(); w.frame();
    expect(size(1)).toBeLessThan(size(0) * 0.6); expect(look(1, 1)).toBeLessThan(-0.9); expect(look(2, 1)).toBeGreaterThan(0.9);
    expect(look(0, 2)).toBe(1); expect(look(0, 3)).toBeGreaterThan(0); expect(look(2, 2)).toBe(6); expect(look(2, 3)).toBe(0);
  });
  it('walks with its way, blends between poses, tumbles when thrown', () => {
    const p = addPerson(w.sim, town, 256000, 262000, { anim: 'walk' }), a = () => view.stats.pools[0].data.aAnim;
    w.seen(); w.frame();
    for (let i = 0; i < 10; i++) { w.sim.tick++; w.sim.move(p, p.x + 140, p.z); w.seen(); w.frame(0.1); }
    expect(a()[0] % 32).toBe(ANIMS.indexOf('walk')); const phase = a()[2]; w.frame(0.1); expect(a()[2]).toBe(phase);
    p.anim = 'pray'; w.sim.tick++; w.frame(0.05); expect(a()[0]).toBe(ANIMS.indexOf('pray') + 32 * ANIMS.indexOf('walk')); expect(a()[1]).toBeLessThan(1);
    Object.assign(p, { fly: 1, y: 20000, vx: 500, vy: 300, vz: 0 }); w.sim.tick++; w.seen(); w.frame(0.1); w.frame(0.1);
    expect(a()[0] % 32).toBe(ANIMS.indexOf('tumble')); expect(Math.abs(view.stats.pools[0].matrices[1])).toBeGreaterThan(0.01);
    expect([...view.stats.pools[0].matrices.slice(0, 16)].every(Number.isFinite)).toBe(true);
  });
  it('corpses lie', () => { w.sim.add({ kind: 'corpse', town: town.id, x: 256000, z: 262000, rot: 0, sex: 0, until: 1e6 }); w.seen(); w.frame(); expect(count()).toBe(1); expect(Math.abs(view.stats.pools[0].matrices[5])).toBeLessThan(0.2); });
  it('disposes', () => { w.frame(); view.rebuild(); w.frame(); view.dispose(); expect(w.scene.children.length).toBe(0); });
});

describe('creatures view', () => {
  it('every deed has a picture', () => { for (const d of [...Object.keys(DEEDS), 'held', 'wriggle', 'call', 'call.slow', 'faint']) expect(GROUPS, d).toContain(groupOf(d)); });
  it('follows its creature, reuses the figure after loading and cleans up', () => {
    const w = world('low'), view = createCreatures(w.ctx); w.views.push(view);
    const c = w.sim.add({ kind: 'creature', god: 0, species: 'lion', name: 'x', x: 256000, z: 262000, rot: 1024, grow: 500, born: 0, hp: 1000, align: 500, needs: {}, role: 'free', leash: { target: 0, x: 250000, z: 260000, r: 30000 }, act: 'eat.food', thought: 'eat.food', target: 0, step: 1, until: 0, anim: 'walk', lesson: 0, lessonAt: 0, holds: 0, carry: { res: 'wood', amount: 300 }, path: null });
    w.seen(); w.frame(0.05); w.frame(0.05);
    const r = view.stats.recs.get(c.id), o = r.api.object;
    expect([o.position.x, o.position.z]).toEqual([256, 262]); expect(r.api.action).toBe('walk'); expect(r.blanket.group.visible).toBe(true); expect(r.bubble.visible).toBe(true);
    const rock = w.sim.add({ kind: 'rock', x: 256000, z: 262000, rot: 0, size: 500, ore: 10 });
    Object.assign(c, { anim: 'anything new', holds: rock.id, leash: null, thought: '' }); w.sim.tick++;
    for (let i = 0; i < 12; i++) w.frame(0.05);
    expect(r.api.action).toBe('idle'); expect(r.blanket.group.visible).toBe(false); expect(r.bubble.visible).toBe(false);
    expect(w.ctx.world.attached.get(rock.id).y).toBeGreaterThan(o.position.y + 1);
    // Far away small parts are left out
    const near = w.calls(); w.ctx.camera.position.set(256, 200, 700); w.frame(0.05); expect(w.calls()).toBeLessThan(near / 2);
    view.rebuild(); w.frame(0.05); expect(view.stats.recs.get(c.id).api).toBe(r.api);
    w.sim.remove(c); w.sim.tick++; w.frame(0.05); expect(view.stats.recs.size).toBe(0);
    view.dispose(); expect(w.scene.children.length).toBe(0); expect(w.ctx.world.attached).toBe(null);
  });
});

describe('a rebuilt creature in the view', () => {
  const lion = (w, o = {}) => w.sim.add({ kind: 'creature', god: 0, species: 'lion', name: 'x', x: 256000, z: 262000, rot: 0, grow: 200, born: 0, hp: 1000, align: 500, needs: {}, role: 'free', leash: null, act: '', thought: '', target: 0, step: 0, until: 0, anim: 'idle', lesson: 0, lessonAt: 0, holds: 0, carry: null, path: null, ...o });
  it('grows slowly after the simulation and stretches at a new age', () => {
    const w = world('low'), view = createCreatures(w.ctx); w.views.push(view); const c = lion(w, { grow: 290 }); w.seen(); w.frame(0.05); const r = view.stats.recs.get(c.id); expect(r.shown).toBeCloseTo(0.29);
    c.grow = 330; w.sim.tick++; let before = r.shown, stretched = false; for (let i = 0; i < 120; i++) { if (i % 2 === 0) w.sim.tick++; w.frame(0.05); expect(r.shown - before).toBeLessThan(0.002); expect(r.shown).toBeGreaterThanOrEqual(before); before = r.shown; stretched ||= r.api.action === 'stretch'; }
    expect(r.shown).toBeCloseTo(0.33, 3); expect(stretched).toBe(true); view.dispose();
  });
  it('gets wet in the rain and dries slowly, the simulation stays as it is', () => {
    const w = world('low'), view = createCreatures(w.ctx); w.views.push(view); const c = lion(w), as = JSON.stringify(c); w.seen(); const sky = (value) => Object.defineProperty(w.ctx.sim, 'weather', { value, configurable: true }), run = (n) => { for (let i = 0; i < n; i++) { if (i % 2 === 0) w.sim.tick++; w.frame(0.05); } };
    sky({ kind: 'storm', strength: 1000, wind: { speed: 9000 } }); run(100); const r = view.stats.recs.get(c.id), wet = r.wet; expect(wet).toBeGreaterThan(0.4);
    sky({ kind: 'clear', strength: 0, wind: { speed: 0 } }); run(100); expect(r.wet).toBeLessThan(wet); expect(r.wet).toBeGreaterThan(0.25); expect(JSON.stringify(c)).toBe(as); view.dispose();
  });
});

describe('a duel', () => {
  it('both stand face to face with room between them, without thoughts, and the simulation stays as it is', () => {
    const w = world('low'), view = createCreatures(w.ctx); w.views.push(view);
    const add = (x, grow, species) => w.sim.add({ kind: 'creature', god: 0, species, name: 'x', x, z: 262000, rot: 0, grow, born: 0, hp: 1000, align: 500, needs: {}, role: 'free', leash: null, act: 'duel', thought: 'duel', target: 0, step: 2, until: 0, anim: 'idle', lesson: 0, lessonAt: 0, fight: { foe: 0 } });
    const a = add(256000, 900, 'lion'), b = add(259000, 300, 'cow'); a.fight.foe = b.id; b.fight.foe = a.id; w.seen();
    const before = w.sim.hash(); for (let i = 0; i < 60; i++) { if (i % 3 === 0) w.sim.tick++; w.frame(0.05); } w.sim.tick -= 20; expect(w.sim.hash()).toBe(before);
    const [p, q] = [a, b].map((c) => view.stats.recs.get(c.id)), dx = q.api.object.position.x - p.api.object.position.x;
    expect(dx).toBeCloseTo((p.size + q.size) * 0.4, 1); expect(256 - p.api.object.position.x).toBeLessThan(q.api.object.position.x - 259); // the small one gives way
    for (const [r, x] of [[p, 1], [q, -1]]) { expect(Math.sin(r.yaw) * x).toBeGreaterThan(0.95); expect(r.bubble.visible).toBe(false); }
    expect(w.dust.n).toBeGreaterThan(5); expect(w.dust.n).toBeLessThan(80);
    a.act = b.act = ''; for (let i = 0; i < 60; i++) w.frame(0.05); expect(p.api.object.position.x).toBeCloseTo(256, 1);
    view.dispose();
  });
});

describe('quests view', () => {
  it('draws the boats and one marker per place', () => {
    const w = world('medium', 'beach'), sim = (w.ctx.sim = new Sim({ land: 'beach', options: { story: 1 } })), view = createQuests(w.ctx); w.views.push(view);
    sim.run(5);
    const hash = sim.hash(), boats = propsOf(sim).filter((p) => p.type === 'boat').length, count = (t) => [...view.stats.pools].reduce((n, [k, p]) => n + (p && k.startsWith(t) ? p.count : 0), 0);
    w.frame(); expect(boats).toBeGreaterThan(1); expect([count('boat'), count('oven')]).toEqual([boats, 1]); expect(sim.hash()).toBe(hash);
    const st = sim.sys.goals.rows; for (const id of ['goal', 'q1', 'q1.g', 'q2', 'q2.g']) Object.assign(st[id], { s: 1, n: Array(8).fill(0), at: sim.tick });
    sim.tick += 5; w.frame();
    const list = questsOf(sim), places = new Set(list.filter((q) => q.state === 'active' && q.x !== undefined).flatMap((q) => q.points ?? [q]).map((q) => `${q.x} ${q.z}`)); // the thing itself, and where it belongs
    expect(list.find((q) => q.id === 'q2').points.map((p) => p.id)).toEqual(['slab', 'oven']);
    expect(list.map((q) => q.id)).toEqual(expect.arrayContaining(['goal', 'q1', 'q2']));
    expect(places.size).toBeGreaterThan(2); expect(count('marker')).toBe(places.size); expect(count('scroll')).toBe(0);
    for (const q of list) if (q.kind !== 'aim') expect(METAL[q.kind]).toBeTruthy();
    w.dust.n = 0; view.event({ type: 'questNew', id: 'q1' }); expect(w.dust.n).toBeGreaterThan(5);
    const before = count('marker'); for (const id in st) st[id].s = 2; sim.tick += 5; w.frame(); expect(count('marker')).toBeLessThan(before); // done: no marker
    expect(w.calls()).toBeLessThan(8);
    view.rebuild(); w.frame(); expect(count('boat')).toBe(boats);
    view.dispose(); expect(w.scene.children.length).toBe(0);
  });
});

describe('small things', () => {
  const drawn = (view, k) => [...view.stats.stage.pools].reduce((n, [key, p]) => n + (p && key.startsWith(k) ? p.count : 0), 0), pool = (view, k) => [...view.stats.stage.pools].find(([key, p]) => p?.count && key.startsWith(k))[1];
  it('toys and finds lie on the ground, hang from the hand and roll; goods fill the yards; flags show the task', () => {
    const w = world(), town = w.town({ stock: { food: 9000, wood: 100, ore: 0 } }), view = createProps(w.ctx), at = (e) => { const p = view.stats.stage.pools.get(e.kind === 'toy' ? `toy_${e.toy}|0` : `relic_${e.relic}|${e.stage ?? 0}`); return p.matrices.slice(0, 16); };
    w.views.push(view);
    const ball = w.sim.add({ kind: 'toy', toy: 'ball', god: 0, x: 256000, z: 280000, rot: 0 }), bowl = w.sim.add({ kind: 'relic', relic: 'bowl', x: 250000, z: 280000, rot: 0, home: [0, 0], mass: 80 }), table = w.sim.add({ kind: 'relic', relic: 'table', stage: 2, x: 240000, z: 280000, rot: 0, home: [0, 0], mass: 80 });
    w.sim.add({ kind: 'relic', relic: 'nobody knows this', x: 230000, z: 280000, rot: 0, home: [0, 0], mass: 1 });
    addBuilding(w.sim, town, 'storehouse', 220000, 256000);
    w.sim.add({ kind: 'creature', god: 0, role: 'build', leash: { target: 0, x: 250000, z: 250000, r: 30000 }, x: 1, z: 1 });
    const hash = w.sim.hash(); w.seen(); w.frame(0.05); w.frame(0.05); expect(w.sim.hash()).toBe(hash);
    const y = w.sim.terrain.heightAt(256000, 280000) / 1000, low = (m, type) => { const b = new T.Box3(), v = new T.Vector3(), q = new T.Matrix4().fromArray(m); for (const p of source.prop(type).parts) for (let i = 0; i < p.geometry.attributes.position.count; i++) b.expandByPoint(v.fromBufferAttribute(p.geometry.attributes.position, i).applyMatrix4(q)); return b; };
    expect(low(at(ball), 'toy_ball').min.y).toBeCloseTo(y, 1); expect(low(at(bowl), 'relic_bowl').min.y).toBeCloseTo(w.sim.terrain.heightAt(250000, 280000) / 1000, 1); expect(drawn(view, 'relic_table|2')).toBe(1); expect(drawn(view, 'blocks')).toBe(1);
    expect(table.stage).toBe(2); expect(drawn(view, 'pile_food|2')).toBe(1); expect(drawn(view, 'pile_wood|0')).toBe(1); expect(drawn(view, 'pile_ore')).toBe(0); expect(drawn(view, 'flag_role|2')).toBe(1);
    const still = at(ball); ball.x += 1000; w.seen(); w.frame(0.05); expect(at(ball).slice(0, 12)).not.toEqual(still.slice(0, 12));
    bowl.heldBy = 0; bowl.y = 30000; w.seen(); for (let i = 0; i < 40; i++) w.frame(0.05); const b = low(at(bowl), 'relic_bowl'); expect(b.max.y).toBeGreaterThan(29.8); expect(b.max.y).toBeLessThan(31);
    w.sim.remove(ball); w.frame(0.05); expect(drawn(view, 'toy_')).toBe(0); expect(view.stats.recs.size).toBe(3);
    view.rebuild(); w.frame(0.05); view.dispose(); expect(w.scene.children.length).toBe(0);
  });
  it('sheep and deer graze in the crowd of the design session; lambs are small', () => {
    const w = world(), view = createProps(w.ctx); w.views.push(view);
    const sheep = addHerd(w.sim, 256000, 270000, 'sheep', 6), deer = addHerd(w.sim, 240000, 270000, 'deer', 4); sheep[0].born = w.sim.tick; deer[0].anim = 'run'; deer[1].anim = 'sleep';
    w.seen(); const hash = w.sim.hash(); for (let i = 0; i < 5; i++) w.frame(0.05); expect(w.sim.hash()).toBe(hash);
    expect(view.stats.herd).toBe(sheep.length + deer.length); expect(drawn(view, 'deer|')).toBe(0); expect(w.calls()).toBeLessThan(5);
    w.ctx.camera.position.set(2000, 100, 2000); w.frame(0.05); expect(view.stats.herd).toBe(0);
    for (const type of ['sheep', 'deer']) for (const v of [0, 1]) { const m = prop(type, v); sound(geo(m)); expect(triangles(geo(m))).toBeLessThan(500); expect(bounds(geo(m)).min.y).toBeGreaterThan(-0.05); }
    view.dispose(); expect(w.scene.children.length).toBe(0);
  });
  it('animals at rest come to a good hand and run from an evil one; the simulation stays untouched, and afterwards they stand where it has them', () => {
    const w = world(), view = createProps(w.ctx); w.views.push(view);
    const flock = addHerd(w.sim, 256000, 270000, 'sheep', 6); for (const a of flock) a.anim = 'eat'; w.seen();
    const away = () => flock.map((a) => { const r = view.stats.beasts.get(a.id); return Math.hypot(r.ox, r.oz); }), gap = (a) => { const r = view.stats.beasts.get(a.id); return Math.hypot(r.x - w.ctx.hand.x, r.z - w.ctx.hand.z); };
    const hash = w.sim.hash(), a = flock[0], home = () => Math.hypot(a.x / 1000 - w.ctx.hand.x, a.z / 1000 - w.ctx.hand.z), run = (n = 60) => { for (let i = 0; i < n; i++) w.frame(0.05); };
    run(3); expect(Math.max(...away())).toBe(0);
    Object.assign(w.ctx.hand, { x: a.x / 1000 + 3, y: w.sim.terrain.heightAt(a.x, a.z) / 1000 + 1, z: a.z / 1000, visible: true });
    w.ctx.align.at = () => 1; run(); expect(Math.max(...away())).toBeGreaterThan(0.3); expect(gap(a)).toBeLessThanOrEqual(home());
    w.ctx.align.at = () => 0; run(); expect(Math.max(...away())).toBeGreaterThan(1); expect(gap(a)).toBeGreaterThan(home());
    a.anim = 'sleep'; w.ctx.hand.visible = false; run(160); expect(Math.max(...away())).toBeLessThan(0.01); a.anim = 'eat';
    expect(w.sim.hash()).toBe(hash); view.dispose();
  });
});

describe('army', () => {
  const drawn = (view, k) => [...view.stats.stage.pools].reduce((n, [key, p]) => n + (p && key.startsWith(k) ? p.count : 0), 0);
  let w, town, view;
  beforeEach(() => { w = world(); town = w.town(); view = createArmy(w.ctx); w.views.push(view); });
  it('flags by kind with marks for the level, engines, tents far from home', () => {
    const a = addPlatoon(w.sim, town, 'sword', 12, 256000, 270000, { level: 3 }), b = addPlatoon(w.sim, town, 'bow', 8, 240000, 270000, { level: 7 }), c = addPlatoon(w.sim, town, 'catapult', 10, 270000, 275000);
    w.seen(); w.frame(0.05);
    for (const k of [0, 1, 2]) expect(drawn(view, `banner|lindra|${k}`)).toBe(1);
    expect(view.stats.marks.count).toBe(3 + 2 + 1); expect(drawn(view, 'catapult|')).toBe(1); expect(drawn(view, 'tent|')).toBe(0);
    const engine = [...w.sim.all('engine')][0], state = () => view.stats.stage.pools.get('catapult|lindra|0').data.aState.slice(0, 2); expect([...state()]).toEqual([0, 0]);
    engine.hp = 100; w.frame(0.05); expect(state()[1]).toBeGreaterThan(0.4);
    w.sim.remove(engine); Object.assign(c, { ready: 0, paid: 1, work: 3000 }); w.frame(0.05); expect(state()[0]).toBeGreaterThan(1.5); expect(state()[0]).toBeLessThan(2.5);
    // Camp
    w.sim.tick += 200; for (let i = 0; i < 40; i++) w.frame(0.05); expect(drawn(view, 'tent|')).toBe(0); // at home
    town.x = 100000; a.rot = 2048; a.path = [1, 1]; for (let i = 0; i < 40; i++) w.frame(0.05); a.path = null; w.sim.tick += 200; const hash = w.sim.hash(); for (let i = 0; i < 40; i++) w.frame(0.05);
    expect(drawn(view, 'tent|')).toBeGreaterThan(0); expect(view.stats.flames.count).toBeGreaterThan(0); expect(w.sim.hash()).toBe(hash);
    a.path = [1, 1]; b.path = [1, 1]; c.busy = 1; for (let i = 0; i < 40; i++) w.frame(0.05); expect(drawn(view, 'tent|')).toBe(0);
    view.rebuild(); w.frame(0.05); expect(drawn(view, 'banner|')).toBe(3);
    view.dispose(); expect(w.scene.children.length).toBe(0);
  });
  it('arrows fly from shot to target in an arc, burning ones spark; stones are left to nature', () => {
    const { volley } = view.stats, shot = { type: 'shot', x: 250000, y: 8000, z: 270000, tx: 270000, ty: 6000, tz: 270000 };
    view.event({ ...shot, arm: 'bow', fire: 0 }); view.event({ ...shot, arm: 'bow', fire: 1 }); view.event({ ...shot, arm: 'catapult', fire: 0 });
    expect(volley.list.length).toBe(2); w.dust.n = 0; w.frame(0.2); expect(volley.mesh.count).toBe(2); expect(w.dust.n).toBeGreaterThan(0);
    const m = volley.mesh.instanceMatrix.array; expect(m[12]).toBeGreaterThan(251); expect(m[12]).toBeLessThan(269); expect(m[13]).toBeGreaterThan(8);
    for (let i = 0; i < 6; i++) w.frame(0.2); expect(volley.list.length).toBe(0); expect(volley.mesh.visible).toBe(false);
    for (let i = 0; i < 900; i++) view.event({ ...shot, arm: 'bow' }); expect(volley.list.length).toBeLessThan(400); w.frame(0.05);
  });
  it('the flag of the attacker rises while a town is being taken', () => {
    const flag = () => view.stats.stage.pools.get('captured_flag|lindra|0'); w.sim.sys.army.sieges[town.id] = { god: 0, done: 100000, all: 300, on: 1 };
    w.frame(); const low = flag().matrices[13]; w.sim.sys.army.sieges[town.id].done = 900000; w.frame(); expect(flag().matrices[13]).toBeGreaterThan(low + 5);
    delete w.sim.sys.army.sieges[town.id]; w.frame(); expect(flag().count).toBe(0);
  });
  it('faces follow act and mood; people look at the hand, else at the creature; the dazed see stars', () => {
    expect(feelingOf({ act: 'play' }, 'run')).toBe('laughing'); expect(feelingOf({ act: 'idle', mood: 10 }, 'idle')).toBe('calm'); expect(feelingOf({ act: 'garrison', job: 'soldier' }, 'idle')).toBe('proud'); expect(feelingOf({ act: 'work', mood: 10 }, 'chop')).toBe(undefined);
    const put = [], folk = { put: (...a) => put.push({ ...a[6] }), begin() { put.length = 0; }, end() {}, dispose() {} }, men = createPeople(w.ctx, { crowd: () => ({ folk, grip: 1.45, stride: () => 1, tall: () => 1 }) });
    w.views.push(men); const p = addNamed(w.sim, town.id, 'mira', { x: 256000, z: 262000, age: 11 }), c = w.sim.add({ kind: 'creature', god: 0, species: 'lion', role: 'free', grow: 500, x: 256000, z: 270000, rot: 0 });
    w.seen(); w.frame(); expect(put[0].look[2]).toBeCloseTo(270); expect(put[0].variant).toBe(FIGURES.mira.variant);
    Object.assign(w.ctx.hand, { x: 258, y: 4, z: 262, visible: true }); w.frame(); expect(put[0].look[0]).toBe(258);
    w.ctx.hand.visible = false; w.sim.remove(c); w.frame(); expect(put[0].look).toBe(undefined);
    w.dust.n = 0; for (let i = 0; i < 10; i++) w.frame(0.1); expect(w.dust.n).toBe(0);
    p.dazed = w.sim.tick + 100; p.act = 'down'; for (let i = 0; i < 60; i++) { w.sim.tick++; w.frame(0.05); } expect(w.dust.n).toBeGreaterThan(2); men.dispose();
  });
  it('soldiers fight, shoot and stand on their wall; figures of the story keep their look', () => {
    expect(actionOf({ act: 'fight', anim: 'fight', job: 'soldier' }, 'chop', true)).toBe('fight'); expect(actionOf({ act: 'shoot', anim: 'shoot', job: 'soldier' }, 'wave', true)).toBe('shoot');
    for (const k in FIGURES) { const g = guise({ named: k, sex: 1, job: '' }, 0, false, 0.1); expect(g).toEqual(guise({ named: k, sex: 1, job: '' }, 0, false, 0.9)); expect(g.scale).toBeGreaterThan(0.7); }
    expect(['pim', 'grit', 'ixa', 'hein'].map((named) => guise({ named, sex: 1, job: 'soldier' }, 0, false, 0.5).type)).toEqual(['man', 'woman', 'woman', 'elder']);
    const wall = addBuilding(w.sim, town, 'strongWall', 256000, 270000), p = addPerson(w.sim, town, 256000, 270000, { job: 'soldier', on: 1, wall: wall.id, act: 'garrison', anim: 'stand' }), folk = { put: vi.fn(), begin() {}, end() {}, dispose() {} };
    const men = createPeople(w.ctx, { crowd: () => ({ folk, grip: 1.45, stride: () => 1, tall: () => 1 }) }); w.views.push(men); w.seen(); for (let i = 0; i < 60; i++) w.frame(0.05);
    const [, y, , , , , o] = folk.put.mock.calls.at(-1); expect(o.id).toBe(p.id); expect(y).toBeCloseTo(w.sim.terrain.heightAt(256000, 270000) / 1000 + walkway(wall), 1); men.dispose();
  });
});

describe('a battle', () => {
  it('all views follow two hostile platoons, and the simulation runs the same without them', () => {
    const play = (shown) => {
      const w = world('medium'), { sim } = w, home = w.town(), foe = addTown(sim, { god: addGod(sim, { people: 'fjell' }).id, people: 'fjell', x: 256000, z: 400000, stock: { food: 500, wood: 500, ore: 500 } });
      const a = addPlatoon(sim, home, 'sword', 12, 256000, 310000), b = addPlatoon(sim, home, 'bow', 12, 262000, 312000), c = addPlatoon(sim, home, 'catapult', 10, 250000, 312000), seen = new Set();
      if (shown) { w.views.push(createBuildings(w.ctx), createPeople(w.ctx), createProps(w.ctx), createArmy(w.ctx)); w.frame(); }
      const d = addPlatoon(sim, foe, 'bow', 14, 256000, 326000);
      for (let i = 0; i < 300; i++) { w.step(); for (const e of sim.events) seen.add(e.type); if (shown) { w.frame(0.1); for (const v of w.views) if (v.stats.stage) for (const p of v.stats.stage.pools.values()) if (p) expect(p.matrices.slice(0, p.count * 16).every(Number.isFinite)).toBe(true); } }
      if (shown) for (const v of w.views) v.dispose();
      expect([a, b, c, d].length).toBe(4); if (shown) expect(w.scene.children.length).toBe(0);
      return [sim.hash(), seen];
    };
    const [with_, seen] = play(true), [without] = play(false);
    expect(with_).toBe(without); for (const type of ['shot', 'fell']) expect(seen).toContain(type);
  });
});

describe('a large town', () => {
  it('800 people and 200 buildings: few draw calls, little time, the simulation stays untouched', () => {
    const w = world('high'), town = w.town({ altar: false }), types = KEYS.filter((k) => BUILDINGS[k].w <= 14000 && k !== 'centre');
    for (let i = 0; i < 200; i++) addBuilding(w.sim, town, i % 3 ? ['villa', 'house', 'hut', 'cottage'][i % 4] : types[(i / 3) % types.length | 0], 176000 + (i % 16) * 11000, 180000 + Math.floor(i / 16) * 11000);
    for (let i = 0; i < 800; i++) addPerson(w.sim, town, 216000 + (i % 40) * 2000, 216000 + Math.floor(i / 40) * 2000, { anim: i % 3 ? 'walk' : 'stand' });
    for (let i = 0; i < 6; i++) addBuilding(w.sim, town, 'field', 150000 + i * 34000, 330000, 0, { w: 30000, d: 24000, ripe: 700 });
    for (let i = 0; i < 4; i++) addPlatoon(w.sim, town, i % 2 ? 'bow' : 'sword', 30, 180000 + i * 40000, 160000, { level: i + 1 });
    addHerd(w.sim, 256000, 380000, 'sheep', 10); w.sim.add({ kind: 'toy', toy: 'ball', god: 0, x: 256000, z: 340000, rot: 0 });
    w.seen();
    const hash = w.sim.hash();
    w.views.push(createBuildings(w.ctx), createPeople(w.ctx), createCreatures(w.ctx), createProps(w.ctx), createArmy(w.ctx));
    for (let i = 0; i < 30; i++) w.frame(0.016);
    // The median frame: other tests running at the same time stall some of them
    // time of the processor, not of the clock: other programs on the machine must not count
    const times = Array.from({ length: 120 }, () => { const t = process.cpuUsage(); w.frame(0.016); const u = process.cpuUsage(t); return (u.user + u.system) / 1000; }).sort((a, b) => a - b), ms = times[60];
    w.good(-1000); let worst = 0; const all = performance.now(); for (let i = 0; i < 60; i++) { const s = performance.now(); w.frame(0.016); worst = Math.max(worst, performance.now() - s); }
    if (process.env.MEASURE) process.stderr.write(`while the mood changes: ${((performance.now() - all) / 60).toFixed(2)} ms, worst ${worst.toFixed(1)} ms\n`);
    w.good(0);
    expect(ms).toBeLessThan(6); // goal 3 ms on a desktop, room for a busy machine
    expect(w.calls()).toBeLessThan(40);
    expect(w.sim.hash()).toBe(hash);
    w.scene.updateMatrixWorld(); w.ctx.camera.matrixWorldInverse.copy(w.ctx.camera.matrixWorld).invert();
    const batches = []; w.scene.traverse((o) => { if (o.isBatchedMesh && o.visible) batches.push(o); });
    const c = process.cpuUsage(); for (let i = 0; i < 50; i++) for (const b of batches) { b.onBeforeRender(null, null, w.ctx.camera); b.onBeforeShadow(null, b, null, w.ctx.camera); }
    const used = process.cpuUsage(c), cull = (used.user + used.system) / 50000; expect(cull).toBeLessThan(2);
    if (process.env.MEASURE) {
      process.stderr.write(`batches: ${batches.length}, choosing ${cull.toFixed(3)} ms for ${batches.reduce((n, b) => n + b.used, 0)} instances\n`);
      let tri = 0; w.scene.traverse((o) => { if (o.isBatchedMesh && o.visible) tri += o.triangles; if (o.isInstancedMesh && o.visible) tri += ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * o.count; });
      const crowd = w.views[1].stats.crowd; process.stderr.write(`town: ${ms.toFixed(2)} ms, ${w.calls()} draw calls, people ${crowd.pools().filter((p) => p.count).length} for ${crowd.count} (${crowd.distant.count} far), ${Math.round(tri / 1000)}k triangles\n`);
    }
  });
});
