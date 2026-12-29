import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { armGeometry } from '../../src/render/models/folk/scene/arms.js';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { VARIANTS } from '../../src/render/models/folk/scene/variants.js';
import { armGeometry } from '../../src/render/models/folk/scene/arms.js';
import { createHuman, stand, vary } from '../../src/render/models/folk/scene/human.js';
import { LOOP, doing } from '../../src/render/models/folk/scene/doing.js';
import { needed } from '../../src/render/near/loads.js';
import { bodyOf } from './helpers-body.js';

/** Finished soldiers; a line for each */
const SOLDIERS = [
  'soldier-lindra-sword',
  'soldier-lindra-bow',
  'soldier-fjell-sword',
  'soldier-fjell-bow',
  'soldier-ash-sword',
  'soldier-ash-bow',
  'soldier-kambara-sword',
  'soldier-kambara-bow',
  'soldier-seidin-sword',
  'soldier-seidin-bow',
];
/** Parts that must not bend, as far as somebody wears them: on how many mixes of bones they may hang */
const HARD = { helmet: 1, crest: 1, plate: 1, greaves: 2 };
const file = (n, prefix = '') => {
  const name = n.replace(/-1$/, ''), v = VARIANTS[name], source = v ? n.replace(name, v.from) : n;
  const b = readFileSync(new URL(`../../public/folk/${prefix}human-${source}.bin`, import.meta.url)), parts = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  return v ? vary(parts, v) : parts;
};
const count = (g) => (g.index?.count ?? g.attributes.position.count) / 3, shown = (p) => p.meshes.reduce((n, m) => n + (m.visible && m.parent.visible !== false ? count(m.geometry) : 0), 0);
const seg2 = new T.Line3(), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), MOVES = ['march', 'fight', 'shoot', 'cheer', 'dead', 'idle'];
/** Skinned points of a part in the world */
const points = (m, step = 1) => { const P = m.geometry.attributes.position, l = []; for (let i = 0; i < P.count; i += step) { const v = V().fromBufferAttribute(P, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); l.push(v.applyMatrix4(m.matrixWorld)); } return l; };
const take = (p, what, t, a) => { const o = what === 'idle' ? stand('', p, a) : doing(what, p, t, a > 0.5); p.setAlignment(a); p.pose(t, { look: V(0, 1.5, 3), ...o }); p.object.updateMatrixWorld(true); return p.arms.drill({ hands: {}, feet: {}, ...o }); };

it('keeps Kambari weapons separate in the shared armoury, at both distances', () => {
  for (const kind of ['shield', 'sword', 'bow']) for (const far of [false, true]) {
    const shape = (people) => armGeometry(kind, people, far).attributes.position.array;
    const plain = shape('lindra'), local = shape('kambara');
    expect(plain.some((x, i) => x !== local[i]), kind).toBe(true);
    expect(shape('lindra').every((x, i) => x === plain[i])).toBe(true);
  }
});

