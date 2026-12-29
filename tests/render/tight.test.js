import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { Vector3 } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { distance, LIMIT, tighten } from '../../scripts/people/tight.mjs';
import { doing } from '../../src/render/models/folk/scene/doing.js';
import { createHuman } from '../../src/render/models/folk/scene/human.js';
import { pack, unpack, unpackSoon } from '../../src/render/models/folk/scene/pack.js';
import { gunzip, isTight } from '../../src/render/models/folk/scene/tight.js';

const HERE = new URL('../../public/folk/', import.meta.url), files = readdirSync(HERE).filter((f) => /^(human|advisor)-.*\.bin$/.test(f)), slice = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), file = (f) => slice(readFileSync(new URL(f, HERE)));
/** all columns as one text of shape and bytes: quick to compare */
const flat = (parts) => Object.entries(parts).map(([n, g]) => [n, ...[['index', g.index], ...Object.entries(g.attributes), ...Object.entries(g.morphAttributes).flatMap(([k, l]) => l.map((a, i) => [`${k}${i}`, a]))].map(([k, a]) => [k, a.itemSize, a.array.constructor.name, createHash('md5').update(new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength)).digest('hex')].join(' '))]);
/** Moves everything off the whole numbers of the tight form and mixes the triangles, as if freshly baked: a plain file */
function fresh(parts) {
  let s = 7; const chance = () => { s = (s * 48271) % 2147483647; return s / 2147483647 - 0.5; };
  for (const g of Object.values(parts)) {
    const a = g.attributes, ix = g.index.array; for (let i = ix.length / 3 - 1; i > 0; i--) { const j = Math.floor((chance() + 0.5) * i); for (let k = 0; k < 3; k++) [ix[i * 3 + k], ix[j * 3 + k]] = [ix[j * 3 + k], ix[i * 3 + k]]; }
    const shift = a.rest ? a.position.array.map((x, i) => a.rest.array[i] - x) : null; for (const l of [a.position, ...(g.morphAttributes.position ?? [])]) for (let i = 0; i < l.array.length; i++) l.array[i] += chance() * 1e-4; shift?.forEach((d, i) => { a.rest.array[i] = a.position.array[i] + d; });
    for (let i = 0; i < (a.normal?.array.length ?? 0); i++) a.normal.array[i] += chance() * 0.01; for (let i = 0; i < (a.uv?.array.length ?? 0); i++) a.uv.array[i] += chance() * 1e-4;
  }
  return slice(pack(parts, parts.extra));
}

describe('tight files of the people', () => {
  // The files delivered on 25.12.2026 were also measured against their plain originals: node scripts/people/tight.mjs --check 88bd4d3
  it.each(files)('%s keeps its shape', (f) => {
    const now = file(f), plain = isTight(new Uint8Array(now)) ? fresh(unpack(now)) : now, { data, off, ways } = tighten(plain), again = distance(unpack(plain), unpack(slice(data)), ways);
    expect(again).toEqual(off); expect(again.position).toBeGreaterThan(0.01); for (const k in LIMIT) expect(again[k], k).toBeLessThanOrEqual(LIMIT[k]);
    expect(LIMIT.position).toBe(0.05); expect(LIMIT.normal).toBe(0.5); expect(data.length).toBeLessThan(plain.byteLength / 3);
    if (isTight(new Uint8Array(now))) expect(Buffer.from(gunzip(new Uint8Array(now))).equals(gunzipSync(Buffer.from(now)))).toBe(true);
  });

  it('sees when a person changed', () => {
    const plain = slice(pack(unpack(file('human-bero-1.bin')), { a: 1 })), { data, ways } = tighten(plain), parts = unpack(slice(data));
    parts.face.attributes.position.array[30] += 0.001; expect(distance(unpack(plain), parts, ways).position).toBeGreaterThan(0.9);
    const ix = parts.face.index.array; [ix[0], ix[1]] = [ix[1], ix[0]]; expect(() => distance(unpack(plain), parts, ways)).toThrow('triangle');
  });

  it('stays in place in movement, where the bones pull', () => {
    const plain = fresh(unpack(file('human-weaver.bin'))), { data, ways } = tighten(plain), [p, q] = [plain, slice(data)].map((b) => createHuman(unpack(b))), u = new Vector3(), v = new Vector3(); let most = 0;
    for (const what of ['carry', 'sit', 'dance']) { for (const h of [p, q]) { h.pose(1.2, doing(what, h, 1.2), 0.016); h.object.updateMatrixWorld(true); } for (const [n, { order }] of Object.entries(ways)) if (p.parts[n]) order.forEach((o, i) => { if (i % 5) return; p.parts[n].getVertexPosition(o, u); q.parts[n].getVertexPosition(i, v); most = Math.max(most, u.distanceTo(v)); }); }
    expect(most).toBeGreaterThan(0); expect(most).toBeLessThan(0.0004);
  });
});

describe('opening', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('gives the same with and without the gzip of the browser, and takes the plain form', async () => {
    const plain = slice(pack(unpack(file('human-smith-1.bin')), { a: 1 })), tight = slice(tighten(plain).data), want = flat(unpack(tight));
    expect(flat(await unpackSoon(tight))).toEqual(want); expect((await unpackSoon(tight)).extra).toEqual({ a: 1 });
    vi.stubGlobal('DecompressionStream', undefined); expect(flat(await unpackSoon(tight))).toEqual(want);
    expect(flat(await unpackSoon(plain))).toEqual(flat(unpack(plain)));
  });
  it('unpacks every kind of gzip block and refuses a broken file', () => {
    const text = Buffer.from('one god, two gods, one god again. '.repeat(300) + Array.from({ length: 3000 }, (_, i) => String.fromCharCode(33 + ((i * i) % 90))).join(''));
    for (const o of [{ level: 0 }, { level: 9 }, { strategy: 4 }, { strategy: 2 }]) expect(Buffer.from(gunzip(gzipSync(text, o))).equals(text)).toBe(true);
    const cut = file('human-smith-1.bin'); expect(() => unpack(cut.slice(0, 5000))).toThrow();
  });
});
