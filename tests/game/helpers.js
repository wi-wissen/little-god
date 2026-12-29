// Engine without picture: real land, real camera maths, and a tiny hand of its own in place of the systems.

import { PerspectiveCamera } from 'three';
import { Sim } from '../../src/sim/sim.js';
import { CameraRig } from '../../src/game/CameraRig.js';
import { HandControl } from '../../src/game/HandControl.js';
import { Input } from '../../src/game/Input.js';

export const W = 1000, H = 800;

export function makeSim() {
  const sim = new Sim({ land: 'empty', seed: 3 });
  sim.refuse = {};
  const run = {
    grab(c, h) { h.holds = c.target; sim.get(c.target).heldBy = c.god; },
    release(c, h) { const e = sim.get(h.holds); h.holds = 0; delete e.heldBy; sim.move(e, c.x + c.vx, c.z + c.vz); if (c.vx || c.vy || c.vz) e.y = c.y + c.vy; },
    hand(c, h) { h.x = c.x; h.z = c.z; },
    scoop(c, h) { h.scoop = c.on ? c.target : 0; },
    pour(c, h) { h.pouring = c.on; },
  };
  sim.handler = (type) => run[type] && { check: () => sim.refuse[type] ?? null, run: (s, c) => run[type](c, sim.gods[c.god].hand) };
  sim.log = [];
  sim.step = function step() {
    this.events = [];
    this.tick++;
    const q = this.queue;
    this.queue = [];
    for (const cmd of q) {
      this.log.push(cmd);
      const code = this.check(cmd);
      if (code) this.emit('reject', { god: cmd.god, cmd, code }); else this.handler(cmd.type).run(this, cmd);
    }
  };
  return sim;
}

export function makeCamera() { return new PerspectiveCamera(40, W / H, 0.5, 2500); }

/** @param {{ dist?: number, land?: number[], sim?: any }} [o] sim: another one, e.g. with the real systems */
export function makeEngine({ dist = 60, land = [256, 256], sim = makeSim() } = {}) {
  const handlers = {};
  const canvas = {
    clientWidth: W, clientHeight: H, style: {},
    addEventListener: (t, f) => { handlers[t] = f; }, removeEventListener: (t) => { delete handlers[t]; },
    getBoundingClientRect: () => ({ left: 0, top: 0, right: W, bottom: H, width: W, height: H }),
  };
  const engine = {
    canvas, sim, god: 0, acc: 0, selected: null, time: 1000, handlers,
    world: { hand: { x: 0, y: 0, z: 0, pose: 'open', holding: 0, visible: false } },
    command(type, data = {}) { sim.command({ type, god: 0, ...data }); },
    select(id) { engine.selected = id; },
    step() { sim.step(); engine.handControl.stepped(); },
    /** Frames of 20 ms; every fifth one steps the simulation */
    frames(n = 1) {
      for (let i = 0; i < n; i++) {
        engine.time += 20; engine.acc += 20;
        if (engine.acc >= 100) { engine.acc -= 100; engine.step(); }
        engine.input.update(0.02); engine.rig.update(0.02); engine.handControl.update(0.02);
      }
    },
    fire(type, x, y, more = {}) { handlers[type]({ type, clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', buttons: 0, timeStamp: engine.time, preventDefault() {}, ...more }); },
    /** Commands without the reports of the place */
    sent() { return [...sim.log, ...sim.queue].filter((c) => c.type !== 'hand'); },
    /** Pixel where a place is seen */
    screen(x, y, z) {
      engine.rig.update(0);
      const p = engine.rig.camera.position.clone().set(x, y, z).project(engine.rig.camera);
      return [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H];
    },
    put(kind, x, z, more = {}) { return sim.add({ kind, x: Math.round(x * 1000), z: Math.round(z * 1000), rot: 0, ...more }); },
    /** Pixel in the middle of a thing */
    on(e, up = 0.8) { return engine.screen(e.x / 1000, sim.terrain.heightAt(e.x, e.z) / 1000 + up, e.z / 1000); },
  };
  engine.rig = new CameraRig(makeCamera(), () => sim.terrain);
  engine.rig.lookAt(land[0], land[1], { dist, instant: true });
  engine.handControl = new HandControl(engine);
  engine.input = new Input(canvas, engine);
  engine.rig.update(0);
  return engine;
}
