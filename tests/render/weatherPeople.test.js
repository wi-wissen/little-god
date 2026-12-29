import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { createHuman } from '../../src/render/models/folk/scene/human.js';
import { play } from '../../src/render/near/acts.js';
import { gaitOf } from '../../src/render/near/gait.js';
import { createProp, placeProp } from '../../src/render/near/props.js';
import { Stage } from '../../src/render/near/scenes.js';
import { SHELTER, Shelter, alongWalls, ease, underTree } from '../../src/render/near/shelter.js';
import { shown } from '../../src/render/near/shown.js';
import { DRIES, SOAKS, brave, grab, coverOf, drape, feel, hurried, minds, soak, stream, suits, wetLook } from '../../src/render/near/weather.js';
import { ALL_SCENES } from '../../src/render/near/villageScenes.js';
import { bodyOf } from './helpers-body.js';

const human = (n) => { const b = readFileSync(new URL(`../../public/folk/human-${n}-1.bin`, import.meta.url)); return createHuman(unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); };
const sky = (o = {}) => ({ rain: 0, snow: 0, dry: 0, wet: 0, wind: { x: 0, z: 0 }, ...o }), { hypot } = Math;

describe('people and the weather: what they feel', () => {
  it('reads the picture of the weather; without one it is fair', () => {
    expect(feel(null)).toEqual({ rain: 0, storm: 0, heat: 0, wind: [0, 0], wet: 0 });
    const s = feel(sky({ rain: 1, wind: { x: 12, z: 9 } })); expect(s.rain).toBe(1); expect(s.storm).toBe(1); expect(feel(sky({ rain: 0.7, wind: { x: 0, z: 7 } })).storm).toBe(0); expect(feel(sky({ dry: 1 })).heat).toBe(1); expect(feel(sky({ dry: 1 }), 1).heat).toBe(0); expect(feel(sky({ snow: 0.8 })).rain).toBe(1);
  });
  it('not everybody at once, and nobody to and fro', () => { const n = (k) => Array.from({ length: 200 }, (_, i) => minds(i, k)).filter(Boolean).length; expect(n(0.1)).toBe(0); expect(n(0.4)).toBeGreaterThan(60); expect(n(0.4)).toBeLessThan(180); expect(n(0.6)).toBe(200); for (let i = 0; i < 50; i++) if (minds(i, 0.4)) expect(minds(i, 0.3, true)).toBe(true); });
  it('a cloth or the hands; soldiers have a helmet', () => { const all = Array.from({ length: 300 }, (_, id) => coverOf({ id, stage: 'adult', sex: 1 })); expect(new Set(all)).toEqual(new Set(['shawl', 'hand'])); expect(coverOf({ id: 3, stage: 'adult', soldier: true })).toBe(null); });
  it('scenes wait for their weather', () => {
    const names = Object.keys(ALL_SCENES), fair = feel(sky()), rain = feel(sky({ rain: 0.7 })), storm = feel(sky({ rain: 1, wind: { x: 16, z: 0 } })); expect(names.every((n) => suits(n, fair))).toBe(true); for (const n of ['kite', 'wool', 'wreath']) expect(suits(n, rain), n).toBe(false); expect(names.some((n) => suits(n, rain))).toBe(true); expect(names.some((n) => suits(n, storm))).toBe(false); expect(suits('tug', feel(sky({ dry: 1 })))).toBe(false);
  });
  it('clothes get wet quickly and dry slowly', () => { let w = 0; for (let t = 0; t < SOAKS; t += 0.1) w = soak(w, 1, 0.1); expect(w).toBeGreaterThan(0.95); for (let t = 0; t < 30; t += 0.1) w = soak(w, 0, 0.1); expect(w).toBeGreaterThan(0.6); for (let t = 0; t < DRIES; t += 0.1) w = soak(w, 0, 0.1); expect(w).toBe(0); expect(DRIES).toBeGreaterThan(3 * SOAKS); expect(soak(1, 0.3, 0.1)).toBeGreaterThan(0.98); });
  it('darkens cloth more than skin', () => { const s = () => ({ uniforms: {}, fragmentShader: '#include <lights_physical_fragment>' }), u = { uWet: { value: 0 } }, a = s(), b = s(), c = s(); wetLook(a, 'human-dress', u); wetLook(b, 'human-drawn-head', u); wetLook(c, 'eye', u); expect(a.uniforms.uWet).toBe(u.uWet); expect(a.fragmentShader).toContain('uWet'); expect(b.fragmentShader).toContain('uWet'); expect(c.fragmentShader).not.toContain('uWet'); });
});

