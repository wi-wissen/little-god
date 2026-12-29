// Skin, eyes, hair, teeth and silver of the drawn people. Pictures: public/textures/folk (CC0, see SOURCES.md there).

import * as T from 'three';
import { after, NOISE, soft, texture } from './stuff.js';

const flat = (s) => s.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
function wire(m, key, U, E, head, change, attr = '') {
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, E); s.vertexShader = `${attr}${s.vertexShader}`; s.fragmentShader = `uniform float uBad,uTime;${head}\n${NOISE}${s.fragmentShader}`; change(s); };
  m.customProgramCacheKey = () => `human-${key}`; m.userData.u = E; return m;
}
const col = (h) => ({ value: new T.Color(h) });

const gl = (l) => l.map((x) => x.toFixed(3)).join();
const coolHair = (l = [0.8, 0.66, 0.62]) => l.map((x) => x.toFixed(3)).join();
/** Skin of a drawn head (tone: factor on the skin of the warm side, glow: light that goes through it into the shade; pale: 0..1, how far the cold side takes the warmth out of the skin; coldHair: factor on beard and hair there): the pictures hold only where something is painted (face_*: lips, blush, brow and lid line; fold_*: freckles, shade, hair ground); the colours are mixed here and can change. */
export function drawnSkin(U, o, head) {
  const cool = coolHair(o.coldHair), own = head && (o.skinTone || o.ground), t3 = (l = [1, 1, 1]) => `vec3(${gl(l)})`; // skinTone, ground: factors on the painted skin and on the painted hair, brows and lid line of a variant (a lock painted on the forehead is known by its colour)
  const m = new T.MeshPhysicalMaterial({ map: texture(head ? `skin_head_${o.painted}` : `skin_${o.skin}`, head), roughness: 0.6, specularIntensity: 0.28 });
  return wire(m, `drawn-${head}-${!!o.keepHair}-${cool}-${o.tone ?? ''}-${o.glow ?? ''}${own ? `-${o.skinTone}-${o.ground}` : ''}`, U, { tMask: { value: head ? texture(`mask_${o.painted}`, false) : null }, tFold: { value: head ? texture(`folds_${o.painted}`, false) : null }, uFold: { value: new T.Vector2() }, uBase: col(o.base), uPale: { value: o.pale ?? 1 }, uFlat: { value: head ? 0.45 : 0 }, uShut: { value: 0 }, uLid: { value: new T.Vector2(...(o.lid ?? [0.04, 0.0252])) } }, 'varying vec3 vRest;uniform float uShut;uniform vec2 uLid;uniform sampler2D tMask,tFold;uniform vec2 uFold;uniform vec3 uBase;uniform float uFlat,uPale;', (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=rest;');
    after(s, 'map_fragment', `
vec3 ma=${head ? 'texture2D(tMask,vMapUv).rgb' : 'vec3(0.)'},good=${head ? 'diffuseColor.rgb*vec3(.97,.99,1.10)*mix(vec3(1.),vec3(.84,.82,.90),texture2D(tMask,vMapUv).r)' + (own ? `*mix(${t3(o.skinTone)},${t3(o.ground)},max(max(texture2D(tMask,vMapUv).g,texture2D(tMask,vMapUv).b),smoothstep(.19,.09,diffuseColor.b/max(diffuseColor.r,.01))*step(.775,vMapUv.y)))` : '') : 'uBase*clamp(.55+.75*dot(diffuseColor.rgb,vec3(.3,.55,.15)),.6,1.12)'};${head ? 'vec3 fo=texture2D(tFold,vMapUv).rgb*2.;good*=mix(1.,fo.r,uFold.x)*mix(1.,fo.g,uFold.y);good*=mix(vec3(1.),vec3(1.06,.93,.93),clamp((fo.b-1.)*4.,0.,1.)*uFold.x);{vec2 le=(vec2(abs(vRest.x)-uLid.x,vRest.y-uLid.y*.476)*vec2(1.,1.25))/(uLid.y*.833);good=mix(good,uBase*vec3(.93,.84,.80),uShut*.8*smoothstep(1.15,.5,length(le))*step(0.,vRest.z)*(1.-ma.g));}' : ''}float lu=dot(good,vec3(.3,.5,.2)),l0=dot(uBase,vec3(.3,.5,.2));
vec3 red=good/max(lu,.001)-uBase/l0,evil=vec3(.50,.345,.285)*pow(lu/l0,.95)*(1.+red*vec3(1.15,1.1,1.));
evil=mix(evil,vec3(.33,.115,.105)*pow(lu/.25,.8),ma.r);evil=mix(evil,vec3(${o.keepHair ? '.10,.045,.03' : '.05,.034,.034'})*(.5+lu*6.),ma.g);evil=mix(evil,${o.keepHair ? `good*vec3(${cool})` : 'mix(vec3(.005,.004,.004),vec3(.20,.142,.128),pow(sqrt(lu)*1.5,1.3))*.6'},ma.b);
${o.tone ? `good*=vec3(${gl(o.tone)});` : ''}diffuseColor.rgb=mix(good,mix(good*vec3(.93,.90,.93),evil,uPale),uBad);`);
    if (head) after(s, 'roughnessmap_fragment', 'roughnessFactor=mix(.6,.36,ma.r);');
    after(s, 'normal_fragment_maps', 'normal=bump(-vViewPosition,normal,vn(vRest*1300.)*.000008+vn(vRest*420.)*.00001);normal=normalize(mix(normal,normalize(normalize(vViewPosition)+(viewMatrix*vec4(0.,.5,0.,0.)).xyz),uFlat));');
    soft(s, `mix(vec3(${gl(o.glow ?? [0.34, 0.13, 0.08])}),vec3(.2,.13,.14),uBad)`);
  }, 'attribute vec3 rest;varying vec3 vRest;\n');
}

