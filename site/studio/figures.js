// Single figures of the game on transparent ground, for npm run site:pictures. self.shoot(spec) → { frames: [data url], width, height }.
// Nothing here knows a face or a size: the camera is set from the box of what was drawn, so new models need no new numbers.

import * as T from 'three';
import { createCreature } from '../../src/render/models/creature/index.js';
import { createHand } from '../../src/render/models/hand.js';
import { createHands } from '../../src/render/ending/hands.js';
import { advisorInSteps } from '../../src/render/models/advisors.js';
import { FolkInstances } from '../../src/render/models/folk.js';
import { load as loadAnimal } from '../../src/render/models/folk/animals/index.js';
import { files, load } from '../../src/render/models/folk/scene/pack.js';
import { texture, textures } from '../../src/render/models/folk/scene/stuff.js';
import { actor } from '../../src/render/models/folk/scene/acting.js';
import { doing } from '../../src/render/models/folk/scene/doing.js';
import { loadHuman, stand } from '../../src/render/models/folk/scene/human.js';
import { posture, stanceOf, legsOf } from '../../src/render/near/advisorActs.js';

files.base = '/folk/'; textures.base = '/textures/folk/';
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping;
const scene = new T.Scene(), sun = new T.DirectionalLight(), rim = new T.DirectionalLight(), sky = new T.HemisphereLight(), stage = new T.Group();
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0004;
scene.add(sun, sun.target, rim, sky, stage);
const mix = (a, b, k) => new T.Color(b).lerp(new T.Color(a), k), V = (...p) => new T.Vector3(...p), made = new Map();
const once = async (key, make) => { if (!made.has(key)) made.set(key, await make()); return made.get(key); };

/** Warm evening sun on the good side, wet grey day with embers behind on the evil one */
function light(a, size) {
  sun.color.copy(mix('#ffd49a', '#dbe3ea', a)); sun.intensity = T.MathUtils.lerp(2.5, 4, a);
  rim.color.copy(mix('#ffc27a', '#ff8a4a', a)); rim.intensity = T.MathUtils.lerp(2.6, 1.6, a);
  sky.color.copy(mix('#d6e4f0', '#aeb9c4', a)); sky.groundColor.copy(mix('#9a7a4c', '#4a4642', a)); sky.intensity = T.MathUtils.lerp(2.1, 1.7, a);
  sun.position.set(-1.6 * size, 1.7 * size, 1.9 * size); sun.target.position.set(0, size * 0.4, 0); sun.target.updateMatrixWorld(); rim.position.set(1.8 * size, 1.4 * size, -2 * size);
  Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.1, far: size * 7 }); sun.shadow.camera.updateProjectionMatrix();
}
const settle = async () => { for (let i = 0; i < 400 && ![...textures.all.values()].every((t) => t.image?.width); i++) await new Promise((r) => setTimeout(r, 50)); };

