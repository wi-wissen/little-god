// The ground: height map as chunks, colours computed in the shader for a good and an evil land, blended per place. Evil: a barren moor in the rain.

import * as T from 'three';
import { canvasTextures } from '../kit/index.js';
import { LandMesh } from './landMesh.js';
import { GRID } from '../../sim/terrain.js';
import { dressGround } from '../nature/land.js';
import { surfacesWanted } from '../models/surfaces.js';
import { createWays } from '../nature/ways.js';
import { AFAR_GLSL, createAfar } from '../nature/afar.js';
import { lookOf } from '../nature/looks.js';
import { MEADOW_GLSL, meadowUniforms, swardUniforms } from '../nature/meadow.js';
import { GUST_GLSL, windUniforms } from '../nature/wind.js';
import { RINGS_GLSL, SEA_GLSL, seaUniforms } from '../nature/sea.js';
import { createSlopeMap } from './slopeMap.js';
import { FREE_GLSL, MIST_GLSL, glsl, patchShader } from './landscapeShared.js';

export const MASK_N = 512;
const TRAIL_N = 256;

const VERT = [
  ['#include <common>', `varying vec3 vLandPos;
#ifdef LAND_DETAIL
varying float vGust;
${GUST_GLSL}
#endif`],
  ['#include <begin_vertex>', 'vLandPos = position;\n#ifdef LAND_DETAIL\nvGust = windGust( position.xz ); // soft enough for the corners of the ground\n#endif'],
];

const HEAD = `
varying vec3 vLandPos;
uniform sampler2D uAlignMap; uniform float uLandSize;
uniform sampler2D uMask; uniform sampler2D uTurf; uniform sampler2D uSlope;
uniform float uLandTime; uniform float uSnowLine;
uniform float uRing; uniform float uDew; // mist of the morning
// Colours of the land (nature/looks.js): dark and light tones; patch: herbs and flowers seen from afar, a = share
${MEADOW_GLSL}
uniform vec3 uSand[2]; uniform vec3 uStone[2]; uniform vec3 uSoil; uniform float uAshes; uniform vec3 uAshAt; uniform vec3 uPath;
const mat2 LAND_ROT = mat2(0.8, 0.6, -0.6, 0.8);
${FREE_GLSL}
${MIST_GLSL}
#ifdef LAND_DETAIL
varying float vGust;
uniform vec4 uWind;
#endif
uniform vec3 uLo; uniform vec3 uMid; uniform sampler2D uTrail; // r: trampled, g: how near to houses, b: how grey slabs are here, a: how light
#ifdef LAND_DETAIL
uniform sampler2D uBase; // r: metres to the next wall, −2 … 6, g: paving of a building
#endif
vec4 landHash(vec2 c) {
  vec4 q = vec4(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)), dot(c, vec2(419.2, 371.9)), dot(c, vec2(73.7, 157.1)));
  return fract(sin(q) * 43758.5453);
}
const float PAVE = 0.62; // metres from stone to stone
// 0.78 in the middle of a road, 0.64 a metre beside it, 0.5 at its edge; it wanders a little, and corners are arcs.
float laneOf(vec2 p, vec4 mid) {
  vec2 at = (p + (mid.rb - 0.5) * 1.8) / uLandSize;
#ifdef LAND_DETAIL
  vec2 s = vec2(0.7, -0.7) / 512.0;
  float lane = 0.25 * (texture2D(uMask, at + s.xx).r + texture2D(uMask, at + s.xy).r + texture2D(uMask, at + s.yx).r + texture2D(uMask, at + s.yy).r);
#else
  float lane = texture2D(uMask, at).r;
#endif
  return lane;
}
#ifdef LAND_DETAIL
${AFAR_GLSL}
${RINGS_GLSL}
${SEA_GLSL}
uniform float uNet; // light playing on the ground of shallow water
#endif
`;

