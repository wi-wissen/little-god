// Only the local player's hand. Other gods have their own colours and sleeves.
import * as T from 'three';
import { handLook, SKIN } from '../handLook.js';
import { seeded } from '../kit/random.js';

// Draw the mark in the same rest coordinates as the skin, before the joints bend.
function symbol(leaf) {
  if (typeof document === 'undefined') return null;

  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 768;
  const g = c.getContext('2d');
  g.scale(c.width / 2.7, c.height / 5.4);
  g.translate(1.62, 2.4);
  g.strokeStyle = g.fillStyle = 'white';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const path = (p, w = 0.019, fill = false) => {
    g.beginPath();
    for (let [f, ...v] of p) g[f](...v);
    g.lineWidth = w;
    fill ? g.fill() : g.stroke();
  };
  const line = (x, y, X, Y, w = 0.018) =>
    path(
      [
        ['moveTo', x, y],
        ['lineTo', X, Y],
      ],
      w,
    );
  const dot = (x, y, r) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  const spoke = (x, y, h, w = h) => {
    g.save();
    g.translate(x, y);
    g.scale(w, h);
    path(
      [
        ['moveTo', 0, -1],
        ['quadraticCurveTo', 0.11, -0.11, 1, 0],
        ['quadraticCurveTo', 0.11, 0.11, 0, 1],
        ['quadraticCurveTo', -0.11, 0.11, -1, 0],
        ['quadraticCurveTo', -0.11, -0.11, 0, -1],
      ],
      0,
      true,
    );
    g.restore();
  };
  const arc = (r, a, b, w) => {
    g.lineWidth = w;
    g.beginPath();
    g.arc(0, 0, r, a, b);
    g.stroke();
  };
  g.save();
  g.translate(-0.04, -0.15);
  if (!leaf) {
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      arc(0.37, 0.23, 1.34, 0.035);
      arc(0.455, 0.42, 1.15, 0.011);
      dot(0.343, 0.343, 0.024);
      g.save();
      g.rotate(Math.PI / 4);
      line(0, 0.17, 0, 0.29, 0.034);
      g.restore();
      dot(0, 0.585, 0.023);
    }
    spoke(0, 0, 0.57, 0.53);
    g.globalCompositeOperation = 'destination-out';
    spoke(0, 0, 0.29, 0.26);
    g.globalCompositeOperation = 'source-over';
    dot(0, 0, 0.038);
    dot(0, -0.725, 0.044);
    line(0, 0.62, 0, 0.83, 0.021);
    spoke(0, 0.83, 0.104, 0.05);
  } else {
    const leaf = (x, y, angle, len, w) => {
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      g.scale(w, len);
      path(
        [
          ['moveTo', 0, 0],
          ['bezierCurveTo', -1, 0.28, -0.38, 0.83, 0, 1],
          ['bezierCurveTo', 0.2, 0.7, 1, 0.46, 0, 0],
        ],
        0,
        true,
      );
      g.restore();
    };
    spoke(0, 0.18, 0.32, 0.24);
    for (let j of [-1, 1]) {
      g.save();
      g.scale(j, 1);
      path(
        [
          ['moveTo', 0, -0.72],
          ['bezierCurveTo', 0.01, -0.19, 0.51, -0.26, 0.507, 0.32],
        ],
        0.036,
      );
      leaf(0.02, -0.48, -0.17, 0.39, 0.118);
      leaf(0.13, -0.31, -1.23, 0.42, 0.127);
      leaf(0.24, -0.17, -0.18, 0.37, 0.11);
      leaf(0.39, 0.01, -0.65, 0.32, 0.105);
      leaf(0.46, 0.19, 0.33, 0.32, 0.11);
      dot(0.19, 0.42, 0.035);
      g.restore();
    }
    dot(0, -0.79, 0.041);
    dot(0, 0.6, 0.046);
    spoke(0, 0.745, 0.077, 0.046);
  }
  g.restore();
  for (const [x, z, a, l] of [
    [-0.58, 0.62, -0.2, 0.86],
    [-0.19, 0.72, -0.06, 0.95],
    [0.2, 0.64, 0.09, 0.89],
    [0.55, 0.44, 0.27, 0.7],
  ]) {
    g.save();
    g.translate(x, z);
    g.rotate(-a);
    spoke(0, 0.032, 0.136, 0.067);
    line(0, 0.25, 0, l - 0.27, 0.018);
    dot(0, l - 0.18, 0.032);
    dot(0, l + 0.21, 0.022);
    g.restore();
  }
  const t = new T.CanvasTexture(c);
  t.flipY = false;
  return t;
}

