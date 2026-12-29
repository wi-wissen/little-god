import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let store, name, coarse;
beforeEach(() => {
  vi.resetModules(); store = new Map(); name = 'ANGLE (Some Card)'; coarse = false;
  vi.stubGlobal('localStorage', { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) });
  vi.stubGlobal('matchMedia', () => ({ matches: coarse }));
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ getExtension: (n) => (n.includes('debug') ? { UNMASKED_RENDERER_WEBGL: 1 } : null), getParameter: () => name }) }) });
});
afterEach(() => vi.unstubAllGlobals());
const load = () => import('../../src/render/quality.js'), none = new URLSearchParams('');

describe('level of graphics', () => {
  it('begins in the middle, low on phones and without a graphics card', async () => {
    let q = await load(); expect(q.pickQuality(none)).toMatchObject({ tier: 'medium', auto: true, fixed: false });
    coarse = true; expect(q.pickQuality(none).tier).toBe('low'); coarse = false;
    vi.resetModules(); name = 'Google SwiftShader'; q = await load(); expect(q.pickQuality(none).tier).toBe('low');
  });
  it('the player and the address go first', async () => {
    const q = await load(); q.storeTier('high'); expect(q.pickQuality(none)).toMatchObject({ tier: 'high', auto: false, fixed: false });
    expect(q.pickQuality(new URLSearchParams('quality=low'))).toMatchObject({ tier: 'low', auto: false, fixed: true });
  });
  it('remembers that this machine was too slow, but not for another graphics card', async () => {
    let q = await load(); expect(q.storeSlow()).toBe(true); expect(q.pickQuality(none).tier).toBe('low');
    vi.resetModules(); name = 'ANGLE (New Card)'; q = await load(); expect(q.pickQuality(none).tier).toBe('medium');
  });
  it('knows for which level the page was made', async () => { const q = await load(); expect(q.loadedTier()).toBe(''); q.pickQuality(none); q.storeTier('low'); q.pickQuality(none); expect(q.loadedTier()).toBe('medium'); });
});
