// Flaum keeps the regular face and curls. Only her clothing, arms and ornaments change.
import { ss, lerp } from '../kit/random.js';
import { arm, dye, mix, shade, bone, join, trunk, rows, waist, chest, profile, torso, skin, hide } from './advisorHands.js';
export { hands } from './advisorHands.js';
export const character = 'flaum';
export const fitHand = (h) => h;
const { sin, cos, PI, abs, max, pow } = Math,
  tau = 2 * PI;
const pearl = dye('ffecdb'),
  honey = dye('d79839'),
  straw = dye('ffd580'),
  silk = dye('efc59c'),
  chalk = dye('fff9ef');
const metal = { kind: 2 },
  cloth = { kind: 3 },
  trim = { kind: 4 },
  mist = { kind: 5 };
const grain = `
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float field(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}`;
export const fragment = `
varying vec3 vC,vN,vF,vRest;
varying vec2 vUv2;
uniform float uPainted;
uniform sampler2D tDress;
${grain}
void main(){
 if(grid()>=uShown)discard;
 vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
 vec3 l=normalize(vec3(-.54,.63,.64));
 float d=dot(l,n),r=pow(1.-abs(n.z),3.),h=max(0.,dot(normalize(l+vec3(0,0,1)),n));
 vec2 p=vUv2;
 float noise=hash(floor(p*800.))-.5;
 float speck=field(p*255.);
 vec3 c=vC;
 float mat=vF.z;
 vec3 o;
 if(mat>.5&&mat<1.5){
   vec3 rest=vec3(abs(vRest.x),vRest.yz);
   float blush=1.-smoothstep(.006,.084,distance(rest,vec3(.271,1.113,.027)))+.68*smoothstep(.173,.295,rest.z)*smoothstep(.29,.38,rest.x);
   float warm=field(rest.xy*12.+rest.z*6.)-.5;
   c=vec3(.656,.25,.102)*mix(clamp(c.r/.672,.53,1.),1.,.28);
   c*=vec3(1.+.037*blush,1.-.103*blush+.038*warm,1.-.062*blush+.041*warm);
   o=c*mix(vec3(.39,.24,.24),vec3(1.13,1.09,1.04),smoothstep(-.55,1.,d))+vec3(.072,.028,.012)*r+.032*pow(h,16.);
   o*=1.+noise*.043+(speck-.5)*.043;
 }else if(mat>1.5&&mat<2.5){
   float reflection=.32+.55*max(d,0.)+.47*pow(.5+.5*n.y,8.)+.16*sin(12.*n.y+5.*n.x);
   o=c*reflection*(.94+.08*noise)+vec3(1.,.81,.49)*(.86*pow(h,38.)+.08*pow(h,6.)+.19*r);
 }else if(mat>4.5&&mat<5.5&&vF.x>.5){
   // Dyed wool absorbs the light between fibres. No glossy rim.
   o=c*mix(vec3(.42,.34,.31),vec3(.99,.97,.94),smoothstep(-.4,.94,d));
   o*=.92+.19*field(vRest.xy*230.+vRest.z*97.);
 }else if(mat>5.5){
   // Pleats travel down the panel in rest UVs. Sample the painted gauze of
   // the original back view, avoiding the painted bow, hands and hem.
   float layer=mat-6.,u=p.x,t=p.y;
   float x=vF.x+.085*sin(t*9.+u*93.)+.045*field(vec2(u*148.,t*7.));
   float ridge=sin(6.283*x);
   float thread=field(vec2(x*12.,t*5.));
   float ripple=sin(18.85*x+t*3.1)+.52*sin(37.7*x-t*8.);
   vec2 swatch=abs(fract(vec2(x*.36+.23*layer,t*.81+layer*.13))-.5);
   vec3 cloth=texture2D(tDress,vec2(.694-.075*t+swatch.x*.115,.622-.406*swatch.y)).rgb;
   float silk=mix(1.,clamp(dot(cloth,vec3(.29,.6,.11))/.54,.33,1.68),.68*uPainted);
   float rim=1.-t;
   float side=layer<.5?1.:min(u,1.-u)*2.65;
   float seam=min(rim,side);
   float along=rim<side?u*2.7:t;
   float feather=field(vec2(along*53.,layer+seam*15.));
   float filaments=field(vec2((along+seam*.36)*310.,layer+seam*17.));
   float micro=field(vec2((along+seam*.36)*600.,layer+seam*22.));
   float edge=seam-(.004+.014*feather+.034*filaments+.016*micro);
   if(edge<0.)discard;
   float relief=.92+.14*ridge+.126*ripple+.4*(thread-.5);
   float light=.61+.34*max(0.,d)+.075*n.y;
   o=c*light*silk*relief*vec3(1.08,1.01,1.03);
   o+=vec3(1.,.79,.65)*(.14*r+.09*pow(h,9.));
   // Pale silky nap, with interrupted warm threads on the inside of the fringe.
   float lace=(1.-smoothstep(.019,.102,seam))*(.56+.42*filaments);
   o=mix(o,vec3(1.,.886,.8),lace);
   float braid=seam-.071-.005*sin(along*115.);
   float stitch=(1.-smoothstep(.0008,.003,abs(braid)))*smoothstep(.38,.76,feather);
   vec2 sprig=vec2(fract(18.*along+.4*layer)-.5,braid*25.);
   float bud=length(sprig*vec2(1.8,1.));
   o+=vec3(.87,.52,.18)*(1.-smoothstep(.05,.20,bud));
   float leaf=abs(sprig.y+1.6*abs(sprig.x)-.6);
   o+=vec3(.46,.29,.12)*(1.-smoothstep(.0,.13,leaf))*smoothstep(.02,.16,sprig.y);
   float threadlight=smoothstep(.57,.84,thread+.11*ripple);
   o+=vec3(.26,.205,.168)*threadlight*(.28+(1.-smoothstep(.04,.31,seam)));
   o=mix(o,vec3(1.25,.78,.28),stitch);
   o*=1.+noise*.124;
 }else{
   vec2 folded=abs(2.*fract((p*vec2(5.,2.8)+.09*field(25.*p))*.5)-1.)-.5;
   vec3 textureColour=texture2D(tDress,vec2(.673,.40)+vec2(.048,.21)*folded).rgb;
   float silk=mix(1.,clamp(dot(textureColour,vec3(.29,.6,.11))/.45,.51,1.56),.42*uPainted);
   float thread=sin(p.x*1314.+p.y*523.)*sin(p.y*1020.-p.x*550.);
   float gloss=mat>3.5&&mat<4.5?.22:.07;
   float shade=.48+.13*n.y+.54*max(0.,d);
   o=c*mix(vec3(.88,.7,.62),vec3(1.,1.,1.),smoothstep(-.24,.71,d))*shade;
   o*=silk*(.97+.16*noise+.08*thread+.07*speck);
   o+=vec3(1.,.86,.68)*(.19*r+gloss*pow(h,14.));
   if(mat>4.5)o+=.15*c;
 }
 gl_FragColor=vec4(o,1.);
 #include <colorspace_fragment>
}`;
// Translucent fibres. The individual tufts and seeds move with the bone they grow on.
export const embers = `
varying vec3 vC,vF; varying vec2 vUv2;
uniform float uShown;
${grain}
void main(){
 float a=vUv2.x;
 if(vF.z>2.5){
   // Radial bundles split into shorter individual fibres. The pattern lives
   // in the tuft's own UVs so it follows the cords without crawling.
   vec2 p=vUv2*2.-1.;
   float seed=vF.x*137.;
   p.y+=.08*dot(p,p);
   float d=length(p);
   vec2 dir=p/max(.025,d);
   vec2 root=dir*(1.+.09*d)+.13*p.yx+.09*(field(5.*p+seed)-.5);
   float bunch=field(5.*root+seed);
   float curl=field(20.*root+seed+2.*d);
   float hair=field(47.*root+seed+.6*curl);
   float nap=field(33.*p+seed);
   float end=.49+.24*bunch+.135*curl+.125*hair;
   float shade=clamp(.61+.65*p.y-.27*p.x-.46*d*d,0.,1.);
   float fibre=.55+.4*bunch+.25*curl+.14*hair+.14*nap;
   vec3 tint=mix(vec3(.39,.21,.115),vec3(1.,.905,.78),shade)*fibre;
   a=(1.-smoothstep(end-.18,end,d))*(.48+.38*hair+.14*curl);
   gl_FragColor=vec4(tint,a*uShown);
   #include <colorspace_fragment>
   return;
 }
 if(vF.z>.5){
   vec2 p=vUv2*2.-1.;float d=length(p),angle=atan(p.y,p.x);
   float f=hash(vec2(floor(angle*16.+vF.x),vF.x));
   float hair=smoothstep(.32,.85,sin(angle*61.+f*12.+d*.84));
   if(vF.z<1.5)a=(1.-smoothstep(.39,.8+.2*f,d))*(.5+.5*hair);
   else a=(1.-smoothstep(.04,.21,d))+.79*hair*(1.-smoothstep(.38,.93,d))*smoothstep(.16,.38,d);
 }
 gl_FragColor=vec4(vC*1.14,a*uShown);
 #include <colorspace_fragment>
}`;
const cord = (s, pts, r, c, w, fx = metal, n = 7) =>
  s.tube(
    pts,
    n,
    () => r,
    () => c,
    typeof w === 'function' ? w : () => w,
    typeof fx === 'function' ? fx : () => fx,
  );
