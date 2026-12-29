// Simple hand until src/render/models/hand.js exists.
// About 4.5 m long, fingers point along +z, palm down. The origin is the place where it grips, just below the palm.

import * as T from 'three';
import { M, cap, cone, cyl, evilShape, merge, sph } from '../kit/index.js';
import { lerp, ss } from '../kit/random.js';

const PI = Math.PI;
/** Fingers: x and z of the root, length of the first segment, radius, direction outwards */
const FINGERS = [
  [-0.6, 0.72, 0.62, 0.19, -0.13], [-0.21, 0.9, 0.7, 0.2, -0.03], [0.2, 0.86, 0.66, 0.195, 0.05], [0.57, 0.66, 0.52, 0.165, 0.17],
  [-0.78, -0.3, 0.6, 0.22, -0.85], // thumb
];
/** Each pose: bend per segment for index, middle, ring, little finger and thumb; spread; pitch and roll of the hand; lift */
const POSES = {
  open: { bend: [[0.1, 0.2, 0.15], [0.14, 0.24, 0.18], [0.18, 0.28, 0.2], [0.2, 0.32, 0.22], [0.15, 0.2, 0.15]], spread: 1, pitch: 0.12, roll: 0, lift: 0 },
  grab: { bend: [[0.85, 0.95, 0.6], [0.9, 1, 0.65], [0.95, 1, 0.65], [1, 1, 0.65], [0.7, 0.55, 0.4]], spread: 0.35, pitch: 0.05, roll: 0, lift: 0.25 },
  point: { bend: [[0.02, 0.05, 0.05], [1.15, 1.3, 0.8], [1.25, 1.35, 0.8], [1.3, 1.35, 0.8], [0.75, 0.7, 0.5]], spread: 0.3, pitch: 0.4, roll: 0, lift: 0.35 },
  stroke: { bend: [[0.25, 0.25, 0.1], [0.27, 0.27, 0.1], [0.3, 0.28, 0.1], [0.32, 0.3, 0.1], [0.2, 0.2, 0.1]], spread: 0.5, pitch: 0.1, roll: 0, lift: 0 },
  slap: { bend: [[0, 0.04, 0.04], [0, 0.04, 0.04], [0, 0.04, 0.04], [0, 0.05, 0.05], [0.1, 0.1, 0.1]], spread: 0.15, pitch: 0, roll: 1.35, lift: 0.4 },
};

