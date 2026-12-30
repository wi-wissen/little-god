import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { createAdvisor } from '../../src/render/models/advisors.js';
import * as film from '../../src/render/models/russFilm.js';
import * as flaum from '../../src/render/models/flaumFilm.js';
import { sample } from '../../scripts/people/russ-film/lod.mjs';
import { geometry as distantGeometry } from '../../scripts/people/russ-film/worldFar.js';
import { TRIANGLES } from '../../src/render/near/farFile.js';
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
for (const costume of [film, flaum]) {
  const name = costume.character;
  it('loads the Blender costume for ' + name + ' and binds the moving edges to the same skeleton', () => {
    const baked = unpack(new Uint8Array(readFileSync('public/folk/' + name + '-film.bin')).buffer);
    const model = createAdvisor(name, parts(name), null, { film: { ...costume, baked } });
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
    const action = posture(name);
    for (const stance of Object.values(STANCES[name])) {
      model.pose({ ...action(stance, 0.25), legs: legsOf(name, 2.2), time: 2.2 });
      model.object.updateMatrixWorld(true);
      for (const b of Object.values(model.bones)) expect(b.matrixWorld.elements.every(Number.isFinite)).toBe(true);
    }
    model.dispose();
  });

  it('retains the rig and stays within the model budgets for ' + name, () => {
    const base = parts(name),
      source = createAdvisor(name, base, null, { film: costume });
    for (const light of [false, true]) {
      const src = parts(name + (light ? '-1' : ''));
      expect(src.extra.names).toEqual(base.extra.names);
      expect(src.extra.joints).toEqual(base.extra.joints);
      const baked = { body: sample(source.meshes[2].geometry, light, name), veil: source.meshes[3].geometry.clone() };
      const model = createAdvisor(name, src, null, { light, film: { ...costume, baked, tier: light ? 'low' : 'high' } });
      expect(model.meshes[2].geometry).toBe(baked.body);
      expect(model.triangles).toBeLessThan(light ? 12000 : 40000);
      const g = baked.body;
      expect(g.index.array.every((i) => i < g.attributes.position.count)).toBe(true);
      for (const a of Object.values(g.attributes)) expect(a.array.every(Number.isFinite)).toBe(true);
      expect(g.attributes.skinIndex.array.every((i) => i < model.meshes[2].skeleton.bones.length)).toBe(true);
      // The palm and the shoulder ball use the same grid dimensions. Check
      // for a continuous palm between the wrist and the base of the fingers.
      for (const side of ['L', 'R']) {
        const joint = src.extra.names.indexOf('hand' + side);
        const { position, skinIndex, skinWeight } = g.attributes;
        const wrist = model.joints['hand' + side].at,
          knuckle = model.joints['f1a' + side].at;
        const direction = knuckle.map((x, i) => x - wrist[i]);
        const palm = new Set();
        for (let i = 0; i < position.count; i++) {
          if (skinIndex.getX(i) !== joint || skinWeight.getX(i) < 0.99) continue;
          const t = direction.reduce((a, x, k) => a + x * (position.getComponent(i, k) - wrist[k]), 0) / direction.reduce((a, x) => a + x * x, 0);
          if (t > 0.3 && t < 0.75) palm.add(i);
        }
        expect(palm.size).toBeGreaterThanOrEqual(5);
      }
      const action = posture(name),
        say = actor(name === 'russ' ? 8 : 3);
      for (const stance of Object.values(STANCES[name])) {
        model.pose({ ...action(stance, 0.25), legs: legsOf(name, 2.2), time: 2.2, face: say(2.2, stance.mood, { hold: true, talk: 1 }) });
        model.object.updateMatrixWorld(true);
        for (const b of Object.values(model.bones)) expect(b.matrixWorld.elements.every(Number.isFinite)).toBe(true);
      }
      model.dispose();
    }
    source.dispose();
  });
}

