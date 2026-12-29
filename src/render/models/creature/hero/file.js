// The baked file of a creature: gzip around a head (JSON) and columns of whole numbers. Written by scripts/creatures/step-pack.mjs, read in the game,
// on a page of its own and in tests. `base` may be set to any address before the first creature is made.
import { gunzip, open } from '../../folk/scene/tight.js';

export const files = { base: `${globalThis.document?.documentElement?.dataset?.root ?? './'}creatures/` };
const KIND = { b: Int8Array, B: Uint8Array, s: Int16Array, S: Uint16Array };

/** @param {object} info plain values @param {Record<string, { data: ArrayLike<number>, size: number, type: 'b'|'B'|'s'|'S', real?: boolean }>} lists @returns {Uint8Array} without gzip */
export function write(info, lists) {
  const head = { info, lists: {} }, data = []; let at = 0;
  for (const [n, { data: d, size, type, real }] of Object.entries(lists)) {
    let unit = 0; if (real) { let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); unit = (m || 1) / (type === 'b' ? 127 : type === 'B' ? 255 : type === 'S' ? 65535 : 32767); }
    const T = KIND[type], count = d.length / size, q = T.from(d, (x) => (real ? Math.round(x / unit) : x)), o = new T(q.length); // column by column, each number as its step from the one before
    for (let k = 0; k < size; k++) for (let i = 0, last = 0; i < count; i++) { const v = q[i * size + k]; o[k * count + i] = v - last; last = v; }
    const bytes = new Uint8Array(o.buffer); if (T.BYTES_PER_ELEMENT === 2) { const half = bytes.length / 2, s = new Uint8Array(bytes.length); for (let i = 0; i < half; i++) { s[i] = bytes[i * 2]; s[half + i] = bytes[i * 2 + 1]; } data.push(s); } else data.push(bytes);
    head.lists[n] = [type, at, q.length, size, unit]; at += bytes.length;
  }
  const text = new TextEncoder().encode(JSON.stringify(head)), out = new Uint8Array(4 + text.length + at); new DataView(out.buffer).setUint32(0, text.length, true); out.set(text, 4); let p = 4 + text.length; for (const d of data) { out.set(d, p); p += d.length; } return out;
}

/** @param {Uint8Array} b without gzip @returns {{ info: any, lists: Record<string, any> }} real numbers as Float32Array */
export function read(b) {
  const n = new DataView(b.buffer, b.byteOffset, b.length).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), lists = {};
  for (const [name, [type, at, length, size, unit]] of Object.entries(head.lists)) {
    const T = KIND[type], from = 4 + n + at, wide = T.BYTES_PER_ELEMENT, bytes = b.subarray(from, from + length * wide), raw = new Uint8Array(length * wide); if (wide === 2) for (let i = 0; i < length; i++) { raw[i * 2] = bytes[i]; raw[i * 2 + 1] = bytes[length + i]; } else raw.set(bytes);
    const q = new T(raw.buffer), count = length / size, out = unit ? new Float32Array(length) : new T(length), one = new T(1); for (let k = 0; k < size; k++) { one[0] = 0; for (let i = 0; i < count; i++) { one[0] += q[k * count + i]; out[i * size + k] = unit ? one[0] * unit : one[0]; } } lists[name] = out;
  }
  return { info: head.info, lists };
}

const known = new Map(), waiting = new Map();
/** Data that are already there (tests, own loaders). @param {string} species @param {ArrayBuffer | Uint8Array} buffer the file with gzip */
export function provide(species, buffer) { const d = read(gunzip(new Uint8Array(buffer))); known.set(species, d); return d; }
/** @returns {{ info: any, lists: any } | undefined} */
export const ready = (species) => known.get(species);
/** @returns {Promise<{ info: any, lists: any } | null>} */
export function load(species) {
  if (known.has(species)) return Promise.resolve(known.get(species));
  if (!waiting.has(species)) waiting.set(species, (async () => { try { const r = await fetch(`${files.base}${species}.bin`); if (!r.ok) return null; const d = read(await open(await r.arrayBuffer())); known.set(species, d); return d; } catch { return null; } finally { waiting.delete(species); } })());
  return waiting.get(species);
}
