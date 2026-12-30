// Shared parts of all effects: instanced batches with one buffer, blending, noise, form by alignment, small helpers.
//
// Colours are blended premultiplied: glow 1 adds light, glow 0 covers. "evil" is 0 … 1 everywhere and changes the FORM.

import * as T from 'three';
import { AlignMap } from '../alignMap.js';
import { ss } from '../kit/random.js';
import { windUniforms } from '../nature/wind.js';
import { SEATS } from '../signs/tones.js';
import { noiseTexture } from '../views/landscapeShared.js';

export const WHITE = new T.Color('#ffffff');
/** Seconds between two steps of the simulation */
export const STEP_S = 0.1;

/** Colours of the peoples (docs/KAMPAGNE.md) */
export const PEOPLE_TONE = { lindra: '#4f86c6', fjell: '#5f9f58', seidin: '#e0597d', ash: '#e2702c', kambara: '#9582e0' };

const TONES = Object.fromEntries(Object.entries(PEOPLE_TONE).map(([k, c]) => [k, new T.Color(c)])), SEAT_TONES = SEATS.map((c) => new T.Color(c)), OTHER = new T.Color('#e8dcc0');
export const peopleTone = (people) => TONES[people] ?? OTHER;
/** Playing together: the colour of the seat, else null */
export const seatTone = (god) => SEAT_TONES[god?.colour] ?? null;
/** Colour of a god: of its seat, else of its people */
export const toneOf = (god) => seatTone(god) ?? peopleTone(god?.people);
/** The god of the player before this picture */
export const selfOf = (ctx) => ctx.god ?? 0;

/** Good and neutral gods share the good form; it tips over well before the worst. */
export const evilness = (a) => 1 - ss(0.2, 0.48, a);
export const evilOf = (sim, god) => evilness(AlignMap.of(sim.gods[god]));

/** Uniforms that every effect of one view shares. */
export const commonUniforms = () => ({ uTime: { value: 0 }, uDay: { value: 1 }, uNoise: { value: noiseTexture() }, uBlow: windUniforms.uBlow });

const HEAD = `
uniform float uTime;
uniform float uDay;
uniform sampler2D uNoise;
#include <common>
// 1 below lo, 0 above hi (smoothstep with swapped edges is undefined)
float sinks( float hi, float lo, float x ) { return 1.0 - smoothstep( lo, hi, x ); }
`;
/** End of main() in every fragment shader; needs vec3 col, float a, float glow. */
export const END = `
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( col, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  a = min( a, 1.0 );
  gl_FragColor = vec4( gl_FragColor.rgb * a, a * ( 1.0 - glow ) );
`;
/** End of main() in every vertex shader; needs vec3 wp (place in the world). */
export const PLACE = `
  vec4 mvPosition = viewMatrix * vec4( wp, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
`;
/** Outside of every picture: an instance that is not to be seen */
export const HIDE = 'gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return;';

/** @param {{ common: any, vertex: string, fragment: string, uniforms?: any, varyings: string, attributes?: any }} o further keys go to the material, the attributes belong to the batch */
export function fxMaterial({ common, vertex, fragment, varyings, uniforms = {}, attributes: _, ...o }) {
  const m = new T.ShaderMaterial({
    vertexShader: `${HEAD}#include <fog_pars_vertex>\n${varyings}\n${vertex}`, fragmentShader: `${HEAD}#include <fog_pars_fragment>\n${varyings}\n${fragment}`,
    fog: true, transparent: true, depthWrite: false, side: T.DoubleSide,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, ...o,
  });
  m.uniforms = { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...uniforms, ...common };
  return m;
}

/** Square with x −1 … 1 and y 0 … 1 (upright: cards, streaks, drops). */
export const card = () => new T.PlaneGeometry(2, 1).translate(0, 0.5, 0);

/** Instances of one geometry in one draw call; every number lies in one interleaved buffer. */
export class Batch {
  /** @param {any} scene @param {T.BufferGeometry} shape @param {Record<string, number>} attributes name → size, in the order of add() */
  constructor(scene, shape, attributes, capacity, material, { order = 4, name = '' } = {}) {
    this.stride = Object.values(attributes).reduce((s, k) => s + k, 0);
    this.data = new Float32Array(capacity * this.stride);
    this.buffer = new T.InstancedInterleavedBuffer(this.data, this.stride, 1);
    this.buffer.setUsage(T.DynamicDrawUsage);
    const g = this.geometry = new T.InstancedBufferGeometry();
    g.setIndex(shape.index);
    g.setAttribute('position', shape.attributes.position);
    let at = 0;
    for (const k in attributes) { g.setAttribute(k, new T.InterleavedBufferAttribute(this.buffer, attributes[k], at)); at += attributes[k]; }
    g.instanceCount = 0;
    Object.assign(this, { scene, capacity, material, count: 0 });
    const m = this.mesh = new T.Mesh(g, material);
    m.name = name; m.frustumCulled = false; m.visible = false; m.renderOrder = order;
    scene.add(m);
  }

  begin() { this.count = 0; }
  /** One instance: all numbers in the order of the attributes. @returns {boolean} false: full */
  add() {
    if (this.count >= this.capacity) return false;
    const o = this.count++ * this.stride;
    for (let i = 0; i < this.stride; i++) this.data[o + i] = arguments[i];
    return true;
  }
  end() {
    this.mesh.visible = this.count > 0;
    this.geometry.instanceCount = this.count;
    if (!this.count) return;
    this.buffer.clearUpdateRanges(); this.buffer.addUpdateRange(0, this.count * this.stride);
    this.buffer.needsUpdate = true;
  }
  dispose() { this.scene.remove(this.mesh); this.geometry.dispose(); this.material.dispose(); }
}
