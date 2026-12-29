// Small signs in the world, many in one draw call. Upright ones are discs turned to the eye: a glyph on dark stone, filled from
// below as far as its value goes. Lying ones are a glimmer on the ground with the glyph on the side of the viewer.
// Forms: round = good, pointed arch = evil, lozenge = enemy.

import * as T from 'three';
import { Batch, card, fxMaterial } from '../effects/shared.js';
import { GRID, atlas } from './atlas.js';

export const FORM = { round: 0, arch: 1, lozenge: 2 };
export const ATTRIBUTES = { aAt: 4, aLook: 4, aTone: 4, aNormal: 3 };

const varyings = 'varying vec2 vP;\nvarying vec4 vLook;\nvarying vec4 vTone;';
const uniformsOf = 'uniform vec3 uRight;\nuniform vec3 uUp;\nuniform vec3 uToEye;';
const TOP = `
attribute vec4 aAt; // place, half size
attribute vec4 aLook; // glyph, level 0 … 1 (lying: evil), form, pulse
attribute vec4 aTone; // colour, opacity
attribute vec3 aNormal;
${uniformsOf}`;
const END = `
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( col, 1.0 );
  #include <colorspace_fragment>
  gl_FragColor = vec4( gl_FragColor.rgb * a, a );`;
const GLYPH = `
uniform sampler2D uAtlas;
uniform vec3 uStone;
uniform vec3 uLine;
// p: -1 … 1 inside the glyph, y upwards
float glyph( float n, vec2 p ) {
  vec2 q = clamp( vec2( p.x, - p.y ) * 0.5 + 0.5, 0.02, 0.98 );
  float inside = step( max( abs( p.x ), abs( p.y ) ), 1.0 ) * step( 0.0, n );
  vec2 cell = vec2( mod( n + 0.5, ${GRID.toFixed(1)} ) - 0.5, floor( ( n + 0.5 ) / ${GRID.toFixed(1)} ) );
  return texture2D( uAtlas, ( cell + q ) / ${GRID.toFixed(1)} ).a * inside;
}`;