it.each(['film', 'near-body', 'mid-body'])('keeps the cloth exposed at both bent elbows pearl white in Flaum’s %s model', (tier) => {
  const { names, joints } = parts('flaum').extra;
  const { body } = unpack(new Uint8Array(readFileSync('public/folk/flaum-' + tier + '.bin')).buffer);
  const { position, color, fx, skinIndex } = body.attributes;
  for (const arm of ['foreL', 'foreR']) {
    const [x, y, z] = joints[arm].at, bone = names.indexOf(arm);
    const cloth = [];
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) !== bone || Math.round(fx.getZ(i)) !== 3) continue;
      if (Math.hypot(position.getX(i) - x, position.getY(i) - y, position.getZ(i) - z) > 0.065) continue;
      // The blue-to-red ratio distinguishes pearl (~0.71) from tan silk (~0.39) even in shadow.
      cloth.push(color.getZ(i) / color.getX(i));
    }
    expect(cloth.length).toBeGreaterThan(0);
    expect(Math.min(...cloth)).toBeGreaterThan(0.6);
  }
});

it('retains the four independently moving panels and their own UVs through the Blender export', () => {
  const baked = unpack(new Uint8Array(readFileSync('public/folk/flaum-film.bin')).buffer);
  const g = baked.body;
  const { fx, uv } = g.attributes;
  const panels = new Map();
  for (let i = 0; i < fx.count; i++) {
    const k = Math.round(fx.getZ(i));
    if (k < 6) continue;
    if (!panels.has(k)) panels.set(k, { waist: 0, hem: 0, sway: 0, lo: 1, hi: 0 });
    const p = panels.get(k),
      v = uv.getY(i),
      u = uv.getX(i);
    p.lo = Math.min(p.lo, u, v);
    p.hi = Math.max(p.hi, u, v);
    if (v < 0.002 && fx.getY(i) < 0.001) p.waist++;
    if (v > 0.998) p.hem++;
    p.sway = Math.max(p.sway, fx.getY(i));
  }
  expect(panels.size).toBe(4);
  let last = 0;
  for (const k of [6, 7, 8, 9]) {
    const p = panels.get(k);
    expect(p.lo).toBeGreaterThan(-0.001);
    expect(p.hi).toBeLessThan(1.001);
    expect(p.waist).toBeGreaterThan(0);
    expect(p.hem).toBeGreaterThan(20);
    expect(p.sway).toBeGreaterThan(last + 0.05);
    last = p.sway;
  }
});

for (const n of ['flaum', 'russ'])
  it('binds both distance meshes for ' + n + ' within the crowd limits', () => {
    const m = createAdvisor(n, parts(n + '-1'), null, { light: true });
    for (const tiny of [false, true]) {
      const g = distantGeometry(m, tiny);
      expect(g.index.count / 3).toBeLessThanOrEqual(TRIANGLES[tiny ? 1 : 0]);
      const { position, skinIndex } = g.attributes;
      expect(g.index.array.every((i) => i < position.count)).toBe(true);
      for (const a of Object.values(g.attributes)) expect(a.array.every(Number.isFinite)).toBe(true);
      expect(skinIndex.array.every((i) => i >= 0 && i < m.meshes[0].skeleton.bones.length)).toBe(true);
      for (const side of ['L', 'R']) expect(skinIndex.array.includes(m.meshes[0].skeleton.bones.indexOf(m.bones['hand' + side]))).toBe(true);
      g.dispose();
    }
    m.dispose();
  });

it('keeps the two film waists close in width under the sash and belt', () => {
  function halfWidth(name) {
    const { names } = parts(name).extra;
    const { body } = unpack(new Uint8Array(readFileSync('public/folk/' + name + '-film.bin')).buffer);
    const { position, skinIndex } = body.attributes;
    let width = 0;
    for (let i = 0; i < position.count; i++) {
      // Only the side seams at the waist. Ignore the bow, key, arms and wings.
      if (Math.abs(position.getY(i) - 1.046) > 0.022) continue;
      if (Math.abs(position.getZ(i) - 0.029) > 0.06) continue;
      if (!['spine', 'chest', 'hips'].includes(names[skinIndex.getX(i)])) continue;
      width = Math.max(width, Math.abs(position.getX(i)));
    }
    expect(width).toBeGreaterThan(0.1);
    return width;
  }
  expect(Math.abs(halfWidth('flaum') - halfWidth('russ'))).toBeLessThan(0.012);
});
