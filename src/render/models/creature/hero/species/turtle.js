// What only the turtle has: a shell of plates with spirals (wicked: black with embers and thorns), a tuft of grass with daisies (wicked: dry twigs), a blue ribbon,
// a daisy at the cheek, water that drips from the wicked one, and her two habits: she draws in, and she listens.
import * as T from 'three';
import { acts, beat, four, up } from '../acts.js';
import { createDrops } from '../drops.js';
import { over, PLATES, RIM, shell } from '../shell.js';
import { at, joined, outline, ROUND } from './cow.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, V = (...a) => new T.Vector3(...a);
const dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---- shell
/** Where the tuft grows on the plan of the shell, per age; its height in half lengths of the shell */
const TUFT = [[0, 0.06, 0.62], [0, 0.1, 0.6], [0, 0.5, 0.42]];
/** The wicked shell is wider, higher and longer by so much, per age */
const WILD = [[1.22, 1.08, 1.02], [1.28, 1.08, 1.02], [1.34, 1.08, 1.03]];
/** Thorns on the rim, as turns from the head: more of them at the shoulders, where one sees them from the front */
const EDGE = [0.09, 0.17, 0.25, 0.35].flatMap((a) => [a, -a]);
const PLATE = `const vec3 PL[${PLATES.length}]=vec3[${PLATES.length}](${PLATES.map((p) => `vec3(${p.map((x) => x.toFixed(3)).join()})`).join()});
vec2 gEdge;/* way of the shortest climb from the border */
/* distance to the border, how far out, number, turn round the middle */vec4 plate(vec2 p){int i=0;float low=9.;for(int k=0;k<${PLATES.length};k++){float d=length(p-PL[k].xy);if(d<low){low=d;i=k;}}vec3 a=PL[i];float e=1.02-length(p);gEdge=-p/max(length(p),1e-4);for(int k=0;k<${PLATES.length};k++){if(k==i)continue;vec2 c=PL[k].xy;float f=(dot(p-c,p-c)-dot(p-a.xy,p-a.xy))/2./length(a.xy-c);if(f<e){e=f;gEdge=normalize(a.xy-c);}}float q=low/a.z;return vec4(e,clamp(q/(q+max(e,0.)/a.z+1e-5),0.,1.),float(i),atan(p.y-a.y,p.x-a.x));}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}\n`;
/** Colours come from the place on the plan: nothing to load, sharp at every distance */
function chestnut(U) {
  const m = new T.MeshStandardMaterial({ roughness: 0.5, side: T.DoubleSide }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uEvil: U.evil, uTime: U.time }); s.vertexShader = `attribute vec3 plan;varying vec3 vPlan;\n${s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;vPlan=plan;')}`;
    s.fragmentShader = `varying vec3 vPlan;uniform float uEvil,uTime;float gloss=0.;vec2 climb=vec2(0.);float ramp(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return 6.*t*(1.-t)/(b-a);}/* slope of smoothstep: the relief is worked out, differences between pixels would draw stairs along every border */
vec3 heat=vec3(0.);\n${PLATE}` + s.fragmentShader.replace('#include <color_fragment>', `vec2 pl=vPlan.xy;float px=length(fwidth(pl)),n1=n2(pl*9.+3.),nf=n2(pl*34.);vec3 good,bad;vec2 gx=dFdx(pl),gy=dFdy(pl);vec4 P=plate(pl);float turn=(P.w/6.2832)*(mod(P.z,2.)<.5?1.:-1.),sp=P.y*7.4+turn+.22*n1+.08*nf,ra=atan(pl.x,pl.y)/6.2832*${RIM}.;vec2 ds=vec2(dFdx(sp),dFdy(sp)),da=vec2(dFdx(ra),dFdy(ra)),dn=vec2(dFdx(n1),dFdy(n1));ds*=step(abs(ds.x)+abs(ds.y),.6);da*=step(abs(da.x)+abs(da.y),.6);
if(vPlan.z<.02){float w=abs(fract(sp)-.5)*2.,fine=clamp(1.6-px*62.,0.,1.),line=smoothstep(.52,.95,w)*fine,gap=smoothstep(.034,.008,P.x);climb=-.55*fine*ramp(.52,.95,w)*2.*sign(fract(sp)-.5)*ds+1.4*ramp(0.,.06,P.x)*vec2(dot(gEdge,gx),dot(gEdge,gy));
float far=smoothstep(.12,.95,P.y);good=mix(vec3(.62,.27,.055),vec3(.335,.105,.04),far);good=mix(good,vec3(.2,.06,.045),smoothstep(.8,1.,P.y)*.75);good*=.82+.42*n1;good=mix(good,vec3(.72,.36,.1),(1.-far)*.4*nf);good*=1.-.68*line;good+=vec3(.1,.045,.012)*(1.-line)*(1.-far);good=mix(good,vec3(.075,.022,.018),gap);
bad=mix(vec3(.085,.04,.034),vec3(.05,.026,.03),far)*(.7+.75*n1);bad=mix(bad,vec3(.12,.062,.055),(1.-line)*.35*nf);bad*=1.-.5*line;bad=mix(bad,vec3(.012,.006,.006),gap);
float glow=n2(pl*5.+11.)*.75+.35*n1,ring=1.3*smoothstep(.08,.015,abs(P.y-.33+.03*(nf-.5)))+.9*smoothstep(.07,.015,abs(P.y-.68))*smoothstep(.42,.55,glow),ray=smoothstep(.055,.0,abs(fract(P.w*.7958+.37*P.z)-.5)*(.25+P.y))*smoothstep(.36,.5,P.y)*smoothstep(.56,.66,n2(vec2(floor(P.w*.7958+.37*P.z)*3.7,P.z*1.9))),vein=smoothstep(.03,.0,P.x)*smoothstep(.55,.75,glow);
float g=(ring*(.55+.45*line)*smoothstep(.1,.45,glow)+ray*.8+vein*.75)*(.86+.14*sin(uTime*1.7+P.z*2.1));heat=(vec3(1.,.27,.02)*g+vec3(1.,.72,.24)*pow(clamp(g,0.,1.),4.)*.8)*uEvil;gloss=.25;}
else if(vPlan.z<1.5){float a=ra,f=abs(fract(a)-.5)*2.,seam=smoothstep(.93,.99,f),r=length(pl),k=fract(sin(floor(a)*12.9)*43.);good=mix(vec3(.64,.3,.085),vec3(.86,.5,.17),smoothstep(1.02,1.12,r))*(.86+.2*k)*(.9+.2*n1);good=mix(good,vec3(.38,.13,.06),smoothstep(1.03,1.,r)*.7);good*=1.-.72*seam;good*=1.-.35*smoothstep(1.16,1.22,r);
bad=mix(vec3(.3,.105,.05),vec3(.62,.255,.125),smoothstep(1.02,1.14,r))*(.7+.35*k)*(.72+.55*n1);bad=mix(bad,vec3(.07,.03,.03),smoothstep(1.05,1.,r)*.8);bad*=1.-.8*seam;climb=-1.2*ramp(.93,.99,f)*2.*sign(fract(a)-.5)*da+.3*dn;gloss=.35;}
else{good=vec3(.16,.09,.05);bad=vec3(.04,.025,.02);}
diffuseColor.rgb=mix(good,bad,uEvil);`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.52-.12*gloss,.42-.1*gloss,uEvil);').replace('#include <normal_fragment_maps>', '{climb*=mix(.0085,.0045,uEvil)*uScale;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float d=dot(sx,r1);float lim=.38*length(sx),hx=clamp(climb.x,-lim,lim),hy=clamp(climb.y,-lim,lim);normal=normalize(abs(d)*normal-sign(d)*(hx*r1+hy*r2)*clamp(1.6-length(fwidth(vPlan.xy))*55.,0.,1.));}').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=heat;') ;
    s.uniforms.uScale = U.scale; s.fragmentShader = `uniform float uScale;\n${s.fragmentShader}`;
  }; m.customProgramCacheKey = () => 'lg-hero-shell'; return m;
}
/** A thorn, one high on a foot one wide: bent a little back, ringed at its foot */
function thornShape(plain) { const n = plain ? 6 : 9, rows = plain ? 3 : 6, p = [], c = [], ix = [], a = new T.Color('#4a231a'), b = new T.Color('#c98a5c'), k = new T.Color(); for (let j = 0; j <= rows; j++) { const t = j / rows, r = (1 - t) ** 0.8 * 0.5 * (1 + 0.1 * S(j * 2.6)) + 0.006; k.copy(a).lerp(b, t ** 0.8); for (let i = 0; i < n; i++) { const w = i / n * TAU; p.push(C(w) * r, t - 0.08, S(w) * r - 0.2 * t * t); c.push(k.r, k.g, k.b); if (j < rows) { const o = j * n + i, q = j * n + (i + 1) % n; ix.push(o, o + n, q, q, o + n, q + n); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
/** Blades of grass, one high: [positions with bend], they sway in the wind */
function grass(count) {
  const rnd = dice(77), p = [], n = [], c = [], sway = [], ix = [], root = new T.Color('#74862a'), tip = new T.Color('#cfdc6c'), dry = new T.Color('#b98a3a'), k = new T.Color(); for (let i = 0; i < count; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.42, long = 0.42 + 0.62 * rnd() * (1.15 - r), fall = 0.35 + 1.05 * rnd() * (0.4 + r * 2), w = (count > 90 ? 0.024 : 0.036) + 0.018 * rnd(), rows = 5, end = rnd() < 0.14 ? dry : tip; for (let j = 0; j <= rows; j++) { const t = j / rows, out = r + fall * t * t * long * 1.15, y = long * (t - 0.4 * fall * t ** 2.2) - 0.05, h = w * (1 - t ** 2.2) + 0.001; k.copy(root).lerp(end, t * (0.75 + 0.25 * rnd())); for (const s of [1, -1]) { p.push(S(a) * out + C(a) * h * s, y, C(a) * out - S(a) * h * s); c.push(k.r, k.g, k.b); sway.push(t * t); n.push(S(a) * 0.45, 0.85, C(a) * 0.45); } if (j < rows) { const o = p.length / 3 - 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('sway', new T.Float32BufferAttribute(sway, 1)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); /* lit as one cushion, not blade by blade */ g.setIndex(ix); return g;
}
/** A daisy, one across, facing +z */
function daisy(petals = 13, plain) {
  const L = [], n = petals; for (let i = 0; i < n; i++) { const a = i / n * TAU, s = plain ? new T.SphereGeometry(1, 4, 2) : new T.SphereGeometry(1, 7, 5); L.push([s, i % 3 ? '#fbf8f2' : '#ece6e2', new T.Matrix4().makeRotationZ(a).multiply(at(0, 0.31, 0.02 + 0.015 * (i % 2), 0.12, 0, 0, [0.075, 0.2, 0.02]))]); } L.push([new T.SphereGeometry(0.13, plain ? 6 : 12, plain ? 4 : 8), '#e9a41f', at(0, 0, 0.03, 0, 0, 0, [1, 1, 0.6])]); return joined(L);
}
/** Daisies on stalks within the tuft: [x, y, z of the flower, size, turn about y, tilt up] */
const FLOWERS = [[-0.5, 0.56, 0.3, 0.52, -0.5, 0.25], [0.12, 1.08, 0.06, 0.55, 0.15, 0.15], [0.56, 0.6, -0.1, 0.46, 1.1, 0.3], [-0.15, 0.7, -0.52, 0.5, 3.0, 0.25], [-0.42, 0.98, -0.1, 0.24, -0.4, 0.5]];
function flowers(plain) {
  const L = [], one = V(0, 1, 0); for (const [x, y, z, s, a, tilt] of FLOWERS) { const g = daisy(s < 0.25 ? 7 : 13, plain), m = at(x, y, z, 0, 0, 0, [s, s, s]).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(-tilt, a, 0, 'YXZ'))), d = V(x * 0.6, y + 0.04, z * 0.6), q = new T.Quaternion().setFromUnitVectors(one, d.clone().normalize()), foot = V(x * 0.4, -0.04, z * 0.4); g.applyMatrix4(m); L.push(g); const stalk = joined([[new T.CylinderGeometry(0.012, 0.017, d.length(), 5, 1), '#7f9434', new T.Matrix4().compose(foot.clone().addScaledVector(d, 0.5), q, V(1, 1, 1))]]); L.push(stalk); } return merge(L);
}
/** Parts that have their colours already */
function merge(list) { const p = [], n = [], c = [], ix = []; for (const g of list) { const o = p.length / 3, a = g.attributes; p.push(...a.position.array); n.push(...a.normal.array); c.push(...a.color.array); for (const i of g.index.array) ix.push(i + o); g.dispose(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; }
/** Dry twigs, forked and thorny, one high */
function twigs(fine, plain) {
  const rnd = dice(41), L = [], one = V(0, 1, 0), branch = (a, d, long, r, deep) => { let p = a.clone(), v = d.clone(); const n = deep ? 3 : 4, most = plain ? 1 : 2; for (let i = 0; i < n; i++) { const l = long / n, e = p.clone().addScaledVector(v, l), r1 = r * (1 - i / n * 0.65), r2 = r * (1 - (i + 1) / n * 0.65); L.push([new T.CylinderGeometry(r2, r1, l * 1.06, fine ? 6 : plain ? 3 : 4, 1, true), i + deep * 2 > 3 ? '#8d5533' : '#5a2f20', new T.Matrix4().compose(p.clone().lerp(e, 0.5), new T.Quaternion().setFromUnitVectors(one, v), V(1, 1, 1))]); if (i && deep < most) for (const s of deep ? [rnd() < 0.5 ? 1 : -1] : [1, -1]) if (rnd() < 0.86) { const side = v.clone().cross(V(rnd() - 0.5, 0.2, rnd() - 0.5)).normalize(); branch(e, v.clone().multiplyScalar(0.6).addScaledVector(side, s * 0.75).normalize(), long * 0.42, r2 * 0.62, deep + 1); } if (deep < 2 && !plain) L.push([new T.ConeGeometry(r2 * 0.6, r2 * 3.4, 4), '#a86a44', new T.Matrix4().compose(e, new T.Quaternion().setFromUnitVectors(one, v.clone().cross(V(rnd() - 0.5, 0.1, rnd() - 0.5)).normalize()), V(1, 1, 1)).multiply(at(0, r2 * 1.8, 0))]); v = v.clone().add(V((rnd() - 0.5) * 0.55, 0.16, (rnd() - 0.5) * 0.55)).normalize(); p = e; } };
  for (const [x, z, a, b, l] of [[-0.05, 0.04, -0.62, 0.1, 0.9], [0.05, -0.02, 0.08, -0.12, 1.05], [0.08, 0.05, 0.75, 0.15, 0.85], [0, -0.08, -0.2, -0.75, 0.7]]) branch(V(x, -0.06, z), V(a, 1, b).normalize(), l, 0.04, 0);
  for (let i = 0; i < (plain ? 7 : 16); i++) { const a = rnd() * TAU, r = 0.1 + rnd() * 0.24; L.push([new T.SphereGeometry(1, 6, 4), i % 3 ? '#4c4a1c' : '#6a5a22', at(S(a) * r, 0, C(a) * r, 0, a, 0, [0.075, 0.04 + 0.03 * rnd(), 0.075])]); } return joined(L);
}

function back({ info, lists, body, bones, U, quality, rig }) {
  void lists; const fine = quality === 'high', evil = { value: 0 }, time = { value: 0 }, scale = { value: 1 }, group = new T.Group(), q = new T.Quaternion(), m = new T.Matrix4(); group.name = 'back'; bones.spine.add(group);
  const make = (rows, step) => { const a = shell(rows, 0, step), b = shell(rows, 1, step), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(a.p.length), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(a.p.length), 3)); g.setAttribute('plan', new T.BufferAttribute(a.plan, 3)); g.setIndex(new T.BufferAttribute(a.index, 1)); return { a: a.p, up: b.p, g }; };
  const near = make(fine ? 30 : quality === 'medium' ? 18 : 8, quality === 'low' ? [0.03, 0.5, 0.97] : undefined), far = make(5, [0.02, 0.98]), dome = new T.Mesh(near.g, chestnut({ evil, time, scale })); dome.name = 'shell'; group.add(dome);
  const wild = (mat, k) => { mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTime: U.uTime, uWind: U.uWind, uDry: evil }); s.vertexShader = `attribute float sway;uniform float uTime,uWind;\n${s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position+vec3(sin(uTime*1.5+position.x*5.+position.z*3.),0.,cos(uTime*1.2+position.z*6.))*sway*(.03+.14*uWind);`)}`; s.fragmentShader = `uniform float uDry;\n${s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.15,.05)*(.4+2.*diffuseColor.g),smoothstep(0.,.45,uDry));')}`; }; mat.customProgramCacheKey = () => `lg-hero-${k}`; return mat; };
  const tuft = new T.Group(), green = new T.Mesh(grass(quality === 'low' ? 40 : 170), wild(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide }), 'grass')), bloom = new T.Mesh(flowers(quality === 'low'), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })), wood = new T.Mesh(twigs(fine, quality === 'low'), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })), thorns = new T.InstancedMesh(thornShape(quality === 'low'), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32 }), PLATES.length + EDGE.length);
  tuft.add(green, bloom, wood); group.add(tuft, thorns); green.name = 'grass'; bloom.name = 'daisies'; wood.name = 'twigs'; tuft.name = 'tuft'; thorns.name = 'thorns'; for (const o of [dome, green, bloom, wood, thorns]) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } green.castShadow = false;
  const O = info.shell.map((s) => ({ at: V(...s.at), x: V(...s.x), y: V(...s.y), z: V(...s.z), half: s.half, sweep: s.sweep })), now = { at: V(), x: V(), y: V(), z: V(), half: [1, 1, 1], sweep: 0, good: [1, 1, 1], wild: [1, 1, 1], laid: 0 }, tip = [], grown = { v: 1 }, w3 = [0, 0, 1], v = V(), u = V(), n = V(), upward = O.slice(0, 3).map((_, i) => V(0, 1, 0).applyQuaternion(q.set(...info.ages[i].turn.spine).invert())); let good = 1, level = 0;
  /** From the space of the shell to that of the bone */
  const place = ([x, y, z], o) => o.copy(now.at).addScaledVector(now.x, x * now.half[0]).addScaledVector(now.y, y * now.half[1]).addScaledVector(now.z, z * now.half[2]), rise = (x, z) => { const r = Math.hypot(x, z); return now.sweep * ss(0, 1.1, z) * 1.2 * Math.min(1, r); };
  const lay = ({ a, up: b, g }) => { const p = g.attributes.position; for (let i = 0; i < a.length; i += 3) { place([a[i], a[i + 1] + (b[i + 1] - a[i + 1]) * now.sweep, a[i + 2]], v); p.array[i] = v.x; p.array[i + 1] = v.y; p.array[i + 2] = v.z; } p.needsUpdate = true; g.computeVertexNormals(); };
  function dress() {
    evil.value = ss(0.12, 0.95, 1 - good); const e = 1 - good, wide = ss(0.1, 0.95, e); now.half = now.good.map((h, k) => h * lerp(1, now.wild[k], wide)); if (now.laid !== wide) { now.laid = wide; lay(near); lay(far); }
    const g = grown.v, green1 = 1 - ss(0.42, 0.72, e), dry = ss(0.4, 0.85, e), big = [0, 1, 2].reduce((s, i) => s + TUFT[i][2] * w3[i], 0) * now.half[2], px = [0, 1, 2].reduce((s, i) => s + TUFT[i][0] * w3[i], 0), pz = [0, 1, 2].reduce((s, i) => s + TUFT[i][1] * w3[i], 0), [x, y, z] = over(px, pz);
    place([x, y + rise(px, pz), z], tuft.position); u.set(0, 0, 0); upward.forEach((d, i) => u.addScaledVector(d, w3[i])); u.normalize(); tuft.quaternion.setFromRotationMatrix(m.makeBasis(now.x, u, v.crossVectors(now.x, u))); tuft.scale.setScalar(big); green.scale.setScalar(Math.max(1e-3, green1)); bloom.scale.setScalar(Math.max(1e-3, 1 - ss(0.25, 0.55, e))); wood.scale.setScalar(Math.max(1e-3, dry * 1.4)); green.visible = green1 > 0.01; bloom.visible = e < 0.55 && level < 3; wood.visible = dry > 0.01 && level < 3;
    const s = ss(0.35, 0.95, e) * lerp(0.36, 0.5, ss(0, 0.8, g)); PLATES.forEach(([a, b, r], k) => { const d = 0.02, [x0, y0, z0] = over(a, b), px1 = over(a + d, b), pz1 = over(a, b + d), here = place([x0, y0 - 0.02 + rise(a, b), z0], v).clone(); u.copy(place([px1[0], px1[1] + rise(a + d, b), px1[2]], V())).sub(here); n.copy(place([pz1[0], pz1[1] + rise(a, b + d), pz1[2]], V())).sub(here).cross(u).normalize(); const near2 = Math.hypot(a - px, b - pz) < 0.2, h = near2 ? 0 : s * now.good[0] * (0.75 + r) * (0.9 + 0.2 * S(k * 5)); q.setFromRotationMatrix(m.makeBasis(u.normalize(), n, v.crossVectors(u, n))); thorns.setMatrixAt(k, m.compose(here, q, v.set(h * 0.74, h, h * 0.74))); (tip[k] ??= V()).copy(here).addScaledVector(n, h * 0.9); });
    EDGE.forEach((a, k) => { const x0 = S(a * TAU), z0 = C(a * TAU), here = place([x0 * 1.09, 0.02 + rise(x0, z0), z0 * 1.09], v).clone(), h = s * now.good[0] * 0.82 * (0.9 + 0.2 * S(k * 3)); n.copy(place([x0 * 1.7, 0.5 + rise(x0, z0), z0 * 1.7], V())).sub(here).normalize(); u.copy(now.z).cross(n).normalize(); q.setFromRotationMatrix(m.makeBasis(u, n, v.crossVectors(u, n))); thorns.setMatrixAt(PLATES.length + k, m.compose(here, q, v.set(h * 0.6, h, h * 0.6))); }); thorns.instanceMatrix.needsUpdate = true; thorns.visible = s > 0.01 && level < 3;
  }
  const drops = createDrops({ bones: null, body, count: quality === 'low' ? 10 : 30, tip: (i, o) => { const k = i % 3; if (k === 0) return bones.spine.localToWorld(o.copy(tip[i % tip.length])); if (k === 1) { const a = i * 2.4, [x, , z] = [S(a) * 1.14, 0, C(a) * 1.14]; return bones.spine.localToWorld(place([x, -0.14 + rise(x, z), z], o)); } const J = [bones.jaw, bones.handL, bones.handR][(i / 3 | 0) % 3]; o.set(((i * 7) % 5 - 2) * 0.03, 0, 0.06).multiplyScalar(rig.rest.head.y); if (J === bones.jaw) o.z *= 3; return J.localToWorld(o); } });
  return {
    grow(g, w) { grown.v = g; for (let i = 0; i < 3; i++) w3[i] = w[i] + (w[i + 3] ?? 0); for (const k of ['at', 'x', 'y', 'z']) { now[k].set(0, 0, 0); O.slice(0, 3).forEach((o, i) => now[k].addScaledVector(o[k], w3[i])); } now.x.normalize(); now.y.normalize(); now.z.normalize(); now.sweep = w3.reduce((s, x, i) => s + x * O[i].sweep, 0); now.good = [0, 1, 2].map((k) => w3.reduce((s, x, i) => s + x * O[i].half[k], 0)); now.wild = [0, 1, 2].map((k) => w3.reduce((s, x, i) => s + x * WILD[i][k], 0)); now.laid = -1; scale.value = now.good[0]; dress(); },

    align(a) { good = a; dress(); }, detail(l) { level = l; dome.geometry = l > 1 || (l > 0 && quality === 'low') ? far.g : near.g; dress(); }, update(dt, cur, { time: t }) { time.value = t; drops.update(dt, U.uWet.value * lerp(0.7, 1, grown.v), 2 + 10 * grown.v, level < 2); },
  };
}

