// Models that are made beside the picture while the game runs: order of the queue, pieces sorted in a worker, soft changes, the pedestal of the centre.
import { Worker as Thread } from 'node:worker_threads';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { addBuilding, addTown } from '../../src/sim/town.js';
import { addGod } from '../../src/sim/gods.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { PRESETS } from '../../src/render/quality.js';
import { createSource, source } from '../../src/render/modelSource.js';
import { building, TYPES } from '../../src/render/models/buildings/index.js';
import { createBuildings, pedestalOf } from '../../src/render/views/buildings.js';
import { BatchPool, batchesOf } from '../../src/render/town/batch.js';
import { depthOf, townDepth } from '../../src/render/town/material.js';
import { SIZES, sortArrays } from '../../src/render/town/pieces.js';

/** sortPieces() as it was before it moved to plain arrays: the measure for "bit for bit". */
function before(g, oneSided) {
  const p = g.attributes.position, e = g.attributes.aEvil, n = p.count, up = new Int32Array(n), known = new Map();
  for (let i = 0; i < n; i++) up[i] = i;
  const find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < n; i++) {
    const key = (Math.imul(Math.round(p.getX(i) * 500), 73856093) ^ Math.imul(Math.round(p.getY(i) * 500), 19349663) ^ Math.imul(Math.round(p.getZ(i) * 500), 83492791)) | 0, other = known.get(key);
    if (other === undefined) known.set(key, i); else up[find(i)] = find(other);
    if (i % 3) up[find(i)] = find(i - (i % 3));
  }
  const boxes = new Map(), v = new T.Vector3();
  for (let i = 0; i < n; i++) {
    const r = find(i); let b = boxes.get(r);
    if (!b) boxes.set(r, (b = [new T.Box3(), new T.Box3()]));
    b[0].expandByPoint(v.fromBufferAttribute(p, i)); if (e) v.x += e.getX(i), v.y += e.getY(i), v.z += e.getZ(i); b[1].expandByPoint(v);
  }
  const sizeOf = (box) => { const [a, b] = box.getSize(v).toArray().sort((x, y) => y - x); return Math.min(Math.sqrt(a * b), b * 3); }, size = new Map();
  for (const [r, [good, evil]] of boxes) size.set(r, Math.max(sizeOf(good), sizeOf(evil)));
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), at = (o, i, evil) => { o.fromBufferAttribute(p, i); if (evil && e) o.set(o.x + e.getX(i), o.y + e.getY(i), o.z + e.getZ(i)); return o; };
  const down = (i, evil) => { at(a, i, evil); at(b, i + 1, evil).sub(a); at(c, i + 2, evil).sub(a); b.cross(c); const l = b.length(); return l < 1e-9 || b.y < -0.999 * l; };
  const bins = Array.from({ length: SIZES.length + 2 }, () => []);
  for (let i = 0; i < n; i += 3) { const s = size.get(find(i)), k = SIZES.findIndex((least) => s >= least); bins[oneSided && down(i, false) && down(i, true) ? 0 : 1 + (k < 0 ? SIZES.length : k)].push(i); }
  const order = bins.flat(), arrays = {}, ends = [];
  let sum = bins[0].length;
  for (let k = 0; k < SIZES.length; k++) ends.push((sum += bins[k + 1].length) * 3);
  for (const name in g.attributes) { const { array, itemSize: w } = g.attributes[name], out = (arrays[name] = new array.constructor(array.length)), t = w * 3; order.forEach((from, k) => out.set(array.subarray(from * w, from * w + t), k * t)); }
  return { arrays, under: bins[0].length * 3, ends };
}
const same = (a, b, what) => { expect(Object.keys(a), what).toEqual(Object.keys(b)); for (const k in a) { expect(a[k].constructor, `${what} ${k}`).toBe(b[k].constructor); expect(Buffer.compare(Buffer.from(a[k].buffer, a[k].byteOffset, a[k].byteLength), Buffer.from(b[k].buffer, b[k].byteOffset, b[k].byteLength)), `${what} ${k}`).toBe(0); } };
const flat = (g) => Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, { array: a.array, size: a.itemSize }]));

/** The browser's Worker on a thread of Node: the real piecesWorker.js. */
class BrowserWorker {
  constructor(url) {
    this.thread = new Thread(`const { parentPort } = require('node:worker_threads'); globalThis.self = { postMessage: (m, t) => parentPort.postMessage(m, t) }; const early = []; parentPort.on('message', (data) => (self.onmessage ? self.onmessage({ data }) : early.push(data)));
import(${JSON.stringify(String(url))}).then(() => early.forEach((data) => self.onmessage({ data })));`, { eval: true });
    this.thread.on('message', (data) => this.onmessage({ data })); this.thread.on('error', (e) => this.onerror(e)); BrowserWorker.all.push(this.thread);
  }
  postMessage(m, t) { this.thread.postMessage(m, t); }
}
BrowserWorker.all = [];
afterAll(() => BrowserWorker.all.forEach((t) => t.terminate()));
afterEach(() => vi.unstubAllGlobals());

