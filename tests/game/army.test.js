import { describe, it, expect, beforeEach } from 'vitest';
import { hudEvent, newHud, refreshHud } from '../../src/game/hud.js';
import { ToolBox } from '../../src/game/tools/index.js';
import { orderTroops, platoonOf } from '../../src/game/tools/army.js';
import { Sim } from '../../src/sim/sim.js';
import { addBuilding, addPerson, addTown } from '../../src/sim/town.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { makeEngine } from './helpers.js';

let g, sim, town, foe;
const at = (x, z) => g.screen(x, sim.terrain.heightAt(x * 1000, z * 1000) / 1000, z);
const click = (p, more = {}) => { g.fire('pointermove', ...p, more); g.fire('pointerdown', ...p, { buttons: 1, ...more }); g.time += 30; g.fire('pointerup', ...p, more); };
beforeEach(() => {
  sim = new Sim({ land: 'empty', seed: 3 });
  g = makeEngine({ sim, dist: 90 });
  g.hud = newHud();
  g.select = (id) => { if (!orderTroops(g, id)) g.hud.selected = platoonOf(sim, id); };
  g.order = (id) => orderTroops(g, id, true);
  g.tools = new ToolBox(g, null);
  g.sent = () => sim.queue.filter((c) => c.type !== 'hand');
  town = addTown(sim, { god: 0, x: 256000, z: 256000, stock: { food: 500, wood: 2000, ore: 4000 } });
  foe = addTown(sim, { god: -1, x: 256000, z: 226000 });
  for (let i = 0; i < 12; i++) addPerson(sim, town, 246000 + i * 500, 276000, { days: 6 });
});

describe('mustering', () => {
  it('the card of the armoury knows size and stock; the flag is set by a click, pulling changes the size', () => {
    const b = addBuilding(sim, town, 'armoury', 236000, 270000);
    g.hud.selected = b.id;
    refreshHud(g, 0);
    expect(g.hud.picked.muster).toMatchObject({ arm: 'sword', town: town.id, free: 12, most: 200, room: true });
    g.tools.start('muster', { arm: 'sword', size: 20, town: town.id });
    click(at(266, 276));
    expect(g.sent()).toHaveLength(1);
    expect(g.sent()[0]).toMatchObject({ type: 'muster', arm: 'sword', size: 20, town: town.id });
    expect(g.hud.tool).toBe('');
    g.tools.start('muster', { arm: 'sword', size: 20, town: town.id });
    g.fire('pointermove', ...at(266, 276)); g.fire('pointerdown', ...at(266, 276), { buttons: 1 });
    g.fire('pointermove', ...at(281, 276), { buttons: 1 });
    expect(g.hud.toolInfo).toMatchObject({ name: 'muster', type: 'sword', size: 30 });
    g.fire('pointerup', ...at(281, 276));
    expect(g.sent().at(-1).size).toBe(30);
    sim.step(); refreshHud(g, 0);
    expect(g.hud.troops.map((q) => [q.want, q.state])).toEqual([[20, 'muster'], [30, 'muster']]);
  });
  it('without the house the tool stays and says why', () => {
    g.tools.start('muster', { arm: 'bow', size: 20, town: town.id });
    click(at(266, 276));
    expect(g.sent()).toEqual([]);
    expect(g.hud.hint.key).toBe('err.army.archery');
    expect(g.hud.tool).toBe('muster');
  });
});

