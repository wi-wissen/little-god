import { readFileSync, readdirSync } from 'node:fs';
import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { bend, freePose, fromRod, gripOf, handOf, heldBy, HOLDS, PALM, SIZE, skinOf } from '../../src/render/models/folk/scene/grip.js';
import { createHuman } from '../../src/render/models/folk/scene/human.js';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { play } from '../../src/render/near/acts.js';
import { clasp, createLoad, needed, placeTool, sizeOfLoad } from '../../src/render/near/loads.js';

const DIR = new URL('../../public/folk/', import.meta.url), load = (n) => { const b = readFileSync(new URL(`${n}.bin`, DIR)); return createHuman(unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); };
const NAMES = readdirSync(DIR).filter((f) => /^human-.*(?<!-1)\.bin$/.test(f)).map((f) => f.slice(0, -4)), WHO = ['landlady', 'porter', 'girl', 'oda', 'seidin-priest', 'soldier-ash-bow', 'fjell-herder'].map((n) => `human-${n}`);
const people = Object.fromEntries(WHO.map((n) => [n, load(n)])), hands = WHO.flatMap((n) => ['L', 'R'].map((s) => ({ n, s, h: handOf(people[n].joints, s) })));
/** Shares of the length of a hand (about 7 mm for 0.1 with an adult's 7 cm) */
const CLOSE = 0.1, DEEP = 0.06;
const mm = (p, s) => p.bones[`hand${s}`].getWorldPosition(new Vector3());

describe('hands that hold', () => {
  it.each([['thin handle', 0.009], ['hammer', 0.0138], ['pick', 0.0158], ['mug', 0.0425]])('close with every finger on the surface: %s', (_, r) => {
    for (const { n, s, h } of hands) { const g = gripOf(h, { r }), rod = { at: g.at, axis: g.axis, r: g.r }; for (let i = 0; i < 4; i++) { const gaps = skinOf(h, g.pose, i).map((p) => fromRod(rod, p)), who = `${n} ${s} finger ${i}`; expect(Math.min(...gaps), who).toBeLessThan(CLOSE); expect(Math.min(...gaps), who).toBeGreaterThan(-DEEP); } }
  });
  it('lets no finger go through the palm, even in a fist', () => {
    for (const { n, s, h } of hands) for (const r of [0, 0.009, 0.0145]) for (let i = 0; i < 4; i++) for (const p of skinOf(h, gripOf(h, { r }).pose, i).slice(3)) if (p[0] < 1) expect(p[1], `${n} ${s} ${i} ${r}`).toBeGreaterThan(PALM - DEEP);
  });
  it('puts the thumb on the other side of the shaft than the finger tips', () => {
    for (const { n, s, h } of hands) { const g = gripOf(h, { r: 0.0425 }), side = (p) => p[0] - g.at[0], tip = skinOf(h, g.pose, 4).at(-1); expect(fromRod({ at: g.at, axis: g.axis, r: g.r }, tip), `${n} ${s}`).toBeGreaterThan(-DEEP); expect(Math.min(...[0, 1, 2].map((i) => side(skinOf(h, g.pose, i).at(-1)))) - side(tip), `${n} ${s}`).toBeGreaterThan(0.1); }
  });
  it('lies along large things and pinches a thread between two tips', () => {
    for (const { n, s, h } of hands) {
      const g = gripOf(h, { kind: 'lay', r: 0.13 }), rod = { at: [g.at[0], g.at[1] + g.r, 0], axis: g.axis, r: g.r }; for (let i = 0; i < 4; i++) expect(Math.abs(Math.min(...skinOf(h, g.pose, i).map((p) => fromRod(rod, p)))), `${n} ${s} ${i}`).toBeLessThan(CLOSE);
      const k = gripOf(h, { kind: 'pinch', r: 0.002 }), far = (i) => Math.min(...skinOf(h, k.pose, i).slice(-3).map((p) => Math.hypot(...p.map((x, j) => x - k.at[j])))); for (const i of [0, 1, 4]) expect(far(i), `${n} ${s} pinch ${i}`).toBeLessThan(0.2);
    }
  });
  it('is the same every time and nearly the same for left and right', () => {
    for (const n of WHO) { const [a, b, c] = ['L', 'R', 'L'].map((s) => gripOf(handOf(people[n].joints, s), { r: 0.0138 }).pose); expect(c).toEqual(a); a.slice(0, 16).forEach((x, i) => expect(Math.abs(x - b[i]), `${n} ${i}`).toBeLessThan(0.12)); }
  });
});

