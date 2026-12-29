// People who share a place in the simulation stand beside each other in the picture.
import { afterEach, describe, expect, it } from 'vitest';
import { APART, Apart } from '../../src/render/near/apart.js';
import { shown } from '../../src/render/near/shown.js';
import { isOpenType } from '../../src/sim/navgrid.js';
import { Sim } from '../../src/sim/sim.js';

afterEach(() => shown.clear());
const at = (id, x = 10, z = 10, may = true) => ({ id, x, z, may }), anywhere = () => true;
const places = (a, list) => list.map((p) => { const o = a.all.get(p.id); return [p.x + o.tx, p.z + o.tz]; }), least = (l) => { let n = 9; l.forEach((p, i) => l.slice(0, i).forEach((q) => { n = Math.min(n, Math.hypot(p[0] - q[0], p[1] - q[1])); })); return n; };

describe('beside each other', () => {
  it('nobody is moved without need, two on one spot part, and nobody goes further than half a metre', () => {
    const a = new Apart(anywhere), far = [at(1), at(2, 12)]; a.step(far, true); expect(a.at(1, 0.1)).toBe(null); expect(a.at(2, 0.1)).toBe(null);
    for (const n of [2, 3, 5]) { const b = new Apart(anywhere), l = Array.from({ length: n }, (_, i) => at(i + 1)); b.step(l, true); const got = places(b, l); expect(got[0]).toEqual([10, 10]); expect(least(got), String(n)).toBeGreaterThan(n < 5 ? 0.35 : 0.25); for (const [x, z] of got) expect(Math.hypot(x - 10, z - 10)).toBeLessThanOrEqual(APART.most + 1e-9); }
  });
  it('the place follows the number, not the order, and is kept while others come and go', () => {
    const l = [at(4), at(7), at(9)], a = new Apart(anywhere), b = new Apart(anywhere); a.step(l, true); b.step([...l].reverse(), true); expect(places(a, l)).toEqual(places(b, l));
    const was = places(a, l).slice(1); a.step([at(7), at(9)]); a.step([at(7), at(9), at(20)]); a.step([at(7), at(9), at(20)]); expect(places(a, [at(7), at(9)])).toEqual(was); expect(a.all.has(4)).toBe(false);
  });
  it('goes there and back softly: never a jump, and no trembling when the way goes on', () => {
    const a = new Apart(anywhere); a.step([at(1), at(2)]); a.step([at(1), at(2)]); expect(a.all.get(2).calm).toBe(1); let last = 0;
    for (let i = 0; i < 90; i++) { const o = a.at(2, 1 / 60), d = Math.hypot(o.x, o.z); expect(d).toBeGreaterThanOrEqual(last); expect(d - last).toBeLessThanOrEqual(APART.speed / 60 + 1e-9); last = d; } expect(last).toBeGreaterThan(0.3);
    for (let i = 0; i < 120; i++) { if (i % 6 === 0) a.step([at(1), at(2, 10 + i * 0.02)]); const o = a.at(2, 1 / 60), d = o ? Math.hypot(o.x, o.z) : 0; expect(d).toBeLessThanOrEqual(last); expect(last - d).toBeLessThanOrEqual(APART.speed / 60 + 0.005); last = d; } expect(last).toBe(0);
  });
  it('who walks, fights or hangs in the hand is left alone', () => { const a = new Apart(anywhere), l = [at(1), at(2, 10, 10, false)]; a.step(l, true); a.step(l); expect(a.at(2, 1)).toBe(null); });
  it('only where one can stand: with no room at all he stays', () => {
    const a = new Apart((x) => x >= 10), l = [at(1), at(2), at(3)]; a.step(l, true); for (const [x] of places(a, l)) expect(x).toBeGreaterThanOrEqual(10); expect(least(places(a, l))).toBeGreaterThan(0.2);
    const b = new Apart(() => false); b.step(l, true); expect(places(b, l)).toEqual([[10, 10], [10, 10], [10, 10]]);
  });
  it('hand and camera find him where he is seen; what the scenes wrote stays theirs', () => {
    const a = new Apart(anywhere); a.show(5, 1, 2); expect(shown.get(5)).toEqual({ x: 1, z: 2 }); a.hide(5); expect(shown.has(5)).toBe(false); const scene = { x: 3, z: 4 }; shown.set(6, scene); a.hide(6); expect(shown.get(6)).toBe(scene); a.show(5, 1, 2); a.clear(); a.step([at(5)]); a.show(5, 1, 2); a.step([]); expect(shown.has(5)).toBe(false);
  });
  it('in a village at work hardly anybody stands inside of somebody else any more, and nobody in a house', () => {
    const S = new Sim({ land: 'cove', seed: 1, options: { story: 1 } }), house = (x, z) => S.near(Math.round(x * 1000), Math.round(z * 1000), 30000, 'building').some((b) => { if (isOpenType(b.type)) return false; const r = (b.rot * Math.PI) / 2048, s = Math.sin(r), c = Math.cos(r), dx = x * 1000 - b.x, dz = z * 1000 - b.z; return Math.abs(dx * c - dz * s) < b.w / 2 && Math.abs(dz * c + dx * s) < b.d / 2; }), a = new Apart((x, z) => !house(x, z));
    let before = 0, after = 0; const close = (l) => { let n = 0; l.forEach((p, i) => l.slice(0, i).forEach((q) => { if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.25) n++; })); return n; };
    for (let i = 0; i < 1500; i++) { S.step(); const l = [...S.all('person')].filter((p) => !p.door).map((p) => ({ id: p.id, x: p.x / 1000, z: p.z / 1000, may: p.job !== 'soldier' })); a.step(l, !i); if (i % 50 === 0) { const calm = l.filter((p) => a.all.get(p.id).calm); before += close(calm.map((p) => [p.x, p.z])); after += close(places(a, calm)); for (const p of calm) { const o = a.all.get(p.id); if (o.tx || o.tz) expect(house(p.x + o.tx, p.z + o.tz)).toBe(false); } } }
    expect(before).toBeGreaterThan(20); expect(after).toBeLessThan(before * 0.1);
  });
});
