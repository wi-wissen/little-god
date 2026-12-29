// Worlds as files: the same comes out that went in, and nothing else gets in.
import { createHash } from 'node:crypto';
import { strToU8, unzipSync, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { place } from '../../../src/sim/editor/edit.js';
import { SHARE, canonical, fileName, identityOf, packWorld, unpackWorld } from '../../../src/sim/editor/share.js';
import { sha256 } from '../../../src/sim/editor/sha256.js';
import { startWorld } from '../../../src/sim/editor/starts.js';
import { emptyWorld, gridsOf, writeWorld } from '../../../src/sim/editor/world.js';
import { registerWorld } from '../../../src/sim/editor/land.js';
import { M } from './helper.js';

const jpeg = (w, h) => { const b = new Uint8Array(500).fill(7); b.set([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255]); b.set([0xff, 0xd9], 498); return b; }, picture = jpeg(640, 360);
const start = startWorld('island'), state = { ...start, world: { ...place(start.world, { kind: 'town', x: 330 * M, z: 256 * M, size: 'small' }).world, name: 'Tal der Löffel', about: 'Ein "Test"\nmit zwei Zeilen', story: 'event("a", night(), add_mana(5))\n' } };
const file = packWorld(state, { author: ' Ada\n ', picture }), parts = () => unzipSync(file);
const refused = (bytes, code = 'damaged') => { try { unpackWorld(bytes); } catch (e) { expect(e.name).toBe('WorldError'); expect(e.code).toBe(code); return; } throw new Error('accepted'); };
/** The file with other parts; a function changes the JSON of one of them, fix: with the right checksum */
function other(change, { fix = true, zip = {} } = {}) {
  const p = parts(), head = JSON.parse(new TextDecoder().decode(p['littlegod.json'])), doc = JSON.parse(new TextDecoder().decode(p['world.json']));
  change?.(head, doc, p);
  if (fix) head.checksum = identityOf(doc).checksum;
  return zipSync({ ...p, 'littlegod.json': strToU8(JSON.stringify(head)), 'world.json': strToU8(JSON.stringify(doc)), ...zip });
}

describe('checksum', () => {
  it('SHA-256 as everybody computes it', () => {
    for (const n of [0, 1, 55, 56, 63, 64, 65, 1000, 70001]) { const b = new Uint8Array(n).map((_, i) => (i * 31 + 7) & 255); expect(sha256(b)).toBe(createHash('sha256').update(b).digest('hex')); }
  });
  it('one way to write, name and description do not count, everything else does', () => {
    expect(canonical({ b: [1, null, 'ä"'], a: { d: 1, c: true } })).toBe('{"a":{"c":true,"d":1},"b":[1,null,"ä\\""]}');
    const doc = writeWorld(state.world, state.grids), a = identityOf(doc);
    expect(a).toEqual({ format: doc.v, checksum: expect.stringMatching(/^[0-9a-f]{64}$/), land: registerWorld(state.world, state.grids) });
    expect(identityOf({ ...Object.fromEntries(Object.entries(doc).reverse()), name: 'x', about: '' })).toEqual(a);
    for (const o of [{ story: '' }, { seed: 2 }, { things: doc.things.slice(1) }]) expect(identityOf({ ...doc, ...o }).checksum).not.toBe(a.checksum);
    // Written down so that nobody changes the format by accident: docs/WELTEN.md
    expect(identityOf(writeWorld(emptyWorld(), gridsOf(emptyWorld()))).checksum).toMatchInlineSnapshot(`"70ff1a546a70ce7e395db89ede51c414e2cf61341a4b05116c28f1de75000ce5"`);
  });
});

describe('file', () => {
  it('there and back', () => {
    const back = unpackWorld(file);
    expect(writeWorld(back.state.world, back.state.grids)).toEqual(writeWorld(state.world, state.grids));
    expect([back.author, back.picture, back.checksum]).toEqual(['Ada', picture, identityOf(writeWorld(state.world, state.grids)).checksum]);
    expect(packWorld(state, { author: 'Ada', picture })).toEqual(file);
    expect(unpackWorld(packWorld(state))).toMatchObject({ author: '', picture: null });
    expect(unpackWorld(other())).toMatchObject({ author: 'Ada' });
    expect(Object.keys(parts())).toEqual(['littlegod.json', 'world.json', 'picture.jpg']);
    expect(file.length).toBeLessThan(20_000);
  });
  it('one of our lands fits in as well', () => { const s = startWorld('lindra'), b = packWorld(s); expect(b.length).toBeLessThan(400_000); expect(unpackWorld(b).state.world).toEqual(s.world); });
  it('damaged, foreign and changed files', () => {
    refused(new Uint8Array(0)); refused(new Uint8Array(5000)); refused(strToU8('{"v":2}')); refused(file.subarray(0, file.length - 30));
    for (let i = 0; i < file.length; i += 97) { const b = file.slice(); b[i] ^= 0x55; try { const r = unpackWorld(b); expect(r.state.world).toEqual(state.world); } catch (e) { expect(e.name).toBe('WorldError'); } }
    refused(other(null, { zip: { 'evil.js': strToU8('alert(1)') } })); refused(other(null, { zip: { '../world.json': strToU8('{}') } }));
    refused(zipSync({ 'world.json': parts()['world.json'] }));
    refused(other(null, { zip: { 'picture.jpg': strToU8('<svg onload="alert(1)">'.repeat(9)) } }));
    refused(other(null, { zip: { 'picture.jpg': jpeg(60000, 60000) } })); refused(other(null, { zip: { 'picture.jpg': jpeg(0, 9) } }));
    refused(other((h, d) => { d.seed = 5; }, { fix: false }));
    refused(other((h) => { h.title = 'Else'; })); refused(other((h) => { h.format = '1'; })); refused(other((h) => { h.author = 'x'.repeat(41); })); refused(other((h) => { h.author = 'a\u202eb'; })); refused(other((h) => { h.extra = 1; }));
    refused(other((h) => { h.format = 2; }), 'newer'); refused(other((h, d) => { h.document = d.v = 99; }), 'newer');
  });
  it('unknown fields, wherever they hide', () => {
    refused(other((h, d) => { d.evil = 1; })); refused(other((h, d) => { d.things[0].evil = 1; })); refused(other((h, d) => { d.shapes[0].evil = 1; }));
    refused(other(null, { zip: { 'world.json': strToU8(new TextDecoder().decode(parts()['world.json']).replace('{', '{"__proto__":{"x":1},')) } }));
    refused(other((h, d) => { d.things = Array.from({ length: 80 }, (_, i) => ({ id: i + 1, kind: 'herd', x: 0, z: 0, species: 'deer', n: 1 })); d.next = 99; }), 'full');
  });
  it('bombs stop at the limit, also those that lie about their size', () => {
    refused(new Uint8Array(SHARE.file + 1), 'large');
    refused(zipSync({ ...parts(), 'world.json': new Uint8Array(30e6) }, { level: 9 }), 'large');
    const bomb = zipSync({ 'world.json': new Uint8Array(30e6), 'littlegod.json': parts()['littlegod.json'] }, { level: 9 }), v = new DataView(bomb.buffer);
    for (let i = 0; i < bomb.length - 46; i++) if (v.getUint32(i, true) === 0x02014b50) { v.setUint32(i + 24, 1000, true); break; }
    const from = performance.now();
    refused(bomb, 'large');
    expect(performance.now() - from).toBeLessThan(500);
    const many = Object.fromEntries(Array.from({ length: 2000 }, (_, i) => [`f${i}`, new Uint8Array(1)]));
    refused(zipSync(many));
  });
  it('names of files', () => { expect([fileName('Tal der Löffel'), fileName('../../etc'), fileName('  '), fileName('a/b:c')]).toEqual(['Tal-der-Löffel.littlegod', 'etc.littlegod', 'world.littlegod', 'abc.littlegod']); });
});
