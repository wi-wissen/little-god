// Does the simulation still do exactly the same? Records a game once and repeats its commands later with changed code.
//   node scripts/same.mjs record <folder> [game …]   play the games and keep commands and hashes (before a change)
//   node scripts/same.mjs check <folder> [game …]    repeat the commands, compare the hashes every 1000 ticks; from the middle on
//                                                     also with a copy that was saved and loaded (twice)
//   node scripts/same.mjs players <folder> [game …]  play again: do the test players still send the same commands?
// Games: land1 land3 land6 skirmish arena, by name also the other lands and land1evil …; `--ticks n` stops earlier. Prints the own computing time per tick.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadGame, saveGame } from '../src/sim/serialize.js';
import { Sim } from '../src/sim/sim.js';

const EVERY = 1000, args = process.argv.slice(2), at = args.indexOf('--ticks'), most = at < 0 ? Infinity : Number(args.splice(at, 2)[1]);
const [mode, folder, ...some] = args;
const clone = (v) => JSON.parse(JSON.stringify(v));
const cpu = () => { const u = process.cpuUsage(); return u.user + u.system; };

/** Without a player: the land runs by itself. */
const alone = (land, options, limit) => async ({ onStep }) => { const sim = new Sim({ land, seed: 1, options }); while (sim.tick < Math.min(limit, most)) { sim.step(); onStep(sim); } return { sim, log: [] }; };
const player = (n, limit, o = {}) => async ({ onStep }) => (await import(`./play/land${n}.js`))[`playLand${n}`]({ ...o, seed: 1, limit: Math.min(limit, most), onStep });
const GAMES = {
  land1: player(1, 20000),
  land3: player(3, 36000),
  land6: player(6, 48000),
  skirmish: alone('skirmish', { size: 1, villages: 2, resources: 'normal', self: { mind: 'splendid', skill: 1 }, rivals: [{ mind: 'warlike', skill: 1 }] }, 48000),
  arena: alone('arena', {}, 12000),
};
const USUAL = Object.keys(GAMES);
for (const n of [2, 4, 5, 7, 8]) GAMES[`land${n}`] = player(n, 48000);
for (const n of [1, 3, 4, 5, 6, 7, 8]) GAMES[`land${n}evil`] = player(n, 48000, { evil: true });

/** Play and note commands, hashes and the start. */
async function play(name) {
  const hashes = [], t = cpu();
  const { sim, log } = await GAMES[name]({ onStep: (s) => { if (s.tick % EVERY === 0) hashes.push(s.hash()); } });
  return { land: sim.land, seed: sim.seed, options: clone(sim.options), ticks: sim.tick, log: clone(log), hashes, us: Math.round((cpu() - t) / sim.tick) };
}

/** Repeat the commands of a record. */
function repeat(r) {
  const sim = new Sim({ land: r.land, seed: r.seed, options: clone(r.options) }), end = Math.min(r.ticks, most), wrong = [], half = Math.trunc(end / 2);
  let i = 0, time = 0, copy = null;
  while (sim.tick < end) {
    const from = i;
    while (i < r.log.length && r.log[i][0] === sim.tick) sim.command(clone(r.log[i++][1]));
    const t = cpu();
    sim.step();
    time += cpu() - t;
    if (copy) { for (let k = from; k < i; k++) copy.command(clone(r.log[k][1])); copy.step(); }
    if (sim.tick % EVERY === 0) {
      const h = sim.hash();
      if (h !== r.hashes[sim.tick / EVERY - 1]) wrong.push(sim.tick);
      if (copy && copy.hash() !== h) wrong.push(`${sim.tick} loaded`);
    }
    if (sim.tick === half + 7 || sim.tick === half + 3333) copy = loadGame(clone(saveGame(sim)));
    if (wrong.length > 3) break;
  }
  return { wrong, us: Math.round(time / sim.tick), ticks: sim.tick };
}

if (!GAMES[some[0] ?? 'land1'] || !['record', 'check', 'players'].includes(mode) || !folder) { console.error('record | check | players <folder> [game …]'); process.exit(2); }
mkdirSync(folder, { recursive: true });
let bad = 0;
for (const name of some.length ? some : USUAL) {
  const file = join(folder, `${name}.json`);
  if (mode === 'record') { const r = await play(name); writeFileSync(file, JSON.stringify(r)); console.log(`${name}: ${r.ticks} ticks, ${r.log.length} commands, ${r.us} µs per tick with the player`); continue; }
  const r = JSON.parse(readFileSync(file, 'utf8'));
  if (mode === 'check') { const { wrong, us, ticks } = repeat(r); if (wrong.length) bad = 1; console.log(`${name}: ${wrong.length ? `DIFFERENT at ${wrong.join(', ')}` : 'same'}, ${ticks} ticks, ${us} µs per tick`); continue; }
  const n = await play(name), k = n.log.findIndex((c, i) => JSON.stringify(c) !== JSON.stringify(r.log[i])), same = k < 0 && (n.ticks < r.ticks || n.log.length === r.log.length) && n.hashes.every((h, i) => h === r.hashes[i]);
  if (!same) bad = 1;
  console.log(`${name}: ${same ? 'same' : `DIFFERENT from ${k < 0 ? 'the end' : JSON.stringify(n.log[k])}`}, ${n.us} µs per tick with the player (${r.us} when recorded)`);
}
process.exit(bad);
