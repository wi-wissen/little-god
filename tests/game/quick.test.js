// Quick ways, and what the hand does instead of the menu.
import { Scene } from 'three';
import { describe, it, expect, beforeEach } from 'vitest';
import { newHud, refreshHud } from '../../src/game/hud.js';
import { QuickWays } from '../../src/game/quick.js';
import { ToolBox } from '../../src/game/tools/index.js';
import { dayTick } from '../../src/sim/clock.js';
import { DAY } from '../../src/sim/fixed.js';
import { setStance } from '../../src/sim/relations.js';
import { Sim } from '../../src/sim/sim.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { addBuilding, addPerson, addTown } from '../../src/sim/town.js';
import { W, makeEngine } from './helpers.js';

const L = { buttons: 1 }, T = { pointerType: 'touch', buttons: 1 }, WAYS = [['mouse', L], ['finger', T]];
let g, sim;
beforeEach(() => {
  sim = new Sim({ land: 'empty', seed: 3 });
  g = makeEngine({ sim, dist: 70 });
  const send = sim.command.bind(sim), listeners = [];
  sim.log = []; sim.command = (c) => { sim.log.push(c); send(c); };
  g.sent = (type) => sim.log.filter((c) => (type ? c.type === type : c.type !== 'hand'));
  g.hud = newHud();
  g.world.scene = new Scene(); g.world.camera = g.rig.camera; g.world.pos = (id) => { const e = sim.get(id); return { x: e.x / 1000, y: sim.terrain.heightAt(e.x, e.z) / 1000, z: e.z / 1000 }; };
  const target = { addEventListener: (t, f) => { if (t === 'keydown') listeners.push(f); }, removeEventListener() {} };
  g.quick = new QuickWays(g, target);
  g.tools = new ToolBox(g, target);
  /** @returns {boolean} was the key used? */
  g.key = (code, more = {}) => {
    let used = false, stop = false;
    const e = { code, key: { KeyZ: 'z', KeyK: 'k', Comma: ',', Period: '.' }[code], target: null, timeStamp: (g.time += 20), preventDefault() { used = true; }, stopImmediatePropagation() { stop = true; }, ...more };
    for (const f of listeners) if (!stop) f(e);
    return used;
  };
  g.town = addTown(sim, { god: 0, x: 256000, z: 256000 });
  sim.step();
  refreshHud(g);
});
const land = () => g.frames(70);
const at = (x, z) => g.screen(x, sim.terrain.heightAt(x * 1000, z * 1000) / 1000, z);
const there = (x, z, by = 1) => { land(); expect(Math.hypot(g.rig.x - x, g.rig.z - z)).toBeLessThan(by); };
const glide = (a, b, more, n = 12) => { for (let i = 1; i <= n; i++) { g.fire('pointermove', a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, more); g.frames(1); } };

