// Sky dome, sun or moon light with shadows, fog. Everything follows the time of day and the alignment where the camera looks.

import * as T from 'three';
import { clamp, lerp, ss } from '../kit/random.js';
import { DAY } from '../../sim/fixed.js';
import { createMood, followShift, skyMood } from '../dayTime.js';
import { dayTick } from '../../sim/readings.js';
import { lookOf } from '../nature/looks.js';
import { coverUniforms } from '../nature/cover.js';
import { reducedMotion } from '../nature/material.js';
import { flashesOn } from '../flashes.js';
import { createRain } from './rain.js';
import { createWeatherLook } from './weatherLook.js';
import { SKY_GLSL, noiseTexture, skyUniforms } from './landscapeShared.js';

const DOME_VERT = `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = vec4(p.xy, p.w * 0.999999, p.w); // behind everything
}
`;
const DOME_FRAG = `
varying vec3 vDir;
uniform sampler2D uNoise;
uniform vec3 uCloud; uniform vec3 uShade;
uniform float uDeck; uniform float uBolt; uniform vec2 uDrift; uniform float uBow; uniform float uPour; uniform float uVeil; // rainbow, rain far away, fog
${SKY_GLSL}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 moonAt(vec3 d, vec3 dir, float k) {
  float s = clamp(dot(d, dir), 0.0, 1.0);
  float disc = smoothstep(0.99925, 0.99945, s);
  float spots = texture2D(uNoise, (d.xz - dir.xz) * 6.0).r;
  return uMoonC * k * (disc * (0.75 + 0.35 * spots) + pow(s, 900.0) * 0.35 + pow(s, 60.0) * 0.12);
}
void main() {
  vec3 d = normalize(vDir);
  vec3 col = skyBase(d);
  float up = max(d.y, 0.0);
  float above = smoothstep(-0.004, 0.004, d.y);

  // Thin clouds on a plane above; evil: a low heavy deck
  vec2 q = d.xz / (up + 0.14);
  vec2 wind = vec2(uTime * 0.0021, uTime * 0.0008) - uDrift;
  float shut = max(uEvil, uDeck); // evil or bad weather
  float stretch = 0.16;
  float n = texture2D(uNoise, q * stretch + wind).r;
#ifdef DETAIL
  float m = texture2D(uNoise, vec2(q.x * 0.8 - q.y * 0.6, q.x * 0.6 + q.y * 0.8) * stretch * 2.7 - wind * 1.7).g;
  vec2 toSun = normalize(uSunDir.xz + vec2(0.001)) * 0.02;
  float lit = clamp(0.62 + (n - texture2D(uNoise, q * stretch + wind + toSun).r) * 4.0, 0.0, 1.0);
#else
  float m = 0.5;
  float lit = 0.62;
#endif
  float cover = smoothstep(0.5 - 0.3 * uDeck, 0.78 - 0.24 * uDeck, n * 0.72 + m * 0.34) * smoothstep(0.03, 0.24, d.y) * 0.85;

  float stars = uNight * (1.0 - shut) * smoothstep(0.02, 0.3, d.y);
  if (stars > 0.01) {
    // The bright band across the sky
    float band = dot(d, vec3(0.62, 0.35, -0.70));
    col += vec3(0.10, 0.11, 0.17) * stars * exp(-band * band * 22.0) * smoothstep(0.35, 0.75, n * 0.6 + m * 0.4);
    vec2 g = d.xz / (1.0 + up) * 90.0;
    vec2 c = floor(g);
    float h = hash(c);
    vec2 o = g - c - 0.25 - 0.5 * vec2(hash(c + 17.0), hash(c + 41.0));
    float twinkle = 0.8 + 0.2 * sin(uTime * 1.3 + h * 400.0);
    col += vec3(0.85, 0.92, 1.0) * stars * twinkle * step(0.84 - 0.12 * exp(-band * band * 22.0), h) * (1.0 - smoothstep(0.03, 0.05 + 0.15 * hash(c + 5.0), length(o))) * (0.6 + 0.8 * hash(c + 5.0));
  }

  // Sun by day, moon by night
  float s = clamp(dot(d, uSunDir), 0.0, 1.0);
  col += above * uHalo * smoothstep(0.9993, 0.9996, s) * 3.0 * (1.0 - shut);
  col += above * moonAt(d, uMoonDir, uNight);

  col = mix(col, mix(uShade, uCloud, lit) + uHalo * pow(s, 8.0) * 0.25, cover);
  // Overcast: heavy at every hour; at night it is thinner in places and the moon glimmers through
  float deck = smoothstep(0.3, 0.7, n * 0.6 + m * 0.4 * smoothstep(0.02, 0.3, up) + 0.2 * (1.0 - smoothstep(0.02, 0.3, up)));
  float thin = uNight * (1.0 - smoothstep(0.38, 0.56, n));
  // Layers: dark bellies with torn edges under a paler deck, streaks near the horizon
  float belly = smoothstep(0.44, 0.62, m * 0.55 + n * 0.45) * smoothstep(0.03, 0.2, up), streak = texture2D(uNoise, vec2(atan(d.z, d.x) * 0.9 + uTime * 0.0006, up * 5.0)).r;
  vec3 heavy = mix(uShade, uCloud, deck) * (1.0 - 0.42 * belly) * (0.88 + 0.24 * smoothstep(0.35, 0.65, streak) * (1.0 - smoothstep(0.1, 0.35, up)));
  float glimmer = clamp(dot(d, uMoonDir), 0.0, 1.0);
  heavy += uMoonC * uNight * (pow(glimmer, 40.0) * 0.16 + pow(glimmer, 400.0) * 0.2) * (0.5 + deck);
  col = mix(col, heavy, max(uEvil, smoothstep(0.45, 0.95, uDeck)) * smoothstep(0.0, 0.18, d.y) * (0.95 - 0.7 * thin));
  col += (uCloud * 0.5 + 0.12) * uBolt * (0.4 + 0.6 * deck);
  // Fog has no upper edge: hills that vanish in it must not stand before a clear sky
  col = mix(col, uLo, uVeil * (1.0 - 0.75 * smoothstep(0.12, 0.7, d.y)));
  // Curtains of rain hang from the far clouds, slanted by the wind
  if (uPour > 0.01) {
    float side = atan(d.z, d.x) + up * 0.5;
    float hang = smoothstep(0.54, 0.74, texture2D(uNoise, vec2(side * 0.47 + uTime * 0.0009, 0.37)).r * 0.75 + texture2D(uNoise, vec2(side * 2.2, up * 0.4 - uTime * 0.01)).a * 0.25);
    col *= 1.0 - 0.34 * hang * uPour * smoothstep(-0.01, 0.02, d.y) * (1.0 - smoothstep(0.08, 0.34, up));
  }
  // A rainbow opposite to the sun
  if (uBow > 0.01) {
    vec3 against = normalize(vec3(-uSunDir.x, -0.32, -uSunDir.z));
    float ring = (acos(clamp(dot(d, against), -1.0, 1.0)) - 0.70) * 22.0;
    vec3 hue = clamp(vec3(1.0) - abs(vec3(ring) - vec3(0.72, 0.42, 0.14)) * 3.0, 0.0, 1.0);
    float second = (acos(clamp(dot(d, against), -1.0, 1.0)) - 0.89) * 15.0;
    hue += clamp(vec3(1.0) - abs(vec3(second) - vec3(0.14, 0.42, 0.72)) * 3.0, 0.0, 1.0) * 0.25;
    hue += vec3(0.10) * (1.0 - smoothstep(-6.0, 0.0, ring)) * smoothstep(-9.0, -5.0, ring);
    col += hue * vec3(0.26, 0.20, 0.24) * uBow * smoothstep(-0.02, 0.06, d.y);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

/** Colours of the morning; light of the open sky in the long shadows */
const ROSE = { lo: new T.Color('#ffd2a6'), mid: new T.Color('#eebfc0'), cloud: new T.Color('#ffd6c8'), light: new T.Color('#ffb27e') }, AMBER = new T.Color('#ff8f35'), COOL = new T.Color('#9fb4e8');
/** Along the horizon below the sun: morning, evening, and the pale strip under the clouds of the moor */
const GLOW = { early: new T.Color('#ffab92'), late: new T.Color('#ff8038'), moor: new T.Color('#c2b386') };
export const SKY_SHADERS = { vertex: DOME_VERT, fragment: DOME_FRAG };

/** Evening of the good ending (ending/) */
const EVE = { sun: new T.Color('#ffd9a6'), shade: new T.Color('#8aa9e0'), ground: new T.Color('#8f8a90'), hi: new T.Color('#4f79b8'), mid: new T.Color('#a5bfe2'), lo: new T.Color('#f6d5b8'), cloud: new T.Color('#f3dfe0') };

export function createSky(ctx) {
  const { scene, camera, quality, world } = ctx;
  const mood = createMood(), weather = createWeatherLook(), quiet = reducedMotion();
  /** What the weather does to the picture, see weatherLook.js */
  world.weather = weather.state;
  /** For other views; the objects stay the same, their values change every frame. sunDir points to the light (sun or moon), glint 0 … 1 is its strength, rain 0 … 1, haze: morning mist 0 … 1, shafts: light seen in the air 0 … 1, dew: mist in the valleys of a good morning 0 … 1. */
  const shared = world.mood = { cloud: mood.cloud, cloudShade: mood.shade, night: 0, align: 1, sunDir: new T.Vector3(0, 1, 0), sunColor: new T.Color('#fff'), glint: 1, rain: 0, haze: 0, shafts: 0, dew: 0 };
  world.daylight = 1;
  const u = world.skyUniforms = skyUniforms();
  scene.background = null;
  const fog = scene.fog = new T.Fog('#f3dcb4', 260, 1000);

  const mat = new T.ShaderMaterial({
    vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, side: T.BackSide, depthWrite: false, fog: false, toneMapped: false, defines: quality.detail ? { DETAIL: '' } : {},
    uniforms: { ...u, uNoise: { value: noiseTexture() }, uCloud: { value: mood.cloud }, uShade: { value: mood.shade }, uDeck: { value: 0 }, uBolt: { value: 0 }, uBow: { value: 0 }, uPour: { value: 0 }, uVeil: { value: 0 }, uDrift: { value: new T.Vector2() } },
  });
  const dome = new T.Mesh(new T.SphereGeometry(100, 24, 16), mat);
  dome.frustumCulled = false;
  dome.renderOrder = 1000; // after everything solid: only free pixels cost something
  scene.add(dome);

  const rain = createRain(ctx, u, quality.detail && !quiet);

  const sun = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#fff', '#888', 1.5);
  sun.castShadow = quality.shadows;
  sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
  scene.add(sun, sun.target, hemi);
  /** For the finish of the picture (finish.js) */
  world.lamps = { sun, hemi };

  const dir = new T.Vector3(), target = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), UP = new T.Vector3(0, 1, 0), white = new T.Color(), strip = new T.Color();
  let first = true, shift = 0;

  /** The place on the ground the camera looks at. @returns {number} its distance */
  const look = () => {
    camera.getWorldDirection(dir);
    const from = camera.position, { terrain } = ctx.sim, mm = (v) => Math.round(clamp(v, 0, 512) * 1000);
    let h = 0, d = 100;
    for (let i = 0; i < 3; i++) {
      d = clamp((from.y - h) / Math.max(0.05, -dir.y), 5, 500);
      target.copy(dir).multiplyScalar(d).add(from);
      h = Math.max(0, terrain.heightAt(mm(target.x), mm(target.z)) / 1000);
    }
    target.y = h;
    return d;
  };

  /** Shadow frustum around the target, in steps, moved by whole texels so that edges do not swim. */
  const placeLight = (d) => {
    const R = 28 * 1.3 ** Math.ceil(Math.log(clamp((d * 1.05) / 28, 1, 9)) / Math.log(1.3)), L = R * 1.7 + 60, texel = (2 * R) / quality.shadowMapSize, cam = sun.shadow.camera;
    Z.copy(mood.lightDir); X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X);
    const x = Math.round(target.dot(X) / texel) * texel, y = Math.round(target.dot(Y) / texel) * texel, z = target.dot(Z);
    sun.target.position.set(0, 0, 0).addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z);
    sun.position.copy(sun.target.position).addScaledVector(Z, L);
    if (cam.right !== R) {
      cam.left = cam.bottom = -R; cam.right = cam.top = R; cam.near = 1; cam.far = 2 * L;
      cam.updateProjectionMatrix();
      sun.shadow.normalBias = texel * 1.4;
      sun.shadow.bias = -texel / (2 * L);
    }
  };

  return {
    update({ dt, time, sim }) {
      const turned = (((dayTick(sim) - sim.tick) % DAY) + DAY) % DAY, { staged } = world;
      if (staged !== scene.userData.staged) { scene.userData.staged = staged; first = true; weather.again(); }
      shift = first ? turned : followShift(shift, turned, dt);
      const d = look(), goal = ctx.align.at(target.x, target.z);
      shared.align = first ? goal : shared.align + (goal - shared.align) * (1 - Math.exp(-dt * 2.5)) /* about a second */;
      first = false;
      skyMood(staged ? staged.phase * DAY : sim.tick + shift, shared.align, mood);
      if (staged?.lift && mood.lightDir.y < staged.lift) { mood.lightDir.y = staged.lift; mood.lightDir.normalize(); } // over the mountains, so that the long table lies in the sun
      const now = weather.state;
      weather.update(staged?.weather ?? sim.weather, dt);
      // Air of the land; bad weather and night are the same everywhere
      const { air } = lookOf(sim.def), clear = (1 - mood.evil) * (1 - mood.night) * (1 - Math.max(now.deck, now.veil)), low = mood.gold * clear, early = clear * (1 - ss(0.03, 0.14, mood.phase));
      if (air) { const k = air.share * clear; mood.lo.lerp(air.tint, k); mood.mid.lerp(air.tint, k * 0.35); mood.cloud.lerp(air.tint, k * 0.4); mood.light.multiply(white.setRGB(1, 1, 1).lerp(air.light, clear)); }
      // A low sun: rosy and hazy in the morning, deep gold in the evening; shadows a little deeper, so that the light tells
      if (early) { mood.mid.lerp(ROSE.mid, early * 0.7); mood.lo.lerp(ROSE.lo, early * 0.6); mood.cloud.lerp(ROSE.cloud, early * 0.5); }
      mood.light.lerp(early > 0.01 ? ROSE.light : AMBER, low * 0.55); mood.hemiI *= 1 - 0.3 * low; mood.sky.lerp(COOL, low * 0.8);
      weather.tint(mood);
      shared.haze = Math.max(air ? air.morning * clear * (1 - ss(0.12, 0.34, mood.phase)) : 0, early * 0.85, low * 0.2);
      shared.dew = early;
      shared.shafts = low * mood.sunUp * (staged?.gold ?? 1);
      shared.night = mood.night;
      world.daylight = 1 - mood.night;
      shared.sunDir.copy(mood.lightDir);
      shared.sunColor.copy(mood.light);
      shared.glint = mood.strength * lerp(1, 0.25, now.deck);
      shared.rain = mood.rain;

      sun.color.copy(mood.light); sun.intensity = mood.lightI; sun.shadow.intensity = lerp(1, 0.5, Math.max(mood.evil, now.deck) * (1 - mood.night)); // soft under clouds
     
      if (staged) { // of the ending: brighter, or a cool sky over warm light, so that skin, cloth and stone part
        if (staged.cool) { const k = staged.cool; sun.color.lerp(EVE.sun, 0.8 * k); mood.sky.lerp(EVE.shade, 0.8 * k); mood.ground.lerp(EVE.ground, 0.5 * k); mood.hemiI *= 1 + 0.25 * k; mood.mid.lerp(EVE.mid, 0.6 * k); mood.hi.lerp(EVE.hi, 0.55 * k); mood.lo.lerp(EVE.lo, 0.35 * k); mood.cloud.lerp(EVE.cloud, 0.5 * k); }
        sun.intensity *= staged.sun; mood.hemiI *= staged.sky;
      }
      hemi.color.copy(mood.sky); hemi.groundColor.copy(mood.ground); hemi.intensity = mood.hemiI;
      placeLight(d);

      fog.color.copy(mood.lo);
      fog.near = (250 + d) * lerp(1, 0.3, mood.evil) * lerp(1, air?.near ?? 1, clear) * lerp(1, 0.55, shared.haze) * lerp(1, 0.02, now.veil);
      fog.far = (1000 + d * 1.5) * lerp(1, 0.48, mood.evil) * lerp(1, air?.far ?? 1, clear) * lerp(1, 0.65, shared.haze) * lerp(1, 0.1 + 0.14 * mood.evil, now.veil);

      u.uLo.value.copy(mood.lo); u.uMid.value.copy(mood.mid); u.uHi.value.copy(mood.hi);
      u.uHalo.value.copy(mood.light).multiplyScalar(mood.sunUp * lerp(1, 0.08, mood.evil) * (1 + 0.8 * low));
      const dusk = mood.gold * mood.evil * (1 - mood.night) * (1 - now.veil * 0.6);
      strip.copy(GLOW.late).lerp(GLOW.early, early).lerp(GLOW.moor, mood.evil); u.uGlow.value.set(strip.r, strip.g, strip.b, 0.9 * low + 0.75 * dusk);
      u.uSunDir.value.copy(mood.sunDir); u.uMoonDir.value.copy(mood.moonDir);
      u.uNight.value = mood.night; u.uEvil.value = mood.evil; u.uTime.value = time;
      mat.uniforms.uDeck.value = now.deck; mat.uniforms.uBolt.value = now.bolt; mat.uniforms.uVeil.value = ss(0.5, 0.95, now.veil); mat.uniforms.uBow.value = now.bow * clear * mood.sunUp; mat.uniforms.uPour.value = quality.detail ? Math.max(now.rain, now.deck * 0.45) * (1 - now.snow) * (1 - 0.5 * mood.night) * 0.7 : 0; coverUniforms.uCover.value = now.white * 0.9; mat.uniforms.uDrift.value.set(now.drift.x, now.drift.z).multiplyScalar(0.0004);
      rain.update(mood, dir, now, dt);
    },
    /** Far lightning lights the clouds; unless the player has switched flashes off. */
    event(e) { if (e.type === 'lightning' && flashesOn()) weather.flash(); },
    rebuild() { first = true; weather.again(); },
    dispose() { rain.dispose(); scene.remove(dome, sun, sun.target, hemi); dome.geometry.dispose(); mat.dispose(); sun.dispose(); hemi.dispose(); },
  };
}
