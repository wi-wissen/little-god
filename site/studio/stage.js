// What the posed moments of the walkthrough have in common: people, things, the hand and the creature set where a picture needs them, in the world of the game.
// Every land has its own list of moments beside this file (beach.js, cove.js …), named as in MOMENTS of site/pictures.js; what all of them have is in views.js.
// A moment gets these tools and says where the camera stands: { at: [x, z], from, to: metres from `at`, the second number above the ground, fov, wait, steps }.

import { addBuilding, addPerson } from '/src/sim/town.js';
import { BUILDINGS, workOf } from '/src/sim/data/buildings.js';
import { layRoad } from '/src/sim/systems/nav.js';
import { sizeOf } from '/src/game/pick.js';
import { addPlatoon } from '/src/sim/systems/army/muster.js';

export const M = 1000, mm = (v) => Math.round(v * M);
/** Turn that looks from one place to another */
export const yawTo = (from, to) => (Math.round((Math.atan2(to[0] - from[0], to[1] - from[1]) * 2048) / Math.PI) + 4096) % 4096;

/** What the stages of all lands use. @param {any} sim fresh land */
function tools(sim) {
  const people = [...sim.all('person')], towns = [...sim.all('town')], town = towns[0], free = people.filter((p) => !p.named && (sim.tick - p.born) / 1200 > 18 && (sim.tick - p.born) / 1200 < 60), high = (x, z) => sim.terrain.heightAt(mm(x), mm(z)) / M;
  const k = {
    sim, town, creature: [...sim.all('creature')].find((c) => c.god === 0), beast: [...sim.all('creature')].find((c) => c.god > 0), table: [...sim.all('relic')].find((r) => r.relic === 'table'), named: (n) => [...sim.all('person')].find((p) => p.named === n),
    relic: (n) => [...sim.all('relic')].find((r) => r.relic === n), at: (n) => towns.find((t) => t.name === n),
    /** the next grown-up nobody has used yet, of a town (the own one) */ next: (sex, nth = 0, from = town) => free.splice(free.indexOf(free.filter((p) => p.town === from.id && (sex === undefined || p.sex === sex))[nth]), 1)[0],
    /** set down there, looking at a place, doing something */
    put(e, at, look, more = {}) { Object.assign(e, { act: 'idle', anim: 'stand', step: 0, path: null, carry: null, home: e.home, target: 0, ...more }); sim.move(e, mm(at[0]), mm(at[1])); if (look) e.rot = yawTo(at, look); e.door = undefined; return e; },
    high,
    /** set higher than the ground, on a seat; asked after put() */
    lift(e, up) { (k.loose ??= new Map()).set(e.id, { x: e.x / M, y: high(e.x / M, e.z / M) + up, z: e.z / M }); },
    /** the hand of the player carries it: x, z metres, up: its foot above the ground, grip: from there to the hand, look: turn of the hand to the viewer and its size */
    hold(e, at, up, grip = sizeOf(e).h, look = {}) { sim.move(e, mm(at[0]), mm(at[1])); e.path = null; const y = Math.max(0, high(at[0], at[1])) + up; k.hand = { visible: true, pose: 'grab', holding: e.id, x: at[0], y, z: at[1], at: { x: at[0], y: y + grip, z: at[1] }, ...look }; return e; },
    /** the open hand near a place */
    touch(at, up, pose = 'open', look = {}) { const y = high(at[0], at[1]) + up; k.hand = { visible: true, pose, holding: 0, x: at[0], y, z: at[1], at: { x: at[0], y, z: at[1] }, ...look }; },
    lion(at, look, anim, c = k.creature) { Object.assign(c, { leash: null, act: anim === 'eat' ? 'eat' : '', anim, path: null, target: 0, thought: '' }); sim.move(c, mm(at[0]), mm(at[1])); c.rot = yawTo(at, look); return c; },
    build: (type, x, z, rot = 0, more = {}, of = town) => addBuilding(sim, of, type, mm(x), mm(z), rot, more), villa: (x, z, rot = 0, more = {}) => k.build('villa', x, z, rot, more),
    /** a site, that share of it done */
    site: (type, x, z, rot, done) => k.build(type, x, z, rot, { site: { wood: BUILDINGS[type].wood, ore: BUILDINGS[type].ore, work: Math.round(workOf(type) * done) } }),
    /** a platoon ready in its rows, looking at a place; more: what its people do, e.g. { anim: 'walk' } */
    platoon(of, arm, n, at, look, more = {}) { const q = addPlatoon(sim, of, arm, n, mm(at[0]), mm(at[1]), { rot: yawTo(at, look) }), men = [...sim.all('person')].filter((p) => p.platoon === q.id); men.forEach((p) => Object.assign(p, { rot: q.rot, path: null }, more)); return { q, men }; },
    /** for `move` of a moment: those walk on, metres a second, while the clock runs; they start so far back that they end where they stand now */
    walk(list, speed, wait) { const go = (e, s) => sim.move(e, e.x + Math.round((Math.sin((e.rot * Math.PI) / 2048) * s) * M), e.z + Math.round(Math.cos((e.rot * Math.PI) / 2048) * s * M)); for (const e of list) go(e, -speed * wait); return () => { for (const e of list) go(e, speed * 0.1); }; },
    road: (...points) => layRoad(sim, points.map(([x, z]) => [mm(x), mm(z)])),
    rock: (at, size = 1000, more = {}) => sim.add({ kind: 'rock', x: mm(at[0]), z: mm(at[1]), size, rot: Math.round(at[0] * 777) % 4096, ...more }),
    food: (x, z) => sim.add({ kind: 'pile', x: mm(x), z: mm(z), res: 'food', amount: 500 }),
    /** trees, in the kind that this land makes of oaks; each [x, z] or [x, z, size 0 … 1] */
    trees(...spots) { for (const [x, z, size = 0.9] of spots) sim.add({ kind: 'tree', x: mm(x), z: mm(z), rot: Math.round(x * 991 + z * 577) % 4096, species: 'oak', size: Math.round(size * 1000) }); },
    /** things of the story as in world.py: 'ship', 'boat', 'jetty' …; turn in degrees */
    prop(type, x, z, turn = 0) { Object.defineProperty(sim, 'def', { configurable: true, writable: true, value: { ...sim.def, props: [...(sim.def.props ?? []), { type, x: mm(x), z: mm(z), rot: Math.round((turn * 4096) / 360) }] } }); },
    /** nobody else near a place: they step aside */
    clear(at, r) { for (const p of people) { const dx = p.x / M - at[0], dz = p.z / M - at[1], d = Math.hypot(dx, dz) || 1; if (d < r) sim.move(p, mm(at[0] + (dx / d) * (r + 2)), mm(at[1] - Math.abs(dz / d) * (r + 2))); } },
    /** felled trees and carried away rocks: a free view */
    fell(at, r, kinds = ['tree']) { for (const kind of kinds) for (const e of [...sim.all(kind)]) if (Math.hypot(e.x / M - at[0], e.z / M - at[1]) < r) sim.remove(e); },
    /** two creatures at each other: what the first and the second do */
    duel(at, one = 'punch', other = 'block', a = k.creature, b = k.beast, apart = 4) { k.lion([at[0] - apart, at[1]], at, one, a); k.lion([at[0] + apart, at[1]], at, other, b); for (const [c, foe] of [[a, b], [b, a]]) Object.assign(c, { act: 'duel', target: foe.id, fight: { foe: foe.id, stamina: 1000, move: '', open: 0 } }); },
    /** in the air on its way: metres above the ground */
    fly(e, at, up) { sim.move(e, mm(at[0]), mm(at[1])); Object.assign(e, { fly: 1, y: mm(high(at[0], at[1]) + up), vx: 0, vy: 0, vz: 0, path: null }); return e; },
    guest: (name, years, sex, of, more = {}) => { const p = addPerson(sim, of, of.x, of.z, { days: years / 4 /* four years a day */, sex, named: name, ...more }); people.push(p); return p; },
    /** rows of the story that are over, so many seconds ago: what they leave behind in the land is there */
    tell(ids, ago = 100) { for (const id of ids) Object.assign(sim.sys.goals.rows[id], { s: 2, at: Math.max(0, sim.tick - ago * 10) }); },
    /** rows that have begun and wait for the player */
    open(...ids) { for (const id of ids) Object.assign(sim.sys.goals.rows[id], { s: 1, at: sim.tick }); },
    /** somebody who comes only for this picture, years old, of the people of a town; stands still */
    extra(age, sex, at, look, more = {}, of = town) { const p = addPerson(sim, of, of.x, of.z, { days: age / 4 + (sim.tick % 4800) / 4800, sex }); Object.assign(p, { extra: { act: 'stand', at: [], i: 0, until: 0 } }); return k.put(p, at, look, more); },
    /** worshippers on their knees around an altar, from one angle to another (0 south, a quarter turn east) */
    pray(ALTAR, n, a0, a1, r = 7.6) { for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / (n - 1), d = r + (i % 2) * 1.5; k.put(k.next(), [ALTAR[0] + Math.sin(a) * d, ALTAR[1] + Math.cos(a) * d], ALTAR, { act: 'work', anim: 'pray', job: 'worshipper', disciple: 1 }); } },
  };
  return k;
}

