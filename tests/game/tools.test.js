import { describe, it, expect, beforeEach } from 'vitest';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { newHud } from '../../src/game/hud.js';
import { ToolBox } from '../../src/game/tools/index.js';
import { StrokeMeter, orderCreature } from '../../src/game/tools/creature.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import { rotate } from '../../src/sim/fixed.js';
import { checkPlace } from '../../src/sim/systems/build.js';
import { snapToField, snapToRoad } from '../../src/game/tools/snap.js';
import { addTown, addBuilding, addPerson } from '../../src/sim/town.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { Sim } from '../../src/sim/sim.js';
import { SIGNS } from '../../src/game/signs.js';
import { makeEngine } from './helpers.js';

const L = { buttons: 1 }, T = { pointerType: 'touch', buttons: 1 };
/** Engine with the real rules; everything sent is logged */
function engine() {
  const sim = new Sim({ land: 'empty', seed: 3 }), g = makeEngine({ sim, dist: 70 });
  sim.log = [];
  const send = sim.command.bind(sim);
  sim.command = (c) => { sim.log.push(c); send(c); };
  g.sent = () => sim.log.filter((c) => c.type !== 'hand');
  g.hud = newHud();
  g.select = (id) => { if (!orderCreature(g, id)) g.hud.selected = id; };
  g.listeners = {};
  g.tools = new ToolBox(g, { addEventListener: (t, f) => { g.listeners[t] = f; }, removeEventListener: (t) => { delete g.listeners[t]; } });
  g.sceneParts = () => g.tools.tool?.ghost.parts.size ?? 0;
  g.key = (code) => { let used = false; g.listeners.keydown({ code, target: null, preventDefault() {}, stopImmediatePropagation() { used = true; } }); return used; };
  g.town = addTown(sim, { god: 0, x: 256000, z: 256000 });
  sim.step();
  return g;
}
const drag = (g, a, b, more = L, n = 8) => {
  g.fire('pointermove', ...a); g.fire('pointerdown', ...a, more);
  for (let i = 1; i <= n; i++) { g.time += 16; g.fire('pointermove', a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, more); }
  g.fire('pointerup', ...b, { ...more, buttons: 0 });
};
const at = (g, x, z) => g.screen(x, g.sim.terrain.heightAt(x * 1000, z * 1000) / 1000, z);
const near = (cmd, x, z, by = 1500) => { expect(Math.abs(cmd.x - x * 1000)).toBeLessThan(by); expect(Math.abs(cmd.z - z * 1000)).toBeLessThan(by); };

let g;
beforeEach(() => { g = engine(); });

