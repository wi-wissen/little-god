// Whole games of two to four simulated players over bad lines, without a network and in virtual time:
//   node scripts/net/games.mjs [--games 20] [--part 1/4] [--only n] [--minutes 80] [--seed 1]
// Every player is a session with a world of its own; the minds of src/ai give the commands. In most games something happens: a line breaks,
// somebody is gone for long and comes back, reloads the page, sleeps, a world is spoiled on purpose. Exit code 1 if hashes ever
// differ unmended, somebody does not come back, or a player needs more than 5 kB per second (any 10 s; what is fetched once after
// a break, a state or the missed bundles, is counted apart).

import { Net, differences } from '../../tests/net/net.js';

const arg = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]; };
const GAMES = Number(arg('games', 20)), LIMIT = Number(arg('minutes', 80)) * 600, FIRST = Number(arg('seed', 1)), [part, parts] = String(arg('part', '1/1')).split('/').map(Number), only = arg('only');
const MINDS = ['warlike', 'cunning', 'splendid'], KB = 5000;
/** What happens in which game, in turn; tick at which it begins */
const EVENTS = ['none', 'cut', 'away', 'reload', 'spoil', 'sleep', 'all', 'quit'];

function play(n) {
  const people = 2 + (n % 3), bots = [0, 1, 0, 1, 2][n % 5], computers = Math.min(4 - people, bots), event = EVENTS[n % EVENTS.length], began = performance.now();
  const net = new Net({ seed: FIRST + n, way: [50, 300], late: 20 });
  let ps = Array.from({ length: people }, (_, i) => net.add({ mind: { mind: MINDS[(n + i) % 3], skill: 2 - (i % 2) } }));
  const allies = people > 2 && n % 4 === 1;
  net.start(ps, { setup: { size: 0, villages: 1 + (n % 3), seed: 100 + FIRST + n, computers: Array.from({ length: computers }, (_, i) => ({ mind: MINDS[(n + i + 1) % 3], skill: 1 })) }, mine: ps.map((_, i) => ({ colour: i, team: allies && i < 2 ? 1 : 0 })) });
  const all = [...ps], start = net.clock.t, peak = new Map(), who = ps[(n >> 1) % people];
  if (ps.some((p) => p.session.state.phase !== 'game')) return { n, failed: 'no start' };
  let next = 9000 + (n * 700) % 5000, stage = 0, spoiled = 0, delays = 0, samples = 0, over = '';
  const results = () => ps.find((p) => p.sim && !p.closed)?.sim.sys.rival.results ?? {};
  const act = (tick) => {
    if (event === 'none' || tick < next || stage > 5) return;
    const again = 6000 + (n * 300) % 3000;
    if (event === 'cut') { ps[stage % people].cut(1500 + stage * 2000); next = tick + again; } else if (event === 'away') { who.cut(50_000); next = tick + again; }
    else if (event === 'spoil') { who.spoil = (sim) => { sim.gods[who.god].mana += 7; who.spoil = null; }; spoiled++; next = tick + again; }
    else if (event === 'sleep') { const ms = stage % 2 ? 60_000 : 12_000, p = who; p.asleep = true; net.clock.after(ms, () => { p.asleep = false; }); next = tick + again; }
    else if (event === 'all') { for (const p of ps) p.cut(2000 + p.way * 5); next = tick + again; }
    else if (event === 'reload') {
      const i = stage % people, old = ps[i];
      old.quit();
      net.clock.after(stage % 2 ? 40_000 : 3000, () => { const p = net.add({ way: old.way, mind: old.mind, token: old.tokens.get('ROOM') }); p.dice = old.dice; ps[i] = p; all.push(p); p.session.join('ROOM'); });
      next = tick + again;
    } else if (event === 'quit') { who.session.leave(); who.stopFrames(); stage = 9; }
    stage++;
  };
  const stopHands = net.clock.every(100, () => { for (const p of ps) if (p.sim && !p.closed) { const h = p.sim.gods[p.god].hand; p.session.hand(h.x, 5000, h.z, h.holds ? 1 : 0); } });
  while (!over) {
    const before = new Map(all.map((p) => [p, p.sent + p.got]));
    net.run(10_000);
    for (const p of all) { peak.set(p, Math.max(peak.get(p) ?? 0, (p.sent + p.got - (before.get(p) ?? 0)) / 10)); if (p.sim) { delays += p.session.state.delay; samples++; } }
    act(net.relay.n);
    const r = results(), tick = net.relay.n;
    if (Object.values(r).includes('won')) over = `won by ${Object.keys(r).filter((g) => r[g] === 'won').join('+')}`;
    else if (tick >= LIMIT) over = 'open';
    else if (net.clock.t - start > LIMIT * 100 * 1.5) over = 'STUCK';
  }
  // Whoever is still away gets the time to come back; then all must stand in the same world
  net.run(70_000);
  stopHands();
  const here = ps.filter((p) => !p.closed), s = (net.clock.t - start) / 1000;
  const bad = differences(all), foreign = here.filter((p) => p.session.state.phase !== 'game' || net.relay.n - p.sim.tick > 20), mended = net.relay.log.filter((l) => l[0] === 'different').length;
  // A spoiled world differs until it is found: at most one comparison for each time
  const wrong = bad.length > spoiled || mended !== spoiled;
  const rate = all.map((p) => (p.sent + p.got) / s), most = Math.max(...peak.values());
  const at = here.map((p) => p.sim.tick), last = Math.min(...at.map((t) => t - (t % 50))), hash = [...new Set(here.map((p) => p.hashes.get(last)))];
  return {
    n, event, people, computers, over, ticks: net.relay.n, minutes: Math.round(net.relay.n / 600), hashes: here.reduce((k, p) => k + p.hashes.size, 0), spoiled, mended, parts: all.flatMap((p) => p.session.notes.map((x) => x.part)),
    failed: wrong ? `hashes differ at ${bad.slice(0, 5)} mended ${mended}/${spoiled}` : foreign.length ? `not in the game: ${foreign.map((p) => `${p.session.state.seat} ${p.session.state.phase} ${p.session.state.error}`)}` : hash.length > 1 ? 'last hash' : most > KB ? 'too much data' : over === 'STUCK' ? over : '',
    ways: ps.map((p) => p.way), delay: +(delays / samples).toFixed(1), rate: Math.round(Math.max(...rate)), peak: Math.round(most), state: Math.round(Math.max(...all.map((p) => p.states)) / 1000),
    again: Math.round(Math.max(...all.map((p) => p.again)) / 1000), waited: +(100 * (1 - (net.relay.n * 100) / (net.clock.t - start))).toFixed(1), stalls: +(100 * Math.max(...here.map((p) => p.stalls / 1000 / s))).toFixed(1), log: net.relay.log.filter((l) => l[0] !== 'different').map((l) => l.join(' ')), took: Math.round((performance.now() - began) / 1000), hash: hash[0],
  };
}

let failed = 0, done = 0;
for (let n = 0; n < GAMES; n++) {
  if (only !== undefined ? n !== Number(only) : n % parts !== part - 1) continue;
  const r = play(n);
  done++;
  if (r.failed) failed++;
  console.log(r.failed && !r.over ? `game ${n}: FAILED ${r.failed}` : `game ${n} ${r.failed ? `FAILED ${r.failed}` : 'ok'}: ${r.people} people ${r.computers} computers, ${r.event}, ${r.over} after ${r.minutes} min (${r.ticks} turns), ${r.hashes} hashes same (last ${r.hash}), mended ${r.mended}/${r.spoiled} ${[...new Set(r.parts)].join(',')}, ways ${r.ways.join('/')} ms, delay ${r.delay}, ${r.rate} B/s mean ${r.peak} peak, states ${r.state} kB, missed bundles ${r.again} kB, slower ${r.waited} %, frames without a bundle ${r.stalls} %, ${r.log.join('; ')} [${r.took} s]`);
}
console.log(`${done - failed} of ${done} games good`);
process.exit(failed ? 1 : 0);
