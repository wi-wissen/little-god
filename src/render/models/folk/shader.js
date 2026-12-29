// The movement of people in the vertex shader. Angles come from the pose texture; reading between two texels blends
// time (x) and good with evil (y) for free. The depth material runs the same code, so shadows move along.

import * as T from 'three';
import { globalAlign } from '../../kit/index.js';
import { CHANNELS, FRAMES, JOINT, pose, ROWS, SHORT, texels } from './poses.js';
import { FACE_FRAGMENT, FACE_VERTEX } from './face.js';
import { features, KINDS, LOOKS, PAINT, paints, PEOPLES, traits } from './looks.js';
import { farSets } from './models.js';
import { headOf, sizeOf, styleOf } from './body.js';

/** Seconds, shared by all people. FolkInstances.begin(time) sets it. */
export const folkTime = { value: 0 };
export const HEIGHT = ROWS.length * CHANNELS * 2;

let texture = null;
/** Texture with all poses: x time, y (action, channel, evil or good). */
export function poseTexture() {
  if (texture) return texture;
  const data = new Uint16Array(FRAMES * HEIGHT * 4);
  ROWS.forEach(([name, style], r) => { for (let g = 0; g < 2; g++) for (let f = 0; f < FRAMES; f++) {
    texels(pose(name, f / FRAMES, g, style)).forEach((v, c) => v.forEach((x, i) => { data[(((r * CHANNELS + c) * 2 + g) * FRAMES + f) * 4 + i] = T.DataUtils.toHalfFloat(x); }));
  } });
  texture = new T.DataTexture(data, FRAMES, HEIGHT, T.RGBAFormat, T.HalfFloatType);
  texture.wrapS = T.RepeatWrapping;
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Columns of the texture of looks: three colours per paint, build, then one column per set of looks (which shapes show). */
export const PAINTS = Object.keys(PAINT).length, BUILD = PAINTS * 3, FACE = BUILD + 2, SETS = BUILD + 4;
let looks = null;
/** One row per type, people and variant. */
export function lookTexture() {
  if (looks) return looks;
  const sets = farSets(), width = SETS + 16 + sets.length, data = new Uint16Array(width * LOOKS * 4), c = new T.Color(), half = T.DataUtils.toHalfFloat;
  const put = (x, y, v) => v.forEach((q, i) => { data[(y * width + x) * 4 + i] = half(q); });
  for (let look = 0; look < LOOKS; look++) {
    const type = KINDS[Math.floor((look >> 2) / PEOPLES.length)], people = PEOPLES[(look >> 2) % PEOPLES.length], v = look & 3, t = traits(type, people, v), set = paints(people, v, type);
    // Children wear the cheerful colours
    const bright = (name, q = set[name][0]) => { c.set(q); return type === 'child' && ['main', 'under', 'trim'].includes(name) ? c.offsetHSL(0, 0.12, 0.03) : c; };
    for (const name in PAINT) { const [good, dye = good, dark = good, glow = 0] = set[name], x = PAINT[name] * 3; put(x, look, [...bright(name).toArray(), 0]); put(x + 1, look, [...bright(name, dye).toArray(), 0]); put(x + 2, look, [...c.set(dark).toArray(), glow]); }
    put(BUILD, look, [t.height, t.girth, t.hem, t.belly]);
    put(BUILD + 1, look, [sizeOf(type), headOf(type), SHORT[styleOf(type)]?.legs ?? 1, SHORT[styleOf(type)]?.arms ?? 1]);
    const { shape, kind } = features(type, people, v); put(FACE, look, shape); put(FACE + 1, look, kind);
    for (let i = 0; i < 16; i++) put(SETS + i, look, [(i >> v) & 1]);
    sets.forEach((list, i) => put(SETS + 16 + i, look, [list.has(look) ? 1 : 0]));
  }
  looks = new T.DataTexture(data, width, LOOKS, T.RGBAFormat, T.HalfFloatType);
  looks.needsUpdate = true;
  return looks;
}

const f = (x) => { const s = String(x); return /[.e]/.test(s) ? s : `${s}.0`; }, J = JOINT;

/*
 * aLimb: x limb (0 pelvis, 1 torso, 2 head, 3/4 left/right arm, 5/6 left/right leg, 7 skirt, 8 cloak, 9 animal leg,
 *   10 animal head, 11 wing, 12 animal body), y 1 = rigid with the forearm; pivot height of animals, z pivot z of animals,
 *   w thing in the hand or on the back (0 = body).
 * aTag: x paint, y column of the set of looks that show this shape, z size of the skeleton (0: take it from the look), w look added to that of the instance.
 * aAnim: row of the action, phase, speed · rate, visible thing (+ 0.5: own weapon or stick put away).
 * aFrom: row and phase of the previous action, its weight + 2 · sixteenths of the finest model (0: only one model is drawn), 1 + look + seed (0 … 1).
 * Without the instance attributes WebGL supplies (0, 0, 0, 1): standing, empty hands, the look of the geometry.
 */
export const HEAD = `
attribute vec4 aLimb;
attribute vec4 aTag;
attribute vec3 aEvil;
uniform sampler2D uPoses;
uniform sampler2D uLooks;
uniform float uTime;
uniform float uAlign;
varying float vAlign;
varying float vGlow;
#ifdef USE_INSTANCING
attribute float aAlign;
attribute vec4 aAnim;
attribute vec4 aFrom;
#else
const vec4 aAnim = vec4(0.0, 0.0, 0.0, 1.0);
const vec4 aFrom = vec4(0.0, 0.0, 0.0, 1.0);
#endif
float folkWeight() { return mod(aFrom.z, 2.0); }
float folkFade() { return floor(aFrom.z * 0.5) / 16.0; }
float folkSeed() { return fract(aFrom.w); }
vec4 folkLook(float column) { return texelFetch(uLooks, ivec2(int(column + 0.5), int(aTag.w + floor(aFrom.w) - 0.5)), 0); }
// Children: short legs hang from the hip, short arms from the shoulder; hands and tools keep their size
float folkLeg(float y, float k) { return max(y, ${f(J.hipY)} - (${f(J.hipY)} - y) * k); }
mat3 folkX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 folkY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 folkZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
void folkTurn(inout vec3 p, inout vec3 n, vec3 o, mat3 m) { p = o + m * (p - o); n = m * n; }
float folkPhase() { return aAnim.y + uTime * aAnim.z; }
vec4 folkRow(float row, float phase, float channel) {
  return textureLod(uPoses, vec2(phase + ${f(0.5 / FRAMES)}, ((row * ${f(CHANNELS)} + channel) * 2.0 + 0.5 + vAlign) / ${f(HEIGHT)}), 0.0);
}
vec4 folkAngles(float channel) {
  vec4 a = folkRow(aAnim.x, folkPhase(), channel);
  float w = folkWeight();
  return w > 0.001 ? mix(a, folkRow(aFrom.x, aFrom.y, channel), w) : a;
}
void folkAnimal(inout vec3 p, inout vec3 n) {
  float limb = aLimb.x, row = aAnim.x, t = 6.28318 * (folkPhase() + folkSeed()), go = row > 0.5 && row < 2.5 ? row : 0.0;
  bool down = aAnim.w < 0.0, still = row < 0.5;
  vec3 pivot = vec3(0.0, aLimb.y, aLimb.z);
  if (limb > 11.5) { p.y += 0.02 * go * abs(sin(t)); return; }
  if (limb > 10.5) { folkTurn(p, n, pivot, folkZ(sign(p.x) * (0.15 + 0.95 * sin(uTime * 17.0 + folkSeed() * 60.0)))); return; }
  if (limb > 9.5) { folkTurn(p, n, pivot, folkX(still ? 0.75 + 0.12 * sin(uTime * 2.6 + folkSeed() * 40.0) : 0.1 * sin(t * 2.0))); p.y += 0.02 * go * abs(sin(t)); return; }
  float a = go > 0.0 ? sin(t + (p.x * p.z > 0.0 ? 0.0 : 3.14159)) * (go > 1.5 ? 0.8 : 0.42) : still || down ? 0.0 : 0.35 * sin(uTime * 13.0 + p.x * 20.0 + p.z * 9.0);
  folkTurn(p, n, pivot, folkX(a));
}
void folkPose(inout vec3 p, inout vec3 n, float evil) {
  float limb = aLimb.x, thing = floor(abs(aAnim.w));
  if (folkLook(${f(SETS)} + aTag.y).x < 0.5) { p = vec3(0.0); return; }
  vec4 build = folkLook(${f(BUILD)});
  if (limb > 8.5) { folkAnimal(p, n); p *= build.x; if (aAnim.w < 0.0) { folkTurn(p, n, vec3(0.0, 0.2, 0.0), folkZ(1.5)); } return; }
  float base = 1.0, size = aTag.z;
  vec2 trunk = folkLook(${f(BUILD + 1)}).zw;
  if (size > 0.0) base = size;
  else { vec2 own = folkLook(${f(BUILD + 1)}).xy; size = own.x; if (aLimb.x > 1.5 && aLimb.x < 2.5) p = vec3(p.x, p.y - 1.49, p.z) * own.y + vec3(0.0, 1.49, 0.0); }
  size *= build.x;
  p /= base;
  #ifdef FOLK_CLOSE
  folkFine(p, folkLook(${f(BUILD + 1)}).y);
  #endif
  if (aLimb.w > 0.5 && (aLimb.w > 9.5 && aLimb.w < 10.5 ? fract(aAnim.w) > 0.25 : abs(aLimb.w - thing) > 0.25 || (thing > 10.5 && fract(folkPhase()) > 0.73))) { p = vec3(0.0, 0.95, 0.0) * size; return; }
  vec3 raw = p;
  float elbow = ${f(J.shoulder[1])} - (${f(J.shoulder[1])} - ${f(J.elbow)}) * trunk.y;
  if (limb > 2.5 && limb < 4.5) p.y = aLimb.w > 0.5 ? p.y + (1.0 - trunk.y) * (${f(J.shoulder[1])} - 0.8) : p.y < 0.87 ? p.y + (1.0 - trunk.y) * (${f(J.shoulder[1])} - 0.87) : max(p.y, ${f(J.shoulder[1])} - (${f(J.shoulder[1])} - p.y) * trunk.y);
  if (limb > 2.5 && limb < 4.5) p.x += sign(p.x) * ${f(J.shoulder[0])} * (build.y - 1.0);
  else if (limb < 1.5 || limb > 6.5) p.xz *= build.y;
  if (limb > 6.5 && limb < 7.5) p.y = ${f(J.pelvis)} - (${f(J.pelvis)} - p.y) * mix(1.0, build.z, aLimb.y * (1.0 - evil));
  if (limb > 0.5 && limb < 1.5 || limb > 6.5 && limb < 7.5) p.z += build.w * (1.0 - evil) * smoothstep(-0.02, 0.1, p.z) * smoothstep(1.32, 1.12, p.y) * smoothstep(0.55, 0.9, p.y);
  float side = limb > 4.5 ? (limb < 5.5 ? 1.0 : -1.0) : (limb < 3.5 ? 1.0 : -1.0), up = smoothstep(0.92, 1.2, p.y);
  vec4 root = folkAngles(0.0), spine = folkAngles(1.0), head = folkAngles(2.0);
  #ifdef FOLK_CLOSE
  head.yx += folkHead();
  #endif
  if (limb > 1.5 && limb < 2.5) folkTurn(p, n, vec3(0.0, ${f(J.neck)}, 0.0), folkY(head.y) * folkX(head.x) * folkZ(head.z));
  else if (limb > 2.5 && limb < 4.5) {
    vec4 a = folkAngles(limb);
    vec3 s = vec3(side * ${f(J.shoulder[0])}, ${f(J.shoulder[1])}, 0.0);
    folkTurn(p, n, vec3(s.x, elbow, 0.0), folkX(-a.w * max(aLimb.y, smoothstep(${f(J.elbow + 0.06)}, ${f(J.elbow - 0.06)}, raw.y))));
    // The sleeve grows out of the chest: swinging turns it as a whole, spreading bends it further out only
    float w = aLimb.w > 0.5 ? 1.0 : smoothstep(0.0, 1.0, (abs(raw.x) - 0.1) / 0.1 + max(0.0, (1.3 - raw.y) / 0.06));
    s.x += side * ${f(J.shoulder[0])} * (build.y - 1.0);
    folkTurn(p, n, s, folkX(-a.x) * folkZ(side * a.y * w) * folkY(-side * a.z * w));
    up = 1.0;
  } else if (limb > 4.5 && limb < 6.5) {
    vec4 l = folkAngles(limb);
    vec3 h = vec3(side * ${f(J.hip)}, folkLeg(${f(J.ankle)}, trunk.x), 0.0);
    p.y = folkLeg(p.y, trunk.x);
    float knee = smoothstep(${f(J.knee + 0.06)}, ${f(J.knee - 0.06)}, raw.y);
    if (raw.y < 0.12) folkTurn(p, n, h, folkX(-l.w));
    h.y = folkLeg(${f(J.knee)}, trunk.x);
    folkTurn(p, n, h, folkX(l.z * knee));
    h.y = ${f(J.hipY)};
    folkTurn(p, n, h, folkX(-l.x) * folkZ(side * l.y));
  } else if (limb > 6.5) {
    // Cloth follows both legs: in front the leading one, at the back the trailing one
    vec4 l = folkAngles(5.0), r = folkAngles(6.0);
    float s = smoothstep(-0.13, 0.13, p.x), front = clamp(p.z * 7.0, -1.0, 1.0), y0 = p.y;
    p.y = folkLeg(p.y, trunk.x);
    vec4 m = mix(r, l, s);
    float a = mix(m.x, front > 0.0 ? max(l.x, r.x) : min(l.x, r.x), abs(front) * 0.9) * (front > 0.0 ? 1.1 : 1.0), sway = 0.02 * sin(uTime * 2.1 + folkSeed() * 50.0 + p.x * 6.0);
    if (limb > 7.5) {
      // Cloak: hangs from the shoulders and trails behind the legs
      a = min(0.0, a * 0.55) - 0.05 - sway * 1.5 + root.z * 0.6;
      // Below the hips it falls straight down however far the back is bent
      folkTurn(p, n, vec3(0.0, 0.98, -0.17), folkX(-max(0.0, spine.y - 0.15) * smoothstep(1.02, 0.85, y0)));
      folkTurn(p, n, vec3(0.0, 1.38, -0.08), folkX(-a * smoothstep(1.4, 0.7, y0)));
    } else {
      float k = front > 0.0 ? m.z : min(l.z, r.z) * 0.8 + m.z * 0.2;
      folkTurn(p, n, vec3(p.x, folkLeg(${f(J.knee)}, trunk.x), 0.02), folkX(k * 0.85 * smoothstep(${f(J.knee + 0.1)}, ${f(J.knee - 0.1)}, y0)));
      folkTurn(p, n, vec3(0.0, ${f(J.hipY)}, 0.0), folkX((sway - a) * smoothstep(${f(J.hipY + 0.05)}, ${f(J.hipY - 0.3)}, y0)));
      p.x += sign(p.x) * abs(mix(r.y, l.y, s)) * max(0.0, ${f(J.hipY)} - p.y);
      up = 0.0;
    }
  }
  if (limb < 0.5 || (limb > 4.5 && limb < 7.5)) up = 0.0;
  if (limb > 7.5 || (limb > 1.5 && limb < 2.5)) up = 1.0;
  if (up > 0.0) folkTurn(p, n, vec3(0.0, ${f(J.spine)}, 0.0), folkY(spine.z * up) * folkX(spine.y * up) * folkZ(spine.w * up));
  folkTurn(p, n, vec3(0.0, ${f(J.pelvis)}, 0.0), folkY(spine.x) * folkX(root.z + head.w * 6.28318 * fract(folkPhase())) * folkZ(root.w));
  p.yz += root.xy;
  if (head.w < 0.01 && root.x > -0.95) p.y = max(p.y, 0.004 + 0.004 * aLimb.x);
  p *= size;
}
`;

const ALIGN = `
#ifdef USE_INSTANCING
vAlign = aAlign;
#else
vAlign = uAlign;
#endif
float folkEvil = 1.0 - smoothstep(0.15, 0.75, vAlign);
vec3 folkP = position + aEvil * folkEvil;
`;

/** Every person has slightly different cloth, skin and hair: the seed mixes the two natural colours of each paint. */
const COLOUR = `
{
  float good = ALIGN_VALUE;
  #ifdef FOLK_CLOSE
  // A colour that runs into the next one: first paint + 128 · second paint + share
  float two = floor(aTag.x / 128.0), first = floor(aTag.x - two * 128.0);
  vec4 c = folkDye(first, good);
  if (two > 0.0) c = mix(c, folkDye(two, good), fract(aTag.x));
  vFace = aFace; vMood = aMood;
  vWho = vec4(aTag.w + floor(aFrom.w) - 1.0, folkSeed(), floor(aGaze.z * 0.5) / 15.0, folkFade() > 0.0 ? folkFade() : 1.0);
  float beat = uTime * 0.23 + folkSeed() * 17.0, blink = max(smoothstep(0.022, 0.008, abs(fract(beat) - 0.5)), smoothstep(0.022, 0.008, abs(fract(beat * 0.61 + 0.3) - 0.5)));
  vGaze = vec4(clamp((aGaze.xy - folkHead() * vec2(1.0, -1.0)) / vec2(0.55, 0.5), -1.0, 1.0), 0.0, max(aGaze.w, blink));
  #else
  vec4 c = folkDye(aTag.x, good);
  vFade = folkFade();
  #endif
  vColor.rgb = c.rgb;
  vGlow = c.w;
  #ifdef USE_INSTANCING_COLOR
  vColor.rgb *= instanceColor.rgb;
  #endif
}
`;
const DYE = `
vec4 folkDye(float paint, float good) {
  float dye = fract(sin(folkSeed() * 91.7 + paint * 1.7) * 437.5);
  vec4 dark = folkLook(paint * 3.0 + 2.0);
  return vec4(mix(dark.rgb, mix(folkLook(paint * 3.0).rgb, folkLook(paint * 3.0 + 1.0).rgb, dye), smoothstep(0.08, 0.85, good)), dark.w * (1.0 - good));
}
`;
// The head takes a good part of a turn, the eyes the rest; it fades in with the model
const TURN = `
vec2 folkHead() { float k = folkFade() > 0.0 ? folkFade() : 1.0; return k * vec2(0.62 * clamp(aGaze.x, -1.1, 1.1), -0.55 * clamp(aGaze.y, -0.8, 0.8)); }
`;
// Both models are drawn in the metre where one takes over from the other, each on the pixels the other leaves out
const DITHER = `
float folkGrid() { ivec2 q = ivec2(gl_FragCoord.xy) & 3; int a = q.x ^ q.y; return (float(((a & 1) << 3) | ((q.y & 1) << 2) | (a & 2) | ((q.y & 2) >> 1)) + 0.5) / 16.0; }
`;

const NAMES = { FACE_COLUMN: f(FACE), PAINT_IRIS: f(PAINT.iris), PAINT_LIP: f(PAINT.lip), PAINT_BEARD: f(PAINT.beard), PAINT_THREAD: f(PAINT.thread) };
const fill = (s) => s.replace(/FACE_COLUMN|PAINT_[A-Z]+/g, (k) => NAMES[k]);

/** @param {'near'|'close'|'depth'} kind */
function patch(m, kind) {
  const u = { uPoses: { value: poseTexture() }, uLooks: { value: lookTexture() }, uTime: folkTime, uAlign: globalAlign };
  m.userData.uniforms = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = vertexSource(s.vertexShader, kind === 'depth', kind === 'close');
    if (kind !== 'depth') s.fragmentShader = fragmentSource(s.fragmentShader, kind === 'close');
  };
  m.customProgramCacheKey = () => `folk ${kind}`;
  return m;
}

