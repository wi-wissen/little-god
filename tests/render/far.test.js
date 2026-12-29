// People from afar: the file, the choice of the version, the fade between two and what stays the same at every distance.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { BAND, createFar, farPose, fragmentSource, REACH, shade, vertexSource } from '../../src/render/near/far.js';
import { corners, EVIL, FACE, JOINTS, LIMB, read, STREAMS, TEXELS, TRIANGLES, UNIT } from '../../src/render/near/farFile.js';
import { BODY, CLOTH, SHIELD, SKULL, SLEEVE } from '../../src/render/near/farCloth.js';
import { createNear } from '../../src/render/near/index.js';
import { createPeople } from '../../src/render/views/people.js';
import { source } from '../../src/render/modelSource.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { PRESETS } from '../../src/render/quality.js';
import { COAL, LINENS, NIGHT, NIGHTS, nightOf, SILVERS } from '../../src/render/near/cold.js';
import { Sim } from '../../src/sim/sim.js';
import { YEAR } from '../../src/sim/data/people.js';
import { DAY } from '../../src/sim/fixed.js';
import { addPerson, addTown } from '../../src/sim/town.js';
import { die } from '../../src/sim/systems/people/life.js';
import { plan } from '../../src/render/near/levels.js';
import { CAST, freeSlot, SLOTS, who } from '../../src/render/near/cast.js';
import { FolkInstances } from '../../src/render/models/folk/instances.js';
import { place } from '../../src/render/models/folk/poses.js';

const bytes = readFileSync(new URL('../../public/folk/far.bin', import.meta.url)), file = read(new Uint8Array(gunzipSync(bytes)));
const placeOf = (l, v) => [0, 1, 2].map((j) => { const x = l.data[j * 2 * l.points + v] | (l.data[(j * 2 + 1) * l.points + v] << 8); return (x > 32767 ? x - 65536 : x) * UNIT; });