function tuft(veil, p, r, w, sway = 0, kind = 1) {
  veil.sheet(1, 1, (u, t) => [[p[0] + (u * 2 - 1) * r, p[1] + (2 * t - 1) * r, p[2]], chalk, w, { kind, uv: [u, t], glow: 23 * p[0], sway }], false);
}
function pom(s, veil, p, r, w, sway) {
  s.ball(p, r * 0.81, (t) => mix(chalk, silk, t * t), w, { kind: 5, sway }, 14);
  tuft(veil, [p[0], p[1], p[2] + r * 0.54], r * 1.47, w, sway);
}
// Matte centre and overlapping tufts. The three angled planes and two caps
// keep a soft silhouette on turns without modelling individual strands.
function wool(s, veil, p, r, seed) {
  const sway = 0.08;
  s.ball(p, r * 0.79, dye('f5dcc0'), waist, { kind: 5, glow: 0.7, sway }, 14, [1.04, 1, 1]);
  for (const [i, angle] of [1.12, -1.12, 0, Math.PI, 0].entries()) {
    const reach = r * (i === 4 ? 0.85 : 0.28);
    veil.sheet(1, 1, (u, t) => {
      const x = (2 * u - 1) * r * 1.64;
      const pos = [
        p[0] + x * cos(angle) + reach * sin(angle),
        p[1] + (2 * t - 1) * r * 1.56,
        p[2] - x * sin(angle) + reach * cos(angle),
      ];
      return [pos, pearl, waist, { kind: 3, glow: seed + i * 0.07, sway, uv: [u, t] }];
    }, false);
  }
}
function jacket(s, veil) {
  s.sheet(56, 24, (u, t) => {
    const a = u * tau,
      y = lerp(1.319 - 0.167 * ss(0.39, 1, cos(a)), 0.995, t);
    return [torso(a, y, 0.009 + 0.003 * cos(33 * a + 5 * t)), shade(silk, 0.83 + 0.14 * cos(a * 14 + t * 4)), trunk(y), cloth];
  });
  // The head includes the neck. Continue it behind the open wrap, tapering
  // inside the original skin near the throat so the neck can turn freely.
  s.sheet(32, 10, (u, t) => {
    const a = u * tau,
      y = 1.349 - 0.204 * t;
    const p = torso(a, y, -0.004);
    p[2] -= 0.034 * ss(1.206, 1.339, y);
    p[0] *= 1 - 0.39 * ss(1.259, 1.349, y);
    return [p, shade(skin, 0.94 + 0.06 * cos(a)), trunk(y), hide];
  });
  for (const q of [-1, 1]) {
    s.sheet(
      14,
      18,
      (u, t) => [[q * (0.068 + 0.063 * u), 1.261 + (0.085 - 0.024 * u) * sin(t * PI), 0.02 + 0.094 * cos(t * PI)], pearl, chest, cloth],
      false,
    );
    const wrap = (u, t) => {
      const a = q * (t * 2.35 - 1.075 + (u - 0.5) * (0.96 - 0.26 * t)),
        y = 1.019 + 0.311 * t - (u - 0.5) * 0.065 - 0.023 * sin(PI * t);
      const p = torso(a, y, 0.011 + ss(1.06, 1.16, y) * (0.005 + 0.004 * cos(31 * u + 3 * t) + 0.002 * cos(53 * u - t * 5) + (q === 1 ? 0.013 : 0)));
      const top = ss(0.78, 1, t);
      p[0] = lerp(p[0], q * (0.068 + 0.069 * u), top);
      p[1] = lerp(p[1], 1.348 - 0.024 * u, top);
      p[2] = lerp(p[2], 0.013, top) + 0.019 * sin(PI * t) - 0.075 * ss(0.38, 0, t);
      // Tuck the inner edge under the overlapping front panel.
      if (q < 0) p[2] -= 0.032 * ss(0.68, 0.47, t) * ss(0.52, 0, u);
      p[2] -= 0.02 * ss(1.115, 1.074, y);
      return p;
    };
    s.sheet(22, 28, (u, t) => [wrap(u, t), shade(pearl, 0.88 + 0.12 * cos(31 * u + 3 * t)), trunk(wrap(u, t)[1]), cloth], false);
    for (const u of [0.035, 0.95])
      cord(
        s,
        rows(26, (t) => wrap(u, t)),
        0.0026,
        u < 0.5 ? straw : silk,
        (t) => trunk(wrap(u, t)[1]),
        trim,
        6,
      );
  }
  // Leave the front of the mantle open, with its fringes falling over the sleeves.
  const cape = (u, t) => {
    const gap = 1.04 + 0.22 * t,
      a = lerp(gap, tau - gap, u),
      front = max(0, cos(a)),
      x = abs(sin(a)),
      r = 0.073 + 0.134 * t;
    const y = 1.36 - 0.106 * t - 0.066 * front * front - 0.054 * t * t + 0.014 * cos(17 * a) * t * t;
    return [
      [r * sin(a), y, 0.014 + (0.076 + 0.139 * t) * cos(a) - 0.037 * front],
      shade(pearl, 0.95 + 0.11 * cos(a * 27 + 2 * t)),
      join('chest', sin(a) > 0 ? 'armL' : 'armR', 0.44 * x * t),
      mist,
    ];
  };
  s.sheet(96, 14, cape, false);
  for (let i = 0; i < 54; i++) {
    const [p, , w] = cape(i / 54, 0.99);
    tuft(veil, p, 0.023 + 0.008 * cos(i * 7), w, 0.04);
  }
  // Two fine necklaces, with a small amber drop at centre front.
  for (let k = 0; k < 2; k++) {
    const y = 1.287 - 0.034 * k;
    const necklace = (t) => {
      const a = (t - 0.5) * 2.65;
      return [0.075 * sin(a), y + 0.076 * (1 - cos(a)), 0.021 + (0.089 + k * 0.017) * cos(a)];
    };
    cord(s, rows(30, necklace), 0.0024, honey, chest);
    s.ball(necklace(0.5), 0.008, straw, chest, metal, 12, [0.86, 1.28, 1]);
  }
}
function sleeve(s, veil, J, S) {
  const A = J['arm' + S].at,
    E = J['fore' + S].at,
    W = J['hand' + S].at,
    q = S === 'L' ? 1 : -1;
  // A loose sleeve covers the upper arm and
  // bends into a fitted lining below the elbow.
  const fore = bone('fore' + S),
    upper = bone('arm' + S);
  s.ball(A, 0.073, pearl, upper, mist, 22);
  // The outside of the bend exposes this joint between the two sleeve sections.
  s.ball(E, 0.061, pearl, fore, cloth, 18);
  const path = [...rows(12, (t) => mix(A, E, t)), ...rows(6, (t) => mix(E, W, t * 0.36)).slice(1)];
  s.tube(
    path,
    32,
    (t) => profile([0.069, 0.074, 0.068, 0.071, 0.061, 0.064, 0.057, 0.061, 0.056, 0.052, 0.044], t),
    (t, u) => shade(pearl, 0.86 + 0.13 * cos(u * tau * 9 + 5 * t)),
    (t) => join('arm' + S, 'fore' + S, ss(10, 14, 18 * t)),
    () => cloth,
  );
  // Hanging gauze. Negative offsets move down in world space even when a wrist is raised.
  const drape = (u, t) => {
    const a = tau * u,
      c = cos(a),
      low = 0.5 - 0.5 * c;
    const center = t < 0.67 ? mix(A, E, t / 0.67) : mix(E, W, (t - 0.67) * 1.24);
    const r = 0.066 + 0.018 * t + 0.008 * cos(a * 6 + t * 3),
      drop = low * low * (0.035 + 0.273 * pow(t, 1.42));
    const w = join('arm' + S, 'fore' + S, ss(0.49, 0.81, t));
    return [
      [center[0] + q * (0.7 * r * sin(a) + 0.047 * t * low), center[1] + 0.052 * c, center[2] + r * cos(a - 0.4) + 0.019 * sin(6 * a + t * 3)],
      shade(pearl, 0.9 + 0.14 * cos(a * 6 + t * 3)),
      w,
      { kind: -drop, sway: low * t * 0.16 },
    ];
  };
  s.sheet(40, 22, drape);
  for (let i = 0; i < 40; i++) {
    const [p, c, w, o] = drape(i / 40, 1);
    s.ball(p, 0.0045, i % 3 ? pearl : straw, w, o, 7);
  }
  for (const t of [0.47, 0.504, 0.89, 0.937]) {
    const r = t > 0.55 ? 0.029 : 0.036;
    s.tube(
      rows(5, (u) => mix(E, W, t + 0.032 * u)),
      20,
      (u) => r + 0.0025 * sin(PI * u),
      () => (t === 0.504 ? straw : honey),
      () => fore,
      () => metal,
    );
  }
}