describe('quick ways', () => {
  it('1: Z flies to the own centre, twice close; comma and full stop go through the own towns', () => {
    g.rig.lookAt(100, 100, { instant: true });
    expect(g.key('KeyZ')).toBe(true);
    there(256, 256); expect(g.rig.dist).toBeGreaterThan(60);
    g.time += 1000;
    g.key('KeyZ'); g.key('KeyZ');
    there(256, 256); expect(g.rig.dist).toBeLessThan(30);
    addTown(sim, { god: 1, x: 60000, z: 60000 });
    const b = addTown(sim, { god: 0, x: 156000, z: 156000 });
    g.key('Period'); there(b.x / 1000, b.z / 1000);
    g.key('Period'); there(256, 256);
    g.key('Comma'); there(b.x / 1000, b.z / 1000);
  });
  it('1: the printed letter counts: German Z yes, German Y no', () => {
    g.rig.lookAt(100, 100, { instant: true });
    expect(g.key('KeyZ', { key: 'y' })).toBe(false);
    expect(g.key('KeyY', { key: 'z' })).toBe(true);
    there(256, 256);
  });
  it('2: K flies to the creature, twice close; without one it says so', () => {
    g.key('KeyK'); expect(g.hud.hint.key).toBe('ui.way.noCreature');
    const c = addCreature(sim, { x: 220000, z: 240000 });
    g.key('KeyK'); there(c.x / 1000, c.z / 1000);
    g.time += 1000;
    g.key('KeyK'); g.key('KeyK'); there(c.x / 1000, c.z / 1000);
    expect(g.rig.dist).toBeLessThan(26);
  });
  it('3: Alt and a digit remember a place or a moving thing, Shift goes there; saved and loaded, older games have none', () => {
    const p = addPerson(sim, g.town, 262000, 262000, { days: 6 });
    g.rig.lookAt(180, 190, { dist: 50, instant: true });
    expect(g.key('Digit1', { altKey: true })).toBe(true);
    g.hud.selected = p.id;
    g.key('Digit2', { altKey: true });
    expect(g.hud.marks).toMatchObject([{ n: 1, kind: 'place' }, { n: 2, kind: 'person' }]);
    sim.move(p, 300000, 300000);
    expect(g.key('Digit2', { shiftKey: true })).toBe(true); there(300, 300);
    g.key('Digit1', { shiftKey: true }); there(180, 190); expect(g.rig.dist).toBeCloseTo(50, 0);
    g.key('Digit9', { shiftKey: true }); expect(g.hud.hint.key).toBe('ui.mark.none');
    const saved = JSON.parse(JSON.stringify(g.quick.extra()));
    for (const m of saved.marks) expect([m.x, m.z, m.dist, m.id].every(Number.isSafeInteger)).toBe(true);
    g.quick.load(undefined); expect(g.quick.list()).toEqual([]);
    g.quick.load({ marks: [{ n: 77 }, null, { n: 3, x: 1.5 }], numbers: 'x' }); expect(g.quick.list()).toEqual([]);
    g.quick.load(saved); expect(g.quick.extra()).toEqual(saved);
    sim.remove(p); refreshHud(g);
    expect(g.hud.marks.map((m) => m.n)).toEqual([1]);
    // nothing of it is an order to the world
    expect(g.sent()).toEqual([]);
  });
  it('4: the first nine platoons are numbered and keep it; Ctrl and a digit choose, twice fly; plain digits are left alone', () => {
    expect(g.key('Digit1', { ctrlKey: true })).toBe(false);
    const list = Array.from({ length: 10 }, (_, i) => addPlatoon(sim, g.town, 'sword', 5, 200000 + i * 6000, 300000));
    refreshHud(g);
    expect(g.hud.troops.map((q) => q.no)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 0]);
    g.quick.frame();
    expect([...g.quick.flags.sprites.values()].filter((s) => s.visible)).toHaveLength(9);
    expect(g.key('Digit3', { ctrlKey: true })).toBe(true);
    expect(g.hud.selected).toBe(list[2].id);
    const { x } = g.rig;
    g.frames(20); expect(g.rig.x).toBe(x);
    g.key('Digit4', { ctrlKey: true }); g.key('Digit4', { ctrlKey: true });
    there(list[3].x / 1000, list[3].z / 1000);
    sim.remove(list[0]); refreshHud(g);
    expect(g.hud.troops.map((q) => q.no)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 1]);
    const saved = g.quick.extra();
    g.quick.load(saved); refreshHud(g);
    expect(g.hud.troops.at(-1).no).toBe(1);
    for (const code of ['Digit1', 'Digit2', 'Digit3']) expect(g.key(code)).toBe(false);
  });
  it('U and I go through the platoons by their number, chosen and in sight', () => {
    g.key('KeyI', { key: 'i' }); expect(g.hud.hint.key).toBe('ui.way.noTroop');
    const list = [0, 1, 2].map((i) => addPlatoon(sim, g.town, 'sword', 5, 180000 + i * 40000, 300000));
    refreshHud(g);
    const next = (code, key) => { g.key(code, { key }); land(); return [list.findIndex((q) => q.id === g.hud.selected), Math.round(g.rig.x)]; };
    expect(next('KeyI', 'i')).toEqual([0, 180]); expect(next('KeyI', 'i')).toEqual([1, 220]); expect(next('KeyU', 'u')).toEqual([0, 180]);
    expect(next('KeyU', 'u')).toEqual([2, 260]); expect(next('KeyI', 'i')).toEqual([0, 180]);
    expect(g.sent()).toEqual([]);
  });
  it('X flies to the largest town of the strongest opponent, twice close; soldiers count twice, friends not at all', () => {
    const x = (more) => g.key('KeyX', { key: 'x', ...more });
    addTown(sim, { god: -1, x: 100000, z: 400000 });
    x(); expect(g.hud.hint.key).toBe('ui.way.noEnemy');
    while (sim.gods.length < 3) sim.gods.push(structuredClone(sim.gods[1] ?? sim.gods[0]));
    const [a, b, c] = [[1, 60000, 60000], [2, 400000, 120000], [2, 420000, 400000]].map(([god, px, pz]) => addTown(sim, { god, x: px, z: pz })), folk = (t, n) => Array.from({ length: n }, (_, i) => addPerson(sim, t, t.x + i * 500, t.z + 9000, { days: 6 }));
    folk(a, 6); folk(b, 1); folk(c, 4);
    g.time += 1000; x(); there(60, 60);
    folk(b, 1)[0].platoon = 999; // 5 and 2 against 6
    g.time += 1000; x(); there(420, 400); expect(g.rig.dist).toBeGreaterThan(39);
    g.time += 1000; x(); x(); there(420, 400); expect(g.rig.dist).toBeLessThan(30);
    setStance(sim, 0, 2, 'friend');
    g.time += 1000; x(); there(60, 60);
  });
  it('5: Backspace lays down what the hand carries, a load and a miracle', () => {
    const r = g.put('rock', 240, 275, { size: 700, ore: 0 }), h = sim.gods[0].hand;
    g.key('Backspace'); expect(g.sent()).toEqual([]);
    const a = g.on(r, 0.4);
    g.fire('pointermove', ...a); g.fire('pointerdown', ...a, L); g.frames(20);
    expect(h.holds).toBe(r.id);
    g.key('Backspace'); g.frames(10);
    expect([h.holds, r.heldBy, r.fly]).toEqual([0, undefined, undefined]);
    g.fire('pointerup', ...a); g.frames(10);
    Object.assign(h, { res: 'wood', amount: 300 });
    g.key('Backspace'); g.frames(10);
    expect(h.amount).toBe(0);
    expect(sim.list('pile').some((p) => p.res === 'wood')).toBe(true);
    h.miracle = 'water';
    g.fire('pointerdown', ...a, L); g.key('Backspace'); g.frames(10); g.fire('pointerup', ...a); g.frames(10);
    expect(h.miracle).toBeUndefined();
    expect(g.sent('miracle')).toEqual([]);
  });
  it('a scene and the end of the land keep the keys to themselves', () => {
    g.hud.dialog = { scene: 'in' }; expect(g.key('KeyZ')).toBe(false);
    g.hud.dialog = null; g.hud.over = 'won'; expect(g.key('KeyZ')).toBe(false);
  });
});

