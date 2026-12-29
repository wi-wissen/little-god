import { describe, it, expect } from 'vitest';
import { VILLAGES, villagesMost } from '../../src/net/options.js';
import { layout } from '../../src/sim/lands/skirmish.js';

describe('villages between the gods', () => {
  for (const gods of [2, 3, 4]) it(`${gods} gods: the lobby offers as many as the island has room for`, () => {
    const all = layout(5, { size: 1, villages: VILLAGES, seats: Array.from({ length: gods }, () => ({})), rivals: Array.from({ length: gods - 1 }, () => ({})) });
    expect(all.gods).toBe(gods); expect(all.villages.length).toBe(villagesMost(gods));
  });
});
