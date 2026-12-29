import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { createHuman } from '../../src/render/models/folk/scene/human.js';
import { doing } from '../../src/render/models/folk/scene/doing.js';
import { play } from '../../src/render/near/acts.js';
import { gaitOf, stroll } from '../../src/render/near/gait.js';
import { uniforms } from '../../src/render/town/material.js';
import { BODY, DUSK, GLOW_SHADER, HANG, LAMP_HOOKS, LIGHTS, carries, createLantern, createLanterns, crowdLantern, lampLight, lampUniforms, lanternArm, placeLantern, shineOn } from '../../src/render/near/lanterns.js';
import { bodyOf } from './helpers-body.js';
import { checkGlsl } from './glslCheck.js';

const human = (n) => { const b = readFileSync(new URL(`../../public/folk/human-${n}-1.bin`, import.meta.url)); return createHuman(unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); };

describe('who carries a lantern', () => {
  const all = (o) => Array.from({ length: 400 }, (_, i) => carries({ id: i + 1, action: 'walk', night: 1, ...o })).filter(Boolean).length / 400;
  it('nobody by day, one after the other at dusk, most at night', () => {
    expect(all({ night: 0 })).toBe(0); expect(all({ night: DUSK[0] })).toBe(0); const [a, b, c] = [0.2, 0.3, 1].map((night) => all({ night })); expect(a).toBeGreaterThan(0.1); expect(b).toBeGreaterThan(a); expect(c).toBeGreaterThan(0.7); expect(c).toBeLessThan(0.9); expect(all({ stage: 'child' })).toBeLessThan(0.5); expect(all({ stage: 'elder' })).toBeGreaterThan(0.9);
  });
  it('not with full hands, not at work or in flight, not soldiers', () => { expect(all({ loaded: true })).toBe(0); for (const action of ['work', 'flee', 'run', 'chop', 'sleep', 'held']) expect(all({ action })).toBe(0); expect(all({ soldier: true })).toBe(0); expect(all({ action: 'idle' })).toBeGreaterThan(0.7); });
  it('does not flicker at the border', () => { for (let id = 1; id < 200; id++) for (let night = 0; night < 1; night += 0.01) if (carries({ id, action: 'walk', night })) { expect(carries({ id, action: 'walk', night: night - 0.02, lit: true })).toBe(true); break; } });
});

describe('the lantern of near people', () => {
  const people = [['landlady', 'adult'], ['porter', 'adult'], ['girl', 'child'], ['elder', 'elder']].map(([n, stage]) => ({ n, stage, p: human(n) }));
  it('the arm reaches it, nothing goes through the body, and it hangs beside the legs above the ground: walking and standing, good and evil', () => {
    const wrong = new Map();
    for (const { n, stage, p } of people) { const body = bodyOf(p); for (const good of [true, false]) for (const act of ['walk', 'idle']) for (let id = 1; id < 7; id++) for (let i = 0; i < 12; i++) {
      const g = gaitOf(id, stage, { good, wide: p.build?.[0] }); let o; if (act === 'walk') { o = doing('walk', p, (i / 12) * 1.02); const z = o.pos[1]; o.pos = [0, 0]; for (const s of ['L', 'R']) { o.feet[s].p[2] -= z; o.hands[s].p.z -= z; } stroll(o, p, g, i / 12); } else o = play('idle', p, { t: i * 1.7, since: i * 1.7, way: 0, seed: id / 7, good, child: stage === 'child', hand: false, mood: 60 });
      lanternArm(o, p, { good, turn: act === 'walk' ? i / 12 : 0, stage }); o.look = new T.Vector3(0, p.height * 0.9, 4); p.pose(0, o); const m = body.measure(o);
      for (const b of ['hand', 'head']) if (m[b] > body.bad[b] + 0.004) wrong.set(`${n} ${act} ${good} ${b}`, m[b].toFixed(3)); if (m.trunk > body.bad.trunk + 0.004 && !g.back) { const plain = m.trunk; o.hands.R = { ...o.hands.R, p: o.hands.R.p.clone().add(new T.Vector3(-1, 0, 0)) }; p.pose(0, o); if (body.measure(o).trunk < plain - 0.004) wrong.set(`${n} ${act} ${good} trunk`, plain.toFixed(3)); o = null; }
      if (!o) continue; const x = placeLantern(createLantern(), o.things.at(-1), o, p); expect(x.position.distanceTo(o.hands.R.p)).toBeLessThan(0.03); expect(x.position.y - (HANG + 0.09) * x.scale.y).toBeGreaterThan(0.2 * p.height); expect(-x.position.x - 0.066 * x.scale.x).toBeGreaterThan((p.build?.[0] ?? 0.16 * p.height / 1.68) * 0.75);
    } }
    expect(Object.fromEntries(wrong)).toEqual({});
  });
  it('comes and goes softly and never hangs from a hand that is not there yet', () => { const { p } = people[0], o = doing('talk', p, 1), was = o.hands.R.p.clone(); lanternArm(o, p, { good: true, turn: 0, k: 0 }); expect(o.hands.R.p.distanceTo(was)).toBe(0); expect(o.things ?? []).toHaveLength(0); });
  it('its light fits the materials of people in this version of three', () => {
    for (const lib of [T.ShaderLib.standard, T.ShaderLib.physical]) { for (const h of LAMP_HOOKS) expect(lib.fragmentShader).toContain(h); expect(lib.fragmentShader.indexOf('#include <normal_fragment_begin>')).toBeLessThan(lib.fragmentShader.indexOf(LAMP_HOOKS[0])); const s = { uniforms: {}, fragmentShader: lib.fragmentShader }, u = lampUniforms(); lampLight(s, u); expect(s.uniforms.uLamp).toBe(u.uLamp); expect(s.fragmentShader.split('uLamp.w>0.').length).toBe(2); }
    const u = lampUniforms(), cam = new T.PerspectiveCamera(); cam.position.set(0, 1, 5); cam.updateMatrixWorld(); shineOn(u, { x: 0, y: 1, z: 0, night: 1, evil: 0 }, cam.matrixWorldInverse); expect(u.uLamp.value.z).toBeCloseTo(-5); expect(u.uLamp.value.w).toBeGreaterThan(0.5); shineOn(u, null, cam.matrixWorldInverse); expect(u.uLamp.value.w).toBe(0);
  });
});

