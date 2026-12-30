import { describe, expect, it } from 'vitest';
import { PEOPLES as choices, cleanMine, cleanSetup, optionsOf } from '../../src/net/options.js';
import { RULES } from '../../src/net/protocol.js';
import { SEATS } from '../../src/sim/data/rival.js';
import { PEOPLES, readWorld, writeWorld } from '../../src/sim/editor/world.js';
import { startWorld } from '../../src/sim/editor/starts.js';
import { LAND_ORDER } from '../../src/sim/lands/index.js';
import { Sim } from '../../src/sim/sim.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { simOf } from './editor/helper.js';

const people = 'kambara';
const game = (options = {}) => new Sim({ land: 'skirmish', seed: 53, options });
const copy = (sim) => loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
const towns = (sim) => [...sim.all('town')].filter((t) => t.god >= 0);
const cast = (sim) => towns(sim).map((t) => t.people);

describe('Kambara outside the campaign', () => {
  it('keeps four seats and the old defaults, independent of the number of cultures', () => {
    expect(choices).toEqual(['lindra', 'fjell', 'seidin', 'ash', people]);
    expect(choices).toEqual(PEOPLES);
    expect([SEATS.most, RULES.seats]).toEqual([4, 4]);
    expect(LAND_ORDER).toEqual(['beach', 'cove', 'fjell', 'highfjell', 'blossom', 'lake', 'black', 'lindra']);
    expect(cast(copy(game()))).toEqual(['lindra', 'fjell']);
    expect(cleanMine({ people: 'unknown' }).people).toBe('lindra');
  });

  it('only changes appearance and keeps the AI, production, buildings and random sequence in step', () => {
    const start = (folk) => game({ people: folk, rivals: [{ people: folk, mind: 'splendid', skill: 2 }] });
    const a = start(people), b = start('ash');
    expect(cast(a)).toEqual([people, people]);
    expect(a.gods[1].rival).toMatchObject({ mind: 'splendid', skill: 2 });
    a.run(250); b.run(250);
    const snapshot = (sim) => ({
      stock: towns(sim).map((t) => t.stock),
      buildings: [...sim.all('building')].map(({ type, hp, x, z, site }) => [type, hp, x, z, site]),
      people: [...sim.all('person')].map(({ job, act, x, z, hp }) => [job, act, x, z, hp]),
    });
    expect(snapshot(a)).toEqual(snapshot(b));
    const again = copy(a);
    expect(cast(again)).toEqual([people, people]);
    a.run(30); again.run(30);
    expect(a.hash()).toBe(again.hash());
  });

  it('accepts human and computer Kambari in rooms and preserves map-defined seats', () => {
    const seats = [{ seat: 0, data: { people } }, { seat: 1, data: { people: 'fjell' } }];
    const setup = { computers: [{ people, mind: 'cunning' }, { people: 'ash' }, { people: 'lindra' }] };
    const { options } = optionsOf({ seats, setup, bots: 3 });
    const sim = game(options);
    expect(cast(sim)).toEqual([people, 'fjell', people, 'ash']);
    expect(sim.gods[2].rival.mind).toBe('cunning');
    expect(copy(sim).hash()).toBe(sim.hash());
    const world = { format: 1, size: 32, checksum: 'a'.repeat(64), seats: [[1, 'ash'], [1, people], [0, people, 'warlike', 2]] };
    expect(cleanSetup({ world }).world.seats.map((s) => s[1])).toEqual(['ash', people, people]);
    expect(optionsOf({ seats, setup: { world } }).cast.map((s) => s.people)).toEqual(['ash', people, people]);
  });

  it('round-trips an editor world and runs the same town in different landscapes', () => {
    const { world, grids } = startWorld('chance', { options: { people, rivals: [{ people: 'fjell', mind: 'warlike' }] } });
    for (const style of ['meadow', 'fjell', 'savanna']) {
      const loaded = readWorld(JSON.parse(JSON.stringify(writeWorld({ ...world, style }, grids))));
      expect(loaded.world.style).toBe(style);
      expect(cast(simOf(loaded))).toEqual([people, 'fjell']);
    }
  });
});
