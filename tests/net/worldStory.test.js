// Whoever comes back into a world of somebody's own gets its state over the line, at any time of its story: nothing the story does may be taken for a foreign word.
import { expect, it } from 'vitest';
import { starWorld } from '../../src/sim/editor/star.js';
import { questsOf, resultOf } from '../../src/sim/systems/goals.js';
import { Sim } from '../../src/sim/sim.js';
import { optionsOf } from '../../src/net/options.js';
import { packState, readState } from '../../src/net/state.js';
import { Shelf } from '../../src/net/world.js';
import { Player } from '../../scripts/play/player.js';
import { attend, places, rock, town } from '../../scripts/play/story.js';

it('two people in "A star for everyone": every state from the first scene to the ending passes', () => {
  const { land, seed, words, speech, marks, offer } = new Shelf().add(starWorld({ name: 'Ein Stern für alle' }));
  const { options } = optionsOf({ seats: [{ seat: 0 }, { seat: 1 }], setup: { world: offer } }), sim = new Sim({ land, seed, options });
  const seen = new Set();
  let n = 0;
  const p = new Player(sim, { limit: 9000, onStep: () => {
    if (sim.tick % 211 && !resultOf(sim)) return;
    n++; for (const q of questsOf(sim, 0)) seen.add(q.id);
    expect(readState(packState(sim), { tick: sim.tick, land, seed, options, words, speech, marks }).hash()).toBe(sim.hash());
  } }), { star_place: star } = places(p);
  p.wait(200);
  while (!p.over) {
    const open = p.quests().map((q) => q.id);
    if (open.includes('q1')) p.bringTree();
    if (sim.tick > 920 && sim.tick < 1800) { const { x, z } = town(p, 'crumb'); attend(p, { x: x + 4000, z: z + 14_000 }); }
    if (open.includes('q2') || open.includes('goal')) p.hurl(rock(p, star, 20_000), star.x, star.z);
    p.wait(10);
  }
  expect(resultOf(sim)).toBe('won');
  expect([...seen]).toEqual(expect.arrayContaining(['q1', 'q2'])); expect(n).toBeGreaterThan(8);
});
