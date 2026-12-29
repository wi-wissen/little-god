// The meadow, once for the ground (views/terrain.js, per pixel) and once for the grass on it (material.js, per tuft). Both take their colour,
// the bare paths and the wet places from here, so no edge shows where the grass ends. Uniforms are shared, too: terrain.js writes them.

import { Color, Vector2, Vector3, Vector4 } from 'three';
import { FREE_GLSL, noiseTexture } from '../views/landscapeShared.js';
import { LAYERS } from './land.js';

const none = () => ({ value: /** @type {any} */ (null) }), pair = () => ({ value: [new Color('#55692f'), new Color('#869c44')] });
export const meadowUniforms = {
  uNoise: { value: noiseTexture() }, uMeadow: pair(), uJoy: pair(), uGreen: pair(), uMoor: { value: ['#4b4629', '#66573a', '#58453f', '#474827'].map((c) => new Color(c)) }, uPatch: { value: new Vector4() }, uHerbs: { value: new Vector4() }, uGreens: { value: new Vector4() },
  uSwell: { value: 0 }, uSandAt: { value: [new Vector3(), new Vector3(), new Vector3()] }, uWeather: { value: new Vector3() }, uDrift: { value: new Vector2() },
};
/** What only the grass has to be told: the ground has these from their owners. uSky: colour of the horizon in what is wet */
export const swardUniforms = { ...meadowUniforms, uAlignMap: none(), uLandSize: { value: 512 }, uMask: none(), uSlope: none(), uLandWay: none(), uSky: { value: new Color(0, 0, 0) } };

const TONE_GLSL = `
uniform sampler2D uNoise;
// Two tones, dry and lush places
float toneOf(vec4 big, vec4 wide, vec4 fine) { return smoothstep(0.32, 0.66, big.r * 0.55 + wide.r * 0.45 + (fine.a - 0.5) * 0.12); }
`;

// Both the meadow and the earth of fields sample these patches at the same world position.
// The grass uses toneOf in its vertex shader, without the fragment derivatives of freeTexture.
export const MEADOW_PATTERN_GLSL = `
${TONE_GLSL}
${FREE_GLSL}
const mat2 LAND_ROT = mat2(0.8, 0.6, -0.6, 0.8);
float lawnShade(vec4 wide) { return mix(0.84, 1.14, smoothstep(0.3, 0.7, wide.b)); }
`;

// lq is the world position in metres. Only the palette changes at a field boundary.
export const SAMPLE_MEADOW_GLSL = `
vec2 lr = LAND_ROT * lq;
float eye = length(vViewPosition);
float near = 1.0 - smoothstep(110.0, 270.0, eye);
float afar = smoothstep(110.0, 230.0, eye);
vec4 big = texture2D(uNoise, lq * 0.0031 + 0.13);
// The choice between the copies must change slowly and evenly, or the ground looks like creased cloth
vec4 mid = freeTexture(uNoise, lr * 0.029, textureLod(uNoise, lq * 0.0021 + 0.37, 4.0).r * 0.6);
// Fine patterns fade out before their repetition could show as rows
#ifdef LAND_DETAIL
vec4 fine = vec4(0.5);
if (near > 0.002) fine = mix(fine, freeTexture(uNoise, lq * 0.21, mid.g), near);
#else
vec4 fine = mid.gbar;
#endif
vec4 wide = mix(mid, texture2D(uNoise, lr * 0.0093 + 0.51), afar * 0.4);
float tone = toneOf(big, wide, fine);
`;

/**
 * big, mid, wide, fine: the noise of the place in four sizes, see terrain.js. joy: 0 neutral … 1 joyful, tone: dark or light, green: share of the green meadow.
 * The values of looks.js; greenAt there does the same.
 */
