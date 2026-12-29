import { describe, expect, it } from 'vitest';
import { over, plate, PLATES, shell } from '../src/render/models/creature/hero/shell.js';

describe('the shell', () => {
  it('has five plates along the spine and four on each side, alike left and right', () => { expect(PLATES.length).toBe(13); expect(PLATES.filter(([x]) => x === 0).length).toBe(5); for (const [x, z, r] of PLATES) if (x) expect(PLATES.some((p) => p[0] === -x && p[1] === z && p[2] === r)).toBe(true); });
  it('counts from the middle of a plate to its border', () => { PLATES.forEach(([x, z], i) => { const m = plate(x, z); expect(m.i).toBe(i); expect(m.out).toBeLessThan(0.01); expect(m.edge).toBeGreaterThan(0.1); }); for (let a = 0; a < 6.28; a += 0.3) { const [x, z] = PLATES[2]; let last = 0; for (let r = 0.01; r < 0.5; r += 0.01) { const p = plate(x + Math.sin(a) * r, z + Math.cos(a) * r); if (p.i !== 2) break; expect(p.out).toBeGreaterThanOrEqual(last - 1e-9); last = p.out; } } });
  it('is a closed dome of real numbers whose rim rises towards the neck', () => { const flat = shell(12, 0), bent = shell(12, 0.3); for (const v of bent.p) expect(Number.isFinite(v)).toBe(true); expect(bent.index.length % 3).toBe(0); expect(Math.max(...bent.index)).toBeLessThan(bent.p.length / 3); let up = 0; for (let i = 0; i < flat.p.length; i += 3) { expect(bent.p[i + 1]).toBeGreaterThanOrEqual(flat.p[i + 1] - 1e-9); if (flat.p[i + 2] > 1) up = Math.max(up, bent.p[i + 1] - flat.p[i + 1]); } expect(up).toBeGreaterThan(0.2); });
  it('the top of the plan is the top of the dome', () => { expect(over(0, 0)[1]).toBeGreaterThan(1); expect(over(0, 0.9)[1]).toBeLessThan(over(0, 0.4)[1]); });
});
