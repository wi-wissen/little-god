// Optional close-up costume for Ruß. All dimensions in the advisor's bind space.
import * as T from 'three';
import { ss, clamp, lerp } from '../kit/random.js';
const { PI, sin, cos, abs, pow, max, min } = Math,
  tau = 2 * PI;
const v = (a) => new T.Vector3(...a),
  mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
const dye = (s) => new T.Color('#' + s).toArray(),
  shade = (c, k) => c.map((x) => x * k);
const skin = dye('d68759'),
  leather = dye('683529'),
  ash = dye('473e42'),
  soot = dye('28232b'),
  piping = dye('b27848'),
  bronze = dye('db8b39'),
  gold = dye('ffb645'),
  wine = dye('9c3821'),
  fire = dye('ff7725');
const bone = (n) => [[n, 1]],
  join = (n, m, t) => [
    [n, 1 - t],
    [m, t],
  ],
  waist = bone('hips'),
  chest = bone('chest');
const trunk = (y) => (y > 1.05 ? join('spine', 'chest', ss(1.05, 1.15, y)) : join('hips', 'spine', ss(0.88, 1.01, y)));
const rows = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n, i));
const profile = (r, t) => {
  const a = clamp(t) * (r.length - 1),
    i = min(r.length - 2, Math.floor(a));
  return lerp(r[i], r[i + 1], a - i);
};
const hide = { kind: 1 },
  metal = { kind: 2 },
  weave = { kind: 3 },
  boot = { kind: 4 };
