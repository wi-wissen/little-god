// Clothes dyed from the drawings: picture dress_<name> and its cold counterpart lie on the same mesh and change into each other; weave and grain are made here.

import * as T from 'three';
import { after, NOISE, soft, texture } from './stuff.js';

/** @param {object} U uniforms of the person @param {string} name */
export function dyedCloth(U, name) {
  const m = new T.MeshStandardMaterial({ map: texture(`dress_${name}`, true), roughness: 0.86, alphaTest: 0.5, side: T.DoubleSide }), E = { tCold: { value: texture(`dress_${name}_cold`, true) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, E); s.vertexShader = `attribute vec2 tone;attribute vec3 rest;varying vec2 vTone;varying vec3 vRest;uniform vec3 uSway;uniform float uTime;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone=tone;vRest=rest;transformed+=uSway*tone.y*1.1+vec3(sin(uTime*.9+rest.y*4.),0.,cos(uTime*.8+rest.x*5.))*.0016*tone.y;');
    s.fragmentShader = `uniform float uBad,uTime;uniform sampler2D tCold;varying vec2 vTone;varying vec3 vRest;\n${NOISE}${s.fragmentShader}`;
    after(s, 'map_fragment', `
vec4 co=texture2D(tCold,vMapUv);diffuseColor=mix(diffuseColor,co,uBad);float isWool=1.-min(1.,abs(vTone.x-1.)),isHide=1.-min(1.,abs(vTone.x-2.)),isMetal=1.-min(1.,abs(vTone.x-4.)),isPlate=1.-min(1.,abs(vTone.x-5.)),isSkin=1.-min(1.,abs(vTone.x-6.)),isCrest=1.-min(1.,abs(vTone.x-7.)),lum=dot(diffuseColor.rgb,vec3(.4,.45,.15));
vec2 th=vMapUv*vec2(2048.)*${'mix(.42,.30,isWool)'};float far=clamp(1.6-length(fwidth(th))*2.4,0.,1.);float wv=mix(.5+.25*(sin(th.x*6.283)*cos(th.y*3.1416)+sin(th.y*6.283)*cos(th.x*3.1416)),.5+.5*sin((th.x+th.y)*6.283),isWool);wv=mix(.5,wv,(1.-.6*isWool)*far*(1.-isHide)*step(vTone.x,2.5));
float fz=vn(vRest*vec3(420.,420.,420.))*.6+vn(vRest*1100.)*.4;if(isMetal>.5){float tr=vn(vRest*70.)*.6+vn(vRest*260.)*.4;diffuseColor.rgb*=mix(.8+.4*tr,.55+.7*tr,uBad);}if(isSkin>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4,.45,.15)))*vec3(1.04,.98,1.),uBad*.5);
diffuseColor.rgb*=mix((.86+.28*wv*.7+.18*(fz-.5)),1.,max(max(isMetal,isSkin),isPlate*.6))*mix(vec3(.93,.96,1.),vec3(1.),uBad);`);
    after(s, 'roughnessmap_fragment', 'roughnessFactor=mix(.88,.5+.25*fz,isHide);roughnessFactor=mix(roughnessFactor,mix(.36,.27,uBad),isMetal);roughnessFactor=mix(roughnessFactor,mix(.58+.2*fz,.24+.1*fz,uBad),isPlate);roughnessFactor=mix(roughnessFactor,.62,isSkin);roughnessFactor=mix(roughnessFactor,mix(.7,.42,uBad),isCrest);roughnessFactor=mix(roughnessFactor,.42,uBad*smoothstep(.28,.42,lum)*isWool);');
    after(s, 'metalnessmap_fragment', 'metalnessFactor=max(metalnessFactor,.45*isMetal);');
    after(s, 'emissivemap_fragment', '{vec3 rf=reflect(-normalize(vViewPosition),normal);float sky=smoothstep(.1,.75,rf.y)*smoothstep(1.1,.6,rf.y);totalEmissiveRadiance+=diffuseColor.rgb*isMetal*(.10+.5*sky)+vec3(.055,.06,.075)*isPlate*uBad*sky;}'); // a bright sky in metal and wet leather
    after(s, 'normal_fragment_maps', 'normal=bump(-vViewPosition,normal,wv*.00035+fz*.0004*(1.-max(max(isHide,isMetal),isSkin))+lum*mix(mix(.0016,.0024,max(isHide,isPlate)),.0,isMetal));');
    soft(s, 'vec3(.4,.32,.27)');
  };
  m.customProgramCacheKey = () => 'human-dress';
  // The holes of the shadow come from the picture that is worn: only that one is surely loaded (near/figures.js chill)
  const d = m.userData.depth = new T.MeshDepthMaterial({ map: m.map, alphaTest: 0.5 });
  d.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uBad: U.uBad }, E); s.fragmentShader = `uniform float uBad;uniform sampler2D tCold;\n${s.fragmentShader}`; after(s, 'map_fragment', 'diffuseColor=mix(diffuseColor,texture2D(tCold,vMapUv),uBad);'); };
  d.customProgramCacheKey = () => 'human-dress-depth'; return m;
}
