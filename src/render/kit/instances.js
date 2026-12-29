// Many equal things in one draw call.

import * as T from 'three';
import { alignDepth } from './material.js';

const dummy = new T.Object3D();

/**
 * Pool of instances of a model { parts: [{ geometry, material }] }, one InstancedMesh per part. Grows by itself.
 * Usage per update: begin(); put(x, y, z, rot, scale, align, colour?) for each thing; end().
 */
export class Instances {
  /** @param {T.Object3D} parent @param {{ parts: { geometry: T.BufferGeometry, material: T.Material }[] }} model */
  constructor(parent, model, { capacity = 64, shadow = true } = {}) {
    Object.assign(this, { parent, model, shadow, capacity: 0, count: 0, meshes: [] });
    this.reserve(capacity);
  }

  reserve(n) {
    if (n <= this.capacity) return;
    const old = this.meshes, cap = Math.max(n, this.capacity * 2);
    this.align = new Float32Array(cap).fill(1);
    if (old.length) this.align.set(old[0].geometry.attributes.aAlign.array);
    this.meshes = this.model.parts.map(({ geometry, material }, i) => {
      // Own geometry object that shares the vertex data: aAlign belongs to this pool
      const g = new T.BufferGeometry();
      for (const k in geometry.attributes) if (k !== 'aAlign') g.setAttribute(k, geometry.attributes[k]);
      if (geometry.index) g.setIndex(geometry.index);
      const a = new T.InstancedBufferAttribute(this.align, 1);
      a.setUsage(T.DynamicDrawUsage);
      g.setAttribute('aAlign', a);
      const m = new T.InstancedMesh(g, material, cap);
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = this.shadow;
      m.customDepthMaterial = alignDepth();
      if (old[i]) { m.instanceMatrix.array.set(old[i].instanceMatrix.array); if (old[i].instanceColor) { this.colourOf(m); m.instanceColor.array.set(old[i].instanceColor.array); } this.parent.remove(old[i]); old[i].dispose(); }
      m.count = this.count;
      this.parent.add(m);
      return m;
    });
    this.capacity = cap;
  }

  colourOf(m) { if (!m.instanceColor) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3); return m.instanceColor; }

  begin() { this.count = 0; }
  /** @param {number|[number, number, number]} scale @param {T.Color} [colour] @returns {number} index */
  put(x, y, z, rot = 0, scale = 1, align = 1, colour) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rot, 0);
    if (typeof scale === 'number') dummy.scale.setScalar(scale); else dummy.scale.set(...scale);
    dummy.updateMatrix();
    return this.putMatrix(dummy.matrix, align, colour);
  }
  putMatrix(matrix, align = 1, colour) {
    if (this.count >= this.capacity) this.reserve(this.count + 1);
    const i = this.count++;
    this.align[i] = align;
    for (const m of this.meshes) { matrix.toArray(m.instanceMatrix.array, i * 16); if (colour) colour.toArray(this.colourOf(m).array, i * 3); }
    return i;
  }
  end() {
    for (const m of this.meshes) {
      m.count = this.count;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.geometry.attributes.aAlign.needsUpdate = true;
    }
  }
  dispose() { for (const m of this.meshes) { this.parent.remove(m); m.dispose(); } this.meshes = []; }
}

/** Single mesh with shadows that follow the change of form. */
export function mesh(geometry, material, { shadow = true } = {}) {
  const o = new T.Mesh(geometry, material);
  o.castShadow = o.receiveShadow = shadow;
  o.customDepthMaterial = alignDepth();
  return o;
}
