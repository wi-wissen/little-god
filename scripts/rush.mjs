// An early attack on computer gods in free play: npm run rush [-- options]. One platoon at once, straight for the centre. It must not be the best way to win.
//   --arm bow       bow | sword     --men 20      --games 6   seeds for each mind   --skill 0,1,2   --size 0,1,2   --at 0  minutes to wait before it begins
//   Troops gather until they are complete, at most until minute 9.
//   --minutes 12    limit           --log         what the attacked god does

import { M, dist } from '../src/sim/fixed.js';
import { Sim } from '../src/sim/sim.js';
import { ARMS } from '../src/sim/data/army.js';
import { menOf } from '../src/sim/systems/army.js';
import { Player } from './play/player.js';

const arg = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]; };
const list = (name, or) => String(arg(name, or)).split(',');
const townOf = (sim, god) => [...sim.all('town')].find((t) => t.god === god);

/** @returns {{ won: boolean, at: number, sent: number }} minutes */
export function rush({ seed = 1, mind = 'splendid', skill = 1, size = 1, arm = 'bow', men = 20, begin = 0, minutes = 12, gather = 9 * 600, log = false }) {
  const sim = new Sim({ land: 'skirmish', seed, options: { size, villages: 2, resources: 'normal', rivals: [{ mind, skill }] } }), foe = townOf(sim, 1), house = ARMS[arm].from;
  const note = log ? (s) => { if (s.tick % 1200 === 0) console.log('   ', s.tick / 600, 'min', [0, 1].map((g) => `${[...s.all('person')].filter((p) => p.platoon && s.get(p.town)?.god === g).length} of ${[...s.all('person')].filter((p) => s.get(p.town)?.god === g).length} armed`).join(' : ')); for (const e of s.events) if (['built', 'mustered', 'muster', 'warning', 'townTaken', 'platoonLost', 'unlocked', 'buildStart'].includes(e.type)) console.log((s.tick / 600).toFixed(2), JSON.stringify(e)); } : undefined;
  const p = new Player(sim, { limit: minutes * 600, onStep: note });
  p.wait(begin * 600 + 10);
  p.send('unlock', { item: house }); p.wait(3); p.build(house);
  let sent = 0, mine = [];
  while (!p.over && foe.god === 1 && p.town) {
    const b = p.buildings(house)[0], own = mine.map((id) => sim.get(id)).filter(Boolean);
    if (b?.site) {
      const crew = [...sim.all('person')].filter((q) => q.town === p.town.id && q.place === b.id).length;
      if (crew < 14 && p.idle().length > 4) p.appoint(b); else { const t = p.tree(); if (t && p.grab(t)) { const w = p.wall(b); p.put(w.x, w.z); } p.wait(5); }
    } else if (b && !sent && (!own.length || sim.tick < gather) && own.reduce((k, q) => k + (q.ready ? menOf(sim, q).length : q.want), 0) < men) {
      // As many as are free; a platoon that waits for people who do not exist never marches
      const n = Math.min(20, men - own.reduce((k, q) => k + q.want, 0), p.idle().length, Math.floor(p.town.stock.ore / ARMS[arm].cost.ore)), at = p.clearing(4 * M) ?? { x: p.town.x, z: p.town.z + 25 * M };
      if (n >= 5 && p.can('muster', { town: p.town.id, arm, size: n, ...at })) { p.send('muster', { town: p.town.id, arm, size: n, ...at }); p.wait(2); mine = [...sim.all('platoon')].filter((q) => q.god === 0).map((q) => q.id); } else {
        const r = p.closest('rock', p.town.x, p.town.z, 120 * M, (e) => e.ore > 100 && p.can('grab', { target: e.id })), w = p.wall(p.buildings('centre')[0]);
        if (r && p.grab(r)) p.put(w.x, w.z); else p.wait(20);
      }
    } else {
      for (const q of own) if (q.ready && q.order !== 'conquer' && q.order !== 'flee') { const c = [...sim.all('building')].find((o) => o.type === 'centre' && o.town === foe.id); if (menOf(sim, q).length && c) { p.send('order', { target: q.id, x: c.x, z: c.z, at: c.id }); sent ||= sim.tick; } }
      p.wait(10);
    }
  }
  return { won: foe.god === 0, at: sim.tick / 600, sent: sent / 600, way: dist(foe.x, foe.z, p.town?.x ?? 0, p.town?.z ?? 0) / M };
}

if (process.argv[1]?.endsWith('rush.mjs')) {
  const games = Number(arg('games', 6)), o = { arm: arg('arm', 'bow'), men: Number(arg('men', 20)), begin: Number(arg('at', 0)), minutes: Number(arg('minutes', 12)), log: process.argv.includes('--log') };
  for (const size of list('size', '1')) for (const skill of list('skill', '1')) for (const mind of list('minds', 'splendid,warlike,cunning')) {
    const all = Array.from({ length: games }, (_, k) => rush({ ...o, seed: k + 1, mind, skill: Number(skill), size: Number(size) })), won = all.filter((r) => r.won);
    console.log(`size ${size} skill ${skill} ${mind.padEnd(9)} taken ${won.length} of ${all.filter((r) => r.sent).length} attacks (${games} games)  sent ${all.map((r) => r.sent.toFixed(1)).join(' ')}  at ${won.map((r) => r.at.toFixed(1)).join(' ')}`);
  }
}