export function createHand() {
  const align = { value: 1 }, object = new T.Group(), body = new T.Group();
  object.add(body);
  // good: warm skin with a touch of gold; evil: grey with an icy sheen
  const skin = M('#e6c39a', '#6d727c', { roughness: 0.52, emissive: '#5c3a12', emissiveIntensity: 1, evilEmissive: '#0d2133', align });
  const nail = M('#f1dbc0', '#20242e', { roughness: 0.35, evilEmissive: '#16405c', align });
  const bronze = M('#b0823a', '#8b98a8', { metalness: 0.65, roughness: 0.32, align }), gold = M('#e6bb5c', '#9fd4ee', { metalness: 0.5, roughness: 0.28, evilEmissive: '#1b5474', align });
  const mats = [skin, nail, bronze, gold];
  const add = (to, geometry, material) => { const m = new T.Mesh(geometry, material); m.castShadow = true; to.add(m); return m; };

  // palm, ball of the thumb, knuckles and wrist in one piece; the evil hand is bonier
  add(body, evilShape(merge([
    [sph(1, 24), null, [0, 0, 0.05], [0, 0, 0], [0.86, 0.34, 1.02]],
    [sph(0.5, 16), null, [-0.52, -0.1, -0.25], [0, 0.5, 0], [0.8, 0.62, 1.2]],
    ...FINGERS.slice(0, 4).map(([x, z, , r]) => [sph(r * 1.2, 12), null, [x, 0.06, z], [0, 0, 0], [1, 0.95, 1.25]]),
    [cyl(0.5, 0.44, 1.5, 20), null, [0, 0.04, -1.3], [PI / 2, 0, 0], [1, 1, 0.78]],
  ]), (v) => { const k = Math.exp(-((v.z - 0.75) ** 2) * 12); v.y += v.y > 0 ? k * 0.12 : -0.02; v.x *= v.z < -0.6 ? 0.86 : 0.97; }), skin);
  const cuff = (r, tube, z, m) => add(body, new T.TorusGeometry(r, tube, 10, 32).scale(1, 0.82, 1).translate(0, 0.04, z), m);
  cuff(0.53, 0.1, -1.72, bronze); cuff(0.55, 0.055, -1.52, gold); cuff(0.55, 0.055, -1.93, gold);

  const claws = [], fingers = FINGERS.map(([x, z, length, r, yaw], n) => {
    const root = new T.Group(), joints = [];
    root.position.set(x, n === 4 ? -0.12 : 0.02, z);
    root.rotation.z = n === 4 ? -0.5 : 0;
    body.add(root);
    let to = root, l = length;
    for (let i = 0; i < 3; i++) {
      const joint = new T.Group(), rr = r * (1 - i * 0.12), next = l * 0.78;
      if (i) joint.position.z = l / 0.78;
      to.add(joint);
      add(joint, merge([[cap(rr, l), null, [0, 0, l / 2], [PI / 2, 0, 0]], ...(i ? [[sph(rr * 1.12, 10)]] : [])]), skin);
      joints.push(joint);
      to = joint;
      if (i === 2) {
        add(joint, sph(rr * 0.72, 10).scale(1, 0.4, 1.25).translate(0, rr * 0.62, l * 1.02), nail);
        const claw = add(joint, cone(rr * 0.75, 0.62, 8).rotateX(PI / 2 + 0.18).translate(0, 0.02, 0.3), nail);
        claw.position.z = l + rr * 0.4;
        claws.push(claw);
      }
      l = next;
    }
    return { root, joints, yaw };
  });

  /** Current state, moves towards the pose */
  const now = { bend: POSES.open.bend.map((b) => [...b]), spread: 1, pitch: 0.12, roll: 0, lift: 0 };
  let pose = 'open', time = 0, since = 0, goal = 1;
  const apply = () => {
    const wave = pose === 'stroke' ? Math.sin(time * 5) : 0, swing = pose === 'slap' ? Math.sin(Math.min(1, since / 0.28) * PI) : 0;
    fingers.forEach((f, n) => {
      f.root.rotation.y = f.yaw * now.spread;
      f.joints.forEach((j, i) => { j.rotation.x = now.bend[n][i] + Math.sin(time * 1.6 + n * 0.7) * 0.025 + wave * 0.1 * (i + 1); });
    });
    body.rotation.set(now.pitch + wave * 0.12, -swing * 1.1, now.roll);
    body.position.set(0, 0.42 + now.lift, -0.35 + wave * 0.35);
    const k = 1 - ss(0.15, 0.6, align.value);
    for (const c of claws) { c.visible = k > 0.01; c.scale.setScalar(Math.max(0.01, k)); }
  };
  apply();

  return {
    object,
    /** @param {'open'|'grab'|'point'|'stroke'|'slap'} name */
    setPose(name) { if (name !== pose && POSES[name]) { pose = name; since = 0; } },
    /** @param {number} a 0 evil … 1 good */
    setAlignment(a) { goal = a; },
    update(dt) {
      time += dt; since += dt;
      const p = POSES[pose], k = 1 - Math.exp(-dt * 14);
      align.value = lerp(align.value, goal, 1 - Math.exp(-dt * 3));
      for (const key of ['spread', 'pitch', 'roll', 'lift']) now[key] = lerp(now[key], p[key], k);
      now.bend.forEach((b, n) => b.forEach((v, i) => { b[i] = lerp(v, p.bend[n][i], k); }));
      apply();
    },
    dispose() { object.traverse((o) => o.isMesh && o.geometry.dispose()); for (const m of mats) m.dispose(); },
  };
}
