import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { createHuman } from '../../src/render/models/folk/scene/human.js';
import { doing } from '../../src/render/models/folk/scene/doing.js';
import { CHILDREN, ELDERS, TEMPERS, gaitOf, stroll, temperOf, unlike } from '../../src/render/near/gait.js';
import { LIMITS, TWINS, plan } from '../../src/render/near/levels.js';
import { ENOUGH, unlike as painted, BESIDE, bearing, headOf, spread, twins } from '../../src/render/near/faces.js';
import { CAST, who } from '../../src/render/near/cast.js';
import { bodyOf } from './helpers-body.js';

const human = (n) => { const b = readFileSync(new URL(`../../public/folk/human-${n}-1.bin`, import.meta.url)); return createHuman(unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); };
const CYCLE = 1.02;
/** A walk after `way` metres, as acts.js will ask for it */
function walk(p, g, way) { const pace = doing('walk', p, 2).pos[1] / 2, t = way / (pace * g.step), o = doing('walk', p, t), z = o.pos[1]; o.pos = [0, 0]; for (const s of ['L', 'R']) { o.feet[s].p[2] -= z; o.hands[s].p.z -= z; } return stroll(o, p, g, (t / CYCLE) % 1); }

describe('gait by age and temper', () => {
  it('is the same for life, and every temper comes up about equally often', () => {
    for (const [stage, table] of [['child', CHILDREN], ['adult', TEMPERS], ['elder', ELDERS]]) {
      const n = {}; for (let id = 1; id <= 600; id++) { const t = temperOf(id, stage); expect(temperOf(id, stage)).toBe(t); n[t] = (n[t] ?? 0) + 1; expect(gaitOf(id, stage)).toEqual(gaitOf(id, stage)); }
      expect(Object.keys(n).sort()).toEqual(Object.keys(table).sort()); for (const k in n) expect(n[k], k).toBeGreaterThan(600 / Object.keys(table).length * 0.6);
    }
  });
  it('tempers are clearly different, old people slowest, evil more formal but not all alike', () => {
    for (const table of [CHILDREN, TEMPERS, ELDERS]) { const l = Object.values(table); l.forEach((a, i) => l.slice(i + 1).forEach((b) => expect(unlike(a, b)).toBeGreaterThan(0.5))); }
    const mean = (stage) => { let s = 0; for (let id = 1; id < 200; id++) s += gaitOf(id, stage).step; return s / 199; }; expect(mean('elder')).toBeLessThan(mean('child') - 0.1); expect(mean('child')).toBeLessThan(mean('adult'));
    const steps = new Set(); for (let id = 1; id < 60; id++) { const a = gaitOf(id, 'adult'), b = gaitOf(id, 'adult', { good: false }); expect(b.lean).toBeLessThanOrEqual(0.01); expect(b.arms).toBeLessThan(a.arms); expect(b.bounce).toBe(0); expect(b.step).toBe(a.step); steps.add(b.step.toFixed(2)); } expect(steps.size).toBeGreaterThan(8);
    expect(gaitOf(5, 'adult', { mood: 20 }).step).toBeLessThan(gaitOf(5, 'adult').step); expect(gaitOf(5, 'adult', { wide: 0.25 }).sway).toBeGreaterThan(gaitOf(5, 'adult').sway);
  });
  const stages = [['landlady', 'adult', TEMPERS], ['porter', 'adult', TEMPERS], ['girl', 'child', CHILDREN], ['boy', 'child', CHILDREN], ['elder', 'elder', ELDERS]].map(([n, stage, table]) => ({ n, stage, table, p: human(n) }));
  it('a foot on the ground stays where it is', () => {
    for (const { n, p, table } of stages) for (const [k, g] of Object.entries(table)) {
      let still = 0; for (let way = 1; way < 1 + doing('walk', p, CYCLE).pos[1] * g.step; way += 0.01) { const a = walk(p, g, way), b = walk(p, g, way + 0.01); for (const s of ['L', 'R']) if (a.feet[s].p[1] === 0 && b.feet[s].p[1] === 0) { still++; expect(Math.abs(b.feet[s].p[2] - a.feet[s].p[2] + 0.01), `${n} ${k} ${way.toFixed(2)}`).toBeLessThan(1e-3); } }
      expect(still).toBeGreaterThan(20);
    }
  });
  it('hands and feet get there, no arm goes through the body, nothing jumps', () => {
    const wrong = new Map();
    for (const { n, stage, p, table } of stages) { const body = bodyOf(p); for (const k of Object.keys(table)) for (const good of [true, false]) {
      let id = 1; while (temperOf(id, stage) !== k) id++;
      const g = gaitOf(id, stage, { good, wide: p.build?.[0] }), plain = { ...TEMPERS.even }; let last = null;
      for (let i = 0; i < 24; i++) {
        const o = walk(p, plain, i * 0.06); o.look = new T.Vector3(0, p.height * 0.9, 4); p.pose(i * 0.05, o); const was = body.measure(o); // some people touch their own clothes in the plain walk already
        const q = walk(p, g, i * 0.06); q.look = o.look; p.pose(i * 0.05, q); const m = body.measure(q);
        for (const b in m) { if (g.back && b === 'trunk') continue; const over = m[b] - Math.max(body.bad[b] + 0.002, was[b] + 0.004); if (over > 0) wrong.set(`${n} ${k} ${good} ${b}`, m[b].toFixed(3)); }
        if (last) for (const s of ['L', 'R']) expect(q.hands[s].p.distanceTo(last.hands[s].p)).toBeLessThan(0.12); last = q;
      }
    } }
    expect(Object.fromEntries(wrong)).toEqual({});
  });
});

