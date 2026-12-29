// Weather of a volcanic land: ash that falls around the camera, vents that breathe steam.
//
//   ctx.world.atmosphere.set({ ash: 0 … 1, vents: [{ x, z, power?, until? }] })     x, z in mm, power 0 … 1; what is left out stays as it is;
//   until: row of the story that ends it, the last wisps thin out
//
// A land may carry the same object as `atmosphere` in its definition; it then holds from the start and after loading.

import { clamp, seeded } from '../kit/random.js';
import { Batch, END, HIDE, PLACE, card, evilness, fxMaterial } from './shared.js';
import { STEAM } from './puffs.js';
import { isPast } from '../../sim/systems/goals.js';

const varyings = 'varying vec2 vUv2;\nvarying vec2 vState;\nvarying float vShade;'; // visible, ember
const vertex = `
attribute vec4 iFlake;
uniform vec3 uMiddle;
uniform float uAsh;
uniform float uEvil;
void main() {
  if ( iFlake.w > uAsh ) { ${HIDE} }
  vec3 box = vec3( 46.0, 30.0, 46.0 );
  float t = uTime, k = iFlake.w * 57.0;
  vec3 fall = vec3( 0.7 * t + sin( t * 0.7 + k ) * 0.9, - t * ( 0.9 + 0.7 * fract( k ) ), 0.35 * t + cos( t * 0.6 + k * 1.3 ) * 0.9 );
  vec3 wp = mod( iFlake.xyz * box + fall - uMiddle, box ) - box * 0.5;
  vec3 edge = abs( wp ) / ( box * 0.5 );
  wp += uMiddle;
  float d = distance( cameraPosition, wp );
  vState = vec2( sinks( 1.0, 0.65, max( edge.x, max( edge.y, edge.z ) ) ) * smoothstep( 1.0, 3.0, d ), step( 0.94, fract( k * 7.3 ) ) );
  vUv2 = position.xy * vec2( 1.0, 2.0 ) - vec2( 0.0, 1.0 );
  // Flat flakes that tumble
  float tilt = mix( 0.35 + 0.65 * abs( sin( t * 1.9 + k ) ), 1.5, uEvil ), size = ( 0.05 + 0.07 * fract( k * 3.1 ) ) + d * 0.0024;
  vShade = fract( k * 5.7 );
  vec3 right = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ), up = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] );
  wp += ( right * vUv2.x + up * vUv2.y * tilt ) * size;
  ${PLACE}
}`;
const fragment = `
uniform float uEvil;
void main() {
  float a = sinks( 1.0, 0.5, length( vUv2 ) ) * vState.x * 0.92, glow = vState.y * 0.8;
  // Evil: dark splinters with cold sparks instead of soft flakes
  a = mix( a, sinks( 1.0, 0.8, abs( vUv2.x ) * 2.2 + abs( vUv2.y ) ) * vState.x * 0.85, uEvil );
  vec3 col = mix( mix( mix( vec3( 0.09, 0.085, 0.08 ), vec3( 0.46, 0.44, 0.42 ), vShade ), mix( vec3( 0.012, 0.014, 0.022 ), vec3( 0.2, 0.23, 0.3 ), vShade ), uEvil ) * mix( 0.35, 1.0, uDay ), mix( vec3( 1.0, 0.2, 0.02 ), vec3( 0.06, 0.4, 1.0 ), uEvil ), vState.y );
  ${END}
}`;
export const ASH = { vertex, fragment, varyings, attributes: { iFlake: 4 } };
/** Ticks between two looks at the story, and the share of its steam that a vent loses per second once it is over */
const LOOK = 10, THINS = 0.35;
/** Vents drawn at once: those next to the camera */
const VENTS = 10;

