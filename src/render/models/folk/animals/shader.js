// One surface for all small animals: poses from a texture, colours from the drawings (three views, chosen per vertex), living eyes with lids, fur, wet coats.
// Without the pictures the colours of the vertices remain.

import * as T from 'three';
import { globalAlign } from '../../../kit/index.js';
import { FRAMES } from './moves.js';

/** Seconds, shared by all animals; FolkInstances hands on its clock. */
export const animalTime = { value: 0 };

/*
 * tone: linear colour, kind (0 coat, 1 skin, 2 horn, 3 eye, 4 tuft, 5 mouth, 6 wool). aSkin: bone, bone, weight of the second, sway (wool: ridge of the evil strands). aView: share of the right,
 * front and back drawing, height in the tuft. aEvil: offset of the evil form; for eyes the direction from their middle times the radius.
 * Per instance: aAlign, aAnim (clip, phase, speed · rate, share), aFrom (last clip, its phase, its weight, seed), aLook (dye − 1, thickness of the coat + 4 · gaze).
 * share ≤ 1: draws that part of the pixels; > 1: the others. WebGL gives (0, 0, 0, 1) for what is missing: a lonely animal that stands and breathes.
 */
const HEAD = `
attribute vec4 tone, aSkin, aView, aEvil;
attribute vec3 aWet;
uniform highp sampler2D uPose;
uniform float uTime, uAlign, uBones, uHeadBone, uHeadEnd, uFluff, uOpen;
uniform vec3 uMap, uHead;
varying vec3 vTone, vShare;
varying vec4 vEye, vRest;
varying vec2 vWool;
varying vec3 vGood;
flat varying vec3 vDye;
flat varying float vKind, vPart;
#ifdef USE_INSTANCING
attribute float aAlign;
attribute vec4 aAnim, aFrom, aLook;
#else
const vec4 aAnim = vec4(0.0, 0.0, 0.0, 1.0), aFrom = vec4(0.0, 0.0, 0.0, 1.0), aLook = vec4(0.0, 0.0, 0.0, 1.0);
#endif
mat4 beastRow(float bone, float clip, float phase, float good) {
  float y = (clip * uBones + bone) * 6.0 + 0.5 + good, h = 1.0 / float(textureSize(uPose, 0).y), x = phase + ${(0.5 / FRAMES).toFixed(6)};
  vec4 a = textureLod(uPose, vec2(x, y * h), 0.0), b = textureLod(uPose, vec2(x, (y + 2.0) * h), 0.0), c = textureLod(uPose, vec2(x, (y + 4.0) * h), 0.0);
  return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0);
}
void beast(inout vec3 p, inout vec3 n) {
  #ifdef USE_INSTANCING
  float good = aAlign, seed = aFrom.w > 0.9995 ? fract(sin(instanceMatrix[3].x * 12.9 + instanceMatrix[3].z * 7.7) * 437.5) : aFrom.w;
  #else
  float good = uAlign, seed = 0.3;
  #endif
  bool lone = aFrom.w > 0.9995;
  float evil = 1.0 - smoothstep(0.15, 0.75, good), phase = lone ? uTime * 0.2 + seed : aAnim.y + uTime * aAnim.z, kind = floor(tone.w + 0.5);
  vRest = vec4(p, aEvil.w); vTone = tone.rgb; vShare = aView.xyz; vKind = kind; vWool = vec2(step(5.5, kind), aSkin.w); vPart = aAnim.w; vGood = vec3(good, seed, aView.w); vDye = vec3(1.0) + aLook.rgb;
  // Thickness of the coat below 4, then the gaze in steps (WebGL allows 16 attributes, all are taken)
  float gaze = floor(aLook.w * 0.25), fluff = aLook.w - gaze * 4.0 - 1.0; vec2 look = gaze < 0.5 ? vec2(0.0) : vec2(floor(gaze / 256.0) / 255.5 - 1.0, mod(gaze, 256.0) / 127.5 - 1.0) * vec2(1.6, 0.9);
  if (kind > 2.5 && kind < 3.5) {
    // Lids: from the seed a beat of blinking; evil looks down on us
    float r = length(aEvil.xyz), beat = uTime * 0.21 + seed * 17.0, k = max(smoothstep(0.02, 0.008, abs(fract(beat) - 0.5)), smoothstep(0.02, 0.008, abs(fract(beat * 0.61 + 0.3) - 0.5)));
    float asleep = aAnim.x > 3.5 && aAnim.x < 4.5 ? 1.0 : aAnim.x > 6.5 ? 1.0 : 0.0;
    float lid = mix(mix(uOpen, 0.22, evil), -0.98, max(k, asleep));
    vec3 d = aEvil.xyz / max(r, 1e-5);
    vEye = vec4(d, lid);
    float side = sign(p.x), line = lid + mix(-0.05, 0.16, evil) * d.x * side;
    p += normalize(n) * r * (0.07 * smoothstep(line - 0.06, line + 0.06, d.y) + 0.05 * smoothstep(-0.62, -0.74, d.y));
  } else {
    vEye = vec4(0.0);
    p += aEvil.xyz * evil; n = normalize(mix(n, aWet, evil * 0.98));
    if (kind > 5.5) p += n * uFluff * fluff * 0.4;
    if (kind > 3.5 && kind < 4.5) { p += n * aView.w * uFluff * fluff; p += vec3(sin(uTime * 1.7 + p.z * 9.0 + seed * 40.0), 0.0, cos(uTime * 1.3 + p.x * 11.0 + seed * 20.0)) * aSkin.w * 0.05 * uHead.y; }
  }
  // The head follows what it looks at
  float turn = aSkin.x > uHeadBone - 0.5 && aSkin.x < uHeadEnd ? 1.0 : 0.0;
  if (aSkin.y > uHeadBone - 0.5 && aSkin.y < uHeadEnd) turn = mix(turn, 1.0, aSkin.z); else turn *= 1.0 - aSkin.z;
  if (turn > 0.001 && dot(look, look) > 1e-6) {
    float a = look.x * 0.7 * turn, b = -look.y * 0.7 * turn; vec3 q = p - uHead;
    mat3 m = mat3(cos(a), 0.0, -sin(a), 0.0, 1.0, 0.0, sin(a), 0.0, cos(a)) * mat3(1.0, 0.0, 0.0, 0.0, cos(b), sin(b), 0.0, -sin(b), cos(b));
    p = uHead + m * q; n = m * n;
  }
  mat4 m = beastRow(aSkin.x, aAnim.x, phase, good);
  if (aSkin.z > 0.004) m = m * (1.0 - aSkin.z) + beastRow(aSkin.y, aAnim.x, phase, good) * aSkin.z;
  if (aFrom.z > 0.002) { mat4 o = beastRow(aSkin.x, aFrom.x, aFrom.y, good); if (aSkin.z > 0.004) o = o * (1.0 - aSkin.z) + beastRow(aSkin.y, aFrom.x, aFrom.y, good) * aSkin.z; m = m * (1.0 - aFrom.z) + o * aFrom.z; }
  p = (m * vec4(p, 1.0)).xyz; n = mat3(m) * n;
}
`;

