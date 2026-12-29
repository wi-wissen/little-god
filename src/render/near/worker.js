// Fetches people and turns their packed numbers into plain arrays, beside the picture.
import { unpackSoon } from '../models/folk/scene/pack.js';

self.onmessage = async ({ data: { url, key } }) => {
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    const parts = /** @type {any} */ (await unpackSoon(await r.arrayBuffer())), buffers = [];
    const flat = (/** @type {any} */ a) => { const array = a.array.byteLength === a.array.buffer.byteLength ? a.array : a.array.slice(); buffers.push(array.buffer); return [array, a.itemSize]; };
    const out = Object.entries(parts).map(([name, g]) => [name, { index: flat(g.index), at: Object.entries(g.attributes).map(([k, a]) => [k, flat(a)]), morph: Object.entries(g.morphAttributes).map(([k, l]) => [k, l.map(flat)]) }]);
    self.postMessage({ key, parts: out, extra: parts.extra }, /** @type {any} */ (buffers));
  } catch (err) { self.postMessage({ key, error: String(/** @type {any} */ (err)?.message ?? err) }); }
};