// Runs in place of the plain material colour. Every layer has a good and an evil colour; e = 0 good … 1 evil.
const COLOR = `
vec2 lq = vLandPos.xz;
float lh = vLandPos.y;
vec2 lr = LAND_ROT * lq;
float landAlign = texture2D(uAlignMap, lq / uLandSize).r;
vec4 mask = texture2D(uMask, lq / uLandSize);
#ifdef LAND_DETAIL
vec4 base = texture2D(uBase, lq / uLandSize);
#endif
float wall = 2.0 - 4.0 * mask.a; // metres to the next one, at most 2
vec4 big = texture2D(uNoise, lq * 0.0031 + 0.13);
// The choice between the copies must change slowly and evenly, or the ground looks like creased cloth
vec4 mid = freeTexture(uNoise, lr * 0.029, textureLod(uNoise, lq * 0.0021 + 0.37, 4.0).r * 0.6);
// Fine patterns fade out before their repetition could show as rows
float eye = length(vViewPosition);
float close = 1.0 - smoothstep(45.0, 150.0, eye);
float near = 1.0 - smoothstep(110.0, 270.0, eye);
#ifdef LAND_DETAIL
vec4 fine = vec4(0.5);
if (near > 0.002) fine = mix(fine, freeTexture(uNoise, lq * 0.21, mid.g), near); // not read where nothing of it is seen
#else
vec4 fine = mid.gbar;
#endif
float e = 1.0 - smoothstep(0.1, 0.5, landAlign);
e = clamp(e + (mid.g - 0.5) * 2.4 * e * (1.0 - e), 0.0, 1.0); // the border frays
float joy = smoothstep(0.5, 0.95, landAlign);
// Slope from the texture of the grid (slopeMap.js), not from the corners of the triangle
vec4 slope = texture2D(uSlope, (lq / uLandSize * ${(GRID - 1).toFixed(1)} + 0.5) / ${GRID.toFixed(1)});
// Outside of the land its mountains fall into the sea (rimSlope in landMesh.js): the texture knows nothing of that
vec2 rimAt = abs(lq / uLandSize - 0.5) - 0.5;
if (max(rimAt.x, rimAt.y) > 0.00001) {
  vec2 outward = rimAt.x > rimAt.y ? vec2(sign(lq.x - uLandSize * 0.5), 0.0) : vec2(0.0, sign(lq.y - uLandSize * 0.5));
  slope = mix(slope, vec4(outward * 0.86, 0.5, 0.5), smoothstep(0.0, 3.0, max(rimAt.x, rimAt.y) * uLandSize));
}
vec3 landN = vec3(slope.x, sqrt(max(0.0, 1.0 - dot(slope.xy, slope.xy))), slope.y);
float steep = slope.z + (mid.r - 0.5) * 0.07;
// From afar the pattern of the meadow is a little larger and calmer; what is seen there comes from nature/afar.js
float afar = smoothstep(110.0, 230.0, eye);
vec4 wide = mix(mid, texture2D(uNoise, lr * 0.0093 + 0.51), afar * 0.4);
#ifdef LAND_DETAIL
float distant = smoothstep(55.0, 125.0, eye) * uAfarOn, thick = 1.0, wood = 0.0;
vec4 tuffet = vec4(0.5), tuffet2 = vec4(0.5), painted = vec4(0.5, 0.5, 0.5, 0.0);
if (distant > 0.004) { tuffet = texture2D(uAfar, lq / 80.0 + (mid.rg - 0.5) * 0.03 + (fine.rg - 0.5) * 0.013); vec2 grown = texture2D(uAfarThick, lq / uLandSize).rg; thick = mix(grown.r, 1.0, e); wood = grown.g * (1.0 - e); if (eye > 130.0) tuffet2 = texture2D(uAfar, lr / 213.0 + 0.37); painted = texture2D(uAfarLand, lq / uLandSize); }
#endif

// Meadow in two tones, dry and lush places; evil: sodden olive and straw (nature/meadow.js, the grass takes its colour there, too)
float tone = toneOf(big, wide, fine);
float green = greenOf(lq, lh, big, wide);
vec3 meadow = meadowOf(tone, green, joy, big, wide, fine, mid.r, afar);
// Ash of the fires: around one place or on the edges of the land
float ashy = uAshAt.z > 0.0 ? 1.0 - smoothstep(0.55, 1.0, distance(lq, uAshAt.xy) / uAshAt.z + (big.r - 0.5) * 0.4) : smoothstep(165.0, 235.0, distance(lq, vec2(256.0)) + (big.r - 0.5) * 90.0);
meadow = mix(meadow, ${glsl('#6f6a66')}, uAshes * ashy * smoothstep(0.35, 0.6, mid.a * 0.5 + big.b * 0.2 + 0.2));
vec3 moor = moorOf(tone, big, wide, fine);
float swell = swellOf(lq);
meadow = swellTint(meadow, swell); moor = swellTint(moor, swell);
meadow *= shadeOf(tallOf(big, mid)); moor *= shadeOf(tallOf(big, mid));
vec3 col = mix(meadow, moor, e);

// Blades of grass at two scales, turned against each other so that nothing repeats visibly
float blades = mix(0.72, texture2D(uTurf, lq * 0.31).g, close) * 0.62 + mix(0.72, texture2D(uTurf, lr * 0.083).g, near) * 0.38;
col *= mix(1.0, blades * 1.3, 0.95);

#ifdef LAND_DETAIL
// Flowers where good was done and in a joyful land; they fade before they would flicker
float dense = joy * 0.3 * smoothstep(0.56, 0.72, mid.a) * (1.0 - e);
if (dense > 0.01) {
  vec2 fg = lr * 1.4;
  vec2 fc = floor(fg);
  vec4 fh = landHash(fc);
  float px = max(fwidth(lr.x), fwidth(lr.y)) * 1.4;
  float bloom = (1.0 - smoothstep(0.1, 0.17 + px * 0.5, length(fg - fc - 0.25 - 0.5 * fh.yz))) * (1.0 - smoothstep(0.35, 0.9, px)) * step(1.0 - dense, fh.x);
  vec3 petal = fh.w < 0.3 ? ${glsl('#ff5d73')} : (fh.w < 0.6 ? ${glsl('#ffd23f')} : (fh.w < 0.85 ? ${glsl('#fff4e4')} : ${glsl('#3fa7e0')}));
  col = mix(col, petal, bloom * smoothstep(0.9, 1.3, lh));
}
#endif

// Trampled paths where people really walk: flattened grass, then bare earth, winding and frayed. How well roads are kept comes beside it
vec2 onTrail = lq / uLandSize; vec4 trail = texture2D(uTrail, onTrail);
// Keep the crest of the trail at every distance. Only the transition from dirt to bent grass broadens.
float waySoftness = smoothstep(60.0, 270.0, eye);
float care = trail.g, pressed = 0.0, footway = 0.0, beside = 9.0;
if (trail.r > 0.05) {
  // The path is the crest of what is walked: how far away is it, across its direction? So it is a line of its own width, without steps from the cells
  vec2 px = vec2(2.0 / uLandSize, 0.0);
  float w = texture2D(uTrail, onTrail - px).r, o = texture2D(uTrail, onTrail + px).r, n = texture2D(uTrail, onTrail - px.yx).r, s = texture2D(uTrail, onTrail + px.yx).r;
  float xx = w + o - 2.0 * trail.r, zz = n + s - 2.0 * trail.r, xz = 0.25 * (texture2D(uTrail, onTrail + px.xx).r + texture2D(uTrail, onTrail - px.xx).r - texture2D(uTrail, onTrail + px.xy - px.yx).r - texture2D(uTrail, onTrail - px.xy + px.yx).r);
  float low = 0.5 * (xx + zz) - length(vec2(0.5 * (xx - zz), xz)); vec2 across = abs(low - xx) > abs(low - zz) ? vec2(xz, low - xx) : vec2(low - zz, xz);
  beside = 2.0 * abs(dot(0.5 * vec2(o - w, s - n), across)) / max(length(across) * max(-low, 0.0001), 0.000001);
  float there = smoothstep(0.012, 0.05, -low / trail.r), wide = 0.26 + 0.30 * smoothstep(0.2, 0.8, trail.r);
  float off = beside + ((fine.r - 0.5) * 0.7 + (fine.g - 0.5) * 0.45 + (mid.a - 0.5) * 0.4) * (1.0 - 0.5 * waySoftness);
  pressed = there * (1.0 - smoothstep(wide + 0.35, wide + 1.1, off)) * smoothstep(0.05, 0.12, trail.r);
  footway = there * (1.0 - smoothstep(wide - 0.08 - 0.24 * waySoftness, wide + 0.18 + 0.44 * waySoftness, off)) * smoothstep(0.22, 0.40, trail.r + (fine.a - 0.5) * 0.16);
}
// Evil: mud, thrown up at the edge
float ridge = e * pressed * (1.0 - footway) * smoothstep(0.2, 0.4, trail.r) * (1.0 - smoothstep(0.75, 1.15, beside));
col = mix(col, col * mix(vec3(1.16, 1.10, 0.90), vec3(0.78, 0.74, 0.70), e), pressed * 0.75);
col = mix(col, ${glsl('#7d6f58')} * (0.8 + 0.4 * fine.r), ridge * 0.6);

// Bare earth: trodden places, edges of slopes
// At the edge of a slope it is grey with small stones and lies in patches
float brink = smoothstep(0.07, 0.15, steep + (fine.g - 0.5) * 0.05) * (0.2 + 0.5 * smoothstep(0.4, 0.6, mid.g * 0.6 + fine.b * 0.4)), earth = max(max(mask.g * smoothstep(0.1, 0.55, mask.g + mid.a * 0.4), brink), footway * 0.92);
#ifdef LAND_DETAIL
// Do not sharpen the softened trail back into a line.
earth = crisp(earth, tuffet.b, distant * (1.0 - waySoftness * pressed));
#endif
vec3 clod = mix(uSoil, mix(uStone[0], uStone[1], 0.4 + 0.4 * fine.a), 0.6 * step(max(mask.g, footway), brink));
clod = mix(clod, mix(uSoil, uPath, 0.3) * vec3(0.58, 0.64, 0.68), footway); // trodden earth is dark and packed
vec3 soil = mix(clod, ${glsl('#382c25')}, e) * (0.78 + 0.44 * fine.r);
// The packed centre follows the light and shade of the surrounding earth.
soil *= 1.0 + waySoftness * footway * (0.42 * (mid.r - 0.5) + 0.28 * (big.g - 0.5));
col = mix(col, soil, earth);

// Sand, dark and shining where the sea touched it
float sand = 1.0 - smoothstep(0.55, 1.35, lh + (mid.r - 0.5) * 0.9 + (fine.g - 0.5) * 0.25);
sand = max(sand, duneOf(lq, mid, afar) * (0.75 + 0.25 * fine.r) * smoothstep(0.2, 0.6, lh));
#ifdef LAND_DETAIL
sand = crisp(sand, tuffet.b, distant * (1.0 - afar));
#endif
vec3 beach = mix(mix(uSand[0], uSand[1], mid.a), mix(${glsl('#5d5243')}, ${glsl('#494036')}, mid.a), e) * (0.9 + 0.2 * fine.a);
col = mix(col, beach, sand);
float wet = 1.0 - smoothstep(0.06, 0.38, lh + (mid.g - 0.5) * 0.16);
col *= 1.0 - 0.4 * wet;

// Rock in layers
// Near the snow, rock reaches a little over the edge of a cliff, frayed: snow does not hold there
float ragged = (mid.a - 0.5) * 0.16 + (fine.r - 0.5) * 0.1;
float cold = smoothstep(-6.0, 1.0, lh - uSnowLine);
float bare = mix(steep, max(steep, slope.w * 0.8 + ragged), cold);
// How the ground bends: above 0 on edges and crests, below in gullies and at the foot of a slope
float bend = 0.0;
#ifdef LAND_DETAIL
if (slope.w > 0.05) { vec2 at = (lq / uLandSize * ${(GRID - 1).toFixed(1)} + 0.5) / ${GRID.toFixed(1)}; vec2 px = vec2(${(1 / GRID).toFixed(8)}, 0.0);
  bend = texture2D(uSlope, at + px).x - texture2D(uSlope, at - px).x + texture2D(uSlope, at + px.yx).y - texture2D(uSlope, at - px.yx).y; }
#endif
// The beds of the rock are tilted and torn, so that they are no contour lines
float dip = lh + dot(lq, vec2(0.21, -0.13)) + (big.r - 0.5) * 14.0;
float layer = texture2D(uNoise, vec2(dip * 0.085 + mid.r * 0.16, big.g * 0.7)).a;
// Grass keeps to the ledges between them, not in the snow
float ledge = (0.5 - layer) * 0.17 * (1.0 - cold) * smoothstep(0.05, 0.14, bare) * (1.0 - smoothstep(0.3, 0.42, bare));
earth *= 1.0 - 0.85 * smoothstep(0.0, 0.05, ledge);
float rock = smoothstep(0.13, 0.23, bare - ledge + max(bend, 0.0) * 0.06);
float grain = texture2D(uNoise, vec2((lq.x + lq.y) * 0.041 + mid.g * 0.4, lh * 0.07 + mid.b * 0.1)).r;
float strata = smoothstep(0.3, 0.7, layer * 0.65 + grain * 0.35);
#ifdef LAND_DETAIL
rock = crisp(rock, tuffet.b, distant);
#endif
vec3 facet = vec3(0.0);
vec3 stone = mix(mix(uStone[0], uStone[1], strata), mix(${glsl('#36332f')}, ${glsl('#5a554c')}, strata), e);
#ifdef LAND_DETAIL
if (rock > 0.01) {
  // Only some faces show their beds; elsewhere the rock is torn from above to below, and water has left dark runs
  float shown = smoothstep(0.42, 0.62, big.a * 0.6 + mid.g * 0.4), a = abs(landN.x) / (abs(landN.x) + abs(landN.z) + 0.001);
  vec4 torn = mix(texture2D(uNoise, vec2(lq.x * 0.052 + mid.r * 0.10, lh * 0.011)), texture2D(uNoise, vec2(lq.y * 0.052 + mid.r * 0.10, lh * 0.011 + 0.4)), smoothstep(0.3, 0.7, a));
  vec3 plain = mix(mix(uStone[0], uStone[1], 0.25 + 0.6 * torn.r), mix(${glsl('#36332f')}, ${glsl('#5a554c')}, 0.25 + 0.6 * torn.r), e);
  stone = mix(plain, stone, 0.25 + 0.6 * shown) * (1.0 - 0.3 * smoothstep(0.54, 0.7, torn.a * 0.6 + mid.b * 0.4));
  // Broken into blocks of two sizes: every face leans its own way, cracks between them; bent by the noise, so that they are no bricks
  bool aside = abs(landN.x) > abs(landN.z); vec2 face = (aside ? vec2(lq.y, dip) : vec2(lq.x, dip)) + (mid.rg - 0.5) * 9.0 + (fine.rg - 0.5) * 1.1;
  vec2 g1 = face / vec2(6.4, 4.1); g1.x += fract(floor(g1.y) * 0.37) * 1.3; vec4 h1 = landHash(floor(g1)); vec2 f1 = fract(g1), g2 = face / vec2(2.3, 1.5) + 0.3; g2.x += fract(floor(g2.y) * 0.61) * 1.4; vec4 h2 = landHash(floor(g2) + 31.0); vec2 f2 = fract(g2);
  float broken = 1.0 - smoothstep(70.0, 210.0, eye), fineBroken = 1.0 - smoothstep(30.0, 85.0, eye);
  float crack = 1.0 - smoothstep(0.0, 0.25 + 0.5 * h1.z, min(min(f1.x, 1.0 - f1.x) * 6.4, min(f1.y, 1.0 - f1.y) * 4.1)), crack2 = 1.0 - smoothstep(0.0, 0.08 + 0.2 * h2.z, min(min(f2.x, 1.0 - f2.x) * 2.3, min(f2.y, 1.0 - f2.y) * 1.5));
  vec2 lean = (h1.xy - 0.5) * vec2(1.25, 0.95) * broken + (h2.xy - 0.5) * vec2(0.7, 0.6) * fineBroken * step(0.35, h2.w);
  facet = (aside ? vec3(0.0, lean.y, lean.x) : vec3(lean.x, lean.y, 0.0)) * rock;
  stone *= mix(1.0, mix(0.80, 1.18, h1.w), broken) * (1.0 - 0.42 * crack * broken) * (1.0 - 0.3 * crack2 * fineBroken * step(0.35, h2.w));
  // Gullies dark, crests light
  stone *= 1.0 - 0.5 * smoothstep(0.03, 0.4, -bend); stone += (uStone[1] * mix(0.55, 0.12, e)) * smoothstep(0.06, 0.5, bend);
}
#endif
#ifdef LAND_DETAIL
// Far away blocks and beds of the rock in their large form
vec4 crag = vec4(0.5);
if (rock > 0.01 && distant > 0.004) { crag = texture2D(uAfar, (vec2(abs(landN.x) > abs(landN.z) ? lq.y : lq.x, dip * 1.7) + (mid.rg - 0.5) * 5.0) / 125.0); stone *= 1.0 + distant * (1.0 * (crag.b - 0.42) + 0.5 * (crag.a - 0.5) - 0.26 * (1.0 - smoothstep(0.12, 0.30, crag.b))); }
#endif
col = mix(col, stone, rock);
// Debris below the rock: where the slope runs out
float scree = 0.0;
#ifdef LAND_DETAIL
// It comes down in tongues, some long, some missing, and grass grows between the stones
float tongue = texture2D(uNoise, lq * 0.047 + 0.19).g * 0.62 + mid.r * 0.38;
scree = smoothstep(0.16, 0.3, slope.w + (tongue - 0.5) * 0.3) * smoothstep(0.015, 0.05, slope.z) * smoothstep(0.44, 0.58, tongue - bend * 0.5 + (fine.a - 0.5) * 0.24) * smoothstep(0.36, 0.5, fine.g * 0.5 + fine.r * 0.5 + (tongue - 0.45)) * (1.0 - rock) * smoothstep(1.4, 2.6, lh);
col = mix(col, mix(uStone[0], uStone[1], 0.35 + 0.6 * fine.a) * mix(0.95, 0.42, e), scree * 0.85);
#endif

// Snow on the peaks, evil: wet and grey
// High up it clings to the ledges of steep rock too
float cling = smoothstep(10.0, 24.0, lh - uSnowLine + (mid.r - 0.5) * 12.0) * (0.15 + 0.4 * smoothstep(0.35, 0.65, grain * 0.5 + mid.a * 0.5));
float snow = smoothstep(-3.0, 3.0, lh - uSnowLine + (mid.r - 0.5) * 9.0) * (1.0 - smoothstep(0.17, 0.3, bare - cling)) * (1.0 - 0.6 * footway);
col = mix(col, mix(${glsl('#f3efe8')}, ${glsl('#8f8c85')}, e), snow);

// Roads, built or given by the land: irregular slabs in packed earth. Every stone is there as a whole or not at all, which its middle decides, so the edge is made of stones.
// Two worn ruts, moss and grass between them and in the joints; dense and tidy in town, with gaps far outside
// The road map is already filtered across seven cells. Far away it supplies the same
// centre line without the extra samples for close bends and individual stones.
float lane = mask.r;
if (waySoftness < 1.0) lane = mix(laneOf(lq, mid), lane, waySoftness);
float edge = lane + (mid.a - 0.5) * 0.16 + (fine.r - 0.5) * 0.22;
float road = smoothstep(0.36 - 0.15 * waySoftness, 0.46 + 0.21 * waySoftness, edge);
float rut = 0.0, slab = 0.0, wear = smoothstep(60.0, 165.0, eye);

vec3 slabTone = vec3(0.0), bed = vec3(0.0);
if (lane > 0.15) { // most of the land has none
  // Reuse the stone texture. Its soft channels break up the verge in patches
  // a few metres long, mostly outside town. The middle stays paved.
  vec4 paving = texture2D(uNoise, lq * 0.11);
  float growth = smoothstep(0.46, 0.66, 0.55 * paving.r + 0.45 * mid.g);
  float verge = wear * (1.0 - 0.65 * care) * (1.0 - smoothstep(0.38, 0.64, lane));
  road *= 1.0 - 0.85 * verge * growth;
  slabTone = mix(${glsl('#cfb68d')}, ${glsl('#756a5a')}, e) * (0.8 + 0.36 * smoothstep(0.08, 0.3, paving.b)) * mix(vec3(1.0), mix(vec3(0.80, 1.02, 1.42), vec3(0.92, 1.0, 1.14), e), trail.b) * (0.5 + 0.75 * trail.a);
  slabTone *= 1.0 + wear * (0.65 * (mid.r - 0.5) + 0.38 * (paving.g - 0.5));
  bed = mix(mix(uPath, uSoil, 0.4), ${glsl('#40362a')}, e) * (0.78 + 0.44 * fine.r);
}
#ifdef LAND_DETAIL
if (lane > 0.26) {
  float court = smoothstep(0.2, 0.7, base.g); // nobody drives there, and grass closes its rim
  rut = smoothstep(0.53, 0.59, lane) * (1.0 - smoothstep(0.65, 0.71, lane)) * (1.0 - court);
  float middle = smoothstep(0.68, 0.76, lane) * (1.0 - smoothstep(0.88, 0.95, lane)), lonely = smoothstep(0.46, 0.62, big.g * 0.5 + mid.b * 0.5) * (1.0 - care), close = 1.0 - smoothstep(55.0, 95.0, eye);
  float moss = clamp(middle * (0.75 - 0.45 * care) + 0.5 * lonely + 0.45 * (1.0 - smoothstep(0.40, 0.52, lane)) + (fine.b - 0.4) * 0.8, 0.0, 1.0) * (1.0 - 0.8 * rut);
  moss = max(moss * (1.0 - 0.6 * court * smoothstep(0.5, 0.6, lane)), 1.18 * court * (1.0 - smoothstep(0.50, 0.66, lane)));
  bed = mix(bed * (1.0 - 0.25 * rut), col, moss * 0.85);
  float whole = road * (0.86 - 0.24 * lonely - 0.10 * e);
  if (close > 0.01) {
    vec2 q = lq / PAVE + (fine.ga - 0.5) * 0.16, cell = floor(q), to = vec2(0.0); float d1 = 9.0, d2 = 9.0; vec4 own = vec4(0.0);
${[-1, 0, 1].flatMap((z) => [-1, 0, 1].map((x) => `    { vec2 c = cell + vec2(${x}.0, ${z}.0); vec4 s = landHash(c); vec2 v = c + 0.5 + (s.xy - 0.5) * 0.74 - q; float d = length(v) - 0.26 * s.z; if (d < d1) { d2 = d1; d1 = d; own = s; to = v; } else if (d < d2) d2 = d; }`)).join('\n')}
    float there = laneOf(lq + to * PAVE, mid), rim = 0.45 + (own.x - 0.5) * 0.15 + (mid.a - 0.5) * 0.12, gone = 0.05 + (1.0 - care) * (0.12 + 0.42 * lonely) + 0.12 * e + 0.12 * middle * (1.0 - care);
    float laid = step(rim, there) * step(gone, own.w), loose = step(0.29, there) * step(there, rim) * step(0.84, own.w), px = max(fwidth(lq.x), fwidth(lq.y)) / PAVE;
    // Stones at the rim are round, those inside fill their place up to the joint
    float inside = min((d2 - d1) * 0.5 - 0.035 - 0.03 * own.y, mix(0.62, 0.40, max(loose, 1.0 - smoothstep(rim, rim + 0.08, there))) + 0.2 * own.z - length(to) - 0.18 * loose);
    float seen = max(laid, loose) * smoothstep(-px, px + 0.03, inside);
    slab = mix(whole, seen, close);
    slabTone *= mix(1.0, (0.76 + 0.42 * own.y) * (1.0 - 0.16 * step(0.86, own.x)) * (0.86 + 0.14 * smoothstep(0.0, 0.16, inside)), close);
    slabTone = mix(slabTone, slabTone * mix(vec3(1.05, 0.98, 0.88), vec3(1.0, 0.97, 0.9), e), own.x);
    // Rounded shoulders, some stones lean
    vec2 out2 = -to / max(length(to), 0.05) * (1.0 - smoothstep(0.0, 0.15, inside)) * 0.55 + (own.xy - 0.5) * 0.16;
    facet += vec3(out2.x, 0.0, out2.y) * seen * close * (1.0 - smoothstep(25.0, 60.0, eye));
    road = max(road, seen * close);
  } else slab = whole;
  slabTone = mix(slabTone * (1.0 - 0.17 * rut), mix(slabTone, col, 0.55), 0.5 * moss * smoothstep(0.4, 0.6, mid.g * 0.5 + fine.a * 0.5));
  // The tracks stay compacted while grass takes root between them.
  slabTone = mix(slabTone, col, wear * 0.42 * middle * moss * (1.0 - court));
  slabTone *= 1.0 - wear * rut * (0.10 + 0.20 * mid.a);
  // Grass has closed over the bed where nobody drives
  road = max(slab, road * (1.0 - 0.7 * moss * (1.0 - rut)));
}
#else
slab = road;
#endif
// Keep stone, joints and ruts in the middle. Weathered stone takes on some of the
// local soil colour and shares the broad variations of the meadow and moor.
if (road > 0.0) {
  float weathering = 0.30 + 0.18 * (1.0 - care) + 0.24 * (mid.g - 0.5);
  vec3 dust = mix(uSoil, ${glsl('#504436')}, e) * (0.65 + 0.45 * tone);
  slabTone = mix(slabTone, dust, waySoftness * weathering);
}
col = mix(col, mix(bed, slabTone, slab), road);
// What stands on the ground darkens it: a narrow soft seam along the walls
float seam0 = (1.0 - smoothstep(0.0, 0.9, wall)) * 0.36 + (1.0 - smoothstep(0.2, 2.0, wall)) * 0.08;

// Scorched by fire
float scorch = smoothstep(0.1, 0.8, mask.b + (fine.r - 0.5) * 0.4 * step(0.02, mask.b));
col = mix(col, ${glsl('#29231f')} * (0.8 + 0.5 * fine.a), scorch * 0.9);

// Light playing on the ground of shallow water: two nets that cross
#ifdef LAND_DETAIL
if (lh < 0.0 && lh > -4.0 && uNet > 0.01) {
  float net = min(texture2D(uNoise, lq * 0.121 + vec2(uLandTime * 0.011, uLandTime * 0.007)).b, texture2D(uNoise, lr * 0.097 - vec2(uLandTime * 0.008, uLandTime * 0.012)).b);
  float shine = (1.0 - smoothstep(0.0, 0.2, net)) * smoothstep(0.0, 0.5, -lh) * (1.0 - smoothstep(1.5, 4.0, -lh)) * (1.0 - e) * uNet;
  col *= 0.9 + 1.5 * shine;
}
#endif
float landRough = mix(mix(0.96, 0.82, rock), 0.42, wet);
// Bad weather: soaked ground, most of all in flat places; paving shines; mist in the hollows
float hollow = hollowOf(big, mid), level = 1.0 - smoothstep(0.02, 0.07, slope.z);
float soaked = max(e, uWeather.x * 0.75) * max(0.3 + 0.7 * smoothstep(0.46, 0.66, hollow) * (1.0 - smoothstep(0.03, 0.14, steep)), road);
col *= 1.0 - 0.18 * soaked;
landRough = mix(landRough, 0.45, soaked * 0.8);
float landMist = max(e, uDew) * mistAt(lq, uLandTime) * (1.0 - smoothstep(3.0, 14.0, lh + 9.0 * (0.5 - hollow))) * 0.9 * smoothstep(28.0, 120.0, eye);
// From high above it is thinner, most of all at the shore and where people live, or nobody would find their way
float aloft = smoothstep(100.0, 230.0, eye);
landMist *= 1.0 - aloft * max(0.55, max(0.85 * (1.0 - smoothstep(1.6, 4.0, lh)), 0.85 * smoothstep(0.05, 0.3, max(mask.r, mask.g))));
diffuseColor.rgb = col;
diffuseColor.rgb *= 1.0 - seam0 * vec3(1.0, 0.94, 0.86);
#ifdef LAND_DETAIL
// Where the grass has ended the ground goes on with its pattern: tufts as light and shade, larger and calmer from afar
float lawnShare = 1.0 - max(max(earth, sand), max(rock, max(road, snow)));
float lumps = smoothstep(16.0, 42.0, eye) * (1.0 - smoothstep(150.0, 330.0, eye)) * lawnShare * (1.0 - distant * smoothstep(0.15, 0.6, thick)); // open meadows keep it, elsewhere the cushions take over
if (lumps > 0.01) {
  vec2 lp = lr * 0.105 + (mid.rg - 0.5) * 0.06;
  float lump = texture2D(uNoise, lp).a, lee = texture2D(uNoise, lp + vec2(0.022, 0.012)).a;
  float lump2 = texture2D(uNoise, lq * 0.043).a;
  diffuseColor.rgb *= 1.0 + lumps * (0.4 * (lump - 0.5) + 0.6 * (lump - lee) + 0.4 * (lump2 - 0.5));
}
vec3 farTilt = vec3(0.0);
if (distant > 0.004) {
  float open = lawnShare * distant * (1.0 - 0.4 * e), wideShare = smoothstep(130.0, 280.0, eye), tufted = open * mix(0.38 + 0.44 * thick, 1.0, e), lifted = tufted * mix(smoothstep(75.0, 180.0, eye), 1.0, e);
  // Cushions of grass and scrub: dark gaps, light tops, every one with a tone of its own
  float puff = mix(tuffet.b, tuffet2.b, 0.6 * wideShare), own = mix(tuffet.a, tuffet2.a, 0.4 * wideShare) - 0.5;
  diffuseColor.rgb *= 1.0 + tufted * (0.95 * (puff - 0.42) - 0.42 * (1.0 - smoothstep(0.12, 0.26, puff)) + 0.4 * own);
  diffuseColor.rgb *= mix(vec3(1.0), own > 0.0 ? vec3(1.10, 1.0, 0.80) : vec3(0.84, 1.0, 0.90), tufted * min(1.0, abs(own) * 2.4) * 0.7);
  farTilt = vec3(tuffet.r - 0.5, 0.0, tuffet.g - 0.5) * lifted * 1.1 + vec3(tuffet2.r - 0.5, 0.0, tuffet2.g - 0.5) * lifted * wideShare + vec3(crag.r - 0.5, crag.g - 0.5, crag.r - 0.5) * rock * distant * 1.3;
  // What stands there but is no longer drawn: tufts and flowers first, shrubs and boulders last
  float small = (painted.g - 0.5) * open * mix(smoothstep(0.06, 0.5, thick) * 0.9, 1.0, e) * smoothstep(60.0, 120.0, eye), large = (painted.b - 0.5) * distant * smoothstep(150.0, 270.0, eye) * (1.0 - snow);
  diffuseColor.rgb *= 1.0 + 1.25 * small + 1.3 * large;
  diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.62, 0.80, 0.60), vec3(0.80, 0.70, 0.62), e), smoothstep(0.04, 0.22, abs(small)) * (1.0 - 0.4 * e)); // scrub is darker than grass
  diffuseColor.rgb = mix(diffuseColor.rgb, uPatch.rgb * 1.25, painted.a * open * joy * (1.0 - e) * 0.42 * smoothstep(120.0, 220.0, eye));
  // Hollows dark, edges light
  diffuseColor.rgb *= 1.0 + 0.045 * open * (1.0 - e); // as light as from near
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.62, 0.52), wood * distant * lawnShare); // a wood is one roof: dark between the crowns
  float deep = (painted.r - 0.5) * 2.0;
  diffuseColor.rgb *= 1.0 + distant * (deep < 0.0 ? 0.62 * deep : 0.30 * deep);
}
// Gusts run over the meadows as light: the same ones that bend the grass
diffuseColor.rgb *= 1.0 + uWind.z * ( 0.5 * vGust - 0.18 ) * lawnShare;
#endif
// Fresh snow of the weather: first on flat and open places, thin at the shore and where people walk
float patchy = clamp(mid.r * 0.6 + mid.a * 0.4, 0.0, 1.0), fresh = smoothstep(patchy - 0.1, patchy + 0.25, uWeather.y * 1.3) * (1.0 - smoothstep(0.14, 0.32, steep)) * smoothstep(0.7, 1.6, lh) * (1.0 - 0.55 * max(road, max(mask.g, pressed)));
diffuseColor.rgb = mix(diffuseColor.rgb, mix(${glsl('#e9ecec')}, ${glsl('#a3a19b')}, e) * (0.9 + 0.12 * fine.r), fresh * 0.86);
// Shadows of the clouds pass over the land
diffuseColor.rgb *= cloudOf(lq, big);
// Peat pools in the moor, puddles on roads and trodden places
float trod = max(road, max(mask.g, footway)), bog = bogOf(hollow, wide, fine);
// Ruts and the middle of a trampled path fill first
float dry = dryOf(trod, e), puddle = mid.r * 0.45 + fine.g * 0.55 - dry - 0.03 * road + (0.085 * rut + 0.04 * (1.0 - smoothstep(0.15, 0.4, beside)) * footway) * e;
bog -= dry;
float pool = mix(smoothstep(0.612, 0.626, bog), smoothstep(0.6, 0.625, puddle), trod) * level * smoothstep(0.9, 1.4, lh) * (1.0 - snow) * max(smoothstep(0.55, 0.95, e), smoothstep(0.55, 1.0, uWeather.x) * max(trod, 0.1));
float damp = mix(smoothstep(0.585, 0.618, bog), smoothstep(0.52, 0.605, puddle), trod) * level * max(e, uWeather.x * mix(0.28, 0.7, trod));
// Shallow at the rim, where the mud shows through
float deep = mix(smoothstep(0.618, 0.65, bog), smoothstep(0.61, 0.66, puddle), trod);

#ifdef LAND_DETAIL
// The sea runs up the sand, shines there, and leaves a seam of foam and a wet strip
float film = 0.0;
if (lh < 0.75 && lh > -0.15) {
  float most = uSurf.y + 0.02;
  float ripple = (mid.r - 0.5) * 0.10 + (fine.r - 0.5) * 0.07;
  float ahead = seaReach(seaOwn(lq)) + ripple * smoothstep(0.0, 0.1, lh) - lh;
  film = smoothstep(0.0, 0.03, ahead);
  float strip = 1.0 - smoothstep(most * 0.75, most * 1.5, lh + ripple);
  diffuseColor.rgb *= 1.0 - 0.3 * strip * (1.0 - film);
  landRough = mix(landRough, 0.28, strip * (1.0 - rock));
  // Bent and torn, or the cells of the foam would lie there like a net; it thins out behind the ragged front
  vec2 bend = lq + (fine.rg - 0.5) * 2.6;
  float lace = 1.0 - smoothstep(0.0, 0.34, min(texture2D(uNoise, bend * 0.31).b, texture2D(uNoise, bend.yx * 0.19).b + 0.08));
  float patchy2 = smoothstep(0.42, 0.62, fine.a * 0.5 + mid.g * 0.5), front = 0.025 + 0.11 * smoothstep(0.35, 0.7, fine.b * 0.35 + mid.a * 0.65);
  float seam = film * (1.0 - smoothstep(front * 0.3, front, ahead)) * (0.45 + 0.55 * smoothstep(0.3, 0.6, fine.a)) + film * lace * patchy2 * 0.5 * (1.0 - smoothstep(0.08, 0.4, ahead));
  // A thin sheet of water, then the foam on it
  diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.74, 0.9, 0.86), vec3(0.7, 0.62, 0.5), e), film * smoothstep(0.0, 0.12, ahead));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(${glsl('#eef3ee')}, ${glsl('#8d8168')}, max(e, 0.75 * uMurk)), clamp(seam, 0.0, 1.0) * mix(0.85, 0.3, max(0.6 * e, uMurk)));
  film = max(film, 0.45 * strip) * (1.0 - rock);
}
#endif
diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.45 * damp), mix(${glsl('#4a4030')}, ${glsl('#2b2a22')}, deep), pool);
landRough = mix(mix(landRough, 0.5, damp * 0.6), 1.0, pool); // the sky in it comes below
vec3 poolN = vec3(0.0, 1.0, 0.0);
#ifdef LAND_DETAIL
if (pool > 0.01 && eye < 45.0) { vec2 ring = (dropRing(lq * 1.7, uLandTime) + dropRing(lr * 2.3 + 0.4, uLandTime) + dropRing(lq * 3.1 + 7.7, uLandTime)) * (1.0 - smoothstep(20.0, 45.0, eye)) * max(e, uRing); poolN = normalize(vec3(ring.x * 0.22, 1.0, ring.y * 0.22)); }
#endif
`;

