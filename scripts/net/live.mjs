// Sessions against a real server in real time: node scripts/net/live.mjs ws://127.0.0.1:8787/ws [--people 3] [--seconds 60]
//   --whole: play until somebody has won, --tick 14: turns this short (ms), --minutes 80: limit in game minutes
// Start the server yourself. On the way one line breaks, one world is spoiled, the speed changes, one player reloads the page.

import { think, newMind } from '../../src/ai/think.js';
import { openLink } from '../../src/net/link.js';
import { RULES } from '../../src/net/protocol.js';
import { Session } from '../../src/net/session.js';
import { Rng } from '../../src/sim/rng.js';

const arg = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : Number(process.argv[i + 1]); };
const address = process.argv[2], people = arg('people', 3), seconds = arg('seconds', 60), hashes = new Map(), wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
let bad = 0;
const until = async (what, test, ms = 15_000) => { const t = Date.now(); while (!test()) { if (Date.now() - t > ms) { console.log('FAILED', what, JSON.stringify(players.map((p) => p.s.state))); process.exit(1); } await wait(20); } console.log('ok', what); };

const TICK = RULES.tickMs = arg('tick', RULES.tickMs), whole = process.argv.includes('--whole');
const players = [];
/** What a mind in front of the screen may touch: nothing of the world */
const viewOf = (sim, god, p) => Object.create(sim, { rng: { value: p.dice }, emit: { value: () => {} }, sys: { value: { ...sim.sys, rival: { ...sim.sys.rival, gods: { [god]: p.head } } } } });
function player(tokens = new Map()) {
  const sockets = [], link = openLink(address, { Socket: class extends WebSocket { constructor(a) { super(a); sockets.push(this); } } });
  const p = { tokens, sockets, s: new Session({ link, keep: { get: (r) => tokens.get(r), set: (r, t) => tokens.set(r, t) } }), acc: 0, last: performance.now(), dice: new Rng(5), head: newMind({ mind: ['splendid', 'warlike', 'cunning'][players.length % 3], skill: 2 }) };
  p.timer = setInterval(() => {
    const now = performance.now(), { s } = p;
    p.acc = Math.min(800, p.acc + ((now - p.last) * 100 * s.state.speed * s.pace) / TICK); p.last = now;
    while (p.acc >= 100) {
      if (!s.ready()) { p.acc = 100; break; }
      p.acc -= 100;
      const { sim } = s;
      s.begin(sim); sim.step();
      if (sim.tick % 10 === 0) { const h = sim.hash(); if ((hashes.get(sim.tick) ?? h) !== h) bad++; hashes.set(sim.tick, h); }
      if (p.spoil) { p.spoil = false; sim.gods[0].tribute++; }
      think(viewOf(sim, s.state.god, p), s.state.god, p.head, (c) => s.command(c));
      s.ended(sim);
    }
  }, 20);
  return p;
}
const quit = (p) => { clearInterval(p.timer); p.s.stop(); p.s.link.close(); };

players.push(player());
players[0].s.open();
await until('room', () => players[0].s.state.room);
const { room } = players[0].s.state;
for (let i = 1; i < people; i++) { players.push(player()); players[i].s.join(room); }
await until('lobby', () => players[0].s.state.seats.filter((s) => s.kind === 'human').length === people);
players[0].s.setup({ size: 0, villages: 1, computers: people < 4 ? [{ mind: 'warlike', skill: 1 }] : [] });
await until('setup', () => players.every((p) => p.s.state.setup.size === 0));
for (const p of players) p.s.prepared(true);
const running = (n) => () => players.every((p) => p.s.sim && p.s.state.phase === 'game' && !p.s.state.hold && p.s.sim.tick > n);
const tick = () => Math.max(...players.map((p) => p.s.sim?.tick ?? 0));
await until('running', running(20));
players[1].sockets.at(-1).close();
await until('back after a break', running(tick() + 40));
await until('no world differs so far', () => !bad);
players[1].spoil = true;
await until('spoiled world mended', () => players.some((p) => p.s.notes.length), 20_000);
bad = 0; hashes.clear();
await until('goes on', running(tick() + 30));
bad = 0; hashes.clear();
if (!whole) { for (const p of players) p.s.speed(2); await until('speed', () => players.every((p) => p.s.state.speed === 2)); }
const old = players.pop(), { tokens } = old;
quit(old);
await wait(1500);
const again = player(tokens);
players.push(again);
again.s.join(room);
await until('back after a reload', running(tick() + 40));
const won = () => players[0].s.sim.sys.rival.results ?? {};
if (whole) { let n = 0; while (!Object.values(won()).includes('won') && tick() < arg('minutes', 80) * 600) { await wait(1000); if (++n % 60 === 0) { console.log(`turn ${tick()}`); if (!running(tick() - 100)()) await until('running', running(tick() - 100), 45_000); if (n % 180 === 0) players[n / 180 % people].sockets.at(-1).close(); } } console.log('result', JSON.stringify(won())); } else await wait(seconds * 1000);
await until('still running', running(tick() - 10));
const [{ state }] = players.map((p) => p.s);
console.log(`turns ${tick()}, delay ${state.delay}, ping ${state.ping} ms, notes ${players.map((p) => p.s.notes.map((n) => n.part))}, ${bad ? `${bad} hashes DIFFER` : 'all hashes same'}`);
for (const p of players) { p.s.leave(); clearInterval(p.timer); }
await wait(300);
process.exit(bad ? 1 : 0);
