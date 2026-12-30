import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { createAdvisor } from '../../src/render/models/advisors.js';
import * as film from '../../src/render/models/russFilm.js';
import { STANCES, legsOf, posture } from '../../src/render/near/advisorActs.js';
import { actor } from '../../src/render/models/folk/scene/acting.js';

function parts(id) {
  const b = readFileSync('public/folk/advisor-' + id + '.bin');
  return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
it('opts in to the film body only for high detail Ruß', () => {
  for (const id of ['russ', 'russ-1', 'flaum', 'flaum-1']) {
    const name = id.split('-')[0],
      light = id.endsWith('-1');
    const m = createAdvisor(name, parts(id), null, { film, light });
    if (id === 'russ') {
      expect(m.triangles).toBeGreaterThan(80000);
      expect(m.triangles).toBeLessThan(120000);
    } else expect(m.triangles).toBeLessThan(light ? 12000 : 40000);
    m.dispose();
  }
});
it('keeps the game rig, face and hair, with valid weights through the speaking poses', () => {
  const model = createAdvisor('russ', parts('russ'), null, { film }),
    game = createAdvisor('russ', parts('russ'));
  expect(game.triangles).toBe(39097);
  expect(model.meshes.length).toBe(game.meshes.length);
  for (const i of [0, 1, 4]) expect(model.meshes[i].geometry.index.count).toBe(game.meshes[i].geometry.index.count);
  const body = model.meshes[2],
    g = body.geometry,
    { skinWeight, skinIndex } = g.attributes;
  for (const a of Object.values(g.attributes)) expect(a.array.every(Number.isFinite)).toBe(true);
  expect(skinIndex.array.every((i) => i < body.skeleton.bones.length)).toBe(true);
  let error = 0;
  for (let i = 0; i < skinWeight.count; i++)
    error = Math.max(error, Math.abs(skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i) - 1));
  expect(error).toBeLessThan(0.00001);
  const pose = posture('russ'),
    say = actor(8);
  for (const stance of Object.values(STANCES.russ)) {
    const time = 20.57;
    const frame = { ...pose(stance, 1), legs: legsOf('russ', time), time, face: say(time, stance.mood, { hold: true, talk: 1 }) };
    for (const m of [model, game]) {
      m.pose(frame);
      m.object.updateMatrixWorld(true);
      for (const b of Object.values(m.bones)) expect(b.matrixWorld.elements.every(Number.isFinite)).toBe(true);
    }
    expect(model.meshes[0].morphTargetInfluences).toEqual(game.meshes[0].morphTargetInfluences);
  }
  game.dispose();
  model.dispose();
});
it('sets distinct finger proportions on both film hands without moving game joints', () => {
  const base = parts('russ').extra.joints;
  const before = JSON.stringify(base);
  const j = film.hands(base);
  for (const s of ['L', 'R']) {
    const dist = (a, b) => Math.hypot(...j[a + s].at.map((x, i) => x - j[b + s].at[i]));
    const length = [0, 1, 2, 3].map((i) => dist('f' + i + 'a', 'f' + i + 'b') + dist('f' + i + 'b', 'f' + i + 'c'));
    expect(length[1]).toBeGreaterThan(length[2]);
    expect(length[2]).toBeGreaterThan(length[0]);
    expect(length[3] / length[1]).toBeGreaterThan(0.67);
    expect(length[3] / length[1]).toBeLessThan(0.78);
    expect(dist('thc', 'f0a')).toBeLessThan(0.045);
  }
  expect(JSON.stringify(base)).toBe(before);
});
it('loads the Blender costume and binds the moving edges to the same skeleton', () => {
  const baked = unpack(new Uint8Array(readFileSync('public/folk/russ-film.bin')).buffer);
  const model = createAdvisor('russ', parts('russ'), null, { film: { ...film, baked } });
  expect(model.triangles).toBeLessThan(80000);
  expect(model.meshes[2].geometry).toBe(baked.body);
  expect(model.meshes[3].geometry).toBe(baked.veil);
  for (const g of [baked.body, baked.veil]) {
    const { position, skinWeight, skinIndex } = g.attributes;
    expect(g.index.array.every((i) => i < position.count)).toBe(true);
    expect(skinIndex.array.every((i) => i < model.meshes[2].skeleton.bones.length)).toBe(true);
    for (const a of Object.values(g.attributes)) expect(a.array.every(Number.isFinite)).toBe(true);
    let error = 0;
    for (let i = 0; i < position.count; i++)
      error = Math.max(error, Math.abs(skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i) - 1));
    expect(error).toBeLessThan(0.0001);
  }
  const action = posture('russ');
  for (const stance of Object.values(STANCES.russ)) {
    model.pose({ ...action(stance, 0.25), legs: legsOf('russ', 2.2), time: 2.2 });
    model.object.updateMatrixWorld(true);
    for (const b of Object.values(model.bones)) expect(b.matrixWorld.elements.every(Number.isFinite)).toBe(true);
  }
  model.dispose();
});