/** Large painted eye; iris: [colour, cold colour, radius as share of the ball, wet shine]; inner: side of the nose */
export function drawnEye(U, [warm, cold, size, coat = 0.45], inner = 0) {
  const m = new T.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: coat, clearcoatRoughness: 0.08 });
  return wire(m, 'drawneye', U, { uLook: { value: new T.Vector3(0, 0, 1) }, uShut: { value: 0 }, uIris: col(warm), uCold: col(cold), uSize: { value: size }, uIn: { value: inner } }, 'uniform float uIn;varying vec3 vP;uniform vec3 uLook,uIris,uCold;uniform float uSize;', (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=normalize(normal);{float r2=1.-dot(vP,normalize(uLook));transformed+=vP*.0016*smoothstep(uSize*uSize*.62,0.,r2)*step(0.,dot(vP,uLook));}');
    after(s, 'color_fragment', `vec3 p=normalize(vP),L=normalize(uLook),X=normalize(cross(vec3(0.,1.,0.),L)),Y=cross(L,X);vec2 e=vec2(dot(p,X),dot(p,Y))/uSize;float r=dot(p,L)>0.?length(e):3.,an=atan(e.y,e.x);
float fib=vn(vec3(an*9.,r*2.5,3.))*.6+vn(vec3(an*24.,r*4.,7.))*.4;vec3 ir=mix(uIris,mix(uCold,vec3(dot(uCold,vec3(.3,.5,.2))),.45)*.62,uBad);ir*=(.55+.9*fib)*mix(1.35,.8,smoothstep(.35,.95,r))*(1.+.7*smoothstep(.2,-.9,e.y));ir=mix(ir,ir*.16,smoothstep(.7,.97,r));ir*=smoothstep(.40,.47,r)*.985+.015;
if(abs(p.y)>.55)discard;vec3 white=vec3(.66,.56,.48)*mix(vec3(1.),vec3(.86,.88,.92),uBad)*mix(1.,.5,smoothstep(.3,.85,abs(p.x)));white=mix(white,vec3(.55,.2,.16),smoothstep(.55,.72,p.x*uIn));vec3 c=mix(ir,white,smoothstep(.95,1.04,r));c*=mix(.22,1.,smoothstep(.34,.02,p.y+.05*abs(p.x)));diffuseColor.rgb=c;`);
    after(s, 'emissivemap_fragment', 'float hi=smoothstep(.15,.06,length(e-vec2(.24,.24)))+.10*smoothstep(.34,.05,length((e-vec2(-.25,-.6))*vec2(.7,1.4)));totalEmissiveRadiance+=vec3(1.,.95,.88)*min(hi,1.)*.8+ir*.08*step(r,1.);');
  }, 'varying vec3 vP;uniform vec3 uLook;uniform float uSize;\n');
}

