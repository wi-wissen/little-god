// The games for scripts/twins.mjs: who plays where. A clumsy hand grabs, throws, builds and works miracles; every command is written down.

import { M } from '../../src/sim/fixed.js';
import { Rng } from '../../src/sim/rng.js';
import { place } from '../../src/sim/editor/edit.js';
import { exampleWorld } from '../../src/sim/editor/example.js';
import { startWorld } from '../../src/sim/editor/starts.js';
import { writeWorld } from '../../src/sim/editor/world.js';
import { loadMachine } from '../../src/sim/scripting/machine.js';
import { townOf } from '../../src/sim/town.js';
import { begin } from './run.js';

/** Everything a script can keep and wait for: handlers, waiting functions, a choice, floats, big numbers, lists, chance, several gods. */
const STORY = `import random
import math
seen = {"stones": [], "sum": 0.1}
big = 3 ** 50

quest("q1", when=after("30s"), title=text("Holz", "Wood"), ask=line("mira", "Holz, bitte.", "Wood, please."),
      good=way(stock("home", "wood") >= 1500, give_tribute(500)), evil=way(fear("alder") >= 10, give_tribute(500)))
event("rain", night(), set_weather("rain", time="2m"), again="6m")
event("late", time() > 99999, win())

@on("start")
def talk():
    round_ = 0
    while True:
        round_ += 1
        wait(7 + random.random() * 9)
        say("mira", f"Runde {round_}", f"Round {round_}")
        have = [stock("home", "food", god=g) for g in range(2)]
        answer = choice(good=(lambda: stock("home", "food") > have[0] + 100, line("flaum", "Gib.", "Give.")),
                        evil=(lambda: flag("stones") > round_ * 3, line("russ", "Wirf.", "Throw.")), timeout="40s")
        set_flag("said_" + str(answer), round_)
        seen["sum"] = seen["sum"] * 1.7 % 11.3 + math.sqrt(round_) / 3
        set_flag("sum", seen["sum"] * 1000, god=1)

@on("impact", god="*")
def hit(e):
    global big
    big = big * 7 % (3 ** 60 + e.get("speed", 1))
    seen["stones"] = (seen["stones"] + [(e["x"], e["z"])])[-20:]
    set_flag("stones", flag("stones") + 1)
    wait_until(lambda: near("rock", "alder", 40) > 2, timeout="25s")
    if random.randint(1, 3) == 2:
        add_favour("alder", 3, god=random.choice([0, 1]))

@every("20s")
def beat():
    far_ = max([math.hypot(x - 256, z - 256) for x, z in seen["stones"]] + [0.5])
    give("home", "wood", 20 + round(far_) % 7, god=big % 2)
    if near("rock", (256, 256), 60) < 12:
        spawn("rock", (round(250 + 9 * random.random()), 256), 700)

@every("3m")
def raid():
    add_mana(400)
    add_mana(400, god=1)
    set_weather(random.choice(["rain", "storm", "clear"]), strength=60, time="1m")
`;
/** Two people and a computer on one island */
function table() {
  let { world, grids } = startWorld('island');
  for (const t of [{ kind: 'town', god: 1, x: 340 * M, z: 220 * M, name: 'east', people: 'fjell', size: 'medium', mind: 'cunning', skill: 1, seat: 1 }, { kind: 'town', god: 2, x: 170 * M, z: 190 * M, name: 'west', people: 'ash', size: 'medium', mind: 'warlike', skill: 2 }, { kind: 'town', god: -1, x: 250 * M, z: 180 * M, name: 'alder', size: 'small', people: 'seidin' }]) {
    const p = place(world, t);
    if (p.code) throw new Error(`${t.name}: ${p.code}`);
    world = p.world;
  }
  return writeWorld({ ...world, name: 'Drei Götter', story: STORY }, grids);
}

const TICKS = 18000;
/** @returns {Promise<any>} a game for run(): { doc, seed, options, log, ticks } */
export async function write(name) {
  await loadMachine();
  let doc;
  if (name === 'banks') { const { world, grids } = exampleWorld({ name: 'Zwei Ufer' }); doc = writeWorld(world, grids); } else if (name === 'table') doc = table(); else throw new Error(`Unknown game ${name}`);
  const seats = [{ kind: 'human', team: 0 }, { kind: 'human', team: 1 }, { kind: 'computer', team: 2, mind: 'warlike', skill: 2 }];
  const game = { name, doc: JSON.parse(JSON.stringify(doc)), seed: doc.seed, options: { story: 1, ...(name === 'table' ? { seats } : {}) }, log: /** @type {any[]} */ ([]), ticks: TICKS };
  const sim = await begin(game), rng = new Rng(99), pick = (l) => l[rng.int(l.length)], people = name === 'table' ? [0, 1] : [0];
  while (sim.tick < TICKS) {
    for (const god of people) {
      const t = townOf(sim, god), { hand } = sim.gods[god];
      const send = (type, o = {}) => { const cmd = { type, god, ...o }; if (sim.check(cmd)) return false; game.log.push([sim.tick, cmd]); sim.command(cmd); return true; };
      if (!t || (sim.tick + god * 3) % 6) continue;
      const x = t.x + rng.range(-45, 45) * M, z = t.z + rng.range(-45, 45) * M, y = Math.max(0, sim.terrain.heightAt(x, z));
      if (hand.holds) {
        // Mostly into the store, or nobody would be alive after half an hour
        const c = [...sim.all('building')].find((b) => b.town === t.id && b.type === 'centre'), wild = !c || rng.int(4) === 0;
        if (wild) send('release', { x, y: y + 6 * M, z, vx: rng.range(-900, 900), vy: rng.range(0, 900), vz: rng.range(-900, 900) });
        else { send('hand', { x: c.x, z: c.z + 8 * M }); send('release', { x: c.x, y: sim.terrain.heightAt(c.x, c.z + 8 * M) + 300, z: c.z + 8 * M, vx: 0, vy: 0, vz: 0 }); }
        continue;
      }
      const what = rng.int(12), e = pick(sim.near(x, z, 25 * M, pick(['tree', 'rock', 'pile', 'relic'])).concat([null]));
      if (what < 6 && e) { send('hand', { x: e.x, z: e.z }); send('grab', { target: e.id }); } else if (what < 8) send('build', { building: pick(['villa', 'field', 'well', 'temple']), x, z, rot: pick([0, 1024, 2048]) });
      else if (what === 8) send('creatureGo', { x, z }); else if (what === 9) send('prepare', { miracle: pick(['water', 'fire', 'heal']) });
      else if (what === 10) send('miracle', { x, y: y + 5 * M, z, vx: 0, vy: 0, vz: 0, mode: 'pour' }); else for (const g of [...sim.all('group')]) send('accept', { target: g.id });
    }
    sim.step();
  }
  return game;
}
