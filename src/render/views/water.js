// Sea and lakes: one plane at height 0, coloured by the depth below it. Land hides it by itself.
// A land may name frozen lakes, ice: [{ x, z, r }] in mm. They only look frozen; for the simulation they are water.

import * as T from 'three';
import { GRID, SIZE } from '../../sim/terrain.js';
import { landHeight } from '../nature/land.js';
import { lookOf } from '../nature/looks.js';
import { changedRect } from './landMesh.js';
import { RINGS_GLSL, SEA_GLSL, roll, seaUniforms } from '../nature/sea.js';
import { windUniforms } from '../nature/wind.js';
import { SHORE_GLSL, Shore, TOP } from '../nature/shore.js';
import { reducedMotion } from '../nature/material.js';
import { MIST_GLSL, SKY_GLSL, glsl, noiseTexture, waveTexture } from './landscapeShared.js';

/** Frozen lakes in one land */
export const LAKES = 4;

const VERT = `
varying vec3 vWorld;
void main() {
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
`;
/** Real image of the shore in the water, high quality: the mirrored ray walks over the heights of the land and takes its colour from the picture itself */
const MIRROR = `
uniform sampler2D uTops; uniform sampler2D uScene; uniform mat4 uSee;
vec4 imageAt(vec3 p, vec3 r) {
  float t = 0.5;
  float hit = 0.0;
  float last = 0.0;
  for (int i = 0; i < 14; i++) {
    if (hit < 0.5) {
      vec2 at = (p.xz + r.xz * t) / uLandSize;
      float high = textureLod(uTops, (at * ${(GRID - 1).toFixed(1)} + 0.5) / ${GRID.toFixed(1)}, 0.0).r * ${TOP.toFixed(1)};
      if (high > r.y * t + 0.05) hit = 1.0; else { last = t; t = t * 1.33 + 0.35; }
    }
  }
  if (hit < 0.5) return vec4(0.0);
  // Where between the last two steps does it begin?
  for (int i = 0; i < 4; i++) {
    float mid = (last + t) * 0.5;
    vec2 at = (p.xz + r.xz * mid) / uLandSize;
    if (textureLod(uTops, (at * ${(GRID - 1).toFixed(1)} + 0.5) / ${GRID.toFixed(1)}, 0.0).r * ${TOP.toFixed(1)} > r.y * mid + 0.05) t = mid; else last = mid;
  }
  vec4 seen = uSee * vec4(p + r * t, 1.0);
  vec2 uv = seen.xy / max(seen.w, 0.001) * 0.5 + 0.5;
  vec2 rim = min(uv, 1.0 - uv);
  float on = smoothstep(0.0, 0.08, min(rim.x, rim.y)) * step(0.0, seen.w);
  return vec4(pow(textureLod(uScene, clamp(uv, 0.0, 1.0), 1.5).rgb, vec3(2.2)), on);
}
`;
const FRAG = `
varying vec3 vWorld;
uniform sampler2D uAlignMap; uniform float uLandSize;
uniform sampler2D uHeight; uniform sampler2D uNoise; uniform sampler2D uWaves;
uniform vec3 uLightDir; uniform vec3 uLightC; uniform float uLevel;
uniform vec3 uSea[3]; uniform float uHaze; uniform float uDull; // shallow, middle, deep; morning mist 0 … 1; closed sky 0 … 1
uniform vec4 uWind; uniform float uFogNear; uniform float uFogFar;
${SKY_GLSL}
${MIST_GLSL}
${SEA_GLSL}
#ifdef DETAIL
uniform vec3 uShoreC;
${SHORE_GLSL}
${RINGS_GLSL}
uniform sampler2D uTops;
#endif
#ifdef MIRROR
${MIRROR.replace('uniform sampler2D uTops; ', '')}
#endif
#ifdef ICE
uniform vec3 uIce[${LAKES}]; // x, z, radius in metres; radius 0: none
float iceOn(vec3 lake, vec2 q, float rag) { return smoothstep(0.0, 1.2, lake.z + (rag - 0.5) * 3.0 - distance(q, lake.xy)) * step(0.5, lake.z); }
#endif
void main() {
  vec2 q = vWorld.xz;
  vec2 lp = q / uLandSize;
  float e = 1.0 - smoothstep(0.1, 0.5, texture2D(uAlignMap, lp).r);
  // Heights sit on the corners of the grid; outside of the land it is deep
  vec2 off = (abs(lp - 0.5) - 0.5) * uLandSize, out2 = max(off, 0.0);
  float beyond = max(off.x, off.y); // metres outside of the land, negative inside
  vec2 grid = (lp * ${(GRID - 1).toFixed(1)} + 0.5) / ${GRID.toFixed(1)};
  float depth = -texture2D(uHeight, grid).r + max(out2.x, out2.y) * 0.3;
  depth = max(depth, min(beyond, 9.0));
  // Two turned scales together repeat nowhere in sight
  vec2 qr = vec2(q.x * 0.8 - q.y * 0.6, q.x * 0.6 + q.y * 0.8);
  vec4 slow = (texture2D(uNoise, q * 0.0037 + uTime * 0.0004) + texture2D(uNoise, qr * 0.0113 + uTime * 0.0013) - 1.0) * 0.707 + 0.5;
  float eye = distance(cameraPosition, vWorld);
  float murk = max(e, uMurk);

  // Moving surface: it drifts with the wind. The scales fit the way of the wind, which starts again after 512 m
  vec2 drift = q - uFlow;
  vec2 drift2 = vec2(q.x * 0.8 - q.y * 0.6, q.x * 0.6 + q.y * 0.8) - 2.0 * vec2(uFlow.x * 0.8 - uFlow.y * 0.6, uFlow.x * 0.6 + uFlow.y * 0.8);
  vec4 swell = texture2D(uWaves, drift2 * ${(1 / 102.4).toFixed(8)});
  vec2 w = (texture2D(uWaves, drift * ${(19 / 512).toFixed(8)}).rg - 0.5) * (1.0 - 0.55 * smoothstep(90.0, 380.0, eye));
  w += (swell.rg - 0.5) * 0.6;
#ifdef DETAIL
  w += (texture2D(uWaves, drift2 * ${(10 / 102.4).toFixed(8)}).rg - 0.5) * 1.5 * (1.0 - smoothstep(40.0, 170.0, eye)) * (1.0 - 0.6 * e);
  if (eye < 70.0) w += (texture2D(uWaves, drift2.yx * ${(37 / 102.4).toFixed(8)}).rg - 0.5) * 1.5 * (1.0 - smoothstep(20.0, 70.0, eye)) * (1.0 - 0.7 * e);
#endif
  w *= (0.35 + 0.65 * uSurf.z) * (1.0 - 0.35 * e);
#ifdef DETAIL
  // Drops draw rings
  if (uSurf.w > 0.02 && eye < 60.0) w += (dropRing(q * 1.3, uTime) + dropRing(qr * 2.1 + 0.4, uTime)) * 0.75 * uSurf.w * (1.0 - smoothstep(25.0, 60.0, eye));
#endif
#ifdef ICE
  float ice = 0.0;
${Array.from({ length: LAKES }, (_, i) => `  ice = max(ice, iceOn(uIce[${i}], q, slow.g));`).join('\n')}
  ice *= 1.0 - e; // it thaws in the rain
  // Smooth, with a few dents
  w *= 1.0 - 0.94 * ice;
#endif
  vec3 N = normalize(vec3(-w.x * 0.36, 1.0, -w.y * 0.36));
  vec3 V = (cameraPosition - vWorld) / eye;

  // The way of the light through the water: clear over the sand, turquoise, then deep blue; evil: brown with peat, burnt land: grey
  float way = max(depth, 0.0) / max(V.y, 0.42);
  float d1 = smoothstep(0.2, 3.0, depth);
  float d2 = smoothstep(2.2, 9.0, depth);
  vec3 good = mix(mix(uSea[0], uSea[1], d1), uSea[2], d2);
  good = mix(good, mix(${glsl('#77705c')}, ${glsl('#3f413b')}, d1), 0.92 * uMurk);
  good = mix(good, vec3(dot(good, vec3(0.3, 0.6, 0.1))) * vec3(0.82, 1.02, 1.0), 0.5 * uDull);
  vec3 evil = mix(mix(${glsl('#6e5733')}, ${glsl('#46361f')}, d1), ${glsl('#2a2319')}, d2);
  vec3 body = mix(good, evil, e) * (0.86 + 0.28 * slow.r) * uLevel;
  // Light falls through the side of a wave that is turned to it
  body *= 0.92 + 0.6 * dot(N.xz, uLightDir.xz);
  float thick = 1.0 - exp(-way * mix(0.33, 1.5, murk));
  thick = max(thick, smoothstep(4.0, 7.5, depth));
  // No ground lies outside of the land: where the sea is shallow at its rim, the water closes before the ground ends
  thick = max(thick, smoothstep(-40.0, 0.0, beyond));

#ifdef ICE
  // Milky plates, darker where it is clear; two nets of white cracks; snow from the shore in drifts
  vec4 near = texture2D(uNoise, q * 0.047);
  float cloudy = texture2D(uNoise, qr * 0.021).r;
  float line = 1.0 - smoothstep(0.0, 0.05, near.b);
  float hair = (1.0 - smoothstep(0.0, 0.035, texture2D(uNoise, qr * 0.113).b)) * smoothstep(0.42, 0.62, cloudy);
  float snow = max(1.0 - smoothstep(0.25, 1.1, depth + (near.r - 0.5) * 1.6), smoothstep(0.6, 0.72, slow.r * 0.55 + near.a * 0.45) * 0.85);
  vec3 plate = mix(${glsl('#8fc3d6')}, ${glsl('#d3e9f0')}, smoothstep(0.35, 0.65, cloudy));
  plate = mix(plate, ${glsl('#f3fbff')}, max(line * 0.8, hair * 0.45));
  plate = mix(plate, ${glsl('#f7f9fb')}, snow);
  body = mix(body, plate * (0.92 + 0.12 * near.a) * uLevel, ice);
  thick = max(thick, ice);
#endif

  // Mirror of the sky, and of the shore below it
  vec3 R = reflect(-V, N);
  R.y = abs(R.y) * 0.8 + 0.09 * (1.0 - smoothstep(120.0, 400.0, eye)); // the pale horizon in a wave would be a scrap of light
  float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.4);
#ifdef ICE
  fres *= 1.0 - ice * (0.35 + 0.6 * snow);
#endif
  fres *= 0.88 - 0.3 * uMurk;
  vec3 mirror = mix(skyBase(normalize(R)), uLo * vec3(0.72, 0.68, 0.6), 0.65 * uMurk);
  vec3 horizon = skyBase(normalize(vec3(-V.x, 0.0, -V.z)));
#ifdef DETAIL
  // Only the large waves bend the outline of the shore, or it would fall to pieces
  vec3 R2 = reflect(-V, normalize(vec3(-w.x * 0.16, 1.0, -w.y * 0.16)));
  float shore = shoreAt(lp, vec3(R2.x, sqrt(R2.y * R2.y + 0.004), R2.z)) * (1.0 - smoothstep(0.0, 6.0, max(out2.x, out2.y))) * (1.0 - smoothstep(180.0, 420.0, eye));
  vec3 bank = mix(uShoreC, ${glsl('#2c2a22')}, e) * uLevel;
#ifdef MIRROR
  if (shore > 0.01 && eye < 220.0) { vec4 image = imageAt(vWorld, normalize(vec3(R2.x, max(R2.y, 0.02), R2.z))); bank = mix(bank, image.rgb, image.a * (1.0 - smoothstep(140.0, 220.0, eye))); }
#endif
  mirror = mix(mirror, bank, shore * 0.65);
#endif

  // Foam: breakers roll in, at the edge it runs up and down (the beach goes on with it, terrain.js), and rocks have surf
  float own = seaOwn(q);
  vec4 bits = texture2D(uNoise, q * 0.083 - uFlow * 0.03125);
  float rag = slow.g * 0.4 + bits.r * 0.6;
  float lace = 1.0 - smoothstep(0.02, 0.34, bits.b);
  float reach = seaReach(own);
  float edge = 1.0 - smoothstep(0.0, 0.16 + 0.9 * reach, depth + (rag - 0.5) * 0.3);
  float turn = fract(depth * 0.62 + uSurf.x + own + slow.r * 0.5);
  float crest = smoothstep(0.0, 0.08, turn) * (1.0 - smoothstep(0.08, 0.5, turn)) * (1.0 - smoothstep(0.5, 2.4, depth)) * smoothstep(0.36, 0.6, rag);
#ifdef DETAIL
  vec4 tops = texture2D(uTops, grid);
  float open = 0.3 + 0.7 * tops.b;
  // Towards the dry sand it ends softly, the beach carries it on
  edge *= 0.15 + 0.85 * smoothstep(0.0, 0.16, depth + (bits.a - 0.5) * 0.12);
  float surf = tops.g * (1.0 - smoothstep(4.0, 9.0, depth)) * (0.45 + 0.75 * smoothstep(0.02, 0.22, reach));
#else
  float open = 0.9;
  lace = max(lace, 0.8); // the beach shows no foam here, so the edge has to
  float surf = 0.0;
#endif
  float foam = edge * (0.3 + 0.7 * lace) * (0.5 + 0.5 * open) + crest * (0.35 + 0.65 * lace) * open * min(uSurf.z, 1.4) * 0.9;
  foam += surf * smoothstep(0.34, 0.6, rag) * (0.35 + 0.65 * lace);
  // Fine waves tear it; white caps in a storm
  float torn = smoothstep(-0.22, 0.2, w.x + w.y);
  foam *= 0.7 + 0.4 * torn;
  float storm = smoothstep(1.15, 1.7, uSurf.z);
  if (storm > 0.01) {
    // Crests lie across the wind, long and thin; two readings, so that a turning wind moves nothing
    vec2 longX = vec2(${(13 / 512).toFixed(8)}, ${(89 / 512).toFixed(8)});
    float cap = mix(texture2D(uWaves, drift * longX).b, texture2D(uWaves, drift * longX.yx).b, smoothstep(0.3, 0.7, uWind.x * uWind.x));
    cap = smoothstep(0.57, 0.86, cap + (slow.b - 0.5) * 0.25 + (w.x + w.y) * 0.16);
    foam += storm * cap * (0.3 + 0.7 * bits.r) * 0.9 * open * (1.0 - smoothstep(70.0, 300.0, eye));
  }
  foam = clamp(foam * mix(1.0, 0.5, e), 0.0, 1.0);
#ifdef ICE
  foam *= 1.0 - ice;
#endif

  // What is seen: the ground through the water, the water, the mirror on it
  float clear = smoothstep(0.0, 0.1, depth);
  float under = thick * (1.0 - fres);
  fres *= clear;
  float alpha = under + fres;
  vec3 col = (body * under + mirror * fres) / max(alpha, 0.001);

  // Glitter of the sun, evil: silver, faint under clouds
  vec3 H = normalize(V + uLightDir);
  float nh = clamp(dot(N, H), 0.0, 1.0);
  float glint = pow(nh, 420.0) * 1.6 + pow(nh, 60.0) * mix(0.1, 0.2, e);
#ifdef DETAIL
  glint += pow(nh, 110.0) * smoothstep(0.62, 0.8, texture2D(uNoise, q * 0.31 + uTime * vec2(0.031, -0.023)).a * (1.0 - 0.4 * smoothstep(60.0, 220.0, eye))) * mix(1.4, 2.0, e);
#endif
#ifdef DETAIL
  // The way of the moon: broken silver from the far shore to the eye
  if (uNight > 0.01) {
    float line = max(dot(normalize(-V.xz), normalize(uLightDir.xz)), 0.0);
    glint += uNight * pow(line, 34.0) * smoothstep(0.5, 0.66, texture2D(uNoise, vec2(q.x * 0.8 - q.y * 0.6, q.x * 0.6 + q.y * 0.8) * 0.17 + uTime * vec2(0.013, 0.021)).a + N.x * 0.5) * (1.0 - smoothstep(0.35, 0.8, V.y)) * mix(1.5, 0.35, e);
  }
#endif
#ifdef ICE
  glint *= 1.0 - ice * (0.4 + 0.55 * snow);
#endif
  glint *= (1.0 - 0.65 * e * (1.0 - uNight)) * clear;
  col += mix(uLightC, vec3(0.92, 0.9, 0.86) * max(uLightC.b, 0.0), e) * glint;
  alpha = max(alpha, min(glint, 1.0));

  col = mix(col, mix(${glsl('#f4f8f2')}, ${glsl('#b0a48c')}, murk) * uLevel, foam * mix(0.92, 0.75, murk));
  alpha = max(alpha, foam * 0.92);

  // Mist lies over an evil sea and steam over a burnt one; far away everything melts into the horizon
  float fog = smoothstep(uFogNear, uFogFar, eye);
  float veil = max(murk, uHaze);
  if (veil > 0.01) {
    // Pale mist on dark water: its rims have to be wide, and it must never reach a limit at once, or the gaps look like oil
    float bank = (0.12 + (0.85 + 0.9 * e) * mistOf(q * (1.0 + 0.8 * e), uTime, 0.4 - 0.18 * e, 0.68 + 0.14 * e)) * veil * smoothstep(8.0, 110.0, eye) * (1.0 - 0.5 * smoothstep(100.0, 230.0, eye)); // thinner from high above, or no shore is found
    // Seen from high up the banks repeat like the spots of a cloth: there a calm sea of lead lies under a few wide and soft veils, drawn out by the wind
    float high = smoothstep(16.0, 60.0, cameraPosition.y);
    if (high > 0.0) {
      vec2 far = vec2(q.x * 0.94 - q.y * 0.34, q.x * 0.34 + q.y * 0.94);
      float veils = smoothstep(0.52, 0.86, texture2D(uNoise, far * vec2(0.0009, 0.0021) - uTime * 0.0006).r * 0.6 + texture2D(uNoise, far.yx * vec2(0.0031, 0.0013) + 0.37).a * 0.4);
      bank = mix(bank, (0.10 + 0.42 * veils) * veil, high);
    }
    fog = max(fog, 0.85 * (1.0 - exp(-1.35 * bank)));
  }
  col = mix(col, horizon, fog);
  alpha = max(alpha, fog);
#ifdef ICE
  alpha = max(alpha, ice);
#endif
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`;
export const WATER_SHADERS = { vertex: VERT, fragment: FRAG };