describe('building', () => {
  it('the outline follows the mouse, a click builds and ends the tool', () => {
    g.tools.place('villa');
    expect(g.hud.toolInfo).toMatchObject({ name: 'build', type: 'villa', placed: false, confirm: false });
    g.fire('pointermove', ...at(g, 240, 262));
    g.tools.refresh();
    expect(g.hud.toolInfo.placed).toBe(true);
    drag(g, at(g, 240, 262), at(g, 240, 262));
    const [cmd, ...rest] = g.sent();
    expect(rest).toEqual([]);
    expect(cmd).toMatchObject({ type: 'build', building: 'villa', god: 0 });
    near(cmd, 240, 262);
    expect([cmd.x, cmd.z, cmd.rot].every(Number.isSafeInteger)).toBe(true);
    expect(g.hud.tool).toBe('');
    expect(g.handControl.tool).toBe(null);
  });
  it('Shift goes on building, Q and E turn, Escape ends', () => {
    g.tools.place('villa');
    g.fire('pointermove', ...at(g, 240, 262));
    const rot = g.tools.tool.at.rot;
    expect(g.key('KeyQ')).toBe(true);
    expect(g.tools.tool.at.rot).toBe((rot + 128) % 4096);
    drag(g, at(g, 240, 262), at(g, 240, 262), { ...L, shiftKey: true });
    expect(g.sent()).toHaveLength(1);
    expect(g.hud.tool).toBe('build');
    expect(g.key('Escape')).toBe(true);
    expect(g.hud.tool).toBe('');
    expect(g.key('KeyQ')).toBe(false);
  });
  it('with a finger the outline waits for the tick; dragging takes it along, two fingers give it back to the camera', () => {
    g.tools.place('villa', { touch: true });
    expect(g.hud.toolInfo).toMatchObject({ placed: true, touch: true, confirm: true });
    const { tool } = g.tools, before = { ...tool.at };
    const p = at(g, before.x / 1000, before.z / 1000);
    drag(g, p, [p[0] + 100, p[1] + 40], T);
    expect(g.sent()).toEqual([]);
    // still on the town centre: red, and the tick builds nothing
    expect(g.hud.toolInfo.code).toBe('err.build.space');
    g.tools.confirm();
    expect(g.sent()).toEqual([]);
    expect(g.hud.tool).toBe('build');
    drag(g, at(g, tool.at.x / 1000, tool.at.z / 1000), at(g, 266, 276), T);
    g.tools.refresh();
    expect(g.hud.toolInfo.code).toBe('');
    expect(tool.at.x).toBeGreaterThan(before.x + 1000);
    const kept = { ...tool.at };
    g.fire('pointerdown', 300, 300, T); g.fire('pointermove', 340, 340, T); g.fire('pointerdown', 600, 600, { ...T, pointerId: 2 });
    expect(tool.at).toEqual(kept);
    g.tools.confirm();
    expect(g.sent()).toHaveLength(1);
    expect(g.sent()[0]).toMatchObject({ x: kept.x, z: kept.z });
    expect(g.hud.tool).toBe('');
  });
  it('pulled out of the menu: let go in the world builds, over the menu it is dropped', () => {
    const [x, y] = at(g, 240, 262), ev = { clientX: x, clientY: y, pointerType: 'mouse', timeStamp: 5000 };
    g.tools.place('villa'); g.tools.pull(ev); g.tools.drop({ ...ev, timeStamp: 5020 }, false);
    expect(g.sent()).toEqual([]); expect(g.hud.tool).toBe('');
    g.tools.place('villa'); g.tools.pull(ev); g.tools.drop({ ...ev, timeStamp: 5020 }, true);
    expect(g.sent()).toHaveLength(1);
    near(g.sent()[0], 240, 262);
  });
  it('turns its door to a road nearby', () => {
    g.sim.command({ type: 'road', god: 0, x0: 230000, z0: 280000, x1: 280000, z1: 280000 });
    g.sim.step();
    const north = snapToRoad(g.sim, 250000, 270000, BUILDINGS.villa.d), south = snapToRoad(g.sim, 250000, 290000, BUILDINGS.villa.d);
    expect(Math.min(north.rot, 4096 - north.rot)).toBeLessThan(40);
    expect(Math.abs(south.rot - 2048)).toBeLessThan(40);
    expect(north.z).toBeLessThan(276000); expect(north.z).toBeGreaterThan(270000);
    expect(Math.abs(north.x - 250000)).toBeLessThan(600);
    expect(snapToRoad(g.sim, 250000, 240000, BUILDINGS.villa.d)).toBe(null);
  });
  it('joins a partial side on a drag and submits the same L shown in the preview', () => {
    g.sim.cache.influence = null;
    addBuilding(g.sim, g.town, 'field', 256000, 290000, 0, { w: 24000, d: 12000 });
    g.tools.place('field');
    const t = g.tools.tool;
    t.setRot(0); t.down({ x: 255.6, z: 295.6 }, null, L); t.stretch(267600, 311600);
    expect(t.at).toEqual({ x: 262000, z: 304000, rot: 0, w: 12000, d: 16000 });
    expect(t.code).toBe('');
    t.confirm();
    expect(g.sent()[0]).toMatchObject(t.at);
  });
  it.each([83, 512, 1221])('joins a rotated field without intersecting it (%i)', (rot) => {
    g.sim.cache.influence = null;
    const b = addBuilding(g.sim, g.town, 'field', 256000, 290000, rot, { w: 24000, d: 12000 });
    const off = rotate(17600, 0, rot), p = { x: b.x + off.x, z: b.z + off.z, w: 12000, d: 12000, rot };
    const q = snapToField(g.sim, p);
    expect(Math.hypot(q.x - b.x, q.z - b.z)).toBeCloseTo(18000, -1);
    expect(checkPlace(g.sim, 0, 'field', q.x, q.z, rot, p.w, p.d)).toBeNull();
  });
  it('shows the slope error during the drag, with the rim following the hill', () => {
    const land = g.sim.terrain;
    g.sim.cache.influence = null;
    for (let i = 0; i < land.heights.length; i++) land.heights[i] = 3000 + Math.max(0, i % 257 - 128) * 900;
    g.tools.place('field');
    const t = g.tools.tool;
    t.setRot(0); t.down({ x: 242, z: 285 }, null, L); t.stretch(252000, 297000);
    const mesh = t.ghost.parts.get('foot').mesh;
    expect(mesh.material.uniforms.bad.value).toBe(0);
    t.stretch(266000, 297000);
    expect(t.code).toBe('err.build.slope');
    expect(mesh.material.uniforms.bad.value).toBe(1);
    const { position: p, glow } = mesh.geometry.attributes;
    for (let i = 0; i < p.count; i++) if (glow.getX(i) > 0) expect(p.getY(i)).toBeCloseTo(land.heightAt(p.getX(i) * 1000, p.getZ(i) * 1000) / 1000 + 0.22, 3);
    expect(t.confirm()).toBe(false); expect(g.sent()).toHaveLength(0);
  });
  it('fields are drawn as a rectangle in whole metres', () => {
    g.sim.cache.influence = null; // the corner lies beyond the border
    g.tools.place('field');
    drag(g, at(g, 216, 262), at(g, 240, 280));
    const [cmd] = g.sent();
    expect(cmd).toMatchObject({ type: 'build', building: 'field' });
    expect(cmd.w).toBeGreaterThanOrEqual(22000); expect(cmd.w).toBeLessThanOrEqual(26000);
    expect(cmd.d).toBeGreaterThanOrEqual(16000); expect(cmd.d).toBeLessThanOrEqual(20000);
    expect(cmd.w % 1000).toBe(0);
    near(cmd, 228, 271);
  });
});