describe('the file', () => {
  it('has a small file for the lowest quality, with the same people and the same light level', () => {
    const packed = readFileSync(new URL('../../public/folk/far-1.bin', import.meta.url)), light = read(new Uint8Array(gunzipSync(packed))); expect(packed.length).toBeLessThan(bytes.length / 3);
    expect(light.people.map((p) => p.name)).toEqual(file.people.map((p) => p.name)); expect(corners(light, 1)).toEqual(corners(file, 1));
    light.people.forEach((p, i) => { expect(p.levels[0].triangles).toBe(0); expect({ ...p, levels: 0 }).toEqual({ ...file.people[i], levels: 0 }); });
  });
  it('is small and knows only people of the cast', () => { expect(bytes.length).toBeLessThan(3e6); expect(file.people.length).toBeGreaterThanOrEqual(4); for (const p of file.people) expect(CAST).toHaveProperty(p.name); });
  it.each(file.people.map((p) => [p.name, p]))('%s: light, whole and as tall as the finished figure', (_, p) => {
    p.levels.forEach((l, i) => {
      expect(l.triangles).toBeLessThanOrEqual(TRIANGLES[i]); expect(l.triangles).toBeGreaterThan(TRIANGLES[i] * 0.6); expect(l.data.length).toBe(l.points * STREAMS); expect(Math.max(...l.index)).toBe(l.points - 1);
      const all = Array.from({ length: l.points }, (_, v) => placeOf(l, v)), limb = (v) => l.data[9 * l.points + v] & 15, top = Math.max(...all.map((q) => q[1]));
      expect(top).toBeGreaterThan(p.height * 0.96); expect(top).toBeLessThan(p.height * 1.16); expect(Math.min(...all.map((q) => q[1]))).toBeGreaterThan(-0.03); expect(Math.min(...all.map((q) => q[1]))).toBeLessThan(0.05);
      for (const n of [LIMB.trunk, LIMB.armL, LIMB.armR, LIMB.legL, LIMB.legR]) expect(all.some((_, v) => limb(v) === n)).toBe(true);
      // Arms hang on their own side
      all.forEach((q, v) => { if (limb(v) === LIMB.armL) expect(q[0]).toBeGreaterThan(-0.02); if (limb(v) === LIMB.armR) expect(q[0]).toBeLessThan(0.02); });
    });
    for (const j of JOINTS) expect(p.at[j]).toHaveLength(3); expect(p.at.leg[1]).toBeGreaterThan(p.at.shin[1]); expect(p.at.shin[1]).toBeGreaterThan(p.at.foot[1]);
  });
  it('nobody loses a limb or a piece in between from afar', () => {
    const bad = []; for (const p of file.people) { const span = p.levels.map((l) => { const o = {}; for (let v = 0; v < l.points; v++) { const n = l.data[9 * l.points + v] & 15, y = placeOf(l, v)[1], q = o[n === LIMB.skirt || n === LIMB.cloak ? LIMB.trunk : n] ??= [9, -9]; q[0] = Math.min(q[0], y); q[1] = Math.max(q[1], y); } return o; });
      for (const n in span[0]) { const [a, b] = span[0][n], q = span[1][n], reach = +n < LIMB.legL ? 0.14 : 0.05; if (!q || q[0] > a + reach || (+n < LIMB.legL && q[1] < b - 0.15)) bad.push(`${p.name} limb ${n} ${a.toFixed(2)}…${b.toFixed(2)} → ${q?.map((x) => x.toFixed(2)).join('…')}`); }
      // Seen from the front there is something at every height
      const l = p.levels[1], row = new Array(40).fill(0); for (let i = 0; i < l.index.length; i += 3) { const y = [0, 1, 2].map((k) => (placeOf(l, l.index[i + k])[1] / p.height) * 40); for (let r = Math.max(0, Math.floor(Math.min(...y))); r <= Math.min(39, Math.max(...y)); r++) row[r]++; } row.forEach((n, r) => { if (!n && r && r < 38) bad.push(`${p.name} hole at ${r}/40`); }); }
    expect(bad).toEqual([]);
  });
  it('everybody of the cast is there', () => { expect(file.people.map((p) => p.name).sort()).toEqual(Object.entries(CAST).filter(([, r]) => !r[5]?.later).map(([n]) => n).sort()); });
  it('lies in the texture person after person', () => {
    const all = corners(file, 1), each = TRIANGLES[1] * 3 * TEXELS * 4; expect(all.length).toBe(each * file.people.length);
    const l = file.people[1].levels[1], v = l.index[5], [x, y] = placeOf(l, v), w = all[each + 5 * TEXELS * 4], low = (n) => { const q = n & 65535; return (q > 32767 ? q - 65536 : q) * UNIT; }; expect(low(w)).toBeCloseTo(x, 6); expect(low(w >>> 16)).toBeCloseTo(y, 6);
  });
});

describe('pose and shader', () => {
  it('children stand on the ground with legs of their own length', () => { for (const name of ['idle', 'walk', 'sit', 'pray']) for (const t of [0, 0.3, 0.7]) { const p = farPose(name, t, 1, 'child'), low = Math.min(...[1, -1].flatMap((s) => [-0.07, 0.15].map((z) => place(p, s > 0 ? 5 : 6, [s * 0.09, 0, z], false, 1)[1]))); expect(low).toBeGreaterThan(-0.01); if (name === 'idle' || name === 'walk') expect(low).toBeLessThan(0.15); } });
  it('finds every place in the shaders of Three.js', () => {
    const { standard, depth } = T.ShaderLib, v = vertexSource(standard.vertexShader, false), d = vertexSource(depth.vertexShader, true), f = fragmentSource(standard.fragmentShader);
    for (const s of [v, d]) { expect(s).toContain('vec3 transformed = farP;'); expect(s).not.toContain('#include <begin_vertex>'); expect(s).not.toContain('undefined'); } expect(v).toContain('vec3 objectNormal = farN;');
    expect(f).toContain('diffuseColor.rgb = vFar;'); expect(f).toContain('vSoft.w'); expect(f).toContain('vHead < 0.5'); expect(f).not.toContain('undefined');
  });
  it('packs the colours of a citizen', () => { const open = (n) => [n % 256, Math.floor(n / 256) % 256, Math.floor(n / 65536)].map((x) => (x / 255) ** 2 * 16); for (const c of [[1, 1, 1], [0.45, 1.5, 0.8], [6, 0.1, 2]]) open(shade(c)).forEach((x, i) => expect(Math.abs(x - c[i])).toBeLessThan(0.05 + c[i] * 0.04)); });
});

