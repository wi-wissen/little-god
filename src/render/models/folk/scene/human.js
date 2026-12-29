// People with real anatomy. Geometry comes finished from public/folk/human-*.bin (scripts/people/bake.mjs); here are skeleton, materials, face and poses.

import * as T from 'three';
import { clamp, lerp, smooth, V } from './clay.js';
import { actor, CHEEKY, COLD_REST, underlay } from './acting.js';
import { armsMaterial, createArms } from './arms.js';
import { bend, freePose, gripOf, handOf, heldBy, holdAt, turn } from './grip.js';
import { load } from './pack.js';
import { fitKambari } from './headwear.js';
import { VARIANTS } from './variants.js';
import { dyedCloth } from './dress.js';
import { uniforms } from './stuff.js';
import { drawnEye, drawnSkin, filigree, mawMaterial, paintedHair, plainCards, toothMaterial } from './skin.js';

/** Parts with a material of their own or only for the cold side. */
const OWN = new Set(['face', 'hands', 'lashes', 'mane', 'stray', 'tress', 'strands', 'braid', 'maw', 'teeth', 'collar', 'cold', 'coldTress', 'pin', 'ear']);
const { abs, atan2, cos, exp, hypot, max, PI, sin } = Math, SIDES = [['L', 1], ['R', -1]], PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' };
for (const [s] of SIDES) { Object.assign(PARENT, { [`clav${s}`]: 'chest', [`arm${s}`]: `clav${s}`, [`fore${s}`]: `arm${s}`, [`hand${s}`]: `fore${s}`, [`leg${s}`]: 'hips', [`shin${s}`]: `leg${s}`, [`foot${s}`]: `shin${s}` }); for (const f of ['f0', 'f1', 'f2', 'f3', 'th']) Object.assign(PARENT, { [`${f}a${s}`]: `hand${s}`, [`${f}b${s}`]: `${f}a${s}`, [`${f}c${s}`]: `${f}b${s}` }); }

/** @param {string} name person @param {number|string} [level] 0 near, 1 from about 6 m */
export async function loadHuman(name, level) { const other = VARIANTS[name], file = other?.from ?? name, parts = await load(`human-${file}${level ? `-${level}` : ''}`); if (!parts) throw new Error(`no person ${name}`); return createHuman(other ? vary(parts, other) : parts); }

/** The same person with another height, look and set of the face; see variants.js. Changes the given parts. */
export function vary(parts, { height, look, face = {}, style }) {
  if (style) look = fitKambari(parts, style, look);
  const X = parts.extra, k = (height ?? X.height) / X.height, big = (v) => v.map((x) => x * k);
  for (const g of Object.values(parts)) if (g.isBufferGeometry) {
    const p = g.attributes.position, M = g.morphAttributes.position; if (M) X.moves.forEach((n, i) => { if (face[n]) for (let j = 0; j < p.array.length; j++) p.array[j] += M[i].array[j] * face[n]; });
    for (const a of [p, g.attributes.rest, ...(M ?? [])]) if (a) for (let j = 0; j < a.array.length; j++) a.array[j] *= k;
  }
  Object.assign(X, { height: X.height * k, waist: X.waist * k, head: big(X.head), look: { ...X.look, ...look }, eyes: X.eyes.map((e) => ({ at: big(e.at), r: e.r * k })), joints: Object.fromEntries(Object.entries(X.joints).map(([n, j]) => [n, { at: big(j.at), to: big(j.to) }])) }); return parts;
}

/**
 * Skirts and aprons between waist and hip: the baked files give the spine more the lower a point hangs, and nothing at all below the hip, so the cloth rips there
 * as soon as somebody leans. This stretch hangs on the hips like the cloth above and below it.
 */
function hangFromHips(geo, waist, hip) {
  const p = geo.attributes.position, at = geo.attributes.skinIndex, w = geo.attributes.skinWeight; if (!w || geo.userData.hangs) return; geo.userData.hangs = true;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), q = smooth(waist - 0.03, hip, y); if (y < hip - 0.004 || q < 0.004) continue; let hips = 0, spine = 0, a = -1; // bones 0 and 1
    for (let k = 0; k < 4; k++) { const b = at.getComponent(i, k), v = w.getComponent(i, k); if (b === 0) { hips += v; a = k; } else if (b === 1) spine += v; }
    if (hips + spine > 0.98 && abs(spine - q) < 0.12) { w.setXYZW(i, 0, 0, 0, 0); w.setComponent(i, max(0, a), 1); if (a < 0) at.setComponent(i, 0, 0); }
  }
}