const FRAGMENT = `
varying vec3 vTone, vShare, vGood;
varying vec4 vEye, vRest;
varying vec2 vWool;
flat varying vec3 vDye;
flat varying float vKind, vPart;
uniform sampler2D uPicture;
uniform float uHas, uTime;
uniform vec3 uMap, uIris;
uniform vec4 uFur;
float beastRough, beastEvil, beastBump;
float h3(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float beastGrid() { ivec2 q = ivec2(gl_FragCoord.xy) & 3; int a = q.x ^ q.y; return (float(((a & 1) << 3) | ((q.y & 1) << 2) | (a & 2) | ((q.y & 2) >> 1)) + 0.5) / 16.0; }
vec3 beastView(float tile, float h, float y, float blur) { vec2 uv = vec2(clamp(h, 0.004, 0.996), clamp(y * uMap.x + uMap.z, 0.004, 0.996)); return texture2D(uPicture, vec2((tile + uv.x) / 3.0, uv.y), blur).rgb; }
vec3 beastWet(vec3 c, float k) { float l = dot(c, vec3(0.3, 0.55, 0.15)); return mix(c, mix(vec3(l), c, 0.62) * vec3(0.31, 0.305, 0.32), k); }
vec3 beastColour() {
  float good = clamp(vGood.x, 0.0, 1.0); beastEvil = 1.0 - smoothstep(0.1, 0.8, good); beastRough = 0.88; beastBump = 0.0;
  vec3 c = vTone;
  if (vKind > 2.5 && vKind < 3.5) {
    vec3 d = normalize(vEye.xyz); float side = sign(vRest.x), line = vEye.w + mix(-0.05, 0.16, 1.0 - smoothstep(0.15, 0.75, good)) * d.x * side;
    // The iris wanders a little; both eyes look the same way
    vec2 look = vec2(0.1 * side, 0.0) * uIris.z + 0.08 * vec2(sin(uTime * 0.6 + vGood.y * 40.0), 0.5 * sin(uTime * 0.43 + vGood.y * 20.0));
    vec2 q = (d.xy - look); q.x *= uIris.y; float r = length(q) / uIris.x, soft = fwidth(r) + 0.02;
    vec3 iris = mix(vTone, vec3(0.62, 0.6, 0.36), beastEvil * 0.85); iris *= mix(0.55, 1.5, smoothstep(-0.5, 0.5, -q.y / uIris.x)) * (0.85 + 0.3 * vn(vec3(atan(q.y, q.x) * 6.0, r * 3.0, 1.0)));
    c = vec3(0.86, 0.84, 0.8) * mix(1.0, 0.8, beastEvil);
    c = mix(iris * mix(1.0, 0.35, smoothstep(0.78, 1.0, r)), c, smoothstep(1.0 - soft, 1.0 + soft, r));
    c = mix(vec3(0.012, 0.009, 0.008), c, smoothstep(0.56 - soft, 0.56 + soft, r));
    c *= mix(0.45, 1.0, smoothstep(0.0, 0.4, line - d.y)) * (d.z < 0.1 ? 0.5 : 1.0);
    vec2 s = d.xy - look - vec2(-0.13, 0.17); c = mix(vec3(1.3), c, smoothstep(0.055, 0.1, length(s)));
    beastRough = 0.08;
    float low = -0.68, lid = max(smoothstep(line - 0.02, line + 0.02, d.y), smoothstep(low + 0.02, low - 0.02, d.y));
    float lash = max(smoothstep(line - 0.075, line - 0.035, d.y), smoothstep(low + 0.05, low + 0.01, d.y) * 0.6);
    c = mix(c, vec3(0.025, 0.016, 0.012), lash * (1.0 - lid));
    vec3 skin = beastWet(uFur.rgb * vDye * (0.85 + 0.25 * smoothstep(line, line + 0.5, d.y)), beastEvil); c = mix(c, skin, lid * smoothstep(0.0, 0.05, abs(d.y - line) + 0.02)); beastRough = mix(beastRough, 0.75, lid);
    return c;
  }
  // Where no drawing looks squarely at a place, only its broad colour counts
  float sum = vShare.x + vShare.y + vShare.z, blur = 4.0 * (1.0 - smoothstep(0.35, 0.8, sum)), l;
  if (uHas > 0.5 && sum > 0.01) c = mix(c, (beastView(0.0, vRest.z * uMap.x + uMap.y + 0.5, vRest.y - vRest.w, blur) * vShare.x + beastView(1.0, vRest.x * uMap.x + 0.5, vRest.y, blur) * vShare.y + beastView(2.0, 0.5 - vRest.x * uMap.x, vRest.y, blur) * vShare.z) / sum, smoothstep(0.12, 0.5, sum));
  if (vWool.x > 0.0) {
    // Wool has one even colour; the drawing only gives the shade of its curls, the puffs darken towards each other
    float drawn = 1.0;
    if (uHas > 0.5) {
      vec2 at = vec2(vRest.z, vRest.x) * uMap.x + 0.5; float y = vRest.y - vRest.w, x = at.x + uMap.y;
      vec2 a = vec2(beastView(0.0, x, y, 0.0).g, beastView(0.0, x, y, 4.5).g) * vShare.x + vec2(beastView(1.0, at.y, vRest.y, 0.0).g, beastView(1.0, at.y, vRest.y, 4.5).g) * vShare.y + vec2(beastView(2.0, 1.0 - at.y, vRest.y, 0.0).g, beastView(2.0, 1.0 - at.y, vRest.y, 4.5).g) * vShare.z;
      drawn = mix(1.0, clamp(a.x / max(a.y, 0.02), 0.55, 1.35), 0.8 * smoothstep(0.4, 0.85, sum));
    }
    vec3 wool = vTone * mix(vec3(0.74, 0.66, 0.58), vec3(1.06), smoothstep(0.0, 0.75, vGood.z)) * drawn, wet = vTone * (0.32 + 0.62 * vWool.y);
    c = mix(c, mix(wool, wet, beastEvil), smoothstep(0.25, 0.85, vWool.x));
  }
  l = dot(c, vec3(0.3, 0.55, 0.15));
  bool hair = vKind < 0.5 || vKind > 3.5 && abs(vKind - 5.0) > 0.5;
  if (hair) {
    float near = smoothstep(0.012, 0.003, length(fwidth(vRest.xyz))), fine = vn(vRest.xyz * vec3(1.0, 0.45, 0.6) * uFur.w), strand = vn(vRest.xyz * vec3(0.55, 0.12, 0.35) * uFur.w + 7.0);
    if (vWool.x > 0.0) {
      // Wet wool: thin wavy strands that run together, dark between them; from afar only their mean
      vec3 w = vRest.xyz * uFur.w; w.xz += 1.6 * vn(w * vec3(0.2, 0.14, 0.2)) + 0.4 * vn(w * 0.5);
      float s = smoothstep(-0.1, 0.8, 1.0 - abs(2.0 * vn(w * vec3(1.0, 0.07, 1.0)) - 1.0));
      strand = mix(strand, mix(0.55, s * (0.65 + 0.35 * vWool.y), smoothstep(1.3, 0.5, length(fwidth(w)))), vWool.x);
    }
    c *= vDye * mix(1.0, 0.8 + 0.42 * fine, near * 0.8); if (vKind > 3.5 && vKind < 4.5) c *= 0.86 + 0.2 * vGood.z;
    beastBump = (l * 0.6 + fine * 0.12 * near) * mix(vKind > 3.5 ? 0.5 : 0.9, 0.8, beastEvil) * (1.0 - 0.6 * vWool.x);
    // Wet: strands stick together, dark between, shining on top
    c *= mix(1.0, 0.5 + 0.85 * strand, beastEvil); beastRough = mix(0.9, mix(0.42, 0.78, strand), beastEvil);
  } else { beastRough = vKind < 1.5 ? mix(0.62, 0.36, beastEvil) : vKind < 2.5 ? 0.42 : 0.3; beastBump = l * 0.3; if (vKind < 1.5) c *= mix(vec3(1.0), vDye, 0.8); }
  return beastWet(c, beastEvil * (vKind > 4.5 ? 0.6 : 1.0));
}
vec3 beastNormal(vec3 p, vec3 n, float h) { vec3 x = dFdx(p), y = dFdy(p), r = cross(y, n), q = cross(n, x); float d = dot(x, r); return normalize(abs(d) * n - sign(d) * (dFdx(h) * r + dFdy(h) * q)); }
`;

