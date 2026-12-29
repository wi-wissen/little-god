// Hands of the gods in the endings: on the stone, in the air, below a bowl. The same hands as in the game (models/hand.js), each god with the
// skin and the sleeve of views/skyhand.js. Nobody sees the hand of the player: what he does on the stone is a light (sign() in sets.js).

import * as T from 'three';
import { createHand, POSES } from '../models/hand.js';
import { GODS, skinned, sleeveGeometry } from '../views/skyhand.js';
import { patch } from '../town/material.js';
import { clamp, ss } from '../kit/random.js';
import { STONE } from './plan.js';

const { cos, sin, PI } = Math, X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
/** Metres per unit of the model for a hand on the stone */
const SIZE = 0.62;
/** Colours of an evil land: the sleeves get wet and dark */
const DIM = new T.Color('#5b5a66');

export function createHands(root, ctx, align) {
  const all = new Map(), evil = align < 0.4;
  function make(god) {
    const model = createHand(), group = new T.Group(), look = GODS[god], own = god === 'own'; let cloth = null;
    group.name = `hand ${god}`; group.add(model.object); model.setAlignment(own ? align : look.good);
    if (!own) {
      const skin = model.object.getObjectByName('skin'), tint = new T.Color(...look.skin);
      model.object.traverse((o) => { if ((o.isMesh || o.isPoints) && o !== skin) o.visible = false; });
      skin.material.onBeforeCompile = skinned(skin.material.onBeforeCompile, tint); skin.material.customProgramCacheKey = () => 'sky-hand';
      cloth = new T.Mesh(sleeveGeometry(look.sleeve), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide, color: evil ? DIM : '#ffffff' })); cloth.castShadow = true; skin.parent.add(cloth);
      if (god === 'ioshi') nails(skin);
    }
    // The hand of an evil god is grey and wet like stone; nothing on it shines by itself
    if (own && evil) { const skin = model.object.getObjectByName('skin'); model.object.traverse((o) => { if (o !== skin && (o.isMesh || o.isPoints || o.isLine) && !o.isSkinnedMesh) o.visible = false; }); patch(skin.material, 'stone hand', (q) => { q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', '{ float g = dot(outgoingLight - totalEmissiveRadiance * 0.9, vec3(0.3, 0.5, 0.2)); outgoingLight = max(g, 0.0) * vec3(0.8, 0.79, 0.77); }\n#include <opaque_fragment>'); }); }
    group.visible = false; root.add(group);
    const h = { god, group, model, cloth, shown: false, pose: '', beat: '' }; all.set(god, h); return h;
  }
  /** Ioshi's nails: long, lacquered, one at every fingertip, fixed to the last bone */
  function nails(skin) {
    const paint = new T.MeshStandardMaterial({ color: '#b3202e', roughness: 0.16 }), shape = new T.SphereGeometry(1, 12, 8).scale(0.1, 0.03, 0.36).translate(0, 0.05, 0.42);
    skin.skeleton.bones.forEach((bone) => { const m = /^f(\d)2$/.exec(bone.name); if (m) { const o = new T.Mesh(shape, paint), n = +m[1]; const kid = bone.children[0]?.position; if (kid) o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), kid.clone().normalize()); else if (n < 4) o.rotation.y = [-0.2, -0.06, 0.09, 0.27][n]; else o.rotation.y = -0.4; bone.add(o); } });
  }
  return {
    all,
    /** Hands take up to a second: one per call. @returns {boolean} true when all are there */
    make(gods) { const g = gods.find((n) => !all.has(n)); if (g) make(g); return !gods.some((n) => !all.has(n)); },
    /**
     * @param {any[]} list hands of a beat (plan.js) @param {number} t seconds of the beat @param {(x: number, y: number, z: number, out: T.Vector3) => T.Vector3} _ unused @param {boolean} still
     */
    update(list, t, dt, still, stairs) {
      for (const h of all.values()) h.group.visible = false;
      for (const o of list) {
        const h = all.get(o.god); if (!h) continue; const { group, model } = h, s = SIZE * (o.size ?? 1) * (stairs ? 1.7 : 1), k = o.comes ? ss(o.comes - 1.7, o.comes, t) : 1, breath = still ? 0 : 1;
        group.visible = true; group.scale.setScalar(s); let pose = o.pose, x = o.x, y = o.y, z = STONE.face + 0.02;
        if (o.free) {
          const [fx, fy, fz] = o.free, w = t * 0.6 + fx; let pitch = -1.15, yaw = 0, roll = 0; // open to the camera, fingers up
          if (o.rests) { pitch = -0.75; roll = fx > 0 ? -0.5 : 0.5; } if (o.waves) { const on = ss(1.2, 2.2, t), a = sin(t * 4.2) * 0.28 * on * breath; roll = a; pitch = -1.45; pose = 'open'; }
          if (o.shows) { yaw = -2.15; pitch = -0.1; roll = 0.9; } if (o.standard) { pitch = 0; yaw = 0.35; roll = PI / 2; }
          const up = o.rises ? ss(o.rises - 2.6, o.rises + 1.6, t) : 1; if (o.rises) pitch = -1.3;
          group.position.set(fx, fy - (1 - up) * 7.5 + breath * 0.06 * s * sin(w * 1.4), fz); E.set(pitch + breath * 0.03 * sin(w), yaw, roll, 'YXZ'); group.quaternion.setFromEuler(E);
        } else if (o.cup || o.bows) { // palm up; the bowl stands on it. Bowing: the hand tips over and sinks
          const b = o.bows ? ss(3.2, 6.4, t) : 0, look = o.bows ? 1 - ss(2.2, 3.4, t) : 1; group.position.set(x, y - 0.75 * b + breath * 0.025 * sin(t * 0.8), o.cup ? -0.55 : -2.2 + 0.5 * b);
          E.set(o.cup ? 0.06 : -0.35 * look + 1.05 * b, o.cup ? -1.9 : -0.35, 0, 'YXZ'); group.quaternion.setFromEuler(E); if (o.bows) pose = t > 3 ? 'stroke' : 'carry';
        } else {
          const off = o.leaves ? ss(o.leaves - 1.6, o.leaves + 0.6, t) : 0, lift = (1 - k) + off, push = breath * 0.012 * sin(t * 1.1 + x), tired = o.shakes ? breath * 0.014 * (sin(t * 23) + 0.7 * sin(t * 31 + 1)) * (0.6 + 0.4 * sin(t * 0.9)) : 0; // his fingers tremble
          // fingers let go one after the other: the hand opens through softer poses before it leaves
          if (o.leaves) pose = t > o.leaves - 3.4 ? (t > o.leaves - 2 ? 'cast' : 'stroke') : pose;
          const dx = sin(o.turn), dy = cos(o.turn), fist = pose === 'grab';
          Z.set(dx, dy, fist ? -0.25 : -0.05).normalize(); Y.set(0, 0, 1).addScaledVector(Z, -Z.z).normalize(); X.crossVectors(Y, Z); group.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); Q.setFromAxisAngle(X, -0.5 * lift); group.quaternion.premultiply(Q);
          group.position.set(x - dx * lift * 2.6 + tired, y - dy * lift * 2.6 + 0.6 * tired, z + (fist ? 0.62 : 0.3) * s + lift * 1.5 + push);
        }
        if (h.pose !== pose) { h.pose = pose; model.setPose(Object.hasOwn(POSES, pose) ? pose : 'open'); }
        model.update(still ? 0.25 : clamp(dt, 0, 0.1));
      }
    },
    dispose() { for (const h of all.values()) { h.model.dispose(); h.cloth?.geometry.dispose(); h.cloth?.material.dispose(); h.group.removeFromParent(); } all.clear(); },
  };
}