/** Heights in metres as half floats: linear filtering works on every WebGL2 device. Only the points of the rectangle. */
export function fillHeights(heights, out, { i0, j0, i1, j1 } = { i0: 0, j0: 0, i1: GRID - 1, j1: GRID - 1 }) {
  for (let j = j0; j <= j1; j++) for (let k = j * GRID + i0; k <= j * GRID + i1; k++) out[k] = T.DataUtils.toHalfFloat(heights[k] / 1000);
}

export function createWater(ctx) {
  const c = SIZE / 2000, calm = reducedMotion(), shore = ctx.quality.detail ? new Shore(ctx) : null, mirror = ctx.quality.tier === 'high', data = new Uint16Array(GRID * GRID), { quality, world } = ctx;
  const height = new T.DataTexture(data, GRID, GRID, T.RedFormat, T.HalfFloatType);
  landHeight.value = height;
  height.magFilter = height.minFilter = T.LinearFilter;
  const look = lookOf(ctx.sim.def), u = {
    ...ctx.align.uniforms, ...world.skyUniforms, uHeight: { value: height }, uNoise: { value: noiseTexture() }, uWaves: { value: waveTexture() },
    uLightDir: { value: world.mood.sunDir }, uLightC: { value: new T.Color() }, uLevel: { value: 1 }, uFogNear: { value: 250 }, uFogFar: { value: 1000 },
    uSea: { value: look.sea }, uHaze: { value: 0 }, uDull: { value: 0 }, uShoreC: { value: new T.Color() }, ...seaUniforms, uWind: windUniforms.uWind, ...shore?.uniforms,
    uScene: { value: null }, uSee: { value: new T.Matrix4() },
    uIce: { value: Array.from({ length: LAKES }, () => new T.Vector3()) },
  };
  const material = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, defines: { ...(quality.detail && { DETAIL: '' }), ...(mirror && { MIRROR: '' }) }, transparent: true, fog: false, toneMapped: false });
  const sea = new T.Mesh(new T.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2).translate(c, 0, c), material);
  sea.renderOrder = -1; // before smoke, sparks and everything else transparent
  ctx.scene.add(sea);
  /** What stands around the water, for views/waterside.js */
  world.shore = shore;
  if (mirror) {
    // Everything solid is in the picture already when the water is drawn: keep a copy for the mirror
    const size = new T.Vector2(); let copy = null;
    sea.onBeforeRender = (renderer, _, camera) => {
      const { finish } = world;
      if (renderer.getRenderTarget() !== (finish?.main ?? null)) return;
      renderer.getDrawingBufferSize(size);
      if (!copy || copy.image.width !== size.x || copy.image.height !== size.y) { copy?.dispose(); copy = u.uScene.value = new T.FramebufferTexture(size.x, size.y); copy.minFilter = T.LinearMipmapLinearFilter; copy.magFilter = T.LinearFilter; copy.generateMipmaps = true; }
      if (finish?.main) finish.soFar(() => renderer.copyFramebufferToTexture(copy)); else renderer.copyFramebufferToTexture(copy);
      u.uSee.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    };
    sea.addEventListener('dispose', () => copy?.dispose());
  }
  const seen = new Int32Array(GRID * GRID).fill(-0x7fffffff);
  let version = -1, land = null;
  /** Another land: which lakes are frozen? Without any, the shader does not even ask. */
  function freeze(def) {
    land = def;
    const { sea: tones, meadow, stone, murk } = lookOf(def);
    u.uSea.value = tones; u.uMurk.value = murk; u.uShoreC.value.copy(meadow[0]).lerp(stone[0], 0.25).multiplyScalar(0.75);
    const lakes = (def.ice ?? []).slice(0, LAKES), on = lakes.length > 0;
    u.uIce.value.forEach((v, i) => { const l = lakes[i]; if (l) v.set(l.x / 1000, l.z / 1000, l.r / 1000); else v.set(0, 0, 0); });
    if (on === 'ICE' in material.defines) return;
    if (on) material.defines.ICE = ''; else delete material.defines.ICE;
    material.needsUpdate = true;
  }
  return {
    update({ dt = 0 } = {}) {
      const { terrain } = ctx.sim, { mood } = world, { fog } = ctx.scene;
      if (ctx.sim.def !== land) freeze(ctx.sim.def);
      if (terrain.version !== version) {
        version = terrain.version;
        const rect = changedRect(terrain.heights, seen);
        if (rect) { fillHeights(terrain.heights, data, rect); height.needsUpdate = true; } // the whole texture is small (130 kB)
      }
      roll(world.weather?.wind, dt, { evil: 1 - T.MathUtils.smoothstep(mood.align, 0.1, 0.5), rain: mood.rain, calm });
      shore?.update(dt);
      u.uHaze.value = mood.haze ?? 0; u.uDull.value = world.weather?.deck ?? 0;
      u.uLevel.value = 1 - 0.57 * mood.night;
      u.uLightC.value.copy(mood.sunColor).multiplyScalar(mood.glint);
      u.uFogNear.value = fog.near; u.uFogFar.value = fog.far;
    },
    rebuild() { version = -1; land = null; shore?.again(); },
    dispose() { ctx.scene.remove(sea); shore?.dispose(); sea.dispatchEvent({ type: 'dispose' }); sea.geometry.dispose(); material.dispose(); height.dispose(); if (landHeight.value === height) landHeight.value = null; },
  };
}