const FRAG = [
  ['#include <common>', HEAD],
  ['#include <color_fragment>', COLOR],
  ['#include <roughnessmap_fragment>', 'roughnessFactor = landRough;'],
  ['#include <normal_fragment_maps>', `
normal = normalize(mat3(viewMatrix) * leanOf(slope.xy, slope.z) + mat3(viewMatrix) * facet);
#ifdef LAND_DETAIL
vec2 bump = (fine.rg - 0.5) * mix(0.3, 0.9, rock) + (blades - 0.72) * 0.35;
normal = normalize(normal + mat3(viewMatrix) * vec3(bump.x, 0.0, bump.y) * (1.0 - 0.8 * wet) * near);
normal = normalize(normal + mat3(viewMatrix) * farTilt * (1.0 - wet));
#endif
normal = normalize(mix(normal, mat3(viewMatrix) * poolN, pool));
`],
  ['#include <emissivemap_fragment>', `
float landFace = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
totalEmissiveRadiance += uLo * soaked * (1.0 - pool) * (0.03 + 0.45 * pow(1.0 - landFace, 3.0));
// The sky in the puddles
totalEmissiveRadiance += mix(uLo, uMid, smoothstep(0.05, 0.6, landFace)) * pool * (0.05 + 0.6 * pow(1.0 - landFace, 3.5));
// From above too: torn clouds in it, brighter where it is deep, and a thin wet gleam along the rim. Clouds stand still in the water while the eye moves
float mirrored = texture2D(uNoise, (lq - (cameraPosition.xz - lq) * 0.35) * 0.024 + uDrift * 3.0).r;
totalEmissiveRadiance += uLo * pool * (mix(0.03, 0.17, deep) * smoothstep(0.38, 0.62, mirrored) + 0.045 + 0.045 * pool * (1.0 - smoothstep(0.0, 0.35, deep)));
#ifdef LAND_DETAIL
totalEmissiveRadiance += mix(uLo, uMid, smoothstep(0.05, 0.6, landFace)) * film * (0.02 + 0.5 * pow(1.0 - landFace, 3.5));
#endif`],
  ['#include <fog_fragment>', `
#ifdef USE_FOG
gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, landMist);
#endif
`],
];

