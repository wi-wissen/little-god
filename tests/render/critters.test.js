import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { roadCells } from '../../src/sim/nav.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { Interpolator } from '../../src/render/interpolate.js';
import { PRESETS } from '../../src/render/quality.js';
import { BODY, castOf, MIX, MOST } from '../../src/render/critters/cast.js';
import { Ground, isDark, roofTop } from '../../src/render/critters/ground.js';
import { animalTime, bring, KINDS_OF_ANIMALS } from '../../src/render/models/folk/animals/index.js';
import { building } from '../../src/render/placeholders/buildings.js';
import { createCritters } from '../../src/render/views/critters.js';

await bring();

const DAYTIME = 1300, NIGHT = Array.from({ length: 48 }, (_, i) => i * 100).find((tick) => isDark({ tick, sys: {} }) && isDark({ tick: tick + 50, sys: {} }));
function world(tier = 'high', land = 'village', at = DAYTIME) {
  const sim = new Sim({ land }), t = sim.list('town')[0], align = new AlignMap(); sim.tick = at; align.update(sim, 0, true); roadCells(sim);
  const camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500); camera.position.set(t.x / 1000, 60, t.z / 1000 + 60); camera.lookAt(t.x / 1000, 0, t.z / 1000); camera.updateMatrixWorld();
  const ctx = { scene: new T.Scene(), camera, quality: { ...PRESETS[tier] }, sim, world: { mood: { rain: 0 } }, align, hand: { x: 0, y: 90, z: 0, visible: false } }, view = createCritters(ctx, { ready: (type) => building(type, 'lindra', 0) }), interp = new Interpolator(sim);
  // The clock stands, only the number of the tick wavers: enough for "not paused"
  let time = 0, odd = 0; const w = {
    sim, ctx, view, t,
    frame(dt = 0.1) { time += dt; animalTime.value = time; odd ^= 1; sim.tick += odd; view.update({ dt, time, alpha: 1, sim, pos: (id) => interp.pos(id, 1) }); sim.tick -= odd; },
    run(n, each) { for (let i = 0; i < n; i++) { w.frame(); each?.(i); } },
  };
  return w;
}

describe('who lives in a town', () => {
  it('is the same each time, differs between peoples, keeps to the limit and knows every kind', () => {
    const town = { id: 5, people: 'fjell' }, list = castOf('lake', town, 'high');
    expect(castOf('lake', town, 'high')).toEqual(list); expect(castOf('lake', { id: 6, people: 'fjell' }, 'high').map((c) => c.seed)).not.toEqual(list.map((c) => c.seed));
    const kinds = Object.keys(MIX).map((people) => castOf('lake', { id: 5, people }, 'high').map((c) => c.type).join()); expect(new Set(kinds).size).toBe(Object.keys(MIX).length);
    for (const people in MIX) for (const tier of ['low', 'medium', 'high']) { const c = castOf('lake', { id: 5, people }, tier); expect(c.length).toBeLessThanOrEqual(MOST[tier]); expect(new Set(c.map((x) => x.key)).size).toBe(c.length); for (const x of c) { expect(KINDS_OF_ANIMALS[x.type]).toBeTruthy(); expect(BODY[x.type]).toBeGreaterThan(0); } }
    expect(castOf('lake', town, 'high').length).toBeGreaterThanOrEqual(12); expect(castOf('lake', town, 'high', (h) => h !== 'shore').some((c) => c.type === 'gull')).toBe(false);
  });
});

