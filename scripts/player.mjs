// Is the easy level easy? One player of a fixed skill against two computer gods, each way of playing and each skill of theirs: npm run player [-- options]
//   --games 24   per way and skill   --seed 1   first seed   --skill 0,1,2   of the rivals   --ways good,evil,war   --size 1   --jobs 4
//   RIVAL='{"free":{"rest":[130,38,20]}}'  other values for RIVAL, to try them out
//   --json       every game as a line instead of the table
// The player always plays the same (OWN below), as a mind the others do not know, so they treat it as a person. good: splendid, evil: cunning, but never without guards, war: conquers, with a little more
// sense than the warlike mind, which calls up everybody at once: he builds up his town behind a guard first, arms from minute 18 on, and sends nobody out as long as
// the other two together are stronger under arms.

import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const arg = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]; };
const MIND = { good: 'splendid', evil: 'schemer', war: 'soldier' }, ALL = ['splendid', 'warlike', 'cunning'];

if (process.send) {
  const { Sim } = await import('../src/sim/sim.js'), { lastGod } = await import('../src/sim/systems/rival.js'), { newMind, think } = await import('../src/ai/think.js'), { worthOf } = await import('../src/ai/view.js');
  const { MINDS, RIVAL } = await import('../src/sim/data/rival.js'), { warlike, splendid, cunning } = MINDS;
  for (const [k, v] of Object.entries(JSON.parse(process.env.RIVAL ?? '{}'))) RIVAL[k] = ['even', 'met', 'free'].includes(k) ? { ...RIVAL[k], ...v } : v;
  // The player keeps his own pace and care, whatever becomes of the normal level: a skill of its own behind the three, what "normal" was on 28.12.2026
  const OWN = { handSpeed: 3600, rest: 32, menu: 40, spots: 12, miss: 6000, sites: 2, firstAttack: 15000, courage: 1350, pause: 3600, wary: 1700, raid: 1000, strike: 1350 };
  for (const k in OWN) RIVAL[k] = [...RIVAL[k].slice(0, 3), OWN[k]];
  for (const k in RIVAL.free) RIVAL.free[k] = [...RIVAL.free[k].slice(0, 3), OWN[k]];
  RIVAL.watch.sooner = [...RIVAL.watch.sooner.slice(0, 3), [1000, 950, 820, 680]]; RIVAL.watch.gloryAt = [...RIVAL.watch.gloryAt.slice(0, 3), 9600];
  MINDS.soldier = { ...warlike, shop: ['temple', 'armoury', 'well', 'archery', ...splendid.shop.filter((k) => !['temple', 'armoury', 'well', 'archery'].includes(k)), 'siegeworks'].filter((k, i, a) => a.indexOf(k) === i), builders: splendid.builders,
    breed: 200, army: [300, 600], late: 18 * 600, want: { ...warlike.want, temple: 4, university: 1, column: 6, plantMarket: 3 }, early: ['temple'], rush: 1000, bold: 1000 };
  MINDS.schemer = { ...cunning, shop: ['fire', 'temple', 'armoury', ...cunning.shop.filter((k) => !['fire', 'temple', 'armoury'].includes(k))], army: [260, 320], beside: [320, 300, 300, 300] };
  const play = ({ way, seed, skill, size }) => {
    const mind = MIND[way], others = ALL.filter((m) => m !== ({ good: 'splendid', evil: 'cunning', war: 'warlike' }[way])), guest = { ...newMind({ mind, skill: 1 }), skill: 3 };
    const sim = new Sim({ land: 'skirmish', seed, options: { size, villages: 2, resources: 'normal', rivals: (seed % 2 ? others : others.reverse()).map((m) => ({ mind: m, skill })) } });
    let hit = 0;
    while (sim.tick < 90 * 600 && lastGod(sim) < 0 && !sim.sys.rival.out.includes(0)) {
      if (way === 'war' && sim.tick % 10 === 0 && guest.war.phase !== 'march') {
        const force = [0, 0, 0];
        for (const q of sim.all('platoon')) force[q.god] += worthOf(sim, q);
        if (force[0] < force[1] + force[2]) sim.gods[0].quiet = sim.tick + 15;
      }
      think(sim, 0, guest, (cmd) => sim.command({ ...cmd, god: 0 }));
      sim.step();
      for (const e of sim.events) if (!hit && e.type === 'warning' && sim.get(e.town)?.god === 0) hit = sim.tick;
    }
    const last = lastGod(sim);
    return { way, skill, seed, win: last === 0 ? 1 : 0, open: last < 0 && !sim.sys.rival.out.includes(0) ? 1 : 0, by: last > 0 ? sim.gods[last].rival.mind : '', min: Math.round(sim.tick / 600), hit: Math.round(hit / 600) };
  };
  process.on('message', (job) => process.send(play(job)));
} else {
  const games = +arg('games', 24), first = +arg('seed', 1), rows = [], done = [], list = (name, or) => String(arg(name, or)).split(',');
  for (let n = 0; n < games; n++) for (const skill of list('skill', '0,1,2')) for (const way of list('ways', 'good,evil,war')) rows.push({ way, skill: +skill, seed: first + n, size: +arg('size', 1) });
  await Promise.all(Array.from({ length: Math.min(4, +arg('jobs', 4), rows.length) }, () => new Promise((resolve, fail) => {
    const child = fork(fileURLToPath(import.meta.url), []), next = () => { const job = rows.shift(); if (job) child.send(job); else { child.disconnect(); resolve(null); } };
    child.on('message', (r) => { done.push(r); if (process.argv.includes('--json')) console.log(JSON.stringify(r)); next(); });
    child.on('error', fail); child.on('exit', (code) => { if (code) fail(new Error(`exit ${code}`)); }); next();
  })));
  if (!process.argv.includes('--json')) for (const skill of list('skill', '0,1,2')) for (const way of list('ways', 'good,evil,war')) {
    const l = done.filter((r) => r.skill === +skill && r.way === way), av = (f) => Math.round(l.reduce((n, r) => n + f(r), 0) / l.length), hits = l.filter((r) => r.hit).map((r) => r.hit).sort((a, b) => a - b);
    console.log(`skill ${skill}  ${way.padEnd(4)}  n ${l.length}  won ${String(av((r) => r.win * 100)).padStart(3)} %  open ${av((r) => r.open * 100)} %  ${av((r) => r.min)} min  first attack ${hits[hits.length >> 1] ?? '-'}  lost to ${ALL.map((m) => `${m[0]} ${l.filter((r) => r.by === m).length}`).join(' ')}`);
  }
}
