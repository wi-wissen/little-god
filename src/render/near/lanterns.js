// Lanterns in the evening: whoever walks or stands about after dusk has one in the hand. Good: warm, swinging; evil: a pale, still light
// held high and stiff. Here are who carries one, the pose of the arm, the lantern of near people, its light on faces and clothes, and
// the small lanterns and pools of light of the crowd (two draw calls for everybody, none by day). Only reads the simulation.

import * as T from 'three';
import { uniforms } from '../town/material.js';

const { max, min, PI, sin } = Math, share = (n) => { const x = sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };

/** Switch for the evening, here and for the windows of homes (views/buildings.js) */
export const EVENING = true;

// ---------------------------------------------------------------- who and when

/** Actions of the crowd with a hand to spare; near people put it down for what needs both */
const HANDS_FREE = new Set(['walk', 'idle']);
/** Share of night from which the first and the last one lights it, and how much earlier than that it goes out again */
export const DUSK = [0.12, 0.42], BACK = 0.05;
/** Of ten grown-ups and children so many own one: a few walk in the light of the others */
const OWNERS = { child: 0.35, elder: 0.95, adult: 0.8 };
/**
 * @param {{ id: number, stage?: string, action: string, loaded?: boolean, soldier?: boolean, night: number, lit?: boolean }} c night: 0 … 1 (dayTime.js nightShare), lit: burns already
 */
export function carries({ id, stage = 'adult', action, loaded, soldier, night, lit }) {
  if (loaded || soldier || !HANDS_FREE.has(action) || share(id) > (OWNERS[stage] ?? OWNERS.adult)) return false;
  return night > DUSK[0] + (DUSK[1] - DUSK[0]) * share(id * 3 + 2) - (lit ? BACK : 0);
}

// ---------------------------------------------------------------- the arm

/** Metres from the fist down to the middle of the flame */
export const HANG = 0.2;
const lay = (h, p, f, n, curl, pole, k) => { h.p.lerp(p, k); h.f.lerp(f, k); h.n.lerp(n, k); h.curl = typeof h.curl === 'number' ? h.curl + (curl - h.curl) * k : curl; h.pole.lerp(pole, k); };
const P = new T.Vector3(), F = new T.Vector3(), N = new T.Vector3(), O = new T.Vector3();
/**
 * The right arm holds the lantern. Changes the options of human.pose after the gait (gait.js stroll).
 * @param {any} o @param {any} p person @param {{ good: boolean, turn: number, stage?: string, k?: number }} s turn: share of the turn of the steps, k: 0 … 1 how far it is raised
 */
export function lanternArm(o, p, { good, turn, stage = 'adult', k = 1 }) {
  const g = p.height / 1.68, wide = max(0.27 * g, (p.build?.[0] ?? 0.17) + 0.1 * g), sway = sin(turn * 2 * PI), low = stage === 'elder' ? -0.02 : stage === 'child' ? 0.03 : 0, lean = max(0, o.lean ?? 0);
  // Good: beside the hip and a little in front, moves with the step; evil: the forearm level, before the shoulder
  if (good) lay(o.hands.R, P.set(-wide - 0.02 * g, p.waist + (0.01 + low + 0.012 * sway) * g, (0.2 + 0.035 * sway + lean * 0.4) * g), F.set(0, -0.12, 1).normalize(), N.set(0, -1, 0), 1.05, O.set(-0.8, -0.5, -0.9), k);
  else lay(o.hands.R, P.set(-wide + 0.02 * g, p.waist + 0.2 * g, (0.3 + lean * 0.4) * g), F.set(0, 0.05, 1).normalize(), N.set(0, -1, 0), 1.05, O.set(-0.9, -0.8, -0.4), k);
  if (k > 0.5) (o.things = [...(o.things ?? [])]).push({ kind: 'lantern', hand: 'R', draw: good ? 0.16 * sin(turn * 2 * PI - 0.7) + 0.03 * sin(turn * 4 * PI) : 0.02 * sway });
  return o;
}

// ---------------------------------------------------------------- the thing

