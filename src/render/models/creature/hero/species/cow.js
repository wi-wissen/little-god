// What only the cow has: colours of the wicked side, posture, habits, pasture bell or nose ring, blossoms.
import * as T from 'three';
import { acts, beat, four, up } from '../acts.js';
import { blossoms } from '../jewel.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, V = (...a) => new T.Vector3(...a);
/** Measured on the drawing, per age, in its pixels [y up, z ahead]: joint of the neck, collar behind and in front, width of the strap, height of the bell */
const NECK = [{ m: 0.00464, neck: [236, 206], back: [277, 162], front: [205, 262], wide: 15, bell: 62 }, { m: 0.01238, neck: [326, 224], back: [364, 184], front: [313, 281], wide: 14, bell: 49 }, { m: 0.01397, neck: [636, 32], back: [663, -30], front: [632, 98], wide: 18, bell: 58 }];
/** Ring through the nostrils of the grown one: joint of the head, middle, radius */
const NOSE = { m: 0.01397, head: [704, 42], at: [727, 186], r: 19 };
export const ROUND = 40; const STUDS = 14;

/** Merges parts to one geometry with colours at the points: [geometry, colour, matrix?] */
export function joined(list) { const p = [], n = [], c = [], ix = []; for (const [g, colour, m] of list) { if (m) g.applyMatrix4(m); const k = new T.Color(colour), o = p.length / 3, a = g.attributes; p.push(...a.position.array); n.push(...a.normal.array); for (let i = 0; i < a.position.count; i++) c.push(k.r, k.g, k.b); if (g.index) for (const i of g.index.array) ix.push(i + o); else for (let i = 0; i < a.position.count; i++) ix.push(i + o); g.dispose(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; }
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(...s));
/** A flared pasture bell, flattened front and back, with a folded brass rim. */
function bell(fine) {
  const shape = [[0.006, -0.19], [0.19, -0.19], [0.26, -0.23], [0.29, -0.31], [0.30, -0.42], [0.32, -0.45], [0.32, -0.48], [0.31, -0.5], [0.39, -0.78], [0.43, -0.81], [0.45, -0.86], [0.44, -0.89], [0.395, -0.89], [0.36, -0.79], [0.26, -0.34], [0.005, -0.26]].reverse();
  const body = new T.LatheGeometry(shape.map(([x, y]) => new T.Vector2(x, y)), fine ? 32 : 16);
  const p = body.attributes.position, round = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.72);
  for (let i = 0; i < p.count; i++) {
    const r = shape[i % shape.length][0];
    p.setXYZ(i, r * round(p.getX(i) / r), p.getY(i), 0.72 * r * round(p.getZ(i) / r));
  }
  // Share the first and last profile so the brass shades smoothly across the front.
  const indices = body.index.array, seam = p.count - shape.length;
  for (let i = 0; i < indices.length; i++) if (indices[i] >= seam) indices[i] -= seam;
  body.computeVertexNormals();
  const brass = '#da922e', bronze = '#87451b', edge = '#ffcb63';
  const pieces = [
    [body, brass],
    [new T.TorusGeometry(0.096, 0.034, 6, 14), bronze, at(0, -0.091, 0)],
    [new T.CylinderGeometry(0.03, 0.03, 0.68, 7), bronze, at(0, -0.59, 0)],
    [new T.SphereGeometry(0.097, 10, 7), '#6f4021', at(0, -0.94, 0)],
  ];
  // A small raised daisy like the blossoms beside her ear.
  if (fine) {
    for (let i = 0; i < 7; i++) {
      const t = TAU * i / 7;
      pieces.push([new T.SphereGeometry(1, 6, 4), edge, at(0.079 * S(t), -0.642 + 0.079 * C(t), 0.255 - 0.016 * C(t), 0.2, 0, -t, [0.032, 0.061, 0.021])]);
    }
    pieces.push([new T.SphereGeometry(0.046, 8, 6), bronze, at(0, -0.642, 0.264)]);
  }
  const geo = joined(pieces), color = geo.attributes.color;
  const ramp = ['#643219', '#713c19', '#985424', edge, '#ffb841', '#ffc655', '#f4ab38', '#ab5b21', '#ce7b21', edge, '#f4b44b', '#a76221', brass, '#efac42', '#ffca63', bronze].map(c => new T.Color(c));
  for (let i = 0; i < p.count; i++) { const c = ramp[i % shape.length]; color.setXYZ(i, c.r, c.g, c.b); }
  return geo;
}
/** Outline of the neck where the plane of the collar cuts the skin, as radii at even angles (0 = in front) */
export function outline(p, ix, mid, x, up2, z, limit) {
  const r = new Float32Array(ROUND), a = V(), b = V(), q = V(); for (let i = 0; i < ix.length; i += 3) for (let e = 0; e < 3; e++) { a.fromArray(p, ix[i + e] * 3).sub(mid); b.fromArray(p, ix[i + (e + 1) % 3] * 3).sub(mid); const da = a.dot(up2), db = b.dot(up2); if (da > 0 === db > 0) continue; q.copy(a).lerp(b, da / (da - db)); const u = q.dot(x), v = q.dot(z), d = Math.hypot(u, v); if (d > limit) continue; const k = Math.round(((Math.atan2(u, v) / TAU + 1) % 1) * ROUND) % ROUND; r[k] = Math.max(r[k], d); }
  for (let n = 0; n < ROUND; n++) if (!r[n]) { let j = 1; while (j < ROUND && !r[(n + j) % ROUND] && !r[(n - j + ROUND) % ROUND]) j++; r[n] = Math.max(r[(n + j) % ROUND], r[(n - j + ROUND) % ROUND]); }
  for (let t = 0; t < 3; t++) { const o = r.slice(); for (let n = 0; n < ROUND; n++) r[n] = Math.max(o[n] * 0.96, (o[(n + ROUND - 1) % ROUND] + o[n] * 2 + o[(n + 1) % ROUND]) / 4); } return r;
}

