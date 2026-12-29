// Rings that spread on the water where something touches it: small waves with a light and a dark side, in one draw call.
//   ctx.world.rings.add(x, z, metres, strength 0 … 1, seconds, delay)

import * as T from 'three';

export const MOST = 40;
const VERT = `
attribute vec4 iRing;
attribute float iAge;
varying vec2 vAt; varying vec2 vRing;
#include <common>
#include <fog_pars_vertex>
void main() {
  vAt = position.xz; vRing = vec2( iAge, iRing.w );
  vec4 mvPosition = viewMatrix * vec4( iRing.x + position.x * iRing.z, 0.05, iRing.y + position.z * iRing.z, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = `
uniform vec3 uLight; uniform vec3 uDeep; uniform vec2 uFrom;
varying vec2 vAt; varying vec2 vRing;
#include <common>
#include <fog_pars_fragment>
void main() {
  float d = length( vAt );
  if ( d > 1.0 ) discard;
  // Three waves behind each other, the first one leads
  float front = sqrt( vRing.x ) * 0.92;
  float behind = ( front - d ) * 9.0;
  float wave = sin( behind * 3.6 ) * exp( - behind * behind * 0.22 ) * smoothstep( - 0.6, 0.1, behind );
  float side = dot( vAt / max( d, 0.02 ), uFrom ) * 0.5 + 0.5;
  float a = abs( wave ) * vRing.y * ( 1.0 - vRing.x ) * ( 1.0 - smoothstep( 0.8, 1.0, d ) ) * 0.75;
  if ( a < 0.01 ) discard;
  gl_FragColor = vec4( wave * ( 0.4 + 0.6 * side ) > 0.0 ? uLight : uDeep, 1.0 );
  #include <colorspace_fragment>
  #include <fog_fragment>
  gl_FragColor.a = a;
}`;
export const RING_SHADER = { vertex: VERT, fragment: FRAG };

/** @param {T.Object3D} parent @param {any} world @param {number} [most] */
export function createRings(parent, world, most = MOST) {
  const g = new T.InstancedBufferGeometry(), quad = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), place = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4), age = new T.InstancedBufferAttribute(new Float32Array(most), 1), list = [];
  g.setIndex(quad.index); g.setAttribute('position', quad.attributes.position); g.setAttribute('iRing', place); g.setAttribute('iAge', age); g.instanceCount = 0;
  const material = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uLight: { value: new T.Color() }, uDeep: { value: new T.Color() }, uFrom: { value: new T.Vector2(1, 0) } }, transparent: true, depthWrite: false, fog: true, toneMapped: false });
  const mesh = new T.Mesh(g, material), { uLight, uDeep, uFrom } = material.uniforms;
  mesh.name = 'rings'; mesh.frustumCulled = false; mesh.visible = false; parent.add(mesh);
  return {
    list, mesh,
    add(x, z, r, k = 1, life = 1.8, wait = 0) { if (list.length >= most) list.shift(); list.push({ x, z, r, k, life, t: -wait }); },
    /** @param {number} dt seconds */
    update(dt) {
      let n = 0;
      for (let i = list.length - 1; i >= 0; i--) if ((list[i].t += dt) >= list[i].life) list.splice(i, 1);
      for (const r of list) if (r.t >= 0) { place.setXYZW(n, r.x, r.z, r.r, r.k); age.setX(n++, r.t / r.life); }
      g.instanceCount = n; mesh.visible = n > 0;
      if (!n) return;
      place.needsUpdate = age.needsUpdate = true;
      const sky = world.skyUniforms, m = world.mood;
      if (!sky || !m) return;
      uLight.value.copy(sky.uLo.value).lerp(sky.uMid.value, 0.35); uDeep.value.copy(sky.uHi.value).multiplyScalar(0.22);
      uFrom.value.set(m.sunDir.x, m.sunDir.z).normalize();
    },
    clear() { list.length = 0; mesh.visible = false; },
    dispose() { mesh.removeFromParent(); g.dispose(); quad.dispose(); material.dispose(); },
  };
}
