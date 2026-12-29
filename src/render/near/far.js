// People from afar: every citizen who has a person (cast.js) stays this person at every distance. Two light versions of the finished figures, made by
// scripts/people/far.mjs, take over behind the middle level (levels.js): medium up to REACH metres, then low. Everybody of a version is one draw call: the
// corners of all persons lie in one texture and the vertex shader fetches those of its person. Poses are those of the crowd (folk/poses.js), bent around the
// joints of the person. The face is a small picture of the finished one (far-faces.webp), so that nobody close by is a doll while the fine figure is made or has no place.
// Shadows are always drawn from the low version, one draw call for all.
//
//   far.begin()   far.put(who, x, y, z, yaw, metres, align, options of folk.put, distance, left) → false: not there, take the crowd figure   far.end()

import { CLOTH, SKULL } from './farCloth.js';
import * as T from 'three';
import { files } from '../models/folk/scene/pack.js';
import { soft } from '../models/folk/scene/stuff.js';
import { CHANNELS, FRAMES, place, pose, ROWS, SHORT, texels } from '../models/folk/poses.js';
import { folkTime } from '../models/folk/shader.js';
import { lumOf } from './cast.js';
import { NIGHT, SHOWS } from './cold.js';
import { corners, DRAWN, EVIL, FACE, JOINTS, LIMB, open, SHEATHED, TEXELS, TRIANGLES, UNIT } from './farFile.js';

/** Metres (at 40° field of view) up to which the medium version is drawn, and in which one replaces the other */
export const REACH = { low: 0, medium: 34, high: 45 }, BAND = 5;
/** Actions with a drawn sword */
const ARMED = new Set(['fight', 'cheer', 'laydown']);
const { max, min, round } = Math, WIDE = 2048, HEIGHT = ROWS.length * CHANNELS * 2, HIP = 0.9;

// ---------------------------------------------------------------- textures

