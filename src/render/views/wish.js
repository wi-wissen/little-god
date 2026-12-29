// What the player's town wishes for: a small shining model that turns slowly over the flag of the centre, on a beam of light. It can
// be touched: HandControl finds it in world.floats (src/game/floats.js). Three draw calls: outline, body, beam with ring.

import * as T from 'three';
import { BUILDINGS } from '../../sim/data/buildings.js';
import { townOf } from '../../sim/town.js';
import { AlignMap } from '../alignMap.js';
import { clamp, lerp, ss } from '../kit/random.js';
import { source } from '../modelSource.js';
import { reducedMotion } from '../nature/material.js';
import { boxOf } from '../town/stage.js';
import { STEP } from './buildings.js';
import { selfOf } from '../effects/shared.js';

/** Greatest side of the model in m by the distance of the camera, foot over the tip of the flag (share of the side), turns per second,
 *  how far it moves away (m) from a camera that looks down, so that the flag stays free */
const SIZE = [5, 16], PER_M = 0.085, OVER = 0.3, TURN = 0.06, ASIDE = 11;
/** Width of the outline, metres per metre of distance */
const EDGE = 0.0028;

const SHAPE = 'attribute vec3 aEvil; uniform float uForm; vec3 formed() { return position + aEvil * ( 1.0 - smoothstep( 0.15, 0.75, uForm ) ); }';
const GLOW = 'uniform float uForm; uniform float uShow; vec3 glow() { return mix( vec3( 0.42, 0.47, 0.3 ), vec3( 1.0, 0.56, 0.08 ), smoothstep( 0.2, 0.7, uForm ) ); }';
export const WISH_SHADER = {
  vertex: `
${SHAPE}
attribute vec3 color;
attribute vec3 aEvilCol;
varying vec3 vTone; varying vec3 vN; varying vec3 vView; varying float vLight;
void main() {
  vTone = mix( aEvilCol, color, smoothstep( 0.15, 0.75, uForm ) ); vN = normalMatrix * normal;
  // a light of its own from above and one side, the same at every hour
  vec3 n = normalize( mat3( modelMatrix ) * normal );
  vLight = 0.72 + 0.3 * n.y + 0.16 * n.x;
  vec4 mv = modelViewMatrix * vec4( formed(), 1.0 );
  vView = - mv.xyz;
  gl_Position = projectionMatrix * mv;
}`,
  // the real colours of walls and roof, with light on the edges
  fragment: `
${GLOW}
varying vec3 vTone; varying vec3 vN; varying vec3 vView; varying float vLight;
void main() {
  float rim = pow( 1.0 - abs( dot( normalize( vN ), normalize( vView ) ) ), 3.0 );
  gl_FragColor = vec4( mix( vTone * vLight, glow() * 1.1, 0.1 + 0.45 * rim ), 0.78 * uShow );
  #include <colorspace_fragment>
}`,
  // the same model a little larger, seen from inside
  edgeVertex: `
${SHAPE}
uniform float uEdge;
void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4( formed() + normal * uEdge, 1.0 ); }`,
  edgeFragment: `
${GLOW}
void main() {
  gl_FragColor = vec4( glow(), 0.95 * uShow );
  #include <colorspace_fragment>
}`,
  // position: y 0 … 1 from the flag to the model, x and z in widths of the ring
  beamVertex: `
attribute float strength;
uniform vec3 uFrom; uniform vec3 uTo; uniform float uWide;
varying float vK; varying float vUp;
void main() {
  vK = strength; vUp = position.y;
  gl_Position = projectionMatrix * viewMatrix * vec4( mix( uFrom, uTo, position.y ) + vec3( position.x, 0.0, position.z ) * uWide, 1.0 );
}`,
  beamFragment: `
${GLOW}
uniform float uTime;
varying float vK; varying float vUp;
void main() {
  float run = vUp > 0.999 ? 1.0 : 0.8 + 0.2 * sin( vUp * 9.0 - uTime * 2.4 );
  gl_FragColor = vec4( glow(), vK * run * uShow );
  #include <colorspace_fragment>
}`,
};

/** A cone of light that opens upwards into a flat ring. */
function beamGeometry(n = 28) {
  const pos = [], strength = [], index = [], rows = [[0.05, 0, 0.75], [0.62, 1, 0.12], [0.6, 1, 0], [0.7, 1, 0.9], [0.84, 1, 0.9], [0.96, 1, 0]];
  for (const [r, y, k] of rows) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); strength.push(k); }
  for (const j of [0, 2, 3, 4]) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); index.push(a, a + n, b, b, a + n, b + n); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('strength', new T.Float32BufferAttribute(strength, 1)); g.setIndex(index);
  return g;
}

/** Highest corner of a model: the tip of the flag, good and evil. */
export function tipOf(model) {
  const good = new T.Vector3(0, -1, 0), evil = good.clone();
  for (const { geometry: { attributes: { position: p, aEvil: e } } } of model.parts) for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ey = y + (e ? e.getY(i) : 0);
    if (y > good.y) good.set(x, y, z);
    if (ey > evil.y) evil.set(x + (e ? e.getX(i) : 0), ey, z + (e ? e.getZ(i) : 0));
  }
  return { good, evil };
}