describe('in the picture', () => {
  const camera = new T.PerspectiveCamera(40, 1.5, 0.1, 500); camera.position.set(0, 0, 0); camera.updateMatrixWorld();
  const soul = { ...who({ id: 7, people: 'lindra', sex: 1, years: 30, type: 'woman', seed: 0.4 }), person: 'landlady' }, o = { id: 7, type: 'woman', people: 'lindra', variant: 1, action: 'walk', carry: 'none', phase: 0.2, speed: 0, seed: 0.4 };
  async function crowd(tier) { const root = new T.Group(), folk = new FolkInstances(root, {}, { far: 42 }), far = createFar(root, { tier, shadowFar: tier === 'low' ? 0 : 90, shadow: tier !== 'low', source: async () => new Uint8Array(bytes) }); await far.ready; const put = (d, left) => { folk.begin(1, camera); far.begin(); const ok = far.put(folk, soul, 0, 0, -d, 0.3, 1.7, 1, { ...o }, d, left); far.end(); folk.end(); return ok; }; return { root, folk, far, put }; }
  const fade = (pool) => Math.floor(pool.from[2] / 2);
  it('medium near by, low far away, on a weak device always low; one figure of the crowd less', async () => {
    const { far, put, folk } = await crowd('high'); expect(put(20)).toBe(true); expect([far.stats.medium, far.stats.low, far.stats.cast]).toEqual([1, 0, 1]); put(80); expect([far.stats.medium, far.stats.low, far.stats.cast]).toEqual([0, 1, 1]); put(120); expect(far.stats.cast).toBe(0);
    expect(folk.pools().reduce((n, p) => n + p.count, 0)).toBe(0); const weak = await crowd('low'); weak.put(3); expect([weak.far.stats.medium, weak.far.stats.low, weak.far.stats.cast]).toEqual([0, 1, 0]);
  });
  it('one version leaves exactly the pixels to the other', async () => {
    const { far, put } = await crowd('high'), [medium, low] = far.pools;
    for (const d of [REACH.high - BAND + 0.3, REACH.high - 2, REACH.high - 0.2]) { put(d); const a = fade(medium), b = fade(low); expect(a).toBeGreaterThan(0); expect(a).toBeLessThan(16); expect(b).toBe(32 + a); }
    put(12, 5); expect(fade(medium)).toBe(11); put(12, 0); expect(far.stats.medium).toBe(0);
  });
  it('keeps person, colours and height at every distance', async () => {
    const { far, put } = await crowd('high'), [medium, low] = far.pools; put(20); const a = [...medium.who.slice(0, 4), medium.matrix[5]]; put(70); expect([...low.who.slice(0, 4), low.matrix[5]]).toEqual(a); expect(a[0] % 128).toBe(file.people.findIndex((p) => p.name === 'landlady')); expect(a[4] * file.people[a[0] % 128].height).toBeCloseTo(1.7, 4);
  });
  it('somebody who is not in the file stays with the crowd, tools are drawn by the crowd', async () => {
    const { far, folk, root } = await crowd('high'); folk.begin(1, camera); far.begin(); expect(far.put(folk, { ...soul, person: 'nobody' }, 0, 0, -20, 0, 1.7, 1, o, 20)).toBe(false); far.put(folk, soul, 0, 0, -20, 0, 1.7, 1, { ...o, action: 'chop' }, 20); far.end(); folk.end(); expect(folk.gear.count).toBe(1); expect(root.children.length).toBeGreaterThan(2);
  });
  it('grows with the crowd and draws shadows in one call', async () => {
    const { far, folk, root } = await crowd('high'); folk.begin(1, camera); far.begin(); for (let i = 0; i < 150; i++) far.put(folk, soul, i, 0, -20, 0, 1.7, 1, { ...o, id: i }, 20); far.end(); folk.end(); expect(far.stats.medium).toBe(150);
    const casting = root.children.filter((m) => m.castShadow && m.visible); expect(casting).toHaveLength(1); const [m] = casting; expect(m.count).toBe(0); m.onBeforeShadow(); expect(m.count).toBe(150); m.onAfterShadow(); expect(m.count).toBe(0); far.dispose();
  });
});

