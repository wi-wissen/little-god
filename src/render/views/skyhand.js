// The gods show nothing of themselves but one hand (docs/KAMPAGNE.md, section 6): while Hromm, Ioshi or Tezca speaks, it reaches out of
// a cloud over the land, on the side where their town lies. Tezca has none before land 8, his is busy.

import * as T from 'three';
import { voice } from '../../game/voice.js';
import { createHand } from '../models/hand.js';
import { clamp, seeded, ss } from '../kit/random.js';
import { surfaceAt } from '../../game/pick.js';

/** Tint of the skin over the common hand, share of good, sleeve (cloth, trim, pattern, width of the hem), pose by tone */
export const GODS = {
  hromm: { skin: [0.92, 0.7, 0.6], good: 0.8, sleeve: ['#5c6233', '#d9cbb0', 'zigzag', 1.05], pose: { calm: 'open', angry: 'grab', friendly: 'cast' } },
  ioshi: { skin: [1.12, 1.08, 1.1], good: 1, sleeve: ['#8e1f2c', '#e3b860', 'border', 1.5], pose: { calm: 'stroke', angry: 'point', friendly: 'open' } },
  tezca: { skin: [0.42, 0.55, 0.72], good: 0.62, sleeve: ['#2b2a33', '#e2762a', 'steps', 1.15], pose: { calm: 'open', angry: 'point', friendly: 'stroke' } },
};
/** Seconds to come and to stay after the last word */
const COME = 1.1, STAY = 1.2;
const PUFFS = 11;

/** Whose hand is seen for this speaker in this land; '' for nobody. */
export const handFor = (who, land) => (!Object.hasOwn(GODS, who) || (who === 'tezca' && land !== 'lindra') ? '' : who);

/** The skin of the common hand without the sign of the player, with a tint of its own. */
export const skinned = (compile, tint) => (shader, renderer) => {
  compile(shader, renderer);
  shader.uniforms.uTint = { value: tint };
  shader.fragmentShader = `uniform vec3 uTint;\n${shader.fragmentShader.replace('ink *= 1.0 - vNail.x;', 'ink *= 1.0 - vNail.x; ink.gb = vec2(0.0);').replace('diffuseColor.rgb *= 1.0 - edge * 0.9;', 'diffuseColor.rgb *= uTint * (1.0 - edge * 0.9);')}`;
};

/** Sleeve around the arm (along −z), open at the wrist; the pattern lies in the vertices. */
export function sleeveGeometry([cloth, trim, pattern, hem]) {
  const RING = 108, LONG = 72, g = new T.CylinderGeometry(1, 1, 1, RING, LONG, true), p = g.attributes.position, colour = new Float32Array(p.count * 3), a = new T.Color(cloth), b = new T.Color(trim), c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const t = 0.5 - p.getY(i), angle = Math.atan2(p.getX(i), p.getZ(i)), u = angle / (Math.PI * 2) + 0.5; // t: 0 at the hem
    const fold = 1 + (0.05 * Math.sin(angle * 5 + t * 4) + 0.025 * Math.sin(angle * 11 - t * 7)) * ss(0, 0.15, t), r = (0.62 + 0.2 * hem * (1 - 0.4 * ss(0, 0.6, t)) + 0.35 * ss(0.3, 1, t)) * fold;
    // wide sleeves hang down
    p.setXYZ(i, Math.sin(angle) * r, Math.cos(angle) * r * 0.86 * (1 + (Math.cos(angle) < 0 ? (hem - 1) * 0.9 * (1 - ss(0, 0.7, t)) : 0)), -1.3 - t * 3.6);
    const tri = Math.abs(((u * 9) % 1) - 0.5) * 2, stair = Math.round(tri * 3) / 3;
    const on = t < 0.045 || (pattern === 'border' ? (t > 0.075 && t < 0.095) || (Math.hypot((((u * 6 + Math.floor(t * 7) * 0.5) % 1) - 0.5) * 1.1, ((t * 7) % 1) - 0.5) < 0.22 && t > 0.14) : [0.13, 0.42].some((at) => Math.abs(t - at - (pattern === 'steps' ? stair : tri) * 0.09) < 0.028));
    c.copy(on ? b : a).multiplyScalar(on ? 1 : 0.86 + 0.14 * Math.sin(angle * 5 + t * 4)).toArray(colour, i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(colour, 3));
  g.computeVertexNormals();
  return g;
}

/** Soft round cloud, drawn here; without a canvas (tests) a plain one */
function cloudTexture() {
  if (typeof document === 'undefined') return null;
  const S = 128, c = document.createElement('canvas'), x = c.getContext('2d'), { rr } = seeded(77);
  c.width = c.height = S;
  for (let i = 0; i < 34; i++) {
    const a = rr(0, 6.283), d = rr(0, 26), r = rr(14, 32), px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d * 0.8, g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
  }
  return new T.CanvasTexture(c);
}

