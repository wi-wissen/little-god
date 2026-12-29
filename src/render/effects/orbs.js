// The miracles as things: prepared in the hand, in flight, and the stones of the volcano. One draw call, the kind is a number per
// instance. Evil ones have another body: star of black water, spindle, crown, thorns, jagged shard.

import { glsl } from './tones.js';
import * as T from 'three';
import { Batch, END, PLACE, fxMaterial } from './shared.js';

/** Order of the kinds in the shader */
export const ORB = { water: 0, heal: 1, shield: 2, fire: 3, lightning: 4, lava: 5, stone: 6, overgrowth: 7 };

const varyings = 'varying vec3 vDir;\nvarying vec3 vPlace;\nvarying vec3 vState;'; // kind, evil, seed
const vertex = `
attribute vec4 iPlace; // middle, radius
attribute vec4 iState; // kind, evil, seed, turning
void main() {
  vec3 n = position;
  float kind = iState.x, evil = iState.y, s = iState.z * 6.2831, t = uTime;
  vDir = n;
  vState = iState.xyz;
  float spikes = pow( abs( sin( n.x * 4.7 + s ) * sin( n.y * 5.3 + s * 1.3 ) * sin( n.z * 4.9 + s * 0.7 ) ), 0.8 );
  vec3 p = n;
  if ( kind < 0.5 ) {
    p *= mix( 1.0 + 0.05 * sin( n.x * 4.0 + t * 3.1 ) * sin( n.y * 5.0 + t * 2.3 ) + 0.04 * sin( n.z * 6.0 - t * 2.7 ), 0.72 + spikes * 0.95, evil );
  } else if ( kind < 1.5 ) {
    // Bud with slow petals; evil: spindle of thorn
    vec3 bud = n * ( 0.86 + 0.16 * abs( cos( atan( n.z, n.x + 1e-5 ) * 2.5 + t * 0.5 ) ) * ( 1.0 - abs( n.y ) ) );
    vec3 spindle = vec3( n.x, 0.0, n.z ) * 0.55 * ( 1.0 - 0.45 * abs( n.y ) ) + vec3( 0.0, n.y * 1.45, 0.0 );
    p = mix( bud, spindle, evil );
  } else if ( kind < 2.5 ) {
    p.y = max( p.y, - 0.35 );
    p.y += evil * 0.55 * pow( max( n.y, 0.0 ), 6.0 );
  } else if ( kind < 3.5 ) {
    float lick = 0.5 + 0.5 * sin( n.x * 6.0 + t * 7.0 + s ) * sin( n.z * 6.0 - t * 6.0 );
    p.y += pow2( max( n.y, 0.0 ) ) * mix( 0.25 + 0.5 * lick, 0.95, evil );
    p *= mix( 1.0, 0.8 + spikes * 0.7, evil );
  } else if ( kind > 6.5 ) {
    float fold = sin(atan(n.z,n.x+1e-5)*5.0 + n.y*3.0 + t);
    p.xz *= (0.82 + 0.13*fold) * (1.0 - n.y*0.45);
    p.y *= 1.28;
  } else if ( kind > 4.5 ) {
    p *= mix( 0.86 + 0.3 * spikes + 0.08 * sin( n.x * 9.0 + s ) * sin( n.y * 8.0 ), 0.62 + spikes * 1.25, evil );
  }
  // Domes and flames stay upright, all others turn
  if ( kind < 1.5 || kind > 3.5 ) {
    float c = cos( iState.w ), q = sin( iState.w );
    p.xz = mat2( c, q, - q, c ) * p.xz;
    if ( kind > 4.5 && kind < 6.5 ) p.yz = mat2( c, q, - q, c ) * p.yz;
  }
  vec3 wp = iPlace.xyz + p * iPlace.w;
  vPlace = wp;
  ${PLACE}
}`;
const fragment = `
void main() {
  float kind = vState.x, evil = vState.y;
  vec3 dir = normalize( vDir ), eye = normalize( cameraPosition - vPlace );
  vec3 facet = normalize( cross( dFdx( vPlace ), dFdy( vPlace ) ) );
  if ( dot( facet, eye ) < 0.0 ) facet = - facet;
  float face = mix( abs( dot( dir, eye ) ), abs( dot( facet, eye ) ), kind > 4.5 ? 1.0 : evil );
  float rim = pow2( 1.0 - face );
  float sun = 0.4999 + 0.5 * dot( mix( dir, facet, kind > 4.5 ? 1.0 : evil ), normalize( vec3( 0.45, 0.8, 0.35 ) ) );
  vec2 skin = dir.xy + dir.z * vec2( 0.71, 0.37 ) + vState.z;
  vec4 slow = texture2D( uNoise, skin * 0.3 + vec2( uTime * 0.03, - uTime * 0.05 ) );
  vec3 col;
  float a, glow = 0.0;
  if ( kind < 0.5 ) {
    col = mix( mix( vec3( 0.03, 0.24, 0.42 ), vec3( 0.6, 0.9, 1.0 ), rim + 0.25 * slow.r ), mix( vec3( 0.02, 0.035, 0.03 ), vec3( 0.16, 0.18, 0.155 ), sun * sun ), evil );
    col = col * mix( 0.4, 1.0, uDay ) + pow( max( sun, 0.0 ), 24.0 ) * mix( 0.9, 0.25, evil );
    a = mix( 0.5 + 0.45 * rim, 0.88, evil ); glow = 0.15;
  } else if ( kind < 1.5 ) {
    float mid = face * face;
    col = mix( mix( vec3( 0.32, 0.8, 0.24 ), vec3( 1.0, 0.86, 0.42 ), mid ) * 1.3, mix( vec3( 0.2, 0.22, 0.11 ), vec3( 0.06, 0.08, 0.02 ), mid ), evil );
    a = mix( 0.2 + 0.8 * mid, 0.3 + 0.7 * rim + 0.25 * sun, evil ); glow = 0.8;
  } else if ( kind < 2.5 ) {
    col = mix( mix( vec3( 1.0, 0.78, 0.42 ), vec3( 0.9, 0.98, 0.85 ), slow.r ), vec3( 0.2, 0.185, 0.145 ), evil ) + mix( 1.0, 0.25, evil ) * pow( max( sun, 0.0 ), 30.0 );
    a = 0.12 + 0.85 * rim; glow = 0.6;
  } else if ( kind < 3.5 ) {
    float hot = smoothstep( 0.25, 0.75, texture2D( uNoise, skin * 0.4 + vec2( 0.0, - uTime * 0.3 ) ).r + face * 0.35 - 0.15 );
    col = mix( mix( vec3( 1.0, 0.17, 0.02 ), vec3( 1.0, 0.76, 0.26 ), hot ), mix( vec3( 0.022, 0.034, 0.01 ), vec3( 0.09, 0.105, 0.055 ), hot ), evil ) * ( 1.1 + hot );
    a = 0.95 - 0.6 * rim * ( 1.0 - evil ); glow = 0.45;
  } else if ( kind < 4.5 ) {
    // Arcs creep over the sphere: slow waves for a good god, a net of cracks for an evil one
    float wave = 1.0 - smoothstep( 0.0, 0.035, abs( slow.r - 0.5 ) );
    float net = 1.0 - smoothstep( 0.0, 0.09, texture2D( uNoise, skin * 0.55 + uTime * 0.06 ).b );
    float arc = mix( wave, net, evil );
    col = mix( vec3( 1.0, 0.72, 0.3 ), vec3( 0.14, 0.1, 0.16 ), evil ) * ( 0.6 + rim ) + arc * mix( 1.1, 0.3, evil );
    a = 0.14 + 0.5 * rim + arc * 0.85; glow = 0.85;
  } else if ( kind > 6.5 ) {
    float fold = sin(atan(dir.z,dir.x+1e-5)*5.0 + dir.y*3.0 + uTime);
    col = mix(vec3(0.06,0.45,0.035),vec3(0.068,0.038,0.023),evil) * (0.6 + sun);
    col += mix(vec3(0.84,1.,0.17),vec3(0.65,0.52,0.36),evil) * (rim + 0.6*smoothstep(0.7,1.,fold));
    a = 1.0; glow = 0.25;
  } else {
    float vein = 1.0 - smoothstep( 0.0, 0.14, texture2D( uNoise, skin * 0.42 ).b );
    vec3 stone = mix( vec3( 0.2, 0.13, 0.09 ), vec3( 0.075, 0.065, 0.05 ), evil ) * ( 0.35 + sun ) * mix( 0.5, 1.2, uDay );
    if ( kind > 5.5 ) stone = mix( ${glsl('stone')}, ${glsl('stoneLight')}, slow.r ) * ( 0.3 + sun ) * mix( 0.45, 1.15, uDay );
    vec3 heat = mix( vec3( 1.0, 0.32, 0.05 ), vec3( 0.2, 0.055, 0.02 ), evil );
    col = stone + ( kind > 5.5 ? vec3( 0.0 ) : heat * ( vein * 1.9 + rim * 0.55 + 0.12 ) );
    a = 1.0;
  }
  ${END}
}`;
export const ORBS = { vertex, fragment, varyings, attributes: { iPlace: 4, iState: 4 } };

/** detail: 8 for the few large ones, 2 for many small stones */
export const createOrbs = (scene, common, capacity = 16, detail = 8) => new Batch(scene, new T.IcosahedronGeometry(1, detail), ORBS.attributes, capacity, fxMaterial({ common, ...ORBS, side: T.FrontSide }), { order: 4, name: 'orbs' });
