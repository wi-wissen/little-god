import { describe, expect, it } from 'vitest';
import { MeshBasicMaterial } from 'three';
import { release, watch } from '../../src/render/tether.js';

describe('what a renderer hangs on shared materials', () => {
  it('is taken off when the world goes, also for a second world, and what was there before stays', () => {
    const shared = new MeshBasicMaterial(), own = () => {}, gone = new MeshBasicMaterial(); shared.addEventListener('dispose', own);
    for (let k = 0; k < 2; k++) {
      watch(); const fn = () => {}, off = () => gone.removeEventListener('dispose', off);
      shared.addEventListener('dispose', fn); gone.addEventListener('dispose', off); gone.dispose();
      expect(shared.hasEventListener('dispose', fn)).toBe(true);
      expect(release()).toBe(1);
      expect(shared.hasEventListener('dispose', fn)).toBe(false); expect(shared.hasEventListener('dispose', own)).toBe(true);
    }
  });
  it('does not grow with things that come and go', () => {
    watch(); for (let i = 0; i < 9000; i++) { const m = new MeshBasicMaterial(), fn = () => m.removeEventListener('dispose', fn); m.addEventListener('dispose', fn); m.dispose(); }
    expect(release()).toBe(0);
  });
});
