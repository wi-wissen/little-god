import { describe, it, expect } from 'vitest';
import { pickEntity, pickGround, sizeOf, surfaceAt } from '../../src/game/pick.js';
import { shown } from '../../src/render/near/shown.js';
import { makeSim } from './helpers.js';

const sim = makeSim(), { terrain } = sim;
const groundY = (x, z) => surfaceAt(terrain, x, z);
/** Ray from a to b */
const ray = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return { ox: a[0], oy: a[1], oz: a[2], dx: d[0] / l, dy: d[1] / l, dz: d[2] / l }; };
const eye = [256, groundY(256, 290) + 25, 290];

describe('pickGround', () => {
  it('hits the surface from many directions', () => {
    for (let i = 0; i < 40; i++) {
      const a = i * 0.7, x = 256 + Math.cos(a) * (5 + i * 3), z = 256 + Math.sin(a) * (5 + i * 3), r = ray([x + 20, 60, z + 30], [x, groundY(x, z), z]), hit = pickGround(r, terrain);
      expect(hit).not.toBeNull();
      expect(Math.abs(r.oy + r.dy * hit.s - groundY(hit.x, hit.z))).toBeLessThan(0.01);
      expect(hit.s).toBeLessThanOrEqual(Math.hypot(20, 60 - groundY(x, z), 30) + 0.01);
    }
  });
  it('hits the sea, also outside the land, and misses the sky', () => {
    expect(pickGround(ray([-50, 30, 256], [-100, 0, 256]), terrain)).toMatchObject({ y: 0 });
    expect(pickGround(ray([256, 60, 256], [300, 90, 256]), terrain)).toBeNull();
  });
  it('knows no ground from below it', () => { expect(pickGround(ray([256, -20, 256], [256, 0, 200]), terrain)).toBeNull(); });
});