export function createWish(ctx) {
  const calm = reducedMotion(), from = new T.Vector3(), to = new T.Vector3(), away = new T.Vector3();
  const uniforms = { uForm: { value: 1 }, uTime: { value: 0 }, uShow: { value: 0 }, uEdge: { value: 0.1 }, uFrom: { value: from }, uTo: { value: to }, uWide: { value: 1 } };
  const shader = (vertexShader, fragmentShader, o) => new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, ...o });
  const S = WISH_SHADER, empty = new T.BufferGeometry(), root = new T.Group();
  const edge = new T.Mesh(empty, shader(S.edgeVertex, S.edgeFragment, { side: T.BackSide, depthWrite: false })), body = new T.Mesh(empty, shader(S.vertex, S.fragment)), beam = new T.Mesh(beamGeometry(), shader(S.beamVertex, S.beamFragment, { side: T.DoubleSide, depthWrite: false }));
  root.name = 'wish'; body.name = 'wish-body'; root.visible = false;
  beam.renderOrder = 6; edge.renderOrder = 7; body.renderOrder = 8; beam.frustumCulled = false;
  root.add(beam, edge, body);
  ctx.scene.add(root);
  /** Shared with HandControl; in world.floats while it can be touched */
  const float = { id: 'wish', kind: 'wish', type: '', x: 0, y: 0, z: 0, r: 1 }, list = (ctx.world.floats ??= []);
  let type = '', size = 1, low = 0, tall = 1, show = 0, tip = null;

  /** The centre's own model may still be in the making. The tip is kept as over the lowest pedestal. */
  function findTip(people, level) {
    let centre = null;
    try { centre = source.ready('centre', people, level); } catch { /* without a flag */ }
    if (centre) { tip = tipOf(centre); tip.good.y -= STEP * level; tip.evil.y -= STEP * level; }
  }
  function dress(next, people) {
    type = next; tip = null;
    let model = null;
    // the light own model: a delivered one takes long to build and is far too fine for this size
    try { model = source.stand(type, people); } catch { /* nothing to show */ }
    edge.geometry = body.geometry = model?.parts[0].geometry ?? empty;
    if (!model) { size = 0; return; }
    const { min, max } = boxOf(model);
    size = Math.max(max.x - min.x, max.y - min.y, max.z - min.z); low = min.y; tall = max.y - min.y;
  }
  const touchable = (on) => { const i = list.indexOf(float); if (on && i < 0) list.push(float); else if (!on && i >= 0) list.splice(i, 1); };

  return {
    get stats() { return { type, show, float, from, to, touchable: list.includes(float) }; },
    update({ dt, time }) {
      const { sim, camera, world } = ctx, town = townOf(sim, selfOf(ctx)), want = town?.wish?.type ?? '';
      // while something is built or told this has to wait (Engine)
      const on = !!want && !world.quiet && want === type;
      show = clamp(show + (on ? dt : -dt) * 4);
      if (!show && want && want !== type) dress(want, town.people);
      root.visible = show > 0 && size > 0 && !!town;
      touchable(on && show > 0.5 && size > 0);
      if (!root.visible) return;
      const form = AlignMap.of(sim.gods[town.god]), x = town.x / 1000, y = sim.terrain.heightAt(town.x, town.z) / 1000, z = town.z / 1000;
      const pedestal = world.pedestals?.get(town.id);
      if (!tip) findTip(town.people, pedestal?.level ?? 0);
      if (tip) from.copy(tip.evil).lerp(tip.good, ss(0.15, 0.75, form)); else from.set(0, BUILDINGS.centre.h / 1000, 0);
      from.x += x; from.y += y + (pedestal?.high ?? 0); from.z += z;
      const far = camera.position.distanceTo(from), side = clamp(far * PER_M, ...SIZE), k = (side / size) * show * (2 - show);
      camera.getWorldDirection(away);
      const steep = ss(0.55, 0.95, -away.y), flat = Math.hypot(away.x, away.z);
      // looking straight down, the upper edge of the picture is where the camera's own up points
      if (flat < 0.05) away.setFromMatrixColumn(camera.matrixWorld, 1);
      const push = (steep * ASIDE * (side / 6)) / Math.max(0.05, Math.hypot(away.x, away.z));
      to.set(from.x + away.x * push, from.y + side * OVER + (calm ? 0 : Math.sin(time * 1.3) * side * 0.05), from.z + away.z * push);
      for (const m of [edge, body]) { m.position.set(to.x, to.y - low * k, to.z); m.scale.setScalar(k); m.rotation.y = calm ? 0.6 : time * TURN * Math.PI * 2; }
      uniforms.uForm.value = form; uniforms.uTime.value = time % 3600; uniforms.uShow.value = show;
      uniforms.uEdge.value = (far * EDGE) / Math.max(0.001, k); uniforms.uWide.value = lerp(0.3, 1, show) * side * 0.72;
      float.type = type; float.x = to.x; float.y = to.y + (tall * k) / 2; float.z = to.z; float.r = side * 0.5;
    },
    rebuild() { type = ''; show = 0; root.visible = false; touchable(false); },
    dispose() { touchable(false); ctx.scene.remove(root); empty.dispose(); beam.geometry.dispose(); for (const m of [edge, body, beam]) m.material.dispose(); },
  };
}
