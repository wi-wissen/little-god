import { describe, it, expect } from 'vitest';
import * as T from 'three';
import { field } from '../../scripts/battle.mjs';
import { M } from '../../src/sim/fixed.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import { PEOPLE } from '../../src/sim/data/people.js';
import { SIGNS } from '../../src/sim/data/signs.js';
import { ARMS } from '../../src/sim/data/army.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { addPerson } from '../../src/sim/town.js';
import { Interpolator } from '../../src/render/interpolate.js';
import { PRESETS } from '../../src/render/quality.js';
import { GLYPHS, glyphOf } from '../../src/render/signs/atlas.js';
import { LYING, UPRIGHT } from '../../src/render/signs/medals.js';
import { ROLES, SIGN, roleColour } from '../../src/render/signs/tones.js';
import { createBlanket } from '../../src/render/town/blanket.js';
import { AURA, createCentre, report } from '../../src/render/views/centre.js';
import { REALM, createRealms } from '../../src/render/views/realms.js';
import { TRADE, createTrades } from '../../src/render/views/trades.js';
import { JOB_SASH } from '../../src/render/town/folkMaterial.js';
import { END, HEAD } from '../../src/render/effects/shared.js';
import { SIGN_ICON, townSigns } from '../../src/ui/townSigns.js';
import { ICONS } from '../../src/ui/art/icons.js';
import { STATES } from '../../src/sim/data/signs.js';
import { checkGlsl } from './glslCheck.js';

function world(tier = 'medium') {
  const { sim, towns } = field(), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500), interp = new Interpolator(sim);
  const ctx = { scene, camera, renderer: null, quality: { ...PRESETS[tier], tier }, sim, world: {} };
  let time = 0;
  const w = { sim, towns, scene, ctx, camera,
    eye(x, y, z) { camera.position.set(x / 1000, y, z / 1000 + y * 0.8); camera.lookAt(x / 1000, 0, z / 1000); camera.updateMatrixWorld(); },
    frame(view, n = 1, dt = 0.1) { interp.step(); interp.step(); for (let i = 0; i < n; i++) view.update({ dt, time: time += dt, alpha: 1, sim, pos: (id) => interp.pos(id, 1) }); },
    calls: () => { let n = 0; scene.traverse((o) => { if (o.isMesh && o.visible && (!o.isInstancedMesh || o.count)) n++; }); return n; } };
  return w;
}

describe('glyphs, tones and shaders', () => {
  it('every trade, need, resource, arm and building has a glyph', () => {
    expect(GLYPHS.every((g) => ICONS[g])).toBe(true); expect(new Set(GLYPHS).size).toBe(GLYPHS.length);
    for (const g of [...Object.values(TRADE), ...Object.keys(BUILDINGS), ...Object.values(ARMS).map((a) => a.from), 'food', 'wood', 'ore']) expect([g, glyphOf(g) >= 0]).toEqual([g, true]);
    expect(new Set(Object.values(TRADE)).size).toBe(Object.keys(TRADE).length);
    for (const j of Object.keys(TRADE)) expect(JOB_SASH[j]).toBeGreaterThan(0);
  });
  it('good is warm, evil is a cold moor without any bright colour', () => {
    const hsl = {};
    for (const { evil } of [...Object.values(SIGN), ...Object.values(ROLES).map((r) => r.tone)]) { evil.getHSL(hsl, T.SRGBColorSpace); expect(hsl.s * (1 - Math.abs(2 * hsl.l - 1))).toBeLessThan(0.55); }
    expect(SIGN.well.good.r).toBeGreaterThan(SIGN.well.good.b);
  });
  it('the shaders are written correctly', () => {
    for (const s of [UPRIGHT, LYING, AURA, REALM]) for (const part of ['vertex', 'fragment']) expect(checkGlsl(`${HEAD ?? ''}\n${s.varyings}\n${s[part]}`, { uTime: 'float', uDay: 'float', uNoise: 'sampler2D', vFogDepth: 'float' })).toBeGreaterThan(3);
  });
});

describe('the blanket', () => {
  it('has another colour and other dashes for every role, the same colour as in the interface', () => {
    expect(Object.keys(ROLES).sort()).toEqual([...CREATURE.roles].sort());
    for (const evil of [0, 1]) expect(new Set(CREATURE.roles.map((r) => roleColour(r, evil))).size).toBe(CREATURE.roles.length);
    const l = createBlanket(new T.Group()), seen = new Set();
    for (const r of CREATURE.roles) {
      l.update({ r: 20000 }, () => 0, 1, { x: 0, z: 0 }, 0, r);
      const [cloth, ring] = l.group.children, a = ring.geometry.attributes.color.array;
      expect(cloth.geometry).toBeTruthy(); expect(`#${ring.material.color.getHexString()}`).toBe(roleColour(r));
      seen.add(a.filter((_, i) => i % 8 === 3).join());
    }
    expect(seen.size).toBe(CREATURE.roles.length);
  });
});