/** @param {Record<string, T.BufferGeometry> & { extra: object }} parts */
export function createHuman(parts) {
  const { joints: J, names, moves, eyes: E, head: HEAD, height: h, look, waist } = parts.extra, g = h / 1.68, U = uniforms(), root = new T.Group(), B = {}, meshes = [], cold = [], faces = [], seed = h * 7;
  for (const n of names) { B[n] = new T.Bone(); B[n].name = n; } for (const n of names) { const a = J[n].at, c = PARENT[n] ? J[PARENT[n]].at : [0, 0, 0]; B[n].position.set(a[0] - c[0], a[1] - c[1], a[2] - c[2]); (PARENT[n] ? B[PARENT[n]] : root).add(B[n]); }
  root.updateMatrixWorld(true); const skel = new T.Skeleton(names.map((n) => B[n])), IDENT = new T.Matrix4();
  const add = (geo, mat) => { if (!geo) return null; const m = new T.SkinnedMesh(geo, mat); if (mat.userData.depth) m.customDepthMaterial = mat.userData.depth; m.bind(skel, IDENT); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; if (geo.morphAttributes.position) { m.morphTargetInfluences = moves.map(() => 0); faces.push(m); } meshes.push(m); root.add(m); return m; };
  const proud = { ...(look.skin === 'girl' ? CHEEKY : COLD_REST), ...look.coldRest }, act = actor(seed), dyed = dyedCloth(U, look.dress ?? look.painted), silver = filigree(U);
  const skinM = drawnSkin(U, { ...look, lid: [E[0].at[0] + 0.0005, E[0].r] }, true); add(parts.face, skinM).receiveShadow = false; add(parts.hands, drawnSkin(U, look, false)); add(parts.lashes, plainCards(U));
  for (const n of ['tress', 'strands']) if (parts[n]) add(parts[n], paintedHair(U, look.painted, '', look)); // long hair and buns as parts of the dress, coloured from the picture of the hair; strands: thin ones the far level leaves out
  if (parts.mane) add(parts.mane, paintedHair(U, look.painted, '', look)).receiveShadow = false; if (parts.stray) { const o = add(parts.stray, paintedHair(U, look.painted, 'loose', look)); o.castShadow = o.receiveShadow = false; } if (parts.braid) add(parts.braid, paintedHair(U, look.painted, 'plait', look));
  const lightweight = parts.extra.lightweight ?? !parts.teeth;
  const mouth = [add(parts.maw, mawMaterial()), add(parts.teeth, toothMaterial(parts.extra.crowns))].filter(Boolean); // the middle level may leave them out
  for (const n in parts) if (parts[n]?.isBufferGeometry && !(OWN.has(n) && n !== 'cold') && !/^(bodice|blouse|vest|trousers|sleeves|boots|stockings)$/.test(n)) hangFromHips(parts[n], waist, J.legL.at[1]);
  for (const n of Object.keys(parts)) if (parts[n]?.isBufferGeometry && !OWN.has(n) && !(n.endsWith('Far') && parts[`${n.slice(0, -3)}Tufts`])) add(parts[n], dyed); // every other part is a garment; a solid crest (…Far) stands in where the level has no tufts (…Tufts)
  for (const [n, m] of [['collar', dyed], ['cold', dyed], ['coldTress', parts.coldTress && paintedHair(U, look.painted, '', look)], ['pin', silver], ['ear', silver]]) if (parts[n]) cold.push(add(parts[n], m));
  const skull = new T.Group(); skull.position.set(...HEAD).sub(V(...J.head.at)); B.head.add(skull); const eyeM = SIDES.map(([, q]) => drawnEye(U, look.iris, -q)), balls = E.map((e, i) => { const m = new T.Mesh(new T.SphereGeometry(e.r, ...(lightweight ? [12, 8] : [24, 16])), eyeM[i]); m.position.set(...e.at).sub(V(...HEAD)); // half shut lids lie on a chord of the ball: `recess` moves large eyes back a little meanwhile
    m.receiveShadow = true; skull.add(m); meshes.push(m); return m; });

  // ---------------------------------------------------------------- limbs that reach
  const ranks = Object.entries(look.ranks ?? {}); let arms = null;
  const M = V(0, 0, 0), OUT = V(0, 0, 0), UP = [0, 1, 0], Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), mat = new T.Matrix4(), basis = (d, n) => { const x = d.clone().normalize(), z = n.clone().addScaledVector(x, -n.dot(x)).normalize(), y = V(0, 0, 0).crossVectors(z, x); return new T.Quaternion().setFromRotationMatrix(mat.makeBasis(x, y, z)); };
  const world = (n) => B[n].getWorldPosition(V(0, 0, 0)), setWorld = (n, q) => { B[n].parent.getWorldQuaternion(Q1).invert(); B[n].quaternion.copy(Q1.multiply(q)); B[n].updateMatrixWorld(true); }, at = (n) => V(...J[n].at);
  const limb = (up, lo, end, pole0) => { const a = at(up), e = at(lo), w = at(end), n = V(0, 0, 0).crossVectors(e.clone().sub(a), pole0).normalize(); return { l1: e.distanceTo(a), l2: w.distanceTo(e), q1: basis(e.clone().sub(a), n).invert(), q2: basis(w.clone().sub(e), n).invert() }; }, L = {}, HAND = {};
  for (const [s, q] of SIDES) { L[`arm${s}`] = limb(`arm${s}`, `fore${s}`, `hand${s}`, V(0, 0, -1)); L[`leg${s}`] = limb(`leg${s}`, `shin${s}`, `foot${s}`, V(0, 0, 1)); const h = handOf(J, s); HAND[s] = Object.assign(h, { inv: basis(V(...h.f), V(...h.n)).invert(), pose: new Float64Array(21), goal: [], off: V(0, 0, 0), tilt: 0 }); }
  if (look.arms) { arms = createArms(look.arms, { bones: B, joints: J, height: h, waist, far: lightweight }, HAND, armsMaterial(U)); meshes.push(...arms.meshes); }
  const reach = (k, up, lo, to, pole) => { const a = world(up), d = to.clone().sub(a), { l1, l2, q1, q2 } = L[k], len = clamp(d.length(), abs(l1 - l2) + 0.01, (l1 + l2) * 0.998); d.normalize(); const x = (l1 * l1 - l2 * l2 + len * len) / (2 * len), y = Math.sqrt(max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), e = a.clone().addScaledVector(d, x).addScaledVector(p, y), w = a.clone().addScaledVector(d, len), n = V(0, 0, 0).crossVectors(d, p).normalize(); setWorld(up, basis(e.clone().sub(a), n).multiply(q1)); setWorld(lo, basis(w.sub(e), n).multiply(q2)); };
  const eul = new T.Euler(), rot = (n, x, y, z) => B[n].quaternion.setFromEuler(eul.set(x, y, z, 'YXZ')), last = V(0, 0, 0), sway = V(0, 0, 0); let first = true, before = 0;

  const api = {
    object: root, /** own weapons (arms.js) or null */ arms, parts: Object.fromEntries(meshes.map((m) => [arms?.meshes.includes(m) ? m.name : Object.keys(parts).find((k) => parts[k] === m.geometry) ?? 'eye', m])), bones: B, joints: J, uniforms: U, meshes, height: h, waist, /** how far apart the feet stand, 1 = common */ stride: look.stride ?? 1, /** half width, front and back of the hips in metres, for people whose hands must stay outside of more than the common figure */ build: look.build, /** middle and radius of both eyes */ eyes: E, /** long wide clothes: the hands are folded in front */ robe: look.robe, heights: { hip: J.hips.at[1], sx: J.armL.at[0], E: J.head.at[1] }, headAt: () => skull.getWorldPosition(V(0, 0, 0)), get triangles() { return meshes.reduce((n, m) => n + (cold.includes(m) || !m.visible || m.parent?.visible === false ? 0 : (m.geometry.index ?? m.geometry.attributes.position).count / 3), 0); },
    /** 0 cold, proud .. 1 warm */
    setAlignment(a) { const b = U.uBad.value = smooth(0.75, 0.25, a); for (const m of cold) m.visible = b > 0.5; },
    /** Experience of a soldier, 1 … 10: crest, cloak and ornaments that belong to it (look.ranks). */
    setRank(n) { for (const [k, [from, to]] of ranks) { const m = api.parts[k]; if (m) m.visible = n >= from && n <= to; } },
    /**
     * pos, yaw: place; crouch, shift, lean, side, twist: trunk; look: point; hands L/R: { p: palm in the world, f: fingers, n: palm, curl, spread, pole, hold: what it closes around (grip.js; then p is the middle of that) }; feet L/R: { p, pitch, yaw };
     * mood: name from acting.js, talk 0..1; or face, for single pictures: smile, grin, ah, oh, up, worry, frown, sly, blink, lid (1 awake, less = sleepy)
     */
    pose(time, o = {}) {
      if (arms) { for (const m of arms.meshes) m.visible = !o.plain; if (!o.plain) o = arms.drill(o); } // plain: the pose of a drawing, without weapons
      const { pos = [0, 0], yaw = 0, crouch = 0, shift = 0, lean = 0, side = 0, twist = 0, look: goal, mood, talk = 0, hands = {}, feet = {} } = o, bad = U.uBad.value, live = mood || !o.face ? act(time, mood ?? (bad > 0.5 ? 'cold' : 'calm'), { talk }) : null, own = live ?? { ...o.face, lids: 1 - (o.face.lid ?? 1) }, low = underlay(own, bad, proud), fc = { ...low, lid: 1 - low.lids }, nod = (o.nod ?? 0) + (low.nod ?? 0), tilt = (o.tilt ?? 0) + (low.tilt ?? 0), br = sin(time * 1.45 + seed);
      root.position.set(pos[0], 0, pos[1]); root.rotation.y = yaw; B.hips.position.set(J.hips.at[0] + shift, J.hips.at[1] - crouch, J.hips.at[2]);
      rot('hips', lean * 0.2, twist * 0.2, shift * 1.3 + side * 0.2); rot('spine', lean * 0.4, twist * 0.35, -shift * 1.7 + side * 0.4); rot('chest', lean * 0.4 - 0.01 * br - 0.05 * bad, twist * 0.45, -shift * 0.9 + side * 0.4); B.chest.scale.set(1 + 0.003 * br, 1, 1 + 0.008 * br);
      for (const [s, q] of SIDES) rot(`clav${s}`, 0, 0, q * ((o.shrug ?? 0) + 0.008 * br - 0.03 * bad)); B.neck.quaternion.identity(); B.head.quaternion.identity(); root.updateMatrixWorld(true);
      let gy = 0, gp = 0; if (goal) { B.chest.getWorldQuaternion(Q1).invert(); const from = skull.getWorldPosition(V(0, 0, 0)), d = (o.headLook ?? goal).clone().sub(from).applyQuaternion(Q1), y = atan2(d.x, d.z), p = atan2(-d.y, hypot(d.x, d.z)), hy = clamp(y * 0.78, -1.1, 1.1), hx = clamp(p * 0.75 + nod - 0.09 * bad, -0.55, 0.7); rot('neck', hx * 0.4, hy * 0.45, tilt * 0.45); rot('head', hx * 0.6, hy * 0.55, tilt * 0.55); root.updateMatrixWorld(true); skull.getWorldQuaternion(Q1).invert(); const e = goal.clone().sub(from).applyQuaternion(Q1); gy = clamp(atan2(e.x, e.z), -0.55, 0.55); gp = clamp(atan2(e.y, hypot(e.x, e.z)), -0.4, 0.35); } else { rot('neck', nod * 0.4, 0, tilt * 0.45); rot('head', nod * 0.6, 0, tilt * 0.55); root.updateMatrixWorld(true); }
      if (live) { gy += live.dart[0]; gp += live.dart[1]; } if (look.iris && (own.sly ?? 0) > 0.3) gy += 0.3 * own.sly * bad; const RQ = root.getWorldQuaternion(new T.Quaternion()), body = (x, y, z) => V(x, y, z).applyQuaternion(RQ), past = time - before, soon = first || past <= 0 || past > 0.2 ? 1 : 1 - exp(-past * 12);
      for (const [s, q] of SIDES) {
        const f = feet[s], a = J[`foot${s}`].at, pitch = max(0, f?.pitch ?? 0), an = (f ? V(...f.p) : root.localToWorld(V(a[0], 0, 0))).add(body(0, a[1] + pitch * 0.05 * h, a[2])); reach(`leg${s}`, `leg${s}`, `shin${s}`, an, body(q * (o.knees ?? 0.12), 0, 1)); setWorld(`foot${s}`, RQ.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(f?.pitch ?? 0, f?.yaw ?? 0, 0))));
        const H = hands[s] ?? {}, K = HAND[s], hold = heldBy(o, s, g), grip = hold && gripOf(K, hold), goal = grip ? grip.pose : freePose(K, H.curl ?? 0.35, H.spread, K.goal), sit = grip ? holdAt(K, grip, M) : M.set(...K.f).multiplyScalar(K.len * 0.75).add(OUT.set(...K.n).multiplyScalar(0.02 * g));
        // from one grip into the next: fingers, wrist and slope of the shaft together
        const n = K.pose; for (let i = 0; i < n.length; i++) n[i] += (goal[i] + (grip || i % 4 === 0 || i > 15 ? 0 : 0.015 * sin(time * 0.8 + i + seed)) - n[i]) * soon; K.off.lerp(sit, soon); K.tilt += ((grip?.tilt ?? 0) - K.tilt) * soon; bend(K, B, n);
        const qh = basis(H.f ?? body(q * 0.05, -1, 0.14), H.n ?? body(-q, 0, 0.2)).multiply(K.inv).multiply(turn(K, Q2, UP, -K.tilt)), off = K.off.clone().applyQuaternion(qh), to = H.p ? H.p.clone().sub(off) : root.localToWorld(V(J[`arm${s}`].at[0] + q * 0.075 * g + shift, J.hips.at[1] - crouch + 0.0 * g, 0.06 * g));
        reach(`arm${s}`, `arm${s}`, `fore${s}`, to, H.pole ?? body(q * 0.6, -0.3, -0.9)); setWorld(`hand${s}`, qh);
      }
      const now = B.chest.getWorldPosition(M), dt = time - before; if (first || dt <= 0 || dt > 0.2) { last.copy(now); first = false; } else { const v = now.clone().sub(last).multiplyScalar(-0.05 / dt).applyQuaternion(RQ.clone().invert()); sway.lerp(v.clampLength(0, 0.07), 1 - exp(-dt * 6)); last.copy(now); } before = time; U.uSway.value.copy(sway); U.uTime.value = time;
      // face: lids follow the eyes
      const squint = 0.45 * (fc.grin ?? 0), k = { ...fc, blink: clamp(lerp(clamp(1 - (fc.lid ?? 1) - gp * 0.45, -0.1, 0.9), 1, (fc.blink ?? 0) * (1 - 0.25 * squint))) };
      for (const m of faces) moves.forEach((n, i) => { m.morphTargetInfluences[i] = k[n] ?? 0; }); const fold = skinM.userData.u.uFold; if (fold) fold.value.set(clamp((k.grin ?? 0) + 0.45 * (k.smile ?? 0) + 0.3 * (k.sly ?? 0)), clamp((k.worry ?? 0) + 0.7 * (k.frown ?? 0)));
      const open = (k.ah ?? 0) + (k.oh ?? 0) + (k.grin ?? 0) + (k.worry ?? 0) > 0.03; for (const m of mouth) m.visible = open;
      balls.forEach((m, i) => { const dist = goal ? clamp(goal.distanceTo(skull.getWorldPosition(M)), 0.3, 30) : 8, y = gy - m.position.x / dist; eyeM[i].userData.u.uLook.value.set(sin(y) * cos(gp), sin(gp), cos(y) * cos(gp)); eyeM[i].userData.u.uShut.value = k.blink; if (look.recess || parts.extra.crowns) {
        const b = clamp(k.blink ?? 0), smile = clamp(k.grin ?? 0);
        // Fewer vertices on the eyelids leave chords that can cut the ball
        // during a broad smile or a full blink. Recess it only while needed.
        const inset = parts.extra.crowns ? .14 * b * b + (look.skin === 'girl' ? .16 : .055) * smile * smile : 0;
        m.position.z = E[i].at[2] - HEAD[2] - E[i].r * ((look.recess ?? 0) * 4 * b * (1 - b) + inset);
      } });
    },
    dispose() { for (const m of meshes) { m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial?.dispose(); } skel.dispose(); }
  };
  api.setAlignment(1); api.setRank(4); api.pose(0); return api;
}

