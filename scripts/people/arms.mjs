// Mends the bare arms of finished files without a bake: node scripts/people/arms.mjs [name…]
// The middle level gets its hands anew from the near one; the open end of the arm keeps seven points (as bake.mjs does it now). Files whose arms are round already stay as they are.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import * as T from 'three';
import { pack, unpack } from '../../src/render/models/folk/scene/pack.js';
import { thinArm } from './mesh.mjs';
import { tighten } from './tight.mjs';

/** open edges of both arms together that still look round */
export const LEAST = 14;
const folder = new URL('../../public/folk/', import.meta.url), only = process.argv.slice(2), read = (n) => { const b = readFileSync(new URL(`human-${n}.bin`, folder)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
/** Open edges; points at the same place count as one. */
export function openEdges(g) {
  const P = g.attributes.position, I = g.index.array, key = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((x) => Math.round(x * 5000)).join(), E = new Map(); let n = 0;
  for (let i = 0; i < I.length; i += 3) for (let j = 0; j < 3; j++) { const a = key(I[i + j]), b = key(I[i + ((j + 1) % 3)]), k = a < b ? `${a}|${b}` : `${b}|${a}`; if (a !== b) E.set(k, (E.get(k) ?? 0) + 1); }
  for (const v of E.values()) if (v === 1) n++; return n;
}
const rows = (a) => Array.from({ length: a.count }, (_, i) => Array.from({ length: a.itemSize }, (_, k) => a.getComponent(i, k)));

if (process.argv[1]?.endsWith('arms.mjs')) for (const name of readdirSync(folder).filter((f) => /^human-.*-1\.bin$/.test(f)).map((f) => f.slice(6, -6))) {
  if (only.length && !only.includes(name)) continue;
  const near = read(name).hands, parts = read(`${name}-1`), old = parts.hands; if (!near || !old) continue;
  const was = openEdges(old), full = openEdges(near); if (was >= LEAST) { console.log(name, 'round already', was, 'of', full); continue; }
  const sets = Object.keys(near.attributes).filter((k) => k !== 'position'), m = { p: rows(near.attributes.position), w: rows(near.attributes.position), a: Object.fromEntries(sets.map((k) => [k, rows(near.attributes[k])])), tri: Array.from({ length: near.index.count / 3 }, (_, i) => [0, 1, 2].map((k) => near.index.getX(i * 3 + k))) };
  const q = thinArm(m, old.index.count / 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q.p.flat(), 3));
  for (const k of sets) { const a = near.attributes[k]; g.setAttribute(k, new T.BufferAttribute(new a.array.constructor(q.a[k].flat()), a.itemSize, a.normalized)); } g.setIndex(q.tri.flat());
  parts.hands = g; const { extra } = parts, L = Object.fromEntries(Object.entries(parts).filter(([, x]) => x?.isBufferGeometry)), { data } = tighten(/** @type {ArrayBuffer} */ (pack(L, extra).buffer));
  writeFileSync(new URL(`human-${name}-1.bin`, folder), data); console.log(name, was, '→', openEdges(g), 'of', full, 'open edges,', old.index.count / 3, '→', q.tri.length, 'triangles', Math.round(data.length / 1024), 'KB');
}