export function plainCards(U) { return wire(new T.MeshStandardMaterial({ color: '#1a0e0a', roughness: 0.6, side: T.DoubleSide }), 'lash', U, {}, '', () => {}); }

/** Hair painted as a whole: picture hair_<name> with the light between the curls already in it, so the lamps add only a soft share. */
/** @param {'' | 'loose' | 'plait'} [kind] volume, loops cut out of the drawings, or braids (lock: light, looseness) @param {{ keepHair?: boolean, hairTone?: number[] }} [look] keepHair: the hair keeps its colour on the cold side; hairTone: factor on the drawn colour; coldHair: factor on the cold side; plaitTint: colour mixed into braids; under: ground colour of braids and long locks, strand: share of their picture in it */
export function paintedHair(U, name, kind = '', { keepHair: keep, hairTone: tone = [1, 1, 1], coldHair, under, strand = 0.6, plaitTint = '.36,.10,.018' } = {}) {
  const cool = coolHair(coldHair);
  const loose = kind === 'loose', plait = kind === 'plait';
  const m = new T.MeshStandardMaterial({ map: texture(`${kind ? 'loops' : 'hair'}_${name}`, true), roughness: 0.7, side: T.DoubleSide, alphaTest: loose ? 0.28 : 0.4, alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor }); // the picture's own alpha stays full
  return wire(m, `painted-hair-${kind}-${keep}-${tone}-${cool}-${under}-${strand}-${plait && plaitTint}`, U, {}, kind ? 'varying float vOne;' : '', (s) => {
    s.fragmentShader = flat(s.fragmentShader);
    // loops cut out of a drawing stand in its plane: they show only from about that side
    if (loose) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOne=lock.x;{float l=lock.y;transformed+=uSway*l*1.2+vec3(sin(uTime*1.3+rest.y*30.),0.,cos(uTime*1.1+rest.y*24.))*.0016*l;}'); after(s, 'alphamap_fragment', 'if(vOne>.25){float see=dot(normalize(vNormal),normalize(vViewPosition));diffuseColor.a*=smoothstep(.86,.96,vOne>.75?see:abs(see));}'); }
    if (plait) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOne=lock.x;transformed+=uSway*lock.y*.8+vec3(sin(uTime*1.1+rest.y*9.),0.,cos(uTime*.9+rest.x*9.))*.0012*lock.y;');
    after(s, 'map_fragment', `${plait ? `diffuseColor.a=1.;diffuseColor.rgb=${under ? `mix(vec3(${under.map((x) => x.toFixed(3))}),diffuseColor.rgb,${strand.toFixed(2)})` : keep ? `diffuseColor.rgb*vec3(${tone.map((x) => x.toFixed(3))})` : `mix(vec3(${plaitTint}),diffuseColor.rgb,.6)`}*vOne*.85;` : `diffuseColor.rgb*=vec3(${tone.map((x) => x.toFixed(3))});`}
float lum=dot(diffuseColor.rgb,vec3(.4,.45,.15));vec3 cold=${keep ? `diffuseColor.rgb*vec3(${cool})` : 'mix(vec3(.005,.004,.004),vec3(.20,.142,.128),pow(lum*1.5,1.3))'};diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.,1.04,1.1)*${loose ? '.72' : '1.'},cold,uBad);`);
    after(s, 'normal_fragment_maps', `normal=bump(-vViewPosition,normal,lum*.0007);normal=normalize(mix(normal,normalize(normalize(vViewPosition)+(viewMatrix*vec4(0.,.5,0.,0.)).xyz),${plait ? '.7' : '.55'}));`);
    soft(s, 'vec3(.6)');
  }, kind ? 'attribute vec3 rest;attribute vec2 lock;varying float vOne;uniform vec3 uSway;uniform float uTime;\n' : '');
}

