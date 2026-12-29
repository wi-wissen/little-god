import { describe, it, expect } from 'vitest';
import * as T from 'three';
import { DAY } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { addTown } from '../../src/sim/town.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { followShift } from '../../src/render/dayTime.js';
import { source } from '../../src/render/modelSource.js';
import { Interpolator } from '../../src/render/interpolate.js';
import { PRESETS } from '../../src/render/quality.js';
import { createHand, palmful } from '../../src/render/views/hand.js';
import { createTrail } from '../../src/render/views/trail.js';
import { WISH_SHADER, createWish, tipOf } from '../../src/render/views/wish.js';

function world(tier = 'low') {
  const sim = new Sim({ land: 'empty', seed: 3 }), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500), align = new AlignMap();
  camera.position.set(256, 60, 330); camera.lookAt(256, 5, 256); camera.updateMatrixWorld(); align.update(sim, 0, true);
  const hand = { x: 256, y: 20, z: 256, at: { x: 256, y: 20, z: 256 }, pose: 'open', holding: 0, visible: false }, ctx = { scene, camera, renderer: null, quality: { ...PRESETS[tier] }, sim, world: {}, align, hand }, interp = new Interpolator(sim);
  let time = 0;
  return { sim, ctx, scene, interp, frame(view, n = 1, dt = 0.05) { for (let i = 0; i < n; i++) view.update({ dt, time: time += dt, alpha: 1, sim, pos: (id) => interp.pos(id, 1) }); } };
}
const town = (sim) => addTown(sim, { god: 0, x: 256000, z: 256000 });

describe('the clock', () => {
  it('turns forward softly within a few seconds, also over midnight', () => {
    for (const [from, to] of [[0, 2400], [4000, 300], [100, 90]]) {
      let s = from, way = 0, n = 0;
      while (s !== to && n < 1000) { const next = followShift(s, to, 1 / 60), d = (next - s + DAY) % DAY; expect(d).toBeLessThan(DAY / 20); way += d; s = next; n++; }
      expect(s).toBe(to); expect(n).toBeLessThan(240); expect(Math.round(way)).toBe((to - from + DAY) % DAY);
    }
    expect(followShift(7, 7, 0)).toBe(7);
  });
});

describe('the load in the palm', () => {
  it('grows with the amount, changes with the resource and goes with the hand', () => {
    expect(palmful(3000)).toBeGreaterThan(palmful(300) * 1.4); expect(palmful(1)).toBeGreaterThan(0.2);
    const w = world(), view = createHand(w.ctx), { hand } = w.sim.gods[0];
    w.ctx.hand.visible = true; w.frame(view, 2);
    expect(view.load).toBe(null);
    Object.assign(hand, { res: 'wood', amount: 200 }); w.frame(view, 40);
    const small = view.load.size;
    expect(view.load.res).toBe('wood');
    hand.amount = 3000; w.frame(view, 40);
    expect(view.load.size).toBeGreaterThan(small * 1.4);
    hand.res = 'ore'; w.frame(view, 5); expect(view.load.res).toBe('ore');
    Object.assign(hand, { res: '', amount: 0 }); w.frame(view, 40); expect(view.load).toBe(null);
    view.dispose(); expect(w.scene.children).toHaveLength(0);
  });
});

