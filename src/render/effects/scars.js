// The torn and the burning ground of the great miracles: rift and volcano. A patch of the land's own triangles (so it fits exactly, even
// in a trench) with a shader that draws the rest. One draw call; rebuilt only when the ground or the set of scars changes.

import * as T from 'three';
import { ss } from '../kit/random.js';
import { GRID, STEP } from '../../sim/terrain.js';
import { END, PLACE, fxMaterial } from './shared.js';
import { glsl } from './tones.js';

export const SCARS = 4, RIFT = 0, LAVA = 1;
const varyings = 'varying vec3 vGround;\nvarying float vScar;';
const vertex = `
attribute float aScar;
void main() {
  vec3 wp = position;
  vGround = wp;
  vScar = aScar;
  ${PLACE}
}`;
const fragment = `
uniform vec4 uAt[ ${SCARS} ]; // x, z, sine and cosine of the direction
uniform vec4 uForm[ ${SCARS} ]; // kind, evil, age, seed
uniform vec4 uRift[ ${SCARS} ]; // rift: from, to, width, light. lava: radius, reach 0 … 1, heat, -
uniform float uFade[ ${SCARS} ];
void main() {
  int s = int( vScar + 0.5 );
  vec4 at = uAt[ s ], form = uForm[ s ], more = uRift[ s ];
  float evil = form.y, seed = form.w, day = mix( 0.3, 1.0, uDay );
  vec2 d = vGround.xz - at.xy;
  vec4 n = texture2D( uNoise, vGround.xz * 0.043 + seed );
  float net = texture2D( uNoise, vGround.xz * 0.085 + seed ).b;
  vec3 col = vec3( 0.0 );
  float a = 0.0, glow = 0.0;
  if ( form.x < 0.5 ) {
    float along = d.x * at.z + d.y * at.w, side = d.x * at.w - d.y * at.z, hand = side < 0.0 ? 0.0 : 1.0, off = abs( side );
    float live = smoothstep( 0.0, 5.0, along - more.x ) * smoothstep( 0.0, 5.0, more.y - along ), open = more.z * live;
    // Each edge breaks in its own zigzag; evil: longer, sharper teeth
    float p1 = along / mix( 5.3, 7.1, evil ) + hand * 0.37 + seed * 5.0 + n.r * 1.2, p2 = along / 1.9 + hand * 0.71 + n.g * 0.8;
    float jag = ( abs( fract( p1 ) * 2.0 - 1.0 ) - 0.5 ) * mix( 2.4, 3.4, evil ) + ( abs( fract( p2 ) * 2.0 - 1.0 ) - 0.5 ) * 1.1 + ( net - 0.25 ) * 0.8;
    float edge = 5.4 * open + jag * smoothstep( 0.0, 0.35, open ), hole = sinks( 0.12, - 0.12, off - edge ) * smoothstep( 0.02, 0.15, open );
    // Walls in layers that sink into the dark
    float t = clamp( off / max( edge, 0.1 ), 0.0, 1.0 ), layer = 0.5 + 0.5 * sin( t * 19.0 + n.g * 7.0 + jag );
    col = mix( ${glsl('depth')}, ${glsl('wall')} * ( 0.45 + 0.75 * layer ) * day, smoothstep( 0.5, 0.97, t ) );
    // A narrow line of light far below, broken here and there
    float bend = ( n.r - 0.5 ) * 2.6 + ( abs( fract( along / 3.7 + seed ) * 2.0 - 1.0 ) - 0.5 ) * mix( 0.5, 1.3, evil );
    float line = abs( side - bend * smoothstep( 0.0, 0.6, open ) );
    float vein = sinks( 0.34, 0.1, line ) * smoothstep( 0.3, 0.45, n.g ), haze = exp( - line * 1.3 );
    col += ${glsl('riftLight')} * ( haze * 0.07 + vein ) * more.w * smoothstep( 0.1, 0.5, open );
    // Torn soil outside, and cracks that run into the grass
    float ragged = 5.6 + jag * 0.9 + ( n.g - 0.5 ) * 3.0 + net * 1.6;
    float soil = sinks( ragged + 1.5, ragged, off ) * live * smoothstep( 0.02, 0.2, more.z );
    float cell = floor( along / 4.6 + hand * 0.5 ), toss = fract( sin( cell * 12.9898 + hand * 78.233 + seed * 9.0 ) * 437.585 );
    float way = max( off - edge, 0.0 ), far = ( 2.5 + 5.5 * toss ) * ( 0.35 + 0.65 * smoothstep( 0.0, 0.4, open ) );
    float path = ( fract( along / 4.6 + hand * 0.5 ) - 0.5 ) * 4.6 - ( toss - 0.5 ) * 1.6 - ( abs( fract( way * 0.31 + toss ) * 2.0 - 1.0 ) - 0.5 ) * 1.5;
    float gap = 0.55 * sinks( far, 0.0, way ) + 0.02;
    float crack = sinks( gap + 0.09, gap * 0.6, abs( path ) ) * step( way, far ) * live;
    float fine = sinks( 0.05, 0.015, net ) * sinks( edge + 4.0, edge + 1.0, off ) * live;
    crack = max( crack, fine * 0.8 );
    vec3 earth = ${glsl('soil')} * ( 0.55 + 0.9 * n.a ) * day;
    earth = mix( earth, ${glsl('depth')}, crack ) + ${glsl('riftLight')} * crack * more.w * exp( - way * 0.9 ) * 0.25;
    col = mix( earth, col, hole );
    a = max( hole, max( soil * 0.94, crack * 0.92 ) );
  } else {
    float dist = length( d ), r = dist / more.x, ang = atan( d.y, d.x + 1e-5 );
    // Ground of dark, rough basalt, lit from one side
    vec4 m = texture2D( uNoise, ( vGround.xz + vec2( 0.7, 0.4 ) ) * 0.043 + seed );
    float rough = clamp( 0.5 + ( n.a - m.a ) * 1.7 + ( n.r - m.r ) * 4.0, 0.0, 1.0 );
    vec3 rock = mix( ${glsl('basalt')}, ${glsl('basaltLight')}, rough * ( 0.4 + 0.6 * n.g ) ) * day;
    // Four streams, each with its own place, bends, width and length
    float turn = ang / 6.2831853 * 4.0 + seed * 4.0 + ( n.r - 0.5 ) * 0.9 * smoothstep( 0.1, 0.4, r );
    float id = mod( floor( turn ), 4.0 ), toss = fract( sin( id * 12.9898 + seed * 78.233 + 1.0 ) * 437.585 ), other = fract( toss * 17.3 );
    float bends = ( sin( dist * 0.95 + toss * 6.28 ) * 0.62 + sin( dist * 0.43 + other * 6.28 ) * 0.9 ) * smoothstep( 1.5, 5.0, dist );
    // Evil: the bends break into corners
    float corners = ( abs( fract( dist * 0.21 + toss ) * 2.0 - 1.0 ) - 0.5 ) * 2.6 * smoothstep( 1.5, 4.0, dist );
    float lie = ( fract( turn ) - 0.5 - ( other - 0.5 ) * 0.62 ) * 1.5708 * dist - mix( bends, corners, evil ), across = abs( lie );
    float swell = texture2D( uNoise, vec2( dist * 0.05, toss ) ).g;
    float width = mix( 0.55 + 0.75 * other + ( swell - 0.5 ) * 0.9, 0.42 + 0.3 * other, evil ) * ( 0.75 + 0.35 * r );
    float reach = more.y * ( 0.62 + 0.6 * toss ), stream = sinks( 0.18, - 0.12, across - max( width, 0.2 ) ) * sinks( reach + 0.05, reach - 0.05, r );
    // Dark crust drifts down on it; it glows through the cracks and along the middle
    vec2 drift = vec2( lie * 0.12 + toss, dist * 0.06 - uTime * 0.028 );
    float plates = texture2D( uNoise, drift ).b, thin = texture2D( uNoise, drift * 1.7 + 0.3 ).r;
    float bare = max( sinks( 0.16, 0.03, plates ), smoothstep( 0.46, 0.6, thin + ( 0.5 - r ) * 0.35 ) );
    vec3 hue = mix( ${glsl('lava')}, ${glsl('lavaFoot')}, smoothstep( 0.35, 1.0, r + ( thin - 0.5 ) * 0.5 ) );
    hue = mix( hue, ${glsl('lavaVent')}, sinks( 0.32, 0.12, r ) );
    vec3 flow = mix( ${glsl('lavaCrust')}, hue, bare * sinks( 1.0, 0.55, across / max( width, 0.2 ) * 0.8 ) );
    float pool = sinks( 0.15, 0.1, r + ( n.r - 0.5 ) * 0.08 );
    flow = mix( flow, mix( hue, ${glsl('lavaVent')}, 0.5 + 0.5 * thin ), pool );
    // Red light on the rock beside the stream, thin glowing cracks near the vent
    float beside = exp( - max( across - width, 0.0 ) * 1.6 ) * sinks( reach + 0.08, reach - 0.1, r );
    float veins = sinks( 0.05, 0.012, net ) * sinks( mix( 0.45, 0.8, evil ), 0.15, r ) * step( 0.05, more.y );
    float hot = max( stream, pool );
    col = mix( rock + ${glsl('lavaFoot')} * ( beside * 0.22 + veins * 0.8 ) * more.z, mix( ${glsl('lavaCrust')}, flow, more.z ), hot );
    a = max( sinks( 1.2, 0.9, r + ( n.r - 0.5 ) * 0.5 + ( net - 0.25 ) * 0.25 ) * 0.97, stream * more.z );
  }
  a *= uFade[ s ];
  ${END}
}`;
export const SCAR = { vertex, fragment, varyings, attributes: { aScar: 1 } };