/** The leather strap and bell recede into the coat as the bull gets his nose ring. */
function jewels({ info, lists, body, bones, quality, rig }) {
  const group = new T.Group(), hang = new T.Group(), X = V(1, 0, 0), fine = quality === 'high'; group.name = 'collar'; hang.name = 'bell'; bones.neck.add(group); body.add(hang);
  // per age, in metres from the joint of the neck at rest: middle, axes, outline, the line of the breast below
  const own = NECK.map((n, i) => { const A = info.ages[i], q = new T.Quaternion(...A.turn.neck).invert(), chest = new T.Quaternion(...A.turn.chest), P = ([y, z]) => V(0, y - n.neck[0], z - n.neck[1]).multiplyScalar(n.m).applyQuaternion(q), a = P(n.back), b = P(n.front), z = b.clone().sub(a).normalize(), y = V().crossVectors(z, X), mid = a.clone().add(b).multiplyScalar(0.5), J = V(...A.rest.neck), half = a.distanceTo(b) / 2, p = lists[`p${i}`];
    const r = outline(p, lists.ix1, mid.clone().add(J), X, y, z, half * 1.75), front = mid.clone().addScaledVector(z, r[0]); /* how steeply the breast falls below the collar */ let steep = 0; const from = front.clone().applyQuaternion(q.clone().invert()), v = V(), long = n.bell * n.m; for (let k = 0; k < p.length; k += 3) { if (Math.abs(p[k]) > long * 0.3) continue; v.fromArray(p, k).sub(J).applyQuaternion(chest).sub(from); if (v.y < -long * 0.3 && v.y > -long && v.z > -long) steep = Math.max(steep, Math.atan2(v.z, -v.y)); }
    return { mid, z, y, r, wide: n.wide * n.m, bell: long, front, fall: V(0, -C(Math.min(steep, 0.9)), S(Math.min(steep, 0.9))).applyQuaternion(chest.clone().invert()), px: n.m }; });
  // the strap: eight points around, [out, up] in thickness and width
  const CUT = [[0, -1], [0.75, -1], [1, -0.8], [1, -0.45], [1, 0.45], [1, 0.8], [0.75, 1], [0, 1]], N = CUT.length, g = new T.BufferGeometry(), pos = new Float32Array(ROUND * N * 3), col = new Float32Array(ROUND * N * 3), ix = []; for (let i = 0; i < ROUND; i++) for (let k = 0; k < N; k++) { const a = i * N + k, b = i * N + (k + 1) % N, c = ((i + 1) % ROUND) * N + k, d = ((i + 1) % ROUND) * N + (k + 1) % N; ix.push(a, c, b, b, c, d); } g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(ix);
  const strap = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide })), studs = new T.InstancedMesh(new T.SphereGeometry(1, fine ? 10 : 6, fine ? 6 : 4), new T.MeshStandardMaterial({ color: '#df9f51', roughness: 0.35, metalness: 0.25 }), STUDS), gold = new T.Mesh(bell(fine), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.27 })), ring = new T.Mesh(new T.TorusGeometry(1, 0.16, fine ? 12 : 7, fine ? 36 : 20), new T.MeshStandardMaterial({ color: '#c4b8a4', roughness: 0.29, metalness: 0.4 }));
  for (const o of [strap, studs, gold, ring]) { o.castShadow = true; o.frustumCulled = false; } strap.name = 'strap'; ring.name = 'nosering'; group.add(strap, studs); hang.add(gold); bones.head.add(ring);
  const leather = ['#49241a', '#b07140', '#794127'].map(c => new T.Color(c)), now = { mid: V(), y: V(), z: V(), front: V(), r: new Float32Array(ROUND), wide: 1, bell: 1, fall: V(), px: 1 }, v = V(), u = V(), m = new T.Matrix4(), q = new T.Quaternion(), one = V(0, 0, 1); let grown = 1, young = 0, good = 1, far = 0, sx = 0, sz = 0, vx = 0, vz = 0; const was = V(), pivot = V(), pull = V(); let fresh = true;
  const lay = () => {
    const strapSize = ss(0.27, 0.55, good), bellSize = ss(0.43, 0.72, good), bull = ss(0.55, 0.95, grown) * ss(0.48, 0.85, 1 - good);
    const W = now.wide * 0.58 * strapSize, D = now.wide * 0.3 * strapSize, out = now.px * lerp(-6, lerp(7, 5, grown), strapSize);
    for (let i = 0; i < ROUND; i++) { const a = i / ROUND * TAU; u.copy(X).multiplyScalar(S(a)).addScaledVector(now.z, C(a)); CUT.forEach(([d, h], k) => { const o = (i * N + k) * 3; v.copy(now.mid).addScaledVector(u, now.r[i] + out + D * d).addScaledVector(now.y, W * h).toArray(pos, o); leather[k === 2 || k === 5 ? 1 : k === 3 || k === 4 ? 2 : 0].toArray(col, o); }); }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals();
    for (let i = 0; i < STUDS; i++) { const a = (i + 0.5) / STUDS * TAU, f = a / TAU * ROUND, j = Math.floor(f), r = lerp(now.r[j % ROUND], now.r[(j + 1) % ROUND], f - j); u.copy(X).multiplyScalar(S(a)).addScaledVector(now.z, C(a)); const s = now.wide * 0.16 * strapSize; studs.setMatrixAt(i, m.compose(v.copy(now.mid).addScaledVector(u, r + out + D), q.setFromUnitVectors(one, u), V(s, s, s * 0.6))); } studs.instanceMatrix.needsUpdate = true;
    now.hang = now.bell * bellSize; gold.scale.setScalar(Math.max(1e-3, now.hang)); ring.scale.setScalar(Math.max(1e-3, NOSE.r * NOSE.m * bull));
    group.visible = strap.visible = strapSize > 0.01 && far < 3; studs.visible = group.visible && far < 2;
    hang.visible = gold.visible = bellSize > 0.01 && far < 3; ring.visible = bull > 0.01 && far < 2;
    now.front.copy(now.mid).addScaledVector(now.z, now.r[0] + out + D).addScaledVector(now.y, -W * 0.6);
  };
  return {
    grow(growth, w) { grown = growth; young = w[1]; for (const n of ['mid', 'y', 'z', 'fall']) { now[n].set(0, 0, 0); own.forEach((o, i) => now[n].addScaledVector(o[n], w[i])); } now.y.normalize(); now.z.normalize(); for (let i = 0; i < ROUND; i++) now.r[i] = own.reduce((s, o, k) => s + o.r[i] * w[k], 0); for (const n of ['wide', 'bell', 'px']) now[n] = own.reduce((s, o, k) => s + o[n] * w[k], 0);
      const A = info.ages[2]; ring.position.set(0, NOSE.at[0] - NOSE.head[0], NOSE.at[1] - NOSE.head[1]).multiplyScalar(NOSE.m).applyQuaternion(q.set(...A.turn.head).invert()); ring.rotation.x = -0.25; fresh = true; lay(); },
    align(a) { good = a; lay(); }, detail(l) { far = l; lay(); },
    /** Hangs straight down whatever the neck does, swings behind, never goes into the breast */
    update(dt, cur, { stance }) {
      if (!hang.visible) { fresh = true; return; }
      pivot.copy(now.front).applyQuaternion(rig.Q.neck).add(rig.P.neck); body.updateWorldMatrix(true, false); v.copy(pivot).applyMatrix4(body.matrixWorld); if (fresh) { was.copy(v); fresh = false; sx = sz = vx = vz = 0; } pull.copy(v).sub(was).divideScalar(Math.max(dt, 0.008) * Math.max(0.3, now.hang)); was.copy(v); pull.applyQuaternion(q.setFromRotationMatrix(body.matrixWorld).invert()).clampLength(0, 3);
      const h = Math.min(dt, 0.03); vx += (-pull.x * 6 - sx * 70) * h; vz += (-pull.z * 6 - sz * 70) * h; vx *= Math.exp(-h * 4); vz *= Math.exp(-h * 4); sx = Math.max(-0.6, Math.min(0.6, sx + vx * h)); sz = Math.max(-0.7, Math.min(0.7, sz + vz * h));
      // The young cow’s reference pose is on all fours. Standing up flattens the chest below the strap.
      u.copy(now.fall).applyQuaternion(rig.Q.chest);
      const clearance = Math.atan2(u.z, Math.max(0.15, -u.y)) + 0.04;
      const least = clearance - 0.32 * young * (1 - stance), lean = Math.max(0, least, sz + 0.02); if (sz < least) { sz = Math.max(sz, least - 0.02); vz = Math.max(vz, 0); }
      hang.position.copy(pivot); hang.rotation.set(-Math.min(lean, 1.3), 0, sx);
    },
  };
}
/** Everything the cow wears */
function build(o) {
  const all = [jewels(o), blossoms(o, { places: [{ at: 'earL', off: [-0.16, 0.4, 0.5], look: [0.4, 0.45, 0.8], turn: 0.3, size: 1 }, { at: 'earL', off: [0.03, 0.17, 0.46], look: [0.66, 0.2, 0.72], turn: 1.1, size: 0.7 }, { at: 'earL', off: [-0.4, 0.52, 0.56], look: [0.15, 0.6, 0.8], turn: 2, size: 0.6 }], size: (g) => 0.15 + 0.38 * g, colours: ['#f6d257', '#fff3c4', '#d98a22'] })];
  return Object.fromEntries(['grow', 'align', 'detail', 'update'].map((n) => [n, (...a) => all.forEach((x) => x[n]?.(...a))]));
}

