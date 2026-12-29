// Flames as upright cards, one draw call for everything that burns. Good fire licks in round orange tongues, evil fire stands in
// tall, narrow blue spikes.

import { FLAME_GLOW, glsl } from './tones.js';
import { Batch, END, PLACE, card, fxMaterial } from './shared.js';

const varyings = 'varying vec2 vUv2;\nvarying vec3 vState;'; // seed, heat, evil
const vertex = `
attribute vec4 iPlace; // foot, height
attribute vec4 iState; // half width, seed, heat, evil
void main() {
  vUv2 = position.xy;
  vState = iState.yzw;
  vec3 eye = cameraPosition - iPlace.xyz;
  vec3 side = normalize( vec3( eye.z, 0.0, - eye.x ) + vec3( 1e-4, 0.0, 0.0 ) );
  // Seen from above, the card leans back a little so that it does not turn into a line
  vec3 up = normalize( mix( vec3( 0.0, 1.0, 0.0 ), vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] ), 0.45 ) );
  float h = iPlace.w * ( 0.35 + 0.65 * iState.z ) * mix( 1.0, 1.35, iState.w );
  float w = iState.x * ( 0.5 + 0.5 * iState.z ) * mix( 1.0, 0.72, iState.w );
  vec3 wp = iPlace.xyz + side * position.x * w + up * ( position.y - 0.08 ) * h + normalize( eye ) * iState.x * 0.4;
  ${PLACE}
}`;
const fragment = `
void main() {
  vec2 q = vUv2;
  float seed = vState.x, heat = vState.y, evil = vState.z;
  float t = uTime * ( 0.85 + 0.3 * seed ) + seed * 17.0;
  float n1 = texture2D( uNoise, vec2( q.x * 0.13 + seed * 3.1, q.y * 0.2 - t * 0.3 ) ).r;
  float n2 = texture2D( uNoise, vec2( q.x * 0.27 + seed, q.y * 0.42 - t * 0.55 ) ).g;
  float n = ( n1 * 0.62 + n2 * 0.38 - 0.5 ) * 2.4;
  float x = q.x + n * ( 0.1 + 0.42 * q.y ) * ( 1.0 - 0.6 * evil );
  // Round tongue, broad at the foot
  float profile = 0.82 * pow( max( 1.0 - q.y, 0.0 ), 0.72 ) * ( 0.4 + 0.6 * smoothstep( 0.0, 0.25, q.y ) );
  float round_ = 1.0 - abs( x ) / max( profile, 0.02 );
  // Three sharp points, the middle one highest
  float saw = 1.0 - abs( fract( x * 1.5 + 0.5 ) * 2.0 - 1.0 );
  float tall = ( 0.22 + 0.78 * saw * saw ) * ( 1.0 - 0.62 * abs( x ) );
  float spike = min( ( 1.0 - q.y / max( tall, 0.03 ) ) * 1.5, ( 1.0 - abs( x ) ) * 3.0 );
  float d = mix( round_, spike, evil ) + n * mix( 0.55, 0.22, evil );
  float a = smoothstep( 0.0, 0.34, d ) * smoothstep( 0.0, 0.08, q.y ) * sinks( 1.0, 0.86, q.y ) * smoothstep( 0.0, 0.2, heat );
  float core = smoothstep( 0.2, 0.95, d - q.y * 0.4 );
  // Dark tips, body in full colour, white only deep in the core near the foot
  vec3 col = mix( ${glsl('flameEdge')}, ${glsl('flameBody')}, smoothstep( 0.05, 0.6, d - q.y * 0.55 ) );
  col = mix( col, ${glsl('flameCore')}, smoothstep( 0.72, 1.0, core ) * sinks( 0.42, 0.12, q.y ) );
  float glow = mix( ${FLAME_GLOW.night}, ${FLAME_GLOW.day}, uDay );
  a *= 0.92;
  ${END}
}`;
export const FLAMES = { vertex, fragment, varyings, attributes: { iPlace: 4, iState: 4 } };

export const createFlames = (scene, common, capacity) => new Batch(scene, card(), FLAMES.attributes, capacity, fxMaterial({ common, ...FLAMES }), { order: 4, name: 'flames' });
