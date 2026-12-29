// What do scripts cost in the largest land? Plays the record of land 8 again (scripts/same.mjs), with functions added to its mission.py, and
// measures the system of the scripts and the engine of the goals tick by tick. Peaks are told apart: collecting garbage, another program on the
// machine that took the processor away (seen only when the system says so, not when a virtual machine stands still), or our own code, which is
// then slow in every round at the same tick: the least of all rounds is the honest number.
//   node scripts/script-cost.mjs <folder of the record> [rounds=3] [ticks=48000] [busy]     busy: a script that uses up its budget in every tick

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PerformanceObserver } from 'node:perf_hooks';
import { LANDS } from '../src/sim/lands/index.js';
import { buildLand } from '../src/sim/scripting/land.js';
import { loadMachine } from '../src/sim/scripting/machine.js';
import { sourceOf } from '../src/sim/scripting/sources.js';
import { Sim } from '../src/sim/sim.js';
import { SYSTEMS } from '../src/sim/systems/index.js';

const FUNCTIONS = `
import random
import math
counts = {"stones": 0, "houses": 0}
places = [(200, 260), (256, 256), (300, 220), (330, 300)]

@on("start")
def guide():
    while True:
        wait("20s")
        food = stock("home", "food")
        answer = choice(good=(lambda: stock("home", "food") > food + 500, line("flaum", "Gib.", "Give.")), evil=(lambda: fear("home") >= 40, line("russ", "Droh.", "Threaten.")), timeout="2m")
        set_flag("answer", {"good": 1, "evil": 2}.get(answer, 0))

@on("impact", god="*")
def stone(e):
    counts["stones"] += 1
    if math.hypot(e["x"] - 256, e["z"] - 256) < 60:
        set_flag("close", flag("close") + 1)

@on("built", god="*")
def house(e):
    counts["houses"] += 1
    if wait_until(lambda: mood("home") >= 60, timeout="1m"):
        set_flag("glad", counts["houses"])

@every("2s")
def look():
    best, most = None, -1
    for p in places:
        n = near("tree", p, 20) + 3 * near("rock", p, 20)
        if n > most:
            best, most = p, n
    set_flag("most", most)

@every("5s")
def sums():
    t = town("home")
    if t:
        score = sum(sorted([t.food, t.wood, t.ore, t.mood * 100])[1:3]) // 2
        set_flag("score", score)
        numbers = [i * i % 17 for i in range(40)]
        set_flag("odd", len([n for n in numbers if n % 2]))

@every("30s")
def sky():
    if night() and weather() == "clear" and random.randint(1, 4) == 1:
        set_flag("wish", 1)
`;
const BUSY = '\n@on("start")\ndef busy():\n    x = {}\n    i = 0\n    while True:\n        i += 1\n        x[i % 50] = str(i) + "a"\n';

const args = process.argv.slice(2), opt = (k, d) => Number(args.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1) ?? d), rounds = opt('rounds', 3), most = opt('ticks', 48000), busy = args.includes('busy');
const r = JSON.parse(readFileSync(join(args[0], 'land8.json'), 'utf8')), copy = (v) => JSON.parse(JSON.stringify(v));
await loadMachine();
const { spec } = LANDS.lindra.script, part = (p) => sourceOf('lindra', p);
LANDS.lindra = buildLand({ ...spec, world: part('world'), mission: part('mission') + FUNCTIONS + (busy ? BUSY : '') });

/** Collections of garbage as [from, to] */
const gone = /** @type {number[][]} */ ([]);
new PerformanceObserver((l) => { for (const e of l.getEntries()) gone.push([e.startTime, e.startTime + e.duration]); }).observe({ entryTypes: ['gc'] });
const switches = () => process.resourceUsage().involuntaryContextSwitches;
const parts = ['script', 'goals'], all = [];
for (let n = 0; n < rounds; n++) {
  const sim = new Sim({ land: 'lindra', seed: r.seed, options: copy(r.options) }), end = Math.min(most, r.ticks), times = Object.fromEntries(parts.map((p) => [p, []])), was = {}, seen = {};
  // Measured from outside, so nothing is added to the simulation
  for (const p of parts) { const s = SYSTEMS.find((o) => o.id === p); was[p] = s.tick; s.tick = (w) => { const c = switches(), t = performance.now(); was[p].call(s, w); const e = performance.now(); times[p].push([t, e, switches() > c]); }; }
  let i = 0;
  while (sim.tick < end) { while (i < r.log.length && r.log[i][0] === sim.tick) sim.command(copy(r.log[i++][1])); sim.step(); if (sim.tick % 500 === 0) await new Promise((f) => setImmediate(f)); }
  await new Promise((f) => setTimeout(f, 50));
  for (const p of parts) SYSTEMS.find((o) => o.id === p).tick = was[p];
  for (const p of parts) {
    let g = 0;
    const list = times[p].map(([a, b, away], k) => { while (g < gone.length && gone[g][1] < a) g++; return { tick: k + 1, ms: b - a, why: gone[g] && gone[g][0] < b && gone[g][1] > a ? 'garbage' : away ? 'other program' : 'own' }; });
    seen[p] = list;
    const ms = list.map((l) => l.ms).sort((a, b) => a - b), at = (q) => ms[Math.min(ms.length - 1, Math.trunc(ms.length * q))].toFixed(3), peaks = list.filter((l) => l.ms > 0.3), by = (w) => peaks.filter((l) => l.why === w).length;
    console.log(`round ${n + 1} ${p.padEnd(6)} mean ${(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(4)} ms, median ${at(0.5)}, 99 % ${at(0.99)}, 99.9 % ${at(0.999)}, most ${at(1)}; over 0.3 ms: ${peaks.length} of ${ms.length} (garbage ${by('garbage')}, other program ${by('other program')}, own ${by('own')})`);
  }
  all.push(seen);
  if (!n) console.log(`${sim.tick} ticks, ${sim.entities.size} things, ${sim.count('person')} people, errors ${sim.sys.script.errors.length}, flags ${JSON.stringify(sim.gods[0].flags)}`);
}
// The least of all rounds is what a tick costs by itself
for (const p of parts) {
  const least = all[0][p].map((l, k) => ({ tick: l.tick, ms: Math.min(...all.map((o) => o[p][k].ms)) })).sort((a, b) => b.ms - a.ms);
  console.log(`${p}: least of ${rounds} rounds, highest ticks: ${least.slice(0, 8).map((l) => `${l.ms.toFixed(3)} ms @${l.tick}`).join(', ')}; over 0.3 ms: ${least.filter((l) => l.ms > 0.3).length}`);
}
process.exit();
