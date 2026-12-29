import { describe, it, expect } from 'vitest';
import * as T from 'three';
import { createHands, poseNumber } from '../../src/render/views/hands.js';
import { addTown } from '../../src/sim/town.js';
import { Sim } from '../../src/sim/sim.js';

function table() {
  const sim = new Sim({ land: 'empty', seed: 3 });
  addTown(sim, { god: 0, x: 256000, z: 230000 });
  sim.step();
  const net = { t: 0, now: () => net.t, hands: new Map() }, camera = new T.PerspectiveCamera(), scene = new T.Scene();
  camera.position.set(256, 60, 300);
  const view = createHands({ sim, scene, camera, god: 1, world: { net }, hand: { visible: false } });
  const run = (ms, each = () => {}) => { for (let i = 0; i < ms / 20; i++) { net.t += 20; view.update({ dt: 0.02, time: net.t / 1000 }); each(); } };
  const say = (god, x) => net.hands.set(god, { x: x * 1000, y: 5000, z: 256000, p: 1, at: net.t });
  return { sim, net, view, run, say, scene, stats: view.stats };
}

describe('hands of the others', () => {
  it('move evenly between few reports and fade without news', () => {
    const g = table(), steps = [];
    let was = null;
    for (let i = 0; i < 20; i++) { g.say(0, 250 + i); g.run(200, () => { const { x } = g.stats.hands.get(0); if (was !== null && i > 4) steps.push(x - was); was = x; }); }
    // 5 m per second are 0.1 m per frame
    expect(Math.min(...steps)).toBeGreaterThan(0.05); expect(Math.max(...steps)).toBeLessThan(0.15);
    expect(g.stats.batch.count).toBe(1);
    g.run(1200); expect(g.stats.hands.get(0).show).toBe(1);
    g.run(1500); expect(g.stats.hands.size).toBe(0);
    expect(g.stats.batch.mesh.visible).toBe(false);
  });
  it('the own one is not drawn; all together are one mesh', () => {
    const g = table();
    g.say(0, 250); g.say(1, 260); g.say(2, 270); g.run(200);
    expect([...g.stats.hands.keys()]).toEqual([0, 2]);
    expect(g.scene.children).toHaveLength(1);
  });
  it('a greeting stands over the hand or the town for some seconds', () => {
    const g = table();
    g.view.greet(0, 'wave'); g.view.greet(0, 'nonsense'); g.run(200);
    expect(g.stats.greets.get(0)).toMatchObject({ key: 'wave', x: 256, z: 230 });
    g.say(0, 250); g.run(200);
    expect(g.stats.greets.get(0).x).toBeCloseTo(250, 0);
    g.run(5000); expect(g.stats.greets.size).toBe(0);
  });
  it('poses go over the net as small numbers', () => { expect([poseNumber('open'), poseNumber('grab'), poseNumber('unknown')]).toEqual([0, 1, 0]); });
});