for (const name of SOLDIERS) describe(name, () => {
  const p = createHuman(file(name)), near = createHuman(file(`${name}-1`)), far = createHuman(file(name, 'mid/')), g = p.height / 1.68, body = bodyOf(p), at = (b) => p.bones[b].getWorldPosition(V());

  it('keeps to its triangles with all weapons', () => {
    expect(count(p.parts.face.geometry)).toBeLessThanOrEqual(15000);
    for (const [q, most] of [[p, 55000], [near, 27000], [far, 10000]]) for (const good of [1, 0]) { q.setAlignment(good); for (const n of [1, 4, 10]) { q.setRank(n); expect(shown(q), `${most} level ${n}`).toBeLessThanOrEqual(most); } q.setRank(4); }
  });
  it('keeps animated eyelids, teeth and mouth lining when talking at close range', () => {
    near.pose(0, { face: { ah: 1, blink: 1 } });
    for (const part of ['face', 'lashes', 'maw', 'teeth']) {
      const mesh = near.parts[part];
      expect(mesh.visible).toBe(true);
      expect(mesh.morphTargetInfluences).toContain(1);
    }
    expect(near.parts.face.geometry.attributes.position.count).toBe(p.parts.face.geometry.attributes.position.count);
  });
  it('hard parts hang on fixed shares of bones: no plate bends', () => {
    for (const n of Object.keys(HARD).filter((k) => p.parts[k])) {
      const G = p.parts[n].geometry, S = G.attributes.skinIndex, W = G.attributes.skinWeight, mixes = new Set();
      for (let i = 0; i < S.count; i++) mixes.add([0, 1, 2, 3].filter((c) => W.getComponent(i, c) > 0.004).map((c) => `${S.getComponent(i, c)}:${W.getComponent(i, c).toFixed(2)}`).sort().join());
      expect(mixes.size, n).toBeLessThanOrEqual(HARD[n]);
    }
  });
  it('experience shows at crest, cloak and ornament, never at the size', () => {
    const seen = [1, 2, 4, 5, 7].map((n) => { p.setRank(n); return Object.keys(p.parts).filter((k) => p.parts[k].visible).join(); }); expect(new Set(seen).size).toBe(5); p.setRank(4);
  });
  it('marches, fights, shoots, cheers and falls without going through itself', () => {
    const worst = {}, note = (k, d, what) => { if (d > (worst[k]?.[0] ?? -9)) worst[k] = [d, what]; }, seg = new T.Line3(), c = V(), inv = new T.Matrix4();
    for (const a of [1, 0]) for (const what of MOVES) for (let i = 0; i < 12; i++) {
      const t = (i / 12) / (LOOP[what] ?? 0.5), o = take(p, what, t, a), id = `${what} ${a} ${t.toFixed(2)}`; if (what !== 'dead') { const m = body.measure({ ...stand('', p, a), ...o }); note('trunk', m.trunk, id); note('head', m.head, id); if (what !== 'march') note('hand', m.hand, id); }
      const skull = at('head').add(V(0, 0.09 * g, 0)), neck = at('neck'), hips = at('hips'), trunk = (v, r) => { seg.set(hips, neck).closestPointToPoint(v, true, c); return r - c.distanceTo(v); };
      for (const [k, w] of Object.entries(p.arms.own)) if (w.visible && k === 'sword') for (const v of points(w.children[0], 7)) { note('blade in the head', 0.1 * g - v.distanceTo(skull), id); note('blade in the trunk', trunk(v, 0.13 * g), id); }
      if (p.arms.own.quiver) for (const v of points(p.arms.own.quiver.children[0], 9)) note('quiver in the head', 0.09 * g - v.distanceTo(skull), id);
      if (p.arms.own.bow && what !== 'dead') for (const v of points(p.arms.own.bow.children[0], 5)) { note('bow in the head', 0.09 * g - v.distanceTo(skull), id); note('bow in the trunk', trunk(v, 0.11 * g), id); }
      if (p.arms.own.shield?.visible) { // the body as seen from the shield: nothing of head and trunk behind its front
        inv.copy(p.arms.own.shield.matrixWorld).invert(); const R = 0.285, probe = (b, r) => { for (const v of [b.clone()]) { v.applyMatrix4(inv); const q = Math.hypot(v.x, v.y) - R, z = Math.abs(v.z); note('shield in the body', r / g - Math.hypot(Math.max(0, q), z), id); } };
        probe(skull, 0.105 * g); for (const k of [0, 0.25, 0.5, 0.75, 1]) probe(hips.clone().lerp(neck, k), 0.13 * g); for (const s of ['L', 'R']) probe(at(`shin${s}`), 0.06 * g);
      }
    }
    for (const [k, [d, what]] of Object.entries(worst)) expect(d, `${k}: ${what}`).toBeLessThan({ trunk: 0.03, head: 0.02, hand: 0.05 }[k] ?? 0.015);
  });
  it('on the march neither sleeve nor fur comes through the shield, and the arms do not hang in the cape', () => {
    const inv = new T.Matrix4(), c = V(), R = 0.285, worst = { shield: [0, ''], cape: [0, ''] }, note = (k, d, id) => { if (d > worst[k][0]) worst[k] = [d, id]; }; p.setRank(10);
    for (const what of ['march', 'idle']) for (let i = 0; i < 8; i++) {
      const t = i / 8 / 0.5, id = `${what} ${t.toFixed(2)}`; take(p, what, t, 1); const { shield } = p.arms.own;
      if (shield?.visible) { inv.copy(shield.matrixWorld).invert(); for (const n of ['sleeves', 'leather', 'fur', 'furTips', 'cloak', 'cape'].filter((k) => p.parts[k]?.visible)) for (const v of points(p.parts[n])) { v.applyMatrix4(inv); const q = Math.hypot(v.x, v.y), d = v.z - (0.055 * (1 - (q / R) ** 2) - 0.012); if (q < R && d < 0.25) note('shield', d * g, `${n} ${id}`); } }
      if (p.parts.cape) { const cape = points(p.parts.cape); for (const s of ['L', 'R']) { const elbow = at(`fore${s}`), from = at(`arm${s}`).lerp(elbow, 0.45), hand = at(`hand${s}`); for (const v of cape) { seg2.set(from, elbow).closestPointToPoint(v, true, c); note('cape', 0.062 * g - c.distanceTo(v), `${s} ${id}`); seg2.set(elbow, hand).closestPointToPoint(v, true, c); note('cape', 0.045 * g - c.distanceTo(v), `${s} ${id}`); } } }
    }
    p.setRank(4); expect(worst.shield[0], worst.shield[1]).toBeLessThan(0.012); expect(worst.cape[0], worst.cape[1]).toBeLessThan(0.055);
  });
  it('no thigh comes through the skirt', () => {
    // a point counts when cloth lies between it and its bone, or when it is bare on the outer side; between the legs one may look out below an open hem
    const ray = new T.Ray(), hit = V(), A = V(), B = V(), C = V();
    for (const what of ['march', 'fight', 'cheer']) for (const t of [0.1, 0.4, 0.7, 1]) {
      take(p, what, t, 1); const skirt = points(p.parts.kilt), under = p.parts.legs ?? p.parts.trousers, ix = p.parts.kilt.geometry.index.array, low = points(under), rest = under.geometry.attributes.position; let all = 0, open = 0;
      const hem = Math.min(...Array.from({ length: p.parts.kilt.geometry.attributes.position.count }, (_, i) => p.parts.kilt.geometry.attributes.position.getY(i)));
      low.forEach((v, i) => { if (rest.getY(i) < hem + 0.05) return; const s = rest.getX(i) > 0 ? 'L' : 'R'; (rest.getY(i) < p.joints[`shin${s}`].at[1] ? seg2.set(at(`shin${s}`), at(`foot${s}`)) : seg2.set(at(`leg${s}`), at(`shin${s}`))).closestPointToPoint(v, true, hit); const bone = hit.clone(), d = v.clone().sub(bone).normalize(), cloth = (from, most) => { ray.set(from, d); for (let k = 0; k < ix.length; k += 3) if (ray.intersectTriangle(A.copy(skirt[ix[k]]), B.copy(skirt[ix[k + 1]]), C.copy(skirt[ix[k + 2]]), false, hit) && hit.distanceTo(from) < most) return true; return false; };
        const inner = d.dot(at(`shin${s === 'L' ? 'R' : 'L'}`).sub(at(`shin${s}`)).setY(0).normalize()) > 0.3; all++; if (!cloth(v, 9) && (!inner || cloth(bone, bone.distanceTo(v)))) open++; });
      expect(all).toBeGreaterThan(20); expect(open / Math.max(1, all), `${what} ${t}`).toBeLessThan(0.06);
    }
  });
  if (p.arms.own.bow) it('the bow stays out of head and trunk', () => {
    for (const what of MOVES.filter((w) => w !== 'dead')) for (let i = 0; i < 16; i++) {
      take(p, what, (i / 16) / (LOOP[what] ?? 0.5), 1); const skull = at('head').add(V(0, 0.09 * g, 0)), spine = new T.Line3(at('hips'), at('neck')), c = V();
      for (const v of points(p.arms.own.bow.children[0], 5)) { expect(v.distanceTo(skull), `head: ${what} ${i}`).toBeGreaterThan(0.14 * g); expect(spine.closestPointToPoint(v, true, c).distanceTo(v), `trunk: ${what} ${i}`).toBeGreaterThan(0.13 * g); }
    }
  });
  it('brings its own weapons, so that no plain ones are added', () => {
    if (p.arms.own.bow) { take(p, 'shoot', 1, 1); expect([p.arms.kinds.has('bow'), p.arms.own.bow.visible, p.arms.own.quiver.visible]).toEqual([true, true, true]); return; }
    expect(needed([{ kind: 'sword' }, { kind: 'arrow' }], true)).toEqual([{ kind: 'arrow' }]); expect(needed([{ kind: 'sword' }], false)).toHaveLength(1); expect(needed(undefined, true)).toEqual([]);
    const { arms } = p; if (arms.own.bow) { expect(arms.kinds.has('bow')).toBe(true); return; } take(p, 'fight', 0.3, 1); expect([arms.own.sword.visible, arms.own.hilt.visible]).toEqual([true, false]); take(p, 'march', 0.3, 1); expect([arms.own.sword.visible, arms.own.hilt.visible]).toEqual([false, true]);
  });
});


describe('shield backs', () => {
  it.each(['lindra', 'fjell', 'ash', 'seidin'])('keeps the wood inside the rim and behind the face for %s', people => {
    for (const far of [true, false]) {
      const g = armGeometry('shield', people, far);
      const { position: p, normal, gloss } = g.attributes;
      const rim = new Set();
      for (let i = 0; i < p.count; i++) {
        if (gloss.getX(i) >= 0) continue;
        const r = Math.hypot(p.getX(i), p.getY(i));
        expect(normal.getZ(i)).toBeLessThan(0);
        expect(p.getZ(i)).toBeCloseTo(0.055 * (1 - (r / 0.285) ** 2) - 0.012, 5);
        if (r > 0.28) rim.add(i);
      }
      expect(rim.size).toBeGreaterThan(0);
      g.dispose();
    }
  });
});
