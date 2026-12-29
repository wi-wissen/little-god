// Runs in the page of together.spec.js, served by Vite as it is: sits down at the table and gives the world to the engine, as the lobby does.
import { Engine } from '/src/game/Engine.js';
import { openLink } from '/src/net/link.js';
import { Session } from '/src/net/session.js';
import { BUILDINGS } from '/src/sim/data/buildings.js';
import { townOf } from '/src/sim/town.js';

document.body.innerHTML = '<canvas style="position:fixed;inset:0;width:100%;height:100%;touch-action:none"></canvas>';
const canvas = document.querySelector('canvas'), link = openLink(new URLSearchParams(location.search).get('rooms'));
const keep = { get: (r) => sessionStorage.getItem(`t ${r}`), set: (r, t) => sessionStorage.setItem(`t ${r}`, t) };
const seen = window.seen = { up: 0, down: 0, hashes: {}, frames: [], notes: [], worlds: 0, greets: [] };
const size = (m) => (m instanceof Uint8Array ? 0 : JSON.stringify(m).length);
const { send } = link;
link.send = (m) => { const ok = send(m); if (ok) seen.up += size(m); return ok; };
const net = window.net = new Session({ link, keep }), told = link.onmessage;
link.onmessage = (m) => { seen.down += size(m); told(m); };
net.ongreet = (god, key) => seen.greets.push([god, key]);
const { ended } = net;
net.ended = (sim) => { if (sim.tick % 50 === 0) seen.hashes[sim.tick] = sim.hash(); ended.call(net, sim); };
net.onworld = (sim) => {
  seen.worlds++;
  if (window.game) { window.game.load(sim); return; }
  const game = window.game = new Engine(canvas, { sim, net, god: net.state.god });
  const { frame } = game;
  game.frame = (now) => { const t = performance.now(); frame.call(game, now); seen.frames.push(performance.now() - t); };
};
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const can = (god, e) => [null, 'err.hand.far'].includes(window.game.sim.check({ type: 'grab', god, target: e.id }));
const near = (e) => window.game.command('hand', { x: e.x, z: e.z });
window.does = {
  /** A building near the own town, with a try at different places */
  build(list = ['villa', 'altar']) {
    const { game } = window, { sim, god } = game, t = townOf(sim, god);
    for (const building of list) for (let r = 18000; r < 70000; r += 3000) for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8, cmd = { type: 'build', god, building, x: Math.round(t.x + Math.cos(a) * r), z: Math.round(t.z + Math.sin(a) * r), rot: 0 };
      if (!sim.check(cmd)) { game.command('build', cmd); return { x: cmd.x, z: cmd.z }; }
    }
    return null;
  },
  /** Something of this kind near the own town is thrown */
  async throw(kind) {
    const { game } = window, { sim, god } = game, t = townOf(sim, god), far = (e) => Math.hypot(e.x - t.x, e.z - t.z);
    const e = [...sim.all(kind)].filter((x) => x.heldBy === undefined && can(god, x)).sort((a, b) => far(a) - far(b))[0];
    if (!e) return 0;
    near(e); game.command('grab', { target: e.id });
    await wait(1500);
    near(t); game.command('release', { x: t.x, y: sim.terrain.heightAt(t.x, t.z) + 6000, z: t.z, vx: 900, vy: 500, vz: 300 });
    return e.id;
  },
  /** Somebody of the own town is set down at the altar and prays */
  async pray() {
    const { game } = window, { sim, god } = game, t = townOf(sim, god), altar = [...sim.all('building')].find((b) => b.town === t.id && BUILDINGS[b.type].prayers);
    const p = [...sim.all('person')].find((x) => x.town === t.id && x.job !== 'worshipper' && x.heldBy === undefined && can(god, x));
    if (!altar || !p) return 0;
    near(p); game.command('grab', { target: p.id });
    await wait(1500);
    near(altar); game.command('release', { x: altar.x, y: sim.terrain.heightAt(altar.x, altar.z), z: altar.z, vx: 0, vy: 0, vz: 0 });
    return p.id;
  },
  /** The camera goes to a tree; where to touch it (px)? From then on it is watched when the hand and when the world has it */
  finger() {
    const { game } = window, { sim, god } = game, t = townOf(sim, god), far = (e) => Math.hypot(e.x - t.x, e.z - t.z);
    const e = [...sim.all('tree')].filter((x) => x.heldBy === undefined && can(god, x)).sort((a, b) => far(a) - far(b))[0];
    game.rig.lookAt(e.x / 1000, e.z / 1000, { dist: 25, instant: true }); game.rig.update(0);
    const p = game.rig.camera.position.clone().set(e.x / 1000, sim.terrain.heightAt(e.x, e.z) / 1000 + 2, e.z / 1000).project(game.rig.camera), out = window.felt = { ask: 0, hand: 0, world: 0 };
    const { command } = game;
    game.command = (type, data) => { if (type === 'grab') out.ask ||= performance.now(); return command.call(game, type, data); };
    const look = () => { if (game.world.hand.holding) out.hand ||= performance.now(); if (game.sim.gods[god].hand.holds) out.world ||= performance.now(); if (out.world && out.hand) game.command = command; else requestAnimationFrame(look); };
    look();
    return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight];
  },
};
window.here = true;