/** Simple shapes with a colour per corner, all in one mesh. o: [geometry, colour, x, y, z] */
function melt(list) {
  const pos = [], nor = [], col = [], c = new T.Color();
  for (const [geometry, colour, x = 0, y = 0, z = 0] of list) { const g = (geometry.index ? geometry.toNonIndexed() : geometry).translate(x, y, z), a = g.attributes; c.set(colour); pos.push(...a.position.array); nor.push(...a.normal.array); for (let i = 0; i < a.position.count; i++) col.push(c.r, c.g, c.b); }
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pos, 3)).setAttribute('normal', new T.Float32BufferAttribute(nor, 3)).setAttribute('color', new T.Float32BufferAttribute(col, 3));
}
const IRON = '#4a3a2c', BRASS = '#b98a45';
/** Frame and glass; the origin is the grip in the fist, along x; it hangs down along −y */
function shapes(fine) {
  const n = fine ? 12 : 5, rod = [], r = 0.052; for (let i = 0; i < 4; i++) { const a = (i + 0.5) * PI / 2; rod.push([new T.CylinderGeometry(0.004, 0.004, 0.125, fine ? 6 : 3, 1, true), IRON, Math.cos(a) * r, -HANG, sin(a) * r]); }
  const frame = [[new T.CylinderGeometry(0.06, 0.066, 0.018, n), BRASS, 0, -HANG - 0.07], [new T.ConeGeometry(0.068, 0.055, n), BRASS, 0, -HANG + 0.088], ...rod];
  if (fine) frame.push([new T.CylinderGeometry(0.009, 0.009, 0.1, 8).rotateZ(PI / 2), '#7a5533'], ...[-1, 1].map((q) => [new T.CylinderGeometry(0.0032, 0.0032, 0.0885, 5, 1, true).rotateZ(-q * 0.42), IRON, q * 0.03, -0.04]), [new T.SphereGeometry(0.012, 8, 6), BRASS, 0, -HANG + 0.12], [new T.TorusGeometry(0.054, 0.004, 5, 20).rotateX(PI / 2), BRASS, 0, -HANG]); else frame.push([new T.CylinderGeometry(0.003, 0.003, 0.09, 3, 1, true), IRON, 0, -0.05]);
  return { frame: melt(frame), glass: melt([[new T.CylinderGeometry(0.044, 0.048, 0.115, n, 1, true), '#ffffff', 0, -HANG]]), flame: fine ? melt([[new T.SphereGeometry(0.014, 10, 8).scale(1, 2, 1), '#ffffff', 0, -HANG - 0.012]]) : null };
}
export const FIRE = { good: '#ffb45e', evil: '#dfe5cf' };
/** For near people: hangs straight down from the fist whatever the hand does. userData.draw(k): swings by k radians; userData.evil(k): 0 warm … 1 pale */
export function createLantern() {
  const g = new T.Group(), swing = new T.Group(), { frame, glass, flame } = shapes(true), glow = new T.Color(), pale = new T.Color(FIRE.evil), brown = new T.Color('#6b4a22'), tin = new T.Color('#5b6160'), wick = new T.Color('#ffe2a8'), moon = new T.Color('#f0f3e4');
  const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 }), pane = new T.MeshStandardMaterial({ color: '#6b4a22', emissive: FIRE.good, emissiveIntensity: 1.1, roughness: 0.3, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false }), fire = new T.MeshStandardMaterial({ color: '#000000', emissive: '#ffe2a8', emissiveIntensity: 3.5 });
  for (const [a, b] of [[frame, metal], [flame, fire], [glass, pane]]) { const m = new T.Mesh(/** @type {any} */ (a), b); m.castShadow = false; swing.add(m); }
  g.add(swing); g.userData.draw = (k) => { swing.rotation.x = k; }; g.userData.evil = (k) => { pane.emissive.copy(glow.set(FIRE.good).lerp(pale, k)); pane.color.copy(brown).lerp(tin, k); fire.emissive.copy(wick).lerp(moon, k); };
  return g;
}
/** Into the fist, upright. @param {T.Object3D} g @param {{ hand: 'L' | 'R', draw?: number }} it @param {any} o pose @param {any} p person */
export function placeLantern(g, it, o, p) {
  const h = o.hands[it.hand], size = p.height / 1.68; g.position.copy(h.p); g.quaternion.identity(); g.scale.setScalar(max(size, 0.8)); g.userData.draw?.(it.draw ?? 0); return g;
}

// ---------------------------------------------------------------- its light on near people

