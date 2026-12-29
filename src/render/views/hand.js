// The hand of the player with its mark on the ground. HandControl decides where it is (ctx.hand).

import * as T from 'three';
import { createHand as createModel } from '../models/hand.js';
import { playerSkin } from '../models/playerSkin.js';
import { handLook } from '../handLook.js';
import { AlignMap } from '../alignMap.js';
import { sizeOf, surfaceAt } from '../../game/pick.js';
import { clamp, ss } from '../kit/random.js';
import { given, prop } from '../modelSource.js';
import { createStage } from '../town/stage.js';
import { HAND } from '../../sim/data/hand.js';
import { selfOf } from '../effects/shared.js';
import { backOf } from '../heldAnimal.js';
import { hungAt } from '../hang.js';
import { farthest, handScale } from '../../game/handPlace.js';

const NOTHING = { res: '', amount: 0 };
const RINGS = 6, SPOKES = 28;

/** Disc that lies on the ground: vertices in polar order, uv.x = distance from the middle. */
function discGeometry() {
  const n = (RINGS + 1) * SPOKES, g = new T.BufferGeometry(), rim = new Float32Array(n), index = [];
  for (let r = 0; r <= RINGS; r++) for (let s = 0; s < SPOKES; s++) {
    rim[r * SPOKES + s] = r / RINGS;
    if (r === RINGS) continue;
    const a = r * SPOKES + s, b = r * SPOKES + ((s + 1) % SPOKES);
    index.push(a, b, a + SPOKES, b, b + SPOKES, a + SPOKES);
  }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('rim', new T.BufferAttribute(rim, 1));
  g.setIndex(index);
  return g;
}

/** Size of the pile in the palm (hand 4.5 m long): it grows with the volume. */
export const palmful = (amount) => 0.28 + 0.62 * Math.cbrt(clamp(amount / HAND.maxLoad));

export { handScale };
/** The fingers reach around what they hold: up close the hand is so large for it, but never larger than twice the empty one */
const NEED = { person: 0.38, animal: 0.38, tree: 0.65, pile: 0.6, relic: 0.8, toy: 0.6 };
export const holdScale = (e, size) => Math.max(size, Math.min(2 * size, e.kind === 'rock' ? 0.7 * sizeOf(e).r : NEED[e.kind] ?? 0));

// 5.6 model units span 112 CSS pixels in the study.
const PIXELS = 20;
// The mesh is a left hand. First aim it from the lower left, then mirror the
// entire pose in camera space for the right hand, including the wrist.
const POINT = new T.Quaternion().setFromEuler(new T.Euler(Math.atan2(6, 8), 0, -2.28, 'ZXY'))
  .multiply(new T.Quaternion().setFromEuler(new T.Euler(0.13, Math.PI + 2, -0.84, 'YXZ')));

/** Turn of the hand that holds something: the wrist to the chosen side, so that fingers and faces are seen. Radians (60 degrees) */
export const ASIDE = Math.PI / 3;
/** How far it turns: fully from a flat view, not at all from high above, where the back of the hand says everything. @param {number} pitch angle down to the hand (radians) */
export const asideAt = (pitch) => ASIDE * (1 - ss(0.62, 1.05, pitch));
/** Where fingers close around a held thing: metres above the place it is drawn from (people hang by the neck, things a little lower). A tree is held by the trunk, as HandControl says; an animal by its back, see gripAt. */
export const graspOf = (e) => (e.kind === 'tree' ? null : e.kind === 'person' ? 0.08 : e.kind === 'animal' ? 0 : sizeOf(e).h * 0.32 - 0.3);
/** Most the arm is raised over what it holds (radians); time to shrink away (s) */
const RAISE = 1.1, GONE_S = 0.12;
/** Lean of the resting hand */
const LEAN = -0.22;
/** Middle between the fingertips of the closed hand (pose "grab"), in its own metres */
const TIPS = new T.Vector3(0, -0.45, 0.55), E = new T.Euler();
/** An animal is wider than a neck, and the hand is as large as it is far away: its fingertips, not its middle, belong on the back, a little into the wool. Where the hand has to be for that, against the place the animal is held at. @param {any} a @param {number} tick @param {number} size of the hand @param {number} turn @param {T.Vector3} out */
export function gripAt(a, tick, size, turn, out) { out.copy(TIPS).multiplyScalar(-size).applyEuler(E.set(LEAN, turn, 0, 'YXZ')); out.y += backOf(a, tick) - 0.06; return out; }

