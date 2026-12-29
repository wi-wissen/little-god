// Tall shapes of light and dust around an upright axis: song of the siren, funnel of the hurricane. One draw call.

import * as T from 'three';
import { Batch, END, PLACE, fxMaterial } from './shared.js';

export const SONG = 0, STORM = 1;
const varyings = 'varying vec2 vRound;\nvarying vec4 vState;\nvarying float vSeed;';
const vertex = `
attribute vec4 iPlace; // foot, radius
attribute vec4 iState; // kind, evil, strength, height
attribute float iSeed;
void main() {
  float turn = position.x, h = position.y, ang = turn * 6.2831853, evil = iState.y, rad;
  vec2 lean = vec2( 0.0 );
  float high = iState.w;
  if ( iState.x < 0.5 ) {
    // Good: a calyx of light that opens and sways; evil: a crown of icy organ pipes
    float calyx = 0.5 + 0.5 * h * h + 0.07 * sin( ang * 6.0 + uTime * 0.7 ) * h + 0.04 * sin( ang * 11.0 - uTime * 0.9 ) * h;
    float pipe = fract( sin( mod( floor( turn * 24.0 + 0.001 ), 24.0 ) * 91.7 + 3.1 ) * 437.58 );
    rad = mix( calyx, 0.8 - 0.1 * h, evil );
    high *= mix( 0.85 + 0.15 * sin( ang * 5.0 + uTime * 0.6 ), 0.35 + 0.65 * pipe, evil );
  } else {
    rad = mix( 0.2 + 0.8 * pow( h, 1.5 ), 0.09 + 0.74 * pow( h, 2.8 ), evil );
    rad *= 1.0 + 0.08 * sin( ang * 3.0 + h * 9.0 - uTime * 5.0 );
    lean = vec2( sin( h * 3.2 + uTime * 1.3 ), cos( h * 2.7 + uTime * 1.1 ) ) * mix( 0.16, 0.3, evil ) * h;
  }
  vRound = vec2( turn, h );
  vState = iState;
  vSeed = iSeed;
  vec3 wp = iPlace.xyz + vec3( ( sin( ang ) * rad + lean.x ) * iPlace.w, h * high, ( cos( ang ) * rad + lean.y ) * iPlace.w );
  ${PLACE}
}`;
const fragment = `
void main() {
  float turn = vRound.x, h = vRound.y, evil = vState.y;
  vec3 col;
  float a, glow;
  if ( vState.x < 0.5 ) {
    float n = texture2D( uNoise, vec2( turn * 2.0 + vSeed, h * 0.3 - uTime * 0.03 ) ).r;
    float fold = 0.5 + 0.5 * sin( turn * 75.398 + n * 7.0 + uTime * 0.5 );
    // Every note runs upwards as a ring
    float note = pow( 0.5 + 0.5 * sin( h * 17.0 - uTime * 2.4 ), 6.0 );
    float silk = ( 0.18 + 0.5 * fold * fold + 0.3 * note ) * ( 1.0 - h ) * smoothstep( 0.0, 0.06, h );
    float bar = abs( fract( turn * 24.0 ) * 2.0 - 1.0 );
    float pipe = ( smoothstep( 0.25, 0.6, 1.0 - bar ) * 0.45 + pow( 1.0 - bar, 8.0 ) * 0.5 + 0.35 * pow( 0.5 + 0.5 * sin( h * 12.0 + uTime * 1.8 + floor( turn * 24.0 ) ), 8.0 ) ) * ( 1.0 - 0.75 * h ) * sinks( 1.0, 0.97, h );
    a = mix( silk, pipe, evil ) * vState.z;
    col = mix( mix( vec3( 1.0, 0.7, 0.42 ), vec3( 1.0, 0.92, 0.66 ), fold ), mix( vec3( 0.32, 0.42, 1.0 ), vec3( 0.75, 0.92, 1.0 ), pow( 1.0 - bar, 4.0 ) ), evil );
    glow = 0.85;
  } else {
    float swirl = turn * 2.0 + h * mix( 1.1, 2.4, evil ) - uTime * mix( 0.55, 0.85, evil );
    float n = texture2D( uNoise, vec2( swirl, h * 0.7 - uTime * 0.09 + vSeed ) ).r * 0.65 + texture2D( uNoise, vec2( swirl * 3.0, h * 1.9 + vSeed ) ).g * 0.35;
    float dense = smoothstep( mix( 0.32, 0.4, evil ), mix( 0.72, 0.6, evil ), n );
    a = ( mix( 0.16, 0.42, evil ) + mix( 0.62, 0.5, evil ) * dense ) * smoothstep( 0.0, 0.05, h ) * sinks( 1.0, 0.7, h ) * vState.z;
    vec3 dust = mix( vec3( 0.2, 0.14, 0.08 ), vec3( 0.55, 0.44, 0.29 ), n ), ink = mix( vec3( 0.012, 0.014, 0.022 ), vec3( 0.085, 0.1, 0.14 ), n );
    col = mix( dust, ink, evil ) * mix( 0.28, 1.0, uDay );
    // Cold light runs up inside the evil one
    float spark = evil * ( 1.0 - smoothstep( 0.0, 0.03, texture2D( uNoise, vec2( swirl * 0.5, h * 0.8 - uTime * 0.12 ) ).b ) );
    col += vec3( 0.06, 0.2, 0.8 ) * spark;
    a = max( a, spark * 0.6 * vState.z * sinks( 1.0, 0.7, h ) );
    glow = spark * 0.5;
  }
  ${END}
}`;
export const VEILS = { vertex, fragment, varyings, attributes: { iPlace: 4, iState: 4, iSeed: 1 } };

export const createVeils = (scene, common) => new Batch(scene, new T.PlaneGeometry(1, 1, 96, 14).translate(0.5, 0.5, 0), VEILS.attributes, 8, fxMaterial({ common, ...VEILS }), { order: 4, name: 'veils' });
