// Mark of the disciples: a small gem in the colour of their work above the head, one draw call. Stays readable from afar, where their
// sign on the ground (views/trades.js) has gone; so trades whose colours look alike without red or green have gems of another form.

import * as T from 'three';
import { JOB_SASH, SASH } from './folkMaterial.js';

const COLOURS = SASH.map((c) => new T.Color(c)), REACH = 130;

/** Width and height of the gem by the number of the sash: forester and refiner a needle, miner and builder a flat stone */
export const CUT = SASH.map(() => [1, 1]);
for (const job of ['forester', 'refiner']) CUT[JOB_SASH[job]] = [0.62, 1.5];
for (const job of ['miner', 'builder']) CUT[JOB_SASH[job]] = [1.45, 0.62];

export function createBadges(parent) {
  const geometry = new T.OctahedronGeometry(0.1).scale(1, 1.45, 1), material = new T.MeshStandardMaterial({ roughness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.18, flatShading: true });
  let mesh = null, capacity = 0, count = 0, turn = 0;
  function reserve(n) {
    if (n <= capacity) return;
    const old = mesh;
    capacity = Math.max(n, capacity * 2, 32);
    mesh = new T.InstancedMesh(geometry, material, capacity);
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false; mesh.visible = false;
    if (old) { mesh.instanceMatrix.array.set(old.instanceMatrix.array); mesh.instanceColor.array.set(old.instanceColor.array); parent.remove(old); old.dispose(); }
    parent.add(mesh);
  }
  reserve(32);
  return {
    get count() { return count; },
    begin() { count = 0; },
    /** sash: number of the colour; k: 0 … 1, so that they do not move together */
    add(x, y, z, sash, k, eye) {
      const d = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
      if (d > REACH) return;
      reserve(count + 1);
      const s = Math.min(3.2, Math.max(1, d / 28)), [wide, tall] = CUT[sash], a = turn + k * 6.28, sn = Math.sin(a) * s * wide, cs = Math.cos(a) * s * wide, m = mesh.instanceMatrix.array, o = count * 16;
      m[o] = cs; m[o + 1] = 0; m[o + 2] = -sn; m[o + 3] = 0; m[o + 4] = 0; m[o + 5] = s * tall; m[o + 6] = 0; m[o + 7] = 0; m[o + 8] = sn; m[o + 9] = 0; m[o + 10] = cs; m[o + 11] = 0;
      m[o + 12] = x; m[o + 13] = y + 0.14 * s + 0.04 * Math.sin(a * 2); m[o + 14] = z; m[o + 15] = 1;
      COLOURS[sash].toArray(mesh.instanceColor.array, count * 3);
      count++;
    },
    end(time) {
      turn = time * 1.4;
      mesh.count = count; mesh.visible = count > 0;
      if (count) for (const a of [mesh.instanceMatrix, mesh.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, count * a.itemSize); a.needsUpdate = true; }
    },
    dispose() { parent.remove(mesh); mesh.dispose(); geometry.dispose(); material.dispose(); },
  };
}