// The same skin and garment paintings used by the game. Mirror small unbroken
// patches in bind space. Their colour variation follows the skinned mesh.
const grain = `
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float field(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
`;
export const embers = `
varying vec3 vC,vF; varying vec2 vUv2;
uniform float uShown,uTime;
${grain}
void main(){
 if(vF.z<.5){gl_FragColor=vec4(vC*1.2,vUv2.x*uShown);}
 else{
   float seed=vF.x,t=uTime;
   vec2 q=vUv2*2.-1.;
   float strength=.72+.19*sin(4.6*t+seed)+.09*sin(11.*t-seed);
   float a=0.;vec3 c=vec3(1.,.165,.008);
   if(vF.z<1.5){
     float f=field(q*3.1+vec2(seed,-t*1.5));
     float d=length(q*vec2(1.,1.-.25*f))+(.5-f)*.22;
     a=(.29*exp(-6.*d*d)+.17*exp(-26.*d*d))*(1.-smoothstep(.62,1.,d))*strength;
     c+=vec3(0.,.16,.031)*exp(-23.*d*d);
   }else{
     float age=fract(t*.81+seed);
     q-=vec2(.48*sin(t*3.+seed+age),1.6*age-.77);
     a=(1.-smoothstep(.035,.138,length(q)))*sin(age*3.14159);
     c=vec3(1.,.38,.025);
   }
   gl_FragColor=vec4(c,a*uShown);
 }
 #include <colorspace_fragment>
}`;
export const fragment = `
varying vec3 vC,vN,vF,vRest;varying vec2 vUv2;
uniform float uTime,uPainted;
uniform sampler2D tDress;
${grain}
vec2 swatch(vec2 p,vec2 origin,vec2 size){
  vec2 folded=abs(2.*fract(p*.5)-1.)-.5;
  return vec2(origin.x,1.-origin.y)+folded*size;
}
void main(){
 if(grid()>=uShown)discard;
 vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
 vec3 l=normalize(vec3(-.54,.63,.64));
 float d=dot(l,n),r=pow(1.-abs(n.z),3.),h=max(0.,dot(normalize(l+vec3(0,0,1)),n));
 vec2 p=vUv2;
 vec2 f=p+vec2(field(p*15.),field(p*17.+43.))*.033;
 float cloud=field(p*18.);
 float scale=field(f*71.);
 float speck=field(p*255.);
 float noise=hash(floor(p*800.))-.5;
 float g=vF.x,mat=vF.z;
 vec3 c=vC,key=vec3(1.,.88,.75);
 vec3 light=vec3(.31,.28,.33)+vec3(.17,.18,.21)*n.y + key*(max(0.,d)*1.02+.14);
 vec3 o=c*light + c*vec3(.63,.31,.14)*r;
 if(mat>.5 && mat<1.5){
    // Smooth gradients around joints, in the unposed figure. No repeated facial features.
    vec3 rest=vec3(abs(vRest.x),vRest.yz);
    float elbow=1.-smoothstep(.006,.084,distance(rest,vec3(.271,1.113,.027)));
    float knee=1.-smoothstep(.032,.122,distance(rest,vec3(.136,.466,.048)));
    float fingers=smoothstep(.173,.295,rest.z)*smoothstep(.29,.38,rest.x);
    float blush=.91*elbow+.75*knee+.68*fingers;
    float warm=field(rest.xy*12.+rest.z*6.)-.5;
    vec3 base=vec3(.672,.242,.100);
    float shade=clamp(c.r/base.r,.53,1.);
    c=base*mix(shade,1.,.28)*vec3(1.,.98,.99);
    c*=vec3(1.+.037*blush,1.-.103*blush+.038*warm,1.-.062*blush+.041*warm);
    float soft=smoothstep(-.55,1.,d);
    o=c*mix(vec3(.39,.24,.24),vec3(1.13,1.09,1.04),soft)+vec3(.072,.028,.012)*r+.032*pow(h,16.);
    o*=1.+noise*.043+(speck-.5)*.043;
 }else if(mat>1.5 && mat<2.5){
    float patina=.55+.35*cloud+.19*speck+.18*noise;
    o=c*(.29+.57*max(d,0.)+pow(.5+.5*n.y,8.)+.22*sin(n.y*13.+n.x*6.))*patina
       +key*(.91*pow(h,43.)+.12*pow(h,6.)+.14*r)*(.6+speck);
 }else if(mat>2.5){
    bool wing=mat>4.5&&mat<5.5;
    bool leather=mat>3.5&&mat<4.5;
    vec2 sampleUV=swatch(f*vec2(5.,3.55),vec2(.754,.43),vec2(.135,.188));
    vec3 tex=texture2D(tDress,sampleUV).rgb;
    float cloth=clamp(dot(tex,vec3(.33,.51,.16))/.051,.23,2.4);
    float thread=sin(p.x*1350.+p.y*430.)*sin(p.y*1190.-p.x*550.);
    float weave=.67+.32*scale+.32*speck+.19*noise+.13*thread;
    float nap=mix(1.,cloth,(leather?.29:.48)*uPainted);
    o*=nap*weave*(.77+.47*cloud);
    o+=vec3(.98,.77,.64)*(leather?.083*pow(h,20.):.038*pow(h,12.))*nap +vec3(.038,.019,.009)*r;
    if(mat>4.5){
      // A ragged ash boundary, incandescent core and tiny hot fractures farther in.
      float flicker=.54+.29*sin(4.*uTime+47.*p.x+33.*p.y)+.17*sin(8.7*uTime+54.*p.y);
      float vein=field(p*107.+2.*scale);
      float crack=1.-smoothstep(.013,.079,abs(vein-.5));
      float coal=field(p*12.+.14*vec2(sin(uTime*2.),cos(uTime*2.7)));
      float charred=g+(scale-.5)*.204+(speck-.5)*.109+(coal-.63)*.37;
      float heat=smoothstep(wing?.762:.873,1.07,charred+.063*flicker);
      heat+=crack*smoothstep(wing?.48:.73,.945,charred)*.49;
      float ash=smoothstep(.52,.9,g);
      o*=1.-ash*(.53-.29*scale);
      vec3 coals=vec3(1.6,.062,.001)*smoothstep(.06,.68,heat)
               + vec3(1.,.58,.055)*smoothstep(.56,1.05,heat)
               + vec3(.34,.29,.16)*smoothstep(.88,1.27,heat);
      o+=coals*(.73+.35*flicker)+vec3(.24,.015,.001)*pow(ash,3.)*scale;
    }
 }
 if(mat<.5)o=mix(o,vec3(1.,.53,.084)*(.87+.25*sin(5.*uTime+p.x*160.)),g);
 gl_FragColor=vec4(o,1.);
 #include <colorspace_fragment>
}`;
const cord = (s, pts, r, c, w, mat = metal, n = 7) =>
  s.tube(
    pts,
    n,
    () => r,
    () => c,
    typeof w === 'function' ? w : () => w,
    () => mat,
  );
