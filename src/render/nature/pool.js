// Instances whose end can be rewritten alone: resting things first (rare), moving things behind them (every frame).

import * as T from 'three';
import { Instances } from '../kit/index.js';
import { natureDepth } from './material.js';

// Drawn into the shadow map only
function hide() { this.shown = this.count; this.count = 0; }
function show() { this.count = this.shown; }

export class Pool extends Instances {
  /** @param {{ capacity?: number, shadow?: boolean, only?: boolean }} [o] only: nothing but the shadow */
  constructor(parent, model, o = {}) {
    super(parent, model, o);
    this.only = !!o.only;
    for (const m of this.meshes) this.dress(m);
  }

  reserve(n) {
    if (n <= this.capacity) return;
    super.reserve(n);
    // Two forms of a tree change softly: share of the pixels that are left out, see NATURE_SWAP in material.js
    if (this.model.parts.some(({ material }) => material.defines?.NATURE_SWAP)) {
      const old = this.swap, a = new T.InstancedBufferAttribute((this.swap = new Float32Array(this.capacity)), 1);
      if (old) this.swap.set(old);
      a.setUsage(T.DynamicDrawUsage);
      for (const m of this.meshes) m.geometry.setAttribute('aSwap', a);
    }
    for (const m of this.meshes) this.dress(m);
  }
  dress(m) {
    m.customDepthMaterial = natureDepth(m.material); m.receiveShadow = true;
    if (this.only) { m.onBeforeRender = hide; m.onAfterRender = show; }
  }

  putMatrix(matrix, align, colour, swap = 0) { const i = super.putMatrix(matrix, align, colour); if (this.swap) this.swap[i] = swap; return i; }

  /** Everything written so far rests until the next begin(). */
  rest() { this.resting = this.count; this.end(); for (const a of this.buffers()) a.clearUpdateRanges(); this.full = true; }

  /** Start of the moving part. */
  beginMoving() { this.count = this.resting ?? 0; }

  /** Raise or lower one resting instance without writing the others again. */
  lift(i, dy) {
    for (const { instanceMatrix: a } of this.meshes) {
      a.array[i * 16 + 13] += dy;
      if (!this.lifted) this.lifted = [i, i]; else { this.lifted[0] = Math.min(this.lifted[0], i); this.lifted[1] = Math.max(this.lifted[1], i); }
    }
  }
  /** Upload what lift() changed. */
  endLift() {
    if (!this.lifted) return;
    const [a, b] = this.lifted;
    this.lifted = null;
    for (const { instanceMatrix: m } of this.meshes) { if (!this.full) m.addUpdateRange(a * 16, (b - a + 1) * 16); m.needsUpdate = true; }
  }

  /** Upload only the moving part. */
  endMoving() {
    const from = this.resting ?? 0, n = this.count - from;
    for (const m of this.meshes) m.count = this.count;
    if (n) for (const a of this.buffers()) {
      if (this.full || a.updateRanges.length > 4) a.clearUpdateRanges(); // everything is on its way already, or nothing was drawn for a while
      else a.addUpdateRange(from * a.itemSize, n * a.itemSize);
      a.needsUpdate = true;
    }
    this.full = false;
  }

  buffers() { return this.meshes.flatMap((m) => [m.instanceMatrix, m.geometry.attributes.aAlign, ...(this.swap ? [m.geometry.attributes.aSwap] : []), ...(m.instanceColor ? [m.instanceColor] : [])]); }
}

/**
 * Instances in blocks that can be replaced one by one: a block belongs to a piece of land and only its part is uploaded.
 * Gaps are drawn with size 0 until something fits in.
 */
export class BlockPool extends Pool {
  constructor(parent, model, o) { super(parent, model, o); this.gaps = []; this.used = 0; this.clear(); }

  /** Forget everything. */
  clear() { this.gaps.length = 0; this.used = 0; this.count = 0; for (const m of this.meshes) m.count = 0; }

  /** First gap of at least n places, or the end. */
  take(n) {
    this.used += n;
    const g = this.gaps.findIndex(([, len]) => len >= n);
    if (g >= 0) { const gap = this.gaps[g], start = gap[0]; gap[0] += n; gap[1] -= n; if (!gap[1]) this.gaps.splice(g, 1); return start; }
    const start = this.count;
    if (start + n > this.capacity) this.reserve(start + n);
    this.count = start + n;
    return start;
  }

  release(start, n) {
    if (!n) return;
    this.used -= n;
    let g = this.gaps.findIndex(([s]) => s > start);
    if (g < 0) g = this.gaps.length;
    this.gaps.splice(g, 0, [start, n]);
    const join = (i) => { const a = this.gaps[i], b = this.gaps[i + 1]; if (a && b && a[0] + a[1] === b[0]) { a[1] += b[1]; this.gaps.splice(i + 1, 1); } };
    join(g); join(g - 1);
    const last = this.gaps[this.gaps.length - 1];
    if (last && last[0] + last[1] === this.count) { this.gaps.pop(); this.count = last[0]; }
    // Size 0 for what is still drawn
    const to = Math.min(start + n, this.count);
    if (to <= start) { for (const m of this.meshes) m.count = this.count; return; }
    for (const m of this.meshes) for (let i = start; i < to; i++) { m.instanceMatrix.array.fill(0, i * 16, i * 16 + 15); m.instanceMatrix.array[i * 16 + 15] = 1; }
    this.upload(start, to - start);
  }

  /** Replace a block. fill() puts exactly n instances. @param {{ start: number, len: number }|null} old @returns the new block */
  replace(old, n, fill) {
    let start = old?.start ?? 0;
    if (old && n <= old.len) this.release(start + n, old.len - n);
    else { if (old) this.release(old.start, old.len); start = n ? this.take(n) : 0; }
    if (n) { const top = this.count; this.count = start; fill(this); this.count = top; this.upload(start, n); }
    return { start, len: n };
  }

  /** Move a block to the first gap that is large enough. */
  shift(from, len) {
    const to = this.take(len);
    for (const a of this.buffers()) a.array.copyWithin(to * a.itemSize, from * a.itemSize, (from + len) * a.itemSize);
    this.upload(to, len);
    this.release(from, len);
    return { start: to, len };
  }

  /** No gap is large enough for a whole block: push the one behind the first gap down to its start. @param {{ start: number, len: number }} block @returns the new block */
  slide({ start: from, len }) {
    const [to, size] = this.gaps.shift();
    for (const a of this.buffers()) a.array.copyWithin(to * a.itemSize, from * a.itemSize, (from + len) * a.itemSize);
    this.upload(to, len);
    this.used += size; // release takes it off again
    this.release(to + len, size);
    return { start: to, len };
  }
  /** Is this the block behind the first gap? */
  behind({ start, len }) { const g = this.gaps[0]; return len > 0 && !!g && g[0] + g[1] === start; }

  /** Could the block move to a gap in front of it? */
  fits({ start, len }) { return len > 0 && this.gaps.some(([s, l]) => s < start && l >= len); }

  upload(from, n) {
    for (const m of this.meshes) m.count = this.count;
    for (const a of this.buffers()) {
      if (a.updateRanges.length > 300) { a.clearUpdateRanges(); a.addUpdateRange(0, a.array.length); } // not drawn for a while
      else a.addUpdateRange(from * a.itemSize, n * a.itemSize);
      a.needsUpdate = true;
    }
  }
}
