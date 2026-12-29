// The tie between the god and his creature: for one heartbeat his hand and its chest shine in the same time (event `chime`, land 1).
// Two soft lights in one draw call, warm and through everything: the chest shines from within, and the creature is found behind a dune.

import * as T from 'three';
import { Batch, card, commonUniforms, fxMaterial, selfOf } from '../effects/shared.js';
import { clamp, ss } from '../kit/random.js';
import { reducedMotion } from '../nature/material.js';
import { handScale } from './hand.js';

/** Seconds of the whole pulse */
export const BEAT = 1.5;
/** Brightness 0 … 1 at t seconds: a beat and its weaker second one; calm: it only comes and goes */
export const beatAt = (t, calm = false) => {
  if (t < 0 || t >= BEAT) return 0;
  if (calm) return ss(0, 0.45, t) * (1 - ss(0.8, BEAT, t));
  return Math.max(ss(0, 0.14, t) * (1 - ss(0.16, 0.5, t)), 0.72 * ss(0.36, 0.52, t) * (1 - ss(0.56, BEAT, t)));
};
/** Radius of the light in the hand by its size, in the chest by the height of the creature; least radius by the distance, so that it is seen from afar */
const PALM = 2.3, CHEST = 0.42, LEAST = 0.026;

export const HEART = {
  varyings: 'varying vec2 vP;\nvarying float vOn;', attributes: { aAt: 4, aOn: 1 },
  vertex: `
attribute vec4 aAt; // place, radius
attribute float aOn;
uniform vec3 uRight;
uniform vec3 uUp;
void main() {
  vP = vec2( position.x, position.y * 2.0 - 1.0 ); vOn = aOn;
  gl_Position = projectionMatrix * viewMatrix * vec4( aAt.xyz + ( uRight * vP.x + uUp * vP.y ) * aAt.w, 1.0 );
  #ifdef USE_FOG
  vFogDepth = 0.0;
  #endif
}`,
  fragment: `
void main() {
  float r = length( vP ), halo = pow( max( 0.0, 1.0 - r ), 2.0 ), core = exp( - r * r * 16.0 );
  // Adds light and covers a little too, or it would be lost over bright sand
  float a = ( halo * 1.0 + core * 0.7 ) * vOn;
  if ( a < 0.004 ) discard;
  vec3 col = mix( vec3( 1.0, 0.62, 0.22 ), vec3( 1.0, 0.95, 0.8 ), clamp( core * 1.3, 0.0, 1.0 ) );
  a = min( a, 1.0 );
  gl_FragColor = vec4( col * a, a * 0.6 );
}`,
};

export function createHeartbeat(ctx) {
  const uniforms = { uRight: { value: new T.Vector3() }, uUp: { value: new T.Vector3() } }, calm = reducedMotion();
  const batch = new Batch(ctx.scene, card(), HEART.attributes, 2, fxMaterial({ common: commonUniforms(), uniforms, ...HEART, depthTest: false }), { order: 19, name: 'heartbeat' });
  let t = BEAT;
  const own = () => { for (const c of ctx.sim.all('creature')) if (c.god === selfOf(ctx)) return c.id; return 0; };
  const light = ({ x, y, z }, r, on) => { const far = ctx.camera.position.distanceTo(at.set(x, y, z)); batch.add(x, y, z, Math.max(r, far * LEAST) * (0.8 + 0.2 * on), on); };
  const at = new T.Vector3();
  return {
    get stats() { return { t, count: batch.count }; },
    update({ dt }) {
      if (t >= BEAT) { if (batch.count) { batch.begin(); batch.end(); } return; }
      t += clamp(dt, 0, 0.1);
      const on = beatAt(t, calm), { camera, world } = ctx, hand = world.staged?.hand ?? ctx.hand, place = hand.at ?? hand;
      camera.updateMatrixWorld(); uniforms.uRight.value.setFromMatrixColumn(camera.matrixWorld, 0); uniforms.uUp.value.setFromMatrixColumn(camera.matrixWorld, 1);
      batch.begin();
      if (hand.visible) light(place, PALM * handScale(at.set(place.x, place.y, place.z).distanceTo(camera.position)), on);
      // The staging of a farewell has a creature of its own (ending/farewell.js)
      const body = world.staged ? world.staged.heart : world.bodies?.get(own());
      if (body) light(chestOf(body), body.size * CHEST, on);
      batch.end();
    },
    event(e) { if (e.type === 'chime' && e.god === selfOf(ctx)) t = 0; },
    rebuild() { t = BEAT; },
    dispose() { batch.dispose(); },
  };
}
const chest = { x: 0, y: 0, z: 0 };
/** Middle of the chest: a little further up than the trunk where a hand holds it (views/creatures.js) */
function chestOf({ trunk, along, size }) { const k = size * 0.06; chest.x = trunk.x + along.x * k; chest.y = trunk.y + along.y * k; chest.z = trunk.z + along.z * k; return chest; }
