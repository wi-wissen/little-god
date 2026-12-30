import { Worker as Thread } from 'node:worker_threads';
import { afterAll, describe, expect, it, vi } from 'vitest';

/** The browser's Worker on a thread of Node: the real worker.js, started from its address. */
class BrowserWorker {
  constructor(url) {
    BrowserWorker.made++;
    this.thread = new Thread(`const { parentPort } = require('node:worker_threads'); globalThis.self = { postMessage: (m, t) => parentPort.postMessage(m, t) }; const early = []; parentPort.on('message', (data) => (self.onmessage ? self.onmessage({ data }) : early.push(data)));
import(${JSON.stringify(String(url))}).then(() => early.forEach((data) => self.onmessage({ data })));`, { eval: true });
    this.thread.on('message', (data) => this.onmessage({ data })); this.thread.on('error', (e) => this.onerror(e)); BrowserWorker.all.push(this.thread);
  }
  terminate() { this.thread.terminate(); }
  postMessage(m, t) { this.thread.postMessage(m, t); }
}
BrowserWorker.made = 0; BrowserWorker.all = [];
afterAll(() => BrowserWorker.all.forEach((t) => t.terminate()));

const bytes = (a) => a && Buffer.from(a.array.buffer, a.array.byteOffset, a.array.byteLength);
const { building, buildingAsync } = await import('../src/render/models/buildings/index.js');
vi.stubGlobal('Worker', BrowserWorker);
const other = await (async () => { vi.resetModules(); return import('../src/render/models/buildings/index.js'); })(); // a page of its own: nothing cached

describe('buildings made in a worker', () => {
  const list = [['well', 'lindra', 0], ['house', 'fjell', 0], ['market_plants', 'seidin', 0], ['temple', 'lindra', 0], ['tower', 'ash', 8], ['centre', 'kambara', 3], ['field', 'lindra', 2], ['wonder_worldtree', 'lindra', 0], ['field_tile', 'ash', 1]].flatMap((q) => [[...q, false], [...q, true]]);
  it('are the same bit for bit as those of building(), in any order', async () => {
    const made = await Promise.all([...list].reverse().map(([t, p, l, far]) => other.buildingAsync(t, p, l, { far }))); made.reverse();
    expect(BrowserWorker.made).toBe(1);
    list.forEach(([t, p, l, far], i) => {
      const name = `${t} ${p} ${l} ${far}`, a = building(t, p, l, { far }), { parts, ...rest } = made[i], { parts: want, ...more } = a;
      expect(rest, name).toEqual(more); expect(parts.map((q) => q.material.userData.id), name).toEqual(want.map((q) => q.material.userData.id));
      parts.forEach((q, j) => {
        const x = q.geometry, y = want[j].geometry; expect(Object.keys(x.attributes), name).toEqual(Object.keys(y.attributes));
        for (const [k, u, v] of [['index', x.index, y.index], ...Object.keys(x.attributes).map((n) => [n, x.attributes[n], y.attributes[n]])]) {
          expect(!u, `${name} ${k}`).toBe(!v); if (!u) continue;
          expect([u.itemSize, u.normalized, u.array.constructor.name], `${name} ${k}`).toEqual([v.itemSize, v.normalized, v.array.constructor.name]);
          expect(Buffer.compare(bytes(u), bytes(v)), `${name} ${k}`).toBe(0);
        }
      });
      expect(other.building(t, p, l, { far }), name).toBe(made[i]); // one cache for both ways
    });
  });
  it('are shared out among several workers while a land is loading; what was foreseen is not made twice', async () => {
    vi.resetModules(); BrowserWorker.made = 0; const page = await import('../src/render/models/buildings/index.js'), posts = vi.spyOn(BrowserWorker.prototype, 'postMessage');
    page.foresee('well', 'fjell', 0, false); page.hire(3);
    const few = [['well', 'fjell'], ['house', 'lindra'], ['hut', 'lindra'], ['well', 'lindra']], got = await Promise.all(few.map(([t, p]) => page.buildingAsync(t, p, 0)));
    expect(BrowserWorker.made).toBe(3); expect(posts).toHaveBeenCalledTimes(4); posts.mockRestore();
    few.forEach(([t, p], i) => expect(Buffer.compare(bytes(got[i].parts[0].geometry.attributes.position), bytes(building(t, p, 0).parts[0].geometry.attributes.position)), `${t} ${p}`).toBe(0));
    page.hire(1);
  });
  it('are made at once where there is no worker', async () => {
    vi.stubGlobal('Worker', undefined); vi.resetModules(); const { building: now, buildingAsync: later } = await import('../src/render/models/buildings/index.js');
    expect(await later('well', 'ash', 0)).toBe(now('well', 'ash', 0)); expect(buildingAsync).toBeTypeOf('function');
  });
});
