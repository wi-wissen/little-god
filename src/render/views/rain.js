// Drizzle, rain and snow around the camera: one instanced draw call, all movement in the vertex shader. Part of the sky.

import * as T from 'three';
import { clamp, lerp, seeded } from '../kit/random.js';
import { GUST_GLSL, windUniforms } from '../nature/wind.js';

const BOX = [46, 30, 46];
const VERT = `
attribute vec4 aDrop;
uniform vec3 uCenter; uniform vec3 uFall; uniform vec3 uWay; uniform vec3 uWaySlow; uniform float uRain; uniform float uSnow; uniform float uHard; uniform float uGust; uniform float uTime;
varying float vShow; varying vec2 vAt;
${GUST_GLSL}
const vec3 BOX = vec3(${BOX.map((v) => v.toFixed(1)).join(', ')});
void main() {
  // Drops stay in the world while the box around them moves on with the camera
  // uWay and uWaySlow: how far the fastest and the slowest have come, so that a change of the wind moves nothing at once
  vec3 way = mix(uWaySlow, uWay, aDrop.w);
  way.xz += uSnow * 0.5 * sin(vec2(uTime * 0.9, uTime * 0.7) + aDrop.wx * 40.0);
  vec3 p = mod(aDrop.xyz * BOX + way - uCenter, BOX) - BOX * 0.5;
  vec3 edge = abs(p) / (BOX * 0.5);
  p += uCenter;
  // The gusts that bend the grass drive the drops as well
  vec2 push = uWind.xy * uWind.z * windGust(p.xz) * uGust;
  p.xz += push * (uCenter.y - p.y) * 0.3;
  float dist = distance(p, cameraPosition);
  vShow = step(aDrop.y * 0.5 + aDrop.w * 0.5, max(uRain, uSnow)) * (1.0 - smoothstep(0.6, 1.0, max(edge.x, max(edge.y, edge.z)))) * smoothstep(1.5, 5.0, dist);
  vec3 dir = normalize(uFall + vec3(push.x, 0.0, push.y) * - uFall.y * 0.3);
  vec3 side = normalize(cross(dir, p - cameraPosition) + vec3(0.0001));
  vAt = position.xy * 2.0;
  p += dir * position.y * mix(0.42 + 0.5 * uHard, 0.07 + dist * 0.002, uSnow) + side * position.x * mix(0.008 + dist * 0.0007, 0.07 + dist * 0.002, uSnow);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
const FRAG = `
uniform vec3 uLo; uniform float uSnow;
varying float vShow; varying vec2 vAt;
void main() {
  if (vShow < 0.01) discard;
  gl_FragColor = vec4(mix(uLo, vec3(0.90, 0.90, 0.88), 0.35 + 0.6 * uSnow), vShow * mix(0.3, 0.9 * (1.0 - smoothstep(0.35, 1.0, length(vAt))), uSnow));
  #include <colorspace_fragment>
}
`;
export const RAIN_SHADERS = { vertex: VERT, fragment: FRAG };
export const DROPS = { full: 1800, few: 90 };

/** @param {any} sky shared sky uniforms @param {boolean} full false: weak devices and reduced motion get a few drops only */
export function createRain(ctx, sky, full) {
  const count = full ? DROPS.full : DROPS.few, { rnd } = seeded(91), g = new T.InstancedBufferGeometry(), quad = new T.PlaneGeometry(1, 1);
  g.setIndex(quad.index); g.setAttribute('position', quad.attributes.position);
  g.setAttribute('aDrop', new T.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, rnd), 4));
  g.instanceCount = count;
  const vec = () => ({ value: new T.Vector3() }), fall = new T.Vector3();
  const u = { uCenter: vec(), uFall: { value: new T.Vector3(1.6, -9, 0.7) }, uWay: vec(), uWaySlow: vec(), uRain: { value: 0 }, uSnow: { value: 0 }, uHard: { value: 0 }, uGust: { value: full ? 1 : 0 }, ...windUniforms, uTime: sky.uTime, uLo: sky.uLo };
  const material = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: T.DoubleSide });
  const mesh = new T.Mesh(g, material);
  mesh.name = 'rain';
  mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 6;
  ctx.scene.add(mesh);
  return {
    /** @param {{ rain: number }} mood @param {T.Vector3} dir where the camera looks @param {any} [w] weatherLook.js @param {number} [dt] seconds */
    update(mood, dir, w, dt = 0) {
      const snow = w?.snow ? clamp(w.snow * 6) : 0, hard = w?.rain ?? 0, blow = w ? 0.45 : 0;
      fall.set((w?.wind.x ?? 1.6) * blow, lerp(-9 - 7 * hard, -1.7, snow), (w?.wind.z ?? 0.7) * blow);
      u.uFall.value.copy(fall); u.uWay.value.addScaledVector(fall, dt * 1.15); u.uWaySlow.value.addScaledVector(fall, dt * 0.85);
      mesh.visible = mood.rain > 0.02 || snow > 0.02; u.uRain.value = mood.rain; u.uSnow.value = snow ? Math.min(snow, 1) : 0; u.uHard.value = hard;
      u.uCenter.value.copy(ctx.camera.position).addScaledVector(dir, 20);
    },
    dispose() { ctx.scene.remove(mesh); g.dispose(); material.dispose(); },
  };
}