export class Atmosphere {
  /** @param {any} ctx @param {any} common @param {{ puffs: any, emit: (o: any) => void }} to @param {number} flakes */
  constructor(ctx, common, to, flakes) {
    Object.assign(this, { ctx, ...to, ash: 0, goal: 0, vents: [], uniforms: { uMiddle: { value: ctx.camera.position.clone() }, uAsh: { value: 0 }, uEvil: { value: 0 } } });
    /** Ash rain of the simulation, on top of what set() says; written by campaign.js */
    this.fall = 0;
    this.flakes = new Batch(ctx.scene, card(), ASH.attributes, flakes, fxMaterial({ common, uniforms: this.uniforms, ...ASH }), { order: 6, name: 'ash' });
    const { rnd } = seeded(611);
    for (let i = 0; i < flakes; i++) this.flakes.add(rnd(), rnd(), rnd(), (i + 0.5) / flakes);
    this.flakes.end(); this.flakes.mesh.visible = false;
    this.rnd = seeded(612).rnd; this.dir = ctx.camera.position.clone();
    this.load();
  }

  set({ ash, vents } = {}) {
    if (ash !== undefined) this.goal = clamp(ash);
    if (vents) this.vents = vents.map((v, i) => ({ x: v.x / 1000, z: v.z / 1000, power: clamp(v.power ?? 1), seed: (i * 0.618034) % 1, at: 0, until: v.until, left: v.until && isPast(this.ctx.sim, v.until) ? 0 : 1 }));
  }
  /** What the land itself says. */
  load() { const own = this.ctx.sim.def?.atmosphere; this.ash = this.goal = 0; this.fall = 0; this.vents = []; if (own) { this.set(own); this.ash = this.goal; } }

  draw({ dt, time }) {
    const { ctx, puffs } = this, { camera, sim } = ctx;
    this.ash += clamp(Math.max(this.goal, this.fall) - this.ash, -dt * 0.25, dt * 0.25);
    this.uniforms.uAsh.value = this.ash; this.flakes.mesh.visible = this.ash > 0.005;
    camera.getWorldDirection(this.dir);
    this.uniforms.uMiddle.value.copy(camera.position).addScaledVector(this.dir, 21);
    if (this.ash > 0.005) { const m = this.uniforms.uMiddle.value, e = this.uniforms.uEvil; e.value += (evilness(ctx.align.at(m.x, m.z)) - e.value) * Math.min(1, dt * 1.5); }
    if (!this.vents.length) return;
    if (!(sim.tick >= this.read && sim.tick < this.read + LOOK)) { this.read = sim.tick; for (const v of this.vents) if (v.until) v.over = isPast(sim, v.until); }
    for (const v of this.vents) if (v.until) v.left = clamp(v.left + (v.over ? -1 : 1) * dt * THINS);
    for (const v of this.vents) v.far = Math.hypot(v.x - camera.position.x, v.z - camera.position.z);
    if (this.vents.length > VENTS) this.vents.sort((a, b) => a.far - b.far);
    for (const v of this.vents.slice(0, VENTS)) {
      if (v.far > 260 || !v.left) continue;
      // Quiet breathing with a strong puff now and then
      const beat = (time / (7 + v.seed * 5) + v.seed) % 1, burst = Math.max(0, 1 - Math.abs(beat - 0.12) * 8), power = (v.shut ? 0.08 : v.power) * v.left, k = power * (0.35 + 0.65 * burst), y = Math.max(0, sim.terrain.heightAt(Math.round(v.x * 1000), Math.round(v.z * 1000)) / 1000);
      for (let i = 0; i < 5; i++) puffs.add(v.x, y - 0.2, v.z, 1.2 + power * 1.3, (i / 5 + v.seed) % 1, (v.shut ? 0.16 : 0.3 + 0.4 * k) * v.left, 0, STEAM, 0.93, 0.93, 0.95, 2 + 11 * power);
      if (!v.shut && v.left === 1 && this.rnd() < burst * dt * 26) this.emit({ x: v.x, y: y + 0.2, z: v.z, count: 2, colour: ['#f4f7f8', '#dfe7ea'], spread: 0.3, speed: 0.8, up: 7 * v.power, size: 0.7, grow: 2.8, life: 1.3, gravity: 1.5, drag: 1.4, soft: 1, alpha: 0.4 });
    }
  }
  dispose() { this.flakes.dispose(); }
}