describe('roads and demolishing', () => {
  it('a drag is a road, a tap is none', () => {
    g.tools.start('road');
    drag(g, at(g, 235, 275), at(g, 262, 275));
    expect(g.sent().map((c) => c.type)).toEqual(['road']);
    g.sim.step();
    expect(g.sim.events.some((e) => e.type === 'road')).toBe(true);
    drag(g, at(g, 240, 285), at(g, 240, 285));
    expect(g.sent()).toHaveLength(1);
    expect(g.hud.tool).toBe('road');
  });
  it('long roads are sent in pieces', () => {
    g.tools.start('road');
    const { tool } = g.tools;
    tool.from = { x: 200000, z: 200000 }; tool.to = { x: 330000, z: 200000 };
    const p = tool.pieces();
    expect(p).toHaveLength(3);
    expect(p[0].x1).toBe(p[1].x0); expect(p.at(-1).x1).toBe(330000);
  });
  it('the eraser rubs along the way', () => {
    g.sim.command({ type: 'road', god: 0, x0: 230000, z0: 275000, x1: 270000, z1: 275000 }); g.sim.step(); g.sim.log.length = 0;
    g.tools.start('unroad');
    drag(g, at(g, 240, 275), at(g, 256, 275));
    expect(g.sent().length).toBeGreaterThan(3);
    expect(g.sent().every((c) => c.type === 'unroad' && Number.isSafeInteger(c.x))).toBe(true);
  });
  it('demolishing needs a tap and a confirmation', () => {
    const b = addBuilding(g.sim, g.town, 'villa', 240000, 270000);
    g.sim.check = () => null; // the building rules may still be missing
    g.tools.start('demolish');
    drag(g, g.on(b, 2), g.on(b, 2));
    expect(g.sent()).toEqual([]);
    expect(g.hud.toolInfo).toMatchObject({ target: b.id, type: 'villa', confirm: true });
    g.tools.confirm();
    expect(g.sent()).toEqual([{ type: 'demolish', god: 0, target: b.id }]);
    expect(g.hud.toolInfo.target).toBe(0);
  });
});

