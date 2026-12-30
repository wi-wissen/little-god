// Staged scenes for the pictures of the handbook: something happens near the middle of the picture. Everything goes through the simulation, so that people and
// animals move as in the game. Each act: (s) => { ticks?: let it run on, x?, z?: new middle in metres }. s: g, sim, world, mid { x, z } metres, align, o: the options of the scene.

import * as T from 'three';

const M = 1000, whole = Math.round;
const town = (sim, god) => [...sim.all('town')].find((t) => t.god === god);
const up = (sim, x, z) => Math.max(0, sim.terrain.heightAt(whole(x * M), whole(z * M))) / M;
/** The hand of the player at [x, up, z] from the middle. big, handTurn: how it is posed; without handTurn as the game turns it */
function hand({ world, sim, mid }, [x, y, z], pose, { big = 1, handTurn } = {}) {
  const X = mid.x + x, Z = mid.z + z, Y = up(sim, X, Z) + y, at = new T.Vector3(X, Y, Z);
  Object.assign(world.hand, { visible: true, x: X, y: Y, z: Z, at, pose, big, turn: handTurn, holding: 0, stay: 0 });
  Object.assign(sim.gods[0].hand, { x: whole(X * M), z: whole(Z * M) });
  return world.hand;
}
/** … with something in it */
function hold(s, e, at, { grip = 0, ...more } = {}) {
  const h = hand(s, at, 'grab', more); e.heldBy = 0; e.path = null; delete e.door; s.sim.gods[0].hand.holds = e.id; s.sim.move(e, whole(h.x * M), whole(h.z * M));
  h.holding = e.id; h.at.y += grip; return h;
}
const nearest = ({ sim, mid }, kind, ok = (_e) => true) => sim.nearest(whole(mid.x * M), whole(mid.z * M), 500 * M, kind, ok);
const own = (sim) => [...sim.all('creature')].find((c) => c.god === 0);
const sims = () => Promise.all(['/src/sim/town.js', '/src/sim/systems/creature.js', '/src/sim/systems/army.js', '/src/sim/systems/animals.js'].map((f) => import(f)));