const LIST = [['hut', 'lindra', 0], ['centre', 'ash', 3], ['temple', 'lindra', 0], ['wall', 'fjell', 1], ['wonder_siren', 'seidin', 0], ['banner', 'lindra', 0]];
describe('pieces of a model', () => {
  it('are in the same order as ever, bit for bit', () => {
    for (const [type, people, level] of LIST) for (const { geometry: g, material: m } of building(type, people, level).parts) { const a = sortArrays(flat(g), m.side === T.FrontSide), b = before(g, m.side === T.FrontSide); expect([a.under, a.ends]).toEqual([b.under, b.ends]); same(a.arrays, b.arrays, type); }
  });
  it('and so are those from the worker, with the ball and the places; the arrays of the model stay', async () => {
    const plain = await import('../../src/render/town/thinning.js'); vi.stubGlobal('Worker', BrowserWorker); vi.resetModules();
    const { factsOf, prepare, takePart } = await import('../../src/render/town/thinning.js');
    for (const [type, people, level] of LIST) {
      const model = building(type, people, level), places = plain.factsOf(model); await prepare(model);
      const calls = vi.spyOn(Math, 'max'); expect(factsOf(model)).toEqual(places); expect(calls).not.toHaveBeenCalled(); calls.mockRestore(); // nothing left to do here
      for (const part of model.parts) {
        const a = takePart(part, true), b = plain.takePart(part, true), arrays = (g) => Object.fromEntries(Object.entries(g.attributes).map(([k, q]) => [k, q.array]));
        expect([a.ball, a.under, a.ends]).toEqual([b.ball, b.under, b.ends]); same(arrays(a.geometry), arrays(b.geometry), type); expect(part.geometry.attributes.position.array.length).toBeGreaterThan(0);
        for (const k in a.geometry.attributes) expect([a.geometry.attributes[k].itemSize, a.geometry.attributes[k].normalized]).toEqual([part.geometry.attributes[k].itemSize, part.geometry.attributes[k].normalized]);
      }
    }
  });
  it('a worker that fails to load costs nothing but time', async () => {
    vi.stubGlobal('Worker', class { postMessage() { setTimeout(() => this.onerror({ message: 'gone' })); } }); vi.resetModules(); const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { prepare, takePart } = await import('../../src/render/town/thinning.js'), model = building('hut'); await prepare(model); await prepare(model); // the second time it is not even tried
    expect(takePart(model.parts[0], true).ends.length).toBe(SIZES.length); expect(warn).toHaveBeenCalledTimes(1); warn.mockRestore();
  });
});

describe('batches', () => {
  it('what comes after the first picture gets a batch of its own; nothing is sent twice', () => {
    const scene = new T.Scene(), set = batchesOf(scene, 'medium'), cam = new T.PerspectiveCamera(), a = new BatchPool(set, source.building('villa'), { thin: true });
    set.trim(); const first = [...set.all.values()], room = first.map((b) => b._maxVertexCount), arrays = first.map((b) => b.geometry.attributes.position.array);
    for (const b of first) b.onBeforeRender(null, null, cam);
    for (const k of ['temple', 'manor', 'university', 'siren', 'tavern', 'baths']) new BatchPool(set, source.building(k), { thin: true });
    first.forEach((b, i) => { expect(b._maxVertexCount).toBe(room[i]); expect(b.geometry.attributes.position.array).toBe(arrays[i]); });
    expect(set.all.size).toBeGreaterThan(first.length); expect(set.all.size).toBeLessThan(30);
    const n = set.all.size; expect(new BatchPool(set, source.building('villa'), { thin: true }).parts.map((p) => p.batch)).toEqual(a.parts.map((p) => p.batch)); expect(set.all.size).toBe(n);
    for (const b of set.all.values()) expect(b.customDepthMaterial).toBe(depthOf(b.material)); set.dispose();
  });
  it('leaves throw the shadow of their picture', () => {
    const { material: leaf } = source.building('villa').parts.find((p) => p.material.name === 'leaf'), d = depthOf(leaf);
    expect(d).not.toBe(townDepth()); expect(d).toBe(depthOf(leaf)); expect([d.map, d.alphaTest]).toEqual([leaf.map, 0.5]); expect(depthOf(source.building('villa').parts[0].material)).toBe(townDepth());
    const { material: crop } = source.building('field_tile', 'lindra', 3).parts.find((p) => p.material.name === 'crops'), c = depthOf(crop); expect(c).not.toBe(d); expect(c).toBe(depthOf(crop)); expect(c.alphaTest).toBe(crop.alphaTest);
    for (const m of [d, c]) { const s = { uniforms: {}, vertexShader: T.ShaderLib.depth.vertexShader, fragmentShader: T.ShaderLib.depth.fragmentShader }; m.onBeforeCompile(s, null); expect(s.fragmentShader.includes('vMapUv.y < 0.0')).toBe(m === c);
    for (const w of ['transformed.y > aState.x', 'uAlign = townData.x', '#define TOWN_DEPTH']) expect(s.vertexShader).toContain(w); }
  });
});