// The pointing hand uses CSS pixels from the fingertip. Keep a little depth for the
// overlapping fingers. A hand interacting with the world uses the usual projection.
const project = `
uniform vec4 cursor, pad;
vec4 projectHand(vec3 p) {
  vec4 eye = modelViewMatrix * vec4(p, 1.);
  if (cursor.z > 0.) {
    vec3 local = (eye.xyz - pad.xyz) * pad.w;
    return vec4(cursor.xy + local.xy * cursor.zw, -.96 - .005 * local.z, 1.);
  }
  return projectionMatrix * eye;
}`;

const vertexShader =
  project +
  `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 aEvil,aEvilN,color;
attribute vec4 aMore;
uniform float style,mood;
varying vec3 P,N,base,up;
varying vec2 nail;
void main(){
 P=position; nail=aMore.zw; base=color; up=normal;
 float glove=step(.5,style),burn=smoothstep(.31,1.,-mood);
 vec3 objectNormal=normalize(mix(normal,aEvilN,burn*mix(.49,.24,nail.x)));
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 N=normalMatrix*objectNormal;
 float wrist=1.-smoothstep(-1.72,-.55,P.z);
 vec3 transformed=position+burn*aEvil*mix(.74,.52,nail.x);
 transformed.xy*=1.-wrist*mix(.37,.23,glove);
 transformed.y+=.39*wrist*wrist;
 transformed+=normal*mix(-.002,.027,glove)*(1.-nail.x);
 transformed.x*=mix(.933,.977,glove);
 transformed.z+=max(0.,P.z-.71)*.031;
 if(glove>.5){transformed.xy*=1.+.045*exp(-pow(abs(P.z+1.052)*19.,2.));}
 #include <skinning_vertex>
 gl_Position = projectHand(transformed);
}
`;
const fragmentShader = `
uniform float style,mood;
uniform vec3 tone;
uniform sampler2D detail,markMap;
varying vec3 P,N,base,up;
varying vec2 nail;
float sat(float v){return clamp(v,0.,1.);}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise2(vec2 uv){vec2 f=fract(uv),i=floor(uv);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec2 cells(vec2 v){
 vec2 f=fract(v),ip=floor(v);float a=6.,b=6.,seed=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 p=vec2(float(i),float(j));float n=hash(ip+p);
  vec2 d=p+.1+.8*vec2(n,hash(ip+p+75.))-f;
  float t=dot(d,d);if(t<a){b=a;a=t;seed=n;}else if(t<b)b=t;
 }
 return vec2(sqrt(b)-sqrt(a),seed);
}
float bell(float x,float s){float q=x/s;return exp(-q*q);}
float ink(vec2 p){return texture2D(markMap,p).a;}
void main(){
 bool glove=style>.5;
 bool white=style>1.5;
 if(glove&&nail.x>.5)discard;
 vec2 uv=(P.xz+vec2(1.62,2.4))/vec2(2.7,5.4);
 vec3 lines=texture2D(detail,vec2(uv.x*.5,uv.y)).rgb;
 vec2 q=P.xz+vec2(.34,.21)*P.y;
 float grain=noise2(q*91.)-.5, fine=noise2(q*206.)-.5;
 float m=noise2(q*5.6),f=noise2(q*18.),b=noise2(q*2.7);
 float relief=lines.x-.69;
 float wrist;
 if(glove)wrist=1.-smoothstep(-1.165,-1.051,P.z);else wrist=1.-smoothstep(-1.69,-.69,P.z+.13*(m-.5)+.095*(f-.5)+.075*grain);if(wrist>.999)discard;
 vec3 n=normalize(N);
 float top=smoothstep(.04,.77,up.y);
 float light=sat(.51+.49*dot(n,normalize(vec3(-.44,.78,.46))));
 float edge=pow(1.-sat(n.z),2.6);
 float spec=sat(dot(n,normalize(vec3(-.28,.44,.89))));
 float side=sat(dot(n,normalize(vec3(.43,.88,.18))));
 float env=sat(dot(n,normalize(vec3(.3,-.89,.37))));
 vec3 warm=vec3(1.,.87,.74),sky=vec3(.66,.82,1.);
 vec3 rim=sky*side*side*.17+warm*env*env*.055;
 vec3 glow=vec3(1.,.64,.225);
 vec3 c=vec3(0.); float selvedge=0.;
 float fingerStep=smoothstep(.54,1.,P.z);
 if(!glove){
  float knuckle=pow(sat(base.r-base.g+.07),1.2);
  vec3 skin=tone*mix(vec3(1.),base/vec3(.726,.407,.222),.61);
  skin*=mix(vec3(1.),vec3(1.19,.75,.73),knuckle*.63);
  skin*=1.+grain*.096+fine*.105+.13*(m-.5)+.055*(f-.5)+1.06*relief;
  skin*=1.-.26*smoothstep(.8,.98,noise2(q*41.))*(.4+m);
  skin*=1.-.36*lines.b*vec3(.21,.02,.08);
  c=skin*(vec3(.24,.125,.11)+vec3(.92,.948,.98)*light*light);
  c+=mix(.035,.071,m)*pow(spec,14.)+rim*.59+edge*vec3(.13,.054,.027);
  if(nail.x>.5){
   float v=nail.y;
   vec3 bed=mix(tone*vec3(.95,.60,.67),vec3(.93,.51,.45),.23+.065*m);
   bed=mix(bed,mix(vec3(.69,.46,.39),vec3(.94,.77,.64),tone.g),smoothstep(.796,.884,v)*.69);
   bed*=.78+.22*smoothstep(.05,.24,v);
   c=bed*(.32+.84*light)+.27*pow(spec,42.)+.058*pow(spec,7.)+rim*.5;
  }
 }else{
  float x=P.x,z=P.z;
  float zf=z+.035*sin(x*11.)+.04*sin(x*5.);
  float wav=sin(34.*zf+.55*sin(x*19.)+2.*f);
  float crease=(.032+.034*bell(z+.83,.38))*wav;
  float thread=sin(q.x*455.)*cos(q.y*467.);
  float leather=.74+grain*.39+fine*.20+.19*f;
  float shiny=.246*pow(spec,29.)+.027*pow(spec,6.)+.17*pow(env,10.);
  c=white?vec3(.89,.926,.97)*(.188+.825*light*light)*(1.+.073*thread+.108*grain+.5*crease)+rim*.49:
    tone*(.53+1.94*light*light+crease)+vec3(.72,.81,.94)*(shiny+edge*.135+crease*.113)*leather+rim*.48;
  // Three raised seams, a stitched edge and folds at the wrist.
  float streak=abs(abs(x+.014)-(.226+.096*z));
  float d=min(streak,abs(x+.014));
  float activeLine=smoothstep(-.89,-.7,z)*(1.-smoothstep(.26,.51,z-.24*abs(x)))*top;
  float seam=bell(d,.025)*activeLine;
  float edgeS=bell(d-.036,.013)*activeLine;
  c*=1.-.52*edgeS;
  c+=seam*vec3(.82,.88,1.)*(white?.35:.14);
  float piping=bell(z+1.00,.017);
  c=mix(c,c*.24,piping);
  c+=vec3(.72,.81,1.)*bell(z+1.042,.024)*(white?.21:.128);
  float stitch=smoothstep(-.46,.01,cos(z*96.))*bell(d-.052,.008)*activeLine;
  stitch+=bell(z+.926,.009)*smoothstep(-.28,.27,cos(x*104.));
  c=mix(c,white?vec3(.44,.49,.59):vec3(.48,.44,.36),stitch*.83);
  float margin=bell(up.y-.33,.09)*fingerStep;
  c*=1.-margin*.4;
  c+=vec3(.22,.23,.26)*margin*smoothstep(-.2,.25,cos(z*116.))*.65;
  c*=1.+relief*.16; selvedge=seam*.27+stitch+piping*.42;
 }

 vec3 origin=c;
 if(mood<0.){
  // Distance from the tips along the resting fingers, then across the back to the wrist.
  float evil=-mood;
  float x=P.x,z=P.z;
  float topZ=mix(2.49,2.805,smoothstep(-.76,-.38,x));
  topZ=mix(topZ,2.61,smoothstep(-.16,.27,x));
  topZ=mix(topZ,1.98,smoothstep(.45,.72,x));
  float d=clamp((topZ-z)/(topZ-.66),0.,1.4);
  float progress=.54*d;
  float palm=.54+(.66-z)*.236;
  progress=mix(palm,progress,smoothstep(.49,1.21,z));
  float thumb=1.-smoothstep(-1.11,-.74,x);
  float dt=clamp((.935-z)*.727+(x+1.36)*.196,0.,1.);
  progress=mix(progress,.71*dt,thumb*(1.-smoothstep(.88,1.25,z)));
  float threshold=progress+.076*(m-.5)+.047*(f-.5)+.023*grain+.044*(b-.5);
  float front=(-.075+.834*evil+.162*evil*evil+.08*pow(evil,8.))-threshold;
  float coal=smoothstep(-.037,.043,front);
  float stain=smoothstep(-.15,.016,front);
  float fire=smoothstep(.32,1.,evil);

  vec2 a=q+vec2(noise2(q*6.),noise2(2.+q*7.))*.075+grain*.022;
  vec2 cr=cells(a*vec2(3.42,2.21)),sm=cells(a*vec2(7.5,6.6));
  float soot=.69+.65*grain+.39*fine+.4*sm.y+.26*cr.y;
  float heat=smoothstep(.32,.68,noise2(q*2.2+1.7)+.18*(m-.5));
  float hot=bell(cr.x,.045)*(.048+1.01*heat)+bell(sm.x,.025)*heat*.3;
  float ember=bell(cr.x,.163)*(.026+.94*heat)+bell(sm.x,.093)*heat*.14;
  c=(vec3(.009,.009,.012)+vec3(.065,.064,.073)*light*light*light*light+.044*pow(spec,24.))*soot*(.12+.88*smoothstep(.016,.14,sm.x));
  c+=rim*.26+edge*vec3(.155,.029,.009);

  c+=fire*(ember*vec3(.67,.044,.002)+hot*vec3(1.67,.24,.009)+pow(hot,4.)*vec3(1.,.61,.14));
  if(nail.x>.5)c=vec3(.014,.007,.012)+vec3(.33,.19,.16)*pow(spec,30.)+rim*.18+fire*vec3(.64,.051,.003)*pow(nail.y,6.);

  c+=selvedge*vec3(.69,.15,.014)*(.18+.82*fire);
  c=mix(origin*mix(vec3(1.),vec3(.24,.13,.115),stain),c,coal);
  c+=vec3(.53,.043,.004)*bell(front,.017)*(.04+.96*fire)*(.22+.78*m);
  glow=mix(glow,vec3(1.,.126,.013),smoothstep(.31,.98,evil));

 }else if(mood>0.){
  // The mark grows from the back of the hand to the fingertips.
  float line=ink(uv)*top;
  float wide=0.,halo=0.;
  for(int j=0;j<12;j++){float a=float(j)*.52359877;
    vec2 h=vec2(cos(a),sin(a))/vec2(2.7,5.4);
    wide=max(wide,ink(uv+h*.014));halo+=ink(uv+h*.05)/12.;}
  wide*=top;halo*=top;
  c*=1.-.33*top;
  c+=vec3(1.,.48,.055)*halo*.99;
  c=mix(c,vec3(.72,.219,.006),wide*.93);
  c=mix(c,vec3(2.2,1.8,1.12),line);
  c+=edge*vec3(.94,.73,.29)+vec3(.14,.099,.01)*smoothstep(1.35,2.4,P.z);

  float spread=length((P.xz+vec2(.04,.15))*vec2(.83,.78))+.063*(m-.5);
  float ray=smoothstep(0.,.26,mood)*(1.-smoothstep(2.42*mood*mood+.135*(1.-mood)-.17,2.42*mood*mood+.135*(1.-mood)+.025,spread));
  c=mix(origin,c,ray*(.41+.59*mood));
  c+=vec3(.19,.109,.013)*edge*mood;
  glow=mix(glow,vec3(1.,.85,.37),mood);
 }
 c+=glow*(wrist*wrist*(glove?.38:2.1)+.067*edge);
 gl_FragColor=vec4(c,1.-wrist);
 #include <colorspace_fragment>
}
`;