// Four separate hems, from an opaque underskirt to the floating top layer.
// Keep the cut edges at u=0 and u=1. The underskirt's seam closes at the back.
function skirts(s) {
  const tones = ['e9b880', 'eec79e', 'f7d7bb', 'ffe9dc'].map(dye);
  for (let layer = 0; layer < 4; layer++) {
    const panel = (u, t) => {
      const front = layer === 0 ? PI : 0.39 - 0.12 * t;
      const gap = layer === 0 ? 0 : 0.012 + 0.028 * layer + t * (0.07 + 0.065 * layer);
      const sweep = layer === 0 ? 0 : pow(t, 1.52) * (0.095 + 0.16 * layer);
      const a = front + lerp(gap, tau - gap, u) - sweep * ss(0.5, 1, u) + 0.038 * sin(PI * t) * sin(tau * 3 * u + layer);
      const left = max(0, -sin(a)),
        right = max(0, sin(a));
      const edge = sin(a * 7 + layer * 2.7) + 0.62 * cos(a * 13 + layer) + 0.32 * sin(a * 29 + layer);
      const hem =
        [0.049, 0.135, 0.29, 0.492][layer] +
        [0.012, 0.022, 0.028, 0.031][layer] * edge +
        layer * (0.018 * left - 0.034 * right) -
        0.02 * cos(3 * a + layer);
      const y = lerp(1.025, hem, t),
        drop = 1.025 - y;
      const phase = tau * u * (24 - 2 * layer) + 2.5 * sin(2 * t + layer) + 0.86 * sin(tau * 5 * u + 3 * t);
      const fold = sin(phase) + 0.44 * sin(phase * 2 + 0.6) + 0.52 * cos(11 * a + 2.7 * t);
      const spread = ss(0.026, 0.21, drop);
      const out =
        0.127 - 0.04 * ss(0.145, 0.022, drop) +
        spread * (0.03 + 0.018 * layer) +
        0.202 * pow(drop, 1.24) +
        0.007 * layer +
        (0.003 + 0.015 * t) * fold +
        0.028 * t * t * sin(5 * a + layer * 1.1);
      const x = out * sin(a) - left * pow(t, 2.4) * layer * 0.032;
      const z = 0.02 + out * 0.82 * cos(a) + 0.071 * t * t * left - 0.121 * t * t * max(0, -cos(a));
      const w = drop < 0.15 ? trunk(y) : join('hips', x > 0 ? 'legL' : 'legR', drop * 0.16 * max(0, cos(a)));
      const c = shade(tones[layer], (0.89 + 0.099 * fold) * (0.57 + 0.43 * ss(0, 0.14, drop)));
      return [[x, y, z], c, w, { kind: 6 + layer, uv: [u, t], glow: phase / tau, sway: (0.27 + 0.093 * layer) * t * t }];
    };
    s.sheet(156, 25, panel, false);
  }
}
function sash(s, veil) {
  // Folded golden sash, bow, and three independently hanging pompons.
  const belt = (u, t) => {
    const a = tau * u,
      y = 1.084 - 0.095 * t + 0.01 * sin(a + 0.3) + 0.008 * cos(a * 3 + 2 * t);
    const p = torso(a, y, 0.026 + 0.006 * t + 0.003 * sin(15 * t + 3 * a) + 0.002 * sin(26 * t));
    return [p, shade(honey, 0.86 + 0.23 * sin(15 * t + 3 * a)), trunk(y), trim];
  };
  s.sheet(68, 18, belt);
  for (const t of [0.04, 0.94])
    cord(
      s,
      rows(68, (u) => belt(u, t)[0]),
      0.004,
      straw,
      (u) => belt(u, t)[2],
      metal,
      6,
    );
  for (let i = 0; i < 18; i++) {
    const [p, , w] = belt(i / 18, 0.48);
    s.ball(p, 0.007, pearl, w, metal, 9);
  }
  const w = trunk(1.01);
  const knot = [0.068, 1.023, 0.162];
  for (const q of [-1, 1]) {
    const at = (u, t) => {
      const a = 2 * PI * t;
      const r = 0.036 + 0.011 * (u - 0.5),
        x = q * r * (1 - cos(a)),
        y = 0.024 * sin(a) + q * 0.32 * x;
      return [knot[0] + x, knot[1] + y, knot[2] + 0.051 * (u - 0.5) + 0.011 * sin(2 * a) - 0.017 * cos(a)];
    };
    s.sheet(9, 36, (u, t) => [at(u, t), shade(honey, 0.9 + 0.2 * sin(12 * u)), w, trim], false);
    for (const u of [0, 1])
      cord(
        s,
        rows(36, (t) => at(u, t)),
        0.0038,
        straw,
        w,
        metal,
        6,
      );
  }
  s.ball(knot, 0.023, straw, w, metal, 16, [0.88, 1.21, 0.84]);
  for (const q of [-1, 1]) {
    const ribbon = (u, t) => [
      0.069 + q * 0.087 * t + 0.016 * sin(7 * t + q) + (0.045 + 0.028 * t + 0.009 * sin(25 * t)) * (u - 0.5),
      1.019 - (q > 0 ? 0.498 : 0.733) * t + 0.074 * t * abs(u - 0.5) + 0.008 * sin(19 * u) * t,
      0.157 + 0.046 * ss(0, 0.25, t) + 0.19 * t + 0.011 * cos(14 * u + 4 * t) - 0.03 * t * q,
    ];
    s.sheet(12, 33, (u, t) => [ribbon(u, t), shade(honey, 0.94 + 0.15 * cos(14 * u + 4 * t)), waist, { kind: 4, sway: 0.225 * t * t }], false);
    for (const u of [0.04, 0.96])
      cord(
        s,
        rows(30, (t) => ribbon(u, t)),
        0.0025,
        straw,
        waist,
        (t) => ({ kind: 4, sway: 0.225 * t * t }),
        5,
      );
  }
  for (const [x, y, size] of [
    [0.087, 0.926, 0.029],
    [0.067, 0.728, 0.037],
    [0.139, 0.593, 0.042],
  ]) {
    const curve = (t) => [lerp(0.071, x, t) + 0.012 * sin(t * 4.8), lerp(1.021, y, t), 0.164 + 0.048 * ss(0, 0.15, (1.021 - y) * t) + (0.025 + (1 - y) * 0.31) * t];
    cord(s, rows(16, curve), 0.0035, straw, waist, (t) => ({ kind: 2, sway: 0.08 * t }), 6);
    wool(s, veil, curve(1), size, y);
  }
}
function seeds(s, veil, C) {
  for (const q of [-1, 1]) {
    const p = [q * 0.092, C[1] - 0.12, 0.012],
      w = bone('head');
    cord(s, [[p[0], p[1] + 0.05, 0.012], p], 0.0026, honey, w);
    s.ball([p[0], p[1] + 0.026, p[2]], 0.007, straw, w, metal, 10);
    pom(s, veil, p, 0.025, w, 0);
  }
  const root = [0, 1.215, -0.097];
  for (let i = 0; i < 31; i++) {
    const a = (tau * i) / 31,
      r = 0.427 + 0.056 * sin(37 * i);
    const tip = [r * cos(a), 1.26 + r * 0.7 * sin(a), -0.25 - 0.05 * sin(14 * i)];
    const strand = (t) => mix(root, tip, t).map((v, j) => v + (j === 1 ? 0.033 * sin(t * PI) : 0));
    const at = (u, t) => {
      const p = strand(t);
      p[0] += (u - 0.5) * 0.003 * sin(a);
      p[1] -= (u - 0.5) * 0.003 * cos(a);
      return [p, straw, chest, { uv: [0.64, 0], sway: 0.14 * t }];
    };
    veil.sheet(1, 7, at, false);
    s.ball(tip, 0.006, honey, chest, { kind: 2, sway: 0.14 }, 7, [1, 1.5, 1]);
    tuft(veil, tip, 0.05 + 0.017 * sin(i * 3), chest, 0.14, 2);
  }
  for (let i = 0; i < 12; i++) {
    const a = PI * (i / 11);
    const p = [0.146 * cos(a), C[1] + 0.042 + 0.115 * sin(a), -0.031];
    tuft(veil, p, 0.036, bone('head'), 0.04, 2);
    s.ball(p, 0.005, straw, bone('head'), metal, 8);
  }
}
export function* tailor(s, J, C, rr, veil) {
  for (const S of ['L', 'R']) {
    arm(s, J, S);
    sleeve(s, veil, J, S);
    yield;
  }
  jacket(s, veil);
  yield;
  skirts(s);
  yield;
  sash(s, veil);
  seeds(s, veil, C);
  yield;
  for (let i = 0; i < s.count; i++) {
    if (s.f[i * 3 + 2] >= 6) continue;
    const [x, y, z] = s.p.slice(3 * i, 3 * i + 3);
    s.u[i * 2] = x + 0.42 * z;
    s.u[i * 2 + 1] = y - 0.53 * z;
  }
}
