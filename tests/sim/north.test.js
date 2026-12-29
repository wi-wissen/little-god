// The campaign, land after land. Each land has tests of its own: land1.test.js to land6.test.js.
import { describe, expect, it } from 'vitest';
import { LAND_ORDER, LANDS } from '../../src/sim/lands/index.js';

describe('order of the lands', () => {
  it('goes from the beach to the silent lake', () => {
    expect(LAND_ORDER.slice(0, 6)).toEqual(['beach', 'cove', 'fjell', 'highfjell', 'blossom', 'lake']);
    for (const [i, id] of LAND_ORDER.entries()) expect([LANDS[id].id, LANDS[id].no]).toEqual([id, i + 1]);
  });
});