/** Size of the hand around a trunk that is so wide (half, metres): its fingers reach once around the side */
export const hugScale = (wide) => clamp(wide * 1.3, 0.3, 2.4);
const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4();
/**
 * How the hand lies around a trunk: the palm at its side (seen from the camera the right one, on four legs from above), the fingers across it, the thumb towards the head.
 * It holds the body, never the neck: the middle lies between hips and chest.
 * @param {{ trunk: T.Vector3, along: T.Vector3, wide: number }} body @param {number} yaw of the look from the camera @param {{ at: T.Vector3, q: T.Quaternion }} out
 */
export function hugAt({ trunk, along, wide }, yaw, out) {
  Y.set(-Math.cos(yaw) - Math.sin(yaw) * 0.3, 0.8, Math.sin(yaw) - Math.cos(yaw) * 0.3); // away from the trunk
  Y.addScaledVector(along, -Y.dot(along)); if (Y.lengthSq() < 1e-4) Y.set(0, 1, 0.01).addScaledVector(along, -along.y); Y.normalize();
  Z.crossVectors(Y, along).normalize(); X.crossVectors(Y, Z);
  out.q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); out.at.copy(trunk).addScaledVector(Y, wide * 0.94).addScaledVector(Z, -0.4 * hugScale(wide)); return out;
}

/** Least angle between the look of the player and the arm: below it one would look onto the end of the wrist, a disc like the lid of a pot. Radians. Around a creature it may be less (ROUND): there the hand lies as the body wants it */
export const AVERT = 1.42, ROUND = 1.02;
const W = new T.Vector3(), C = new T.Vector3(), R = new T.Vector3(), Q = new T.Quaternion();
/** Turns the hand, whatever it does, so the wrist is seen from the side. @param {T.Quaternion} q of the hand, changed @param {T.Vector3} eye from the hand to the camera @param {number} [least] @param {number} [side] */
export function avert(q, eye, least = AVERT, side = 1) {
  C.copy(eye).normalize(); W.set(0, 0, -1).applyQuaternion(q); const angle = Math.acos(clamp(W.dot(C), -1, 1)), turn = least - angle + 0.12; if (turn <= 0) return q;
  R.set(C.z, 0, -C.x); if (R.lengthSq() < 1e-6) R.set(1, 0, 0); R.normalize().multiplyScalar(side);
  W.addScaledVector(C, -W.dot(C)).addScaledVector(R, 0.4 * (1 - ss(0.2, 0.9, angle))); if (W.lengthSq() < 1e-6) W.copy(R);
  // eases in: nothing jerks where it begins
  const to = angle + (turn < 0.24 ? (turn * turn) / 0.48 : turn - 0.12); R.set(0, 0, -1).applyQuaternion(q); W.normalize().multiplyScalar(Math.sin(to)).addScaledVector(C, Math.cos(to));
  return q.premultiply(Q.setFromUnitVectors(R, W));
}

/** Room between hand and ground, in the own metres of the hand: also covers what lies between two of the points below */
const GAP = 0.16;
/** Points all over the hand, as it is posed now: the farthest ones first, so that a few speak for all. Evil claws and spikes are part of it. @param {T.Object3D} object */
export function hullOf(object, most = { skin: 110, metal: 36 }) {
  const parts = [], v = new T.Vector3(), w = new T.Vector3(), ve = new T.Vector3(), we = new T.Vector3(), inv = new T.Matrix4(), points = [];
  object.traverse((o) => {
    const mesh = /** @type {any} */ (o), g = mesh.isMesh && mesh.geometry; if (!g) return;
    const p = g.attributes.position, evil = g.attributes.aEvil, n = p.count, far = new Float32Array(n).fill(Infinity), pick = []; let at = 0;
    // the shader cuts the arm off inside the bracelet
    if (mesh.isSkinnedMesh) for (let i = 0; i < n; i++) if (p.getZ(i) < -1.8) far[i] = -1;
    while (far[at] < 0) at++;
    for (let k = 0; k < Math.min(n, mesh.isSkinnedMesh ? most.skin : most.metal); k++) {
      pick.push(at); v.fromBufferAttribute(p, at); if (evil) ve.fromBufferAttribute(evil, at).add(v); let next = at, best = -1;
      for (let i = 0; i < n; i++) { if (far[i] < 0) continue; let d = w.fromBufferAttribute(p, i).distanceToSquared(v); if (evil) d = Math.max(d, we.fromBufferAttribute(evil, i).add(w).distanceToSquared(ve)); far[i] = Math.min(far[i], d); if (far[i] > best) { best = far[i]; next = i; } }
      at = next;
    }
    for (const i of pick) { parts.push({ mesh, i, p: new T.Vector3().fromBufferAttribute(p, i), e: evil ? new T.Vector3().fromBufferAttribute(evil, i) : null }); points.push(new T.Vector3()); }
  });
  return {
    /** In the metres of the object */
    points,
    /** @param {number} good 0 … 1 */
    refresh(good) {
      object.updateMatrixWorld(true); inv.copy(object.matrixWorld).invert();
      parts.forEach(({ mesh, i, p, e }, n) => { const q = points[n].copy(p); if (e) q.addScaledVector(e, 1 - good); if (mesh.isSkinnedMesh) mesh.applyBoneTransform(i, q); q.applyMatrix4(mesh.matrixWorld).applyMatrix4(inv); });
      return points;
    },
  };
}