describe('orders', () => {
  let q;
  beforeEach(() => { q = addPlatoon(sim, town, 'sword', 8, 270000, 276000); g.hud.selected = q.id; refreshHud(g, 0); });
  it('a soldier stands for his platoon; a tap on the ground sends it there', () => {
    const man = [...sim.all('person')].find((p) => p.platoon === q.id);
    expect(platoonOf(sim, man.id)).toBe(q.id);
    expect(g.hud).toMatchObject({ picked: null, troops: [{ id: q.id, men: 8, state: 'none' }] });
    click(at(290, 280));
    expect(g.sent()[0]).toMatchObject({ type: 'order', target: q.id });
    expect(Math.abs(g.sent()[0].x - 290000)).toBeLessThan(1500);
    expect(g.hud.selected).toBe(q.id);
  });
  it('shows what a tap would mean and sends exactly that', () => {
    const centre = [...sim.all('building')].find((b) => b.type === 'centre' && b.town === foe.id);
    g.fire('pointermove', ...at(282, 252));
    expect(g.hud.order).toMatchObject({ order: 'move', code: '' });
    // a target has two lines, the way only one: gold and green look alike to some
    const lines = () => ['order', 'aim'].map((n) => !!g.tools.ambient?.ghost.parts.get(n)?.mesh.visible);
    expect(lines()).toEqual([true, false]);
    g.fire('pointermove', ...g.on(centre, 2));
    expect(g.hud.order).toEqual({ order: 'conquer', code: '', type: 'centre' });
    expect(lines()).toEqual([true, true]);
    click(g.on(centre, 2));
    expect(g.sent()[0]).toEqual({ type: 'order', god: 0, target: q.id, at: centre.id });
    g.hud.selected = 0; g.tools.refresh();
    expect(g.hud.order).toBe(null); expect(lines()).toEqual([false, false]);
  });
  it('own houses are looked at, with the right button it is an order; turning the picture is none', () => {
    const b = addBuilding(sim, town, 'villa', 240000, 262000);
    g.fire('pointermove', ...g.on(b, 2)); g.fire('pointerdown', ...g.on(b, 2), { buttons: 2 }); g.fire('pointerup', ...g.on(b, 2));
    expect(g.sent().map((c) => c.type)).toEqual(['order']);
    const p = at(282, 252);
    g.fire('pointerdown', ...p, { buttons: 2 }); g.fire('pointermove', p[0] + 60, p[1], { buttons: 2 }); g.fire('pointerup', p[0] + 60, p[1]);
    expect(g.sent()).toHaveLength(1);
    click(g.on(b, 2));
    expect(g.sent()).toHaveLength(1);
    expect(g.hud.selected).toBe(b.id);
  });
  it('refused orders explain themselves', () => {
    q.order = 'flee';
    click(at(290, 280));
    expect(g.sent()).toEqual([]);
    expect(g.hud.hint.key).toBe('err.army.flee');
  });
});

describe('news from the front', () => {
  it('clocks run in one line and lead to the place', () => {
    hudEvent(g, { type: 'conquering', town: foe.id, god: 0, left: 120, all: 300, on: 1, x: 1000, z: 2000 });
    hudEvent(g, { type: 'conquering', town: foe.id, god: 0, left: 45, all: 300, on: 1, x: 1000, z: 2000 });
    expect(g.hud.messages).toHaveLength(1);
    expect(g.hud.messages[0]).toMatchObject({ key: 'msg.conquering', params: { left: 5 }, at: { x: 1, z: 2 } });
    hudEvent(g, { type: 'townTaken', town: foe.id, name: 'reed', from: -1, god: 0, x: 1000, z: 2000 });
    expect(g.hud.messages.map((m) => [m.key, m.tone])).toEqual([['msg.townTaken', 'good']]);
    hudEvent(g, { type: 'warning', god: 0, town: town.id, by: 1, x: 0, z: 0, in: 600 });
    hudEvent(g, { type: 'warning', god: 1, town: foe.id, by: 0, x: 0, z: 0, in: 600 });
    hudEvent(g, { type: 'rout', id: 1, god: 0, n: 3, x: 5000, z: 5000 });
    hudEvent(g, { type: 'warning', god: 0, by: 1, wonder: 'worldtree', x: 0, z: 0, in: 100 });
    expect(g.hud.messages.map((m) => m.key)).toEqual(['msg.townTaken', 'msg.warning', 'msg.rout', 'warning.worldtree']);
  });
  it('a burning site of a wonder is one line, until it is out', () => {
    const e = { id: 77, building: 'siren', town: town.id, god: 0, by: 1, x: 1000, z: 2000 };
    hudEvent(g, { type: 'blaze', ...e, in: 800 });
    hudEvent(g, { type: 'blaze', ...e, in: 400 });
    hudEvent(g, { type: 'blaze', ...e, town: foe.id, god: 1, in: 800 });
    const mine = () => g.hud.messages.filter((m) => m.topic === 'blaze 77');
    expect(mine()).toHaveLength(1);
    expect(mine()[0]).toMatchObject({ key: 'msg.blaze', params: { building: 'siren', in: 40 }, tone: 'bad', at: { x: 1, z: 2 } });
    hudEvent(g, { type: 'blazeOut', ...e });
    expect(mine()).toHaveLength(1);
    expect(mine()[0]).toMatchObject({ key: 'msg.blazeOut', tone: 'good' });
  });
});