const LEAP = acts().leap;

export default {
  /** Wicked colours, linear, on the colours of the drawing; `tufts`: the locks on the body keep the colour of the skin below them */
  horns: 0.7, thin: 0.72, press: 0.11,
  wicked: { young: 1, tone: [0.385, 0.34, 0.325], grey: 1, blot: 0, tufts: true, mane: [[0.075, 0.02, 0.012], [0.34, 0.085, 0.036]] },
  rises: [0.16, 0.4], planted: 0.42, gape: 0.85, /** never opens it like a pipe */ agape: 0.5, sink: 0.02, mouth: true, layers: { high: 4 }, down: ['run', 'sleep', 'faint', 'sit'], build,
  actions: {
    /** Heavier than the others: leaps less high */
    leap: { ...LEAP, quad: (t, o) => { const f = LEAP.quad(t, o); if (f.rise > 0) f.rise *= 0.5; return f; } },
    /** Habit: chews the cud, slowly and round, eyes half closed, an ear flicks */
    cud: { len: 7, rate: 4, up: (t) => { const k = beat(t, 0, 6.8, 0.6), a = t * 4.2; return up({ hips: [0, 0.05 * S(t * 0.8) * k, 0.03 * k], neck: [0.06 * k, 0, 0], head: [0.05 * k + 0.02 * S(a), 0.1 * k * S(t * 0.7), 0.06 * k * S(a)], armL: [0.3, 0.02, 0], armR: [0.3, 0.02, 0], jaw: k * (0.13 + 0.12 * S(a)), lid: 0.12 + 0.5 * k, smile: 0.55, ear: 0.4 * k * S(t * 1.9), look: 1 - 0.7 * k, plantF: 1 }); }, quad: (t) => { const k = beat(t, 0, 6.8, 0.6), a = t * 4.2; return four({ neck: [0.1 * k, 0, 0], head: [0.06 * k + 0.02 * S(a), 0.1 * k * S(t * 0.7), 0.08 * k * S(a)], jaw: k * (0.13 + 0.12 * S(a)), lid: 0.12 + 0.5 * k, smile: 0.55, ear: 0.4 * k * S(t * 1.9), look: 1 - 0.7 * k, tail: [0.12, S(t * 1.6) * 0.35, 0] }); } },
    /** Habit: a fly. The tail lashes, the head tosses, a hind leg stamps */
    flies: { len: 4.6, rate: 9, up: (t) => { const k = beat(t, 0, 4.4), h = beat(t, 1.2, 2.3, 0.2), w = S(t * 8.5); return up({ hips: [0, 0.1 * w * k, 0.04 * k], chest: [0, -0.08 * w * k, 0], neck: [0, 0.2 * h * S(t * 11), 0.08 * h], head: [-0.06 * k, 0.35 * h * S(t * 11), 0.2 * h * S(t * 11 + 1)], armR: [0.4 + 0.5 * beat(t, 2.4, 4.1, 0.25), 0.7 * beat(t, 2.4, 4.1, 0.25), 0.2], foreR: 0.4 + (0.9 + 0.3 * S(t * 14)) * beat(t, 2.4, 4.1, 0.25), tail: [0.7 * k, w * 0.95 * k, 0], ear: 0.8 * S(t * 13) * k, brow: 0.35 * k, smile: 0.3, lid: 0.12 + 0.4 * h, gaze: [0.5 * k * S(t * 3), 0.3 * k], look: 1 - k }); }, quad: (t) => { const k = beat(t, 0, 4.4), h = beat(t, 1.2, 2.3, 0.2), s = beat(t, 2.6, 3.2, 0.2) + beat(t, 3.3, 3.9, 0.2), w = S(t * 8.5); return four({ hips: [0, 0.07 * w * k, 0], neck: [-0.06 * k, 0.25 * h * S(t * 11), 0], head: [0, 0.35 * h * S(t * 11), 0.25 * h * S(t * 11 + 1)], pFL: [0.02, 0.26 * s], tail: [0.7 * k, w * 0.95 * k, 0], ear: 0.8 * S(t * 13) * k, brow: 0.35 * k, smile: 0.3, lid: 0.12 + 0.4 * h, gaze: [0.5 * k * S(t * 3), 0.3 * k], look: 1 - k }); } },
  },
};
