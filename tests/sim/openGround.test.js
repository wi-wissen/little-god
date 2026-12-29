import { describe, expect, it } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { M } from '../../src/sim/fixed.js';
import { openGround } from '../../src/sim/lands/parts.js';
import { ACTS } from '../../src/sim/lands/cast.js';
import { addBuilding } from '../../src/sim/town.js';
import { edgeDist } from '../../src/sim/work/shape.js';

describe('what is laid out for the hand', () => {
  const s = new Sim({ land: 'highfjell', seed: 1, options: { story: 1 } }); s.step();
  const town = [...s.all('town')].find((t) => t.god === 0), { Pbread: p } = s.def.places, clear = (o) => [...s.all('building')].every((b) => edgeDist(b, o.x, o.z) >= 1500);
  it('lies where the land wants it, as long as nothing stands there', () => { const o = openGround(s, p.x, p.z); expect(Math.hypot(o.x - p.x, o.z - p.z)).toBeLessThan(6 * M); });
  it('lies beside a house that was built there meanwhile, and the bread is one whole', () => {
    addBuilding(s, town, 'villa', p.x + M, p.z, 0);
    const o = openGround(s, p.x, p.z); expect(clear(o)).toBe(true); expect(Math.hypot(o.x - p.x, o.z - p.z)).toBeLessThan(30 * M);
    town.stock.food = 5000; ACTS.loaf({ sim: s, def: s.def, towns: [town], state: {}, as: () => null, me: 0 }, [400, 'Pbread']);
    const loaf = [...s.all('pile')].find((e) => e.named === 'loaf'); expect(loaf).toMatchObject({ res: 'food', amount: 400 }); expect(clear(loaf)).toBe(true);
  });
});