describe('people and the weather: how they stand and walk', () => {
  const people = ['landlady', 'weaver', 'baker', 'smith', 'elder', 'girl', 'boy', 'fjell-herder', 'fjell-shepherdess', 'seidin-calligrapher', 'ash-potter', 'ash-quarryman', 'ash-stargazer'].map((n) => [n, human(n)]);
  const at = (p, name, t, more = {}) => { const good = more.good ?? true, child = p.height < 1.4, w = { rain: 0, storm: 0, heat: 0, ...more }, gait = hurried(gaitOf(5, child ? 'child' : 'adult', { good }), w), o = play(name, p, { t, since: t, way: t * 1.2, seed: 0.37, good, child, hand: false, mood: 60, gait }); return brave(o, p, { wind: [0, -1], cover: 'shawl', good, t, seed: 0.37, walking: name === 'walk', lantern: false, ...w }); };
  it('fair weather changes nothing', () => { const p = people[0][1], a = at(p, 'walk', 1), b = play('walk', p, { t: 1, since: 1, way: 1.2, seed: 0.37, good: true, child: false, hand: false, mood: 60, gait: gaitOf(5, 'adult', { good: true }) }); expect(a.lean).toBe(b.lean); expect(a.hands.L.p).toEqual(b.hands.L.p); });
  it('arms get where they should and never through the body, in every weather, beyond what the same person does in fair weather', () => {
    const wrong = [];
    for (const [n, p] of people) { const body = bodyOf(p); for (const good of [true, false]) for (const name of ['walk', 'idle']) for (const [k, w] of Object.entries({ cloth: { rain: 1 }, hand: { rain: 1, cover: 'hand' }, heat: { heat: 1 }, against: { rain: 1, storm: 1 }, across: { storm: 1, wind: [1, 0], cover: 'hand' }, behind: { rain: 1, storm: 1, wind: [0, 1] } })) for (let t = 0; t < 12; t += 0.9) {
      const o = at(p, name, t, { good, ...w }); p.setAlignment(good ? 1 : 0); p.pose(t, { look: new T.Vector3(0, p.height * 0.93, 4), ...o }); const m = body.measure(o), fair = at(p, name, t, { good }); p.pose(t, { look: new T.Vector3(0, p.height * 0.93, 4), ...fair }); const f = body.measure(fair); for (const q in body.bad) if (m[q] > Math.max(body.bad[q], f[q] + 0.003)) wrong.push(`${n} ${good ? 'good' : 'evil'} ${name} ${k} ${q} ${m[q].toFixed(3)}`);
    } }
    expect([...new Set(wrong.map((w) => w))]).toEqual([]);
  });
  it('the hand beside the hip finds the cloth, the one at the brow leaves the eyes free', () => {
    for (const [n, p] of people) {
      const [x, y, z] = grab(p, -1), g = p.height / 1.68; let near = 1; for (const [k, m] of Object.entries(p.parts)) { if (/^(face|hands|sleeves|bell|boots|mane|tress|braid|bags)$/.test(k)) continue; const a = m.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i++) near = Math.min(near, hypot(a.getX(i) - x, a.getY(i) - y, a.getZ(i) - z)); }
      expect(near, n).toBeLessThan(0.05 * g);
      const palm = at(p, 'idle', 3, { storm: 1, wind: [0, 0] }).hands.L.p, eye = p.eyes[0]; expect(palm.y, n).toBeGreaterThan(eye.at[1] + eye.r + 0.03);
    }
  });
  it('skirt and apron do not rip when somebody bends: neighbours hang on the same bones', () => {
    for (const [n, p] of people) for (const k of ['skirt', 'apron']) {
      const G = p.parts[k]?.geometry; if (!G) continue; const at_ = G.attributes.skinIndex, w = G.attributes.skinWeight, y = G.attributes.position, spine = (i) => { let s = 0; for (let j = 0; j < 4; j++) if (at_.getComponent(i, j) === 1) s += w.getComponent(i, j); return s; }, hip = p.joints.legL.at[1]; let worst = 0;
      for (let i = 0; i < G.index.count; i += 3) { const t = [0, 1, 2].map((j) => G.index.getX(i + j)); if (t.some((v) => y.getY(v) > hip + 0.04)) continue; const s = t.map(spine); worst = Math.max(worst, Math.max(...s) - Math.min(...s)); }
      expect(worst, `${n} ${k}`).toBeLessThan(0.35);
    }
  });
  it('leans against the wind from every side, the evil ones less', () => {
    const p = people[0][1], lean = (wind, good = true) => at(p, 'walk', 2, { storm: 1, wind, good }).lean, fair = at(p, 'walk', 2).lean; expect(lean([0, -1])).toBeGreaterThan(fair + 0.15); expect(lean([0, 1])).toBeLessThan(fair); expect(lean([0, -1], false) - at(p, 'walk', 2, { good: false }).lean).toBeLessThan(0.12);
    const side = (x) => { const o = at(p, 'walk', 2, { storm: 1, wind: [x, 0] }); p.pose(2, o); p.object.updateMatrixWorld(true); return p.bones.head.getWorldPosition(new T.Vector3()).x; }; expect(side(1)).toBeLessThan(side(-1) - 0.05);
  });
  it('steps are shorter and quicker in the rain', () => { const g = gaitOf(9, 'adult'); expect(hurried(g, { rain: 1 }).step).toBeLessThan(g.step * 0.85); expect(hurried(g, {})).toEqual(g); });
  it('cloth streams with the wind and hangs in a calm', () => { const v = stream(new T.Vector3(), [15, 0], 1, 0.2); expect(v.x).toBeGreaterThan(0.03); expect(Math.abs(v.z)).toBeLessThan(1e-9); expect(stream(new T.Vector3(), [1, 0], 1, 0.2).length()).toBe(0); });
  it('the cloth lies outside of every head and leaves the face free', () => {
    for (const [n, p] of people) {
      const g = createProp('shawl'), cloth = drape(p), J = p.joints.head.at; expect(cloth.every(Number.isFinite), n).toBe(true);
      // No point of the hair above the brow sticks out: compare in the same direction
      const c = [0, (p.height - J[1]) * 0.5, 0.01], dir = (x, y, z) => { const l = hypot(x, y, z); return [x / l, y / l, z / l, l]; }, rows = []; for (let i = 0; i < cloth.length / 3; i++) rows.push(dir(cloth[i * 3] - c[0], cloth[i * 3 + 1] - c[1], cloth[i * 3 + 2] - c[2]));
      let out = 0, all = 0; for (const k of ['mane', 'face']) { const a = p.parts[k]?.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i += 7) { const v = dir(a.getX(i) - J[0] - c[0], a.getY(i) - J[1] - c[1], a.getZ(i) - J[2] - c[2]); if (v[1] < 0.75 || v[3] > 0.34) continue; let best = null, dot = 0; for (const r of rows) { const q = r[0] * v[0] + r[1] * v[1] + r[2] * v[2]; if (q > dot) { dot = q; best = r; } } all++; if (best && v[3] > best[3] + 0.004) out++; } }
      expect(out / all, n).toBeLessThan(0.03);
      const brow = 0.75 * (p.height - J[1]); for (let i = 0; i < cloth.length; i += 3) if (Math.abs(cloth[i]) < 0.03 && cloth[i + 2] > 0.06) expect(cloth[i + 1], n).toBeGreaterThan(brow * 0.8);
      const o = at(p, 'walk', 1, { rain: 1 }); p.pose(1, o); placeProp(g, { kind: 'shawl', colour: '#8a5a3c', wet: 0.5, wind: [9, 9], time: 1 }, o, p); expect(g.position.distanceTo(p.bones.head.getWorldPosition(new T.Vector3()))).toBeLessThan(0.02);
    }
  });
});