describe('creature', () => {
  let c;
  beforeEach(() => { c = addCreature(g.sim, { x: 256000, z: 280000 }); g.hud.creature = { id: c.id }; });
  it('selected, it obeys taps: go there, use that; people can still be looked at', () => {
    const [x, y] = at(g, 240, 280);
    drag(g, [x, y], [x, y]);
    expect(g.sent()).toEqual([]);
    g.hud.selected = c.id; g.tools.refresh();
    g.time += 1000;
    drag(g, [x, y], [x, y]);
    expect(g.sent()[0]).toMatchObject({ type: 'creatureGo' });
    near(g.sent()[0], 240, 280);
    expect(g.hud.selected).toBe(c.id);
    const tree = g.put('tree', 246, 272, { species: 'oak', size: 900 });
    g.time += 1000;
    drag(g, g.on(tree, 3), g.on(tree, 3));
    expect(g.sent()[1]).toMatchObject({ type: 'creatureUse', target: tree.id });
    expect(g.key('Escape')).toBe(true);
    expect(g.hud.selected).toBe(0);
    // the plain hand again: it only strokes, and a tap on the ground orders nothing any more
    expect([g.handControl.tool === g.tools.ambient, g.hud.tool]).toEqual([true, '']);
    g.time += 1000; g.fire('pointermove', x, y); g.fire('pointerdown', x, y, L);
    expect(g.handControl.act).toBe('land');
    g.fire('pointerup', x, y);
    expect(g.sent()).toHaveLength(2);
  });
  it('the blanket goes to a place or a building', () => {
    g.hud.selected = c.id;
    g.tools.start('blanket');
    expect(g.hud.selected).toBe(c.id);
    drag(g, at(g, 244, 290), at(g, 244, 290));
    expect(g.sent()[0]).toMatchObject({ type: 'creatureLeash' });
    expect(g.sent()[0].target).toBeUndefined();
    expect(g.hud.tool).toBe('');
    g.tools.start('blanket');
    const b = addBuilding(g.sim, g.town, 'villa', 236000, 270000);
    drag(g, g.on(b, 2), g.on(b, 2));
    expect(g.sent()[1]).toEqual({ type: 'creatureLeash', god: 0, target: b.id });
  });
  it('a press on it strokes, beside it the land moves as always', () => {
    g.hud.selected = c.id; g.tools.refresh();
    const [x, y] = g.on(c, 1);
    g.fire('pointermove', x, y); g.fire('pointerdown', x, y, L);
    for (let i = 1; i <= 80; i++) { g.time += 16; g.fire('pointermove', x + Math.sin(i / 6) * 12, y, L); }
    g.fire('pointerup', x, y);
    const sent = g.sent();
    expect(sent.length).toBeGreaterThan(1);
    expect(sent.every((k) => k.type === 'stroke' && k.amount > 0)).toBe(true);
    const sum = sent.reduce((a, k) => a + k.amount, 0);
    expect(sum).toBeGreaterThan(60); expect(sum).toBeLessThanOrEqual(130);
    const far = at(g, 240, 280);
    g.fire('pointermove', ...far); g.fire('pointerdown', ...far, L);
    expect(g.handControl.act).toBe('land');
  });
  describe('not selected', () => {
    /** Slowly to and fro on the creature; the time between two events is that of a frame */
    const rub = (more, n = 80) => { const [x, y] = g.on(c, 1); g.fire('pointermove', x, y, { ...more, buttons: 0 }); g.fire('pointerdown', x, y, more); for (let i = 1; i <= n; i++) { g.time += 16; g.fire('pointermove', x + Math.sin(i / 6) * 14, y, more); } return [x, y]; };
    const eye = () => [g.rig.x, g.rig.z, g.rig.dist, g.rig.yaw].map((v) => Math.round(v * 1000));
    beforeEach(() => { g.hud.selected = 0; g.tools.refresh(); });
    it.each([['mouse', L], ['finger', T]])('a press and drag on it strokes and leaves the picture alone: %s', (_, how) => {
      const before = eye(), [x, y] = rub(how);
      g.frames(3);
      g.fire('pointerup', x, y, { ...how, buttons: 0 });
      expect(g.sent().length).toBeGreaterThan(1);
      expect(g.sent().every((k) => k.type === 'stroke' && k.amount > 0)).toBe(true);
      expect([eye(), g.hud.selected]).toEqual([before, 0]);
    });
    it.each([['mouse', L], ['finger', T]])('a fast swipe nudges, a tap selects, beside it the land follows: %s', (_, how) => {
      const [x, y] = g.on(c, 1);
      drag(g, [x, y], [x + 500, y], how);
      expect(g.sent()).toEqual([{ type: 'creatureNudge', god: 0 }]);
      g.time += 1000; g.fire('pointermove', x, y, { ...how, buttons: 0 }); g.fire('pointerdown', x, y, how); g.time += 60; g.fire('pointerup', x, y, { ...how, buttons: 0 });
      expect([g.sent().length, g.hud.selected]).toEqual([1, c.id]);
      g.hud.selected = 0; g.time += 1000;
      const before = eye(), far = at(g, 240, 280);
      drag(g, far, [far[0] + 80, far[1]], how);
      expect(eye()).not.toEqual(before);
      expect(g.sent()).toHaveLength(1);
    });
    it.each([['mouse', L], ['finger', T]])('kept still it is held until the press ends; no tap, no stroke: %s', (_, how) => {
      const [x, y] = g.on(c, 1), rest = (n) => { for (let i = 0; i < n; i++) { g.time += 50; g.tools.ambient.wait(0.05); } };
      g.fire('pointermove', x, y, { ...how, buttons: 0 }); g.fire('pointerdown', x, y, how);
      rest(8); g.fire('pointermove', x + 3, y + 1, how);
      expect([g.sent(), g.handControl.staying > 0]).toEqual([[], true]);
      rest(6);
      expect(g.sent()).toEqual([{ type: 'creatureHold', god: 0, on: 1 }]);
      g.sim.step(); expect(c.grip).toBeTruthy(); expect([g.tools.ambient.pose, g.world.hand.hugs]).toEqual(['hold', c.id]);
      g.fire('pointermove', x + 5, y + 3, how); rest(10);
      g.fire('pointerup', x + 5, y + 3, { ...how, buttons: 0 });
      expect(g.sent().slice(1)).toEqual([{ type: 'creatureHold', god: 0, on: 0 }]);
      g.sim.step(); expect([c.grip, g.hud.selected]).toEqual([null, 0]);
    });
    it('a hand that holds and moves on strokes, a pause while stroking holds nothing', () => {
      const [x, y] = g.on(c, 1), rest = (n) => { for (let i = 0; i < n; i++) { g.time += 50; g.tools.ambient.wait(0.05); } };
      g.fire('pointermove', x, y); g.fire('pointerdown', x, y, L); rest(14); g.sim.step();
      for (let i = 1; i <= 90; i++) { g.time += 16; g.fire('pointermove', x + Math.min(i, 20) * 3 + Math.sin(i / 6) * 12, y, L); }
      rest(20); g.fire('pointerup', x + 60, y);
      const [on, off, ...strokes] = g.sent();
      expect([on.on, off.on]).toEqual([1, 0]);
      expect(strokes.length).toBeGreaterThan(0); expect(strokes.every((k) => k.type === 'stroke')).toBe(true);
    });
    it('a second finger, Escape and another tool open the hand; whoever wriggled free is not held again', () => {
      const [x, y] = g.on(c, 1), rest = (n) => { for (let i = 0; i < n; i++) { g.time += 50; g.tools.ambient.wait(0.05); } }, last = () => g.sent().at(-1);
      g.fire('pointerdown', x, y, T); rest(14); g.sim.step(); expect(last()).toMatchObject({ on: 1 });
      g.fire('pointerdown', x + 90, y, { ...T, pointerId: 2 }); expect(last()).toMatchObject({ on: 0 });
      g.fire('pointerup', x, y, { ...T, buttons: 0 }); g.fire('pointerup', x + 90, y, { ...T, pointerId: 2, buttons: 0 });
      g.sim.step(); g.time += 1000;
      g.fire('pointermove', x, y); g.fire('pointerdown', x, y, L); rest(14); g.sim.step(); expect(c.grip).toBeTruthy();
      g.tools.place('villa'); expect(last()).toMatchObject({ on: 0 });
      g.fire('pointerup', x, y); g.tools.stop(); g.tools.refresh(); g.sim.step(); g.time += 1000;
      g.fire('pointermove', x, y); g.fire('pointerdown', x, y, L); rest(14); g.sim.step(); rest(1);
      const n = g.sent().length;
      g.sim.run(CREATURE.hold.most + 2); expect(c.grip).toBe(null); rest(20);
      g.fire('pointerup', x, y);
      expect(g.sent()).toHaveLength(n);
    });
    it('two taps fly there, as with everything else', () => {
      g.rig.lookAt(256, 270, { dist: 90, instant: true }); g.rig.update(0);
      const [x, y] = g.on(c, 1);
      for (let i = 0; i < 2; i++) { g.time += 100; g.fire('pointermove', x, y); g.fire('pointerdown', x, y, L); g.time += 40; g.fire('pointerup', x, y); }
      expect(g.rig.flight).toBeTruthy();
    });
    it('close to it the camera still obeys two fingers, the right button and the wheel', () => {
      g.rig.lookAt(256, 280, { dist: 12, instant: true }); g.rig.update(0);
      const [x, y] = g.on(c, 1);
      let was = eye();
      g.fire('pointerdown', x, y, T); g.fire('pointerdown', x + 90, y, { ...T, pointerId: 2 });
      for (let i = 1; i <= 10; i++) { g.time += 16; g.fire('pointermove', x - i * 6, y, T); g.fire('pointermove', x + 90 + i * 6, y, { ...T, pointerId: 2 }); }
      g.fire('pointerup', x, y, { ...T, buttons: 0 }); g.fire('pointerup', x, y, { ...T, pointerId: 2, buttons: 0 });
      expect(eye()).not.toEqual(was);
      was = eye(); g.time += 500;
      g.fire('pointermove', x, y); g.fire('pointerdown', x, y, { buttons: 2 }); g.fire('pointermove', x + 60, y, { buttons: 2 }); g.fire('pointerup', x + 60, y);
      expect(eye()).not.toEqual(was);
      expect(g.sent()).toEqual([]);
    });
    it('a full hand pours instead', () => {
      Object.assign(g.sim.gods[0].hand, { res: 'food', amount: 300 });
      const [x, y] = g.on(c, 1);
      g.fire('pointermove', x, y); g.fire('pointerdown', x, y, L);
      expect(g.handControl.act).not.toBe('tool');
    });
  });
  it('a person tapped opens its card instead', () => {
    const p = addPerson(g.sim, g.town, 244000, 280000);
    g.sim.check = () => 'err.creature.target';
    g.hud.selected = c.id; g.tools.refresh();
    drag(g, g.on(p), g.on(p));
    expect(g.hud.selected).toBe(p.id);
  });
});