export const MEADOW_GLSL = `
uniform float uSwell; // the form of gentle hills, 0 on low quality; asks uSlope and uLandSize of whoever includes this
uniform vec3 uMeadow[2]; uniform vec3 uJoy[2]; uniform vec3 uGreen[2]; uniform vec3 uMoor[4]; uniform vec4 uPatch; uniform vec4 uHerbs; uniform vec4 uGreens;
uniform vec3 uSandAt[3];
uniform vec3 uWeather; uniform vec2 uDrift; // wet, white, shadows of the clouds
// Green meadows between the dry ones, around the home town and along the water
float greenOf(vec2 p, float h, vec4 big, vec4 wide) {
  if (uGreens.x <= 0.0) return 0.0;
  float green = uGreens.x * smoothstep(0.47, 0.57, big.a * 0.6 + big.g * 0.4 + (wide.g - 0.5) * 0.12);
  green = max(green, 1.0 - smoothstep(0.5, 1.0, distance(p, uGreens.yz) / uGreens.w + (wide.r - 0.5) * 0.3));
  return max(green, 0.9 * (1.0 - smoothstep(2.2, 5.0, h)));
}
vec3 meadowOf(float tone, float green, float joy, vec4 big, vec4 wide, vec4 fine, float mr, float afar) {
  vec3 c = mix(mix(uMeadow[0], uMeadow[1], tone), mix(uJoy[0], uJoy[1], tone), joy);
  c = mix(c, mix(uGreen[0], uGreen[1], tone), green);
  float herbs = smoothstep(0.44, 0.68, big.g * 0.55 + wide.a * 0.45 + (fine.a - 0.5) * 0.25) * uPatch.a;
  c = mix(c, uPatch.rgb * (0.8 + 0.3 * tone), herbs * (0.35 + 0.35 * joy + 0.3 * mr));
  float other = (1.0 - smoothstep(0.24, 0.34, big.g * 0.6 + wide.a * 0.4 + (fine.a - 0.5) * 0.12)) * uHerbs.a;
  c = mix(c, uHerbs.rgb * (0.8 + 0.3 * tone), other * (0.45 + 0.7 * fine.r));
  c = mix(c, c * vec3(1.1, 1.0, 0.78), smoothstep(0.54, 0.76, big.g) * 0.5);
  return mix(c, c * vec3(0.76, 0.94, 0.86), smoothstep(0.52, 0.72, wide.g) * (0.5 - 0.2 * afar));
}
// Sodden olive and straw, heather between them
vec3 moorOf(float tone, vec4 big, vec4 wide, vec4 fine) {
  vec3 c = mix(uMoor[0], uMoor[1], tone);
  c = mix(c, uMoor[2], 0.8 * smoothstep(0.48, 0.6, big.g * 0.5 + wide.a * 0.5 + (fine.r - 0.5) * 0.2));
  return mix(c, uMoor[3], 0.8 * smoothstep(0.49, 0.62, wide.g));
}
// Share of blown sand in the dunes, above the reach of the sea
float duneOf(vec2 p, vec4 mid, float afar) {
  float d = 9.0;
  for (int i = 0; i < 2; i++) if (uSandAt[i].z > 0.0) d = min(d, distance(p, uSandAt[i].xy) / uSandAt[i].z);
  // mid.b follows cracks between cells. From above only the soft variation in sand cover remains.
  float patches = smoothstep(0.30, 0.52, mid.b * 0.6 + mid.g * 0.4);
  float dune = (1.0 - smoothstep(0.55, 0.95, d + (mid.r - 0.5) * 0.7)) * mix(patches, 0.35 + (mid.g - 0.5) * 0.45, afar);
  // The third lies there without gaps
  return uSandAt[2].z > 0.0 ? max(dune, 1.0 - smoothstep(0.7, 0.95, distance(p, uSandAt[2].xy) / uSandAt[2].z + (mid.r - 0.5) * 0.6)) : dune;
}
// Gentle slopes would hardly show under a high sun: they are lit as if they were steeper, rock as it is
vec3 leanOf(vec2 n, float steep) { n *= 1.0 + uSwell * 1.7 * (1.0 - smoothstep(0.04, 0.17, steep)); return normalize(vec3(n.x, sqrt(max(0.05, 1.0 - dot(n, n))), n.y)); }
// Above 0 on backs and knolls, below in hollows, over some thirty metres
float swellOf(vec2 p) {
  if (uSwell <= 0.0) return 0.0;
  vec2 at = (p / uLandSize * 256.0 + 0.5) / 257.0; vec2 s = vec2(7.0 / 257.0, 0.0);
  return texture2D(uSlope, at + s).x - texture2D(uSlope, at - s).x + texture2D(uSlope, at + s.yx).y - texture2D(uSlope, at - s.yx).y;
}
// Hollows are moist and dark, backs dry and light
vec3 swellTint(vec3 c, float swell) { return c * mix(vec3(1.0), vec3(0.50, 0.66, 0.56), smoothstep(0.02, 0.38, -swell)) * mix(vec3(1.0), vec3(1.38, 1.20, 0.88), smoothstep(0.02, 0.38, swell)); }
float hollowOf(vec4 big, vec4 mid) { return mid.a * 0.55 + big.g * 0.45; }
// Peat pools lie where this is above 0.62, wet ground around them
float bogOf(float hollow, vec4 wide, vec4 fine) { return hollow * 0.62 + wide.a * 0.23 + fine.r * 0.11 + fine.b * 0.04; }
// Beside houses and where people walk the moor is drained: only the wettest spots stay, unless it pours
float dryOf(float trod, float e) { return 0.03 * smoothstep(0.02, 0.3, trod) * e * (1.0 - uWeather.x); }
// How tall grass is, 0 low lawn … 1 tall, in large soft patches
float tallOf(vec4 big, vec4 mid) { return smoothstep(0.36, 0.66, mid.g * 0.6 + big.r * 0.4); }
// Tall grass throws more shade on itself
float shadeOf(float tall) { return 1.05 - 0.14 * tall; }
// Shadows of the clouds pass over the land
float cloudOf(vec2 p, vec4 big) { return 1.0 - uWeather.z * smoothstep(0.5, 0.66, texture2D(uNoise, p * 0.0026 - uDrift).r * 0.75 + big.a * 0.25); }
`;