// Points that may touch the ground, as in folk/poses.js
const CONTACT = [...[1, -1].flatMap((s) => [-0.07, 0.15].map((z) => [s > 0 ? 5 : 6, s * 0.09, 0, z])), [5, 0.09, 0.5, 0.055], [6, -0.09, 0.5, 0.055], [0, 0, 0.8, -0.06], [0, 0, 0.92, -0.13], [0, 0, 0.92, 0.12], [1, 0, 1.3, -0.12], [1, 0, 1.3, 0.13], [2, 0, 1.6, -0.12], [2, 0, 1.6, 0.11]];
const lowest = (p, legs) => min(...CONTACT.map(([limb, ...v]) => place(p, limb, v, true, legs)[1]));
/** Poses of the crowd. The children there have short legs on the skeleton of a grown-up; here the joints are the child's own: only the height of the hips changes. */
export function farPose(name, t, good, style) { const p = pose(name, t, good, style), legs = SHORT[style]?.legs ?? 1; if (legs !== 1) p.y += lowest(p, legs) - lowest(p, 1); return p; }
let poses = null;
function poseTexture() {
  if (poses) return poses; const data = new Uint16Array(FRAMES * HEIGHT * 4), half = T.DataUtils.toHalfFloat;
  ROWS.forEach(([name, style], r) => { for (let g = 0; g < 2; g++) for (let f = 0; f < FRAMES; f++) texels(farPose(name, f / FRAMES, g, style)).forEach((v, c) => v.forEach((x, i) => { data[(((r * CHANNELS + c) * 2 + g) * FRAMES + f) * 4 + i] = half(x); })); });
  poses = new T.DataTexture(data, FRAMES, HEIGHT, T.RGBAFormat, T.HalfFloatType); poses.wrapS = T.RepeatWrapping; poses.magFilter = poses.minFilter = T.LinearFilter; poses.needsUpdate = true; return poses;
}
function cornerTexture(file, level) {
  const all = corners(file, level), high = Math.ceil(all.length / 4 / WIDE), data = new Uint32Array(WIDE * high * 4); data.set(all);
  const t = new T.DataTexture(data, WIDE, high, T.RGBAIntegerFormat, T.UnsignedIntType); t.internalFormat = 'RGBA32UI'; t.needsUpdate = true; return t;
}
function jointTexture({ people }) {
  const wide = JOINTS.length + 1, data = new Float32Array(wide * people.length * 4); people.forEach((p, n) => { JOINTS.forEach((j, i) => data.set([...p.at[j], i ? 0 : p.spread], (n * wide + i) * 4)); if (p.face) data.set(p.face, (n * wide + wide - 1) * 4); });
  const t = new T.DataTexture(data, wide, people.length, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- shader

const f = (x) => { const s = String(x); return /[.e]/.test(s) ? s : `${s}.0`; }, L = LIMB;
/** aWho: person + 128 · (set of night clothes + 1), then what the citizen changes about the colours of hair, skin and wool (packed, see shade()) */
export const HEAD = `
precision highp usampler2D;
attribute vec4 aAnim;
attribute vec4 aFrom;
attribute vec4 aWho;
attribute float aAlign;
uniform usampler2D uCorners;
uniform sampler2D uJoints;
uniform sampler2D uPoses;
uniform float uTime;
uniform int uEach;
float farAlign;
mat3 farX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 farY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 farZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
void farTurn(inout vec3 p, inout vec3 n, vec3 o, mat3 m) { p = o + m * (p - o); n = m * n; }
int farPerson() { return int(mod(aWho.x + 0.5, 128.0)); }
float farSeed() { return fract(aFrom.w); }
float farPhase() { return aAnim.y + uTime * aAnim.z; }
vec4 farRow(float row, float phase, float channel) { return textureLod(uPoses, vec2(phase + ${f(0.5 / FRAMES)}, ((row * ${f(CHANNELS)} + channel) * 2.0 + 0.5 + farAlign) / ${f(HEIGHT)}), 0.0); }
vec4 farAngles(float channel) { vec4 a = farRow(aAnim.x, farPhase(), channel); float w = mod(aFrom.z, 2.0); return w > 0.001 ? mix(a, farRow(aFrom.x, aFrom.y, channel), w) : a; }
vec4 farJoint(int j) { return texelFetch(uJoints, ivec2(j, farPerson()), 0); }
uvec4 farTexel(int i) { return texelFetch(uCorners, ivec2(i % ${WIDE}, i / ${WIDE}), 0); }
float farByte(uint v, int at) { return float((v >> uint(at)) & 255u) / 255.0; }
float farPlace(uint v) { int i = int(v & 65535u); return float(i > 32767 ? i - 65536 : i) * ${f(UNIT)}; }
void farBody(inout vec3 p, inout vec3 n, int limb, vec3 s, float evil) {
  vec4 root = farAngles(0.0), spine = farAngles(1.0), head = farAngles(2.0), hips = farJoint(0);
  vec3 back = farJoint(1).xyz; float k = farJoint(5).y / ${f(HIP)}, side = limb == ${L.armR} || limb == ${L.legR} ? -1.0 : 1.0;
  if (limb == ${L.trunk}) { if (s.x > 0.0) farTurn(p, n, farJoint(2).xyz, farY(head.y * s.x) * farX(head.x * s.x) * farZ(head.z * s.x)); }
  else if (limb < ${L.legL}) {
    vec4 a = farAngles(side > 0.0 ? 3.0 : 4.0); vec3 o = farJoint(4).xyz; o.x *= side; farTurn(p, n, o, farX(-a.w * s.x));
    o = farJoint(3).xyz; o.x *= side; float wide = a.y + hips.w * max(0.0, cos(a.x)) * (1.0 - smoothstep(0.1, 0.5, a.y));
    farTurn(p, n, o, farX(-a.x * s.y) * farZ(side * wide * s.y) * farY(-side * a.z * s.y));
  } else if (limb < ${L.skirt}) {
    vec4 l = farAngles(side > 0.0 ? 5.0 : 6.0); vec3 o = farJoint(7).xyz; o.x *= side; farTurn(p, n, o, farX(-l.w * s.z));
    o = farJoint(6).xyz; o.x *= side; farTurn(p, n, o, farX(l.z * s.x)); o = farJoint(5).xyz; o.x *= side; farTurn(p, n, o, farX(-l.x * s.y) * farZ(side * l.y * s.y)); s.z = 0.0;
  } else {
    // Cloth follows both legs: in front the leading one, at the back the trailing one (folk/shader.js)
    vec4 l = farAngles(5.0), r = farAngles(6.0); vec3 hip = farJoint(5).xyz, knee = farJoint(6).xyz;
    float q = smoothstep(-0.13 * k, 0.13 * k, p.x), front = clamp(p.z * 7.0 / k, -1.0, 1.0), y0 = p.y; vec4 m = mix(r, l, q);
    float a = mix(m.x, front > 0.0 ? max(l.x, r.x) : min(l.x, r.x), abs(front) * 0.9) * (front > 0.0 ? 1.1 : 1.0), sway = 0.02 * sin(uTime * 2.1 + farSeed() * 50.0 + p.x * 6.0);
    if (limb == ${L.cloak}) {
      a = min(0.0, a * 0.55) - 0.02 - sway * 1.5 + root.z * 0.6; float neck = farJoint(3).y, down = smoothstep(neck, hip.y * 0.8, y0);
      farTurn(p, n, vec3(0.0, back.y, -0.17 * k), farX(-max(0.0, spine.y - 0.15) * smoothstep(back.y + 0.03, back.y - 0.14, y0)));
      farTurn(p, n, vec3(0.0, neck, -0.08 * k), farX(-a * down));
    } else {
      float z = front > 0.0 ? m.z : min(l.z, r.z) * 0.8 + m.z * 0.2;
      farTurn(p, n, vec3(p.x, knee.y, 0.02), farX(z * 0.85 * smoothstep(knee.y + 0.1 * k, knee.y - 0.1 * k, y0)));
      farTurn(p, n, vec3(0.0, hip.y, hip.z), farX((sway - a) * smoothstep(hip.y + 0.05 * k, hip.y - 0.3 * k, y0)));
      p.x += sign(p.x) * abs(mix(r.y, l.y, q)) * max(0.0, hip.y - p.y);
    }
  }
  if (s.z > 0.0) farTurn(p, n, back, farY(spine.z * s.z) * farX(spine.y * s.z) * farZ(spine.w * s.z));
  farTurn(p, n, hips.xyz, farY(spine.x) * farX(root.z + head.w * 6.28318 * fract(farPhase())) * farZ(root.w));
  p.yz += root.xy * k; if (head.w < 0.01 && root.x > -0.95) p.y = max(p.y, 0.004);
}
`;
const BODY = `
farAlign = aAlign; float farEvil = 1.0 - smoothstep(0.15, 0.75, aAlign);
int farAt = (farPerson() * uEach + gl_VertexID) * ${TEXELS}; uvec4 farA = farTexel(farAt);
vec3 farP = vec3(farPlace(farA.x), farPlace(farA.x >> 16u), farPlace(farA.y)), farN = vec3(farByte(farA.z, 0), farByte(farA.z, 8), farByte(farA.z, 16)) * 2.0 - 1.0;
int farLimb = int((farA.y >> 16u) & 15u); vec3 farRest = farP, farFront = farN;
if (((farA.y & ${EVIL << 16}u) != 0u && farEvil < 0.5) || (farA.y & (aAnim.w > 1.5 ? ${(SHEATHED | DRAWN) << 16}u : aAnim.w > 0.5 ? ${SHEATHED << 16}u : ${DRAWN << 16}u)) != 0u) farP = vec3(0.0); else farBody(farP, farN, farLimb, vec3(farByte(farA.z, 24), farByte(farA.w, 0), farByte(farA.w, 8)), farEvil);
`;
const colour = (cloth) => `
{
  uvec4 b = farTexel(farAt + 1); int dye = int(farA.y >> 24u);
  vec3 good = vec3(farByte(b.x, 0), farByte(b.x, 8), farByte(b.x, 16)), evil = vec3(farByte(b.y, 0), farByte(b.y, 8), farByte(b.y, 16)); good = farLight(good); evil = farLight(evil);
  if (dye == 1) good *= farUnpack(aWho.y); else if (dye == 2) good *= farUnpack(aWho.z); else if (dye == 3 && aWho.w > 0.5) good = mix(good, farUnpack(aWho.w) * dot(good, vec3(0.3, 0.55, 0.15)), 0.8);
  if (dye == 1) evil *= pow(farUnpack(aWho.y), vec3(${SHOWS.hair})); else if (dye == 2) evil *= pow(farUnpack(aWho.z), vec3(${SHOWS.skin})); else evil = nightWear(evil, dye == 3 ? 1.0 : 0.0, floor(aWho.x / 128.0) - 1.0);
  ${cloth ? DRESS : ''}
  vFar = mix(good, evil, farEvil); vSoft = dye == 1 ? vec4(0.6, 0.6, 0.6, 0.45) : dye == 2 ? vec4(mix(vec3(0.34, 0.13, 0.08), vec3(0.2, 0.13, 0.14), farEvil), 0.4) : vec4(0.4, 0.32, 0.27, 0.0);
  vHead = farLimb == ${L.trunk} && dye > 0 && dye < 3 ? 1.0 : 0.0; vFade = floor(aFrom.z * 0.5) / 16.0;
  // Place in the picture of the face; hair keeps its own colour, and what looks aside has none
  vec2 face = farJoint(${JOINTS.length}).xy; float half_ = max(face.x, 0.001), who = float(farPerson());
  vFace = vec4(farRest.x / half_ * 0.5 + 0.5, (farRest.y - face.y) / half_, mod(who + 0.5, ${f(FACE.across)}) - 0.5, floor((who + 0.5) / ${f(FACE.across)}));
  vLook = vec2(farLimb == ${L.trunk} && dye != 1 && face.x > 0.0 && farByte(farA.z, 24) > 0.5 ? smoothstep(0.05, 0.4, farFront.z) : 0.0, farEvil);
  vTan = dye == 2 || dye == 0 ? mix(farUnpack(aWho.z), pow(farUnpack(aWho.z), vec3(${SHOWS.skin})), farEvil) : vec3(1.0);
}
`;
const PAINT = `
varying vec3 vFar; varying vec4 vSoft; varying float vHead; flat varying float vFade; varying vec4 vFace; varying vec2 vLook; varying vec3 vTan;
vec3 farLight(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 farUnpack(float v) { vec3 c = vec3(mod(v, 256.0), mod(floor(v / 256.0), 256.0), floor(v / 65536.0)) / 255.0; return c * c * 16.0; }
`;
const GRID = 'float farGrid() { ivec2 q = ivec2(gl_FragCoord.xy) & 3; int a = q.x ^ q.y; return (float(((a & 1) << 3) | ((q.y & 1) << 2) | (a & 2) | ((q.y & 2) >> 1)) + 0.5) / 16.0; }\n';
/** The picture is sRGB: the graphics card makes it linear. Its size on the screen comes from the place on the head, not from the cell, else a seam shows between two people. */
const FACES = `
vec4 farCell(vec2 at, float down, vec2 dx, vec2 dy) { return textureGrad(uFaces, vec2((floor(vFace.z + 0.5) + at.x) / ${f(FACE.across)}, (floor(vFace.w + 0.5) + down + at.y) / (uRows * 2.0)), dx, dy); }
void farFace(inout vec3 c) {
  vec2 at = vec2(vFace.x, (${f(FACE.up)} - vFace.y) / ${f(FACE.up + FACE.down)}), size = vec2(1.0 / ${f(FACE.across)}, 1.0 / (uRows * 2.0)), dx = dFdx(at) * size, dy = dFdy(at) * size;
  if (uRows < 0.5 || vLook.x <= 0.0 || at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) return;
  vec4 good = farCell(at, 0.0, dx, dy), evil = farCell(at, uRows, dx, dy), t = mix(good, evil, vLook.y);
  c = mix(c, t.rgb * vTan, t.a * vLook.x);
}
`;
// The 1,000-triangle pool alone uses the garment atlas. Its two unused words
// carry the wrap coordinates, so the crowd still shares a single draw.
const CLOTH_OUT = 'varying vec3 vPattern; flat varying vec3 vCloth;\n';
const DRESS = `
  vPattern = vec3(float(b.z & 65535u) / 16384.0, float(b.z >> 16u) / 65535.0, dye == 3 ? 1.0 : 0.0);
  vCloth = vec3(float(b.w), aWho.w, floor(aWho.x / 128.0) - 1.0);
  if (b.w == ${SKULL}u) {
    vPattern = farRest - vec3(0., float(b.z & 65535u) * 0.0001, float(b.z >> 16u) * 0.0001 - 0.2);
    vCloth.yz = aWho.yz;
  }
`;
const FABRIC = `
uniform sampler2D uCloth;
uniform float uClothRows;
${NIGHT}
vec3 farDye(float q) {
  vec3 tone = vec3(mod(q,256.0),mod(floor(q/256.0),256.0),floor(q/65536.0)) / 255.0;
  return tone * tone * 16.0;
}
vec3 farDress(vec3 c) {
  bool head = vCloth.x == ${f(SKULL)};
  vec2 uv = vPattern.xy;
  if (head) uv = vec2(0.5 + atan(vPattern.x,vPattern.z)/6.2831853,0.5 - atan(vPattern.y,length(vPattern.xz))/3.14159265);
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  if (uClothRows < 0.5 || vCloth.x < 0.5) return c;
  vec2 cell = floor(vFace.zw + 0.5) * 1.5;
  vec2 scale = vec2(vCloth.x < 1.5 ? 1.0 : 0.5);
  if (head) {
    cell.y += 1.0;
    scale.x = 1.5;
    if (abs(dx.x)>0.5) dx.x -= sign(dx.x);
    if (abs(dy.x)>0.5) dy.x -= sign(dy.x);
  } else if (vCloth.x > 1.5) cell += vec2(1.0, vCloth.x > 2.5 ? 0.5 : 0.0);
  if (vCloth.x < 2.5) uv.x = fract(uv.x);
  float inset = 2.5 / ${f(CLOTH.size)};
  vec2 stepUV = 1.0 / vec2(${f(FACE.across * 1.5)}, uClothRows * 3.0);
  vec2 tc = (cell + clamp(uv * scale, vec2(inset), scale - inset)) * stepUV;
  dx *= scale * stepUV;
  dy *= scale * stepUV;
  vec4 a = textureGrad(uCloth, tc, dx, dy);
  vec4 b = textureGrad(uCloth, tc + vec2(0., .5), dx, dy);
  if (head) {
    vec4 t = mix(a,b,vLook.y);
    vec3 hair = farDye(vCloth.y), skin = farDye(vCloth.z);
    hair = mix(hair,pow(hair,vec3(${SHOWS.hair})),vLook.y);
    skin = mix(skin,pow(skin,vec3(${SHOWS.skin})),vLook.y);
    return mix(c,t.rgb * mix(hair,skin,clamp((t.a-.25)/.75,0.,1.)),smoothstep(0.05,0.24,t.a));
  }
  if (vCloth.y > 0.5 && vPattern.z > 0.0) {
    a.rgb = mix(a.rgb, farDye(vCloth.y) * dot(a.rgb, vec3(0.3,0.55,0.15)), vPattern.z * 0.8);
  }
  b.rgb = nightWear(b.rgb, vPattern.z, vCloth.z);
  vec4 texel = mix(a,b,vLook.y);
  return mix(c,texel.rgb,texel.a * 0.94);
}
`;
/** The low version casts the shadow of the medium one too: a little slimmer, else it lies on it in spots */
const SLIM = BODY.replace('int farLimb', 'farP -= farN * 0.022;\nint farLimb');
export const vertexSource = (source, depth, cloth = false) => { const s = (cloth ? CLOTH_OUT : '') + HEAD + (depth ? '' : PAINT + NIGHT) + source; return depth ? s.replace('#include <begin_vertex>', `${SLIM}\nvec3 transformed = farP;`) : s.replace('#include <beginnormal_vertex>', `${BODY}${colour(cloth)}\nvec3 objectNormal = farN;`).replace('#include <begin_vertex>', 'vec3 transformed = farP;'); };
export function fragmentSource(source, cloth = false) {
  const s = { fragmentShader: `varying vec3 vFar; varying vec4 vSoft; varying float vHead; flat varying float vFade; varying vec4 vFace; varying vec2 vLook; varying vec3 vTan;\nuniform sampler2D uFaces; uniform float uRows;\n${GRID}${FACES}${cloth ? CLOTH_OUT + FABRIC : ''}${source}`.replace('#include <color_fragment>', 'if (vFade > 1.5 ? farGrid() >= vFade - 2.0 : farGrid() < vFade) discard;\ndiffuseColor.rgb = vFar;\nfarFace(diffuseColor.rgb);' + (cloth ? '\ndiffuseColor.rgb = farDress(diffuseColor.rgb);' : ''))
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, normalize(normalize(vViewPosition) + (viewMatrix * vec4(0.0, 0.5, 0.0, 0.0)).xyz), vSoft.w));')
    // As near: no shadow of the hair on the face
    .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replaceAll('receiveShadow', '( receiveShadow && vHead < 0.5 )')) }; soft(s, 'vSoft.rgb'); return s.fragmentShader;
}
/** Factors 0 … 16 as one whole number of 24 bits */
export const shade = (c) => { const b = c.map((x) => max(0, min(255, round(255 * Math.sqrt(max(0, x) / 16))))); return max(1, b[0] + b[1] * 256 + b[2] * 65536); };