/** Silver with a bright rim, veins and dark hollows. uv: across -1 .. 1, along 0 .. 1 */
export function filigree(U) {
  return wire(new T.MeshStandardMaterial({ roughness: 0.35, metalness: 0.3, side: T.DoubleSide }), 'filigree', U, {}, 'varying vec2 vJ;', (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvJ=uv;');
    after(s, 'color_fragment', 'float x=abs(vJ.x),v=abs(fract(vJ.y*9.-x*1.6)-.5)*2.,k=max(max(smoothstep(.62,.8,x),smoothstep(.22,.1,x)),smoothstep(.35,.1,v));diffuseColor.rgb=mix(vec3(.05,.055,.075),vec3(.78,.80,.86),max(k,step(vJ.y,.3)));');
  }, 'varying vec2 vJ;\n');
}

/** Hollow of the mouth: dark, with the tongue (uv.x = 1). */
export function mawMaterial() { return wire(new T.MeshStandardMaterial({ roughness: 0.55, side: T.DoubleSide }), 'maw', { uBad: { value: 0 }, uTime: { value: 0 } }, {}, 'varying float vT;', (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=uv.x;'); after(s, 'color_fragment', 'diffuseColor.rgb=mix(vec3(.028,.006,.006),vec3(.24,.055,.05),smoothstep(.3,.8,vT));'); }, 'varying float vT;\n'); }
/** Row of teeth: uv.x counts them, uv.y runs from the edge to the gums. */
export function toothMaterial(crowns = false) {
  if (crowns) return wire(new T.MeshStandardMaterial({ roughness: 0.53, side: T.DoubleSide }), 'crowns', {}, {}, 'varying vec2 vT;', (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=uv;');
    after(s, 'color_fragment', `
float arch=abs(vT.x), side=abs(fract(vT.x)-.5)*2., lower=step(.02,-vT.y), h=abs(vT.y)-lower*.05;
float crease=smoothstep(.70,1.,side), shade=smoothstep(.8,4.4,arch);
float canine=1.-smoothstep(.15,.55,abs(arch-2.5));
vec3 enamel=mix(vec3(.67,.576,.465),vec3(.57,.434,.30),.32*canine+.57*smoothstep(.24,.9,h));
enamel*=mix(vec3(.91,.97,1.),vec3(1.),smoothstep(0.,.20,h));
enamel*=1.-.10*crease-.24*lower;
enamel*=mix(vec3(1.),vec3(.39,.30,.23),shade);
diffuseColor.rgb=enamel*mix(vec3(1.),vec3(.42,.28,.21),smoothstep(.32,.89,h));`);
  }, 'varying vec2 vT;\n');
  return wire(new T.MeshStandardMaterial({ roughness: 0.75, side: T.DoubleSide }), 'teeth', { uBad: { value: 0 }, uTime: { value: 0 } }, {}, 'varying vec2 vT;', (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=uv;'); after(s, 'color_fragment', 'float gap=abs(fract(vT.x)-.5)*2.;diffuseColor.rgb=vec3(.74,.61,.49)*(1.-.16*smoothstep(.75,1.,gap))*mix(vec3(1.),vec3(.42,.32,.27),smoothstep(1.6,4.8,abs(vT.x)))*mix(vec3(1.),vec3(.78,.66,.6),vT.y*vT.y);'); }, 'varying vec2 vT;\n'); }
