// Players without a screen for a room somebody else has opened (e2e/four.spec.js, or to try something out alone):
//   node scripts/net/guests.mjs ws://127.0.0.1:8787/ws CODE [--people 2] [--team 2] [--colours 2] [--leaves 1500] [--away 45]
// Minds of src/ai play them, they agree with every wish for speed and are ready at once. --leaves: turn after which the last one leaves on
// purpose, to come back --away seconds later. One line of JSON for every event; { hash: tick, h } for every 50th turn. End: SIGTERM.

import { newMind, think } from '../../src/ai/think.js';
import { openLink } from '../../src/net/link.js';
import { Session } from '../../src/net/session.js';
import { Rng } from '../../src/sim/rng.js';

const [address, room] = process.argv.slice(2), arg = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : Number(process.argv[i + 1]); };
const people = arg('people', 2), team = arg('team', 0), colours = arg('colours', 2), leaves = arg('leaves', 0), away = arg('away', 45);
const PEOPLES = ['seidin', 'ash'], SPECIES = ['ape', 'panda'], MINDS = ['splendid', 'cunning'];
const say = (o) => process.stdout.write(`${JSON.stringify(o)}\n`);
/** What a mind in front of the screen may touch: nothing of the world */
const viewOf = (sim, god, p) => Object.create(sim, { rng: { value: p.dice }, emit: { value: () => {} }, sys: { value: { ...sim.sys, rival: { ...sim.sys.rival, gods: { [god]: p.head } } } } });

function guest(i) {
  const tokens = new Map(), p = { i, dice: new Rng(5 + i), head: newMind({ mind: MINDS[i % 2], skill: 1 }), left: false };
  const sit = () => {
    const s = p.s = new Session({ link: openLink(address), keep: { get: (r) => tokens.get(r), set: (r, t) => tokens.set(r, t) } });
    let was = '', chosen = false;
    s.onchange = (st) => {
      if (st.phase !== was) say({ guest: i, phase: was = st.phase, error: st.error });
      const me = st.seats.find((e) => e.seat === st.seat);
      if (st.phase === 'lobby' && me) {
        if (!chosen) { chosen = true; s.mine({ people: PEOPLES[i % 2], species: SPECIES[i % 2], colour: colours + i, team }); } else if (!me.ready && me.team === team) s.prepared(true);
      }
      const wish = Object.entries(st.votes).find(([g, x]) => Number(g) !== st.god && x !== st.speed)?.[1];
      if (wish && st.votes[st.god] !== wish) { st.votes[st.god] = wish; s.speed(wish); }
    };
    s.join(room);
    p.acc = 0; p.last = performance.now();
  };
  sit();
  setInterval(() => {
    const now = performance.now(), { s } = p;
    p.acc = Math.min(800, p.acc + (now - p.last) * s.state.speed * s.pace); p.last = now;
    while (p.acc >= 100) {
      if (!s.ready()) { p.acc = 100; break; }
      p.acc -= 100;
      const { sim } = s;
      s.begin(sim); sim.step();
      if (sim.tick % 50 === 0) say({ guest: i, hash: sim.tick, h: sim.hash() });
      think(viewOf(sim, s.state.god, p), s.state.god, p.head, (c) => s.command(c));
      s.ended(sim);
      if (leaves && i === people - 1 && !p.left && sim.tick >= leaves) {
        p.left = true; s.leave(); say({ guest: i, left: sim.tick });
        setTimeout(() => { say({ guest: i, returns: true }); sit(); }, away * 1000);
        break;
      }
    }
  }, 20);
}
for (let i = 0; i < people; i++) guest(i);
