// Finished geometry of a person in a small file. Two forms: the plain one below (whole numbers of 8 or 16 bits instead of floats; this is what
// scripts/people/bake.mjs, paint.py and hair.py work with) and the tight one (tight.js, a sixth of the size; scripts/people/tight.mjs makes it).
// Reading takes both.

import * as T from 'three';
import { gunzip, isTight, open, read, readSteps } from './tight.js';

export const files = { base: `${globalThis.document?.documentElement?.dataset?.root ?? './'}folk/` };
const KIND = { b: Int8Array, s: Int16Array, B: Uint8Array, S: Uint16Array }, small = new Set(['normal', 'tan', 'morph.normal']);

/** @param {Record<string, T.BufferGeometry>} parts @param {object} [extra] kept as it is @returns {Uint8Array} */
export function pack(parts, extra) {
  const head = { extra, parts: {} }, data = []; let at = 0;
  const put = (a, size, type, scale) => { const d = KIND[type].from(a, (x) => (scale ? Math.round(x / scale) : x)); while (at % 2) { data.push(new Uint8Array(1)); at++; } data.push(new Uint8Array(d.buffer)); const e = [type, at, d.length, size, scale]; at += d.byteLength; return e; };
  const real = (name, a, size) => { let m = 0; for (const x of a) m = Math.max(m, Math.abs(x)); const type = small.has(name) ? 'b' : 's'; return m ? put(a, size, type, m / (type === 'b' ? 127 : 32767)) : ['0', 0, a.length, size, 0]; };
  for (const [n, g] of Object.entries(parts)) {
    const e = head.parts[n] = { ix: put(g.index.array, 1, 'S', 0), at: {}, morph: {} };
    for (const [k, a] of Object.entries(g.attributes)) e.at[k] = k === 'skinIndex' ? put(a.array, a.itemSize, 'B', 0) : real(k, a.array, a.itemSize);
    for (const [k, l] of Object.entries(g.morphAttributes)) if (l) e.morph[k] = l.map((a) => real(`morph.${k}`, a.array, 3));
  }
  const text = new TextEncoder().encode(JSON.stringify(head)), pad = (4 - (text.length % 4)) % 4, out = new Uint8Array(4 + text.length + pad + at); new DataView(out.buffer).setUint32(0, text.length + pad, true); out.set(text, 4); out.fill(32, 4 + text.length, 4 + text.length + pad); let p = 4 + text.length + pad; for (const d of data) { out.set(d, p); p += d.length; } return out;
}

function build({ extra, parts }) {
  const out = {};
  for (const [name, { index, at, morph }] of parts) { const g = out[name] = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(index, 1)); for (const [k, a, size] of at) g.setAttribute(k, new T.BufferAttribute(a, size)); for (const [k, l] of morph) { g.morphAttributes[k] = l.map((a) => new T.BufferAttribute(a, 3)); g.morphTargetsRelative = true; } }
  if (extra) Object.defineProperty(out, 'extra', { value: extra }); return out;
}

/** Both forms, at once and without the help of the browser. @param {ArrayBuffer} buffer @returns {Record<string, T.BufferGeometry>} */
export function unpack(buffer) {
  if (isTight(new Uint8Array(buffer))) return build(read(gunzip(new Uint8Array(buffer))));
  const n = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))), from = 4 + n, out = {};
  const attr = ([type, at, length, size, scale]) => { if (type === '0') return new T.BufferAttribute(new Float32Array(length), size); const d = new KIND[type](buffer, from + at, length); if (!scale) return new T.BufferAttribute(d, size); const f = new Float32Array(length); for (let i = 0; i < length; i++) f[i] = d[i] * scale; return new T.BufferAttribute(f, size); };
  for (const [name, e] of Object.entries(head.parts)) { const g = out[name] = new T.BufferGeometry(); g.setIndex(attr(e.ix)); for (const k in e.at) g.setAttribute(k, attr(e.at[k])); for (const k in e.morph) { g.morphAttributes[k] = e.morph[k].map(attr); g.morphTargetsRelative = true; } }
  if (head.extra) Object.defineProperty(out, 'extra', { value: head.extra }); return out;
}

/** Both forms, with the gzip of the browser; beside the picture it gives way after every part. @param {ArrayBuffer} buffer @returns {Promise<Record<string, T.BufferGeometry>>} */
export async function unpackSoon(buffer) {
  if (!isTight(new Uint8Array(buffer))) return unpack(buffer); const steps = readSteps(await open(buffer)), beside = typeof document !== 'undefined';
  for (;;) { const { done, value } = steps.next(); if (done) return build(value); if (beside) await new Promise((next) => { setTimeout(next, 0); }); }
}

/** @returns {Promise<Record<string, T.BufferGeometry> | null>} */
export async function load(name) { try { const r = await fetch(`${files.base}${name}.bin`); return r.ok ? await unpackSoon(await r.arrayBuffer()) : null; } catch { return null; } }