function loop(s, at, rx, ry, r, c, w, angle = 0, N = 24) {
  cord(
    s,
    rows(N, (t) => {
      const x = rx * sin(t * tau),
        y = ry * cos(t * tau);
      return [at[0] + x * cos(angle) - y * sin(angle), at[1] + x * sin(angle) + y * cos(angle), at[2]];
    }),
    r,
    c,
    w,
  );
}
// Radius and the amount of weight on either side of each joint are independent.
function limb(s, a, b, r, c, w, fx, N = 16) {
  s.tube(
    rows(r.length - 1, (t) => mix(a, b, t)),
    N,
    (t) => profile(r, t),
    typeof c === 'function' ? c : () => c,
    typeof w === 'function' ? w : () => w,
    () => fx,
  );
}
function band(s, a, b, t, u, r1, r2, c, w, fx = boot) {
  limb(s, mix(a, b, t), mix(a, b, u), [r1 * 0.89, r1, r1, (r1 + r2) * 0.5, r2, r2, 0.9 * r2], c, w, fx);
}
// Retarget both bind hands in their own palm basis. Millimetres from the wrist,
// with separate proximal, middle and distal lengths, and the thumb in opposition.
const digits = [
  [29, 90, 33, 21, 16, 0.08],
  [9, 94, 37, 23, 17, 0.01],
  [-10, 90, 34, 22, 16, -0.045],
  [-28, 82, 26, 17, 13, -0.125],
];
export function hands(source) {
  const result = { ...source };
  for (const S of ['L', 'R']) {
    const p = (n) => v(source[n + S].at),
      W = p('hand'),
      forward = p('f1a').lerp(p('f2a'), 0.5).sub(W).normalize();
    const side = p('f0a').sub(p('f3a'));
    side.addScaledVector(forward, -side.dot(forward)).normalize();
    const palm = forward.clone().cross(side);
    if (palm.x * (S === 'L' ? 1 : -1) > 0) palm.negate();
    function put(n, x, y, z) {
      result[n + S] = {
        ...source[n + S],
        at: W.clone()
          .addScaledVector(side, x / 1000)
          .addScaledVector(palm, y / 1000)
          .addScaledVector(forward, z / 1000)
          .toArray(),
      };
    }
    digits.forEach(([x, z, a, b, , drift], i) => {
      const f = 'f' + i;
      put(f + 'a', x, i === 3 ? 3 : 0, z);
      put(f + 'b', x + drift * a, 5, z + a);
      put(f + 'c', x + drift * (a + b), 10, z + a + b);
    });
    put('tha', 21, 4, 29);
    put('thb', 38, 12, 52);
    put('thc', 53, 19, 74);
  }
  return result;
}