describe('strokes and nudges', () => {
  const run = (speed, ms, on = true, step = 16) => { const m = new StrokeMeter(), out = []; for (let t = 0; t <= ms; t += step) { const n = m.push(1000 + t, (speed * t) / 1000, 0, on); if (n) out.push(n); } return out; };
  it('slow is praise, at most 100 points per second', () => {
    const s = run(0.4, 2000);
    expect(s.every((n) => n > 0)).toBe(true);
    const sum = s.reduce((a, n) => a + n, 0);
    expect(sum).toBeGreaterThan(150); expect(sum).toBeLessThanOrEqual(200);
  });
  it('a fast swipe is one nudge', () => { expect(run(3, 300)).toEqual([-1]); });
  it('slow frames change nothing', () => { expect(run(3, 300, true, 50)).toEqual([-1]); expect(run(0.4, 2000, true, 80).every((n) => n > 0)).toBe(true); });
  it('resting, something in between and strokes beside it do nothing', () => {
    expect(run(0, 1000)).toEqual([]); expect(run(1.4, 1000)).toEqual([]); expect(run(0.4, 1000, false)).toEqual([]);
  });
  it('the next nudge needs a new swing', () => {
    const m = new StrokeMeter(), out = [];
    let t = 0, x = 0;
    for (const v of [3, 0, 3]) for (let i = 0; i < 15; i++) { t += 16; x += v * 0.016; const n = m.push(t, x, 0, true); if (n) out.push(n); }
    expect(out).toEqual([-1, -1]);
  });
});