describe('pickEntity', () => {
  const put = (kind, x, z, more = {}) => sim.add({ kind, x: x * 1000, z: z * 1000, rot: 0, ...more });
  const at = (x, z, up) => ray(eye, [x, groundY(x, z) + up, z]);

  it('somebody in a small scene is picked where he is seen, not where the simulation has him', () => {
    const e = put('person', 200, 200); shown.set(e.id, { x: 203, z: 201.5 });
    try { expect(pickEntity(at(203, 201.5, 0.9), sim)).toMatchObject({ id: e.id }); expect(pickEntity(at(200, 200, 0.9), sim)?.id).not.toBe(e.id); expect(pickEntity(at(203, 201.5, 0.9), sim, { skip: e.id })?.id).not.toBe(e.id); expect(pickEntity(at(203, 201.5, 0.9), sim, { kinds: ['tree'] })?.id).not.toBe(e.id); } finally { shown.clear(); }
    expect(pickEntity(at(200, 200, 0.9), sim)?.id).toBe(e.id); sim.remove(e);
  });
  it('a relic or a pile on a field comes before the field, a farmer stays himself, and the empty ground is the field', () => {
    const f = put('building', 246, 262, { type: 'field', w: 20000, d: 14000, h: 900, town: 0 }), bowl = put('relic', 246, 262, { relic: 'bowl', mass: 100 }), pile = put('pile', 250, 262, { res: 'food', amount: 60 }), man = put('person', 241, 262);
    expect(pickEntity(at(246, 262, 0.3), sim)?.id).toBe(bowl.id); expect(pickEntity(at(250, 262, 0.2), sim)?.id).toBe(pile.id);
    expect(pickEntity(at(241, 262, 0.9), sim)?.id).toBe(man.id); expect(pickEntity(at(253.5, 266, 0), sim)?.id).toBe(f.id);
    for (const e of [f, bowl, pile, man]) sim.remove(e);
  });
  it('hits things of every kind and misses beside them', () => {
    let x = 230;
    for (const [kind, more] of [['tree', { size: 1000 }], ['rock', { size: 1000 }], ['pile', { res: 'wood', amount: 500 }], ['person', {}], ['animal', {}], ['creature', { size: 300 }]]) {
      const e = put(kind, x, 256, more), { r, h } = sizeOf(e);
      expect(pickEntity(at(x, 256, h / 2), sim)?.id, kind).toBe(e.id);
      expect(pickEntity(at(x + r + 0.5, 256, h / 2), sim), kind).toBeNull();
      sim.remove(e);
      x += 8;
    }
  });
  it('is generous with a wide pointer', () => {
    const e = put('person', 256, 250);
    expect(pickEntity(at(257.6, 250, 0.9), sim)).toBeNull();
    expect(pickEntity(at(257.6, 250, 0.9), sim, { slack: 0.03 })?.id).toBe(e.id);
    expect(pickEntity(at(257.6, 250, 0.9), sim, { slack: 0.03, skip: e.id })).toBeNull();
    sim.remove(e);
  });
  it('prefers the person under a tree to its crown, and what stands in front', () => {
    const tree = put('tree', 256, 251, { size: 1000 }), man = put('person', 256, 252);
    expect(pickEntity(at(256, 252, 0.9), sim)?.id).toBe(man.id);
    expect(pickEntity(at(256, 251, 7), sim)?.id).toBe(tree.id);
    sim.remove(tree); sim.remove(man);
  });
  it('hits a rotated building by its real outline', () => {
    const e = put('building', 256, 256, { w: 20000, d: 4000, h: 5000, rot: 1024 }); // long side now along z
    expect(pickEntity(at(256, 264, 1), sim)?.id).toBe(e.id);
    expect(pickEntity(at(263, 256, 1), sim)).toBeNull();
    expect(pickEntity(at(256, 264, 1), sim, { kinds: ['tree'] })).toBeNull();
    sim.remove(e);
  });
  it('people in and behind an open building or a site can be taken, behind a house they cannot', () => {
    const g = groundY(256, 256), made = (more) => put('building', 256, 256, { w: 12000, d: 12000, h: 7000, ...more }), who = (e, slack) => pickEntity(at(e.x / 1000, e.z / 1000, 0.9), sim, { slack, open: true })?.id;
    const inside = put('person', 254, 254), behind = put('person', 256, 247);
    for (const open of [{ type: 'altar' }, { type: 'centre', h: 10000 }, { type: 'villa', site: { wood: 0 } }]) {
      const b = made(open);
      expect(who(inside, 0.03), open.type).toBe(inside.id); expect(pickEntity(at(254, 254, 0.9), sim, { slack: 0.03 }), 'an order').toMatchObject({ id: b.id }); expect(who(behind, 0.03), open.type).toBe(behind.id);
      // nobody under the finger: the building itself, also with somebody a few steps away
      expect(pickEntity(at(258.5, 258.5, 0.2), sim, { slack: 0.05, open: true }), open.type).toMatchObject({ id: b.id });
      sim.remove(b);
    }
    const town = put('town', 250, 256); expect(pickEntity(at(250, 256, 0.9), sim)).toBeNull(); sim.remove(town); // it has a place, but no body
    const flat = made({ type: 'centre', h: 10000 }), over = pickEntity(ray([256, g + 14, 290], [256, g + 5, 262]), sim, { open: true });
    expect(over?.id).not.toBe(flat.id); sim.remove(flat); // the air over the square is not the square
    const house = made({ type: 'villa' });
    expect(who(inside, 0.03)).toBe(house.id); expect(who(behind, 0.03)).toBe(house.id);
    for (const e of [house, inside, behind]) sim.remove(e);
  });
  it('does not see through a hill', () => {
    const t = makeSim();
    for (let i = 0; i < 257; i++) for (let j = 124; j < 128; j++) t.terrain.heights[j * 257 + i] = 40000;
    const e = t.add({ kind: 'person', x: 256000, z: 230000, rot: 0 }), y = t.terrain.heightAt(e.x, e.z) / 1000 + 1;
    expect(pickEntity(ray([256, y + 15, 280], [256, y, 230]), t)).toBeNull();
    expect(pickEntity(ray([256, y + 15, 215], [256, y, 230]), t)?.id).toBe(e.id);
  });
});