describe('who has no fine person', () => {
  it('toddlers and the people at a catapult have one from afar; the child stays the same when it grows', () => {
    const ctx = { scene: new T.Scene(), camera: new T.PerspectiveCamera(), renderer: null, quality: { ...PRESETS.high }, sim: null, world: {}, align: null, hand: {} }, near = createNear(ctx, new T.Group(), { source: { get: () => new Promise(() => {}), dispose() {} } }), r = (o) => ({ id: 11, k: 0.3, people: 'fjell', variant: 1, type: 'child', years: 1, size: 0.6, p: { sex: 1 }, ...o });
    const small = near.soul(r({})); expect(small.stage).toBe('child'); expect(near.soul(r({ years: 9 })).person).toBe(small.person); expect(near.soul(r({ id: 12, type: 'crew', years: 30 })).stage).toBe('adult'); near.dispose();
  });
  it('the extras of a scene and names without a person of their own are somebody of the people, close by too', () => {
    const ctx = { scene: new T.Scene(), camera: new T.PerspectiveCamera(), renderer: null, quality: { ...PRESETS.high }, sim: null, world: {}, align: null, hand: {} }, near = createNear(ctx, new T.Group(), { source: { get: () => new Promise(() => {}), dispose() {} } }), who = (id, o) => near.soul({ id, k: 0.3, people: 'seidin', variant: 1, type: 'woman', years: 36, size: 1, ...o });
    expect(who(21, { p: { sex: 1, named: 'bucket1', extra: {} } }).person).toMatch(/^seidin-/); expect(who(22, { type: 'child', years: 11, p: { sex: 0, named: 'bucket2', extra: {} } }).stage).toBe('child');
    expect(who(23, { years: 58, p: { sex: 1, named: 'cousinette' } }).person).toMatch(/^seidin-/); expect(who(24, { type: 'man', p: { sex: 0, named: 'umi' } }).person).toBe('seidin-priest'); near.dispose();
  });
});

