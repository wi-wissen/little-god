// People move in the vertex shader. Attributes of a figure (1.75 m, facing +z, arms hanging, left hand at +x):
//   aLimb  part: 0 trunk, 1 head, 2/4 upper arm left/right, 3/5 forearm, 6/8 thigh left/right, 7/9 shin, 10 skirt
//   aRole  x: colour (0 its own, 1 clothes, 2 skin, 3 hair, 4 sash, 5 darker clothes); y: only drawn when … (see SHOW)
// Per instance: aAnim (anim now + 32 × before, blend, phase of the steps, seed), aLook (sex, age −1 child … 1 old, item, sash).

import * as T from 'three';
import { withAlign } from '../kit/index.js';
import { patch } from './material.js';

export const ANIMS = ['stand', 'walk', 'carry', 'chop', 'mine', 'dig', 'hammer', 'pray', 'eat', 'sleep', 'dance', 'cheer', 'flee', 'wave', 'kneel', 'sit', 'struggle', 'tumble'];
export const ITEMS = { none: 0, axe: 1, pick: 2, hoe: 3, hammer: 4, food: 5, wood: 6, ore: 7 };
/** aRole.y: 0 always, 1 … 7 the item of that number, 10 women, 11 men, 12 with sash */
export const SHOW = { always: 0, woman: 10, man: 11, sash: 12 };
/** Sash by job: none, worshipper/other, farmer, forester, miner, builder, breeder, refiner, people of the story */
export const SASH = ['#ffffff', '#f3ead8', '#ffd23f', '#7ccf4f', '#c98a5b', '#3fa7e0', '#ff5d73', '#b48ad8', '#fff0a0'];
export const JOB_SASH = { worshipper: 1, farmer: 2, forester: 3, miner: 4, builder: 5, breeder: 6, refiner: 7 };

export const folkUniforms = { uClock: { value: 0 }, uSash: { value: SASH.map((c) => new T.Color(c)) } };

export const FOLK_HOOKS = { normal: '#include <beginnormal_vertex>', place: '#include <project_vertex>' };