export const UPRIGHT = {
  varyings, attributes: ATTRIBUTES,
  vertex: `${TOP}
void main() {
  vP = vec2( position.x, position.y * 2.0 - 1.0 ); vLook = aLook; vTone = aTone;
  vec3 wp = aAt.xyz + ( uRight * vP.x + uUp * vP.y ) * aAt.w;
  gl_Position = projectionMatrix * viewMatrix * vec4( wp, 1.0 );
  #ifdef USE_FOG
  vFogDepth = 0.0;
  #endif
}`,
  fragment: `${GLYPH}
void main() {
  vec2 p = vP * 1.08;
  float round_ = length( p ) - 1.0;
  float arch = max( abs( p.x ) - 0.8 * sqrt( clamp( ( 1.0 - p.y ) * 0.8, 0.0, 1.0 ) ), abs( p.y ) - 1.0 );
  float lozenge = ( abs( p.x ) + abs( p.y ) - 1.05 ) * 0.75;
  float d = mix( mix( round_, arch, step( 0.5, vLook.z ) ), lozenge, step( 1.5, vLook.z ) );
  float edge = max( fwidth( d ), 0.01 ), body = 1.0 - smoothstep( - edge, edge, d ), rim = smoothstep( - 0.17 - edge, - 0.17, d );
  float full = 1.0 - smoothstep( - 0.03, 0.03, p.y * 0.55 + 0.5 - vLook.y );
  vec3 col = mix( uStone, vTone.rgb * 0.62, full );
  col = mix( col, uLine, glyph( vLook.x, p * mix( 1.5, 1.9, step( 0.5, vLook.z ) ) ) );
  col = mix( col, vTone.rgb, rim );
  float a = body * vTone.a * ( 1.0 - 0.3 * vLook.w * ( 0.5 + 0.5 * sin( uTime * 2.6 ) ) );
${END}
}`,
};
export const LYING = {
  varyings, attributes: ATTRIBUTES,
  vertex: `${TOP}
void main() {
  vP = vec2( position.x, position.y * 2.0 - 1.0 ); vLook = aLook; vTone = aTone;
  vec3 flat_ = uToEye * vP.y * - 1.35 + uRight * vP.x;
  flat_.y = - ( flat_.x * aNormal.x + flat_.z * aNormal.z ) / max( 0.3, aNormal.y );
  vec3 wp = aAt.xyz + flat_ * aAt.w;
  gl_Position = projectionMatrix * viewMatrix * vec4( wp, 1.0 );
  #ifdef USE_FOG
  vFogDepth = 0.0;
  #endif
}`,
  // the glimmer lies around the feet, the glyph on a small dark stone before them
  fragment: `${GLYPH}
void main() {
  vec2 p = vec2( vP.x, vP.y * 1.35 - 0.35 );
  float r = length( p ), evil = vLook.y;
  // good: a soft pool of light; evil: a thin ring of mist with thorns
  float turn = atan( p.y, p.x ), pool = 0.42 * ( 1.0 - smoothstep( 0.1, 0.92, r ) ), line = 1.0 - smoothstep( 0.03, 0.1, abs( r - 0.72 - 0.05 * evil * abs( sin( turn * 7.0 ) ) ) );
  float light = mix( pool + line * 0.55, pool * 0.6 + line * 0.7, evil );
  vec2 q = vec2( p.x, p.y + 1.12 ) / 0.52;
  float stone = 1.0 - smoothstep( 0.86, 1.0, length( q ) ), rim = stone * smoothstep( 0.66, 0.8, length( q ) );
  float g = glyph( vLook.x, q * 1.45 );
  vec3 col = mix( vTone.rgb, mix( mix( uStone, vTone.rgb, rim ), uLine, g ), stone );
  float a = max( light * ( 1.0 - stone ), stone * 0.95 ) * vTone.a;
${END}
}`,
};

export class Medals {
  /** @param {any} scene @param {any} common uniforms of effects/shared.js @param {{ capacity?: number, lying?: boolean, order?: number, name?: string }} [o] */
  constructor(scene, common, { capacity = 64, lying = false, order = 9, name = 'medals' } = {}) {
    this.uniforms = { uRight: { value: new T.Vector3(1, 0, 0) }, uUp: { value: new T.Vector3(0, 1, 0) }, uToEye: { value: new T.Vector3(0, 0, 1) }, uAtlas: { value: atlas() }, uStone: { value: new T.Color() }, uLine: { value: new T.Color() } };
    const o = lying ? { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 } : {};
    this.batch = new Batch(scene, card(), ATTRIBUTES, capacity, fxMaterial({ common, uniforms: this.uniforms, ...(lying ? LYING : UPRIGHT), ...o }), { order, name });
  }
  get count() { return this.batch.count; }
  /** @param {any} camera @param {T.Color} stone @param {T.Color} line */
  begin(camera, stone, line) {
    const u = this.uniforms;
    camera.updateMatrixWorld();
    u.uRight.value.setFromMatrixColumn(camera.matrixWorld, 0); u.uUp.value.setFromMatrixColumn(camera.matrixWorld, 1);
    u.uToEye.value.crossVectors(u.uRight.value, UP).normalize();
    u.uStone.value.copy(stone); u.uLine.value.copy(line);
    this.batch.begin();
  }
  /** @param {number} size half height in m @param {T.Color} tone @param {{ x: number, y: number, z: number }} [n] normal of the ground */
  add(x, y, z, size, glyph, level, form, pulse, tone, alpha, n = UP) { return this.batch.add(x, y, z, size, glyph, level, form, pulse, tone.r, tone.g, tone.b, alpha, n.x, n.y, n.z); }
  end() { this.batch.end(); }
  dispose() { this.batch.dispose(); }
}
const UP = new T.Vector3(0, 1, 0);
