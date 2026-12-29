// A game that is saved in the middle of a conversation goes on as if nothing had happened: worlds of the editor, and our own lands.
import { describe, expect, it } from 'vitest';
import { packWorld, unpackWorld } from '../../../src/sim/editor/share.js';
import { startWorld } from '../../../src/sim/editor/starts.js';
import { loadGame, saveGame } from '../../../src/sim/serialize.js';
import { Sim } from '../../../src/sim/sim.js';
import { simOf } from './helper.js';

const STORY = `import random
rounds = 0
@on("start")
def talk():
    global rounds
    wait("3s")
    say("mira", "Hunger.", "Hungry.")
    while rounds < 4:
        rounds += 1
        have = stock("home", "food")
        answer = choice(good=(lambda: stock("home", "food") > have + 50, line("flaum", "Gib.", "Give.")), evil=(lambda: fear("home") > 90, line("russ", "Nein.", "No.")), timeout="9s")
        set_flag("said_" + str(answer), rounds)
        wait(2 + random.random() * 3)
        say("mira", f"Danke {rounds}", f"Thanks {rounds}")

@on("say", god="*")
def heard(e):
    wait("1s")
    set_flag("heard", flag("heard") + 1)

@every("4s")
def beat():
    if rounds % 2:
        give("home", "food", 30 + random.randint(0, 40))
    wait_until(lambda: time() % 7 == 0, timeout="3s")
    add_mana(1)
`;
const through = (sim) => loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
/** Run on alone, and from a save taken at each of these ticks; `look` tells what state the save caught */
function compare(make, end, step, look = () => '') {
  const sim = make(), copies = [], states = new Set();
  while (sim.tick < end) {
    sim.step();
    for (const c of copies) { c.step(); if (sim.tick % 10 === 0) expect(c.hash()).toBe(sim.hash()); }
    if (sim.tick % step !== 0) continue;
    states.add(look(sim));
    const c = through(sim);
    expect(c.hash(), `tick ${sim.tick}`).toBe(sim.hash());
    copies.push(c);
    // A save of a save, as often as one likes
    if (copies.length > 4) copies.splice(0, 1);
    copies[0] = through(copies[0]);
  }
  return { sim, states };
}

describe('saved in the middle', () => {
  it('a world of the editor with @on, @every, wait and choice, also when it came as a file', () => {
    const start = startWorld('island'), state = unpackWorld(packWorld({ ...start, world: { ...start.world, story: STORY } })).state;
    const waits = (sim) => [...sim.cache.script.vm.tasks.values()].map((t) => (t.wait.good ? 'choice' : t.wait.cond ? 'until' : 'wait')).sort().join(' ');
    const { sim, states } = compare(() => simOf(state, { story: 1 }), 700, 7, waits);
    const seen = [...states].join(' ');
    for (const w of ['choice', 'until', 'wait']) expect(seen).toContain(w);
    expect(sim.sys.script.errors).toEqual([]);
    expect(Object.keys(sim.gods[0].flags).sort()).toEqual(['heard', 'said_None', 'said_good']);
  });
  it.each(['beach', 'lindra'])('%s: opening scene and the first quests', (land) => { compare(() => new Sim({ land, seed: 1, options: { story: 1 } }), 1000, 90); });
});
