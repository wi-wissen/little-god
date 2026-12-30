import * as T from 'three';
import { GRID, LAP } from '../models/advisors.js';

// The far meshes use the middle model's joints, so a change of distance
// never restarts a step or a gesture. Both views of the cloth are baked.
export function distantMesh(m, g, map) {
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { atlas: { value: map }, uShown: { value: 1 }, uReverse: { value: 0 }, uGround: m.uniforms.uGround, uLap: m.uniforms.uLap, uSit: m.uniforms.uSit },
    vertexColors: true,
    vertexShader: `
 uniform bool uGround; uniform float uSit; uniform vec3 uLap;
 #include <common>
 #include <skinning_pars_vertex>
 varying vec2 coord;
 varying vec3 tint;
 void main(){
  coord=uv;tint=color;
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <beginnormal_vertex>
  vec3 lap=transformed;
  float seated=uSit*step(skinIndex.x,.5)*step(position.y,uLap.x);
  ${LAP}
  transformed=mix(transformed,lap,seated);
  #include <skinning_vertex>
  #include <project_vertex>
 }`,
    fragmentShader: `${GRID}uniform sampler2D atlas;
 varying vec2 coord;
 varying vec3 tint;
 void main(){
   if(grid()>=uShown)discard;
   vec4 paint=texture2D(atlas,coord);
   gl_FragColor=vec4(mix(tint,paint.rgb,step(.0,coord.x)*paint.a),1.);
   #include <colorspace_fragment>
 }`,
  });
  const mesh = new T.SkinnedMesh(g, mat);
  m.meshes[0].parent.add(mesh);
  mesh.bind(m.meshes[0].skeleton, new T.Matrix4());
  mesh.frustumCulled = false;
  return mesh;
}