// ---- ribbon
/** Measured on the side views in the pixels of each age [y up, z ahead]: ribbon behind and in front, width. Three ages good, three wicked */
const NECK = [{ back: [190, 158], front: [116, 250], wide: 17 }, { back: [278, 200], front: [170, 286], wide: 17 }, { back: [546, 10], front: [452, 148], wide: 20 }, { back: [198, 176], front: [116, 262], wide: 17 }, { back: [282, 208], front: [170, 286], wide: 18 }, { back: [548, 30], front: [428, 168], wide: 20 }];
function ribbon({ info, lists, bones }) {
  const X = V(1, 0, 0);
  const own = NECK.map((n, i) => {
    const A = info.ages[i], q = new T.Quaternion(...A.turn.neck).invert(), D = V(...info.necks[i]), k = A.metres, P = ([y, z]) => V(0, y * k, z * k).sub(D).applyQuaternion(q), a = P(n.back), b = P(n.front), z = b.clone().sub(a).normalize(), y = V().crossVectors(z, X), mid = a.clone().add(b).multiplyScalar(0.5), J = V(...A.rest.neck), half = a.distanceTo(b) / 2, p = lists[`p${i}`], r = outline(p, lists.ix1, mid.clone().add(J), X, y, z, half * 1.45).map((d) => clamp(d, half * 0.82, half * 1.04));
    return { mid, z, y, r, wide: n.wide * k, px: k };
  });
  const CUT = [[0, -1], [0.8, -0.95], [1, -0.55], [0.8, 0], [1, 0.55], [0.8, 0.95], [0, 1]], N = CUT.length, g = new T.BufferGeometry(), pos = new Float32Array(ROUND * N * 3), col = new Float32Array(ROUND * N * 3), ix = []; for (let i = 0; i < ROUND; i++) for (let k = 0; k < N; k++) { const a = i * N + k, b = i * N + (k + 1) % N, c = ((i + 1) % ROUND) * N + k, d = ((i + 1) % ROUND) * N + (k + 1) % N; ix.push(a, c, b, b, c, d); } g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(ix);
  const strap = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide })); strap.name = 'ribbon'; strap.castShadow = true; strap.frustumCulled = false; bones.neck.add(strap);
  const blue = [new T.Color('#5a62a6'), new T.Color('#434a86')], dull = [new T.Color('#34303f'), new T.Color('#1f1c27')], now = { mid: V(), y: V(), z: V(), r: new Float32Array(ROUND), wide: 1, px: 1 }, tint = new T.Color(), v = V(), u = V(); let good = 1;
  const lay = () => {
    const dark = ss(0.3, 0.9, 1 - good), W = now.wide * 0.55, D = now.wide * 0.13, out = now.px * 2.2; for (let i = 0; i < ROUND; i++) { const a = i / ROUND * TAU, torn = 1 - dark * 0.32 * Math.max(0, S(i * 2.9)) * Math.max(0, S(i * 1.3 + 1)); u.copy(X).multiplyScalar(S(a)).addScaledVector(now.z, C(a)); CUT.forEach(([d, h], k) => { const o = (i * N + k) * 3; v.copy(now.mid).addScaledVector(u, now.r[i] + out + D * d).addScaledVector(now.y, W * h * (h < 0 ? torn : 1)).toArray(pos, o); tint.copy(blue[k === 3 ? 1 : 0]).lerp(dull[k === 3 ? 1 : 0], dark).toArray(col, o); }); }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals();
  };
  return {
    grow(growth, w) { void growth; for (const n of ['mid', 'y', 'z']) { now[n].set(0, 0, 0); own.forEach((o, i) => now[n].addScaledVector(o[n], w[i])); } now.y.normalize(); now.z.normalize(); for (let i = 0; i < ROUND; i++) now.r[i] = own.reduce((s, o, k) => s + o.r[i] * w[k], 0); for (const n of ['wide', 'px']) now[n] = own.reduce((s, o, k) => s + o[n] * w[k], 0); lay(); },
    align(a) { good = a; lay(); }, detail(l) { strap.visible = l < 3; },
  };
}
/** The daisy of the grown good one, behind her left eye */
function atCheek({ info, bones }) {
  const mesh = new T.Mesh(daisy(12), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })), E = info.face.eyes[2], H = info.ages[2].rest.head, r = E.r; mesh.name = 'daisy'; mesh.castShadow = true; bones.head.add(mesh); mesh.position.set(E.at[0][0] + r * 1.4, E.at[0][1] + r * 0.1, E.at[0][2] - r * 1.15).sub(V(...H)); mesh.quaternion.setFromUnitVectors(V(0, 0, 1), V(0.93, 0.12, 0.34).normalize()); let g = 1, a = 1, far = 0; const lay = () => { const k = ss(0.62, 0.95, g) * ss(0.55, 0.9, a); mesh.visible = k > 0.01 && far < 3; mesh.scale.setScalar(Math.max(1e-3, r * 1.75 * k)); };
  return { grow(x) { g = x; lay(); }, align(x) { a = x; lay(); }, detail(l) { far = l; lay(); } };
}
function build(o) { const all = [back(o), ribbon(o), atCheek(o)]; return Object.fromEntries(['grow', 'align', 'detail', 'update'].map((n) => [n, (...a) => all.forEach((x) => x[n]?.(...a))])); }

