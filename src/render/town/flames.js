// All fires of the towns in one draw call: a flame that faces the camera, and a pool of light on the ground around it.

import * as T from 'three';
import { uniforms } from './material.js';

const VERT = `
attribute vec4 iFire;
attribute vec3 iLook;
uniform float uTime;
uniform float uNight;
varying vec2 vUv2;
varying vec3 vLook;
varying float vPower;
#include <common>
#include <fog_pars_vertex>
void main() {
  vUv2 = uv;
  vLook = iLook;
  float flat_ = step( 0.5, iLook.z );
  vPower = mix( uNight, 1.0, iLook.x );
  float s = iFire.w * mix( vPower, 1.0, flat_ ); // height of the flame, width of the light
  vec3 at = iFire.xyz;
  vec4 mvPosition;
  if ( flat_ > 0.5 ) mvPosition = viewMatrix * vec4( at + vec3( position.x, 0.0, - position.y ) * s, 1.0 );
  else { mvPosition = viewMatrix * vec4( at + vec3( 0.0, ( position.y + 0.44 ) * s * ( 0.94 + 0.06 * sin( uTime * 11.0 + iLook.y * 40.0 ) ), 0.0 ), 1.0 ); mvPosition.x += position.x * s * 0.72; }
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = `
uniform float uTime;
varying vec2 vUv2;
varying vec3 vLook;
varying float vPower;
#include <common>
#include <fog_pars_fragment>
void main() {
  vec3 hot = mix( vec3( 1.0, 0.8, 0.35 ), vec3( 0.95, 0.9, 0.62 ), vLook.x ), cold = mix( vec3( 1.0, 0.34, 0.06 ), vec3( 0.5, 0.4, 0.14 ), vLook.x );
  vec2 p = vUv2 * 2.0 - 1.0;
  float a, cover = 0.0; vec3 c;
  if ( vLook.z > 0.5 ) {
    float d = 1.0 - min( 1.0, length( p ) );
    a = d * d * mix( 0.42, 0.3, vLook.x ) * vPower * ( 0.9 + 0.1 * sin( uTime * 6.0 + vLook.y * 30.0 ) );
    c = mix( cold, hot, 0.35 );
  } else {
    float h = vUv2.y, t = uTime * 2.4 + vLook.y * 17.0;
    float wave = ( sin( h * 7.0 - t * 2.3 ) * 0.5 + sin( h * 13.0 - t * 3.7 ) * 0.3 ) * h * 0.34;
    float wide = 0.5 * sqrt( max( 0.0, 1.0 - h ) ) * smoothstep( -0.08, 0.2, h ) * ( 0.88 + 0.12 * sin( t * 3.1 ) );
    float d = abs( p.x + wave ) / max( wide, 0.001 );
    a = ( 1.0 - smoothstep( 0.5, 1.0, d ) ) * ( 1.0 - smoothstep( 0.8, 1.0, h ) );
    // Pale only in the core near the bowl; covers what is behind it, or grey daylight would wash the pale fire out
    float core = ( 1.0 - smoothstep( 0.05, 0.55, d ) ) * ( 1.0 - smoothstep( 0.12, 0.6, h ) );
    c = mix( cold, hot, core ) * 1.15; cover = 0.8;
  }
  if ( a < 0.01 ) discard;
  gl_FragColor = vec4( c, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      a *= exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
    #else
      a *= 1.0 - smoothstep( fogNear, fogFar, vFogDepth );
    #endif
  #endif
  gl_FragColor = vec4( gl_FragColor.rgb * a, a * cover );
}`;
export const FLAME_SHADER = { vertex: VERT, fragment: FRAG };

export function createFlames(parent, { capacity = 128, halos = true } = {}) {
  const base = new T.PlaneGeometry(1, 1);
  const material = new T.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uTime: uniforms.uTime, uNight: uniforms.uNight }, fog: true, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  let cap = 0, fire, look, n = 0, evil = 0;
  const mesh = new T.Mesh(new T.InstancedBufferGeometry(), material);
  mesh.frustumCulled = false; mesh.renderOrder = 4;
  function reserve(k) {
    if (k <= cap) return;
    const a = fire?.array, b = look?.array;
    cap = Math.max(k, cap * 2);
    const g = new T.InstancedBufferGeometry();
    g.setIndex(base.index); g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    fire = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); look = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    if (a) { fire.array.set(a); look.array.set(b); }
    g.setAttribute('iFire', fire); g.setAttribute('iLook', look);
    mesh.geometry.dispose(); mesh.geometry = g;
  }
  reserve(capacity);
  parent.add(mesh);
  function put(x, y, z, size, dark, flat) {
    reserve(n + 1);
    fire.array.set([x, y, z, size], n * 4); look.array.set([dark, (x * 0.37 + z * 0.71) % 1, flat], n * 3);
    n++;
  }
  return {
    mesh,
    get count() { return n; },
    begin() { n = evil = 0; },
    /** size: height in m; dark: 0 warm, burns at night … 1 pale and cold, burns always; ground: height of the light on the floor */
    add(x, y, z, size, dark, ground) { put(x, y, z, size, dark, 0); if (halos) put(x, ground + 0.12, z, 5 + 4 * size, dark, 1); evil += dark > 0.02 ? 1 : 0; },
    end() { mesh.geometry.instanceCount = n; fire.needsUpdate = look.needsUpdate = true; },
    update() { mesh.visible = n > 0 && (uniforms.uNight.value > 0.02 || evil > 0); },
    dispose() { parent.remove(mesh); mesh.geometry.dispose(); base.dispose(); material.dispose(); },
  };
}