export const patchGroundVertex = (src) => patchShader(src, VERT);
export const patchGroundFragment = (src) => patchShader(src, FRAG);

/** 512 × 512 points over the land: r road, g trodden earth, b scorched, a how near the next wall is, −2 … 2 m. Write into data, then touch(). */
export function createGroundMask() {
  const data = new Uint8Array(MASK_N * MASK_N * 4), texture = new T.DataTexture(data, MASK_N, MASK_N, T.RGBAFormat);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  // Trampled paths on cells of 2 m, see town/ground.js: r how worn, g how near to houses, b and a the stone of the slabs
  const worn = new Uint8Array(TRAIL_N * TRAIL_N * 4), picture = new T.DataTexture(worn, TRAIL_N, TRAIL_N, T.RGBAFormat); picture.magFilter = picture.minFilter = T.LinearFilter; picture.needsUpdate = true;
  // Around buildings, see town/ground.js
  const near = new Uint8Array(MASK_N * MASK_N * 2).fill(255), about = new T.DataTexture(near, MASK_N, MASK_N, T.RGFormat); for (let k = 1; k < near.length; k += 2) near[k] = 0; about.magFilter = about.minFilter = T.LinearFilter; about.needsUpdate = true;
  return { base: { data: near, texture: about }, trail: { data: worn, texture: picture, size: TRAIL_N }, texture, data, size: MASK_N, version: 0, touch() { texture.needsUpdate = true; this.version++; } };
}

