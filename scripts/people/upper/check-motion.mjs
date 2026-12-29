// Exercise the vertices actually referenced by each index buffer, not just
// the list of bones (which still exists even if a fingertip disappears).
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { CAST } from '../../../src/render/near/cast.js';
import { VARIANTS } from '../../../src/render/models/folk/scene/variants.js';
import { createHuman, vary } from '../../../src/render/models/folk/scene/human.js';
import { pack, unpack } from '../../../src/render/models/folk/scene/pack.js';
import { doing } from '../../../src/render/models/folk/scene/doing.js';
import { makeThin } from './thin.js';
const thin = await makeThin();
const game = process.argv.includes('--game');
const names = game
  ? Object.keys(CAST).filter((n) => !CAST[n][5]?.later && CAST[n][5]?.story !== 'mira')
  : ['boy', 'priestess', 'soldier-fjell-sword'];
function parts(name, suffix) {
  const other = VARIANTS[name],
    base = other?.from ?? name;
  const path = suffix === 'mid' ? 'mid/human-' + base : 'human-' + base + suffix;
  const src = unpack(new Uint8Array(readFileSync('public/folk/' + path + '.bin')).buffer);
  return other ? vary(src, other) : src;
}
const handPose = (h, curl) => {
  h.pose(0, { plain: true, face: {}, hands: { L: { curl }, R: { curl } } });
  h.object.updateMatrixWorld(true);
  const hand = h.parts.hands,
    g = hand.geometry;
  const out = {};
  for (const v of new Set(g.index.array)) {
    const pt = hand.getVertexPosition(v, new Vector3());
    for (let j = 0; j < 4; j++) {
      const weight = g.attributes.skinWeight.getComponent(v, j);
      if (weight < 0.05) continue;
      const bone = hand.skeleton.bones[g.attributes.skinIndex.getComponent(v, j)].name;
      const m = /^(f[0-3]|th)([abc])([LR])$/.exec(bone);
      if (!m) continue;
      const key = m[1] + m[3];
      const local = h.bones['hand' + m[3]].worldToLocal(pt.clone());
      (out[key] ??= new Map()).set(v, local);
    }
  }
  return out;
};
function poseCheck(h, moves) {
  const open = handPose(h, 0),
    closed = handPose(h, 1);
  const travel = Object.keys(open).map((f) => Math.max(...Array.from(open[f], ([v, p]) => p.distanceTo(closed[f].get(v)))));
  assert.equal(travel.length, 10);
  assert(Math.min(...travel) > 0.005);
  const mesh = h.parts.face,
    ids = [...new Set(mesh.geometry.index.array)];
  const frame = (face) => {
    h.pose(0, { face, plain: true });
    h.object.updateMatrixWorld(true);
    return ids.map((v) => mesh.getVertexPosition(v, new Vector3()));
  };
  const base = frame({});
  const expressions = {};
  for (const move of ['blink', 'ah', 'oh', 'smile']) {
    assert(moves.includes(move));
    const posed = frame({ [move]: 1 });
    expressions[move] = Math.max(...posed.map((p, j) => p.distanceTo(base[j])));
    assert(expressions[move] > 0.0001, move);
  }
  const parts = ['hands', 'boots', 'sleeves', 'skirt', 'kilt', 'mane', 'braid', 'cloak', 'shield', 'sword'].filter((k) => h.parts[k]);
  const delta = {},
    eq = {};
  let sway = 0;
  const bones = new Set();
  for (const act of ['wave', 'talk', 'walk', 'carry', 'fight']) {
    const start = {};
    for (let i = 0; i < 24; i++) {
      const t = i * 0.05;
      const opts = doing(act, h, t);
      h.pose(t, opts);
      h.object.updateMatrixWorld(true);
      const origin = h.object.position;
      for (const [name, b] of Object.entries(h.bones)) {
        assert(b.matrixWorld.elements.every(Number.isFinite));
        bones.add(name);
      }
      sway = Math.max(sway, h.uniforms.uSway.value.length());
      for (const k of parts) {
        const m = h.parts[k],
          g = m.geometry;
        if (!m.visible || !m.parent.visible) continue;
        const points = [];
        for (let v = 0; v < g.index.count; v += Math.ceil(g.index.count / 45)) {
          const p = m.getVertexPosition(g.index.array[v], new Vector3()).applyMatrix4(m.matrixWorld).sub(origin);
          assert(p.toArray().every(Number.isFinite), k);
          points.push(p);
        }
        if (!start[k]) start[k] = points;
        const change = Math.max(...points.map((p, j) => p.distanceTo(start[k][j])));
        delta[k] = Math.max(delta[k] ?? 0, change);
        if (['shield', 'sword'].includes(k)) {
          const parent = h.bones[k === 'shield' ? 'handL' : 'handR'];
          let b = m;
          while (b && b !== parent) b = b.parent;
          assert.equal(b === parent, true, k);
          eq[k] = (eq[k] ?? 0) + 1;
        }
      }
    }
  }
  for (const k of parts) assert(delta[k] > 0.001, 'no motion ' + k);
  assert(sway > 0);
  return {
    fingers: travel.length,
    minMotionMm: Math.round(Math.min(...travel) * 1000),
    bones: bones.size,
    parts,
    eq,
    expressions: Object.keys(expressions),
  };
}
for (const name of names) {
  for (const variant of game ? ['dialogue', 'near', 'mid'] : ['full', 'middle', 'light', 'middleHands', 'hybrid']) {
    const src = parts(name, variant === 'full' || variant === 'dialogue' ? '' : variant === 'mid' ? 'mid' : '-1');
    if (game) assert(src.teeth && src.maw && src.lashes, name + ' ' + variant);
    if (variant === 'middleHands' || variant === 'hybrid') {
      const high = parts(name, '');
      assert.deepEqual(high.extra.names, src.extra.names);
      assert.deepEqual(high.extra.joints, src.extra.joints);
      assert.deepEqual(high.extra.moves, src.extra.moves);
      src.hands = high.hands;
      if (variant === 'hybrid') {
        if (name === 'soldier-fjell-sword') {
          for (const key of ['face', 'maw', 'teeth', 'lashes']) src[key] = high[key];
        }
        const dir = 'scripts/people/work/upper/hybrid';
        mkdirSync(dir, { recursive: true });
        writeFileSync(dir + '/human-' + name + '-1.bin', pack(src, src.extra));
      }
    }
    const h = createHuman(src);
    if (variant === 'light') {
      const seen = new Set();
      for (const m of h.meshes) {
        const g = m.geometry;
        if (!g.index || seen.has(g)) continue;
        seen.add(g);
        const part = Object.keys(h.parts).find((k) => h.parts[k] === m) || 'eye';
        g.setIndex(thin(g, part, name, 'light'));
      }
    }
    h.setRank(4);
    h.setAlignment(1);
    h.pose(0, { face: {} });
    const triangles = h.triangles;
    console.log(
      JSON.stringify({
        name,
        variant,
        triangles,
        handTriangles: h.parts.hands.geometry.index.count / 3,
        mouth: !!h.parts.maw,
        teeth: !!h.parts.teeth,
        ...poseCheck(h, src.extra.moves),
      }),
    );
    h.dispose();
  }
}