export function createSkyHand(ctx) {
  const root = new T.Group(), arm = new T.Group(), eye = new T.Vector3(), ray = new T.Vector3(), flat = new T.Vector3();
  const cloud = cloudTexture(), puffs = [], { rr } = seeded(41), sleeves = new Map(), cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide });
  const sleeve = new T.Mesh(new T.BufferGeometry(), cloth);
  const tint = new T.Color(1, 1, 1);
  let model = null, skin = null, who = '', shown = 0, rest = 0, time = 0, scale = 1;
  root.visible = false; root.rotation.order = arm.rotation.order = 'YXZ';
  root.add(arm);
  for (let i = 0; i < PUFFS; i++) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: cloud, transparent: true, depthWrite: false, opacity: 0 })), a = i * 2.4, d = 0.35 + (i / PUFFS) * 1.7;
    s.userData = { x: Math.cos(a) * d * 1.35, y: rr(-0.35, 0.5), z: Math.sin(a) * d * 0.6, size: rr(2.1, 3.3), at: rr(0, 6) };
    puffs.push(s); root.add(s);
  }
  ctx.scene.add(root);

  /** Making a hand takes up to a second: done with the land, not when the god opens his mouth. */
  const prepare = () => {
    if (model || !ctx.sim.gods.some((g) => handFor(g.name, ctx.sim.land))) return;
    model = createHand(); skin = model.object.getObjectByName('skin');
    // bracelet, sparks and the sign on its back belong to the player
    model.object.traverse((o) => { if ((/** @type {any} */ (o).isMesh || /** @type {any} */ (o).isPoints) && o !== skin) o.visible = false; });
    skin.material.onBeforeCompile = skinned(skin.material.onBeforeCompile, tint);
    skin.material.customProgramCacheKey = () => 'sky-hand';
    skin.castShadow = skin.receiveShadow = false;
    arm.add(model.object);
    // the sleeve follows the arm in every pose
    skin.parent.add(sleeve);
    // shaders too, so that the first word does not make the picture stop
    ctx.renderer?.compileAsync?.(root, ctx.camera, ctx.scene)?.catch(() => {});
  };

  /** A place in the upper part of the picture, towards the town of the god; it stays there while the camera moves on. */
  function place() {
    const { camera, sim } = ctx, god = sim.gods.findIndex((g) => g.name === who);
    let side = 0.25, best = Infinity;
    camera.updateMatrixWorld(); camera.getWorldPosition(eye); camera.getWorldDirection(flat);
    const yaw = Math.atan2(flat.x, flat.z);
    for (const t of sim.all('town')) {
      const x = t.x / 1000 - eye.x, z = t.z / 1000 - eye.z, d = Math.hypot(x, z);
      if (t.god === god && d < best) { best = d; side = Math.sin(yaw - Math.atan2(x, z)) * 1.4; if (Math.cos(yaw - Math.atan2(x, z)) < 0) side = Math.sign(side || 1); }
    }
    ray.set(clamp(side, -0.42, 0.42), 0.1, 0.5).unproject(camera).sub(eye).normalize();
    let far = 150;
    // looking down there is no sky: well above the houses then
    const floor = (d) => surfaceAt(sim.terrain, clamp(eye.x + ray.x * d, 0, 512), clamp(eye.z + ray.z * d, 0, 512)) + 12 + d * 0.11;
    while (far > 18 && eye.y + ray.y * far < floor(far)) far *= 0.88;
    scale = far * 0.052 * Math.min(1, 0.55 + camera.aspect * 0.35);
    root.position.copy(eye).addScaledVector(ray, far); root.scale.setScalar(scale);
    root.rotation.y = Math.atan2(-ray.x, -ray.z);
  }

  function dress() {
    const g = GODS[who];
    if (!sleeves.has(who)) sleeves.set(who, sleeveGeometry(/** @type {any} */ (g.sleeve)));
    sleeve.geometry = sleeves.get(who); sleeve.castShadow = false;
    cloth.emissive.set(who === 'tezca' ? '#120a06' : '#000000');
    tint.setRGB(.../** @type {[number, number, number]} */ (g.skin));
    model.setAlignment(g.good);
  }

  prepare();
  return {
    rebuild() { who = ''; shown = 0; root.visible = false; prepare(); },
    update({ dt, sim }) {
      // In the room on the mountain his whole hand lies on the stone (props of land 8): no second one comes out of the sky
      const rows = sim.sys?.goals?.rows, there = voice.who === 'tezca' && rows?.room?.s === 2 && rows.last?.s !== 2, speaks = model && !there ? handFor(voice.who, sim.land) : '';
      rest = speaks && speaks === who ? STAY : rest - dt;
      const stays = who && rest > 0 && (!speaks || speaks === who);
      shown = clamp(shown + (stays ? dt : -dt * 1.3) / COME);
      if (speaks && speaks !== who && shown <= 0) { who = speaks; rest = STAY; place(); dress(); } else if (shown <= 0) who = '';
      root.visible = shown > 0 && !!who;
      if (!root.visible) return;
      time += dt;
      const k = ss(0, 1, shown), angry = voice.tone === 'angry' && !!speaks, { fog } = ctx.scene;
      if (speaks) model.setPose(GODS[who].pose[voice.tone] ?? 'open');
      model.update(dt);
      // comes down out of the cloud, fingers towards the player
      arm.position.set(0, 1.5 + (1 - k) * 4.2 + Math.sin(time * 0.9) * 0.06, -0.6);
      arm.rotation.set(0.98 + Math.sin(time * 0.7) * 0.03 + (angry ? Math.sin(time * 9) * 0.05 * k : 0), Math.sin(time * 0.5) * 0.06, voice.tone === 'friendly' ? Math.sin(time * 2.4) * 0.12 : 0);
      for (const s of puffs) {
        const u = s.userData, swell = 0.7 + 0.3 * k;
        s.position.set(u.x + Math.sin(time * 0.25 + u.at) * 0.15, 4.05 + u.y, u.z - 1.9);
        s.scale.set(u.size * 1.25 * swell, u.size * swell, 1);
        s.material.opacity = k * 0.9;
        if (fog) s.material.color.copy(/** @type {any} */ (fog).color).lerp(WHITE, 0.35);
      }
    },
    /** For tests */
    get hand() { return { who, shown }; },
    dispose() { ctx.scene.remove(root); model?.dispose(); for (const g of sleeves.values()) g.dispose(); for (const s of puffs) s.material.dispose(); cloth.dispose(); cloud?.dispose(); },
  };
}
const WHITE = new T.Color('#ffffff');