describe('never two equal faces side by side', () => {
  const at = (x, z, more) => ({ x, z, set: 0, d: Math.hypot(x, z), a: bearing({ x: 0, z: 0 }, x, z), ...more });
  it('children of all peoples share a boy and a girl; everybody else has an own head', () => {
    for (const p of ['fjell', 'seidin', 'ash']) for (const c of ['boy', 'girl']) expect(headOf(`${p}-${c}`)).toBe(c); expect(headOf('landlady')).toBe('landlady'); expect(headOf('mira-9')).toBe('mira-9'); for (const n in CAST) expect(CAST[headOf(n)], n).toBeTruthy();
  });
  it('neither close together nor side by side in the picture', () => {
    const is = (a, b) => twins(a, b, TWINS); expect(is(at(0, 3), at(1, 3))).toBe(true); expect(is(at(0, 3), at(3, 3))).toBe(true); expect(is(at(-2, 3), at(2, 3, { set: 1 }))).toBe(false);
    expect(is(at(0, 3), at(0.8, 8, { set: 1 }))).toBe(true); // five metres apart, but beside each other in the picture
    expect(is(at(-3, 3), at(3, 3, { set: 1 }))).toBe(false); expect(is(at(0, 3), at(1, 30))).toBe(false); // too far to tell
  });
  it('works around the back of the circle, and who is seen gives way a little later', () => {
    const d = 8, by = (a) => ({ x: Math.sin(a) * d, z: Math.cos(a) * d, set: 1, d, a }), a = { ...by(Math.PI - 0.05), d: 3, x: 0.15, z: -3, set: 0 }; expect(twins(a, by(-Math.PI + 0.05), TWINS)).toBe(true);
    const near = { x: 0, z: 2, set: 0, d: 2, a: 0 }, edge = by(BESIDE * 0.9); expect(twins(near, edge, TWINS)).toBe(true); expect(twins(near, { ...edge, level: 1 }, TWINS)).toBe(false);
  });
  it('from some metres on another height and other colours make two persons of one head, but another head comes first', () => {
    const paint = (wool, height = 1.6) => ({ height, tint: { hair: [1, 1, 1], skin: [1, 1, 1], wool, light: 1 } }), red = paint([0.5, 0.1, 0.1]), blue = paint([0.1, 0.15, 0.4], 1.7); expect(painted(red, red)).toBe(0); expect(painted(red, paint([0.52, 0.11, 0.1]))).toBeLessThan(ENOUGH); expect(painted(red, blue)).toBeGreaterThan(ENOUGH);
    const is = (d, a, b, set = 1) => twins(at(0, d, { who: a }), at(1.6, d, { who: b, set }), TWINS); expect(is(7, red, blue)).toBe(false); expect(is(4, red, blue)).toBe(true); expect(is(7, red, red)).toBe(true); expect(is(7, red, blue, 0)).toBe(false); expect(is(7, red, { ...red }, 0)).toBe(true); expect(twins(at(0, 7, { who: red }), at(1.6, 7, { who: blue, set: 1, align: 0 }), TWINS)).toBe(true); expect(twins(at(0, 7, { who: red }), at(0.8, 7, { who: blue, set: 1 }), TWINS)).toBe(true);
    const l = [{ id: 1, person: 'weaver', ...at(0, 7, { who: red }) }, { id: 2, person: 'weaver', ...at(1.6, 7, { who: blue, set: 1 }) }]; spread(l, () => 'landlady', TWINS); expect(l.map((c) => c.person).sort()).toEqual(['landlady', 'weaver']);
  });
  it('children of two peoples are equal too: who is not known yet gets another head, both get a place', () => {
    const child = (id, person, x, more) => ({ id, person, set: id, d: 4, reach: 4, x, z: 4, a: Math.atan2(x, 4), level: 2, ...more }), heads = (...l) => { spread(l, () => 'girl', TWINS); expect(plan(l, LIMITS.high).map((c) => c.id).sort()).toEqual([1, 2]); return l.map((c) => c.person); };
    expect(heads(child(1, 'fjell-boy', 0), child(2, 'ash-boy', 0.5))).toEqual(['fjell-boy', 'girl']); expect(heads(child(1, 'fjell-boy', 0), child(2, 'ash-girl', 0.5))).toEqual(['fjell-boy', 'ash-girl']);
    expect(heads(child(1, 'soldier-ash-bow', 0, { soldier: true }), child(2, 'soldier-ash-bow', 0.5, { soldier: true }))).toEqual(['soldier-ash-bow', 'soldier-ash-bow']);
  });
  it('a twin who comes near gets another head, if there is one; who was seen finely made keeps the own one', () => {
    const args = (id) => ({ id, people: 'lindra', sex: 1, years: 30, type: 'woman', variant: 0, seed: 0.3 }), all = ['landlady', 'weaver', 'fisher'], again = (c, avoid) => who({ ...args(c.id), avoid })?.person ?? null, one = (id, x, more) => ({ id, person: 'weaver', set: 0, x, z: 3, d: Math.hypot(x, 3), a: Math.atan2(x, 3), ...more });
    const l = [one(1, 0), one(2, 0.8), one(3, 1.5), one(4, 2.2)]; spread(l, again, TWINS); expect(new Set(l.slice(0, 3).map((c) => c.person)).size).toBe(3); expect(all).toContain(l[3].person); expect(l[0].person).toBe('weaver');
    const m = [one(1, 0), one(2, 0.8, { fine: true })]; spread(m, again, TWINS); expect(m[1].person).toBe('weaver'); expect(m[0].person).not.toBe('weaver');
    // A speaker of the story keeps the own head, though somebody else was seen finely made before
    const s = [one(1, 0, { fine: true, level: 2 }), one(2, 0.8, { named: true, fine: true })]; spread(s, again, TWINS); expect(s[1].person).toBe('weaver'); expect(s[0].person).not.toBe('weaver');
    expect(who({ ...args(5), avoid: new Set(all) })).toBe(null); for (let id = 1; id < 40; id++) expect(who(args(id))).toEqual(who({ ...args(id), avoid: new Set() }));
  });
});