export function createTerrain(ctx) {
  const { quality, world } = ctx, mask = world.groundMask = createGroundMask(), slopes = createSlopeMap();
  const uniforms = {
    ...windUniforms, ...ctx.align.uniforms, ...meadowUniforms, uMask: { value: mask.texture }, uTrail: { value: mask.trail.texture }, uBase: { value: mask.base.texture }, uTurf: { value: canvasTextures().turf }, uSlope: { value: slopes.texture },
    uLandTime: { value: 0 }, uRing: { value: 0 }, uDew: { value: 0 }, uNet: { value: 0 }, ...seaUniforms, uLo: world.skyUniforms.uLo, uMid: world.skyUniforms.uMid, uSnowLine: { value: 36 },
    uSand: { value: [] }, uStone: { value: [] }, uSoil: { value: new T.Color() }, uAshes: { value: 0 },
    uAshAt: { value: new T.Vector3() }, uPath: { value: new T.Color() },
  };
  const material = new T.MeshStandardMaterial({ roughness: 0.96 });
  if (quality.detail) material.defines.LAND_DETAIL = '';
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = patchGroundVertex(s.vertexShader);
    s.fragmentShader = patchGroundFragment(s.fragmentShader);
  };
  material.customProgramCacheKey = () => 'ground';

  const ways = surfacesWanted() ? createWays(ctx) : null;
  if (ways) dressGround(material, ways.uniform);
  // The grass grows out of this ground
  meadowUniforms.uSwell.value = quality.detail ? 1 : 0;
  Object.assign(swardUniforms.uAlignMap, ctx.align.uniforms.uAlignMap); swardUniforms.uMask.value = mask.texture; swardUniforms.uSlope.value = slopes.texture; swardUniforms.uLandWay.value = ways?.uniform.value ?? null; swardUniforms.uSky.value = world.skyUniforms.uLo.value;

  const afar = quality.detail ? createAfar(ctx, () => lookOf(ctx.sim.def), quality.tier === 'high' ? 1.4 : 1) : null;
  if (afar) Object.assign(uniforms, afar.uniforms);

  const land = new LandMesh(material);
  for (const c of land.chunks) c.mesh.castShadow = quality.shadows; // hills throw shadows
  ctx.scene.add(land.group);
  let version = -1;
  const sync = () => {
    const { terrain, def } = ctx.sim;
    if (land.sync(terrain.heights)) slopes.update(land.normal.array, land.touched);
    /** A land may set its own snow line (mm). */
    uniforms.uSnowLine.value = (def.terrain.snow ?? 36_000) / 1000;
    version = terrain.version;
    const look = lookOf(def), { patch: [c, share] } = look;
    uniforms.uMeadow.value = look.meadow; uniforms.uJoy.value = look.joy; uniforms.uMoor.value = look.moor; uniforms.uSand.value = look.sand; uniforms.uStone.value = look.stone; uniforms.uSoil.value = look.soil;
    uniforms.uPatch.value.set(c.r, c.g, c.b, share); uniforms.uAshes.value = look.ash;
    const { r, g, b } = look.herbs[0], [x, z, R] = look.greenAt;
    uniforms.uHerbs.value.set(r, g, b, look.herbs[1]); uniforms.uGreen.value = look.green; uniforms.uGreens.value.set(look.greens, x, z, R || 0.001); uniforms.uAshAt.value.fromArray(look.ashAt);
    uniforms.uPath.value = look.path;
    uniforms.uSandAt.value.forEach((v, i) => v.set(...(look.sandAt[i] ?? [0, 0, 0])));
  };
  sync();
  return {
    afar,
    update({ time, dt = 0.02 }) {
      ways?.update(dt);
      if (ctx.sim.terrain.version !== version) sync();
      afar?.update(dt);
      uniforms.uLandTime.value = time;
      uniforms.uNet.value = (world.mood?.glint ?? 1) * (1 - (world.mood?.night ?? 0));
      const w = world.weather;
      // Most of the shadows under single clouds, none under a closed sky or at night
      if (w) { uniforms.uWeather.value.set(w.wet, w.white, 0.3 * (0.35 + 1.3 * w.deck) * Math.max(0, 1 - 1.25 * w.deck) * (world.daylight ?? 1) * (1 - w.veil)); uniforms.uDrift.value.set(w.drift.x, w.drift.z).multiplyScalar(0.0026); uniforms.uRing.value = Math.min(1, w.rain * 2); uniforms.uDew.value = quality.detail ? world.mood?.dew ?? 0 : 0; }
      land.setLevels(ctx.camera.position, quality.detail ? 190 : 110);
    },
    rebuild() { version = -1; ways?.again(); afar?.again(); mask.data.fill(0); for (let k = 0; k < mask.base.data.length; k += 2) { mask.base.data[k] = 255; mask.base.data[k + 1] = 0; } mask.base.texture.needsUpdate = true; mask.touch(); },
    dispose() { ways?.dispose(); afar?.dispose(); ctx.scene.remove(land.group); land.dispose(); material.dispose(); slopes.dispose(); mask.texture.dispose(); mask.trail.texture.dispose(); mask.base.texture.dispose(); },
  };
}