/** For one figure: uLamp = place seen from the camera and strength (0: none), uLampC = colour */
export const lampUniforms = () => ({ uLamp: { value: new T.Vector4(0, 0, 0, 0) }, uLampC: { value: new T.Color(FIRE.good) } });
export const LAMP_HOOKS = ['#include <emissivemap_fragment>', 'varying vec3 vViewPosition;'];
const LAMP = `if(uLamp.w>0.){vec3 lw=uLamp.xyz+vViewPosition;float lq=dot(lw,lw);totalEmissiveRadiance+=diffuseColor.rgb*uLampC*uLamp.w*(.18+.82*max(0.,dot(normal,lw)/sqrt(lq+1e-4)))/(.3+2.6*lq);}`;
/** The light of the lantern on a material of a figure: no lamp of the scene, so nobody else has to pay for it. @param {any} s shader */
export function lampLight(s, u) { Object.assign(s.uniforms, u); s.fragmentShader = `uniform vec4 uLamp;uniform vec3 uLampC;\n${s.fragmentShader.replace(LAMP_HOOKS[0], () => `${LAMP_HOOKS[0]}\n${LAMP}`)}`; }
/** @param {any} u lampUniforms @param {{ x: number, y: number, z: number, night: number, evil: number } | null} lamp nearest one, metres in the world @param {T.Matrix4} view matrixWorldInverse of the camera */
const SEEN = new T.Vector3(), PALE = new T.Color(FIRE.evil);
export function shineOn(u, lamp, view) { if (!lamp) { u.uLamp.value.w = 0; return; } SEEN.set(lamp.x, lamp.y, lamp.z).applyMatrix4(view); u.uLamp.value.set(SEEN.x, SEEN.y, SEEN.z, lamp.night * (1.15 - 0.4 * lamp.evil)); u.uLampC.value.set(FIRE.good).lerp(PALE, lamp.evil); }
/** Metres up to which a lantern lights somebody else's face */
export const LIGHTS = 2.6;

// ---------------------------------------------------------------- the crowd

const GLOW_VERT = `
attribute vec4 iLamp;
attribute vec2 iLook;
uniform float uTime;
varying vec2 vUv2;
varying vec2 vLook;
#include <common>
#include <fog_pars_vertex>
void main() {
  vUv2 = uv * 2.0 - 1.0; vLook = iLook;
  vec4 mvPosition;
  if (iLook.y > 0.5) mvPosition = viewMatrix * vec4(iLamp.xyz + vec3(position.x, 0.0, -position.y) * iLamp.w, 1.0);
  else { mvPosition = viewMatrix * vec4(iLamp.xyz, 1.0); mvPosition.xyz *= 1.0 - 0.14 / max(1.0, -mvPosition.z); mvPosition.xy += position.xy * iLamp.w * (1.0 + 0.05 * sin(uTime * 9.0 + iLamp.x * 7.0) * (1.0 - iLook.x)); }
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`, GLOW_FRAG = `
uniform float uNight;
uniform vec3 uWarm;
uniform vec3 uPale;
varying vec2 vUv2;
varying vec2 vLook;
#include <common>
#include <fog_pars_fragment>
void main() {
  float d = 1.0 - min(1.0, length(vUv2)), a = vLook.y > 0.5 ? d * d * mix(0.34, 0.24, vLook.x) : d * d * d * 0.75 + 0.6 * smoothstep(0.8, 0.95, d);
  a *= smoothstep(0.05, 0.6, uNight);
  if (a < 0.008) discard;
  gl_FragColor = vec4(mix(uWarm, uPale, vLook.x), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      a *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      a *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
    #endif
  #endif
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.25);
}`;
export const GLOW_SHADER = { vertex: GLOW_VERT, fragment: GLOW_FRAG };
/** Metres from the camera up to which the small lantern itself is drawn; its glow is seen from everywhere. Pool of light on the ground: metres across; none on low quality */
export const BODY = 45, POOL = 3.4;

/**
 * Lanterns and light of all people. begin(), add() for everyone with a lantern, end().
 * @param {T.Object3D} parent @param {{ pools?: boolean, capacity?: number }} [o]
 */