describe('walls', () => {
  it('are drawn from the menu, the next one joins on', () => {
    g.sim.gods[0].unlocked.push('strongWall');
    g.tools.place('strongWall');
    expect(g.hud.toolInfo).toMatchObject({ name: 'wall', type: 'strongWall' });
    drag(g, at(g, 236, 285), at(g, 256, 285));
    expect(g.sent()).toHaveLength(1);
    expect(g.sent()[0]).toMatchObject({ type: 'wall', building: 'strongWall' });
    g.sim.step();
    expect(g.sim.events.filter((e) => e.type === 'reject')).toEqual([]);
    drag(g, at(g, 257, 286), at(g, 257, 300));
    const [a, b] = g.sent();
    expect(Math.hypot(b.x0 - a.x1, b.z0 - a.z1)).toBeLessThan(100);
    expect(g.hud.tool).toBe('wall');
  });
});

describe('miracles', () => {
  const charge = (miracle = 'water') => { g.sim.gods[0].mana = 20000; g.tools.prepare(miracle); g.sim.step(); g.handControl.stepped(); };
  const cast = () => g.sent().filter((c) => c.type === 'miracle');
  it('a flick throws, letting go quietly pours', () => {
    charge();
    expect(g.handControl.charged).toBe('water');
    g.handControl.update(0.02);
    drag(g, [300, 600], [700, 400]);
    expect(cast()).toHaveLength(1);
    expect(cast()[0].mode).toBe('throw');
    expect([cast()[0].x, cast()[0].y, cast()[0].vx, cast()[0].vy].every(Number.isSafeInteger)).toBe(true);
    expect(Math.hypot(cast()[0].vx, cast()[0].vz)).toBeGreaterThan(300);
    g.sim.step(); g.handControl.stepped();
    expect(g.handControl.charged).toBe('');
    charge();
    const p = at(g, 250, 262);
    g.fire('pointermove', ...p); g.handControl.update(1); g.fire('pointerdown', ...p, L); g.time += 80; g.fire('pointerup', ...p);
    expect(cast()[1]).toMatchObject({ mode: 'pour', vx: 0, vy: 0, vz: 0 });
    near(cast()[1], 250, 262);
  });
  it('held still it pours at once and follows the hand; the camera rests', () => {
    charge();
    const p = at(g, 250, 262), q = at(g, 256, 262), x0 = g.rig.x;
    g.fire('pointermove', ...p); g.handControl.update(1); g.fire('pointerdown', ...p, L);
    g.frames(30);
    expect(cast()).toHaveLength(1);
    g.fire('pointermove', ...q, L); g.frames(15);
    near(g.sim.gods[0].hand, 256, 262);
    near([...g.sim.all('miracle')][0], 256, 262);
    g.fire('pointerup', ...q);
    g.frames(5);
    expect(cast()).toHaveLength(1);
    expect(g.rig.x).toBe(x0);
  });
  it('a second finger keeps it in the hand, Escape puts it back, R repeats', () => {
    charge();
    g.fire('pointerdown', 300, 400, T); g.fire('pointerdown', 600, 400, { ...T, pointerId: 2 }); g.fire('pointerup', 300, 400, T); g.fire('pointerup', 600, 400, { ...T, pointerId: 2 });
    g.frames(30);
    expect(cast()).toEqual([]);
    expect(g.handControl.charged).toBe('water');
    expect(g.key('KeyR')).toBe(false);
    expect(g.key('Escape')).toBe(true);
    g.sim.step();
    expect(g.handControl.charged).toBe('');
    g.sim.sys.miracles.last[0] = 'water';
    expect(g.key('KeyR')).toBe(true);
    g.sim.step();
    expect(g.handControl.charged).toBe('water');
    g.tools.start('road'); g.sim.step();
    expect(g.handControl.charged).toBe('');
  });
  it('signs: only when bought; a drawn W takes water into the hand and the land stays', () => {
    expect(g.key('KeyG')).toBe(false);
    g.tools.sign();
    expect(g.hud.tool).toBe(''); expect(g.hud.hint.key).toBe('ui.sign.locked');
    g.sim.gods[0].unlocked.push('hand.signs'); g.sim.gods[0].mana = 20000;
    expect(g.key('KeyG')).toBe(true);
    const x0 = g.rig.x, draw = (points) => { points.forEach(([x, y], i) => { g.time += 16; g.fire(i ? 'pointermove' : 'pointerdown', x, y, L); }); g.fire('pointerup', ...points.at(-1)); };
    draw([[300, 300], [400, 300], [500, 300]]);
    expect(g.hud.hint.key).toBe('ui.sign.unknown'); expect(g.hud.tool).toBe('sign');
    draw(SIGNS.water.points.map((p) => [300 + p.x * 280, 300 + p.y * 200]));
    g.sim.step();
    expect(g.handControl.charged).toBe('water');
    expect(g.hud.tool).toBe(''); expect(g.rig.x).toBe(x0);
  });
});