describe('the sky', () => {
  const sky = [W / 2, 6];
  beforeEach(() => { g.rig.pitch = 0.3; g.rig.lookAt(340, 340, { dist: 12, instant: true }); g.rig.update(0); });
  for (const [name, more] of WAYS) {
    it(`6: ${name}: pulled sideways the day goes on, never back`, () => {
      const t0 = dayTick(sim), { yaw, x, z } = g.rig;
      expect(g.fire('pointermove', ...sky, { ...more, buttons: 0 }) ?? g.handControl.ground).toBeFalsy();
      g.fire('pointerdown', ...sky, more); g.frames(30);
      expect(g.sent()).toEqual([]);
      glide(sky, [sky[0] + W / 4, 8], more);
      g.frames(10);
      const gone = (dayTick(sim) - t0 + DAY) % DAY;
      expect(gone / DAY).toBeGreaterThan(0.2); expect(gone / DAY).toBeLessThan(0.3);
      expect(g.hud.hint.key).toMatch(/^ui\.time\./);
      const n = g.sent('dayTime').length;
      glide([sky[0] + W / 4, 8], sky, more); g.frames(10);
      expect(g.sent('dayTime')).toHaveLength(n);
      g.fire('pointerup', ...sky, { ...more, buttons: 0 }); g.frames(5);
      expect([g.rig.yaw, g.rig.x, g.rig.z]).toEqual([yaw, x, z]);
      expect(sim.events.filter((e) => e.type === 'reject')).toEqual([]);
    });
  }
  it('6: while the world waits, one command grows with the pull and stays below a day', () => {
    g.fire('pointerdown', 10, 6, L);
    for (let x = 20; x <= 990; x += 10) { g.time += 16; g.fire('pointermove', x, 6, L); }
    expect(g.sent('dayTime')).toHaveLength(1);
    const t0 = dayTick(sim); sim.step();
    expect((dayTick(sim) - t0 + DAY) % DAY).toBeGreaterThan(DAY * 0.85);
  });
  it('6: up and down it leads the land as before, a tap clears the selection', () => {
    const { z } = g.rig;
    g.hud.selected = g.town.id; g.select = (id) => { g.hud.selected = id; };
    g.fire('pointerdown', ...sky, L); g.fire('pointerup', ...sky);
    expect(g.hud.selected).toBe(0);
    g.time += 1000;
    g.fire('pointerdown', ...sky, L); glide(sky, [sky[0] + 5, 120], L); g.fire('pointerup', sky[0] + 5, 120);
    expect(g.sent()).toEqual([]);
    expect(g.rig.z).not.toBe(z);
  });
});