const v3 = (/** @type {number[]} */ a) => `vec3(${a.map((v) => v.toFixed(4)).join(', ')})`, { grass, dry } = LAYERS;
// For the corners of the grass. meadowHere(place, height) fills the values below; the fine noise is missing there, its middle stands in.
export const SWARD_GLSL = `
uniform sampler2D uAlignMap; uniform float uLandSize; uniform sampler2D uMask; uniform sampler2D uSlope; uniform sampler2D uLandWay;
${TONE_GLSL}
${MEADOW_GLSL}
vec4 meadowMid(vec2 p) {
  vec2 uv = mat2(0.8, 0.6, -0.6, 0.8) * p * 0.029;
  float k = textureLod(uNoise, p * 0.0021 + 0.37, 4.0).r * 5.4, i = floor(k);
  vec4 a = textureLod(uNoise, uv + sin(vec2(3.0, 7.0) * i), 0.0), b = textureLod(uNoise, uv + sin(vec2(3.0, 7.0) * (i + 1.0)), 0.0);
  return mix(a, b, smoothstep(0.2, 0.8, k - i - 0.2 * dot(a.rgb - b.rgb, vec3(1.0))));
}
struct Sward { vec3 c; vec3 n; float size; float tall; float wet; }; // colour of the ground, its normal, share of the grass that stands, 0 low … 1 tall, sheen of the water
vec3 meadowHue(vec3 c, vec3 mean, float keep) { vec3 w = vec3(0.3, 0.6, 0.1); return mix(c, mean / dot(mean, w) * dot(c, w), keep); }
#ifdef NATURE_NEAR
#define GAPS 0.85
#define EVIL_TALL 0.2
#else
#define GAPS 0.4
#define EVIL_TALL 0.6 // tufts of sedge stand out of the low moor
#endif
Sward meadowHere(vec2 p, float h) {
  Sward s;
  vec4 big = textureLod(uNoise, p * 0.0031 + 0.13, 0.0), mid = meadowMid(p), fine = vec4(0.5, 0.5, 0.3, 0.5), mask = textureLod(uMask, p / uLandSize, 0.0), slope = textureLod(uSlope, (p / uLandSize * 256.0 + 0.5) / 257.0, 0.0);
  float align = textureLod(uAlignMap, p / uLandSize, 0.0).r, tone = toneOf(big, mid, fine), green = greenOf(p, h, big, mid);
  float e = 1.0 - smoothstep(0.1, 0.5, align);
  e = clamp(e + (mid.g - 0.5) * 2.4 * e * (1.0 - e), 0.0, 1.0);
  vec3 good = meadowOf(tone, green, smoothstep(0.5, 0.95, align), big, mid, fine, mid.r, 0.0) * mix(0.84, 1.14, smoothstep(0.3, 0.7, mid.b)), moor = moorOf(tone, big, mid, fine);
  float straw = smoothstep(0.15, 0.85, (good.r / max(good.g, 0.001) - 0.85) * 1.8 + (mid.r - 0.5) * 2.2 + (mid.a - 0.5) * 1.6);
  good = mix(meadowHue(good, ${v3(grass.mean)}, ${grass.keep.toFixed(2)}), meadowHue(good, ${v3(dry.mean)}, ${dry.keep.toFixed(2)}), straw);
  moor = mix(meadowHue(moor, ${v3(grass.evil)}, ${(grass.keep * 0.7).toFixed(2)}), meadowHue(moor * vec3(1.3, 1.1, 0.85), ${v3(dry.evil)}, ${(dry.keep * 0.7).toFixed(2)}), straw);
  float hollow = hollowOf(big, mid), level = 1.0 - smoothstep(0.02, 0.07, slope.z), bog = bogOf(hollow, mid, fine) - dryOf(max(mask.r, mask.g), e);
  float soaked = max(e, uWeather.x * 0.75) * (0.3 + 0.7 * smoothstep(0.46, 0.66, hollow) * (1.0 - smoothstep(0.03, 0.14, slope.z)));
  s.c = mix(good, moor, e) * (1.0 - 0.18 * soaked) * (1.0 - 0.45 * smoothstep(0.585, 0.618, bog) * level * max(e, uWeather.x * 0.28)) * cloudOf(p, big);
  s.c = swellTint(s.c, swellOf(p));
  s.c *= 1.0 - vec3(0.52, 0.47, 0.4) * textureLod(uLandWay, p / uLandSize, 0.0).a;
  s.n = leanOf(slope.xy, slope.z);
  s.wet = soaked;
  s.tall = tallOf(big, mid);
  s.tall = mix(s.tall, EVIL_TALL * (0.5 + 0.5 * s.tall), e);
  // Nothing in the pools, on paths and trodden earth; the moor has gaps
  s.c *= shadeOf(s.tall);
  s.size = (1.0 - smoothstep(0.1, 0.45, mask.g)) * (1.0 - smoothstep(0.34, 0.50, mask.r)) * (1.0 - e * level * smoothstep(0.585, 0.612, bog)) * (1.0 - e * GAPS * smoothstep(0.44, 0.62, mid.a * 0.7 + mid.r * 0.3));
  s.size *= 1.0 - 0.8 * duneOf(p, mid, 0.0); // grass ends before the distant blend begins
  return s;
}
`;
