import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as T from 'three';
import { createCreature } from '../src/render/models/creature/index.js';
import { provide } from '../src/render/models/creature/hero/index.js';
import { blossoms, blossomShape } from '../src/render/models/creature/hero/jewel.js';

provide('lion', readFileSync(new URL('../public/creatures/lion.bin', import.meta.url)));
const lion = (g = 1) => { const c = createCreature('lion', { quality: 'high' }); c.setGrowth(g); c.setAlignment(1); c.play('idle'); for (let i = 0; i < 60; i++) c.update(0.05); return c; };
const part = (c, name) => c.object.getObjectByName(name), at = (mesh, i) => { const m = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(); mesh.getMatrixAt(i, m); m.decompose(p, q, s); return { p, s: Math.hypot(...m.elements.slice(0, 3)) }; /* decompose says 1 for size 0 */ };

describe('water in the fur', () => {
  it('drips only when wet, from the hair down to the ground, and stops when dry', () => {
    const c = lion(); c.update(0.05); expect(part(c, 'drops').visible).toBe(false);
    c.setWet(1); let fell = 0, seen = 0, last = []; for (let i = 0; i < 200; i++) { c.update(0.05); const d = part(c, 'drops'); expect(d.visible).toBe(true); for (let k = 0; k < d.count; k++) { const { p, s } = at(d, k); if (s < 1e-6) { last[k] = null; continue; } seen++; expect(Number.isFinite(p.x + p.y + p.z)).toBe(true); expect(p.y).toBeGreaterThan(-0.05); expect(p.y).toBeLessThan(c.height * 1.1); if (last[k] != null && p.y < last[k] - 0.05) fell++; last[k] = p.y; } }
    expect(seen).toBeGreaterThan(200); expect(fell).toBeGreaterThan(50); c.setWet(0); c.update(0.05); expect(part(c, 'drops').visible).toBe(false); c.dispose();
  });
});

describe('blossoms', () => {
  it('one blossom is whole and faces ahead', () => { const g = blossomShape(); expect(g.index.count % 3).toBe(0); expect(Math.max(...g.index.array)).toBeLessThan(g.attributes.position.count); g.computeBoundingBox(); expect(g.boundingBox.max.y).toBeCloseTo(0.5, 1); });
  it('grow with him, stay at the ear and fall off when he turns wicked', () => {
    const size = [0, 0.45, 1].map((g) => { const c = lion(g), b = part(c, 'blossoms'), { p, s } = at(b, 0); expect(b.visible).toBe(true); expect(p.length()).toBeLessThan(0.45 * c.height); c.dispose(); return s; });
    expect(size[1]).toBeGreaterThan(size[0]); expect(size[2]).toBeGreaterThan(size[1]);
    const c = lion(1); c.setAlignment(0.75); const half = at(part(c, 'blossoms'), 0).s; expect(half).toBeLessThan(size[2]); expect(half).toBeGreaterThan(0.01); c.setAlignment(0); expect(part(c, 'blossoms').visible).toBe(false); c.dispose();
  });
  it('takes other colours and places for other animals', () => { const bones = { neck: new T.Bone() }, rig = { rest: { neck: new T.Vector3(), chest: new T.Vector3(0, -1, 0) } }, b = blossoms({ bones, rig }, { bone: 'neck', places: [{ at: 'chest', off: [0, 0, 1], look: [0, 0, 1], size: 1 }], size: () => 2, colours: ['#fff', '#fff', '#fff'] }); b.grow(1); const { p, s } = at(bones.neck.children[0], 0); expect(s).toBeCloseTo(2); expect(p.z).toBeCloseTo(1); expect(p.y).toBeCloseTo(-1); });
});

describe('face', () => {
  it('knows how far the file holds the mouth open, so that both lips follow a smile', () => { for (const g of [0, 0.45, 1]) { const c = lion(g), s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; part(c, 'skin').material.onBeforeCompile(s); const j = s.uniforms.uJaw.value; expect(j.z ** 2 + j.w ** 2).toBeCloseTo(1); expect(j.w).toBeLessThan(-0.3); expect(j.w).toBeGreaterThan(-0.5); expect(j.x).toBeGreaterThan(0.3 * c.height); c.dispose(); } });
  it('blinks', () => { const c = lion(), lids = part(c, 'lids').geometry.attributes.position, seen = new Set(); for (let i = 0; i < 160; i++) { c.update(0.05); seen.add(lids.array.reduce((s, v) => s + v, 0).toFixed(3)); } expect(seen.size).toBeGreaterThan(3); c.dispose(); });
});

describe('sitting', () => {
  it('has all four paws on the ground at every age', () => {
    for (const g of [0, 0.45, 1]) { const c = lion(g), bone = (n) => { c.object.updateMatrixWorld(true); return part(c, 'skin').skeleton.bones.find((b) => b.name === n).getWorldPosition(new T.Vector3()).y / c.height; }; for (let i = 0; i < 60; i++) c.update(0.05); c.play('sit'); for (let i = 0; i < 60; i++) c.update(0.05); for (const n of ['fingL', 'fingR', 'toeL', 'toeR']) { expect(bone(n), `${n} at ${g}`).toBeLessThan(0.1); expect(bone(n)).toBeGreaterThan(0); } expect(bone('hips')).toBeLessThan(0.35); c.dispose(); }
  });
});

describe('place of the files', () => {
  it('follows the root the page names, as the game also lives one folder deeper', async () => {
    const base = async () => { vi.resetModules(); return (await import('../src/render/models/creature/hero/file.js')).files.base; };
    expect(await base()).toBe('./creatures/'); vi.stubGlobal('document', { documentElement: { dataset: { root: '../' } } }); try { expect(await base()).toBe('../creatures/'); } finally { vi.unstubAllGlobals(); }
  });
});

describe('the cow learns to stand', () => {
  it('has the front hooves on the ground or is up, never between for long', () => {
    provide('cow', readFileSync(new URL('../public/creatures/cow.bin', import.meta.url)));
    for (const g of [0.5, 0.55, 0.6, 0.67, 0.75]) { const c = createCreature('cow', { quality: 'high' }); c.setGrowth(g); c.play('idle'); let between = 0; for (let i = 0; i < 640; i++) { c.update(0.05); const { P } = c.rig(), up = (P.fingL.y + P.fingR.y - P.toeL.y - P.toeR.y) / 2 / c.height; if (up > 0.012 && up < 0.3) between++; } expect(between / 640, `${g}`).toBeLessThan(0.12); c.dispose(); }
  });
});