/** Boulders and ribs in metres that make the smooth cone rough; nothing at the vent and at the foot. r 0 … 1 of the patch */
const rough = (i, j, r) => { const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return (h - Math.floor(h)) ** 2 * 0.8 * ss(0.12, 0.25, r) * (1 - ss(0.6, 0.8, r)); };

export class Scars {
  constructor(ctx, common) {
    this.ctx = ctx;
    const four = () => ({ value: Array.from({ length: SCARS }, () => new T.Vector4()) });
    this.uniforms = { uAt: four(), uForm: four(), uRift: four(), uFade: { value: new Float32Array(SCARS) } };
    this.material = fxMaterial({ common, uniforms: this.uniforms, ...SCAR, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.mesh = new T.Mesh(new T.BufferGeometry(), this.material);
    this.mesh.name = 'scars'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 1;
    ctx.scene.add(this.mesh);
    this.key = ''; this.list = []; this.builds = 0;
  }
  begin() { this.list.length = 0; }
  /** @param {{ id: number, x: number, z: number, rot: number, seed: number, evil: number, age: number }} r @param {number} kind @param {number} long @param {number} wide half size in metres along the direction and across
   *  @param {number[]} more see uRift @param {number} fade */
  add(r, kind, long, wide, more, fade) {
    const i = this.list.length;
    if (i >= SCARS || fade <= 0) return;
    this.list.push({ id: r.id, x: r.x, z: r.z, sin: Math.sin(r.rot), cos: Math.cos(r.rot), long, wide, kind, seed: r.seed });
    this.uniforms.uAt.value[i].set(r.x, r.z, Math.sin(r.rot), Math.cos(r.rot)); this.uniforms.uForm.value[i].set(kind, r.evil, r.age, r.seed);
    this.uniforms.uRift.value[i].set(more[0], more[1], more[2], more[3] ?? 0); this.uniforms.uFade.value[i] = Math.min(1, fade);
  }
  end() {
    this.mesh.visible = this.list.length > 0;
    if (!this.list.length) { this.key = ''; return; }
    const key = `${this.ctx.sim.terrain.version}|${this.list.map((l) => `${l.id}:${l.long}`).join()}`;
    if (key !== this.key) { this.key = key; this.build(); }
  }
  build() {
    const { heights } = this.ctx.sim.terrain, m = STEP / 1000, P = [], S = [], I = [];
    this.builds++;
    this.list.forEach((l, s) => {
      const r = Math.hypot(l.long, l.wide), ids = new Map(), to = (v) => Math.max(0, Math.min(GRID - 2, v));
      const point = (i, j) => { const k = j * GRID + i; let q = ids.get(k); if (q === undefined) { q = P.length / 3; ids.set(k, q); P.push(i * m, Math.max(0, heights[k] / 1000) + 0.03 + (l.kind === LAVA ? rough(i, j, Math.hypot(i * m - l.x, j * m - l.z) / l.long) : 0), j * m); S.push(s); } return q; };
      for (let j = to(Math.floor((l.z - r) / m)); j <= to(Math.ceil((l.z + r) / m)); j++) for (let i = to(Math.floor((l.x - r) / m)); i <= to(Math.ceil((l.x + r) / m)); i++) {
        const dx = (i + 0.5) * m - l.x, dz = (j + 0.5) * m - l.z;
        if (Math.abs(dx * l.sin + dz * l.cos) > l.long + m || Math.abs(dx * l.cos - dz * l.sin) > l.wide + m) continue;
        // The same diagonal as the land (landMesh.js)
        const a = point(i, j), b = point(i, j + 1), c = point(i + 1, j), d = point(i + 1, j + 1);
        I.push(a, b, c, b, d, c);
      }
    });
    this.mesh.geometry.dispose();
    const g = this.mesh.geometry = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aScar', new T.Float32BufferAttribute(S, 1)); g.setIndex(I);
  }
  dispose() { this.ctx.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.material.dispose(); }
}
