// Measures at the bones of a near person: do hands and feet get where they should, and does an arm go through the body?

import * as T from 'three';
import { gripOf, handOf, heldBy, holdAt } from '../../src/render/models/folk/scene/grip.js';

const SIDES = [['L', 1], ['R', -1]], { hypot, max } = Math;
/** @param {any} p from createHuman */
export function bodyOf(p) {
  const J = p.joints, g = p.height / 1.68, own = { L: handOf(J, 'L'), R: handOf(J, 'R') }, v = (a) => new T.Vector3(...a), palm = {}, at = (n) => p.bones[n].getWorldPosition(new T.Vector3());
  for (const [s, q] of SIDES) { const h = v(J[`hand${s}`].at), f = v(J[`f1a${s}`].at).lerp(v(J[`f2a${s}`].at), 0.5).sub(h), len = f.length(), w = v(J[`f0a${s}`].at).sub(v(J[`f3a${s}`].at)), n = new T.Vector3().crossVectors(f, w).normalize(); f.normalize(); if (n.dot(v([-q, -0.4, 0])) < 0) n.negate(); palm[s] = f.multiplyScalar(len * 0.75).addScaledVector(n, 0.02 * g); }
  const seg = new T.Line3(), near = new T.Vector3(), into = (x, a, b, r) => { seg.set(a, b).closestPointToPoint(x, true, near); return r - near.distanceTo(x); };
  const top = p.height - J.head.at[1];
  return {
    /** What is still fine, metres */
    bad: { hand: 0.03, foot: 0.03, ground: 0.015, trunk: 0.02, head: 0.01, thigh: 0.03 },
    /** Metres of each fault for the pose just taken. hand, foot: beside the goal; ground: a foot under it; trunk, head, thigh: how deep an arm is in it */
    measure(o) {
      p.object.updateMatrixWorld(true); const m = { hand: 0, foot: 0, ground: 0, trunk: 0, head: 0, thigh: 0 }, hips = at('hips'), chest = at('chest'), neck = at('neck'), skull = p.bones.head.localToWorld(new T.Vector3(0, top * 0.5, top * 0.15));
      for (const [s] of SIDES) {
        const hand = palm[s].clone().applyMatrix4(p.bones[`hand${s}`].matrixWorld), elbow = at(`fore${s}`), wrist = at(`hand${s}`), foot = at(`foot${s}`), f = o.feet[s];
        const held = heldBy(o, s, g), goal = held ? holdAt(own[s], gripOf(own[s], held), new T.Vector3()).applyMatrix4(p.bones[`hand${s}`].matrixWorld) : hand; // what is held lies where the pose wants it, an empty palm likewise
        m.hand = max(m.hand, goal.distanceTo(o.hands[s].p));
        const rest = J[`foot${s}`].at; m.foot = max(m.foot, foot.distanceTo(v([f.p[0], f.p[1] + rest[1] + max(0, f.pitch ?? 0) * 0.05 * p.height, f.p[2]]).add(v([0, 0, rest[2]]).applyAxisAngle(new T.Vector3(0, 1, 0), o.yaw ?? 0))));
        if (!o.lie && !o.air) m.ground = max(m.ground, rest[1] - foot.y);
        // Bodice and skirt are about 0.1 m deep and wider aside; the elbow lies at the ribs, the palm may touch
        for (const [x, r] of [[elbow.clone().lerp(wrist, 0.5), 0.1], [wrist, 0.1], [hand, 0.095]]) { m.trunk = max(m.trunk, into(x, hips, neck.clone().lerp(chest, 0.35), r * g)); m.head = max(m.head, 0.56 * top - x.distanceTo(skull)); for (const [q] of SIDES) m.thigh = max(m.thigh, into(x, at(`leg${q}`), at(`shin${q}`), 0.05 * g)); }
      }
      return m;
    },
  };
}
