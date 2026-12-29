// The torn and burning ground of the Hellmouth. A patch of the land's own triangles (so it fits exactly, even
// in a trench) with a shader that draws the rest. One draw call; rebuilt only when the ground or the set of scars changes.

import * as T from 'three';
import { GRID, STEP } from '../../sim/terrain.js';
import { END, PLACE, fxMaterial } from './shared.js';
import { glsl } from './tones.js';

export const SCARS = 4, RIFT = 0;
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
uniform vec4 uRift[ ${SCARS} ]; // rift: from, to, width, light.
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
    // Magma under moving plates of crust. The warning glows before the ground gives way.
    float bend = ( n.r - 0.5 ) * 2.6 + ( abs( fract( along / 3.7 + seed ) * 2.0 - 1.0 ) - 0.5 ) * mix( 0.5, 1.3, evil );
    float line = abs( side - bend * smoothstep( 0.0, 0.6, open ) );
    float vein = sinks( 0.34, 0.1, line ) * smoothstep( 0.3, 0.45, n.g ), haze = exp( - line * 1.3 );
    float crust = texture2D( uNoise, vec2( side * 0.17, along * 0.055 - uTime * 0.044 ) ).b;
    vec3 lava = mix( ${glsl('lava')}, ${glsl('lavaVent')}, n.r );
    float pool = sinks( 0.62, 0.29, t ) * smoothstep( 0.16, 0.62, open );
    col = mix( col, mix( lava, ${glsl('lavaCrust')}, smoothstep( 0.22, 0.53, crust ) ), pool * more.w );
    col += ${glsl('riftLight')} * ( haze * 0.24 + vein ) * more.w;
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
    earth = mix( earth, ${glsl('depth')}, crack ) + ${glsl('riftLight')} * crack * more.w * exp( - way * 0.35 );
    float seam = sinks( 0.26, 0.03, abs( side - bend ) ) * live * more.w;
    earth += ${glsl('lavaVent')} * seam;
    crack = max( crack, seam );
    col = mix( earth, col, hole );
    a = max( hole, max( soil * 0.94, crack * 0.92 ) );
  }
  a *= uFade[ s ];
  ${END}
}`;
export const SCAR = { vertex, fragment, varyings, attributes: { aScar: 1 } };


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
      const point = (i, j) => { const k = j * GRID + i; let q = ids.get(k); if (q === undefined) { q = P.length / 3; ids.set(k, q); P.push(i * m, Math.max(0, heights[k] / 1000) + 0.03, j * m); S.push(s); } return q; };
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