describe('waiting groups', () => {
  it('the flag towards the town welcomes, away from it refuses, a tap opens the card', () => {
    const group = g.sim.add({ kind: 'group', x: 256000, z: 285000, rot: 0, town: g.town.id, god: 0, people: [], since: 0 }), flag = g.on(group), seen = [];
    g.sim.check = (c) => { seen.push(c); return 'err.unknown'; };
    g.hud.groups = [{ id: group.id, count: 5 }];
    g.tools.refresh();
    drag(g, flag, at(g, 256, 272)); drag(g, flag, at(g, 256, 295));
    expect(seen.filter((c) => c.target === group.id).map((c) => c.type)).toEqual(['accept', 'decline']);
    // the ring is faint until pulling means something, not only gold instead of green
    const { ambient } = g.tools, strength = (z) => { ambient.flag = group.id; ambient.move({ x: 256, y: 0, z }, null, null, true); const { strength: k, bad } = ambient.ghost.part('flag').mesh.material.uniforms; return [k.value, bad.value]; };
    const [idle, yes, no] = [285, 272, 295].map(strength); ambient.cancel();
    expect(idle[0]).toBeLessThan(yes[0] / 2); expect([idle[1], yes[1], no[1]]).toEqual([0, 0, 1]);
    drag(g, flag, flag);
    expect(g.hud.selected).toBe(group.id);
    g.hud.groups = []; g.hud.selected = 0; g.tools.refresh();
    expect(g.handControl.tool).toBe(null);
  });
  it('while undecided its ring is a pale line on a dark one, for bright and dark ground; welcome has two, no has stripes', () => {
    const group = g.sim.add({ kind: 'group', x: 256000, z: 285000, rot: 0, town: g.town.id, god: 0, people: [], since: 0 });
    g.hud.groups = [{ id: group.id, count: 5 }]; g.tools.refresh();
    const { ambient } = g.tools;
    const thin = (z) => { ambient.flag = group.id; ambient.move({ x: 256, y: 0, z }, null, null, true); return ambient.ghost.part('flag').mesh.material.uniforms.thin?.value; };
    expect([285, 272, 285, 295].map(thin)).toEqual([1, 2, 1, 0]); ambient.cancel();
    expect(ambient.ghost.part('flag').mesh.material.fragmentShader).toMatch(/if \(thin > 0\.5\)/);
  });
});