const HEAD = `
attribute float aLimb;
attribute vec2 aRole;
attribute vec4 aAnim;
attribute vec4 aLook;
uniform float uClock;
uniform vec3 uSash[ ${SASH.length} ];
struct Pose { vec4 trunk; vec2 head; vec4 armL; vec4 armR; vec4 legs; };
// trunk: lean, twist, roll, lift · head: nod, turn · arm: forward, sideways, elbow, – · legs: left, right, left knee, right knee

Pose folkPose( float id, float step_, float seed, float old ) {
  float t = uClock + seed * 50.0, b = sin( t * 1.6 );
  Pose p;
  p.trunk = vec4( 0.02, 0.0, 0.0, 0.0 ); p.head = vec2( 0.0 );
  p.armL = vec4( 0.05, 0.1, 0.18, 0.0 ); p.armR = p.armL; p.legs = vec4( 0.03, -0.03, 0.04, 0.04 );
  if ( id < 0.5 ) { // stand: breathe, shift the weight, look around
    float w = sin( t * 0.37 );
    p.trunk = vec4( 0.02 + b * 0.012, w * 0.08, w * 0.035, -0.004 ); p.head = vec2( 0.04 * b, 0.55 * smoothstep( 0.3, 0.8, abs( sin( t * 0.21 ) ) ) * sign( w ) );
    p.armL.x += b * 0.03; p.armR.x -= b * 0.03; p.legs = vec4( 0.05, -0.05, 0.05 + 0.1 * max( 0.0, w ), 0.05 + 0.1 * max( 0.0, -w ) );
  } else if ( id < 2.5 || abs( id - 12.0 ) < 0.5 ) { // walk, carry, flee
    float s = sin( step_ ), c = cos( step_ ), run = step( 11.0, id ), load = step( 1.5, id ) * ( 1.0 - run ), k = mix( mix( 0.5, 0.36, load ), 0.85, run );
    p.legs = vec4( k * s, - k * s, 0.12 + ( 0.7 + 0.6 * run ) * max( 0.0, c ), 0.12 + ( 0.7 + 0.6 * run ) * max( 0.0, - c ) );
    p.trunk = vec4( 0.05 + 0.13 * load + 0.2 * run, - 0.12 * s, 0.03 * c, - 0.45 * k * k * s * s + run * 0.05 * abs( c ) );
    p.armL = vec4( - 0.42 * s, 0.1, 0.3, 0.0 ); p.armR = vec4( 0.42 * s, 0.1, 0.3, 0.0 );
    if ( load > 0.5 ) { p.armR = vec4( 2.25, 0.25, 1.35, 0.0 ); p.head = vec2( - 0.1, 0.15 ); }
    if ( run > 0.5 ) { p.armL = vec4( 2.5 + 0.4 * s, 0.35, 0.5, 0.0 ); p.armR = vec4( 2.5 - 0.4 * s, 0.35, 0.5, 0.0 ); p.head.x = - 0.2; }
  } else if ( id < 6.5 ) { // chop, mine, dig, hammer
    float rate = id < 3.5 ? 3.6 : id < 4.5 ? 4.1 : id < 5.5 ? 3.0 : 7.0, q = fract( t * rate / 6.2832 ), w = q < 0.62 ? smoothstep( 0.0, 0.62, q ) : 1.0 - smoothstep( 0.62, 0.8, q );
    p.legs = vec4( 0.32, - 0.24, 0.38, 0.12 ); p.trunk = vec4( mix( 0.42, - 0.08, w ), 0.0, 0.0, - 0.05 ); p.head.x = mix( 0.1, 0.0, w );
    if ( id < 3.5 ) { p.trunk.y = mix( - 0.35, 0.55, w ); p.armL = p.armR = vec4( mix( 0.75, 2.1, w ), - 0.32, mix( 0.15, 0.7, w ), 0.0 ); }
    else if ( id < 4.5 ) { p.armL = p.armR = vec4( mix( 0.7, 2.75, w ), - 0.3, mix( 0.12, 0.8, w ), 0.0 ); }
    else if ( id < 5.5 ) { p.trunk.x = mix( 0.68, 0.38, w ); p.armL = p.armR = vec4( mix( 0.75, 1.35, w ), - 0.28, 0.35, 0.0 ); p.head.x = 0.25; }
    else { p.trunk.x = 0.22; p.armL = vec4( 0.95, - 0.1, 0.4, 0.0 ); p.armR = vec4( mix( 0.75, 1.75, w ), 0.05, mix( 0.45, 1.3, w ), 0.0 ); p.head.x = 0.2; }
  } else if ( id < 7.5 ) { // pray: on both knees, arms raised, then a deep bow
    float w = smoothstep( - 0.2, 0.7, sin( t * 0.8 ) );
    p.legs = vec4( - 0.12, - 0.12, 1.5, 1.5 ); p.trunk = vec4( mix( 0.02, 1.05, w ), 0.0, 0.0, - 0.43 ); p.armL = p.armR = vec4( mix( 2.5, 2.1, w ), 0.22, mix( 0.35, 0.1, w ), 0.0 ); p.head.x = mix( - 0.35, 0.3, w );
  } else if ( id < 8.5 ) { // eat
    float w = smoothstep( - 0.3, 0.6, sin( t * 2.6 ) );
    p.armL = vec4( 0.6, - 0.15, 1.15, 0.0 ); p.armR = vec4( mix( 0.55, 1.0, w ), - 0.1, mix( 1.2, 2.0, w ), 0.0 ); p.head.x = mix( 0.25, 0.05, w ); p.trunk.x = 0.06;
  } else if ( id < 9.5 ) { // sleep: the body lies through the matrix
    p.legs = vec4( 0.35, 0.12, 0.6, 0.25 ); p.armL = vec4( 0.35, 0.12, 1.1, 0.0 ); p.armR = vec4( 0.1, 0.35, 0.4, 0.0 ); p.trunk.x = 0.03 * b; p.head = vec2( 0.1, 0.3 );
  } else if ( id < 10.5 ) { // dance
    float s = sin( t * 4.6 ), c = cos( t * 4.6 );
    p.trunk = vec4( 0.0, 0.5 * s, 0.13 * s, 0.07 * abs( c ) - 0.03 ); p.armL = vec4( 1.9 + 0.7 * s, 0.75, 0.7, 0.0 ); p.armR = vec4( 1.9 - 0.7 * s, 0.75, 0.7, 0.0 );
    p.legs = vec4( 0.5 * max( 0.0, s ), 0.5 * max( 0.0, - s ), 0.9 * max( 0.0, s ), 0.9 * max( 0.0, - s ) ); p.head = vec2( 0.0, 0.3 * c );
  } else if ( id < 11.5 ) { // cheer
    float s = sin( t * 6.5 );
    p.armL = vec4( 2.75 + 0.2 * s, 0.35, 0.25 + 0.2 * s, 0.0 ); p.armR = vec4( 2.75 - 0.2 * s, 0.35, 0.25 - 0.2 * s, 0.0 ); p.trunk = vec4( - 0.08, 0.1 * s, 0.0, 0.09 * max( 0.0, sin( t * 6.5 ) ) ); p.head.x = - 0.25;
  } else if ( id < 13.5 ) { // wave
    p.armR = vec4( 2.65, 0.25 + 0.35 * sin( t * 6.0 ), 0.35 + 0.25 * sin( t * 6.0 + 0.6 ), 0.0 ); p.trunk.z = - 0.05; p.head = vec2( - 0.22, 0.0 );
  } else if ( id < 14.5 ) { // kneel on one knee, head bowed
    p.legs = vec4( 1.5, - 0.08, 1.52, 1.5 ); p.trunk = vec4( 0.4 + 0.02 * b, 0.0, 0.0, - 0.43 ); p.armL = vec4( 0.75, - 0.2, 0.9, 0.0 ); p.armR = vec4( 0.35, 0.05, 0.4, 0.0 ); p.head.x = 0.45;
  } else if ( id < 15.5 ) { // sit on the ground
    p.legs = vec4( 1.95, 1.85, 0.95, 0.79 ); p.trunk = vec4( 0.12 + 0.02 * b, 0.1 * sin( t * 0.5 ), 0.0, - 0.78 ); p.armL = vec4( 0.8, 0.0, 0.7, 0.0 ); p.armR = vec4( 0.8, 0.0, 0.7, 0.0 ); p.head.y = 0.4 * sin( t * 0.33 );
  } else if ( id < 16.5 ) { // struggle in the hand
    float s = sin( t * 9.0 ), c = cos( t * 7.6 );
    p.legs = vec4( 0.35 + 0.7 * s, 0.35 - 0.7 * s, 0.7 + 0.5 * c, 0.7 - 0.5 * c ); p.armL = vec4( 2.2 + 0.7 * c, 0.6, 0.5, 0.0 ); p.armR = vec4( 2.2 - 0.7 * c, 0.6, 0.5, 0.0 ); p.trunk = vec4( 0.15 * c, 0.3 * s, 0.12 * c, 0.0 ); p.head = vec2( - 0.2, 0.4 * s );
  } else { // tumble through the air
    float s = sin( t * 12.0 );
    p.legs = vec4( 0.5 + 0.3 * s, - 0.3 + 0.3 * s, 0.5, 0.7 ); p.armL = vec4( 1.2 + 0.4 * s, 1.1, 0.2, 0.0 ); p.armR = vec4( 1.2 - 0.4 * s, 1.1, 0.2, 0.0 ); p.trunk.x = - 0.2;
  }
  p.trunk.x += 0.32 * old * step( id, 2.5 ); p.head.x -= 0.25 * old * step( id, 2.5 );
  return p;
}
// Forward swing of something that hangs; negative: lean forward of something that stands
void folkSwing( inout vec3 p, inout vec3 n, vec3 o, float a ) {
  float s = sin( a ), c = cos( a ); p -= o;
  p = vec3( p.x, p.y * c + p.z * s, p.z * c - p.y * s ) + o; n = vec3( n.x, n.y * c + n.z * s, n.z * c - n.y * s );
}
void folkSide( inout vec3 p, inout vec3 n, vec3 o, float a ) {
  float s = sin( a ), c = cos( a ); p -= o;
  p = vec3( p.x * c - p.y * s, p.y * c + p.x * s, p.z ) + o; n = vec3( n.x * c - n.y * s, n.y * c + n.x * s, n.z );
}
void folkTurn( inout vec3 p, inout vec3 n, float a ) {
  float s = sin( a ), c = cos( a );
  p = vec3( p.x * c + p.z * s, p.y, p.z * c - p.x * s ); n = vec3( n.x * c + n.z * s, n.y, n.z * c - n.x * s );
}
void folkMove( inout vec3 p, inout vec3 n ) {
  float show = aRole.y, sex = aLook.x, child = max( 0.0, - aLook.y ), old = max( 0.0, aLook.y );
  bool gone = show > 0.5 && ( show < 9.5 ? abs( show - aLook.z ) > 0.5 : show < 10.5 ? sex < 0.5 || child > 0.6 : show < 11.5 ? sex > 0.5 || child > 0.1 : aLook.w < 0.5 );
  if ( gone ) { p = vec3( 0.0, 0.9, 0.0 ); return; }
  float now = mod( aAnim.x, 32.0 ), was = floor( aAnim.x / 32.0 ), k = aAnim.y;
  Pose a = folkPose( now, aAnim.z, aAnim.w, old );
  if ( k < 0.999 ) {
    Pose b = folkPose( was, aAnim.z, aAnim.w, old ); k = k * k * ( 3.0 - 2.0 * k );
    a.trunk = mix( b.trunk, a.trunk, k ); a.head = mix( b.head, a.head, k ); a.armL = mix( b.armL, a.armL, k ); a.armR = mix( b.armR, a.armR, k ); a.legs = mix( b.legs, a.legs, k );
  }
  float side = p.x > 0.0 ? 1.0 : - 1.0;
  if ( aLimb > 9.5 ) { // skirt: longer for women, follows the thighs
    float down = max( 0.0, 0.96 - p.y ) * mix( 1.0, 1.75, sex ), leg = side > 0.0 ? a.legs.x : a.legs.y, w = smoothstep( 0.0, 0.1, abs( p.x ) );
    p.y = min( p.y, 0.96 ) - down + max( 0.0, 0.96 - p.y );
    folkSwing( p, n, vec3( 0.0, 0.92, 0.0 ), mix( ( a.legs.x + a.legs.y ) * 0.5, leg, w ) * 0.72 );
  } else if ( aLimb > 5.5 ) {
    bool left = aLimb < 7.5; float hip = left ? a.legs.x : a.legs.y, knee = left ? a.legs.z : a.legs.w;
    if ( aLimb == 7.0 || aLimb == 9.0 ) folkSwing( p, n, vec3( 0.0, 0.48, 0.0 ), - knee );
    folkSwing( p, n, vec3( 0.0, 0.9, 0.0 ), hip );
  } else {
    if ( aLimb > 1.5 ) {
      bool left = aLimb < 3.5; vec4 arm = left ? a.armL : a.armR; float s = left ? 1.0 : - 1.0;
      if ( aLimb == 3.0 || aLimb == 5.0 ) folkSwing( p, n, vec3( 0.0, 1.14, 0.0 ), arm.z );
      vec3 o = vec3( s * 0.185, 1.41, 0.0 );
      folkSide( p, n, o, s * arm.y ); folkSwing( p, n, o, arm.x );
    } else if ( aLimb > 0.5 ) {
      vec3 o = vec3( 0.0, 1.49, 0.0 );
      p = o + ( p - o ) * ( 1.0 + 0.42 * child );
      folkSwing( p, n, o, - a.head.x ); folkTurn( p, n, a.head.y );
    }
    folkTurn( p, n, a.trunk.y ); folkSwing( p, n, vec3( 0.0, 0.92, 0.0 ), - a.trunk.x );
  }
  folkSide( p, n, vec3( 0.0, 0.9, 0.0 ), - a.trunk.z );
  p.y += a.trunk.w;
}
`;
const COLOUR = `
transformed = folkP;
{
  float seed = aAnim.w, r = aRole.x, good = smoothstep( 0.05, 0.5, aAlign );
  vec3 cloth = instanceColor.rgb, own = color.rgb;
  if ( r > 0.5 && r < 1.5 ) own *= cloth;
  else if ( r > 1.5 && r < 2.5 ) own *= mix( vec3( 0.86, 0.6, 0.44 ), vec3( 0.55, 0.34, 0.23 ), seed * seed );
  else if ( r > 2.5 && r < 3.5 ) own *= mix( mix( vec3( 0.075, 0.045, 0.03 ), vec3( 0.42, 0.2, 0.07 ), fract( seed * 7.3 ) ), vec3( 0.75, 0.74, 0.72 ), smoothstep( 0.3, 0.8, aLook.y ) );
  else if ( r > 3.5 && r < 4.5 ) own *= uSash[ int( aLook.w + 0.5 ) ];
  else if ( r > 4.5 ) own *= cloth * 0.55 + vec3( 0.05, 0.035, 0.02 );
  float grey = dot( own, vec3( 0.3, 0.6, 0.1 ) );
  vColor.rgb = mix( mix( vec3( grey ), own, 0.45 ) * vec3( 0.34, 0.36, 0.42 ), own, good );
}
`;

let shared = null, depth = null;
export const folkMaterial = () => (shared ??= patch(withAlign(new T.MeshStandardMaterial({ roughness: 0.85, vertexColors: true, side: T.DoubleSide })), 'folk', (s) => {
  Object.assign(s.uniforms, folkUniforms);
  s.vertexShader = (HEAD + s.vertexShader)
    .replace(FOLK_HOOKS.normal, `${FOLK_HOOKS.normal}\nvec3 folkP = position;\nfolkMove( folkP, objectNormal );`)
    .replace(FOLK_HOOKS.place, `${COLOUR}\n${FOLK_HOOKS.place}`);
}));
export const folkDepth = () => (depth ??= patch(withAlign(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })), 'folkDepth', (s) => {
  Object.assign(s.uniforms, folkUniforms);
  s.vertexShader = (HEAD + s.vertexShader).replace(FOLK_HOOKS.place, `vec3 folkN = vec3( 0.0, 1.0, 0.0 );\nfolkMove( transformed, folkN );\n${FOLK_HOOKS.place}`);
}));