function hand(s, J, S) {
  const pt = (n) => J[n + S].at,
    W = pt('hand'),
    B = bone('hand' + S),
    F = ['f0', 'f1', 'f2', 'f3', 'th'];
  s.ball(mix(pt('tha'), pt('thb'), 0.28), 0.015, shade(skin, 0.94), B, hide, 14);
  s.ball(W, 0.0235, shade(skin, 0.84), B, hide, 16);
  const mid = mix(pt('f1a'), pt('f2a'), 0.5),
    X = v(pt('f0a'))
      .sub(v(pt('f3a')))
      .normalize(),
    Z = v(mid).sub(v(W)).normalize(),
    Y = Z.clone().cross(X).normalize();
  if (Y.x * (S === 'L' ? 1 : -1) > 0) Y.negate();
  s.sheet(24, 12, (u, t) => {
    const a = u * tau,
      p = v(mix(W, mid, t * 1.04 - 0.04 + 0.058 * sin(a + 1.2) * t * t))
        .addScaledVector(X, cos(a) * profile([0.023, 0.03, 0.034, 0.037, 0.037, 0.022], t))
        .addScaledVector(Y, sin(a) * profile([0.022, 0.023, 0.022, 0.019, 0.015, 0.006], t));
    return [p.toArray(), shade(skin, 0.88 + 0.13 * sin(t * PI)), B, hide];
  });
  for (const [i, f] of F.entries()) {
    const thumb = i === 4,
      a = pt(f + 'a'),
      b = pt(f + 'b'),
      c = pt(f + 'c'),
      e = v(c)
        .addScaledVector(v(c).sub(v(b)).normalize(), (thumb ? 19 : digits[i][4]) / 1000)
        .toArray();
    const boneAt = (j) => f + 'abc'[j] + S,
      r = [0.0092, 0.0096, 0.009, 0.0077, 0.0118][i];
    const p = [
      mix(a, W, thumb ? 0.43 : 0.34),
      mix(a, W, 0.12),
      a,
      mix(a, b, 0.38),
      mix(a, b, 0.76),
      b,
      mix(b, c, 0.33),
      mix(b, c, 0.74),
      c,
      mix(c, e, 0.48),
      mix(c, e, 0.74),
      mix(c, e, 0.94),
      e,
    ];
    const widths = [1.03, 1.2, 1.04, 0.95, 0.92, 0.99, 0.89, 0.82, 0.83, 0.76, 0.68, 0.43, 0.06];
    s.tube(
      p,
      10,
      (t) => r * profile(widths, t),
      (t) => shade(skin, 0.83 + 0.17 * t),
      (t) => {
        const x = t * 12;
        return x < 3
          ? join('hand' + S, boneAt(0), ss(0.7, 3, x))
          : x < 7
            ? join(boneAt(0), boneAt(1), ss(4, 6, x))
            : join(boneAt(1), boneAt(2), ss(7, 9, x));
      },
      () => hide,
    );
    const tip = v(e).sub(v(c)).normalize(),
      normal = Y.clone().negate(),
      across = tip.clone().cross(normal).normalize();
    normal.crossVectors(across, tip);
    s.sheet(
      8,
      4,
      (u, t) => [
        v(mix(c, e, 0.28 + 0.56 * t))
          .addScaledVector(across, r * (u - 0.5) * sin(0.28 + 2.55 * t))
          .addScaledVector(normal, r * (0.83 - 0.17 * t - 0.47 * (u - 0.5) ** 2))
          .toArray(),
        dye('e39b7e'),
        bone(boneAt(2)),
        hide,
      ],
      false,
    );
  }
}
function limbs(s, J, S) {
  const at = (n) => J[n + S].at,
    A = at('arm'),
    E = at('fore'),
    W = at('hand'),
    a = bone('arm' + S),
    b = bone('fore' + S);
  const path = [...rows(12, (t) => mix(A, E, t)), ...rows(10, (t) => mix(E, W, t)).slice(1)];
  const armRadius = [
    0.054, 0.055, 0.054, 0.052, 0.05, 0.048, 0.047, 0.045, 0.043, 0.041, 0.039, 0.038, 0.038, 0.038, 0.039, 0.038, 0.035, 0.032, 0.03, 0.028, 0.026, 0.024,
    0.022,
  ];
  s.tube(
    path,
    24,
    (t) => profile(armRadius, t),
    (t) => shade(skin, 0.88 + 0.13 * sin(PI * t * 1.72) - 0.09 * ss(14, 17, 22 * t)),
    (t) => join('arm' + S, 'fore' + S, ss(10, 14, 22 * t)),
    () => hide,
  );
  s.ball(A, 0.054, shade(skin, 0.88), a, hide, 24);
  s.ball(E, 0.034, shade(skin, 0.88), b, hide, 20);
  band(s, E, W, 0.42, 0.996, 0.042, 0.03, leather, b);
  band(s, E, W, 0.934, 0.984, 0.032, 0.031, piping, b, metal);
  for (let i = 0; i < 5; i++) {
    const t = 0.42 + i * 0.108,
      r = 0.044 - 0.0026 * i;
    band(s, E, W, t, t + 0.096, r, r - 0.001, [soot, piping, leather, soot, leather][i], b, i === 1 ? metal : boot);
  }
  hand(s, J, S);
  const L = at('leg'),
    K = at('shin'),
    P = at('foot'),
    leg = bone('leg' + S),
    shin = bone('shin' + S),
    foot = bone('foot' + S);
  // Blend the thigh and calf continuously across the knee joint.
  const legLine = [...rows(10, (t) => mix(L, K, t)), ...rows(12, (t) => mix(K, P, t)).slice(1)];
  s.tube(
    legLine,
    24,
    (t) =>
      profile(
        [
          0.08, 0.079, 0.077, 0.075, 0.074, 0.071, 0.068, 0.064, 0.057, 0.052, 0.051, 0.05, 0.047, 0.05, 0.054, 0.052, 0.048, 0.045, 0.041, 0.039, 0.037,
          0.036, 0.034,
        ],
        t,
      ),
    (t) => shade(skin, 0.6 + 0.36 * ss(5, 9, t * 22) - 0.39 * ss(13.5, 16, t * 22)),
    (t) => join('leg' + S, 'shin' + S, ss(8, 12, t * 22)),
    () => hide,
  );
  band(s, L, K, -0.1, 0.602, 0.093, 0.076, soot, leg, weave);
  band(s, L, K, 0.56, 0.606, 0.078, 0.077, ash, leg, weave);
  // Boot with a folded cuff, laced tongue, welt and sole.
  limb(s, mix(K, P, 0.48), mix(K, P, 1.05), [0.068, 0.068, 0.064, 0.06, 0.056, 0.057, 0.055, 0.054, 0.052, 0.053, 0.056], dye('4f3027'), shin, boot, 24);
  band(s, K, P, 0.46, 0.54, 0.072, 0.07, leather, shin);
  limb(s, mix(K, P, 0.457), mix(K, P, 0.53), [0.04, 0.055, 0.063, 0.071, 0.071], dye('39221d'), shin, boot, 24);
  for (const t of [0.468, 0.533, 0.84]) band(s, K, P, t, t + 0.016, t > 0.8 ? 0.058 : 0.073, t > 0.8 ? 0.058 : 0.073, t > 0.8 ? leather : piping, shin);
  for (let i = 0; i < 5; i++) {
    const t = 0.56 + 0.065 * i,
      dx = 0.028 - i * 0.0018,
      z = 0.058 - i * 0.002;
    for (const q of [-1, 1]) {
      const p = mix(K, P, t),
        u = mix(K, P, t + 0.063);
      const p0 = [p[0] + q * dx, p[1], p[2] + z],
        p1 = [u[0] - q * dx, u[1], u[2] + z];
      s.ball(p0, 0.006, bronze, shin, metal, 8);
      cord(s, [p0, [0.5 * (p[0] + u[0]), (p[1] + u[1]) * 0.5, p[2] + z + 0.008], p1], 0.0035, dye('c68d5f'), shin, boot, 5);
    }
  }
  for (const [bottom, top, colour] of [
    [-0.069, -0.041, soot],
    [-0.045, -0.033, piping],
    [-0.036, 0.084, dye('64392d')],
  ]) {
    s.sheet(28, 10, (u, t) => {
      const a = u * tau,
        shoe = top > 0,
        k = shoe ? profile([0.94, 1, 0.99, 0.96, 0.87, 0.75, 0.66, 0.57, 0.53, 0.49, 0.42], t) : profile([0.93, 1, 1, 1, 0.96], t);
      return [
        [P[0] + 0.061 * sin(a) * k * (1 + 0.11 * cos(a)), P[1] + lerp(bottom, top, t), P[2] + 0.051 * (shoe ? 1 - t : 1) + 0.113 * k * cos(a)],
        shade(colour, 0.63 + 0.3 * t),
        foot,
        boot,
      ];
    });
  }
  // Toe-cap seam and leather lacing across the instep.
  const toe = rows(14, (t) => {
    const a = (t - 0.5) * PI;
    return [P[0] + 0.058 * sin(a), P[1] - 0.013 + 0.035 * cos(a), P[2] + 0.095];
  });
  cord(s, toe, 0.0028, piping, foot, boot, 5);
  for (let i = 0; i < 3; i++)
    for (const q of [-1, 1]) {
      const y = P[1] + 0.06 - i * 0.012,
        z = P[2] + 0.065 + i * 0.014;
      cord(
        s,
        [
          [P[0] + q * 0.029, y, z],
          [P[0], y + 0.003, z + 0.013],
          [P[0] - q * 0.029, y - 0.012, z + 0.014],
        ],
        0.0033,
        dye('b87d50'),
        foot,
        boot,
        5,
      );
    }
  s.ball([P[0], P[1] - 0.064, P[2] + 0.051], 0.06, soot, foot, boot, 16, [1, 0.12, 1.85]);
}

