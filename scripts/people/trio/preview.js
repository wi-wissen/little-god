import { profiles } from './profiles.mjs';
import { open, corners, TRIANGLES } from '../../../src/render/near/farFile.js';
import * as T from 'three';
const varying = 'varying vec3 vBind; flat varying int vLayer; flat varying int vSlot;\n';
const transfer = `
uniform sampler2D uBake;
uniform vec4 uBody[3],uArm[3];
uniform vec2 uCentre[3];
vec3 paint(vec3 c){
 if(vLayer==0||vLayer==2)return c;
 vec3 p=vBind;
 vec4 rect=vec4(0.,0.,384.,240.);
 vec4 lim=uBody[vSlot];
 if(vLayer==5||vLayer==6){rect=vec4(240.,240.,144.,144.);lim=uArm[vSlot];p.x=abs(p.x);}
 if(vLayer==1){rect=vec4(0.,240.,240.,144.);p.yz-=uCentre[vSlot];}
 else p.xz-=lim.zw;
 vec2 st=vec2(atan(p.x,p.z)/6.2831853+.5,(lim.y-p.y)/(lim.y-lim.x));
 if(vLayer==1)st.y=.5-atan(p.y,length(p.xz))/3.14159265;
 if(vLayer==6)st=vec2(.37-vBind.z,1.213-vBind.y)/.69;
 rect.y+=float(vSlot)*768.;
 vec2 uv=(rect.xy+clamp(st*rect.zw,vec2(2.2),rect.zw-2.2))/vec2(384.,2304.);
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 if(abs(dx.x)>.2)dx.x=0.;
 if(abs(dy.x)>.2)dy.x=0.;
 vec3 good=textureGrad(uBake,uv,dx,dy).rgb,evil=textureGrad(uBake,uv+vec2(0.,1./6.),dx,dy).rgb;
 return mix(good,evil,vLook.y)*c.r;
}
`;
export async function makeTrials(pool) {
  const names = Object.keys(profiles),
    lab = '/scripts/people/work/trio/';
  const load = async (path) => open(new Uint8Array(await (await fetch(path)).arrayBuffer()));
  const stock = await load('/folk/far.bin'),
    ids = names.map((n) => stock.people.findIndex((p) => p.name === n));
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 1152;
  for (const [i, n] of names.entries()) {
    const im = await new T.ImageLoader().loadAsync(lab + n + '/bake192.webp');
    canvas.getContext('2d').drawImage(im, 0, i * 384);
  }
  const atlas = new T.CanvasTexture(canvas);
  atlas.flipY = false;
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 4;
  const trials = { ids };
  for (const goal of [1000, 3000]) {
    const people = await Promise.all(names.map(async (n) => (await load(lab + n + '/m' + goal + '.bin')).people[0]));
    if (people.some((p, i) => p.name !== names[i] || p.levels[0].triangles > goal)) throw Error('Incorrect model');
    const original = TRIANGLES[0];
    let packed;
    try {
      TRIANGLES[0] = goal;
      packed = corners({ people }, 0);
    } finally {
      TRIANGLES[0] = original;
    }
    const rows = Math.ceil(packed.length / 8192),
      data = new Uint32Array(8192 * rows);
    data.set(packed);
    const texture = new T.DataTexture(data, 2048, rows, T.RGBAIntegerFormat, T.UnsignedIntType);
    texture.internalFormat = 'RGBA32UI';
    texture.needsUpdate = true;
    const geometry = new T.BufferGeometry(),
      pos = new T.BufferAttribute(new Uint8Array(goal * 9), 3);
    for (const [key, a] of Object.entries(pool.mesh.geometry.attributes))
      geometry.setAttribute(key, ['position', 'normal'].includes(key) ? pos : a);
    const material = new T.MeshStandardMaterial({ roughness: 0.82, side: T.DoubleSide });
    const slot = '(farPerson()==' + ids[0] + '?0:farPerson()==' + ids[1] + '?1:2)';
    const table = (k) => ({ value: new Float32Array(names.flatMap((n) => profiles[n][k])) });
    material.customProgramCacheKey = () => 'trial' + goal;
    material.onBeforeCompile = (s) => {
      pool.material.onBeforeCompile(s);
      Object.assign(s.uniforms, {
        uBake: { value: atlas },
        uCorners: { value: texture },
        uEach: { value: goal * 3 },
        uBody: table('body'),
        uArm: table('arm'),
        uCentre: table('head'),
      });
      s.vertexShader =
        varying +
        s.vertexShader
          .replace('farPerson() * uEach', slot + ' * uEach')
          .replace('vFar = mix(good, evil, farEvil);', 'vSlot=' + slot + ';vBind=farRest;vLayer=dye;vFar = mix(good, evil, farEvil);');
      s.fragmentShader =
        varying +
        s.fragmentShader
          .replace('void main() {', transfer + 'void main() {')
          .replace('farFace(diffuseColor.rgb);', '')
          .replace('diffuseColor.rgb = farDress(diffuseColor.rgb);', '')
          .replace('diffuseColor.rgb = vFar;', 'diffuseColor.rgb = paint(vFar);');
    };
    trials[goal] = { geometry, material };
  }
  return trials;
}