/** How grown the creature is on arrival, permille: the good lion and the evil penguin of a campaign played through */
const GROWN = { beach: [0, 0], cove: [29, 127], fjell: [111, 196], highfjell: [247, 330], blossom: [409, 499], lake: [613, 593], black: [784, 783], lindra: [979, 945] };

/** Makes the land new and poses the moment. @param {any} g the game @param {string} land @param {string} name @param {number} good 0 … 1: whose creature it is
 * @returns {Promise<any>} camera as in shoot() of scenes.js, with `hand`, `wait`: seconds until a movement is where it looks best, `steps`: of the simulation, seen by the picture */
export async function pose(g, land, name, good = 1) {
  const [{ STAGES }, { VIEWS }] = await Promise.all([land, 'views'].map((f) => import(`/site/studio/${f}.js`))), sim = new g.sim.constructor({ land, seed: 1, options: { story: 1 } }); for (let i = 0; i < 60; i++) sim.step();
  g.sim = sim; for (const b of sim.all('building')) b.hearth = undefined; // no signs over the houses of land 1
  const k = tools(sim), evil = good < 0.5; if (k.creature) Object.assign(k.creature, { species: evil ? 'penguin' : 'lion', grow: GROWN[land][+evil] });
  const view = (STAGES[name] ?? VIEWS[name])(k); return { ...view, hand: { ...k.hand, loose: k.loose }, held: !!k.hand };
}