// A single draw call for the soft light and motes where the wrist fades away.
function lights(uniforms) {
  const { rr } = seeded(1057),
    points = [],
    sizes = [];
  for (let i = 0; i < 21; i++) {
    const a = rr(0, Math.PI * 2),
      r = rr(0.1, 0.6);
    points.push(...(i ? [Math.sin(a) * r, Math.cos(a) * r, -rr(1.13, 2.25)] : [0, 0.1, -1.32]));
    sizes.push(i ? rr(0.05, 0.15) : 1.65);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setAttribute('diameter', new T.Float32BufferAttribute(sizes, 1));
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader:
      project +
      `
      attribute float diameter;
      varying float strength;
      uniform float pixels;
      void main() {
        gl_Position = projectHand(position);
        float scale = cursor.z > 0. ? cursor.w : length(modelViewMatrix[0].xyz) * projectionMatrix[1][1] / max(.1, gl_Position.w);
        gl_PointSize = max(1., diameter * pixels * scale);
        strength = diameter > 1. ? .44 : .95;
      }`,
    fragmentShader: `
      varying float strength;
      uniform float mood;
      void main() {
        float a = max(0., 1. - length(gl_PointCoord * 2. - 1.));
        vec3 light = mix(vec3(1., .74, .3), vec3(1., .16, .01), max(0., -mood));
        gl_FragColor = vec4(light, a * a * strength);
        #include <colorspace_fragment>
      }`,
  });
  const dust = new T.Points(geo, mat);
  dust.frustumCulled = false;
  dust.renderOrder = 31;
  dust.onBeforeRender = (renderer) => {
    uniforms.pixels.value = renderer.domElement.height / 2;
  };
  return dust;
}

export function playerSkin(detail) {
  const star = symbol(false),
    leaf = symbol(true);
  const uniforms = {
    pad: { value: new T.Vector4() },
    cursor: { value: new T.Vector4(0, 0, 0, 0) },
    pixels: { value: 450 },
    style: { value: 2 },
    tone: { value: new T.Color() },
    mood: { value: 0 },
    detail: { value: detail },
    markMap: { value: star },
  };
  const material = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true });
  const dust = lights(uniforms);
  return {
    material,
    dust,
    cursor: uniforms.cursor.value,
    pad: uniforms.pad.value,
    update(good) {
      const { surface, sign } = handLook;
      uniforms.style.value = surface === 'white' ? 2 : surface === 'black' ? 1 : 0;
      uniforms.tone.value.setHex(SKIN[surface] ?? 0x111117);
      uniforms.mood.value = good * 2 - 1;
      uniforms.markMap.value = sign === 'leaf' ? leaf : star;
    },
    dispose() {
      star?.dispose();
      leaf?.dispose();
      dust.material.dispose();
    },
  };
}
