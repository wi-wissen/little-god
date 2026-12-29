// Computer against computer: npm run balance [-- options]
//   --games 20      games in all, spread over all pairs of minds   --seed 1   first seed
//   --pairs a-b,c-d-a only these, two to four gods                 --skill 1  0 … 2, or one for each: 0-2
//   --minutes 90    limit in game minutes                          --jobs 2   processes at the same time
//   --size 1  --villages 2  --resources normal
//   --army 0        nobody musters: economy and impress only
//   --person 1      the first of each pair plays as a person would: a mind the others do not know, so they arm as against a person
//   EVEN='{"3:1:1":{"cunning":{"build":900}}}'  other values for RIVAL.even, to try them out
//   --curves        impress and people every ten minutes           --json     raw results

import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const arg = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]; };
const flag = (name) => process.argv.includes(`--${name}`);
const MINDS = ['splendid', 'warlike', 'cunning'];

if (process.send) {
  const { Sim } = await import('../src/sim/sim.js');
  const { impressOf } = await import('../src/sim/systems/impress.js');
  const { lastGod } = await import('../src/sim/systems/rival.js');
  const { MINDS: DATA, RIVAL } = await import('../src/sim/data/rival.js');
  Object.assign(RIVAL.even, JSON.parse(process.env.EVEN ?? '{}'));
  const { newMind, think } = await import('../src/ai/think.js');
  const play = ({ seed, minds, skill, minutes, size, villages, resources, army, person }) => {
    if (!army) for (const k in DATA) DATA[k].army = [0, 0];
    const began = process.hrtime.bigint();
    const sim = new Sim({ land: 'skirmish', seed, options: { size, villages, resources, ...(person ? {} : { self: { mind: minds[0], skill: skill[0] } }), rivals: minds.slice(1).map((mind, k) => ({ mind, skill: skill[k + 1] ?? skill[0] })) } });
    const won = [], curve = [], rejects = {};
    let way = '', at = 0;
    const guest = person ? newMind({ mind: minds[0], skill: skill[0] }) : null;
    while (sim.tick < minutes * 600) {
      if (guest) think(sim, 0, guest, (cmd) => sim.command({ ...cmd, god: 0 }));
      sim.step();
      for (const e of sim.events) {
        if (e.type === 'townTaken') { won.push(`${Math.round(sim.tick / 600)}:war ${e.from}>${e.god}`); if (e.from >= 0) way = 'war'; }
        if (e.type === 'townEmpty') { won.push(`${Math.round(sim.tick / 600)}:peace ${e.was}>${e.god}`); if (e.was >= 0) way = 'peace'; }
        if (e.type === 'reject') rejects[`${e.cmd.type} ${e.code}`] = (rejects[`${e.cmd.type} ${e.code}`] ?? 0) + 1;
      }
      if (sim.tick % 6000 === 0) {
        const p = minds.map(() => 0), i = minds.map(() => 0);
        for (const q of sim.all('person')) { const g = sim.get(q.town)?.god ?? -1; if (g >= 0) p[g]++; }
        for (const t of sim.all('town')) if (t.god >= 0) i[t.god] = Math.max(i[t.god], impressOf(sim, t).total);
        curve.push([i, p]);
      }
      if (lastGod(sim) >= 0) { at = sim.tick; break; }
    }
    return { seed, minds, winner: lastGod(sim), way: lastGod(sim) >= 0 ? way : '', minutes: Math.round((at || sim.tick) / 600), won, curve, rejects, pace: Math.round((sim.tick * 100) / (Number(process.hrtime.bigint() - began) / 1e6)), align: sim.gods.map((g) => g.alignment) };
  };
  process.on('message', (job) => process.send(play(job)));
} else {
  const games = Number(arg('games', 20)), first = Number(arg('seed', 1)), jobs = Math.min(3, Number(arg('jobs', 2)));
  const pairs = arg('pairs') ? arg('pairs').split(',').map((p) => p.split('-')) : [['splendid', 'warlike'], ['cunning', 'splendid'], ['warlike', 'cunning'], ['splendid', 'splendid'], ['warlike', 'warlike'], ['cunning', 'cunning']];
  const common = { skill: String(arg('skill', 1)).split('-').map(Number), minutes: Number(arg('minutes', 90)), size: Number(arg('size', 1)), villages: Number(arg('villages', 2)), resources: arg('resources', 'normal'), army: Number(arg('army', 1)), person: Number(arg('person', 0)) };
  // Every other round the two change sides
  const list = Array.from({ length: games }, (_, n) => { const p = pairs[n % pairs.length]; return { ...common, seed: first + n, minds: !common.person && Math.floor(n / pairs.length) % 2 ? [...p].reverse() : p }; });
  const done = [], rows = [...list];
  await Promise.all(Array.from({ length: Math.min(jobs, list.length) }, () => new Promise((resolve, fail) => {
    const child = fork(fileURLToPath(import.meta.url), []);
    const next = () => { const job = rows.shift(); if (job) child.send(job); else { child.disconnect(); resolve(null); } };
    child.on('message', (/** @type {any} */ r) => {
      done.push(r);
      if (!flag('json')) {
        console.log(`seed ${r.seed}  ${r.minds.join(' : ')}  →  ${r.winner < 0 ? 'open' : `${r.minds[r.winner]} (${r.winner}) by ${r.way}`}  ${r.minutes} min  ${r.pace}× real time  ${r.won.join(', ')}`);
        if (flag('curves')) console.log('   impress', r.curve.map((c) => c[0].join('/')).join('  '), '\n   people ', r.curve.map((c) => c[1].join('/')).join('  '), '\n   rejects', JSON.stringify(r.rejects), 'alignment', r.align.join('/'));
      }
      next();
    });
    child.on('error', fail);
    child.on('exit', (code) => { if (code) fail(new Error(`worker ${code}`)); });
    next();
  })));
  if (flag('json')) console.log(JSON.stringify(done));
  else {
    const over = done.filter((r) => r.winner >= 0), share = (n, of) => `${n}/${of} (${of ? Math.round((n * 100) / of) : 0} %)`;
    console.log(`\nended ${share(over.length, done.length)}   by impress ${over.filter((r) => r.way === 'peace').length}   by war ${over.filter((r) => r.way === 'war').length}   mean ${over.length ? Math.round(over.reduce((s, r) => s + r.minutes, 0) / over.length) : 0} min`);
    if (common.person) console.log(`the person wins ${share(over.filter((r) => r.winner === 0).length, done.length)}, is out in ${share(done.filter((r) => r.won.some((w) => /(war|peace) 0>/.test(w))).length, done.length)}`);
    for (const m of MINDS) {
      const mixed = done.filter((r) => r.minds.includes(m) && new Set(r.minds).size > 1);
      console.log(`${m.padEnd(9)} wins ${share(over.filter((r) => r.minds[r.winner] === m).length, over.length)} of all, ${share(mixed.filter((r) => r.winner >= 0 && r.minds[r.winner] === m).length, mixed.length)} against others`);
    }
  }
}
