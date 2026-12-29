// Light one can see: shafts of the low sun between the trees, and at night the warm light that falls out of the homes where somebody
// is in. Two draw calls at the most, and only while there is something to see. Low quality has none.

import * as T from 'three';
import { BUILDINGS } from '../../sim/data/buildings.js';
import { clamp, ss } from '../kit/random.js';
import { reducedMotion } from '../nature/material.js';
import { atHome, litOf } from '../town/windows.js';
import { nearestHomes, pickShafts } from '../nature/glow.js';

/** Shafts per quality, metres they reach from the eye, seconds between two looks at the trees; pools of light, their distance */
const SHAFTS = { medium: 12, high: 36 }, FAR = 90, EVERY = 1, POOLS = 40, POOL_FAR = 170;

const SHAFT_VERT = `
attribute vec4 iTop; // top of the shaft, its width
attribute float iLong;
uniform vec3 uDir; uniform float uEnd; uniform float uTime;
varying vec2 vAt; varying float vPower; varying vec2 vSeed;
void main() {
  vec3 p = iTop.xyz - uDir * iLong * (1.0 - uv.y);
  vec3 toEye = cameraPosition - p;
  p += normalize(cross(uDir, toEye) + vec3(0.0001)) * position.x * iTop.w * (1.5 - 0.5 * uv.y);
  float d = length(toEye), seed = fract(iTop.x * 0.37 + iTop.z * 0.71);
  // Strong against the light, weak with it; from above a shaft lies across the meadow like a plank, so there it fades
  float face = clamp(dot(toEye / max(d, 0.01), - uDir), 0.0, 1.0);
  float above = smoothstep(0.35, 0.75, toEye.y / max(d, 0.01));
  vPower = (1.0 - 0.75 * above) * smoothstep(8.0, 26.0, d) * (1.0 - smoothstep(uEnd * 0.6, uEnd, d)) * (0.3 + 0.7 * face * face) * (0.7 + 0.3 * sin(uTime * 0.35 + seed * 40.0));
  vAt = uv; vSeed = vec2(seed * 6.28, iLong * (1.0 - uv.y));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
const SHAFT_FRAG = `
uniform vec3 uTint; uniform float uPower; uniform float uTime;
varying vec2 vAt; varying float vPower; varying vec2 vSeed;
void main() {
  // Leaves above cut the light into strands of uneven width, and it shimmers in the dust: no edge is straight for long
  float m = vSeed.y, s = vSeed.x, bend = 0.16 * sin(m * 0.55 + s) + 0.09 * sin(m * 1.3 + s * 2.7);
  float wide = 0.72 + 0.28 * sin(m * 0.4 + s * 1.9), x = clamp(1.0 - abs(vAt.x * 2.0 - 1.0 + bend) / wide, 0.0, 1.0);
  float dust = 0.55 + 0.27 * sin(m * 0.8 + s * 3.1 + uTime * 0.12) + 0.18 * sin(m * 1.9 - vAt.x * 4.0 + s);
  float a = x * x * x * (2.0 - x) * dust * smoothstep(0.0, 0.5, vAt.y) * (1.0 - smoothstep(0.45, 1.0, vAt.y));
  gl_FragColor = vec4(uTint * a * vPower * uPower, 1.0);
  #include <colorspace_fragment>
}
`;
const POOL_VERT = `
attribute vec4 iPlace; // x, z, half width, strength
attribute vec4 iEdge; // height of the ground at the four corners
attribute float iAlign;
varying vec2 vAt; varying float vPower; varying float vGood;
void main() {
  float y = mix(mix(iEdge.x, iEdge.y, uv.x), mix(iEdge.z, iEdge.w, uv.x), uv.y);
  vAt = uv * 2.0 - 1.0; vPower = iPlace.w; vGood = iAlign;
  gl_Position = projectionMatrix * viewMatrix * vec4(iPlace.x + vAt.x * iPlace.z, y + 0.14, iPlace.y + vAt.y * iPlace.z, 1.0);
}
`;
const POOL_FRAG = `
uniform float uPower;
varying vec2 vAt; varying float vPower; varying float vGood;
void main() {
  float d = 1.0 - min(1.0, length(vAt));
  // Tallow light on the moor, warm fire in good houses
  gl_FragColor = vec4(mix(vec3(0.36, 0.22, 0.07), vec3(0.62, 0.30, 0.075), vGood) * d * d * vPower * uPower, 1.0);
  #include <colorspace_fragment>
}
`;
export const GLOW_SHADERS = { shaft: { vertex: SHAFT_VERT, fragment: SHAFT_FRAG }, pool: { vertex: POOL_VERT, fragment: POOL_FRAG } };

/** Instanced quads that add light, the less the brighter it is behind them */
function cards(name, shader, uniforms, most, sizes) {
  const g = new T.InstancedBufferGeometry(), quad = new T.PlaneGeometry(1, 1), at = {};
  g.setIndex(quad.index); g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
  for (const k in sizes) g.setAttribute(k, at[k] = new T.InstancedBufferAttribute(new Float32Array(most * sizes[k]), sizes[k]));
  g.instanceCount = 0;
  const material = new T.ShaderMaterial({ vertexShader: shader.vertex, fragmentShader: shader.fragment, uniforms, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor });
  const mesh = new T.Mesh(g, material);
  mesh.name = name; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 5;
  return { mesh, at, set count(n) { g.instanceCount = n; for (const k in at) at[k].needsUpdate = true; }, get count() { return g.instanceCount; }, dispose() { g.dispose(); quad.dispose(); material.dispose(); } };
}

export function createGlow(ctx) {
  const most = SHAFTS[ctx.quality.tier] ?? 0;
  if (!most) return {};
  const calm = reducedMotion(), { scene, camera, world } = ctx, end = { value: FAR };
  const u = { uDir: { value: new T.Vector3(0, 1, 0) }, uEnd: end, uTime: { value: 0 }, uTint: { value: new T.Color() }, uPower: { value: 0 } }, night = { uPower: { value: 0 } };
  const shafts = cards('shafts', GLOW_SHADERS.shaft, u, most, { iTop: 4, iLong: 1 }), pools = cards('homelight', GLOW_SHADERS.pool, night, POOLS, { iPlace: 4, iEdge: 4, iAlign: 1 });
  const look = new T.Vector3();
  let waitS = 0, waitP = 0;
  const ground = (x, z) => ctx.sim.terrain.heightAt(Math.round(clamp(x, 0, 512) * 1000), Math.round(clamp(z, 0, 512) * 1000)) / 1000;
  scene.add(shafts.mesh, pools.mesh);

  function plant(sim) {
    const list = pickShafts(sim.all('tree'), camera.position, u.uDir.value, most, FAR, camera.getWorldDirection(look));
    list.items.forEach((s, i) => { shafts.at.iTop.array.set([s.x, ground(s.x, s.z) + s.h, s.z, s.w], i * 4); shafts.at.iLong.array[i] = Math.min(30, (s.h + 0.5) / Math.max(0.2, u.uDir.value.y)); });
    shafts.count = list.items.length; end.value = list.end;
  }
  function spill(sim) {
    const list = nearestHomes(sim.all('building'), atHome(sim), (b) => BUILDINGS[b.type]?.group === 'home', camera.position, POOLS, POOL_FAR);
    list.forEach(({ b, people }, i) => {
      const x = b.x / 1000, z = b.z / 1000, r = Math.max(b.w, b.d) / 2000 + 4.2, k = i * 4;
      pools.at.iPlace.array.set([x, z, r, litOf(people)], k);
      pools.at.iEdge.array.set([ground(x - r, z - r), ground(x + r, z - r), ground(x - r, z + r), ground(x + r, z + r)], k);
      pools.at.iAlign.array[i] = ss(0.2, 0.7, ctx.align.at(x, z));
    });
    pools.count = list.length;
  }

  return {
    /** For tests */
    stats: { shafts, pools },
    update({ dt, time, sim }) {
      const m = world.mood, dark = m?.night ?? 0;
      u.uPower.value = (m?.shafts ?? 0) * 1.5; night.uPower.value = dark * 2.2;
      if ((shafts.mesh.visible = u.uPower.value > 0.01)) {
        u.uDir.value.copy(m.sunDir); u.uTint.value.copy(m.sunColor); u.uTime.value = calm ? 0 : time;
        if ((waitS -= dt) <= 0) { waitS = EVERY; plant(sim); }
      } else waitS = 0;
      if ((pools.mesh.visible = dark > 0.02)) { if ((waitP -= dt) <= 0) { waitP = EVERY; spill(sim); } } else waitP = 0;
    },
    rebuild() { waitS = waitP = 0; },
    dispose() { scene.remove(shafts.mesh, pools.mesh); shafts.dispose(); pools.dispose(); },
  };
}