describe('disciples', () => {
  it('own ones carry the glimmer of their trade, near and middle only, in one draw call', () => {
    const w = world(), { sim, towns: [a, b] } = w, view = createTrades(w.ctx);
    for (const [t, job, n] of [[a, 'farmer', 3], [a, 'miner', 2], [b, 'farmer', 4], [a, '', 5]]) for (let i = 0; i < n; i++) Object.assign(addPerson(sim, t, a.x + (i * 2 + 4) * M, a.z + 20 * M, { days: PEOPLE.adultFrom ?? 20 }), { job, disciple: !!job });
    w.eye(a.x, 20, a.z + 20 * M); w.frame(view, 10);
    expect([view.stats.medals.count, w.calls()]).toEqual([5, 1]);
    w.eye(a.x, 200, a.z); w.frame(view);
    expect([view.stats.medals.count, w.calls()]).toEqual([0, 0]);
    view.dispose(); expect(w.scene.children).toHaveLength(0);
    expect(createTrades(world('low').ctx).stats.reach).toBeLessThan(view.stats.reach);
  });
});

describe('the centre', () => {
  it('shows needs, what is short, the wish of further towns and the danger, in two draw calls', () => {
    const w = world(), { sim, towns: [a, b] } = w, view = createCentre(w.ctx);
    addPerson(sim, a, a.x, a.z + 20 * M, { days: 20 }).needs = { food: 100, home: 900, rest: 900, care: 900, fun: 900, faith: 900 }; a.stock.food = 0; a.wish = { type: 'tavern', score: 1 };
    const list = report(sim, a);
    expect(list.filter((m) => m.wrong).map((m) => m.glyph)).toEqual(['need_food', 'food']);
    expect(list.at(-1)).toMatchObject({ glyph: 'tavern', wish: true }); expect(report(sim, a, false).some((m) => m.wish)).toBe(false);
    w.eye(a.x, 40, a.z); w.frame(view, 10);
    expect(view.stats.medals.count).toBe(7); expect(w.calls()).toBeLessThanOrEqual(2); expect(view.stats.centres.get(a.id).danger).toBe(0);
    addPlatoon(sim, b, 'sword', 20, a.x + 40 * M, a.z); w.frame(view, 40);
    expect(view.stats.centres.get(a.id).danger).toBeCloseTo(1); expect(view.stats.centres.has(b.id)).toBe(false);
    // from further away only what is wrong
    w.eye(a.x, 100, a.z); w.frame(view, 6); expect(view.stats.medals.count).toBe(2);
    w.eye(a.x, 300, a.z); w.frame(view, 6); expect(view.stats.medals.count).toBe(0);
    view.dispose(); expect(w.scene.children).toHaveLength(0);
  });
  it('keeps the news of the towns for the signs at the edge', () => {
    const w = world(), { sim, towns: [a, b] } = w, view = createCentre(w.ctx), news = w.ctx.world.townNews, states = () => townSigns(sim, 0, news).map((s) => [s.id, s.state]);
    for (const t of [a, b]) t.stock.food = 9999;
    expect(states()).toEqual([[a.id, 'calm']]);
    view.event({ type: 'destroyed', building: 'gate', town: b.id, by: 0 }); view.event({ type: 'destroyed', building: 'gate', town: a.id, by: 0 });
    expect(states()).toEqual([[a.id, 'calm']]);
    view.event({ type: 'destroyed', building: 'gate', town: a.id, by: 1 }); expect(states()).toEqual([[a.id, 'gate']]);
    sim.tick += SIGNS.news.gate + 1; expect(states()).toEqual([[a.id, 'calm']]);
    a.god = 1; expect(states()).toEqual([]);
    view.event({ type: 'townTaken', town: a.id, from: 0, god: 1 }); expect(states()).toEqual([[a.id, 'taken']]);
    a.god = 0; view.event({ type: 'townTaken', town: a.id, from: 1, god: 0 }); expect(states()).toEqual([[a.id, 'calm']]);
    expect(STATES.every((s) => ICONS[SIGN_ICON[s]])).toBe(true); expect(new Set(STATES.map((s) => SIGN_ICON[s])).size).toBe(STATES.length);
    view.dispose();
  });
});

describe('the lands from above', () => {
  it('are coloured only high up and in war, two draw calls, nothing made before', () => {
    const w = world(), { sim, towns: [a, b] } = w, view = createRealms(w.ctx);
    addPlatoon(sim, a, 'sword', 20, a.x + 20 * M, a.z);
    w.eye(a.x, 220, a.z); w.frame(view, 10); expect(view.stats.mesh).toBe(null);
    addPlatoon(sim, b, 'bow', 20, a.x + 60 * M, a.z); sim.run(20);
    w.eye(a.x, 50, a.z); w.frame(view, 10); expect(view.stats.mesh).toBe(null);
    w.eye(a.x, 220, a.z); w.frame(view, 10);
    expect([view.stats.show, view.stats.calls, view.stats.medals.count]).toEqual([1, 2, 2]);
    const { data } = view.stats.mesh.material.uniforms.uMap.value.image; let own = 0, foe = 0;
    for (let i = 0; i < data.length; i += 4) { own += data[i] / 255; foe += data[i + 1] / 255; }
    expect(own).toBeGreaterThan(20); expect(foe).toBeGreaterThan(20);
    w.eye(a.x, 50, a.z); w.frame(view, 10); expect(view.stats.calls).toBe(0);
    view.dispose(); expect(w.scene.children).toHaveLength(0);
  });
});