describe('animals of the village', () => {
  it('live for minutes outside walls, fields and water, and the simulation stays untouched', () => {
    const w = world(), hash = w.sim.hash(), moved = new Map(), { land } = w.view.stats; w.run(1); const { all } = w.view.stats;
    expect(all.length).toBeGreaterThanOrEqual(12); expect(all.length).toBeLessThanOrEqual(25);
    const from = all.map((r) => [r.x, r.z]); let onRoad = 0, bad = 0, n = 0;
    w.run(1500, () => { for (const r of w.view.stats.all) { if (r.up) continue; n++; if (!land.free(r.x, r.z, r.body * 0.4)) bad++; if (!r.moves && land.road(r.x, r.z)) onRoad++; if (r.moves) moved.set(r.key, 1); } });
    expect(bad / n).toBeLessThan(0.002); expect(onRoad / n).toBeLessThan(0.03); expect(moved.size).toBeGreaterThan(all.length / 2);
    all.forEach((r, i) => { if (r.haunt !== 'home') expect(Math.hypot(r.x - from[i][0], r.z - from[i][1])).toBeLessThan(30); });
    expect(w.sim.hash()).toBe(hash); w.view.dispose(); expect(w.ctx.scene.children).toHaveLength(0);
  }, 60000);
  it('keeps to eight on medium and four without a fine mesh on low', () => {
    for (const [tier, n] of [['medium', 8], ['low', 4]]) { const w = world(tier); w.run(2); expect(w.view.stats.all.length).toBeLessThanOrEqual(n); expect(w.view.stats.all.length).toBeGreaterThan(2); if (tier === 'low') expect(w.view.stats.crowd.close).toBe(0); w.view.dispose(); }
  });
  it('sleeps at night and seeks a wall in the rain', () => {
    const w = world('high', 'village', NIGHT); w.run(900); const { all } = w.view.stats; expect(all.filter((r) => r.act === 'rest' && !r.moves).length / all.length).toBeGreaterThan(0.85); w.view.dispose();
    const d = world(); d.run(5); d.ctx.world.mood.rain = 1; d.run(900); const { land } = d.view.stats, dry = (r) => land.rects.some(({ b }) => [...land.eaves(b, r.body)].some((q) => Math.hypot(q[0] - r.x, q[1] - r.z) < 0.6));
    const list = d.view.stats.all.filter((r) => !r.up && !['gull', 'turtle'].includes(r.type)); expect(list.filter(dry).length / list.length).toBeGreaterThan(0.5);
    d.ctx.world.mood.rain = 0; d.run(600); expect(d.view.stats.all.some((r) => r.moves || r.act === 'eat')).toBe(true); d.view.dispose();
  }, 60000);
  it('comes to a good hand, runs from an evil one, never into a wall', () => {
    const w = world(); w.run(3); const { all, land } = w.view.stats, r = all.find((x) => x.type === 'hen'), far = () => Math.hypot(r.ox, r.oz);
    Object.assign(w.ctx.hand, { visible: true, x: r.x + 2.5, z: r.z, y: land.height(r.x, r.z) + 1 }); w.ctx.align.at = () => 0;
    let most = 0; w.run(80, () => { r.moves = false; r.until = 1e9; r.act = 'stand'; most = Math.max(most, far()); expect(land.free(r.x + r.ox, r.z + r.oz, 0)).toBe(true); }); expect(most).toBeGreaterThan(0.5);
    w.ctx.hand.visible = false; w.run(100, () => { r.moves = false; }); expect(far()).toBeLessThan(0.02); w.view.dispose();
  });
  it('stands still while the game is paused', () => {
    const w = world(); w.run(50); const at = () => w.view.stats.all.map((r) => [r.x, r.z]); w.sim.tick += 3; const frame = () => w.view.update({ dt: 0.1, time: 99, alpha: 1, sim: w.sim, pos: () => null });
    for (let i = 0; i < 8; i++) frame(); const was = at(); for (let i = 0; i < 20; i++) frame(); expect(at()).toEqual(was); w.view.dispose();
  });
  it('lends an animal to a scene and takes it back', () => {
    const w = world(); w.run(2); const { critters } = w.ctx.world, r = w.view.stats.all.find((x) => x.type === 'dog'), dog = critters.borrow('dog', r.x, r.z);
    expect(dog.id).toBe(r.key); expect(critters.borrow('dog', r.x, r.z)).toBe(null); expect(critters.borrow('horse', r.x + 500, r.z)).toBe(null);
    const [x, z] = w.view.stats.land.beside(r.x + 5, r.z, 0.5); dog.go(x, z, true); expect(dog.arrived).toBe(false); w.run(120); expect(dog.arrived).toBe(true); expect(Math.hypot(dog.at.x - x, dog.at.z - z)).toBeLessThan(1);
    dog.play('eat', 2); dog.face(1); w.run(12); expect(r.shown).toBe('eat'); expect(dog.at.yaw).toBeCloseTo(1, 1); w.run(15); expect(r.shown).toBe('stand');
    dog.free(); expect(dog.over).toBe(true); expect(dog.go(0, 0)).toBe(false); expect(critters.borrow('dog', r.x, r.z)).not.toBe(null);
    w.run(230); expect(r.loan).toBe(null); w.view.dispose(); expect(w.ctx.world.critters).toBeUndefined(); // forgotten loans end
  });
  it('finds a broad place on a roof', () => {
    const top = roofTop(building('villa', 'lindra', 0)); expect(top.y).toBeGreaterThan(2.5); expect(Math.abs(top.x)).toBeLessThan(5);
    const w = world(); w.run(3); const s = w.view.stats.all.find((r) => r.type === 'stork'); if (s) expect(s.y).toBeGreaterThan(w.view.stats.land.height(s.x, s.z) + 2.5); w.view.dispose();
  });
  it('reads the ground', () => {
    const w = world(), g = new Ground(); expect(g.read(w.sim)).toBe(true); expect(g.read(w.sim)).toBe(false); const c = w.sim.list('building').find((b) => b.type === 'centre'); expect(g.free(c.x / 1000, c.z / 1000, 0.2)).toBe(false);
    const p = g.beside(c.x / 1000, c.z / 1000, 0.3, 20); expect(g.free(p[0], p[1], 0.3)).toBe(true);
    // Round the centre, not through it
    const [x, z] = [c.x / 1000, c.z / 1000], from = g.beside(x - 9, z, 0.3), to = g.beside(x + 9, z, 0.3), way = g.way(...from, ...to, 0.3); expect(way.length).toBeGreaterThan(1); expect(way.at(-1)).toEqual(to);
    let at = from; for (const q of way) { expect(g.clear(...at, ...q, 0.25)).toBe(true); at = q; } expect(g.way(...from, x, z, 0.3)).toBe(null); w.view.dispose();
  });
});