describe('the lanterns of the crowd', () => {
  it('two draw calls for everybody, nothing by day', () => {
    const root = new T.Group(), l = createLanterns(root, { capacity: 4 }), drawn = () => root.children.filter((o) => o.visible).length; l.begin(); l.end(); expect(drawn()).toBe(0);
    l.begin(); for (let i = 0; i < 120; i++) l.add(i, 1, 0, 0, { d: i }); l.end(); expect(root.children).toHaveLength(2); expect(drawn()).toBe(2); expect(l.count).toBe(120); expect(l.bodies.count).toBe(BODY); expect(/** @type {any} */ (l.glow.geometry).instanceCount).toBe(240);
    const g = l.bodies.geometry.attributes.position.count / 3; expect(g).toBeLessThan(90); l.begin(); l.end(); expect(drawn()).toBe(0);
    const low = createLanterns(root, { pools: false }); low.begin(); low.add(0, 1, 0, 0); low.end(); expect(/** @type {any} */ (low.glow.geometry).instanceCount).toBe(1); low.dispose(); l.dispose(); expect(root.children).toHaveLength(0);
  });
  it('growing keeps those of the same frame', () => { const l = createLanterns(new T.Group(), { capacity: 1 }); l.begin(); for (let i = 0; i < 5; i++) l.add(i + 1, 1, 0, 0); l.end(); expect(l.bodies.instanceMatrix.array[12]).toBe(1); expect(l.glow.geometry.attributes.iLamp.array[0]).toBe(1); expect(l.bodies.instanceMatrix.array[16 * 4 + 12]).toBe(5); });
  it('finds the one that lights a face', () => { const l = createLanterns(new T.Group()); l.begin(); l.add(0, 1, 0, 0); l.add(1, 1, 0, 0); l.end(); l.begin(); expect(l.nearest(0.9, 1, 0)?.x).toBe(1); expect(l.nearest(LIGHTS + 1.1, 1, 0)).toBe(null); });
  it('hangs from the right hand, swings with the step, more under a good god', () => {
    const [x, y, z] = crowdLantern(0, 1, 0, true, true); expect(x).toBeLessThan(-0.2); expect(y).toBeGreaterThan(0.45); expect(y).toBeLessThan(0.8); const wide = (good) => crowdLantern(0, 1, 0.25, true, good)[2] - crowdLantern(0, 1, 0.75, true, good)[2]; expect(wide(true)).toBeGreaterThan(wide(false) * 2); expect(z).toBeCloseTo(0.04, 2);
    const t = crowdLantern(Math.PI / 2, 1, 0, true, true); expect(t[2]).toBeGreaterThan(0.2); // turned to +x the right hand is at +z
  });
  it('the shader is sound and follows the night', () => { expect(uniforms.uNight).toBeTruthy(); for (const s of Object.values(GLOW_SHADER)) for (const [a, b] of ['{}', '()']) expect(s.split(a).length).toBe(s.split(b).length); expect(GLOW_SHADER.fragment).toContain('uNight');
    expect(checkGlsl(GLOW_SHADER.vertex, { position: 'vec3', uv: 'vec2' })).toBeGreaterThan(3); expect(checkGlsl(GLOW_SHADER.fragment, { fogNear: 'float', fogFar: 'float', fogDensity: 'float', vFogDepth: 'float' })).toBeGreaterThan(3); });
});