describe('hands that hold nothing', () => {
  it('rest loosely bent, the fingers side by side', () => {
    for (const { h } of hands) { const rest = freePose(h, 0.4), flat = freePose(h, 0), open = freePose(h, 0.1, 1); expect(rest).toHaveLength(SIZE); const slopes = (p) => [0, 4, 8, 12].map((i) => p[i]), wide = (p) => slopes(p)[0] - slopes(p)[3]; expect(wide(rest)).toBeLessThan(0.16); expect(wide(open)).toBeGreaterThan(0.4); const shut = freePose(h, 0.2, -1), tips = [0, 1, 2, 3].map((i) => skinOf(h, shut, i).at(-1)[2]); for (const i of [0, 1, 2]) { expect(tips[i] - tips[i + 1]).toBeLessThan(0.2); expect(tips[i] - tips[i + 1]).toBeGreaterThan(0.1); } for (const o of [1, 5, 9, 13]) for (let j = 0; j < 3; j++) { expect(rest[o + j]).toBeGreaterThan(flat[o + j]); expect(rest[o + j]).toBeLessThan(1); } }
  });
});

describe('the thumb of an empty hand', () => {
  it('goes neither through the fingers nor through the palm', () => {
    for (const { n, s, h } of hands) for (const curl of [0, 0.2, 0.4, 0.7, 1]) { const pose = freePose(h, curl), tip = skinOf(h, pose, 4); for (const p of tip) { if (p[0] < 0.95 && p[2] < 0.3) expect(p[1], `${n} ${s} ${curl}`).toBeGreaterThan(PALM - 0.1); for (let i = 0; i < 4; i++) for (const q of skinOf(h, pose, i)) expect(Math.hypot(...p.map((x, k) => x - q[k])), `${n} ${s} ${curl} ${i}`).toBeGreaterThan(0.05); } }
  });
});

describe('people and their things', () => {
  it('bend their bones as the numbers say, on both sides', () => {
    for (const { n, s, h } of hands) { const p = people[n], g = gripOf(h, { r: 0.0138 }); p.pose(0, { plain: true, hands: { [s]: { p: new Vector3(0, 1, 0.3), f: new Vector3(0, 0, 1), n: new Vector3(0, -1, 0), hold: { r: 0.0138 } } } }); bend(h, p.bones, g.pose); p.object.updateMatrixWorld(true);
      const M = new Matrix4().copy(p.bones[`hand${s}`].matrixWorld).invert(), tip = p.bones[`f1c${s}`].getWorldPosition(new Vector3()).applyMatrix4(M), own = [h.f, h.n, h.t].map((u) => tip.dot(new Vector3(...u)) / h.len); expect(own[1], `${n} ${s} bends to the palm`).toBeGreaterThan(0.2); expect(own[0]).toBeLessThan(1.7); }
  });
  it('every file has hands of the one shape the measures are made for', () => {
    for (const n of NAMES) { const b = readFileSync(new URL(`${n}.bin`, DIR)), J = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).extra.joints; for (const s of ['L', 'R']) { const h = handOf(J, s), g = gripOf(h, { r: 0.0138 }), rod = { at: g.at, axis: g.axis, r: g.r }; for (let i = 0; i < 4; i++) { const d = Math.min(...skinOf(h, g.pose, i).map((p) => fromRod(rod, p))); expect(d, `${n} ${s} ${i}`).toBeLessThan(CLOSE); expect(d, `${n} ${s} ${i}`).toBeGreaterThan(-DEEP); } } }
  }, 120_000);
  it('have tools, jug and lantern in the fist, not beside it', () => {
    for (const n of ['human-landlady', 'human-porter', 'human-girl']) for (const act of ['hammer', 'harvest', 'chop', 'mine', 'pour', 'drink']) {
      const p = people[n], state = { since: 1, way: 0, seed: 0.3, good: true, child: false, hand: false, mood: 60, lantern: 0, gait: null }, o = play(act, p, { ...state, t: 1 }); p.pose(1, o);
      for (const it of needed(o.things, false)) { if (!HOLDS[it.kind]) continue; const g = createLoad(it.kind), h = handOf(p.joints, it.hand), k = gripOf(h, heldBy(o, it.hand, p.height / 1.68)); placeTool(g, it, o, p); const d = mm(p, it.hand).distanceTo(g.position), want = Math.hypot(...k.at) * h.len; expect(Math.abs(d - want), `${n} ${act} ${it.kind}`).toBeLessThan(0.02); }
    }
  });
  it('lay both hands on what they carry', () => {
    for (const n of ['human-landlady', 'human-porter', 'human-girl']) for (const kind of ['basket', 'log', 'sack']) { const p = people[n], o = clasp(play('hold', p, { t: 1, since: 1, way: 0, seed: 0.3, good: true, child: false, hand: false, mood: 60, lantern: 0, gait: null }), p, kind); for (const s of ['L', 'R']) { expect(o.hands[s].hold, `${n} ${kind} ${s}`).toBeTruthy(); expect(o.hands[s].p.distanceTo(o.grip)).toBeLessThan(0.25 * sizeOfLoad(p)); } }
  });
});
