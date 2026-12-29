// Instances with further numbers per instance (state of a building, pose of a person).

import * as T from 'three';
import { Instances } from '../kit/index.js';

export class TownPool extends Instances {
  /** @param {T.Object3D} parent @param {any} model @param {{ extra?: Record<string, number>, depth?: (material: T.Material) => T.Material, capacity?: number, shadow?: boolean }} o extra: attribute → numbers per instance */
  constructor(parent, model, { extra = {}, depth, ...o } = {}) { super(parent, { ...model, extra, depth }, o); }

  reserve(n) {
    if (n <= this.capacity) return;
    const old = this.data ?? {}, { extra, depth } = this.model;
    super.reserve(n);
    this.data = {};
    for (const name in extra) {
      const a = (this.data[name] = new Float32Array(this.capacity * extra[name]));
      if (old[name]) a.set(old[name]);
      for (const m of this.meshes) { const q = new T.InstancedBufferAttribute(a, extra[name]); q.setUsage(T.DynamicDrawUsage); m.geometry.setAttribute(name, q); }
    }
    for (const m of this.meshes) { this.colourOf(m); if (depth) m.customDepthMaterial = depth(m.material); }
  }

  /** All matrices, one after the other */
  get matrices() { return this.meshes[0].instanceMatrix.array; }
  /** Instance i was changed by hand */
  send() { for (const m of this.meshes) m.instanceMatrix.needsUpdate = true; }

  /** Upload only what is in use; costs nothing while empty. */
  flush() {
    const n = this.count;
    for (const m of this.meshes) {
      m.count = n; m.visible = n > 0;
      if (!n) continue;
      for (const a of [m.instanceMatrix, m.instanceColor, m.geometry.attributes.aAlign, ...Object.keys(this.model.extra).map((k) => m.geometry.attributes[k])]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    }
  }

  /** The vertex data belongs to the model (shared, cached); only the buffers of this pool are freed. */
  dispose() { super.dispose(); this.capacity = this.count = 0; }
}