describe('twins', () => {
  const as = (slot, o = {}) => who({ id: 7, people: 'lindra', sex: 1, years: 30, type: 'woman', seed: 0.4, slot, ...o }), far = (a, b) => Math.hypot(...a.map((x, i) => Math.sqrt(x) - Math.sqrt(b[i])));
  it('one after the other they wear other clothes and other hair, and stay the same person', () => {
    for (let n = 0; n < SLOTS - 1; n++) { const a = as(n), b = as(n + 1); expect(b.person).toBe(a.person); expect(b.tint.skin).toEqual(a.tint.skin); expect(far(a.tint.wool, b.tint.wool)).toBeGreaterThan(0.1); expect(b.tint.hair).not.toEqual(a.tint.hair); }
    for (const people of ['lindra', 'fjell', 'seidin', 'ash']) expect(new Set(Array.from({ length: SLOTS }, (_, n) => { const t = as(n, { people }).tint; return [t.wool, t.hair].join(); })).size).toBe(SLOTS);
  });
  it('neighbours get other clothes as long as there are any', () => {
    const list = []; for (let i = 0; i < 24; i++) { const x = (i % 6) * 5, z = Math.floor(i / 6) * 5; list.push({ x, z, slot: freeSlot(list, x, z) }); }
    let same = 0, pairs = 0; for (const a of list) for (const b of list) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < 6) { pairs++; if (a.slot % 8 === b.slot % 8) same++; expect(a.slot).not.toBe(b.slot); } expect(same / pairs).toBe(0); expect(new Set(list.map((o) => o.slot)).size).toBe(24); // nobody has a double anywhere
    const worn = Array(8).fill(0); for (const o of list) worn[o.slot % 8]++; expect(Math.max(...worn)).toBeLessThanOrEqual(4);
  });
  it('then both are shown finely side by side', () => {
    const c = (id, slot) => ({ id, person: 'landlady', set: 0, slot, d: 4, reach: 4, x: id, z: 0, a: 0.1 * id, level: 2 }), limits = { near: 8, close: 2, loaded: 18, persons: 12, arms: 3 };
    expect(plan([c(1, 0), c(2, 1)], limits).map((p) => p.level)).toEqual([0, 0]);
  });
  it('cloth is as light as the clothes of the people, though it is drawn dark', () => { for (const [n, r] of Object.entries(CAST)) if (!r[5]?.story && !r[5]?.as) expect(r[5]?.wool, n).toMatch(/^#/); const t = as(3).tint, lum = (c) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15; expect(t.light).toBeGreaterThan(2); expect(lum(t.wool)).toBeGreaterThan(0.3); });
});

describe('in a village', () => {
  it('is the same person from 70 m to 2 m and after death', async () => {
    const sim = new Sim({ land: 'empty' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500), align = new AlignMap(), town = addTown(sim, { god: 0, x: 256000, z: 256000 }); align.update(sim, 0, true); let far = null, time = 0;
    const ctx = { scene, camera, renderer: null, quality: { ...PRESETS.high }, sim, world: {}, align, hand: { x: 0, y: 90, z: 0, visible: false, holding: 0 } }, view = createPeople(ctx, source, (c, r) => createNear(c, r, { source: { get: () => new Promise(() => {}), dispose() {} } }), (root, o) => (far = createFar(root, { ...o, source: async () => new Uint8Array(bytes) }))); await far.ready;
    const list = Array.from({ length: 5 }, (_, i) => addPerson(sim, town, (250 + i * 3) * 1000, 256000, { days: ((i ? 30 : 9) * YEAR) / DAY, sex: i % 2 })), frame = () => { time += 0.05; view.update({ dt: 0.05, time, alpha: 1, sim, pos: (id) => { const e = sim.get(id); return e && { x: e.x / 1000, y: sim.terrain.heightAt(e.x, e.z) / 1000, z: e.z / 1000 }; } }); };
    const look = (d) => { const y = sim.terrain.heightAt(256000, 256000) / 1000; camera.position.set(256, y + 1.6, 256 + d); camera.lookAt(256, y + 1, 256); camera.updateMatrixWorld(); for (let i = 0; i < 6; i++) frame(); const out = {}; for (const p of far.pools) if (p.mesh.receiveShadow) for (let i = 0; i < p.count; i++) out[Math.round(p.matrix[i * 16 + 12])] = [...p.who.slice(i * 4, i * 4 + 4), +p.matrix[i * 16 + 5].toFixed(4)]; return out; };
    const first = look(70); expect(Object.keys(first)).toHaveLength(5); for (const d of [43, 25, 13, 7]) { const now = look(d); for (const x in now) expect(now[x], `${x} at ${d} m`).toEqual(first[x]); expect(now[256]).toBeTruthy(); }
    die(sim, list[2], 'test'); sim.tick++; expect(sim.count('corpse')).toBe(1); expect(look(25)[256]).toEqual(first[256]); view.dispose();
  });
});

describe('clothes under an evil god', () => {
  it('32 sets, none twice, and the next one always differs in cloth and linen', () => {
    const all = Array.from({ length: SLOTS }, (_, s) => nightOf(s)); expect(new Set(all.map((o) => JSON.stringify(o))).size).toBe(SLOTS);
    for (let s = 1; s < SLOTS; s++) { expect(all[s].cloth).not.toBe(all[s - 1].cloth); expect(all[s].linen).not.toBe(all[s - 1].linen); }
    for (let i = 0; i < NIGHTS.length; i++) expect(all.filter((o) => o.cloth === i)).toHaveLength(SLOTS / NIGHTS.length);
    expect(new Set(all.map((o) => o.linen)).size).toBe(LINENS.length); expect(all.some((o) => SILVERS[o.silver] === 1)).toBe(true); expect(all.some((o) => SILVERS[o.silver] === 0)).toBe(true);
  });
  it('goes from black to smoke: dark, never warm, none of them blue, told apart by their light', () => {
    const all = NIGHTS.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))); for (const c of all) { expect(c[2]).toBe(Math.max(...c)); expect(c[2]).toBeLessThan(120); expect(c[2] - Math.min(...c)).toBeLessThanOrEqual(12); }
    const light = all.map((c) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15).sort((a, b) => a - b); for (let i = 1; i < light.length; i++) expect(light[i] - light[i - 1]).toBeGreaterThan(5);
    for (const l of [...LINENS, ...SILVERS]) { expect(l).toBeGreaterThanOrEqual(0); expect(l).toBeLessThanOrEqual(1); }
  });
  it('whoever keeps the drawn dress wears its night blue as black, near and far', () => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(COAL.slice(i, i + 2), 16)); expect(Math.max(r, g, b)).toBeLessThan(36); expect(b - Math.min(r, g)).toBeLessThan(5);
    const own = NIGHT.slice(NIGHT.indexOf('if (slot < -0.5)'), NIGHT.indexOf('const vec3 cloths')); expect(own).toContain('navy'); expect(own).not.toMatch(/return c;/);
  });
  it('soldiers, priests and people of the story keep the drawn dress, citizens wear the set of their slot', () => {
    const as = (type, slot) => who({ id: 7, people: 'lindra', sex: 1, years: 30, type, seed: 0.4, slot }).night;
    expect(as('woman', 5)).toBe(5); expect(as('priest', 5)).toBe(-1); expect(as('swordsman', 5)).toBe(-1); expect(as('woman')).toBe(-1);
  });
  it('one sum for near and far, and person and set find each other again in one number', () => {
    const v = vertexSource(T.ShaderLib.standard.vertexShader, false); expect(v).toContain(NIGHT.trim()); expect(v).toContain('floor(aWho.x / 128.0) - 1.0');
    expect(readFileSync(new URL('../../src/render/near/figures.js', import.meta.url), 'utf8')).toMatch(/nightWear\(diffuseColor\.rgb/);
    expect(file.people.length).toBeLessThanOrEqual(128); for (const p of [0, file.people.length - 1]) for (const n of [-1, 0, SLOTS - 1]) { const x = p + 128 * (n + 1); expect([x % 128, Math.floor(x / 128) - 1]).toEqual([p, n]); }
  });
});

