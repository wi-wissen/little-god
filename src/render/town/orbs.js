// Glass balls on the altar, one for each miracle its god commands; they float and glow. One draw call.

import * as T from 'three';
import { uniforms } from './material.js';

/** Colour under a good and under an evil god: peat water, moss, bone, marsh light, heather, rust */
export const ORBS = { water: ['#4fc3f7', '#304a47'], heal: ['#7fe08a', '#59632d'], shield: ['#ffd75a', '#7d7563'], fire: ['#ff9a3c', '#6d7d50'], lightning: ['#d9b3ff', '#6c5c72'], overgrowth: ['#9eda42', '#634c40'] };
const TONES = Object.fromEntries(Object.entries(ORBS).map(([k, v]) => [k, v.map((c) => new T.Color(c))])), WHITE = [new T.Color('#fff'), new T.Color('#a39a86')];

const VERT = `
attribute vec4 iPlace;
attribute vec3 iTone;
uniform float uTime;
varying vec3 vTone;
varying vec3 vN;
varying vec3 vView;
varying vec3 vIn;
#include <common>
#include <fog_pars_vertex>
void main() {
  vTone = iTone; vN = normalMatrix * normal; vIn = position;
  vec3 at = iPlace.xyz + vec3( 0.0, 0.12 * sin( uTime * 1.3 + iPlace.w * 6.0 ), 0.0 );
  vec4 mvPosition = viewMatrix * vec4( at + position, 1.0 );
  vView = - mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = `
uniform float uTime;
varying vec3 vTone;
varying vec3 vN;
varying vec3 vView;
varying vec3 vIn;
#include <common>
#include <fog_pars_fragment>
void main() {
  float f = clamp( dot( normalize( vN ), normalize( vView ) ), 0.0, 1.0 ), rim = pow( 1.0 - f, 2.5 );
  float swirl = 0.5 + 0.5 * sin( vIn.x * 11.0 + 3.0 * sin( vIn.y * 7.0 + uTime ) + vIn.z * 9.0 );
  vec3 c = vTone * ( 0.55 + 0.4 * swirl + 0.7 * pow( f, 5.0 ) ) + vec3( 0.12 + 0.45 * max( vTone.r, max( vTone.g, vTone.b ) ) ) * rim;
  gl_FragColor = vec4( c, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
export const ORB_SHADER = { vertex: VERT, fragment: FRAG };

export function createOrbs(parent, capacity = 48) {
  const ball = new T.IcosahedronGeometry(0.38, 3), g = new T.InstancedBufferGeometry(), place = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4), tone = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3), c = new T.Color();
  g.setAttribute('position', ball.attributes.position); g.setAttribute('normal', ball.attributes.normal); g.setAttribute('iPlace', place); g.setAttribute('iTone', tone);
  const material = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uTime: uniforms.uTime }, fog: true });
  const mesh = new T.Mesh(g, material);
  let n = 0;
  mesh.frustumCulled = false; mesh.visible = false;
  parent.add(mesh);
  return {
    get count() { return n; },
    begin() { n = 0; },
    add(x, y, z, name, dark) {
      if (n >= capacity) return;
      const [good, evil] = TONES[name] ?? WHITE;
      place.array.set([x, y, z, n * 0.37], n * 4); c.copy(good).lerp(evil, dark).toArray(tone.array, n * 3);
      n++;
    },
    end() { g.instanceCount = n; mesh.visible = n > 0; place.needsUpdate = tone.needsUpdate = true; },
    dispose() { parent.remove(mesh); g.dispose(); ball.dispose(); material.dispose(); },
  };
}