describe('the wish over the centre', () => {
  it('stands on the tip of the flag at every level of the pedestal', () => {
    for (const [align, level] of [[0, 0], [500, 2], [-1000, 4]]) {
      const w = world(), view = createWish(w.ctx), t = town(w.sim), ground = w.sim.terrain.heightAt(256000, 256000) / 1000, tip = tipOf(source.building('centre', t.people, level));
      w.sim.gods[0].alignment = align; w.ctx.world.pedestals = new Map([[t.id, { level, high: 0.33 * level }]]);
      t.wish = { type: 'villa', score: 500 }; w.frame(view, 20);
      const y = view.stats.from.y - ground; expect(y).toBeGreaterThanOrEqual(Math.min(tip.good.y, tip.evil.y) - 0.02); expect(y).toBeLessThanOrEqual(Math.max(tip.good.y, tip.evil.y) + 0.02);
      view.dispose();
    }
  });
  it('appears, follows the wish, can be touched, and gives way while something is built', () => {
    const w = world(), view = createWish(w.ctx), t = town(w.sim), mesh = w.scene.getObjectByName('wish'), body = w.scene.getObjectByName('wish-body');
    w.frame(view, 5); expect(mesh.visible).toBe(false); expect(w.ctx.world.floats).toEqual([]);
    t.wish = { type: 'villa', score: 500 }; w.frame(view, 20);
    expect(mesh.visible).toBe(true); expect(w.ctx.world.floats).toHaveLength(1);
    const [f] = w.ctx.world.floats, turn = body.rotation.y;
    expect(f).toMatchObject({ kind: 'wish', type: 'villa' }); expect(Math.hypot(f.x - 256, f.z - 256)).toBeLessThan(6); expect(f.y).toBeGreaterThan(w.sim.terrain.heightAt(256000, 256000) / 1000 + 10);
    w.frame(view); expect(body.rotation.y).toBeGreaterThan(turn);
    t.wish = { type: 'field', score: 500 }; w.frame(view, 30); expect(f.type).toBe('field');
    // Its foot stays over the tip of the flag, seen from the side as from above
    const { from, to } = view.stats;
    expect(to.y).toBeGreaterThan(from.y + 1);
    w.ctx.camera.position.set(256, 140, 270); w.ctx.camera.lookAt(256, 5, 252); w.ctx.camera.updateMatrixWorld(); w.frame(view);
    const seen = (v) => v.clone().project(w.ctx.camera).y;
    expect(seen(to)).toBeGreaterThan(seen(from));
    w.ctx.world.quiet = true; w.frame(view, 10); expect(mesh.visible).toBe(false); expect(w.ctx.world.floats).toHaveLength(0);
    view.dispose(); expect(w.scene.children).toHaveLength(0);
    for (const src of Object.values(WISH_SHADER)) for (const [a, b] of ['{}', '()']) expect(src.split(a).length).toBe(src.split(b).length);
  });
});

describe('tracks of the creature', () => {
  const walk = (align, tier) => {
    const w = world(tier), view = createTrail(w.ctx); town(w.sim);
    const c = addCreature(w.sim, { god: 0, species: 'lion', x: 240000, z: 270000 });
    c.align = align; c.grow = 500;
    for (let i = 0; i < 120; i++) { w.sim.move(c, 240000 + i * 250, 270000); w.interp.step(); w.frame(view); }
    return { ...w, view };
  };
  it('flowers when good, frost on scorched earth when evil, nothing in between; they fade', () => {
    const good = walk(900).view.stats, evil = walk(-900), none = walk(0).view.stats;
    expect(good.flowers).toBeGreaterThan(8); expect(good.frost).toBe(0); expect(good.burns).toHaveLength(0);
    expect(evil.view.stats.frost).toBeGreaterThan(5); expect(evil.view.stats.flowers).toBe(0); expect(evil.view.stats.burns.length).toBeGreaterThan(4);
    expect(evil.view.stats.marks).toHaveLength(0);
    expect(none.tracks).toHaveLength(0); expect(none.burns).toHaveLength(0);
    const { scene } = evil;
    expect(scene.getObjectByName('scorch').count).toBeGreaterThan(4);
    evil.frame(evil.view, 420);
    expect(evil.view.stats.burns).toHaveLength(0); expect(evil.view.stats.frost).toBe(0); expect(scene.getObjectByName('scorch').visible).toBe(false);
    evil.view.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('stay few on the lowest quality', () => {
    const { stats } = walk(-1000, 'low').view;
    expect(stats.tracks.length).toBeLessThanOrEqual(60); expect(stats.burns.length).toBeLessThanOrEqual(24);
  });
});

it('no shader treats vColor as three numbers: three 0.188 has four', () => {
  const files = import.meta.glob('../../src/render/**/*.js', { eager: true, query: '?raw', import: 'default' });
  expect(Object.keys(files).length).toBeGreaterThan(60);
  // comments may speak of it, a declaration names its own type
  for (const [name, text] of Object.entries(files)) expect(text.replace(/\/\*[^]*?\*\/|(?<![:'"`])\/\/.*/g, '').match(/(?<!vec[34] )\bvColor\b(?!\.(rgb|r|g|b|a|xyz)\b)/), name).toBe(null);
});