describe('people and the weather: shelter and shade', () => {
  const citizen = { act: 'idle', anim: 'stand' }, walls = (x, z, shade) => alongWalls({ x: 0, z: 0, w: 8, d: 6, yaw: 0, h: 5 }, shade ? { x: 0.6, y: 0.6, z: 0 } : null);
  const make = (free = () => true) => new Shelter({ places: walls, free });
  const run = (s, id, p, pos, why, seconds, good = true) => { let a = null, was = null, jump = 0; for (let t = 0; t < seconds; t += 0.05) { s.begin(0.05); a = s.place(id, p, pos, 0, why, false, good); s.end(); if (a && was) jump = Math.max(jump, hypot(a.x - was[0], a.z - was[1])); was = a ? [a.x, a.z] : null; } return { a, jump }; };
  it('goes to a wall, stands with the back to it, and comes back', () => {
    const s = make(), pos = { x: 0.5, z: -6 }, { a, jump } = run(s, 1, citizen, pos, 'rain', 6); expect(a.going).toBe(false); expect(Math.abs(a.z + 3.5)).toBeLessThan(0.05); expect(Math.cos(a.yaw)).toBeCloseTo(-1, 1); expect(jump).toBeLessThan(0.11); expect(shown.has(1)).toBe(true);
    expect(run(s, 1, citizen, pos, '', 6).a).toBe(null); expect(s.actors.size).toBe(0); expect(shown.has(1)).toBe(false);
  });
  it('whoever has something to do does not', () => { for (const p of [{ act: 'work' }, { act: 'work', path: [1] }, { act: 'idle', carry: { res: 'wood' } }, { act: 'flee' }, { act: 'idle', job: 'soldier' }]) expect(run(make(), 1, p, { x: 0, z: -6 }, 'rain', 2).a).toBe(null); });
  it('who passes in his free time waits a moment beside his way, then goes after himself', () => {
    const s = make(), p = { act: 'fun', path: [1] }; let far = 0, stood = 0, last = null; for (let t = 0; t < 22; t += 0.05) { s.begin(0.05); const pos = { x: -3 + t * 1.2, z: -6 }, a = s.place(1, p, pos, 0, 'rain', false, true); s.end(); if (a) { far = Math.max(far, hypot(a.x - pos.x, a.z - pos.z)); if (!a.going) stood++; } last = a; }
    expect(stood).toBeGreaterThan(40); expect(far).toBeLessThan(SHELTER.leash + 1.5); expect(last).toBe(null); expect(ease({ act: 'work', path: [1] })).toBe(0); expect(ease({ act: 'fun', anim: 'stand' })).toBe(2); expect(ease({ act: 'fun', anim: 'dance' })).toBe(0);
  });
  it('comes back when called away, and never two on one place', () => {
    const s = make(); for (let t = 0; t < 8; t += 0.05) { s.begin(0.05); for (let i = 1; i < 6; i++) s.place(i, citizen, { x: i * 0.3, z: -6 }, 0, 'rain', false, true); s.end(); } const l = [...s.actors.values()]; expect(l.length).toBe(5); for (const a of l) for (const b of l) if (a !== b) expect(hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(SHELTER.apart - 0.05);
    const r = run(s, 1, { act: 'work' }, { x: 0.3, z: -6 }, 'rain', 5); expect(r.a).toBe(null);
  });
  it('not through a wall, and nowhere if it is too far', () => { expect(run(make((x, z) => z > -5 || z < -5.6), 1, citizen, { x: 0, z: -6 }, 'rain', 2).a).toBe(null); expect(run(make(), 1, citizen, { x: 0, z: -16 }, 'rain', 2).a).toBe(null); });
  it('shade is on the side away from the sun', () => { const l = walls(0, 0, true); expect(l.length).toBeGreaterThan(0); for (const p of l) expect(p.x).toBeLessThan(-4); for (const p of underTree({ x: 2, z: 0, size: 1 }, { x: 0.6, y: 0.6, z: 0 })) expect(p.x).toBeLessThan(2); expect(alongWalls({ x: 0, z: 0, w: 8, d: 6, yaw: 0, h: 5 }, { x: 0.01, y: 1, z: 0 })).toEqual([]); expect(walls(0, 0, false).every((p) => !(p.z > 3 && Math.abs(p.x) < 1.2))).toBe(true); });
});

describe('a small scene and those who pass before it', () => {
  it('whoever stands between a close camera and the scene is not drawn, nobody else', () => {
    const s = new Stage({ free: () => true, names: [] }); s.eye = [0, 1.6, 6]; s.scene = { x: 0, z: 0, wide: 2, t: 1, beasts: [] }; s.actors.set(9, {});
    expect(s.hides(1, 0.2, 3)).toBe(true); expect(s.hides(1, 0, 5.8)).toBe(true); expect(s.hides(9, 0.2, 3)).toBe(false); expect(s.hides(1, 0, -2)).toBe(false); expect(s.hides(1, 3.5, 3)).toBe(false); expect(s.hides(1, 0, 8)).toBe(false); s.eye = [0, 1.6, 14]; expect(s.hides(1, 0.2, 3)).toBe(false); s.eye = [0, 1.6, 6]; s.scene.t = 0; expect(s.hides(1, 0.2, 3)).toBe(false);
  });
});