export function vertexSource(source, depth) {
  const body = 'vec3 beastP = position, beastN = normal;\nbeast(beastP, beastN);';
  if (depth) return `${HEAD}${source}`.replace('#include <begin_vertex>', `${body}\nvec3 transformed = beastP;`);
  return `${HEAD}${source}`.replace('#include <beginnormal_vertex>', `${body}\nvec3 objectNormal = beastN;`).replace('#include <begin_vertex>', 'vec3 transformed = beastP;');
}
export const fragmentSource = (source) => `${FRAGMENT}${source}`
  .replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
  .replace('#include <color_fragment>', 'if (vPart > 1.0 ? beastGrid() < vPart - 1.0 : beastGrid() > vPart) discard;\ndiffuseColor.rgb = beastColour();')
  .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = beastRough;')
  .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vKind < 0.5 || vKind > 3.5) totalEmissiveRadiance += diffuseColor.rgb * (0.05 + 0.2 * vWool.x) * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.0) * (1.0 - beastEvil); // light creeps through hair at the outline')
  .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (uHas > 0.5) normal = beastNormal(-vViewPosition, normal, beastBump * 0.012 / uMap.x * smoothstep(0.1, 0.55, abs(dot(normal, normalize(vViewPosition)))));');

/** Material and shadow of one kind. @param {any} data baked numbers @param {any} kind its module @param {T.Texture} poses */
export function materials(data, kind, poses) {
  const bones = Object.keys(data.joints), at = data.joints.head, fur = new T.Color(kind.lid ?? '#c9a183');
  const head = bones.indexOf('head'); let end = head + 1; while (end < bones.length && data.joints[bones[end]][3] === head) end++; // ears and jaw follow it in the list
  const u = {
    uPose: { value: poses }, uTime: animalTime, uAlign: globalAlign, uBones: { value: bones.length }, uHeadBone: { value: head }, uHeadEnd: { value: end - 0.5 }, uHead: { value: new T.Vector3(at[0], at[1], at[2]) }, uMap: { value: new T.Vector3(...data.map) }, uOpen: { value: kind.open ?? 0.8 }, uFluff: { value: kind.fluff ?? 0.01 },
    uPicture: { value: null }, uHas: { value: 0 }, uIris: { value: new T.Vector3(kind.iris ?? 0.5, kind.slit ?? 1, kind.outward ?? 0.2) }, uFur: { value: new T.Vector4(fur.r, fur.g, fur.b, (kind.fur ?? 60) / data.height) },
  };
  const patch = (m, depth) => {
    m.userData.uniforms = u;
    m.userData.townState = true; // town/material.js withState() leaves it alone: all 16 attributes are taken, and an animal does not burn
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = vertexSource(s.vertexShader, depth); if (!depth) s.fragmentShader = fragmentSource(s.fragmentShader); };
    m.customProgramCacheKey = () => `beast ${depth}`;
    return m;
  };
  return { u, material: patch(new T.MeshStandardMaterial({ roughness: 0.88, side: T.DoubleSide }), false), depth: patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), true) };
}