// Wrapped bodice. Bands follow an oval section, with a folded selvedge on both sides.
function bodice(s) {
  const shape = (a, y, d = 0) => {
    const t = clamp((1.36 - y) / 0.44);
    const x = profile([0.055, 0.128, 0.145, 0.145, 0.128, 0.111, 0.099, 0.098, 0.115, 0.14], t);
    const z = profile([0.056, 0.079, 0.095, 0.105, 0.106, 0.094, 0.084, 0.085, 0.098, 0.109], t);
    return [(x + d) * sin(a), y, 0.029 + (z + d) * cos(a)];
  };
  s.sheet(48, 22, (u, t) => {
    const a = tau * u,
      y = 1.319 - 0.418 * t;
    return [shape(a, y, 0.03 * ss(1.15, 1.08, y)), shade(soot, 0.72 + 0.25 * sin(75 * y + sin(a) * 6)), trunk(y), weave];
  });
  for (const q of [-1, 1]) {
    // Shoulder return binds the front wrap to the back.
    s.sheet(
      12,
      18,
      (u, t) => {
        const a = PI * t;
        const x = 0.063 + u * 0.061,
          y = 1.268 + (0.077 - 0.018 * u) * sin(a);
        return [[q * x, y, 0.023 + 0.089 * cos(a)], shade(ash, 0.61 + 0.18 * cos(15 * u)), chest, weave];
      },
      false,
    );
    const at = (u, t) => {
      const a = q * (t * 2.28 - 1.19 + (u - 0.5) * (0.98 - 0.23 * t));
      const y = 1.007 + 0.335 * t - (u - 0.5) * 0.084 - 0.017 * sin(t * PI);
      const d = 0.016 + 0.004 * cos(22 * u + 3 * t) + 0.002 * cos(38 * u - t * 5) + (q === 1 ? 0.013 : 0);
      const p = shape(a, y, d);
      const top = ss(0.74, 1, t);
      p[0] = lerp(p[0], q * (0.046 + 0.083 * u), top);
      p[1] = lerp(p[1], 1.341 - 0.022 * u, top);
      p[2] = lerp(p[2], 0.013, top);
      p[2] += 0.021 * sin(PI * t) - 0.047 * ss(0.24, 0.0, t);
      return p;
    };
    s.sheet(22, 27, (u, t) => [at(u, t), shade(ash, 0.87 + 0.19 * cos(22 * u + 3 * t) + 0.1 * cos(48 * u + 4 * t)), trunk(at(u, t)[1]), weave], false);
    for (const u of [0.035, 0.95])
      cord(
        s,
        rows(26, (t) => at(u, t)),
        0.0035,
        dye('926148'),
        (t) => trunk(at(u, t)[1]),
        weave,
        6,
      );
  }
  // Soft cowl hugging the neck, with turned edges.
  for (let i = 0; i < 2; i++) {
    const at = (u, t) => {
      const a = u * tau,
        y = 1.357 - i * 0.022 - 0.045 * t - (0.025 + 0.016 * i) * max(0, cos(a)) + 0.009 * sin(a + i * 0.6);
      const r = 0.075 + i * 0.019 + 0.032 * t + 0.005 * sin(PI * t);
      return [r * sin(a), y, 0.014 + (r + 0.015) * cos(a)];
    };
    s.sheet(40, 8, (u, t) => [at(u, t), shade(i === 1 ? soot : ash, 0.84 + 0.22 * sin(t * PI) + 0.14 * sin(23 * u + t * 4)), chest, weave]);
    cord(
      s,
      rows(40, (t) => at(t, 0.16)),
      0.002,
      i === 0 ? ash : piping,
      chest,
      weave,
      5,
    );
  }
  for (let i = 0; i < 5; i++) {
    const belt = i > 1,
      at = (a, t) => {
        const y = 1.082 - 0.039 * i + 0.07 * (t - 0.5) + 0.014 * sin(a + 0.45) * (i % 2 ? 1 : -1);
        return shape(a, y, 0.033 + 0.004 * i + 0.004 * sin(t * PI));
      };
    const colour = [ash, soot, wine, dye('762f20'), leather][i];
    s.sheet(48, 6, (u, t) => [at(u * tau, t), shade(colour, 0.65 + 0.35 * sin(t * PI)), trunk(at(u * tau, t)[1]), belt ? boot : weave]);
    if (i === 4 || i === 2)
      for (const t of [0.05, 0.95])
        cord(
          s,
          rows(48, (u) => at(u * tau, t)),
          0.003,
          i === 4 ? piping : leather,
          (u) => trunk(at(u * tau, t)[1]),
          boot,
          5,
        );
  }
}
// A key on a link, a clasp and the end of the belt.
function key(s) {
  const fixed = trunk(0.949);
  for (let i = -5; i <= 5; i++) {
    if (abs(i) < 2) continue;
    const a = i * 0.202;
    s.ball([0.177 * sin(a), 0.943 + 0.026 * sin(a + 0.45), 0.03 + 0.169 * cos(a)], 0.006, bronze, fixed, metal, 8);
  }
  const clip = rows(32, (t) => {
    const a = t * tau;
    return [0.012 + 0.042 * Math.sign(sin(a)) * pow(abs(sin(a)), 0.52), 0.953 + 0.029 * Math.sign(cos(a)) * pow(abs(cos(a)), 0.52), 0.197];
  });
  cord(s, clip, 0.0055, bronze, fixed);
  cord(
    s,
    [
      [-0.03, 0.954, 0.195],
      [0.025, 0.953, 0.206],
    ],
    0.004,
    bronze,
    fixed,
  );
  loop(s, [0.012, 0.906, 0.218], 0.015, 0.026, 0.0048, bronze, waist, -0.23, 18);
  const at = (x, y, z = 0) => [0.018 + 0.972 * x - 0.235 * y, 0.84 + 0.235 * x + 0.972 * y, 0.245 + z - 0.54 * y];
  // Cast brass bow and bit.
  for (const q of [-1, 1]) loop(s, at(q * 0.028, 0.012), 0.039, 0.042, 0.009, gold, waist, q * 0.41 + 0.232);
  cord(s, [at(0, 0.044), at(0, -0.165)], 0.0105, gold, waist, metal, 14);
  for (const y of [-0.038, -0.055, -0.155]) s.ball(at(0, y), 0.016, bronze, waist, metal, 12, [1, 0.65, 1]);
  for (const x of [-0.034, 0.034]) for (const y of [-0.115, -0.144]) cord(s, [at(0, y), at(x, y)], 0.009, gold, waist);
  s.ball(at(0, 0.012, 0.007), 0.017, bronze, waist, metal, 12);
  s.ball(at(0, 0.012, 0.015), 0.013, dye('c63615'), waist, metal, 8);
  s.ball(at(-0.003, 0.016, 0.026), 0.0035, dye('ffd587'), waist, { glow: 0.55 }, 6);
  for (const q of [-1, 1]) {
    const strap = (u, t) => [
      q * (0.104 + 0.082 * t + 0.009 * sin(7 * t) + (0.048 + 0.018 * t) * (u - 0.5)),
      0.96 - (q === 1 ? 0.311 : 0.258) * t + 0.023 * u + abs(u - 0.5) * 0.032 * t,
      0.173 + 0.122 * t + 0.007 * cos(6 * t) + 0.005 * sin(15 * u),
    ];
    s.sheet(10, 15, (u, t) => [strap(u, t), shade(q < 0 ? leather : wine, 0.7 + 0.18 * sin(15 * u)), waist, { kind: 3 }], false);
    for (const u of [0.08, 0.92])
      cord(
        s,
        rows(15, (t) => strap(u, t)),
        0.0025,
        q < 0 ? piping : dye('be5931'),
        waist,
        boot,
        5,
      );
    for (const t of [0.19, 0.33, 0.79]) s.ball(strap(0.49, t), 0.007, bronze, waist, metal, 8);
  }
}
function glow(veil, p, w, sway, rx, ry, seed, kind = 1) {
  veil.sheet(
    1,
    1,
    (u, t) => [[p[0] + (2 * u - 1) * rx, p[1] + (2 * t - 1) * ry, p[2] + 0.012], [1, 0.23, 0.015], w, { kind, uv: [u, t], glow: seed, sway }],
    false,
  );
}
function tails(s, rr, veil) {
  // Bias all long tails towards the back, leaving room for the lifted knee.
  for (let layer = 0; layer < 3; layer++) {
    const front = layer === 2,
      N = front ? 36 : 116,
      steps = front ? 13 : 19;
    const jag = rows(N, (_, i) => rr(0.003, 0.04) * (i % 4 ? 1 : 1.6));
    const at = (u, t, i) => {
      const a = front ? lerp(-1.06, 1.06, u) : lerp(0.59 + layer * 0.045, tau - 0.59 - layer * 0.045, u);
      const curl = sin(a * 11 + layer * 2 + t * 1.6) + 0.45 * sin(a * 22 - 1.6 * t);
      const bot =
        (front ? 0.694 + 0.026 * cos(a * 5 + 0.8) + 0.018 * sin(3 * a) : 0.21 + 0.231 * layer + 0.198 * max(0, cos(a)) + 0.061 * cos(5 * a + layer)) -
        0.032 * curl -
        jag[i];
      const y = lerp(0.948, bot, t),
        flare = (0.043 + curl * 0.021) * t + 0.009 * layer;
      const r = 0.156 + (front ? 0.036 : 0.142) * t + flare;
      let z = 0.021 + (0.125 + 0.072 * t + flare) * cos(a) - 0.19 * t * t * (front ? 0 : 1);
      if (front) z += 0.075 * t * (0.3 + 0.7 * abs(sin(a)));
      const edge = ss(0.915, 1, t),
        hot = pow(0.5 + 0.5 * sin(a * 37 + layer * 4 + t * 3), 3) * edge;
      const c = mix(shade(layer === 1 ? dye('614448') : ash, (0.91 + 0.25 * curl + 0.19 * sin(a * 56)) * (0.73 + 0.27 * t)), fire, hot);
      const w = front ? join('hips', a > 0 ? 'legL' : 'legR', t * 0.3 * abs(sin(a))) : waist;
      return [[r * sin(a), y, z], c, w, { kind: 6, glow: t, sway: t * t * 0.16 }];
    };
    s.sheet(N, steps, at, false);
    for (let i = 1; i < N; i += 3) {
      const [p, , w, fx] = at(i / N, 0.986, i);
      glow(veil, p, w, fx.sway, 0.037, 0.04, i * 8.6 + layer);
    }
    for (let i = 0; i < N; i++) {
      if (rr(0, 1) < 0.38) continue;
      const t = rr(0.865, 0.997),
        [p, , w, fx] = at(i / N, t, i);
      p[2] += 0.002;
      s.ball(p, rr(0.001, 0.004), i % 4 ? fire : gold, w, { glow: 1, sway: fx.sway }, 5, [0.78, 1.5, 1]);
    }
  }
}
function wings(s, S, q, rr, veil) {
  const w = join('chest', 'clav' + S, 0.25);
  // Two ranks of overlapping, ridged, scorched leaves and a shorter row at the root.
  for (let layer = 0; layer < 3; layer++) {
    const count = [11, 9, 6][layer];
    for (let i = 0; i < count; i++) {
      const a = i / (count - 1),
        angle = lerp(0.91, -1.23, a) + 0.035 * layer;
      const reach = (0.46 - 0.18 * a - 0.018 * layer) * (1 - 0.235 * layer) * rr(0.87, 1.11);
      const width = rr(0.037, 0.058) * (1 - 0.13 * layer);
      const edge = rows(15, () => rr(0.67, 1.16)),
        base = mix(soot, dye('74605a'), rr(0.12, 0.83));
      const leaf = (u, t) => {
        const b = u * 2 - 1;
        const h = b * width * pow(max(0, sin(PI * t)), 0.66) * profile(edge, t);
        const x = 0.109 + reach * t * cos(angle) - h * sin(angle) + 0.016 * sin(t * PI);
        const y = 1.13 + reach * t * sin(angle) * 0.84 + h * cos(angle) + 0.019 * sin(PI * t) - 0.008 * layer;
        const z = -0.098 - 0.167 * t + 0.086 * sin(PI * t) + layer * 0.047 - a * 0.041 - 0.019 * abs(b) * sin(PI * t);
        const heat = ss(0.86, 1, t) * (0.38 + 0.62 * pow(0.5 + 0.5 * cos(t * 40 + i * 3.1 + u * 5), 2));
        const light = 0.64 + 0.43 * (1 - abs(b)) + 0.21 * sin(44 * t - abs(b) * 3) + 0.14 * cos(23 * t + u * 5);
        const c = mix(shade(base, light * (0.54 + 0.52 * t)), fire, heat);
        return [[q * x, y, z], c, w, { kind: 5, glow: t, sway: t * 0.23 }];
      };
      s.sheet(7, 15, leaf, false);
      const tip = leaf(0.5, 0.931)[0];
      glow(veil, tip, w, 0.225, 0.058, 0.068, i * 7.7 + layer * 2.85 + q);
      if (layer === 0) glow(veil, [tip[0] + q * 0.019, tip[1] + 0.026, tip[2]], w, 0.22, 0.022, 0.053, i * 2.3 + q, 2);
      s.tube(
        rows(8, (t) => leaf(0.5, t * 0.92)[0]),
        5,
        (t) => 0.004 * (1 - t * 0.84),
        (t) => mix(dye('322326'), piping, t * 0.91),
        () => w,
        (t) => ({ kind: 4, sway: t * 0.212 }),
      );
      for (let j = 0; j < 4; j++) {
        const t = rr(0.41, 0.98),
          p = leaf(rr(0.2, 0.8), t)[0];
        p[2] += 0.004;
        s.ball(p, rr(0.001, 0.004), rr(0, 1) < 0.5 ? fire : gold, w, { glow: 1, sway: t * 0.23 }, 5, [0.78, 1.45, 1]);
      }
    }
  }
}
export function* tailor(s, J, C, rr, veil) {
  // Stable coordinates for the weave, even as the cloth moves.
  const from = s.count;
  for (const [S, q] of [
    ['L', 1],
    ['R', -1],
  ]) {
    loop(s, [q * 0.096, C[1] - 0.084, 0.003], 0.015, 0.022, 0.0038, gold, bone('head'), q * 0.21, 14);
    limbs(s, J, S);
    yield;
    wings(s, S, q, rr, veil);
    yield;
  }
  bodice(s);
  key(s);
  tails(s, rr, veil);
  yield;
  for (let i = from; i < s.count; i++) {
    const [x, y, z] = s.p.slice(3 * i, 3 * i + 3);
    s.u[i * 2] = x + 0.42 * z;
    s.u[i * 2 + 1] = y - 0.53 * z;
  }
}

// Set the hand resting at the belt against the thicker layers of the new costume.
// Fade the correction away as the hand travels to another gesture.
export function fitHand(h, q) {
  const [x, y, z] = h.p;
  const amount = ss(0.105, 0.015, Math.hypot(x - 0.19 * q, y - 1, z - 0.1));
  if (!amount) return h;
  return { ...h, p: [x - 0.031 * q * amount, y - 0.006 * amount, z + 0.098 * amount] };
}
