// Domes of the shield miracle. Good: a smooth pearl of golden light; evil: a pointed crown of ice with ribs and facets.
// Hits run over the surface as ripples; the less strength is left, the more cracks show.

import * as T from 'three';
import { Batch, END, PLACE, fxMaterial } from './shared.js';

export const HITS = 3;
const varyings = 'varying vec3 vDir;\nvarying vec3 vPlace;\nvarying vec4 vState;\nvarying vec4 vHit0;\nvarying vec4 vHit1;\nvarying vec4 vHit2;';
const vertex = `
attribute vec4 iPlace; // middle on the ground, radius
attribute vec4 iState; // evil, strength left, opened, seed
attribute vec4 iHit0; // direction, time
attribute vec4 iHit1;
attribute vec4 iHit2;
void main() {
  vDir = position;
  vState = iState;
  vHit0 = iHit0; vHit1 = iHit1; vHit2 = iHit2;
  float evil = iState.x, high = max( position.y, 0.0 );
  vec3 p = position;
  p.y += evil * 0.3 * pow( high, 7.0 );
  p.xz *= 1.0 - evil * 0.07 * abs( sin( atan( p.z, p.x + 1e-5 ) * 6.0 ) ) * ( 1.0 - high );
  // It opens from the ground upwards
  p.y *= iState.z; p.xz *= 0.55 + 0.45 * iState.z;
  vec3 wp = iPlace.xyz + p * iPlace.w;
  vPlace = wp;
  ${PLACE}
}`;
const fragment = `
float ripple( vec4 hit, vec3 dir ) {
  float age = uTime - hit.w;
  if ( age < 0.0 || age > 1.4 || hit.w <= 0.0 ) return 0.0;
  float way = acos( clamp( dot( dir, hit.xyz ), - 1.0, 1.0 ) );
  float ring = exp( - pow2( ( way - age * 0.95 ) * 9.0 ) ) + 0.5 * exp( - pow2( ( way - age * 0.6 ) * 11.0 ) );
  return ( ring + exp( - way * way * 50.0 ) * ( 1.0 - age ) ) * ( 1.0 - age / 1.4 );
}
void main() {
  float evil = vState.x, left = vState.y;
  vec3 dir = normalize( vDir ), eye = normalize( cameraPosition - vPlace );
  vec3 flat_ = normalize( cross( dFdx( vPlace ), dFdy( vPlace ) ) );
  float face = mix( abs( dot( dir, eye ) ), abs( dot( flat_, eye ) ), evil );
  float rim = pow( max( 1.0 - face, 0.0 ), mix( 2.6, 1.7, evil ) );
  float foot = sinks( 0.2, - 0.02, dir.y );
  float silk = texture2D( uNoise, dir.xz * 0.35 + vec2( dir.y * 0.4 - uTime * 0.012, uTime * 0.017 + vState.w ) ).r;
  float rib = evil * pow( abs( cos( atan( dir.z, dir.x + 1e-5 ) * 6.0 ) ), 40.0 ) * sinks( 1.0, 0.7, dir.y );
  float hits = ripple( vHit0, dir ) + ripple( vHit1, dir ) + ripple( vHit2, dir );
  float crack = ( 1.0 - smoothstep( 0.0, 0.07, texture2D( uNoise, dir.xz * 0.5 + dir.y * 0.3 ).b ) ) * sinks( 0.75, 0.1, left );
  float a = rim * 0.55 + foot * 0.28 + smoothstep( 0.45, 0.8, silk ) * 0.1 + rib * 0.4 + hits * 0.75 + crack * 0.5 + 0.03;
  a *= vState.z * ( gl_FrontFacing ? 1.0 : 0.55 );
  vec3 pearl = mix( vec3( 1.0, 0.74, 0.36 ), vec3( 0.86, 0.95, 0.72 ), silk ) + vec3( 0.35, 0.25, 0.1 ) * hits;
  vec3 ice = mix( vec3( 0.3, 0.45, 1.0 ), vec3( 0.7, 0.92, 1.0 ), rim + rib ) + 0.35 * hits;
  vec3 col = mix( pearl, ice, evil );
  float glow = 0.72;
  ${END}
}`;
export const DOMES = { vertex, fragment, varyings, attributes: { iPlace: 4, iState: 4, iHit0: 4, iHit1: 4, iHit2: 4 } };

export const createDomes = (scene, common, capacity = 8) => new Batch(scene, new T.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), DOMES.attributes, capacity, fxMaterial({ common, ...DOMES }), { order: 6, name: 'domes' });