describe('faces of the light people', () => {
  it('everybody has one: a place on the head, and a cell in the picture', () => {
    for (const p of file.people) { expect(p.face, p.name).toHaveLength(2); const [half, eyes] = p.face; expect(half).toBeGreaterThan(0.05); expect(half).toBeLessThan(0.16); expect(eyes).toBeGreaterThan(p.at.neck[1]); expect(eyes).toBeLessThan(p.height); }
    const b = readFileSync(new URL('../../public/folk/far-faces.webp', import.meta.url)), rows = Math.ceil(file.people.length / FACE.across); expect(b.length).toBeLessThan(5e5); expect(b.toString('latin1', 12, 16)).toBe('VP8X');
    expect([1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]).toEqual([FACE.across * FACE.cell, rows * 2 * FACE.cell]);
    const half = readFileSync(new URL('../../public/folk/far-faces-1.webp', import.meta.url)); expect([1 + half.readUIntLE(24, 3), 1 + half.readUIntLE(27, 3)]).toEqual([(FACE.across * FACE.cell) / 2, rows * FACE.cell]); expect(half.length).toBeLessThan(b.length / 2);
  });
  it('the shader paints it on the skin of the head from the front, the shadow does not ask for it', () => {
    const f = fragmentSource(T.ShaderLib.standard.fragmentShader), v = vertexSource(T.ShaderLib.standard.vertexShader, false); expect(f).toContain('farFace(diffuseColor.rgb);'); expect(f).toContain('uniform sampler2D uFaces;'); expect(v).toContain('vLook = '); expect(vertexSource(T.ShaderLib.depth.vertexShader, true)).not.toContain('vLook');
  });
  it('without the picture the people stay as they were', async () => {
    const root = new T.Group(), far = createFar(root, { tier: 'high', source: async () => bytes, picture: async () => { throw new Error('away'); } }); await far.ready; await new Promise((r) => setTimeout(r)); expect(far.stats.ready).toBe(true); expect(far.stats.faces).toBe(false); expect(far.pools[0].uniforms.uRows.value).toBe(0); far.dispose();
    const other = createFar(root, { tier: 'high', source: async () => bytes, picture: async () => ({ width: 960, height: 1344 }) }); await other.ready; await new Promise((r) => setTimeout(r)); expect(other.stats.faces).toBe(true); expect(other.pools[0].uniforms.uRows.value).toBe(Math.ceil(file.people.length / FACE.across)); other.dispose();
  });
});