export function createHand(ctx) {
  const model = createModel(playerSkin), root = new T.Group(), geometry = discGeometry();
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: T.DoubleSide,
    uniforms: { uGood: { value: 1 }, uHeight: { value: 0 }, uStay: { value: 0 }, uShow: { value: 1 } },
    vertexShader: 'attribute float rim; varying float r; void main() { r = rim; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // soft shadow in the middle, thin ring outside: gold for a good god, ice for an evil one
    fragmentShader: `varying float r; uniform float uGood; uniform float uHeight; uniform float uStay; uniform float uShow;
      void main() {
        float shade = (1.0 - smoothstep(0.0, 0.75, r)) * mix(0.42, 0.24, uHeight);
        float ring = smoothstep(0.76, 0.84, r) * (1.0 - smoothstep(0.88, 0.98, r)) * 0.75;
        vec3 col = mix(vec3(0.55, 0.85, 1.0), vec3(1.0, 0.8, 0.4), uGood);
        // the wait for scooping fills the ring from the middle
        ring = max(ring, step(0.001, uStay) * (1.0 - smoothstep(uStay * 0.8 - 0.06, uStay * 0.8, r)) * 0.55);
        float a = max(shade, ring);
        gl_FragColor = vec4(mix(vec3(0.04, 0.03, 0.05), col, ring / max(a, 0.001)), a * uShow);
      }`,
  });
  const mark = new T.Mesh(geometry, material);
  mark.frustumCulled = false;
  mark.renderOrder = 2;
  const mirror = new T.Group(), index = model.object.getObjectByName('f02');
  root.add(mirror); mirror.add(model.object);

  // The world root stays on the ray for terrain clearance and the ground mark.
  // Project relative to the moving pad so breathing never shifts the hit.
  function point(camera, pointer, room) {
    const { cursor, pad } = model.look;
    const h = ctx.world?.size?.[1] || 900, w = h * camera.aspect;
    const edge = Math.min((1 + pointer.ny) * h / 2 / 90, (1 - Math.abs(pointer.nx)) * w / 2 / 55);
    const pixels = PIXELS * Math.min(room, Math.max(0, edge));
    cursor.set(pointer.nx, pointer.ny, 2 * pixels / w, 2 * pixels / h);
    const tip = index.localToWorld(probe.set(-0.06, 0, 0.56)).applyMatrix4(camera.matrixWorldInverse);
    pad.set(tip.x, tip.y, tip.z, 1 / root.scale.x);
  }
  root.rotation.order = 'YXZ';
  root.visible = mark.visible = false;
  ctx.scene.add(root, mark);
  const last = new T.Vector3(), speed = new T.Vector3();
  const m4 = new T.Matrix4(), q = new T.Quaternion(), at3 = new T.Vector3(), s3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  const hull = hullOf(root), probe = new T.Vector3(), from = new T.Vector3(), pivot = new T.Vector3(), axis = new T.Vector3(), q0 = new T.Quaternion(), turned = new T.Quaternion(), p0 = new T.Vector3();
  /** 1: there, 0: gone; room at the edge of the picture; how far the arm is raised over a slope (radians) */
  let there = 0, room = 1, raised = 0, grow = 1;

  /** How far the hand stands in the ground there, at most (m); 0 or less: not at all */
  const depth = (pos, turn, size) => {
    let most = -Infinity;
    for (const p of hull.points) { probe.copy(p).multiplyScalar(size).applyQuaternion(turn).add(pos); most = Math.max(most, surfaceAt(ctx.sim.terrain, probe.x, probe.z) + GAP * size - probe.y); }
    return most;
  };
  /** Out of the ground: a free hand comes closer along the line of sight, so that it stays under the pointer; one that holds something keeps its fingers there and raises the arm. */
  function clear(free, size, dt) {
    const { position: at, quaternion: turn } = root;
    // around a creature it lies as the body wants it
    if (around > 0) { raised = 0; at.y += Math.max(0, depth(at, turn, size)); return; }
    if (free) {
      raised = 0; from.copy(at).sub(ctx.camera.position); const dist = from.length(), big = size / handScale(dist);
      const k = farthest((f) => depth(p0.copy(ctx.camera.position).addScaledVector(from, f), turn, big * handScale(dist * f)) <= 0, 0.02);
      at.copy(ctx.camera.position).addScaledVector(from, k); root.scale.setScalar(big * handScale(dist * k)); return;
    }
    pivot.copy(TIPS).multiplyScalar(size).applyQuaternion(turn).add(at); from.copy(at).sub(pivot); q0.copy(turn);
    axis.set(0, 0, -1).applyQuaternion(turn).cross(UP); if (axis.lengthSq() < 1e-6) axis.set(1, 0, 0); axis.normalize();
    const to = (a) => { turned.setFromAxisAngle(axis, a); turn.copy(q0).premultiply(turned); at.copy(from).applyQuaternion(turned).add(pivot); return depth(at, turn, size); };
    let need = 0;
    if (to(0) > 0) { let lo = 0; need = RAISE; for (let a = 0.1; a < RAISE; a += 0.1) { if (to(a) <= 0) { need = a; break; } lo = a; } for (let i = 0; i < 6; i++) { const m = (lo + need) / 2; if (to(m) <= 0) need = m; else lo = m; } }
    raised = Math.max(need, raised + (need - raised) * (1 - Math.exp(-dt * 9)));
    const left = to(raised); // moves `at`
    if (left > 0) at.y += left;
  }
  let fresh = true, shown = 0, stage = null, hold = '', aside = 0, near = 0; const reach = new T.Vector3(), grip = new T.Vector3(), hug = { at: new T.Vector3(), q: new T.Quaternion(), eye: new T.Vector3() }; let around = 0, wide = 1;

  /** Grain, wood or ore in the palm; it swells and shrinks softly. */
  function load({ res, amount }, dt, size, yaw, good) {
    if (!amount && !stage) return;
    stage ??= createStage(ctx, ctx.scene);
    stage.begin();
    if (amount && hold !== res) { hold = res; shown = 0; }
    const goal = amount ? palmful(amount) : 0;
    shown += (goal - shown) * (1 - Math.exp(-dt * 9));
    if (shown > 0.03 && hold) {
      const k = shown * size;
      stage.put(stage.pool(hold, () => given(`handful_${hold}`) ?? prop(hold), { shadow: false }), m4.compose(at3.copy(root.position).addScaledVector(UP, 0.02 * size), q.setFromAxisAngle(UP, yaw), s3.setScalar(k)), good);
    }
    stage.flush();
  }
  /** Empty the pools once when the hand is hidden. */
  const unload = () => { if (stage) { stage.begin(); stage.flush(); } };

  const drape = (x, z, radius) => {
    const p = geometry.attributes.position, { terrain } = ctx.sim;
    for (let i = 0; i < p.count; i++) {
      const r = (Math.floor(i / SPOKES) / RINGS) * radius, a = ((i % SPOKES) / SPOKES) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      p.setXYZ(i, px, surfaceAt(terrain, px, pz) + 0.08, pz);
    }
    p.needsUpdate = true;
  };

  return {
    update({ dt, sim }) {
      const { hand, camera } = ctx;
      if (!hand.visible) {
        // shrinks away softly where it was, and is back at once
        if (!fresh) { unload(); fresh = true; }
        const was = there; there = Math.max(0, there - Math.max(0, dt) / GONE_S);
        root.visible = mark.visible = there > 0; if (was > 0) { root.scale.multiplyScalar(there / was); material.uniforms.uShow.value = there;
          const { cursor } = model.look;
          if (cursor.z > 0 && there > 0) point(camera, { nx: cursor.x, ny: cursor.y }, room * there); }
        return;
      }
      there = 1;
      const at = hand.at ?? hand, dx = at.x - camera.position.x, dy = at.y - camera.position.y, dz = at.z - camera.position.z;
      const direction = handLook.side === 'left' ? -1 : 1;
      const pointer = hand.turn === undefined && !hand.holding && (hand.pose === 'open' || hand.pose === 'point') && hand.cursor;
      const empty = handScale(Math.hypot(dx, dy, dz)) * (hand.big ?? 1), yaw = Math.atan2(dx, dz); // big, turn: only for posed pictures (site/studio)
      // Only what is seen: aiming, setting down and throwing go by hand.at. The turn hangs on the camera and glides, so nothing jerks when the view swings
      const e = hand.turn === undefined && hand.holding && hand.free !== true ? sim.get(hand.holding) : null, hy = e ? hungAt(hand, e, sim) : hand.y, grasp = e ? graspOf(e) : null, glide = fresh ? 1 : 1 - Math.exp(-Math.max(0, dt) * 9);
      grow += ((e ? holdScale(e, empty) / empty : 1) - grow) * glide; const size = empty * grow;
      aside += ((e ? direction * asideAt(Math.atan2(-dy, Math.hypot(dx, dz))) : 0) - aside) * glide;
      if (grasp !== null) { if (e.kind === 'animal') gripAt(e, sim.tick, size, yaw + aside, grip); else grip.set(0, grasp, 0); reach.set(at.x - hand.x - grip.x, at.y - hy - grip.y, at.z - hand.z - grip.z); }
      if (hand.free) near = 0; else near += ((grasp === null ? 0 : 1) - near) * glide; // a free hand is under the pointer at once
      root.position.set(at.x - reach.x * near, at.y - reach.y * near, at.z - reach.z * near);
      root.scale.setScalar(size);
      model.object.quaternion.identity();
      mirror.scale.x = -direction;
      model.look.cursor.set(0, 0, 0, 0);
      if (fresh || dt <= 0) { speed.set(0, 0, 0); fresh = false; } else {
        const k = 1 - Math.exp(-dt * 10);
        speed.x += ((at.x - last.x) / dt - speed.x) * k; speed.z += ((at.z - last.z) / dt - speed.z) * k;
      }
      last.set(at.x, at.y, at.z);
      // leans into its movement, seen from the viewer
      const c = Math.cos(yaw), s = Math.sin(yaw), ahead = speed.x * s + speed.z * c, side = speed.x * c - speed.z * s, f = 0.012 / size;
      root.rotation.set(clamp(ahead * f, -0.45, 0.45) + LEAN, yaw + (hand.turn ?? aside), clamp(-side * f, -0.5, 0.5) * Math.cos(aside));
      // around a creature: glides there and back, and follows its breathing
      const body = hand.pose === 'hold' ? ctx.world?.bodies?.get(hand.hugs) : null; if (body) { hugAt(body, yaw, hug); wide = hugScale(body.wide); }
      around = body && hand.still ? 1 : clamp(around + (body ? 3.5 : -5) * Math.max(0, dt)); // still: only for posed pictures
      if (around > 0) { const k = ss(0, 1, around); root.position.lerp(hug.at, k); root.quaternion.slerp(hug.q, k); root.scale.setScalar(size + (wide - size) * k); }
      if (hand.turn === undefined && (!e || around > 0)) avert(root.quaternion, hug.eye.copy(camera.position).sub(root.position), AVERT + (ROUND - AVERT) * ss(0, 1, around), direction);
      const good = AlignMap.of(sim.gods[selfOf(ctx)]), above = at.y - surfaceAt(sim.terrain, at.x, at.z);
      model.setPose(pointer ? 'cursor' : hand.pose === 'hold' && !body ? 'open' : hand.pose);
      model.setAlignment(good);
      model.update(dt);
      model.look.update(good);
      if (pointer) {
        root.quaternion.copy(camera.quaternion);
        model.object.quaternion.copy(POINT);
      }
      hull.refresh(good); clear(hand.free ?? !e, root.scale.x, dt);
      // at the edge it gets smaller instead of being cut off
      const goal = hand.fit ?? 1; room = goal > room ? goal : room + (goal - room) * (1 - Math.exp(-Math.max(0, dt) * 25)); if (room < 0.05) room = 0;
      root.scale.multiplyScalar(room); root.visible = mark.visible = room > 0; material.uniforms.uShow.value = Math.min(1, room * 1.5);
      if (pointer && room > 0) point(camera, pointer, room);
      material.uniforms.uGood.value = good; material.uniforms.uStay.value = hand.stay ?? 0;
      material.uniforms.uHeight.value = clamp(above / 10);
      const spot = hand.mark ?? at; drape(spot.x, spot.z, 1.7 * size);
      load(sim.gods[selfOf(ctx)]?.hand ?? NOTHING, dt, size * room, yaw, good);
    },
    /** For tests: size of the pile in the palm */
    get load() { return hold && shown > 0.03 ? { res: hold, size: shown } : null; },
    dispose() { stage?.dispose(); ctx.scene.remove(root, mark); model.dispose(); geometry.dispose(); material.dispose(); },
  };
}
