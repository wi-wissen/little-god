// Alignment per place (0 evil … 1 good) as a texture for ground shaders and as a function for instances.

import * as T from 'three';
import { SIZE } from '../sim/terrain.js';

export const ALIGN_N = 128;

export class AlignMap {
  constructor() {
    this.data = new Float32Array(ALIGN_N * ALIGN_N).fill(0.5);
    this.bytes = new Uint8Array(ALIGN_N * ALIGN_N);
    this.texture = new T.DataTexture(this.bytes, ALIGN_N, ALIGN_N, T.RedFormat);
    this.texture.magFilter = this.texture.minFilter = T.LinearFilter;
    /** For shaders: sampler2D uAlignMap, sampled at worldPosition.xz / uLandSize */
    this.uniforms = { uAlignMap: { value: this.texture }, uLandSize: { value: SIZE / 1000 } };
    /** Increases when values change noticeably, so that views can refresh their instances */
    this.version = 0;
    /** @type {number | null} */ this.held = null;
    this.age = Infinity;
  }

  /** @param {number} x metres @param {number} z metres */
  at(x, z) {
    const k = (ALIGN_N * 1000) / SIZE, i = Math.min(ALIGN_N - 1, Math.max(0, Math.floor(x * k))), j = Math.min(ALIGN_N - 1, Math.max(0, Math.floor(z * k)));
    return this.data[j * ALIGN_N + i];
  }

  /** Alignment of a god as 0 … 1. */
  static of(god) { return god ? 0.5 + god.alignment / 2000 : 0.5; }

  /** One goodness for the whole land, at once, whatever the simulation says (ending/); null: as it is. */
  hold(align, sim, god = 0) { this.held = align; this.update(sim, 0, true, god); }

  /** Blend towards the state of the simulation; every half second. god: whose picture it is */
  update(sim, dt, force = false, god = 0) {
    this.age += dt;
    if (this.age < 0.5 && !force) return;
    this.age = 0;
    const goal = this.held ?? AlignMap.of(sim.gods[god]);
    let changed = 0;
    for (let k = 0; k < this.data.length; k++) {
      const d = goal - this.data[k];
      if (Math.abs(d) < 0.002) continue;
      this.data[k] += force ? d : d * 0.3;
      this.bytes[k] = Math.round(this.data[k] * 255);
      changed = 1;
    }
    if (changed || force) { for (let k = 0; k < this.data.length; k++) this.bytes[k] = Math.round(this.data[k] * 255); this.texture.needsUpdate = true; this.version++; }
  }
}
