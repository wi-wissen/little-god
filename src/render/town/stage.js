// Small things of a view, written anew every frame: delivered models go into the common batches of the scene, placeholders into
// pools of their own.

import * as T from 'three';
import { BatchPool, batchable, batchesOf } from './batch.js';
import { depthOf, withState } from './material.js';
import { TownPool } from './pool.js';

const facts = new WeakMap(), v = new T.Vector3();
/** Box around the good form of a model */
export function boxOf(model) {
  let b = facts.get(model);
  if (!b) { b = new T.Box3(); for (const { geometry: { attributes: { position: p } } } of model.parts) for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i)); facts.set(model, b); }
  return b;
}

export function createStage(ctx, root) {
  const batches = batchesOf(ctx.scene), pools = new Map();
  return {
    pools,
    /** @param {string} key @param {() => any} make returns the model, null while it is still being made, or throws @param {{ shadow?: boolean }} [o] @returns {any} null: nobody can draw this thing (yet) */
    pool(key, make, { shadow = true } = {}) {
      if (!pools.has(key)) {
        let p = null;
        try {
          const model = make();
          if (!model) return null;
          if (batchable(model)) p = new BatchPool(batches, model, { capacity: 4, shadow });
          else { for (const { material: m } of model.parts) if (m.isMeshStandardMaterial) withState(m); p = new TownPool(root, model, { extra: { aState: 2 }, depth: depthOf, capacity: 4, shadow }); }
        } catch { /* unknown thing */ }
        pools.set(key, p);
      }
      return pools.get(key);
    },
    begin() { for (const p of pools.values()) p?.begin(); },
    /** limit: height up to which it stands, 0 all of it; hurt: 0 … 1 */
    put(p, matrix, align, limit = 0, hurt = 0, colour = undefined) { if (!p) return; const i = p.putMatrix(matrix, align, colour); p.data.aState[i * 2] = limit; p.data.aState[i * 2 + 1] = hurt; },
    flush() { for (const p of pools.values()) if (p && (p.count || p.shown)) { p.flush(); p.shown = p.count; } },
    dispose() { for (const p of pools.values()) p?.dispose(); pools.clear(); batches.dispose(); },
  };
}
