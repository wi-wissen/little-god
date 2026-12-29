import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { BEAT, HEART, beatAt, createHeartbeat } from '../../src/render/views/heartbeat.js';
import { HEAD } from '../../src/render/effects/shared.js';
import { checkGlsl } from './glslCheck.js';

function setup() {
  const sim = new Sim({ land: 'empty', seed: 3 }), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1, 0.5, 2500), c = addCreature(sim, { species: 'cow', x: 262000, z: 262000 });
  camera.position.set(256, 40, 300); camera.lookAt(256, 0, 256);
  const body = { trunk: new T.Vector3(262, 2, 262), along: new T.Vector3(0, 1, 0), size: 3 }, world = { bodies: new Map([[c.id, body]]), staged: null };
  const ctx = { sim, scene, camera, world, god: 0, hand: { x: 250, y: 3, z: 260, visible: true } }, view = createHeartbeat(ctx);
  return { ctx, view, world, scene };
}

describe('heartbeat', () => {
  it('beats twice and is over; calm it only comes and goes', () => {
    const list = (calm) => Array.from({ length: 40 }, (_, i) => beatAt((i / 40) * BEAT, calm)), tops = (l) => l.filter((v, i) => i && v > l[i - 1] && v >= (l[i + 1] ?? 0)).length;
    expect(tops(list(false))).toBe(2); expect(tops(list(true))).toBe(1);
    expect(beatAt(-1)).toBe(0); expect(beatAt(BEAT)).toBe(0); expect(Math.max(...list(false))).toBeGreaterThan(0.9);
  });
  it('shines in the hand and in the chest of the own creature, only for the god who is meant', () => {
    const { ctx, view, scene } = setup(), step = () => view.update({ dt: 0.1 });
    step(); expect(view.stats.count).toBe(0);
    view.event({ type: 'chime', god: 1 }); step(); expect(view.stats.count).toBe(0);
    view.event({ type: 'chime', god: 0 }); step(); expect(view.stats.count).toBe(2);
    ctx.hand.visible = false; step(); expect(view.stats.count).toBe(1);
    for (let i = 0; i < 20; i++) step();
    expect(view.stats.count).toBe(0); expect(scene.getObjectByName('heartbeat').visible).toBe(false);
    view.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('on a stage it belongs to the creature that plays there', () => {
    const { view, world, scene } = setup();
    world.staged = { heart: { trunk: new T.Vector3(100, 5, 100), along: new T.Vector3(0, 1, 0), size: 4 } };
    view.event({ type: 'chime', god: 0 }); view.update({ dt: 0.1 });
    expect(scene.getObjectByName('heartbeat').geometry.attributes.aAt.getX(1)).toBeCloseTo(100);
  });
  it('its shaders are sound', () => {
    for (const part of ['vertex', 'fragment']) expect(checkGlsl(`${HEAD ?? ''}\n${HEART.varyings}\n${HEART[part]}`, { uTime: 'float', uDay: 'float', uNoise: 'sampler2D', vFogDepth: 'float' })).toBeGreaterThan(2);
  });
});