/** A source whose worker is this test: nothing arrives before it says so. */
function slow() {
  const asked = [], open = [];
  const index = { TYPES, building, buildingAsync: (type, people, level, { far }) => new Promise((done, fail) => { asked.push(`${type}|${level}${far ? '|far' : ''}`); open.push({ type, done: () => done(building(type, people, level, { far })), fail }); }) };
  return { models: createSource({ './models/buildings/index.js': index, './models/buildings/economy.js': { fieldLayout: source.fieldLayout } }), asked, open, async arrive(n = 1) { for (const q of open.splice(0, n)) q.done(); for (let i = 0; i < 8; i++) await Promise.resolve(); } };
}
function world(tier = 'medium') {
  const sim = new Sim({ land: 'empty' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500), align = new AlignMap();
  align.update(sim, 0, true); camera.position.set(256, 40, 310); camera.lookAt(256, 5, 256); camera.updateMatrixWorld();
  const ctx = { scene, camera, renderer: null, quality: { ...PRESETS[tier] }, sim, world: {}, align, hand: {} };
  return { ctx, sim, town: addTown(sim, { god: 0, x: 256000, z: 256000, altar: false }), good(a) { sim.gods[0].alignment = a; align.update(sim, 0, true); } };
}
describe('models that arrive while the game runs', () => {
  let w, s, view, time = 0;
  const frames = (n = 1, dt = 0.12) => { for (let i = 0; i < n; i++) view.update({ dt, time: (time += dt), alpha: 1, sim: w.sim }); }, keys = () => [...view.stats.pools].filter(([, p]) => p.count).map(([k]) => k).sort();
  const shown = (start) => [...view.stats.pools].flatMap(([k, p]) => (k.startsWith(start) ? Array.from({ length: p.count }, (_, i) => ({ k, y: p.matrices[i * 16 + 13], on: !p.away?.[i], state: p.data.aState[i * 2 + 1] })) : [])).filter((q) => q.on);
  const open = (tier) => { w = world(tier); s = slow(); vi.stubGlobal('Worker', class { postMessage({ id }) { queueMicrotask(() => this.onmessage({ data: { id, done: null } })); } }); w.good(0); };
  const start = () => { view = createBuildings(w.ctx, s.models); frames(3); };
  beforeEach(() => open());
  afterEach(() => view?.dispose());

  it('nothing is built in the main thread after loading; the closest in view comes first; two at a time', async () => {
    const far = addBuilding(w.sim, w.town, 'hut', 256000, 220000); start(); expect(far.type).toBe('hut'); await s.arrive(9); s.asked.length = 0;
    addBuilding(w.sim, w.town, 'tavern', 256000, 420000); addBuilding(w.sim, w.town, 'manor', 256000, 200000); addBuilding(w.sim, w.town, 'house', 256000, 280000); w.sim.tick++;
    const all = vi.spyOn(s.models, 'building'); frames(4); expect(all).not.toHaveBeenCalled();
    expect(s.asked).toEqual(['house|0', 'manor|0']); expect(keys()).toContain('house|lindra|own'); // a stand-in, no hole
    await s.arrive(); frames(2); expect(s.asked.length).toBe(3); await s.arrive(9); frames(8); expect(keys()).toContain('house|lindra|0'); expect(keys()).not.toContain('house|lindra|own'); expect(s.asked).toContain('tavern|0');
  });
  it('a model that comes for a finished house takes over softly: at every moment both looks make one picture', async () => {
    start(); await s.arrive(9); addBuilding(w.sim, w.town, 'house', 256000, 280000); w.sim.tick++; frames(3); expect(shown('house').length).toBe(1);
    while (!s.models.near('house')) { await s.arrive(); frames(1, 0.001); }
    let both = 0;
    for (let i = 0; i < 30; i++) {
      frames(1, 0.03); const list = shown('house'); expect(list.length).toBeGreaterThan(0);
      if (list.length > 1) { both++; const [a, b] = list.map((q) => q.state).sort((x, y) => y - x); expect(a).toBeGreaterThan(-1); expect(a - b).toBeCloseTo(1, 5); } else expect(list[0].state).toBe(0);
    }
    expect(both).toBeGreaterThan(8); expect(shown('house').map((q) => q.k)).toEqual(['house|lindra|0']);
  });
  it('low quality changes at once, without dots', async () => {
    open('low'); w.ctx.camera.position.set(256, 20, 285); start(); await s.arrive(9); addBuilding(w.sim, w.town, 'house', 256000, 280000); w.sim.tick++; frames(3);
    for (let i = 0; i < 12; i++) { await s.arrive(); frames(1, 0.1); expect(shown('house').length).toBe(1); } expect(shown('house')[0]).toMatchObject({ k: 'house|lindra|0', state: 0 });
  });
  it('one that cannot be made leaves the stand-in, and the queue goes on', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); start(); await s.arrive(9); addBuilding(w.sim, w.town, 'house', 256000, 280000); addBuilding(w.sim, w.town, 'hut', 240000, 280000); w.sim.tick++; frames(3);
    s.open.find((q) => q.type === 'house').fail(new Error('no')); for (let i = 0; i < 8; i++) { await s.arrive(); frames(3); }
    expect(shown('house').length).toBe(1); expect(s.models.delivered('house')).toBe(false); expect(shown('hut').map((q) => q.k)).toEqual(['hut|lindra|0']); warn.mockRestore();
  });
  it('fields show their stand-in until all their pieces are there', async () => {
    start(); await s.arrive(9); addBuilding(w.sim, w.town, 'field', 256000, 290000, 0, { w: 30000, d: 18000 }); w.sim.tick++; frames(3); expect(shown('field').map((q) => q.k)).toEqual(['field|lindra|own']);
    for (let i = 0; i < 12; i++) { await s.arrive(2); frames(2); } expect(shown('field|').length).toBe(0); expect(shown('field_tile|').length).toBeGreaterThan(10);
  });
  it('far from the start only the light version is made; the full one follows when the camera comes', async () => {
    addBuilding(w.sim, w.town, 'house', 256000, 100000); start(); expect(shown('house').length).toBe(0); expect(shown('light|house').length).toBe(1);
    w.ctx.camera.position.set(256, 20, 130); frames(3); expect(shown('light|house').length).toBe(1); // still there, no hole
    for (let i = 0; i < 8; i++) { await s.arrive(9); frames(3); } expect(shown('house|').length).toBe(1); expect(shown('light|house').length).toBe(0);
  });

  it('the pedestal: a level for every 25 points of its god, and calm around a border', () => {
    expect([0, 124, 126, -250, 480, -640, 880, -1000].map((a) => pedestalOf(a))).toEqual([0, 0, 1, 1, 2, 3, 4, 4]);
    let level = pedestalOf(120), changes = 0; for (let i = 0; i < 100; i++) { const n = pedestalOf(125 + (i % 2 ? 20 : -20), level); if (n !== level) changes++; level = n; } expect(changes).toBe(0);
    expect(pedestalOf(151, 0)).toBe(1); expect(pedestalOf(101, 1)).toBe(1); expect(pedestalOf(99, 1)).toBe(0); expect(pedestalOf(1000, 0)).toBe(4);
  });
  it('the pedestal rises and sinks without a jump, and tells its height', async () => {
    start(); const ground = w.sim.terrain.heightAt(256000, 256000) / 1000, at = () => w.ctx.world.pedestals.get(w.town.id), H = (k) => Number(k.split('|')[2]) * 0.33;
    const watch = async (goal) => {
      let last = at().high;
      for (let i = 0; i < 400; i++) { await s.arrive(1); frames(1, 0.03); const { high } = at(); expect(Math.abs(high - last)).toBeLessThan(0.02); last = high; for (const q of shown('centre')) { expect(q.y - ground).toBeLessThan(1e-3); if (view.stats.builds) expect(H(q.k) + q.y - ground).toBeCloseTo(high, 1); } }
      expect([at().level, at().high]).toEqual([goal, goal * 0.33]); expect(shown('centre').map((q) => q.k)).toEqual([`centre|lindra|${goal}`]);
    };
    w.sim.gods[0].alignment = -520; await watch(2); w.sim.gods[0].alignment = 1000; await watch(4); w.sim.gods[0].alignment = 260; await watch(1); w.sim.gods[0].alignment = 0; await watch(0);
  });
  it('the pedestal belongs to the god of the town', async () => {
    const other = addGod(w.sim, { people: 'fjell' }); other.alignment = -1000; const t = addTown(w.sim, { god: other.id, people: 'fjell', x: 226000, z: 256000, altar: false }), free = addTown(w.sim, { god: -1, people: 'ash', x: 286000, z: 256000, altar: false });
    start(); expect([w.town, t, free].map((q) => w.ctx.world.pedestals.get(q.id).level)).toEqual([0, 4, 0]);
  });
});
