// Rain of the water miracle: up to four showers share the drops of one draw call. Good: long soft drops in swaying sheets; evil: hard
// slanted sleet. Drops fall in the vertex shader.

import * as T from 'three';
import { seeded } from '../kit/random.js';
import { Batch, END, HIDE, PLACE, card, fxMaterial } from './shared.js';

export const SHOWERS = 4;
const varyings = 'varying vec2 vUv2;\nvarying vec2 vState;'; // strength, evil
const vertex = `
attribute vec4 iDrop;
uniform vec4 uArea[ ${SHOWERS} ]; // x, top, z, radius
uniform vec4 uKind[ ${SHOWERS} ]; // ground, evil, strength, -
uniform float uShowers;
void main() {
  int c = int( mod( float( gl_InstanceID ), max( uShowers, 1.0 ) ) );
  vec4 area = uArea[ c ], kind = uKind[ c ];
  if ( iDrop.w > kind.z ) { ${HIDE} }
  float evil = kind.y, fall = area.y - kind.x + 1.0;
  float t = fract( iDrop.z + uTime * ( 0.8 + 0.4 * iDrop.w ) * 11.0 / fall );
  float ang = iDrop.x * 6.2831, rad = sqrt( iDrop.y ) * area.w;
  vec3 dir = normalize( mix( vec3( 0.1, - 1.0, 0.05 ), vec3( 0.52, - 1.0, 0.24 ), evil ) );
  vec3 wp = vec3( area.x + cos( ang ) * rad, area.y, area.z + sin( ang ) * rad ) + dir * t * fall / - dir.y;
  wp.xz -= dir.xz * fall * 0.5;
  vUv2 = position.xy;
  // Sheets: denser and thinner stripes sway through the shower
  float sheet = 0.5 + 0.5 * sin( wp.x * 0.9 + wp.z * 0.6 + uTime * 1.4 );
  vState = vec2( mix( 0.35 + 0.65 * sheet, 0.95, evil ) * smoothstep( 0.0, 0.12, t ), evil );
  float d = distance( cameraPosition, wp );
  vec3 side = normalize( cross( dir, cameraPosition - wp ) + vec3( 1e-5, 0.0, 0.0 ) );
  wp += dir * position.y * mix( 1.15, 0.42, evil ) + side * position.x * ( mix( 0.02, 0.07, evil ) + d * 0.0007 );
  ${PLACE}
}`;
const fragment = `
void main() {
  float x = abs( vUv2.x ), y = vUv2.y;
  float drop = ( 1.0 - x ) * smoothstep( 0.0, 0.7, y ) * sinks( 1.0, 0.9, y );
  float shard = smoothstep( 0.0, 0.15, 1.0 - x - abs( y * 2.0 - 1.0 ) );
  float a = mix( drop * 0.55, shard * 0.85, vState.y ) * vState.x;
  vec3 col = mix( vec3( 0.7, 0.88, 1.0 ), vec3( 0.86, 0.94, 1.0 ), vState.y ) * mix( 0.35, 1.05, uDay );
  float glow = 0.35;
  ${END}
}`;
export const RAIN = { vertex, fragment, varyings, attributes: { iDrop: 4 } };

export class Showers extends Batch {
  constructor(scene, common, drops) {
    const uniforms = { uArea: { value: Array.from({ length: SHOWERS }, () => new T.Vector4()) }, uKind: { value: Array.from({ length: SHOWERS }, () => new T.Vector4()) }, uShowers: { value: 0 } };
    super(scene, card(), RAIN.attributes, drops, fxMaterial({ common, uniforms, ...RAIN }), { order: 5, name: 'showers' });
    this.uniforms = uniforms;
    const { rnd } = seeded(177);
    for (let i = 0; i < drops; i++) this.add(rnd(), rnd(), rnd(), rnd());
    this.end();
    this.mesh.visible = false;
    this.showers = 0;
  }
  begin() { this.showers = 0; }
  shower(x, y, z, r, top, evil, strength) {
    if (this.showers >= SHOWERS) return;
    this.uniforms.uArea.value[this.showers].set(x, top, z, r);
    this.uniforms.uKind.value[this.showers++].set(y, evil, strength, 0);
  }
  finish() { this.uniforms.uShowers.value = this.showers; this.mesh.visible = this.showers > 0; }
}

const bowVaryings = 'varying vec2 vUv2;\nvarying float vShow;';
const bowVertex = `
attribute vec4 iPlace; // foot in the middle, radius
attribute float iShow;
void main() {
  vUv2 = position.xy;
  vShow = iShow;
  vec3 eye = cameraPosition - iPlace.xyz;
  vec3 side = normalize( vec3( eye.z, 0.0, - eye.x ) + vec3( 1e-4, 0.0, 0.0 ) );
  vec3 wp = iPlace.xyz + ( side * position.x + vec3( 0.0, position.y, 0.0 ) ) * iPlace.w;
  ${PLACE}
}`;
const bowFragment = `
void main() {
  float k = ( length( vUv2 ) - 0.84 ) / 0.16;
  float hue = mix( 0.78, 0.0, clamp( k, 0.0, 1.0 ) );
  vec3 col = 0.25 + 0.75 * clamp( abs( mod( hue * 6.0 + vec3( 0.0, 4.0, 2.0 ), 6.0 ) - 3.0 ) - 1.0, 0.0, 1.0 );
  float a = smoothstep( 0.0, 0.25, k ) * sinks( 1.0, 0.75, k ) * smoothstep( - 0.05, 0.3, vUv2.y ) * vShow * 0.42 * uDay;
  float glow = 0.55;
  ${END}
}`;
export const RAINBOW = { vertex: bowVertex, fragment: bowFragment, varyings: bowVaryings, attributes: { iPlace: 4, iShow: 1 } };
export const createRainbow = (scene, common) => new Batch(scene, new T.RingGeometry(0.84, 1, 56, 1, 0, Math.PI), RAINBOW.attributes, SHOWERS, fxMaterial({ common, ...RAINBOW }), { order: 3, name: 'rainbow' });
