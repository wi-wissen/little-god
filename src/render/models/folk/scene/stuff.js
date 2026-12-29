// Pictures and pieces of shader the people share. Pictures come from public/textures/folk; without them (tests) the colours remain.

import * as T from 'three';

export const textures = { base: `${globalThis.document?.documentElement?.dataset?.root ?? './'}textures/folk/`, all: new Map() };
/** @param {string} name @param {boolean} [colour] */
export function texture(name, colour = false) {
  if (!textures.all.has(name)) {
    const t = typeof document === 'undefined' ? new T.DataTexture(new Uint8Array(colour ? [200, 200, 200, 255] : [128, 128, 255, 255]), 1, 1) : new T.TextureLoader().load(`${textures.base}${name}.webp`);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = typeof document === 'undefined'; textures.all.set(name, t);
  }
  return textures.all.get(name);
}
export const NOISE = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 bump(vec3 p,vec3 n,float h){vec3 x=dFdx(p),y=dFdy(p),r=cross(y,n),q=cross(n,x);float d=dot(x,r);return normalize(abs(d)*n-sign(d)*(dFdx(h)*r+dFdy(h)*q));}
vec3 tex(vec3 p,vec3 n,vec3 t,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 u=dFdx(uv),v=dFdy(uv);vec3 k=cross(b,n),l=cross(n,a),X=k*u.x+l*v.x,Y=k*u.y+l*v.y;float s=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1e-20));return normalize(X*s*t.x+Y*s*t.y+n*t.z);}
`;
/** Light that creeps around the edge: red in skin. */
export const soft = (s, k) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', `vec3 irradiance=dotNL*directLight.color;reflectedLight.directDiffuse+=clamp((dot(geometryNormal,directLight.direction)+${k})/(1.+${k}),0.,1.)*(1.-dotNL)*${k}*directLight.color*BRDF_Lambert(material.diffuseColor);`)); };
export const uniforms = () => ({ uBad: { value: 0 }, uTime: { value: 0 }, uSway: { value: new T.Vector3() } });

export const after = (s, chunk, code) => { s.fragmentShader = s.fragmentShader.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`); };