/** @param {Record<string, any>} u @param {boolean} depth */
function material(u, depth) {
  const m = depth ? new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }) : new T.MeshStandardMaterial({ roughness: 0.82, side: T.DoubleSide });
  const cloth = !depth && !!u.uCloth;
  m.userData.uniforms = u; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = vertexSource(s.vertexShader, depth, cloth); if (!depth) s.fragmentShader = fragmentSource(s.fragmentShader, cloth); }; m.customProgramCacheKey = () => `far people ${depth} ${cloth}`; return m;
}

// ---------------------------------------------------------------- everybody of one version

class Pool {
  constructor(parent, level, u, capacity = 64) {
    this.count = 0; this.capacity = 0; this.parent = parent; this.each = TRIANGLES[level] * 3; this.uniforms = { ...u, uEach: { value: this.each } }; this.material = material(this.uniforms, false); this.depth = material(this.uniforms, true); this.mesh = null; this.reserve(capacity);
  }
  reserve(n) {
    if (n <= this.capacity) return; const cap = max(n, this.capacity * 2), grow = (a, k) => { const b = new Float32Array(cap * k); if (a) b.set(a); return b; }, old = this.mesh, g = new T.BufferGeometry();
    for (const [name, k] of [['matrix', 16], ['align', 1], ['anim', 4], ['from', 4], ['who', 4]]) this[name] = grow(this[name], k); const shared = (a, k) => new T.InstancedBufferAttribute(a, k).setUsage(T.DynamicDrawUsage);
    // The corners come from the texture; the places here only say how many there are
    g.setAttribute('position', old ? old.geometry.attributes.position : new T.BufferAttribute(new Uint8Array(this.each * 3), 3)); g.setAttribute('normal', g.attributes.position);
    g.setAttribute('aAlign', shared(this.align, 1)); g.setAttribute('aAnim', shared(this.anim, 4)); g.setAttribute('aFrom', shared(this.from, 4)); g.setAttribute('aWho', shared(this.who, 4));
    const m = this.mesh = new T.InstancedMesh(g, this.material, 0); m.instanceMatrix = shared(this.matrix, 16); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.customDepthMaterial = this.depth; m.name = 'far people'; this.changing = [g.attributes.aAlign, g.attributes.aAnim, g.attributes.aFrom, g.attributes.aWho, m.instanceMatrix]; this.capacity = cap; this.parent.add(m); if (old) { this.dress?.(m); old.removeFromParent(); old.geometry.dispose(); old.dispose(); }
  }
  /** As in folk/instances.js, which fills anim and from */
  add(x, y, z, sin, cos, sx, sy, sz, align) {
    if (this.count >= this.capacity) this.reserve(this.count + 1); const i = this.count++, m = this.matrix, k = i * 16;
    m[k] = cos * sx; m[k + 1] = 0; m[k + 2] = -sin * sx; m[k + 5] = sy; m[k + 8] = sin * sz; m[k + 10] = cos * sz; m[k + 12] = x; m[k + 13] = y; m[k + 14] = z; m[k + 15] = 1; this.align[i] = align; return i;
  }
  /** The last one once more, in another pool */
  copy(o) { const i = o.count - 1; if (this.count >= this.capacity) this.reserve(this.count + 1); const j = this.count++; for (const [a, k] of [['matrix', 16], ['align', 1], ['anim', 4], ['from', 4], ['who', 4]]) for (let q = 0; q < k; q++) this[a][j * k + q] = o[a][i * k + q]; return j; }
  end() { this.mesh.count = this.count; this.mesh.visible = this.count > 0; if (this.count) for (const a of this.changing) { a.clearUpdateRanges(); a.addUpdateRange(0, this.count * a.itemSize); a.needsUpdate = true; } }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.dispose(); this.material.dispose(); this.depth.dispose(); }
}

