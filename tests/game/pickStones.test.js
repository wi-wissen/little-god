// Flat stones on each other are thin and wide: the one under the pointer is taken, whether with the mouse or with a finger.
import { expect, it } from 'vitest';
import { pickEntity } from '../../src/game/pick.js';
import { TRIFLES } from '../../src/sim/data/trifles.js';
import { Sim } from '../../src/sim/sim.js';

it('every stone of the tower can be taken by itself', () => {
  const sim = new Sim({ land: 'blossom', seed: 1, options: { story: 1 } }); for (let i = 0; i < 20; i++) sim.step();
  const radius = [1.35, 1.2, 1.06, 0.92];
  for (const slack of [0, 0.03]) for (const pitch of [0.35, 0.6, 0.9]) for (let i = 1; i <= 4; i++) {
    // from the south, down onto the middle of its front edge
    const e = [...sim.all('relic')].find((r) => r.relic === `stone${i}`), x = e.x / 1000, y = (e.y + TRIFLES.pile.high / 2) / 1000, z = e.z / 1000 + radius[i - 1] * 0.96, d = 26;
    const ray = { ox: x, oy: y + d * Math.sin(pitch), oz: z + d * Math.cos(pitch), dx: 0, dy: -Math.sin(pitch), dz: -Math.cos(pitch) };
    expect(pickEntity(ray, sim, { slack })?.entity.relic, `stone${i}, pitch ${pitch}, slack ${slack}`).toBe(`stone${i}`);
  }
});
