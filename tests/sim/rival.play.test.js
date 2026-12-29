// Computer gods play whole games against each other: every game ends, both sides build, and few commands are refused. Takes a minute or two.
// Who wins how often needs many games and is measured apart: npm run balance -- --games 60
import { describe, expect, it } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { lastGod } from '../../src/sim/systems/rival.js';

describe('computer against computer', () => {
  it.each([[1, ['splendid', 'warlike']], [2, ['warlike', 'cunning']], [3, ['cunning', 'splendid', 'warlike']]])('seed %i, %j: somebody wins within 90 minutes', (seed, minds) => {
    const sim = new Sim({ land: 'skirmish', seed, options: { size: 1, villages: 2, resources: 'normal', self: { mind: minds[0], skill: 1 }, rivals: minds.slice(1).map((mind) => ({ mind, skill: 1 })) } });
    let built = 0, refused = 0;
    while (sim.tick < 90 * 600 && lastGod(sim) < 0) { sim.step(); for (const e of sim.events) { if (e.type === 'reject') refused++; if (e.type === 'built') built++; } }
    expect(lastGod(sim)).toBeGreaterThanOrEqual(0);
    expect(sim.tick / 600).toBeGreaterThan(15);
    expect(built).toBeGreaterThan(15);
    expect(refused).toBeLessThan(built);
  }, 900000);
});