// ---- movements: the agreed ones, slower and heavier
const BASE = acts(), QUICK = new Set(['walk', 'run', 'throw', 'pickup', 'punch', 'kick', 'block', 'hit', 'carry', 'build']), LOW = { happy: 0.45, dance: 0.6, leap: 0.4, run: 0.7 };
/** Less off the ground, less twist: she carries a house */
const heavy = (f, k) => { if (f.rise > 0) f.rise *= k; for (const n of ['pFL1', 'pFR1', 'pHL1', 'pHR1']) if (f[n] > 0) f[n] *= 0.5 + 0.5 * k; if (f.lift) f.lift *= k; f.tail0 *= 0.3; f.tail2 *= 0.3; return f; };
const slow = Object.fromEntries(Object.entries(BASE).map(([n, A]) => { const k = QUICK.has(n) ? 1 : 0.78, low = LOW[n] ?? 0.8; return [n, { ...A, ...(A.len ? { len: A.len / k } : {}), rate: A.rate * (QUICK.has(n) ? 0.85 : 0.7), up: (t, o) => heavy(A.up(t * k, o), low), quad: (t, o) => heavy(A.quad(t * k, o), low), ...(A.spin ? { spin: (t) => A.spin(t * k) } : {}) }]; }));

export default {
  bald: true, /* the plates of the belly belong to the upright one: they come as soon as she stands */ swap: [0.08, 0.42], stiff: 0.65, even: true,
  /** The wicked side has a head and pictures of its own; these numbers only move the face a little */
  wicked: { tone: [1, 1, 1], blot: 0, mane: [[0, 0, 0], [0, 0, 0]], young: 1, full: 0.1, scowl: 0.3, cheeky: 0.05, squint: 0, smirk: 0, raise: 0.12, /* her wicked jaw is longer: a smaller turn closes it */ slack: 0.2 },
  rises: [0.16, 0.4], planted: 0.42, gape: 0.9, down: ['run', 'sleep', 'faint', 'sit', 'hide'], habits: ['hide', 'listen'], build,
  actions: {
    ...slow,
    /** Sinks down before her legs give way */
    faint: { ...slow.faint, quad: (t, o) => { const f = slow.faint.quad(t, o); f.rise *= ss(-0.3, 1.3, t); return f; } },
    /** Habit: draws head and limbs into the shell, waits, peeks out to one side and the other, comes out again */
    hide: (() => { const quad = (t, o) => { const out = lerp(0.5, 0.32, o?.young ?? 1); const k = beat(t, 0.3, 7.4, 0.9), peek = beat(t, 3.1, 6.2, 0.6), l = beat(t, 3.5, 4.7, 0.35), r = beat(t, 4.9, 6.1, 0.35); return four({ tuck: k * (1 - out * peek), neck: [0.1 * k, 0.28 * (l - r) * peek, 0], head: [0.1 * k - 0.14 * peek, 0.32 * (l - r), 0.1 * (l - r)], lid: 0.12 + 0.75 * k * (1 - peek), brow: 0.8 * peek, smile: 0.3 + 0.6 * beat(t, 6, 8.2, 0.5), jaw: 0, gaze: [0.6 * (l - r), 0], tail: [0.1, 0.3 * S(t * 3) * (1 - k), 0], look: 1 - k }); }; return { len: 8.4, rate: 5, up: (t, o) => up({ look: 1, plantF: 1, tuck: quad(t, o).tuck }), quad }; })(),
    /** Habit: turns towards a sound and tilts her head */
    listen: { len: 5.6, rate: 9, up: (t) => { const k = beat(t, 0.3, 2.7, 0.4), e = beat(t, 2.8, 5.2, 0.5), w = S(t * 2.4) * k; return up({ hips: [0, 0.05 * w, 0.03 * w], chest: [0, 0.1 * w, 0], neck: [0.12 * k + 0.08 * e, 0.24 * w, 0.06 * w], head: [0.06 * k + 0.05 * e, 0.2 * w, 0.2 * w + 0.22 * e], armL: [0.3 + 0.06 * k, 0.1, 0], armR: [0.3 + 0.06 * k, 0.1, 0], lid: 0.12 + 0.5 * k + 0.25 * e, smile: 0.75, brow: 0.55 * e, gaze: [0.25 * w, 0.18 * e], look: 1 - k - 0.8 * e, plantF: 1 }); }, quad: (t) => { const k = beat(t, 0.3, 2.7, 0.4), e = beat(t, 2.8, 5.2, 0.5), w = S(t * 2.4) * k; return four({ chest: [0, 0.06 * w, 0.04 * w], neck: [0.04 * k + 0.06 * e, 0.26 * w, 0.08 * w], head: [0.02 * k, 0.24 * w, 0.24 * w + 0.24 * e], lid: 0.12 + 0.5 * k + 0.25 * e, smile: 0.75, brow: 0.55 * e, gaze: [0.25 * w, 0.18 * e], look: 1 - k - 0.8 * e, tail: [0.2, 0.4 * S(t * 4), 0] }); } },
  },
};