/** Natural ways to stand about. @param {object} p person at the origin @param {number} a alignment */
export function stand(name, p, a = 1) {
  const g = p.height / 1.68, w = p.waist, kid = p.height < 1.5, H = (at, f, n, curl, pole) => ({ p: V(...at), f: V(...f), n: V(...n), curl, pole: V(...pole) }), hipR = 0.155 * g;
  const feet = (q) => ({ [q > 0 ? 'L' : 'R']: { p: [q * 0.115 * g * p.stride, 0, 0.09 * g], yaw: q * 0.35 }, [q > 0 ? 'R' : 'L']: { p: [-q * 0.07 * g * p.stride, 0, -0.03 * g], yaw: -q * 0.12 } });
  const onHip = (q) => H([q * (hipR + 0.012), w - 0.055 * g, 0.03 * g], [-q * 0.25, -0.45, 0.85], [-q, 0.05, -0.1], 0.35, [q, 0.1, -0.5]), apron = (q) => H([q * 0.045 * g, w - 0.03 * g, 0.168 * g], [-q, -0.25, 0.12], [-q * 0.1, 0, -1], 0.4, [q, -0.2, -0.3]), back = (q) => H([q * 0.025, w - 0.06 * g, -0.175 * g], [-q, -0.35, 0], [0, 0, 1], 0.4, [q, 0, -1]), down = (q) => H([q * 0.235 * g, w - 0.24 * g, 0.075 * g], [q * 0.05, -1, 0.2], [-q, 0, 0.1], 0.38, [q * 0.5, 0, -1]);
  if (p.robe) { const f = p.build[1], fold = (q, up) => H([q * 0.055 * g, w + up * g, f + 0.075 * g], [-q, 0.06, 0.1], [-q * 0.1, 0, -1], 0.42, [q, -0.35, -0.3]); return { shift: -0.015, tilt: a > 0.5 ? 0.05 : -0.02, twist: a > 0.5 ? 0.1 : 0.16, feet: feet(1), hands: a > 0.5 ? { L: fold(1, 0.03), R: fold(-1, 0) } : { L: fold(1, 0.12), R: fold(-1, 0.09) } }; }
  if (p.build) { const [wide, fore] = p.build, hang = (q) => H([q * (wide + 0.1 * g), w - 0.235 * g, 0.06 * g], [q * 0.06, -1, 0.16], [-q, 0, 0.12], 0.4, [q * 0.7, 0, -1]), fist = (q) => H([q * (wide + 0.03 * g), w - 0.05 * g, 0.045 * g], [-q * 0.2, -0.5, 0.75], [-q, 0, -0.1], 0.95, [q, 0.05, -0.45]); // broad men and long robes
    return { shift: -0.02, tilt: a > 0.5 ? -0.04 : 0.02, twist: a > 0.5 ? 0.12 : 0.18, side: 0.015, feet: feet(1), hands: a > 0.5 ? { L: fist(1), R: hang(-1) } : { L: fist(1), R: fist(-1) } }; }
  if (kid) return { shift: 0.012, tilt: 0.07, twist: a > 0.5 ? 0.16 : -0.1, feet: feet(-1), hands: a > 0.5 ? { L: back(1), R: back(-1) } : { L: onHip(1), R: down(-1) } };
  return { shift: -0.022, tilt: -0.055, twist: a > 0.5 ? 0.14 : 0.2, side: 0.02, feet: feet(1), hands: a > 0.5 ? { L: onHip(1), R: apron(-1) } : { L: apron(1), R: apron(-1) } };
}
