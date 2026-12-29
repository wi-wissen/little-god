// Thin layers on things of the town, in one draw call: ash on the fields, cracks in a weak piece of wall.

import * as T from 'three';
import { Batch, END, PLACE, fxMaterial } from './shared.js';

export const DUSTY = 0, CRACKED = 1;
const varyings = 'varying vec2 vPlace;\nvarying vec2 vUv2;\nvarying vec4 vState;';
const vertex = `
attribute vec4 iPlace; // middle of the foot, turn
attribute vec4 iForm; // width, depth (height of a wall), distance from the middle (layer above the ground), seed
attribute vec4 iState; // kind, strength, evil, -
void main() {
  float s = sin( iPlace.w ), c = cos( iPlace.w );
  vec2 q = position.xy;
  vUv2 = q;
  vState = vec4( iState.xyz, iForm.w );
  vec3 at = vec3( q.x * iForm.x, iForm.z, q.y * iForm.y );
  if ( iState.x > 0.5 ) {
    // Along the face of the wall, which leans inwards
    float y = ( q.y + 0.5 ) * iForm.y;
    at = vec3( q.x * iForm.x, y, sign( iForm.z ) * ( abs( iForm.z ) + 0.36 * exp( - y * 0.85 ) ) );
  }
  vPlace = vec2( at.x, iState.x > 0.5 ? at.y : at.z );
  vec3 wp = iPlace.xyz + vec3( at.x * c + at.z * s, at.y, at.z * c - at.x * s );
  ${PLACE}
}`;
const fragment = `
void main() {
  float evil = vState.z, seed = vState.w, a, glow = 0.0, day = mix( 0.3, 1.0, uDay );
  vec4 n = texture2D( uNoise, vPlace * 0.07 + seed );
  vec3 col;
  if ( vState.x < 0.5 ) {
    vec4 fine = texture2D( uNoise, vPlace * 0.31 + seed );
    vec2 edge = abs( vUv2 ) * 2.0;
    a = smoothstep( 0.68 - vState.y * 0.6, 0.88 - vState.y * 0.55, n.r * 0.6 + fine.a * 0.55 ) * sinks( 1.0, 0.86, max( edge.x, edge.y ) + ( fine.r - 0.5 ) * 0.25 ) * 0.92 * smoothstep( 0.0, 0.1, vState.y );
    col = mix( mix( vec3( 0.1, 0.095, 0.092 ), vec3( 0.24, 0.23, 0.22 ), fine.g ), mix( vec3( 0.035, 0.04, 0.055 ), vec3( 0.12, 0.14, 0.19 ), fine.g ), evil ) * day;
  } else {
    // One long crack from the crown to the foot, with branches; the wall is about to give way along it
    float x = vPlace.x, y = vPlace.y;
    float way = ( abs( fract( y * 0.37 + seed ) * 2.0 - 1.0 ) - 0.5 ) * 1.5 + ( abs( fract( y * 1.13 + seed * 3.0 ) * 2.0 - 1.0 ) - 0.5 ) * 0.5 + ( n.g - 0.5 ) * 0.8;
    float main_ = abs( x - way ) - 0.15 - 0.035 * y;
    float side = x - way, cell = floor( y / 1.7 ), toss = fract( sin( cell * 12.9898 + seed * 78.233 ) * 437.585 ), hand = toss < 0.5 ? - 1.0 : 1.0;
    float far = 1.6 + 2.8 * fract( toss * 7.3 ), out_ = side * hand;
    float rise = ( fract( y / 1.7 ) - 0.35 ) * 1.7 - out_ * 0.38 + ( abs( fract( out_ * 0.8 + toss ) * 2.0 - 1.0 ) - 0.5 ) * 0.4;
    float branch = abs( rise ) - 0.15 * sinks( far, 0.0, out_ );
    float twig = step( 0.0, out_ ) * step( out_, far );
    float crack = max( sinks( 0.035, 0.0, main_ ), sinks( 0.03, 0.0, branch ) * twig );
    float hair = sinks( 0.09, 0.03, texture2D( uNoise, vPlace * 0.12 + seed ).b ) * sinks( 3.2, 1.2, abs( side ) );
    // A soft light runs through it now and then
    float wave = pow( max( 0.5 + 0.5 * sin( y * 0.9 - uTime * 1.1 + seed * 6.0 ), 0.0 ), 5.0 );
    float shine = exp( - max( main_, 0.0 ) * 1.3 ) * ( 0.2 + 0.6 * wave ) + 0.3 * wave * hair;
    float cut = max( crack, hair * 0.75 );
    col = mix( mix( vec3( 1.0, 0.3, 0.03 ), vec3( 0.08, 0.42, 1.0 ), evil ), vec3( 0.006, 0.005, 0.005 ), cut * ( 1.0 - 0.35 * wave ) );
    a = max( cut * 0.95, shine ) * sinks( 0.5, 0.44, abs( vUv2.x ) ) * sinks( 0.5, 0.46, vUv2.y ) * vState.y;
    glow = ( 1.0 - cut ) * mix( 0.7, 0.1, uDay );
  }
  ${END}
}`;
export const SHEETS = { vertex, fragment, varyings, attributes: { iPlace: 4, iForm: 4, iState: 4 } };

/** Fields shown under ash at once, two layers each, and room for the wall */
export const createSheets = (scene, common) => new Batch(scene, new T.PlaneGeometry(1, 1, 2, 10), SHEETS.attributes, 100, fxMaterial({ common, ...SHEETS, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { order: 3, name: 'sheets' });