/** Built-in vertex shader with the movement put in. */
export function vertexSource(source, depth, close) {
  const body = `${ALIGN}\nvec3 folkN = ${depth ? 'vec3(0.0, 1.0, 0.0)' : 'normal'};\nfolkPose(folkP, folkN, folkEvil);`;
  const head = close ? HEAD.replace('void folkAnimal', () => `${fill(FACE_VERTEX)}${TURN}void folkAnimal`) : HEAD;
  let v = (close ? '#define FOLK_CLOSE\n' : '') + head + (depth ? '' : `${DYE}${close ? 'varying vec3 vColor;\n' : 'flat varying float vFade;\n'}`) + source;
  if (depth) return v.replace('#include <begin_vertex>', `${body}\nvec3 transformed = folkP;`);
  v = v.replace('#include <color_vertex>', COLOUR.replace('ALIGN_VALUE', '(\n#ifdef USE_INSTANCING\naAlign\n#else\nuAlign\n#endif\n)'));
  return v.replace('#include <beginnormal_vertex>', `${body}\nvec3 objectNormal = folkN;`).replace('#include <begin_vertex>', 'vec3 transformed = folkP;');
}

/** Built-in fragment shader with glow, dither and, for the finest model, faces and cloth. */
export function fragmentSource(source, close) {
  const s = `varying float vAlign; varying float vGlow;\n${close ? 'varying vec3 vColor;\n' + fill(FACE_FRAGMENT) : 'flat varying float vFade;\n'}${DITHER}${source}`;
  if (!close) return s.replace('vec3 totalEmissiveRadiance = emissive;', 'if (folkGrid() < vFade) discard;\nvec3 totalEmissiveRadiance = vColor.rgb * vGlow;');
  return s.replace('vec3 totalEmissiveRadiance = emissive;', 'if (folkGrid() > vWho.w) discard;\nvec3 folkGlow = vColor.rgb * vGlow, totalEmissiveRadiance = vec3(0.0);')
    .replace('#include <color_fragment>', 'diffuseColor.rgb = folkSurface(vColor.rgb, folkGlow);\ntotalEmissiveRadiance = folkGlow;')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.3, folkWet);');
}

const made = {}, standard = (o) => new T.MeshStandardMaterial({ ...o, roughness: 0.86, side: T.DoubleSide });
/** One material for all people and small animals. */
export const folkMaterial = () => (made.near ??= patch(standard({ vertexColors: true }), 'near'));
/** The same light for the finest model, with a living face. It declares vColor itself: the attribute `color` would be one too many. */
export const closeMaterial = () => (made.close ??= patch(standard(), 'close'));
export const folkDepth = () => (made.depth ??= patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), 'depth'));
