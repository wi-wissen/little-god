// Soft round cards in one draw call: columns of smoke and steam, rain clouds, glows.

import * as T from 'three';
import { Batch, END, PLACE, fxMaterial } from './shared.js';

/** Kinds of puffs */
export const SMOKE = 0, CLOUD = 1, GLOW = 2, STEAM = 3, THUNDERHEAD = 4, SLEET = 5;

const varyings = 'varying vec2 vUv2;\nvarying vec4 vState;\nvarying vec4 vTint;\nvarying float vAge;'; // seed, strength, evil, kind
const vertex = `
uniform vec2 uBlow; // the wind, m/s
attribute vec4 iPlace; // place, size in metres
attribute vec4 iState; // seed, strength, evil, kind
attribute vec4 iTint; // colour, height of the column
void main() {
  vUv2 = position.xy;
  vState = iState;
  vTint = iTint;
  vAge = 0.0;
  vec3 right = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] );
  vec3 up = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] );
  vec3 wp = iPlace.xyz;
  vec2 s = vec2( iPlace.w );
  float evil = iState.z, k = iState.x * 6.2831;
  if ( iState.w > 4.5 ) {
    // The rain shaft stays vertical even as the camera tilts down.
    up = vec3( 0.0, 1.0, 0.0 );
    s.y = iTint.w;
  } else if ( iState.w > 3.5 ) {
    s *= vec2( 1.22, 0.84 );
  } else if ( iState.w < 0.5 || iState.w > 2.5 ) {
    // Smoke rises, spreads and leans with the wind; good smoke rolls, evil smoke stands like a pillar
    float t = fract( uTime * mix( 0.15, 0.11, evil ) + iState.x );
    vAge = t;
    float h = t * iTint.w;
    wp += vec3( 0.0, h, 0.0 ) + vec3( uBlow.x, 0.0, uBlow.y ) * 0.42 * h * h * 0.02 * mix( 1.0, 0.35, evil );
    wp.xz += vec2( sin( k + t * 5.0 ), cos( k * 1.7 + t * 4.0 ) ) * iPlace.w * 0.3 * mix( 1.0, 0.3, evil );
    s *= 0.45 + t * mix( 1.5, 0.8, evil );
  } else if ( iState.w < 1.5 ) {
    wp.xz += vec2( sin( uTime * 0.35 + k ), cos( uTime * 0.28 + k ) ) * iPlace.w * 0.12;
    s *= vec2( mix( 1.0, 1.35, evil ), mix( 0.8, 0.5, evil ) );
  }
  wp += right * position.x * s.x + up * position.y * s.y;
  ${PLACE}
}`;
const fragment = `
void main() {
  float r = length( vUv2 ), evil = vState.z;
  vec3 col = vTint.rgb;
  float a, glow = 0.0;
  if ( vState.w > 4.5 ) {
    vec2 p = vec2( vUv2.x + vUv2.y * .21, vUv2.y );
    float curtain = texture2D( uNoise, p * vec2( .72, .07 ) + vState.x + vec2( 0., uTime * .075 ) ).r;
    float rain = texture2D( uNoise, p * vec2( 5.2, .15 ) + vec2( vState.x, uTime * .2 ) ).r;
    a = vState.y * sinks( 1., .50, abs( vUv2.x ) ) * sinks( 1., .63, abs( p.y ) ) * (.12 + curtain * .45 + smoothstep(.60,.78,rain) * .32);
    col *= mix( .35, 1., uDay ) * (.45 + rain);
  } else if ( vState.w > 3.5 ) {
    // Roll the lit tops over a low, dark cloud base. Erode the silhouette at two scales.
    vec2 uv = vUv2 * .18 + vState.x * vec2( 3.7, 5.3 ) + vec2( .018, -.01 ) * uTime;
    float n = texture2D( uNoise, uv ).r - .5;
    float grain = texture2D( uNoise, uv * 3.8 - vec2(.02, .014) * uTime ).r - .5;
    float edge = r + .62 * n + .24 * grain;
    float light = smoothstep( -.54, .95, vUv2.y + .47 * n + .27 * grain );
    float rim = smoothstep( .53, .88, edge ) * light;
    a = sinks( .94, .61, edge ) * sinks( 1., .83, r ) * vState.y;
    col *= .40 + light * 1.36 + rim * .77 + n * .65 + grain * .42;
    col *= mix( vec3( .71, .8, .91 ), vec3( 1.13, 1.03, .94 ), light * (1. - evil) + .36 * evil );
  } else if ( vState.w > 1.5 && vState.w < 2.5 ) {
    a = pow( max( 1.0 - r, 0.0 ), 2.2 ) * vState.y;
    // By day added light only bleaches
    a *= mix( 1.0, 0.45, uDay );
    glow = 1.0;
  } else {
    float n = texture2D( uNoise, vUv2 * mix( 0.13, 0.2, evil ) + vState.x * vec2( 3.7, 5.3 ) + uTime * 0.012 ).r - 0.5;
    a = sinks( 1.0, mix( 0.3, 0.55, evil ), r + n * mix( 1.1, 1.9, evil ) ) * vState.y * sinks( 1.0, 0.85, r );
    float light = 0.5 + 0.5 * vUv2.y + n * 0.6;
    col *= mix( 0.62, 1.15, light ) * mix( 0.22, 1.0, uDay );
    if ( abs( vState.w - 1.0 ) > 0.5 ) a *= smoothstep( 0.0, 0.14, vAge ) * ( 1.0 - vAge ) * ( 1.0 - vAge );
    if ( vState.w < 0.5 ) {
      // Lit by its fire at the foot
      col += mix( vec3( 0.9, 0.3, 0.06 ), vec3( 0.08, 0.28, 0.7 ), evil ) * pow2( max( 1.0 - vAge * 2.2, 0.0 ) ) * 0.7;
    }
  }
  ${END}
}`;
export const PUFFS = { vertex, fragment, varyings, attributes: { iPlace: 4, iState: 4, iTint: 4 } };

export const createPuffs = (scene, common, capacity, order = 4) => new Batch(scene, new T.PlaneGeometry(2, 2), PUFFS.attributes, capacity, fxMaterial({ common, ...PUFFS }), { order, name: 'puffs' });