/** People stand around the middle and look there. n, r: how far away, metres; from, to: part of the circle in 1/4096 (0: towards the south, where the camera is) */
function folk({ sim, mid, world, align }, { n = 10, r = 5, from = 500, to = 3600 }) {
  sim.list('person').filter((p) => !p.held && p.heldBy === undefined && p.job !== 'soldier' && !p.platoon).slice(0, n).forEach((p, i) => {
    const a = ((from + ((to - from) * (i + 0.5)) / n) / 4096) * 2 * Math.PI, far = r + ((i * 7) % 5) * 0.45, x = mid.x + Math.sin(a) * far, z = mid.z + Math.cos(a) * far;
    Object.assign(p, { door: 0, path: null, disciple: 0, job: '', carry: null, act: 'idle', anim: i % 4 === 1 && align >= 0 ? 'cheer' : 'stand', until: sim.tick + 9000, rot: whole((a / (2 * Math.PI)) * 4096 + 2048) & 4095 }); delete p.door; sim.move(p, whole(x * M), whole(z * M));
  });
  world.setSim(sim);
}
export const ACTS = {
  folk: (s) => { folk(s, s.o.folk); },
  /** Soldiers of the other god stand in front of their town, looking here */
  guard: async (s) => {
    const [, , army] = await sims(), { sim, mid } = s, b = town(sim, 1), at = (x, z) => [whole((mid.x + x) * M), whole((mid.z + z) * M)];
    for (const [arm, n, x, z] of [['sword', 18, -4, 0], ['bow', 14, 6, -3]]) army.addPlatoon(sim, b, arm, n, ...at(x, z), { rot: 0, level: 4 }); return { ticks: 30 };
  },
  /** A few houses put up in the middle: houses [type, x, z, turn], trees [x, z], roads [x, z, x, z] in metres */
  place: async (s) => {
    const [{ addBuilding }] = await sims(), { N, paintRoad } = await import('/src/sim/navgrid.js'), { sim, mid, o } = s, X = (x) => whole((mid.x + x) * M), Z = (z) => whole((mid.z + z) * M), cells = [];
    for (const kind of ['tree', 'rock']) for (const e of [...sim.all(kind)]) if (Math.hypot(e.x - X(0), e.z - Z(0)) < 24 * M) sim.remove(e);
    for (const [type, x, z, rot] of o.houses) addBuilding(sim, town(sim, 0), type, X(x), Z(z), rot, { variant: 1 });
    for (const [x, z] of o.trees ?? []) sim.add({ kind: 'tree', x: X(x), z: Z(z), rot: 0, size: 900, species: 'olive' });
    for (const [a, b, c, d] of o.roads ?? []) for (let i = 0; i <= 80; i++) for (const w of [-1, 0, 1]) cells.push(Math.round(mid.z + b + ((d - b) * i) / 80 + w) * N + Math.round(mid.x + a + ((c - a) * i) / 80));
    if (cells.length) paintRoad(sim, [...new Set(cells)], 1); if (o.folk) folk(s, o.folk);
  },
  /** The two creatures of the land fight in the middle; run: ticks into the fight */
  duel: (s) => {
    for (const p of [...s.sim.all('person')]) if (p.platoon) s.sim.remove(p); for (const q of [...s.sim.all('platoon')]) s.sim.remove(q); // no soldiers in the way
    const { sim, mid } = s, all = [...sim.all('creature')], a = all.find((c) => c.god === 0), b = all.find((c) => c.god === 1); Object.assign(a, { grow: 620, align: s.align, act: '', path: null }); Object.assign(b, { species: 'panda', grow: 600, align: -s.align, act: '', path: null });
    sim.move(a, whole((mid.x - 7) * M), whole(mid.z * M)); sim.move(b, whole((mid.x + 7) * M), whole(mid.z * M)); sim.command({ type: 'creatureUse', god: 0, target: b.id }); for (let i = 0; i < 300 && a.act !== 'duel'; i++) { sim.step(); s.world.stepped(); }
    if (s.o.folk) folk(s, s.o.folk); return { ticks: s.o.run ?? 60, x: (a.x + b.x) / 2 / M, z: (a.z + b.z) / 2 / M };
  },
  hand: (s) => { hand(s, s.o.hand ?? [0, 3, 0], s.o.pose ?? 'open', s.o); },
  /** Something in the hand. what: kind; if: field and value it must have */
  hold: (s) => { const e = nearest(s, s.o.what, (q) => !q.door && Object.entries(s.o.if ?? {}).every(([k, v]) => q[k] === v)); if (s.o.folk) folk(s, s.o.folk); hold(s, e, s.o.hand ?? [0, 5, 0], s.o); },
  load: (s) => { const h = hand(s, s.o.hand ?? [0, 4, 0], 'carry', s.o); Object.assign(s.sim.gods[0].hand, { res: s.o.res, amount: s.o.amount ?? 3000 }); return h && undefined; },
  /** The creature stands in the middle: grow permille, align like the god, anim: what it does, turn: 1/4096 */
  creature: (s) => {
    for (const e of [...s.sim.all('rock')]) if (Math.hypot(e.x / M - s.mid.x, e.z / M - s.mid.z) < 6) s.sim.remove(e); // nothing before its feet
    const c = own(s.sim), { grow = 600, species, anim = 'idle', turn = 0 } = s.o; Object.assign(c, { grow, align: s.align, anim, target: 0, act: '', path: null, until: s.sim.tick + 9000, rot: turn, carry: s.o.carry ? { res: s.o.carry, amount: 900 } : null, act: s.o.act2 ?? '' }); if (species) c.species = species;
    s.sim.move(c, whole(s.mid.x * M), whole(s.mid.z * M)); /* no sheep between its feet */ for (const a of [...s.sim.all('animal')]) { const dx = a.x / M - s.mid.x, dz = a.z / M - s.mid.z, d = Math.hypot(dx, dz) || 1, far = 6.5 + 0.1 * (a.id % 9); if (d < far) s.sim.move(a, whole((s.mid.x + (dx / d) * far) * M), whole((s.mid.z + (dz / d) * far) * M)); }
    if (s.o.folk) folk(s, s.o.folk); if (s.o.hand) hand(s, s.o.hand, s.o.pose ?? 'stroke', s.o);
  },
  /** The same animal young, half grown and grown up, side by side; somebody stands before it as a measure */
  ages: (s) => {
    const { sim, mid } = s, c = own(sim), rest = JSON.stringify(c), there = [[60, -6.6, 3.2], [450, -2, 1.6], [1000, 4.4, -1.5]];
    there.forEach(([grow, x, z], i) => { const { id: _id, ...same } = JSON.parse(rest), e = i ? sim.add(same) : c; Object.assign(e, { grow, align: s.align, anim: 'idle', act: '', thought: '', target: 0, path: null, until: sim.tick + 9000, rot: s.o.turn ?? 0, carry: null }); sim.move(e, whole((mid.x + x) * M), whole((mid.z + z) * M)); });
    if (s.o.folk) folk(s, s.o.folk);
  },
  /** Two armies run into each other, god 0 from the left */
  battle: async (s) => {
    const [, , army] = await sims(), { sim, mid } = s, x = whole(mid.x * M), z = whole(mid.z * M), [a, b] = [town(sim, 0), town(sim, 1)];
    const mine = [['sword', 24, -14, 0], ['bow', 14, -26, 4]].map(([arm, n, X, Z]) => army.addPlatoon(sim, a, arm, n, x + X * M, z + Z * M, { rot: 1024, level: 5 }));
    const foes = [['sword', 24, 14, 0], ['bow', 14, 26, -4]].map(([arm, n, X, Z]) => army.addPlatoon(sim, b, arm, n, x + X * M, z + Z * M, { rot: 3072, level: 4 }));
    mine.forEach((q, i) => sim.command({ type: 'order', god: 0, target: q.id, at: foes[i].id })); foes.forEach((q, i) => sim.command({ type: 'order', god: 1, target: q.id, at: mine[i].id })); return { ticks: s.o.run ?? 60 };
  },
  /** People set to work at the nearest thing of a kind, as a player does it: thing { kind, type }, men: how many, run: ticks they have been at it */
  crew: (s) => {
    const { sim, mid, o } = s, e = nearest(s, o.thing.kind, (q) => (!o.thing.type || q.type === o.thing.type) && (o.thing.kind !== 'tree' || q.size > 700)), home = town(sim, 0), grow = () => { if (o.ripe) Object.assign(e, { ripe: o.ripe, crop: 0 }); }, give = (type, more) => { sim.command({ type, god: 0, ...more }); sim.step(); s.world.stepped(); };
    const men = sim.list('person').filter((q) => q.town === home.id && sim.tick - q.born > 21600 && !q.disciple && !q.heldBy).slice(0, o.men ?? 6);
    for (const [i, q] of men.entries()) { const a = i * 2.4, x = whole(e.x + Math.sin(a) * ((e.w ?? 2000) / 2 + 900)), z = whole(e.z + Math.cos(a) * ((e.d ?? 2000) / 2 + 900)); give('hand', { x: q.x, z: q.z }); give('grab', { target: q.id }); give('hand', { x, z }); give('release', { x, y: sim.terrain.heightAt(x, z), z, vx: 0, vy: 0, vz: 0 }); }
    grow();
    s.then = () => (o.spots ?? []).forEach(([x, z, carries, rot = 0], i) => { const q = men[i % men.length]; Object.assign(q, { path: null, act: 'work', anim: carries ? 'walk' : 'dig', rot, carry: carries ? { res: carries, amount: 80 } : null, door: 0 }); delete q.door; sim.move(q, e.x + whole(x * M), e.z + whole(z * M)); });
    return { ticks: o.run ?? 400, x: o.stay ? undefined : e.x / M, z: o.stay ? undefined : e.z / M };
  },
};
/** Runs the act of a scene and lets the land live on */
export async function act(s) {
  // what an earlier picture left in the hand
  const h = s.sim.gods[0].hand, old = s.sim.get(h.holds); if (old) { delete old.heldBy; if (old.kind !== 'person') s.sim.remove(old); } Object.assign(h, { holds: 0, res: '', amount: 0 });
  for (const g of [...s.sim.all('group')]) { for (const id of g.people) s.sim.remove(s.sim.get(id)); s.sim.remove(g); }
  const got = (await ACTS[s.o.act](s)) ?? {};
  for (let i = 0; i < (got.ticks ?? 0); i++) { s.sim.step(); s.world.stepped(); if (i % 40 === 0) s.world.frame(0.1, 1); }
  s.then?.();
  if (s.o.then) await ACTS[s.o.then](s); // the hand comes last
  return got;
}