/** Each kind returns { object, size, set(frame) }; a frame overrides the spec. good: 1 … 0 evil */
const KINDS = {
  creature: async ({ id, grow = 1, look = [0, 0.75, 4] }) => {
    const c = await once(id, () => createCreature(id, { quality: 'high' })); c.setGrowth(grow);
    const size = c.height * c.object.scale.x;
    return { object: c.object, size, set({ good = 1, act = 'idle', time = 1.2 }) { c.setAlignment(good); c.lookAt(V(look[0] * size, look[1] * size, look[2] * size)); c.play('idle'); for (let i = 0; i < 30; i++) c.update(0.05); c.play(act); for (let t = 0; t < time; t += 0.05) c.update(0.05); } };
  },
  hand: async () => {
    const h = await once('hand', () => createHand());
    return { object: h.object, size: 5, set({ good = 1, act = 'open', time = 1 }) { h.setAlignment(good); h.object.traverse((o) => { if (o.isPoints) o.visible = false; }); h.setPose('open'); for (let i = 0; i < 120; i++) h.update(1 / 60); h.setPose(act); for (let i = 0; i < time * 60; i++) h.update(1 / 60); } };
  },
  /** A hand of one of the other gods, as it lies in the endings of the game */
  godhand: async ({ id }) => {
    const g = new T.Group(), all = await once(id, async () => { const it = createHands(g, null, 1); it.root = g; while (!it.make([id])); return it; }), { group, model } = all.all.get(id); group.visible = true;
    return { object: all.root, size: 5, own: true, set({ act = 'open' }) { model.setPose(act); for (let i = 0; i < 120; i++) model.update(1 / 60); group.traverse((o) => { if (o.isPoints) o.visible = false; }); } };
  },
  advisor: async ({ id }) => {
    const m = await once(id, async () => { const it = advisorInSteps(id, await load(`advisor-${id}`), Object.fromEntries(['skin', 'folds', 'hair', 'loops', 'dress'].map((k) => [k, texture(`../advisors/${id}-${k}`, k !== 'folds')])), {}); for (;;) { const n = it.next(); if (n.done) return n.value; } });
    return { object: m.object, size: m.height, own: true, set({ mood = 'calm', time = 1.5, look = [0, 0] }) {
      const stance = stanceOf(id, id, mood, 0.5), p = posture(id)(stance, 1), f = actor(id === 'flaum' ? 3 : 8)(time, stance.mood, { hold: true });
      if (m.uniforms.uShown) m.uniforms.uShown.value = 1;
      m.pose({ lean: p.lean, tilt: p.tilt + f.tilt, look: [look[0], look[1] + f.nod], glance: p.glance, hands: p.hands, legs: legsOf(id, time), face: { ...f, blink: 0 }, time, wind: id === 'flaum' ? [0.1, 0.03, -0.22] : [0.03, 0.03, -0.08] });
    } };
  },
  human: async ({ id, rank = 8 }) => {
    const p = await once(id, () => loadHuman(id)); p.setRank?.(rank);
    return { object: p.object, size: p.height, set({ good = 1, act = '', mood, time = 1.5, look = [0, 1.4, 4] }) { p.setAlignment(good); p.pose(time, { look: V(...look), ...(act ? doing(act, p, time, good > 0.5) : stand(id, p, good)), ...(mood ? { mood } : {}) }); } };
  },
  group: async ({ who }) => {
    const g = new T.Group(), all = await Promise.all(who.map(async ([id, x, turn]) => { const p = await loadHuman(id); g.add(p.object); return { id, p, turn, x }; }));
    return { object: g, size: 1.9, set({ good = 1, time = 1.5 }) { all.forEach(({ id, p, turn, x }, i) => { p.setAlignment(good); p.pose(time + i * 1.7, { look: V(Math.sin(-turn) * 4, 1.5, 4), ...stand(id, p, good), mood: 'happy' }); /* hands are given in the world, so first the pose, then the place */ p.object.position.x = x; p.object.rotation.y = turn; }); } };
  },
  animal: async ({ id }) => {
    await loadAnimal(id, true); const g = new T.Group(), folk = new FolkInstances(g, undefined, { close: Infinity, far: Infinity }), eye = new T.PerspectiveCamera(30, 1, 0.1, 50); eye.position.set(0, 1, 4);
    return { object: g, size: 1.2, set({ good = 1, act = 'stand', phase = 0 }) { folk.begin(0, eye); folk.put(0, 0, 0, 0, 1, good, { type: id, action: act, phase, speed: 0 }); folk.end(); } };
  },
};

/** @param {{ kind: string, id?: string, frames?: any[], angle?: number, high?: number, lens?: number, crop?: number, width: number, margin?: number }} spec crop: share of the figure from the top; one box for all frames */
self.shoot = async (spec) => {
  const { kind, frames = [{}], angle = 0, high = 0.08, lens = 24, width = 1000, margin = 0.03, crop = 0 } = spec, it = await KINDS[kind](spec);
  stage.clear(); stage.add(it.object);
  const cam = new T.PerspectiveCamera(lens, 1, 0.1, 500), S = it.size, D = (S * 0.95) / Math.tan((lens * Math.PI) / 360);
  cam.position.set(Math.sin(angle) * D, S * (0.5 + high * 4), Math.cos(angle) * D); cam.lookAt(0, S * 0.5, 0);
  const draw = async (f) => { const o = { ...spec, ...f }; light(it.own ? 1 : o.good ?? 1, S); it.set(o); stage.updateMatrixWorld(true); renderer.render(scene, cam); await settle(); renderer.render(scene, cam); };
  const side = 512, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = side;
  // first small: where is it?
  renderer.setPixelRatio(1); renderer.setSize(side, side, false);
  let x0 = side, y0 = side, x1 = 0, y1 = 0;
  for (const f of frames) { await draw(f); g.clearRect(0, 0, side, side); g.drawImage(renderer.domElement, 0, 0); const d = g.getImageData(0, 0, side, side).data; for (let i = 3, n = 0; i < d.length; i += 4, n++) if (d[i] > 24) { const x = n % side, y = (n / side) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  const tall = y1 - y0, m = margin * tall, w = x1 - x0 + 2 * m, h = crop ? tall * crop + m : tall + 2 * m, height = Math.round((width * h) / w), out = [], up = 2;
  cam.setViewOffset(side, side, x0 - m, y0 - m, w, h); renderer.setSize(width * up, height * up, false);
  c.width = width; c.height = height; g.imageSmoothingQuality = 'high';
  for (const f of frames) { await draw(f); g.clearRect(0, 0, width, height); g.drawImage(renderer.domElement, 0, 0, width, height); out.push(c.toDataURL('image/png')); }
  return { frames: out, width, height };
};
self.ready = true;