export function createLanterns(parent, { pools = true, capacity = 64 } = {}) {
  const { frame, glass } = shapes(false), both = melt([]), a = frame.attributes, b = glass.attributes; glass.attributes.color.array.fill(9); // colours above 1 are the glass, see below
  for (const k of ['position', 'normal', 'color']) both.setAttribute(k, new T.Float32BufferAttribute([...a[k].array, ...b[k].array], 3));
  const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }); skin.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'if(vColor.r>4.){diffuseColor.rgb=vec3(.1);totalEmissiveRadiance+=vColor.r>8.5?vec3(1.5,.8,.32):vec3(.95,.98,.8);}'); }; skin.customProgramCacheKey = () => 'small-lantern';
  const quad = new T.PlaneGeometry(1, 1), light = new T.ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uTime: uniforms.uTime, uNight: uniforms.uNight, uWarm: { value: new T.Color('#ff9a3c') }, uPale: { value: new T.Color('#aeb39c') } }, fog: true, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const glow = new T.Mesh(new T.InstancedBufferGeometry(), light); glow.frustumCulled = false; glow.renderOrder = 4; glow.name = 'light of lanterns';
  let bodies = null, lamp, look, room = 0, n = 0, m = 0, lamps = [], before = []; const at = new T.Matrix4();
  function reserve(k) {
    if (k <= room) return; const was = [bodies?.instanceMatrix.array, lamp?.array, look?.array, bodies?.instanceColor?.array]; room = max(k, room * 2);
    bodies?.removeFromParent(); bodies?.dispose(); bodies = new T.InstancedMesh(both, skin, room); bodies.frustumCulled = false; bodies.castShadow = false; bodies.name = 'lanterns'; bodies.instanceColor = new T.InstancedBufferAttribute(new Float32Array(room * 3).fill(1), 3); parent.add(bodies);
    lamp = new T.InstancedBufferAttribute(new Float32Array(room * 8), 4); look = new T.InstancedBufferAttribute(new Float32Array(room * 4), 2);
    if (was[0]) { bodies.instanceMatrix.array.set(was[0]); lamp.array.set(was[1]); look.array.set(was[2]); bodies.instanceColor.array.set(was[3]); }
    const g = new T.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv); g.setAttribute('iLamp', lamp); g.setAttribute('iLook', look); glow.geometry.dispose(); glow.geometry = g;
  }
  reserve(capacity); parent.add(glow); bodies.visible = glow.visible = false;
  const put = (x, y, z, w, evil, flat) => { lamp.array.set([x, y, z, w], n * 4); look.array.set([evil, flat], n * 2); n++; };
  return {
    glow, get bodies() { return bodies; }, /** burning ones of this frame: { x, y, z, evil } */ get lamps() { return lamps; }, get count() { return lamps.length; },
    begin() { [lamps, before] = [before, lamps]; n = m = lamps.length = 0; },
    /** x, y, z: the flame; ground: height below it; d: metres from the camera; body: draw the small lantern too (not for near people, they have their own) */
    add(x, y, z, ground, { d = 0, evil = 0, body = true, yaw = 0, size = 1 } = {}) {
      reserve(lamps.length + 1); lamps.push({ x, y, z, evil });
      if (body && d < BODY) { const c = Math.cos(yaw) * size, s = sin(yaw) * size; at.set(c, 0, s, x, 0, size, 0, y + HANG * size, -s, 0, c, z, 0, 0, 0, 1).toArray(bodies.instanceMatrix.array, m * 16); bodies.instanceColor.array.fill(1 - 0.2 * evil, m * 3, m * 3 + 3); m++; }
      put(x, y, z, 0.42 + min(0.75, d * 0.0075), evil, 0); if (pools) put(x, ground + 0.07, z, POOL, evil, 1);
    },
    end() {
      bodies.count = m; bodies.visible = m > 0; glow.visible = n > 0; glow.geometry.instanceCount = n;
      if (m) { bodies.instanceMatrix.clearUpdateRanges(); bodies.instanceMatrix.addUpdateRange(0, m * 16); bodies.instanceMatrix.needsUpdate = true; bodies.instanceColor.clearUpdateRanges(); bodies.instanceColor.addUpdateRange(0, m * 3); bodies.instanceColor.needsUpdate = true; }
      if (n) for (const x of [lamp, look]) { x.clearUpdateRanges(); x.addUpdateRange(0, n * x.itemSize); x.needsUpdate = true; }
    },
    /** The lantern that lights a place, or null: of the frame before, because all have to be known */
    nearest(x, y, z) { let best = null, least = LIGHTS ** 2; for (const l of before) { const d = (l.x - x) ** 2 + (l.y - y) ** 2 + (l.z - z) ** 2; if (d < least) { least = d; best = l; } } return best; },
    dispose() { glow.removeFromParent(); bodies.removeFromParent(); bodies.dispose(); glow.geometry.dispose(); both.dispose(); frame.dispose(); glass.dispose(); quad.dispose(); light.dispose(); skin.dispose(); },
  };
}

/**
 * Where the flame of a crowd figure is: it hangs from the right hand, which swings with the step (folk/poses.js walk).
 * @param {number} yaw @param {number} size of the figure, 1 = 1.75 m @param {number} turn share of the turn of the steps @param {boolean} walking @param {boolean} good @returns {[number, number, number]} metres beside, above and before the feet, turned
 */
export function crowdLantern(yaw, size, turn, walking, good) {
  const a = walking ? (good ? 0.5 : 0.16) * sin(turn * 2 * PI) : 0.05, x = -0.27 * size, z = 0.58 * sin(a) * size + 0.04, y = (1.41 - 0.58 * Math.cos(a) - HANG) * size, s = sin(yaw), c = Math.cos(yaw);
  return [x * c + z * s, y, z * c - x * s];
}
