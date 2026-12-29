// The own hand in a game played together: commands run after 100, 250 and 400 ms, the hand answers at once and nothing jumps.

import { describe, it, expect } from 'vitest';
import { Engine } from '../../src/game/Engine.js';
import { FaultGuard } from '../../src/game/loop.js';
import { newHud } from '../../src/game/hud.js';
import { Interpolator } from '../../src/render/interpolate.js';
import { World } from '../../src/render/World.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Lockstep } from '../../src/net/lockstep.js';
import { addTown } from '../../src/sim/town.js';
import { Sim } from '../../src/sim/sim.js';
import { makeEngine } from './helpers.js';

const L = { buttons: 1 }, FRAME = 20;

/** A session whose line only takes time: every own turn comes back as a bundle after `ms`. */
function line(g, ms) {
  const steps = new Lockstep(), way = [], state = { phase: 'game', speed: 1, hold: null, delay: 0, seats: [], votes: {}, god: 0 };
  for (let i = 0; i < 9; i++) steps.measured(ms, 0);
  state.delay = steps.delay;
  const net = {
    steps, state, sim: g.sim, pace: 1, wishes: [],
    command: (c) => steps.command(c), waits: (c) => steps.waits(c), unsent: (c) => steps.unsent(c), hand() {},
    ready: () => steps.ready, pause: (on) => net.wishes.push(['pause', on]), speed: (x) => net.wishes.push(['speed', x]),
    begin(sim) { sim.queue.push(...steps.take()); },
    ended() { steps.ended(); this.send(); },
    send() { for (const { n, c } of steps.due()) way.push([g.time + ms, n, JSON.parse(JSON.stringify(c)).map((x) => ({ ...x, god: 0 }))]); },
    /** What has arrived by now */
    tick() { while (way.length && way[0][0] <= g.time) { const [, n, c] = way.shift(); steps.receive(n, c, g.time); } },
  };
  return net;
}

/** Engine as in the game, without a picture; what is shown is written down in every frame. */
function game(ms) {
  const sim = new Sim({ land: 'empty', seed: 3 }), g = makeEngine({ sim, dist: 60 });
  addTown(sim, { god: 0, x: 256000, z: 230000 });
  sim.step();
  g.hud = newHud(); g.tempo = 1; g.rejects = [];
  g.world.ctx = { world: {} };
  g.world.pos = World.prototype.pos;
  g.world.renew = () => { g.world.interp = new Interpolator(g.sim); };
  g.world.renew();
  g.world.stepped = () => { g.world.interp.step(); g.rejects.push(...g.sim.events.filter((e) => e.type === 'reject').map((e) => e.code)); };
  g.world.setSim = (s) => { g.sim = s; g.world.renew(); };
  for (const k of ['advance', 'step', 'follow', 'renew', 'command', 'waits', 'unsent', 'pause']) g[k] = Engine.prototype[k];
  g.net = line(g, ms); g.net.send();
  g.handControl = new g.handControl.constructor(g);
  g.track = null;
  g.frames = (n = 1) => {
    for (let i = 0; i < n; i++) {
      g.time += FRAME; g.net.tick();
      g.advance(FRAME);
      g.input.update(FRAME / 1000); g.rig.update(FRAME / 1000); g.handControl.update(FRAME / 1000);
      g.track?.();
    }
  };
  g.at = (id) => g.world.pos(id, Math.min(1, g.acc / 100));
  /** Follow a thing: largest step of the picture per frame (m), whether it hung in the hand */
  g.watch = (id) => {
    const seen = { step: 0, held: [], way: [] };
    let was = g.at(id);
    g.track = () => { const p = g.at(id); if (!p) return; seen.step = Math.max(seen.step, Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z)); was = { ...p }; seen.held.push(g.world.hand.holding === id); seen.way.push({ ...p }); };
    return seen;
  };
  g.frames(30);
  return g;
}
const changes = (list) => list.filter((v, i) => i && v !== list[i - 1]).length;
const down = (g, e) => { const p = g.on(e, 0.4); g.fire('pointermove', ...p, { buttons: 0 }); g.fire('pointerdown', ...p, L); return p; };
const move = (g, a, b, n) => { for (let i = 1; i <= n; i++) { g.fire('pointermove', a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, L); g.frames(1); } };