describe('pulling a building', () => {
  let villa, on;
  beforeEach(() => { villa = addBuilding(sim, g.town, 'villa', 236000, 266000, 512); sim.step(); on = g.on(villa, 1); });
  for (const [name, more] of WAYS) {
    it(`7: ${name}: held and pulled away it gives the outline of another one`, () => {
      const to = at(236, 282), { x } = g.rig;
      g.fire('pointermove', ...on, { ...more, buttons: 0 }); g.fire('pointerdown', ...on, more); g.frames(20);
      expect(g.world.hand.stay).toBeGreaterThan(0.1);
      g.frames(20);
      expect(g.hud.hint.key).toBe('ui.copy');
      glide(on, to, more);
      expect(g.tools.tool).toMatchObject({ type: 'villa', placed: true });
      expect(g.tools.tool.at.rot).toBe(512);
      expect(g.rig.x).toBe(x);
      g.fire('pointerup', ...to, { ...more, buttons: 0 });
      if (more === T) { expect(g.sent('build')).toEqual([]); g.tools.confirm(); }
      expect(g.sent('build')).toMatchObject([{ building: 'villa', rot: 512 }]);
      expect(Math.hypot(g.sent('build')[0].x - 236000, g.sent('build')[0].z - 282000)).toBeLessThan(1500);
      g.frames(10);
      expect(sim.list('building').filter((b) => b.type === 'villa')).toHaveLength(2);
    });
    it(`7: ${name}: pulled at once the land moves, a long press without pulling still selects`, () => {
      g.fire('pointerdown', ...on, more); glide(on, [on[0] + 90, on[1]], more); g.fire('pointerup', on[0] + 90, on[1], { ...more, buttons: 0 });
      expect(g.tools.tool).toBe(null);
      expect(g.sent()).toEqual([]);
      g.frames(60); on = g.on(villa, 1);
      g.fire('pointerdown', ...on, more); g.frames(50); g.fire('pointerup', ...on, { ...more, buttons: 0 });
      expect(g.selected).toBe(villa.id);
      expect(g.tools.tool).toBe(null);
    });
  }
  it('7: neither the centre nor what is still locked or belongs to others; a slip of the hand builds nothing', () => {
    const { copies } = Object.getPrototypeOf(g.handControl), ask = (b) => copies.call(Object.assign(Object.create(g.handControl), { target: b.id }));
    expect(ask(villa)).toBe(true);
    expect(ask([...sim.all('building')].find((b) => b.type === 'centre'))).toBe(false);
    const manor = addBuilding(sim, g.town, 'manor', 200000, 266000);
    expect(ask(manor)).toBe(false);
    sim.gods[0].unlocked.push('manor'); expect(ask(manor)).toBe(true);
    const other = addTown(sim, { god: 1, x: 60000, z: 60000 });
    expect(ask(addBuilding(sim, other, 'villa', 70000, 70000))).toBe(false);
    g.fire('pointerdown', ...on, L); g.frames(40); glide(on, [on[0] + 12, on[1]], L, 3); g.fire('pointerup', on[0] + 12, on[1]);
    expect([g.tools.tool, g.sent()]).toEqual([null, []]);
  });
  it('7: a ripe field keeps giving grain to a resting hand', () => {
    const f = addBuilding(sim, g.town, 'field', 236000, 285000); f.crop = 200; f.ripe = 1000; sim.step();
    const a = g.on(f, 0);
    g.fire('pointermove', ...a); g.fire('pointerdown', ...a, L); g.frames(80);
    expect(g.hud.hint?.key).not.toBe('ui.copy');
    expect(sim.gods[0].hand.amount).toBeGreaterThan(0);
    glide(a, [a[0] + 60, a[1]], L); g.fire('pointerup', a[0] + 60, a[1]);
    expect(g.tools.tool).toBe(null);
  });
  it('7 and 9: a wall is pulled on from its end', () => {
    const w = addBuilding(sim, g.town, 'wall', 256000, 285000), a = g.on(w, 1), to = at(275, 285);
    g.fire('pointermove', ...a); g.fire('pointerdown', ...a, L); g.frames(40);
    expect(g.hud.hint.key).toBe('ui.copy.wall');
    glide(a, to, L); g.fire('pointerup', ...to);
    expect(g.sent('wall')).toHaveLength(1);
    expect(g.sent('wall')[0].x0 - w.x).toBeGreaterThan(w.w / 2 - 700);
    expect(g.tools.tool.info().name).toBe('wall');
  });
});

