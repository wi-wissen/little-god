// The body in motion: turns of the bones from a pose, paws that stay on the ground, contact with the ground. Metres, no drawing.
import { Quaternion, Vector3 } from 'three';
import { BONES, PARENT } from './skeleton.js';

const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1), DOWN = new Vector3(0, -1, 0), v = () => new Vector3(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const q1 = new Quaternion(), q2 = new Quaternion(), a1 = v(), a2 = v(), a3 = v(), a4 = v(), a5 = v(), a6 = v(), PAWS = [['HL', 'arm', 'fore', 'hand', 'fing', 'L'], ['HR', 'arm', 'fore', 'hand', 'fing', 'R'], ['FL', 'leg', 'shin', 'foot', 'toe', 'L'], ['FR', 'leg', 'shin', 'foot', 'toe', 'R']];
/** What touches the ground first when somebody lies down */
const LOW = ['fingL', 'fingR', 'hips', 'head'];
const turnX = (q, a) => q.set(Math.sin(a / 2), 0, 0, Math.cos(a / 2));
/** Turns about x, then y, then z of the parent */
const euler = (q, x, y, z) => { const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2), s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2); return q.set(s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 + s1 * s2 * c3, c1 * c2 * c3 - s1 * s2 * s3); };

/** @param {any} info of the baked file, see step-pack.mjs. @param {number} upright index of the age that stands upright as drawn */
export function createRig(info, upright = info.ages.length - 1, press = 0.06, planted = 0, stiff = 0, sole = null) { // stiff: how much of the bending of the back a shell takes away
  const map = (f) => Object.fromEntries(BONES.map((b) => [b, f(b)])), R = info.ages.map((a) => ({ rest: map((b) => new Vector3(...a.rest[b])), turn: map((b) => new Quaternion(...a.turn[b])), hips: new Vector3(...a.hips), stand: a.stand ? map((b) => new Quaternion(...a.stand[b])) : null }));
  // a species that is drawn on all fours at every age has a standing posture of its own (`stand` of its data file)
  const own = !!R[0].stand; if (own) upright = 0;
  const rest = map(v), arm = map(v), up = map(() => new Quaternion()), quad = map(() => new Quaternion()), B = map(() => new Quaternion()), E = map(() => new Quaternion()), L = map(() => new Quaternion()), Q = map(() => new Quaternion()), P = map(v);
  const stand = { up: {}, quad: {} }, high = { fing: 0, toe: 0 }, long = {}; let H = 1, tuck = 0, dip = 0, deep1 = 1, sink = 0, flat = 0, nod = 0, wide = 1;
  /** Drawn in: how much shorter the way to a joint gets */ const IN = { neck: 0.55, head: 0.95, arm: 0.35, fore: 0.8, hand: 0.8, fing: 0.4, leg: 0.3, shin: 0.8, foot: 0.8, toe: 0.4, tail1: 0.4 }, part = map((b) => IN[b.replace(/[LR]$/, '')] ?? 0), a7 = v(), way = (b) => (tuck > 0.001 && part[b] ? a7.copy(arm[b]).multiplyScalar(1 - part[b] * tuck) : arm[b]);
  const forward = (base, from) => { for (const b of BONES) { const p = PARENT[b]; if (p) { E[b].multiplyQuaternions(E[p], L[b]); P[b].copy(way(b)).applyQuaternion(Q[p]).add(P[p]); } else { E[b].copy(L[b]); P[b].copy(from); } Q[b].multiplyQuaternions(E[b], base[b]); } };
  /** Joints and postures for the shares of the ages. */
  function grow(all) {
    const k = all.length / 3, w = k > 1 ? [0, 1, 2].map((i) => all[i] + all[i + 3]) : all, turned = k > 1 ? all[3] + all[4] + all[5] : 0; tuck = 0;
    for (const b of BONES) { rest[b].set(0, 0, 0); R.forEach((a, i) => rest[b].addScaledVector(a.rest[b], all[i])); up[b].copy(R[upright].turn[b]); quad[b].copy(R[0].turn[b]).slerp(R[Math.min(1, upright)].turn[b], clamp(1 - w[0])); if (own) { up[b].copy(R[0].stand[b]).slerp(R[1].stand[b], clamp(1 - w[0])).slerp(R[2].stand[b], w[2]); quad[b].copy(R[0].turn[b]).slerp(R[1].turn[b], clamp(1 - w[0])).slerp(R[2].turn[b], w[2]); } if (turned) { up[b].slerp(R[upright + 3].turn[b], turned); quad[b].slerp(q2.copy(R[3].turn[b]).slerp(R[4].turn[b], clamp(1 - w[0])), turned); } }
    for (const b of BONES) arm[b].copy(rest[b]).sub(PARENT[b] ? rest[PARENT[b]] : rest[b]);
    for (const b of BONES) L[b].identity();
    const each = R.map((a) => { const s = 0; void s; return a; }), deep = (a, tip) => { let q = tip, y = 0; while (PARENT[q]) { const p = PARENT[q]; a1.copy(a.rest[q]).sub(a.rest[p]).applyQuaternion(a.turn[p]); y += a1.y; q = p; } return a.hips.y + y; };
    high.toe = each.reduce((s, a, i) => s + all[i] * deep(a, 'toeL'), 0); high.fing = each.reduce((s, a, i) => s + all[i] * (i % 3 === upright && upright ? deep(a, 'toeL') * 0.85 : deep(a, 'fingL')), 0);
    for (const [n, base] of [['up', up], ['quad', quad]]) { forward(base, a6.set(0, 0, 0)); const S = stand[n]; S.y = high.toe - P.toeL.y; S.z = R.reduce((s, a, i) => s + all[i] * a.hips.z, 0); S.shoulder = P.armL.y + S.y; S.reach = P.armL.z; for (const [k, , , end, tip, s] of PAWS) { const drop = P[tip + s].y - P[end + s].y; S[k] = P[end + s].clone(); S[k].z += S.z; S[k].y = (k[0] === 'H' ? high.fing : high.toe) - drop; } }
    // Offset only the contact targets. The skeleton and the upright pose keep their drawn dimensions.
    if (sole) for (const [k] of PAWS) {
      const pads = k[0] === 'H' ? sole.front : sole.rear;
      stand.quad[k].y += w.reduce((sum, weight, i) => sum + weight * pads[i], 0);
    }
    for (const [k, a, b, c, , s] of PAWS) long[k] = [arm[b + s].length(), arm[c + s].length()]; H = stand.quad.y; wide = Math.abs(rest.legL.x);
    // front legs shorter than the hind ones (the adult): the body leans down until the paws reach the ground
    const need = stand.quad.HL.y + (long.HL[0] + long.HL[1]) * 0.94, over = stand.quad.shoulder - need; nod = info.ages.reduce((s, a, i) => s + all[i] * (a.nod ?? 0), 0); dip = over > 0 && upright ? w[upright] * Math.asin(clamp(over / Math.max(0.1, stand.quad.reach), 0, 0.7)) : 0;
    flat = planted * clamp(w[upright] / 0.3); /* the hands of the adult, drawn hanging, turn to stand flat between the ages */ sink = planted * 0.055 * stand.quad.y * clamp(w[upright] / 0.2) * (1 - 0.5 * ss(0.4, 0.8, w[upright])); deep1 = ss(0, 0.06, w[upright]) / Math.max(1e-3, w[upright]); // planted: with the front hooves on the ground he leans far enough at every age between, none hangs above it
  }
  /** Bends a limb so that its end lies at T; w: how far. */
  function reach(k, root, mid, end, T, w, stride) {
    const A = P[root], M = P[mid], O = P[end], [la, lb] = long[k]; a1.copy(O).lerp(T, w).sub(A); const d = clamp(a1.length(), Math.abs(la - lb) * 1.02 + 1e-4, (la + lb) * 0.998); a1.normalize();
    a2.copy(M).sub(A); a3.copy(a2).addScaledVector(a1, -a2.dot(a1)); if (a3.length() < la * 0.05) a3.addScaledVector(Z, k[0] === 'F' ? la * 0.1 : -la * 0.1).addScaledVector(a1, -a3.dot(a1)); a3.normalize();
    // A swinging paw crosses the resting limb. Its projected elbow can then flip sides.
    // Guide the bend in the direction of travel, back for elbows and forward for knees.
    if (stride > 0) {
      const front = k[0] === 'H', side = k[1] === 'L' ? 1 : -1;
      a4.crossVectors(X, a1).multiplyScalar(front ? 1 : -1);
      a4.x += side * (info.kind === 'turtle' ? 0.9 : 0.08);
      a3.lerp(a4.normalize(), stride);
      // Take the outside arc when the drawn and running poses bend in opposite directions.
      a3.x += side * 2 * stride * (1 - stride);
      a3.addScaledVector(a1, -a3.dot(a1)).normalize();
    }
    const co = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1); a4.copy(a1).multiplyScalar(la * co).addScaledVector(a3, la * Math.sqrt(1 - co * co)); // the new middle, from the root
    a5.copy(O).sub(M).normalize(); q1.setFromUnitVectors(a2.normalize(), a6.copy(a4).normalize()); Q[root].premultiply(q1); M.copy(A).add(a4); O.copy(A).addScaledVector(a1, d); a6.copy(O).sub(M).normalize(); q1.setFromUnitVectors(a5, a6); Q[mid].premultiply(q1);
  }
  /**
   * @param {Record<string, number>} c pose (acts.js) @param {number} s 0 upright .. 1 on four legs @param {{ yaw: number, pitch: number, bow?: number, breath: number, pet: number, time: number }} o
   */
  function pose(c, s, o) {
    for (const b of BONES) B[b].slerpQuaternions(up[b], quad[b], s); tuck = clamp(c.tuck ?? 0); const bend = 1 - stiff;
    const S0 = stand.up, S1 = stand.quad, tall = planted ? c.plantH * (1 - clamp(-c.rise * 4)) : 0 /* not when he lies down */, mix = (a, b) => a + (b - a) * s; let lean = dip * (1 + (deep1 - 1) * tall) * s * (1 - clamp(-c.rise * 1.6)); H = mix(S0.y, S1.y);
    if (flat) for (const n of 'LR') for (const b of ['hand', 'fing']) B[b + n].premultiply(turnX(q1, flat * tall * s));
    euler(L.hips, c.hips0 + lean, c.hips1, c.hips2); euler(L.spine, c.spine0 * bend, c.spine1 * bend, c.spine2 * bend); euler(L.chest, (c.chest0 + o.breath * 0.012) * bend, c.chest1 * bend, c.chest2 * bend);
    euler(L.neck, c.neck0 - lean * 0.5 + o.pitch * 0.35, c.neck1 + o.yaw * 0.4, c.neck2 + o.pet * 0.08); euler(L.head, nod * 0.9 + (o.bow ?? 0) + c.head0 - lean * 0.5 + o.pitch * 0.5 + o.pet * 0.06, c.head1 + o.yaw * 0.45, c.head2 + o.pet * 0.2 - o.yaw * 0.05); turnX(L.jaw, clamp(c.jaw, 0, 1.1) * 0.62 - press * (o.slack ?? 1) * (1 - clamp(c.jaw * 8, 0, 1))); /* closed lips press together */
    for (const [n, k] of [['L', 1], ['R', -1]]) {
      L[`arm${n}`].setFromAxisAngle(X, -c[`arm${n}1`] + o.breath * 0.01).multiply(q1.setFromAxisAngle(Z, k * c[`arm${n}0`])).multiply(q2.setFromAxisAngle(DOWN, -k * c[`arm${n}2`])); turnX(L[`fore${n}`], -c[`fore${n}`]); euler(L[`hand${n}`], c[`hand${n}0`] * 0.8, 0, k * c[`hand${n}2`]); turnX(L[`fing${n}`], (c[`grab${n}`] ?? 0) * -1);
      euler(L[`leg${n}`], -c[`leg${n}0`], k * c[`leg${n}2`], k * c[`leg${n}1`]); turnX(L[`shin${n}`], c[`shin${n}`]); turnX(L[`foot${n}`], -c[`foot${n}`]); euler(L[`toe${n}`], clamp(-(c.hips0 + lean - c[`leg${n}0`] + c[`shin${n}`] - c[`foot${n}`]), -1.4, 1.2), 0, -k * c[`leg${n}1`] * 0.8 - c.hips2);
    }
    for (let i = 1; i < 6; i++) euler(L[`tail${i}`], (i === 1 ? c.tail0 * 0.75 : c.tail2 * -0.5 + c.tail0 * 0.06), c.tail1 * (i === 1 ? 0.4 : 0.42) + Math.sin(o.time * 1.9 - i * 0.8) * 0.06, 0);
    a6.set(-c.sway * wide * 0.8, mix(S0.y, S1.y) + c.rise * H, mix(S0.z, S1.z) + c.push * H); const from = a6.clone(); forward(B, from);
    // what is not planted decides by its lowest point how high the body is
    const free = 1 - c.plantF * (1 - ss(0, 0.5, tuck)); let low = 0;
    if (free > 0.001 || c.sit > 0.01) { low = Infinity; const t = high.toe; for (const n of 'LR') { low = Math.min(low, P[`toe${n}`].y - t); a1.set(0, 0, t * 2).applyQuaternion(E[`toe${n}`]).add(P[`toe${n}`]); low = Math.min(low, a1.y - t, P[`foot${n}`].y - t * 1.6, P[`shin${n}`].y - t * 1.4); } if (c.sit > 0.01) low = Math.min(low, P.hips.y - wide * 1.25); const dy = -low * free + c.lift * H * 0.25 * free; for (const b of BONES) P[b].y += dy; low = dy; }
    // sitting with short arms: the chest comes down until the front paws stand on the ground
    if (c.hips0 < -0.2 && c.plantH > 0.5 && s > 0.01) { const over = Math.min(P.armL.y, P.armR.y) - S1.HL.y - (long.HL[0] + long.HL[1]) * 0.97; if (over > 0) { const more = Math.asin(clamp(over / Math.max(0.1, S1.reach), 0, 0.7)) * s; lean += more; from.y += low; euler(L.hips, c.hips0 + lean, c.hips1, c.hips2); euler(L.neck, c.neck0 - lean * 0.6 + o.pitch * 0.35, c.neck1 + o.yaw * 0.4, c.neck2 + o.pet * 0.08); forward(B, from); } }
    // Establish the bend early in the transition, before the paw passes under the body.
    const stride = own ? 0 : ss(0, 0.25, c.stride);
    for (const [k, a, b, e, tip, n] of PAWS) {
      const w = (k[0] === 'H' ? c.plantH : c.plantF) * (1 - ss(0, 0.5, tuck)); if (w < 0.001) continue; const p0 = c[`p${k}0`], p1 = c[`p${k}1`]; a5.copy(S0[k]).lerp(S1[k], s); if (k[0] === 'H') a5.y -= sink * tall * s; a5.z += p0 * H; a5.y += p1 * H; if (k[0] === 'H') a5.x += (n === 'L' ? 1 : -1) * c[`p${k}2`] * H; const T = a5.clone(), hold = w * (1 - 0.8 * ss(0.12, 0.6, p1)), end = e + n, toe = tip + n;
      // Only the two segments above the wrist or hock can fold to lift it.
      // Keep room for the bend even when the back dips mid-stride.
      const span = long[k][0] + long[k][1];
      T.y -= stride * p1 * Math.max(0, H - 0.8 * span);
      reach(k, a + n, b + n, end, T, w, stride);
      // Fold the paw back during recovery and unfold it before contact.
      const roll = clamp(-p0 * 0.5, -0.6, 0.6) * ss(0, 0.2, p1) + stride * p1 * (k[0] === 'H' ? 2 : 1);
      Q[end].slerp(q2.copy(B[end]).premultiply(turnX(q1, roll)), hold);
      P[toe].copy(arm[toe]).applyQuaternion(Q[end]).add(P[end]); Q[toe].copy(B[toe]).slerp(q2.copy(Q[end]).multiply(q1.copy(B[end]).invert()).multiply(B[toe]), 1 - hold);
    }
    // falling out of an upright stance nothing goes into the ground: the whole body is lifted instead
    let deepest = 0; for (const b of LOW) deepest = Math.min(deepest, P[b].y); const lift = -deepest - 0.03 * S0.y; if (lift > 0) for (const b of BONES) P[b].y += lift;
    return P;
  }
  /** Writes the pose into bones: place relative to the parent. @param {Record<string, import('three').Bone>} bones */
  function write(bones) { for (const b of BONES) { const p = PARENT[b], o = bones[b]; if (!p) { o.position.copy(P[b]); o.quaternion.copy(Q[b]); continue; } o.position.copy(way(b)); if (part.head) { const z = b === 'head' ? 1 - 0.42 * tuck : /^(hand|foot)/.test(b) ? 1 - 0.3 * tuck : 1; if (o.scale.x !== z) o.scale.setScalar(z); } o.quaternion.copy(q1.copy(Q[p]).invert().multiply(Q[b])); } }
  return { rest, P, Q, E, L, arm, get tuck() { return tuck; }, grow, pose, write, stand, get leg() { return stand.quad.y; }, get legUp() { return stand.up.y; }, get dip() { return dip; } };
}