describe.each([100, 250, 400])('the hand with a delay of %i ms', (ms) => {
  it('takes and puts down at once, without flicker', () => {
    const g = game(ms), e = g.put('rock', 250, 256, { size: 700, ore: 0 });
    g.frames(5);
    const seen = g.watch(e.id), a = down(g, e);
    g.frames(12);
    expect(g.world.hand.holding).toBe(e.id); // the picture is ahead …
    if (ms >= 250) expect(g.sim.gods[0].hand.holds).toBe(0); // … of the world
    g.frames(60);
    expect(g.sim.gods[0].hand.holds).toBe(e.id);
    const b = g.screen(258, g.sim.terrain.heightAt(258000, 260000) / 1000, 260);
    move(g, a, b, 50);
    g.frames(40); // at rest: not thrown
    g.fire('pointerup', ...b);
    let n = 0;
    while (g.world.hand.holding && n < 100) { g.frames(1); n++; }
    expect(n * FRAME).toBeLessThan(400); // lowered, as alone, without waiting for the line
    if (ms >= 250) expect(g.sim.gods[0].hand.holds).toBe(e.id);
    g.frames(100);
    expect(g.sim.gods[0].hand.holds).toBe(0);
    expect(Math.hypot(e.x / 1000 - 258, e.z / 1000 - 260)).toBeLessThan(2);
    expect(changes(seen.held)).toBe(2); // up once, down once
    expect(seen.step).toBeLessThan(1);
    expect(g.world.hand.loose.size).toBe(0);
    expect(g.rejects).toEqual([]);
  });

  it('what is thrown flies at once and meets its real way', () => {
    const g = game(ms), e = g.put('rock', 250, 256, { size: 700, ore: 0 });
    g.frames(5);
    const a = down(g, e);
    g.frames(70);
    const b = [a[0] + 130, a[1] - 60];
    move(g, a, b, 8);
    const seen = g.watch(e.id), from = g.at(e.id);
    g.fire('pointerup', ...b);
    g.frames(3);
    const p = g.at(e.id);
    expect(Math.hypot(p.x - from.x, p.z - from.z)).toBeGreaterThan(0.3); // off already
    g.frames(400);
    expect(g.world.hand.loose.size).toBe(0);
    expect(Math.hypot(e.x / 1000 - from.x, e.z / 1000 - from.z)).toBeGreaterThan(5);
    // never faster than the flight itself, never back
    const d = seen.way.map((q, i) => (i ? Math.hypot(q.x - seen.way[i - 1].x, q.z - seen.way[i - 1].z) : 0)), dir = [e.x / 1000 - from.x, e.z / 1000 - from.z];
    expect(Math.max(...d)).toBeLessThan(2.2);
    for (let i = 1; i < seen.way.length; i++) expect((seen.way[i].x - seen.way[i - 1].x) * dir[0] + (seen.way[i].z - seen.way[i - 1].z) * dir[1]).toBeGreaterThan(-0.05 * Math.hypot(...dir));
    expect(changes(seen.held)).toBe(0);
    expect(g.rejects).toEqual([]);
  });

  it('when the turn decides otherwise, it glides back', () => {
    const g = game(ms), e = g.put('rock', 250, 256, { size: 700, ore: 0 });
    g.frames(5);
    const seen = g.watch(e.id);
    down(g, e);
    while (g.world.hand.holding !== e.id) g.frames(1);
    e.heldBy = 1; // somebody else was faster
    g.frames(60);
    expect(g.world.hand.holding).toBe(0);
    const p = g.at(e.id);
    expect(Math.hypot(p.x - e.x / 1000, p.z - e.z / 1000)).toBeLessThan(0.05);
    expect(seen.step).toBeLessThan(1);
    expect(changes(seen.held)).toBe(2);
    expect(g.rejects).toHaveLength(1);
  });

  it('take, let go and take again faster than the line', () => {
    const g = game(ms), e = g.put('rock', 250, 256, { size: 700, ore: 0 });
    g.frames(5);
    const seen = g.watch(e.id), p = down(g, e);
    g.frames(30);
    g.fire('pointerup', ...p); g.frames(3);
    g.fire('pointerdown', ...p, L); g.frames(2);
    g.frames(80);
    expect(g.rejects).toEqual([]);
    expect(g.sim.gods[0].hand.holds).toBe(g.world.hand.holding);
    expect(changes(seen.held)).toBeLessThanOrEqual(3);
    expect(seen.step).toBeLessThan(1);
  });
});

describe('the world belongs to all', () => {
  it('stops for nobody: pause, menus, scenes', () => {
    const g = game(100), t = g.sim.tick;
    g.hud.paused = true; g.hud.held = true;
    g.frames(50);
    expect(g.sim.tick - t).toBeGreaterThanOrEqual(9);
    g.pause(true);
    expect(g.net.wishes).toEqual([['pause', true]]);
  });
  it('a world that throws again and again is asked for anew, the engine goes on', () => {
    const calls = [], stop = () => calls.push('stop'), guard = new FaultGuard({ log() {} }), g = { net: { recover: () => { calls.push('recover'); return true; } }, guard, stop }, bad = () => { throw new Error('x'); };
    for (let i = 0; i < 3; i++) guard.run('sim', bad, (fatal) => { if (fatal) Engine.prototype.broken.call(g); });
    expect(calls).toEqual(['recover']); expect(guard.fatal).toBe(null);
    Engine.prototype.broken.call({ ...g, net: null });
    expect(calls).toEqual(['recover', 'stop']);
  });
  it('waits at the end of the last tick for a late bundle', () => {
    const g = game(100), e = g.put('rock', 250, 256, { size: 700 }), { tick } = g.net;
    g.net.tick = () => {};
    g.frames(40);
    expect(g.acc).toBe(100);
    const t = g.sim.tick;
    g.frames(10);
    expect([g.sim.tick, g.acc]).toEqual([t, 100]);
    g.net.tick = tick;
    g.frames(5);
    expect(g.sim.tick).toBeGreaterThan(t);
    expect(e.id).toBeGreaterThan(0);
  });
  it('another world comes while something hangs in the hand', () => {
    const g = game(250), e = g.put('rock', 250, 256, { size: 700, ore: 0 });
    g.frames(5);
    down(g, e); g.frames(50);
    const seen = g.watch(e.id), next = loadGame(JSON.parse(JSON.stringify(saveGame(g.sim))));
    g.net.sim = next;
    g.frames(30);
    expect(g.sim).toBe(next);
    expect(g.world.hand.holding).toBe(e.id);
    expect(changes(seen.held)).toBe(0);
    expect(seen.step).toBeLessThan(0.5);
  });
});