describe('several things at once', () => {
  for (const [name, more] of WAYS) {
    it(`8: ${name}: swept over they come along, kept still all are set down side by side`, () => {
      sim.gods[0].unlocked.push('hand.several');
      const list = [0, 1, 2].map((i) => g.put('rock', 246 + i * 6, 270, { size: 700, ore: 0 })), a = g.on(list[0], 0.4), b = g.on(list[2], 0), h = sim.gods[0].hand;
      g.tools.toggleSeveral();
      g.fire('pointermove', ...a, { ...more, buttons: 0 }); g.fire('pointerdown', ...a, more); g.frames(20);
      glide(a, b, more, 60); g.frames(20);
      expect(h.more).toHaveLength(2);
      const to = [b[0] + 60, b[1] + 60];
      glide(b, to, more, 20); g.frames(40);
      expect(h.more).toHaveLength(2); expect(g.world.hand.stay).toBeGreaterThan(0);
      g.frames(60);
      expect(h.holds).toBe(0); expect(h).not.toHaveProperty('more');
      expect(new Set(list.map((r) => `${r.x} ${r.z}`)).size).toBe(3);
      expect(g.sent('release')).toHaveLength(1);
      g.fire('pointerup', ...to, { ...more, buttons: 0 }); g.frames(20);
      expect(g.sent('release')).toHaveLength(1);
    });
  }
  it('8: a single thing is held as long as the player likes', () => {
    const r = g.put('rock', 240, 275, { size: 700, ore: 0 }), a = g.on(r, 0.4);
    g.fire('pointermove', ...a); g.fire('pointerdown', ...a, L); g.frames(200);
    expect(sim.gods[0].hand.holds).toBe(r.id);
  });
});

it('9: roads and walls go on until the tool is put away', () => {
  for (const [start, type] of [[() => g.tools.start('road'), 'road'], [() => g.tools.place('wall'), 'wall']]) for (const [, more] of WAYS) {
    const n = g.sent(type).length, z = 280 + (more === T ? 14 : 0) + (type === 'wall' ? 7 : 0);
    start();
    for (const [x0, x1] of [[236, 248], [248, 260]]) { const a = at(x0, z), b = at(x1, z); g.fire('pointermove', ...a, { ...more, buttons: 0 }); g.fire('pointerdown', ...a, more); glide(a, b, more); g.fire('pointerup', ...b, { ...more, buttons: 0 }); g.frames(10); }
    expect(g.sent(type)).toHaveLength(n + 2);
    expect(g.tools.tool.info().name).toBe(type);
    g.key('Escape');
    expect(g.tools.tool).toBe(null);
  }
});
