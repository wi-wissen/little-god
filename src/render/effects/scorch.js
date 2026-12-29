// Burnt ground: writes channel b of the ground mask of the terrain (512 × 512 points). Uploads are gathered, because every one sends the
// whole texture; the decoration on the ground is told more rarely still.

import { SIZE } from '../../sim/terrain.js';

const UPLOAD_S = 0.4, TELL_S = 4;

export function createScorch(ctx) {
  let dirty = false, untold = false, sinceUpload = 9, sinceTold = 9;
  /** fn(old value, share 1 in the middle … 0 at the edge) → new value */
  const paint = (x, z, r, fn) => {
    const m = ctx.world.groundMask;
    if (!m) return;
    const k = (m.size * 1000) / SIZE, i0 = Math.max(0, Math.floor((x - r) * k)), i1 = Math.min(m.size - 1, Math.ceil((x + r) * k)), j0 = Math.max(0, Math.floor((z - r) * k)), j1 = Math.min(m.size - 1, Math.ceil((z + r) * k));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot((i + 0.5) / k - x, (j + 0.5) / k - z) / r;
      if (d >= 1) continue;
      const o = (j * m.size + i) * 4 + 2, ragged = 1 - (((i * 73 + j * 151) % 17) / 17) * 0.35, v = Math.round(fn(m.data[o], Math.min(1, (1 - d) * 1.8) * ragged));
      if (v !== m.data[o]) { m.data[o] = v; dirty = untold = true; }
    }
  };
  return {
    burn(x, z, r, strength = 1) { paint(x, z, r, (old, k) => Math.max(old, 255 * strength * k)); },
    /** Rain lets the grass come back. */
    wash(x, z, r, amount) { paint(x, z, r, (old, k) => Math.max(0, old - amount * k)); },
    update(dt) {
      sinceUpload += dt; sinceTold += dt;
      const m = ctx.world.groundMask;
      if (!m) return;
      if (dirty && sinceUpload > UPLOAD_S) { if (m.texture) m.texture.needsUpdate = true; dirty = false; sinceUpload = 0; }
      if (untold && sinceTold > TELL_S) { m.touch?.(); untold = false; sinceTold = 0; }
    },
  };
}