/** Both atlases use the same ordering. Low only requests the smaller face atlas. */
async function atlasOf(tier, clothes = false) {
  const file = clothes ? 'far-cloth.webp' : `far-faces${REACH[tier] ? '' : '-1'}.webp`, r = await fetch(new URL(`${files.base}${file}`, document.baseURI)); if (!r.ok) throw new Error(`no ${file}`);
  return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
/** The lowest quality only draws the light level, which has a small file of its own */
const fileOf = (tier) => (REACH[tier] ? 'far.bin' : 'far-1.bin'), bytesOf = async (tier) => { const file = fileOf(tier), r = await fetch(new URL(`${files.base}${file}`, document.baseURI)); if (!r.ok) throw new Error(`no ${file}`); return new Uint8Array(await r.arrayBuffer()); };

/**
 * @param {T.Object3D} root @param {{ tier: string, shadow?: boolean, shadowFar?: number, source?: (() => Promise<Uint8Array>) | null, picture?: (() => Promise<any>) | null, garments?: (() => Promise<any>) | null }} o source: bytes of far.bin or far-1.bin, picture: the faces (tests)
 */
export function createFar(root, { tier, shadow = true, shadowFar = 60, source = typeof document === 'undefined' ? null : () => bytesOf(tier), picture = typeof document === 'undefined' ? null : () => atlasOf(tier), garments = typeof document === 'undefined' ? null : () => atlasOf(tier, true) }) {
  if (!source) return null;
  const most = REACH[tier] ?? 0, who = new Map(), stats = { medium: 0, low: 0, cast: 0, failed: false, ready: false, faces: false, clothes: false }; /** @type {Pool[]} */ let pools = []; let textures = [], people = null, gone = false;
  const fail = (e) => { stats.failed = true; console.warn(`[far] people stay simple in the distance (${e.message})`); };
  const ready = source().then(open).then((file) => { if (!gone) use(file); }).catch(fail);
  function use(file) {
    people = file.people; people.forEach((p, i) => who.set(p.name, { index: i, height: p.height, as: p.robe ? 'priest' : '' }));
    const atlas = (get, key) => {
      const map = { value: /** @type {T.Texture | null} */ (null) }, rows = { value: 0 };
      if (get) get().then((image) => {
        if (gone) { image.close?.(); return; }
        const t = new T.Texture(image); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
        t.addEventListener('dispose', () => image.close?.());
        t.needsUpdate = true; textures.push(t); map.value = t; rows.value = Math.ceil(file.people.length / FACE.across); stats[key] = true;
      }).catch((e) => console.warn(`[far] ${key} stay plain (${e.message})`));
      return [map, rows];
    };
    const [faces, rows] = atlas(picture, 'faces'), [cloth, clothRows] = atlas(most ? garments : null, 'clothes');
    const joints = jointTexture(file), pose = poseTexture(), all = [0, 1].map((l) => (l || most ? cornerTexture(file, l) : null)); textures.push(...[joints, ...all].filter(Boolean));
    const u = (l) => ({ uCorners: { value: all[l] }, uJoints: { value: joints }, uPoses: { value: pose }, uTime: folkTime, uFaces: faces, uRows: rows, ...(l ? {} : { uCloth: cloth, uClothRows: clothRows }) });
    const low = new Pool(root, 1, u(1)); pools = [most ? new Pool(root, 0, u(0)) : low, low, shadow && shadowFar ? new Pool(root, 1, u(1)) : null];
    const cast = pools[2]; if (cast) { cast.dress = (m) => { m.castShadow = true; m.receiveShadow = false; m.onBeforeShadow = () => { m.count = cast.count; }; m.onAfterShadow = () => { m.count = 0; }; }; cast.dress(cast.mesh); }
    stats.ready = true;
  }
  const write = (pool, w, tint, night) => { const i = (pool.count - 1) * 4, a = pool.who; a[i] = w.index + 128 * (night + 1); a[i + 1] = tint.packed[0]; a[i + 2] = tint.packed[1]; a[i + 3] = tint.packed[2]; };
  return {
    stats, ready, /** metres, may be changed for pictures */ reach: most, get pools() { return [...new Set(pools)].filter(Boolean); },
    has: (person) => who.has(person),
    begin() { for (const p of pools) if (p) p.count = 0; },
    /**
     * Old people have no stick and soldiers no sword in the hand as near by, so they move like everybody else; long robes fold the hands.
     * @param {any} folk FolkInstances: knows the pose and what is in the hand @param {any} c who() of cast.js @param {number} metres height of the citizen
     * @param {any} o as for folk.put @param {number} d metres from the camera at 40° @param {number} left sixteenths that are still drawn: the others belong to the figure from near
     * @returns {boolean} drawn
     */
    put(folk, c, x, y, z, yaw, metres, align, o, d, left = 16) {
      const w = who.get(c.person); if (!w || !pools.length) return false; if (left <= 0) return true;
      const tint = c.tint; if (!tint.packed) { const m = tint.wool ? lumOf(tint.wool) / tint.light : 1; tint.packed = [shade(tint.hair), shade(tint.skin), tint.wool ? shade(tint.wool.map((v) => v / m)) : 0]; }
      const [medium, low, cast] = pools, { reach } = this, first = d < reach ? medium : low, both = left >= 16 && medium !== low && d > reach - BAND && d < reach, scale = metres / w.height;
      first.tall = w.height / 1.75; const { type } = o; if (type !== 'child') o.type = w.as || 'man'; folk.put(x, y, z, yaw, scale, align, o, first); o.type = type; first.anim[first.count * 4 - 1] = ARMED.has(o.action) ? 1 : o.action.startsWith('surrender') ? 2 : 0; /* 2: no weapon at all */ write(first, w, tint, c.night ?? -1); const at = first.count * 4 - 2;
      if (cast && d < shadowFar && left > 7) cast.copy(first);
      if (left < 16) first.from[at] += 2 * (16 - left); else if (both) { const step = min(15, max(1, round((16 * (d - reach + BAND)) / BAND))); low.copy(first); first.from[at] += 2 * step; low.from[low.count * 4 - 2] += 2 * (32 + step); }
      return true;
    },
    end() { for (const p of new Set(pools)) p?.end(); if (pools[2]) { pools[2].mesh.count = 0; } stats.medium = pools[0] === pools[1] ? 0 : pools[0]?.count ?? 0; stats.low = pools[1]?.count ?? 0; stats.cast = pools[2]?.count ?? 0; },
    dispose() { gone = true; for (const p of new Set(pools)) p?.dispose(); for (const t of textures) t.dispose(); pools = []; },
  };
}
