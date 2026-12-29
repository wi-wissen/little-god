// The example that comes with the editor can be won in a good and in an evil way, by a player who only gives commands.
import { describe, expect, it } from 'vitest';
import { exampleWorld } from '../../../src/sim/editor/example.js';
import { check } from '../../../src/sim/editor/check.js';
import { readStory } from '../../../src/sim/editor/story.js';
import { packWorld, unpackWorld } from '../../../src/sim/editor/share.js';
import { questsOf } from '../../../src/sim/systems/goals.js';
import { Player } from '../../../scripts/play/player.js';
import { carry, carryRelic, places, rock } from '../../../scripts/play/story.js';
import { M, simOf } from './helper.js';

const state = exampleWorld({ name: 'Zwei Ufer' });
/** @returns {Player} at the end of the land */
function play(evil, from = state) {
  const p = new Player(simOf(from, { story: 1 }), { evil, limit: 9000 }), P = places(p);
  p.wait(200);
  while (!p.over) {
    const open = p.quests().map((q) => q.id);
    if (open.includes('q1')) carryRelic(p, 'drum', evil ? p.freeWall(p.buildings('altar')[0]) : P.dance_square);
    if (open.includes('q2')) {
      if (evil) carry(p, rock(p, P.drum_ford, 10 * M), { x: P.drum_ford.x + (p.log.length % 5 - 2) * M, z: P.drum_ford.z + 2 * M });
      else carry(p, p.things('rock', P.drum_ford.x, P.drum_ford.z, 10 * M)[0], { x: P.drum_ford.x - 24 * M, z: P.drum_ford.z + 14 * M });
    }
    p.wait(20);
  }
  return p;
}

describe('two banks', () => {
  it('has nothing wrong with it and can be shown in blocks from top to bottom', () => {
    expect(check(state.world, simOf(state))).toEqual([]);
    const { blocks } = readStory(state.world.story);
    expect(blocks.map((b) => b.node?.name)).toEqual(['intro', 'quest', 'quest', 'objective', 'event', 'outro']);
    expect(state.world.things.filter((t) => t.kind === 'tree').length).toBeGreaterThan(50);
  });
  it.each([[false, 'g'], [true, 'b']])('evil: %s', (evil, side) => {
    const p = play(evil), { sim } = p, no = sim.def.no;
    expect(sim.sys.goals.result).toBe('won');
    expect(p.done.filter(([, id]) => /^q/.test(id)).map(([, id, way]) => `${id} ${way}`)).toEqual([`q1 ${side}`, `q2 ${side}`]);
    expect(Math.sign(sim.gods[0].alignment)).toBe(evil ? -1 : 1);
    expect(p.says).toEqual(expect.arrayContaining([`l${no}.in1`, `l${no}.q1.ask`, `l${no}.q2.${side}`, `l${no}.out.${side}1`, `l${no}.out.${side}2`]));
    expect(p.says).not.toContain(`l${no}.out.${evil ? 'g' : 'b'}1`);
    expect(questsOf(sim).length).toBeGreaterThan(1);
    expect(p.rejects).toEqual({});
  });
  it('sent to a friend it is the same game', () => {
    const a = simOf(state, { story: 1 }), b = simOf(unpackWorld(packWorld(state)).state, { story: 1 });
    a.run(300); b.run(300);
    expect(b.hash()).toBe(a.hash());
  });
});