describe('painted medium distance meshes', () => {
  it('keeps the light mesh free of atlas coordinates and assigns complete triangles to one chart', () => {
    const low = corners(file, 1), medium = corners(file, 0), step = TEXELS * 4;
    expect(low.some((word, i) => i % step >= 6 && word !== 0)).toBe(false);
    file.people.forEach((p, index) => {
      const counts = [0, 0, 0, 0, 0], first = index * TRIANGLES[0] * 3 * step;
      for (let i = first; i < first + p.levels[0].triangles * 3 * step; i += 3 * step) {
        const chart = medium[i + 7];
        if (chart > SKULL || chart !== medium[i + 7 + step] || chart !== medium[i + 7 + 2 * step])
          throw Error('Split chart on ' + p.name);
        counts[chart]++;
      }
      if (p.name.startsWith('mira-')) expect(counts[0]).toBe(p.levels[0].triangles);
      else {
        for (const chart of [BODY, SKULL, SLEEVE]) expect(counts[chart], p.name).toBeGreaterThan(0);
        if (p.name.endsWith('-sword')) expect(counts[SHIELD]).toBeGreaterThan(0);
      }
    });
  });
  it('has a complete atlas for both alignments, independent of the face fallback', () => {
    const b = readFileSync(new URL('../../public/folk/far-cloth.webp', import.meta.url));
    expect(b.toString('latin1', 12, 16)).toBe('VP8X');
    const side = CLOTH.size * 1.5;
    expect([1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]).toEqual([FACE.across * side, 2 * Math.ceil(file.people.length / FACE.across) * side]);
    expect(b.length).toBeLessThan(2e6);
  });
  it('never requests the large image for a low quality crowd', async () => {
    const asked = [];
    for (const tier of ['low', 'medium', 'high']) {
      const far = createFar(new T.Group(), { tier, source: async () => new Uint8Array(bytes),
        garments: async () => { asked.push(tier); return {}; } });
      await far.ready;
      expect(far.stats.clothes).toBe(tier !== 'low');
      const shader = () => ({ vertexShader: T.ShaderLib.standard.vertexShader, fragmentShader: T.ShaderLib.standard.fragmentShader, uniforms: {} });
      for (const [i, pool] of far.pools.entries()) {
        const s = shader(); pool.material.onBeforeCompile(s);
        const wantsCloth = i === 0 && tier !== 'low';
        expect(s.fragmentShader.includes('farDress(diffuseColor.rgb)')).toBe(wantsCloth);
        expect(s.vertexShader.includes('vPattern = vec3')).toBe(wantsCloth);
        expect(!!s.uniforms.uCloth).toBe(wantsCloth);
      }
      far.dispose();
    }
    expect(asked).toEqual(['medium', 'high']);
  });
});
