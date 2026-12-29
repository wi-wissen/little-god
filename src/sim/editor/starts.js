// What a new world can begin with: the empty sea, a round island, an island of the free play made by chance, or one of our own lands as it
// lies there. A land is built like for a game and then read back, so it does not matter in which language it was written. Its story comes
// along as text (story.js puts its lines into it), its deeds and numbers through the field `from`. Only what the
// player would bring along from earlier lands stays behind.

import { M, TRIG, clamp, dist2, icos, idiv, isin } from '../fixed.js';
import { Sim } from '../sim.js';
import { TICKS_PER_SECOND } from '../fixed.js';
import { HERD } from '../data/animals.js';
import { YEAR } from '../data/people.js';
import { PRICES } from '../data/tribute.js';
import { WALL } from '../data/influence.js';
import { BUILDINGS } from '../data/buildings.js';
import { CLIMATE } from '../data/weather.js';
import { layout } from '../lands/skirmish.js';
import { LANDS, LAND_ORDER } from '../lands/index.js';
import { menOf } from '../systems/army.js';
import { sourceOf } from '../scripting/sources.js';
import { place } from './edit.js';
import { withTexts } from './story.js';
import { LIMITS, PEOPLES, PROPS, RELICS, SPECIES, emptyWorld, gridsOf, readWorld, writeWorld } from './world.js';

export const STARTS = ['island', 'chance', 'sea', ...LAND_ORDER];
const C = 256 * M, fine = (v) => Math.round(v / 100) * 100;
/** Not among the buildings of the plan */
const LEFT = new Set(['centre', 'wall', 'strongWall', 'gate']);

/** The pieces of the walls of a town → the lines they were drawn as, seen from its centre: [{ type, points, gate? }] */
export function wallsOf(town, pieces) {
  const runs = [], out = [];
  for (const p of pieces) {
    const run = runs.at(-1), last = run?.at(-1), step = p.w - WALL.lap;
    if (last && last.rot === p.rot && last.w === p.w && Math.abs(Math.sqrt(dist2(last.x, last.z, p.x, p.z)) - step) < 60) run.push(p); else runs.push([p]);
  }
  for (const run of runs) {
    const [a] = run, z = run.at(-1), long = a.w - WALL.lap, n = run.length - 1;
    // Half a piece beyond the first and the last one
    const dx = n ? (z.x - a.x) / n / 2 : (isin(a.rot + 1024) * long) / TRIG / 2, dz = n ? (z.z - a.z) / n / 2 : (icos(a.rot + 1024) * long) / TRIG / 2;
    const from = [fine(a.x - dx - town.x), fine(a.z - dz - town.z)], to = [fine(z.x + dx - town.x), fine(z.z + dz - town.z)];
    const gate = run.find((p) => p.type === 'gate'), type = (run.find((p) => p.type !== 'gate') ?? { type: 'wall' }).type, before = out.at(-1), end = before?.points.at(-1);
    if (before && before.type === type && end[0] === from[0] && end[1] === from[1] && !(before.gate && gate)) before.points.push(to); else out.push({ type, points: [from, to] });
    if (gate) out.at(-1).gate = [fine(gate.x - town.x), fine(gate.z - town.z)];
  }
  return out;
}
/** Somebody with a name */
const figure = (sim, p) => ({ name: p.named, age: clamp(Math.round((sim.tick - p.born) / YEAR), 1, 120), sex: p.sex });

/** What stands in a new game → things */
function thingsOf(sim) {
  const out = [], add = (t) => out.push({ id: out.length + 1, ...t }), herds = new Map(), used = new Map();
  let animals = 0;
  for (const t of sim.all('town')) {
    const god = t.god < 0 ? -1 : t.god, rival = sim.gods[god]?.rival;
    let n = 0;
    for (const p of sim.all('person')) if (p.town === t.id && !p.named && !p.platoon) n++;
    const folk = [...sim.all('person')].filter((p) => p.town === t.id && p.named).map((p) => ({ ...figure(sim, p), x: fine(p.x - t.x), z: fine(p.z - t.z) }));
    const armies = [...sim.all('platoon')].filter((q) => q.town === t.id).map((q) => ({ arm: q.arm, n: menOf(sim, q).length, level: q.level, x: fine(q.x - t.x), z: fine(q.z - t.z), rot: q.rot }));
    const walls = wallsOf(t, [...sim.all('building')].filter((b) => b.town === t.id && b.type !== 'centre' && LEFT.has(b.type))), first = ![...sim.all('town')].some((o) => o.id < t.id && o.god === t.god), g = sim.gods[god], c = first && god >= 0 ? [...sim.all('creature')].find((o) => o.god === god) : null;
    const beast = c ? { x: fine(c.x - t.x), z: fine(c.z - t.z), grow: c.grow, ...(god ? { species: c.species, ...(c.name ? { name: c.name } : {}), ...(c.muscle ? { muscle: c.muscle } : {}), ...(c.leash ? { stay: c.leash.r } : {}) } : c.leash ? { tied: 1 } : {}) } : 0;
    const tags = sim.sys.goals?.tags ?? {};
    const buildings = [...sim.all('building')].filter((b) => b.town === t.id && !LEFT.has(b.type)).slice(0, LIMITS.buildings).map((b) => {
      const def = BUILDINGS[b.type], half = (v) => Math.round((v * 2) / M) / 2;
      const more = { ...(b.w !== def.w || b.d !== def.d ? { w: b.w, d: b.d } : {}), ...(b.storeys > 1 ? { storeys: b.storeys } : {}), ...(b.ripe ? { ripe: b.ripe } : {}), ...(tags[b.id] ? { tag: tags[b.id] } : {}) };
      return [b.type, half(b.x - t.x), half(b.z - t.z), b.rot, ...(Object.keys(more).length ? [more] : [])];
    });
    add({ kind: 'town', name: t.name, god, people: PEOPLES.includes(t.people) ? t.people : 'lindra', size: n > 26 ? 'large' : n > 12 ? 'medium' : 'small', rot: 0, x: fine(t.x), z: fine(t.z), n: clamp(n, ...LIMITS.people), stock: [t.stock.food, t.stock.wood, t.stock.ore], buildings,
      ...(t.threshold === undefined ? {} : { threshold: t.threshold }), ...(walls.length ? { walls } : {}), ...(armies.length ? { armies } : {}), ...(folk.length ? { folk } : {}), ...(god >= 0 ? { beast } : {}),
      ...(god > 0 ? { mind: rival?.mind ?? '', skill: rival?.skill ?? 0, ...(/^[A-Za-z]\w{0,29}$/.test(g.name ?? '') ? { called: g.name } : {}), ...(g.unlocked.length ? { unlocked: g.unlocked.filter((k) => Object.hasOwn(PRICES, k)) } : {}) } : {}) });
  }
  for (const [name, p] of Object.entries(sim.def.places ?? {})) if (![...sim.all('town')].some((t) => t.name === name) && /^[A-Za-z]\w{0,29}$/.test(name)) add({ kind: 'place', name, x: fine(p.x), z: fine(p.z) });
  for (const p of sim.all('person')) if (p.named && !p.town) add({ kind: 'guest', ...figure(sim, p), x: fine(p.x), z: fine(p.z) });
  for (const r of sim.all('relic')) if (RELICS.includes(r.relic)) add({ kind: 'relic', relic: r.relic, x: fine(r.x), z: fine(r.z) });
  for (const p of sim.def.props ?? []) if (PROPS.includes(p.type)) add({ kind: 'prop', type: p.type, rot: p.rot ?? 0, x: fine(p.x), z: fine(p.z) });
  for (const a of sim.all('animal')) { const key = `${a.species}:${a.home?.join() ?? ''}`; if (!herds.has(key)) herds.set(key, []); herds.get(key).push(a); }
  for (const list of herds.values()) {
    const n = Math.min(list.length, HERD.most, LIMITS.animals - animals);
    if (n < 1) continue;
    animals += n;
    add({ kind: 'herd', species: list[0].species, n, x: fine(idiv(list.reduce((s, a) => s + a.x, 0), list.length)), z: fine(idiv(list.reduce((s, a) => s + a.z, 0), list.length)) });
  }
  for (const kind of ['rock', 'tree']) for (const e of sim.all(kind)) {
    used.set(kind, (used.get(kind) ?? 0) + 1);
    if (used.get(kind) > (kind === 'tree' ? LIMITS.trees : LIMITS.rocks)) break;
    add(kind === 'tree' ? { kind, species: SPECIES.includes(e.species) ? e.species : 'oak', size: e.size, x: fine(e.x), z: fine(e.z) } : { kind, size: clamp(e.size, 400, 1600), ...(e.named ? { name: e.named } : {}), ...(e.ore === 0 ? { ore: 0 } : {}), x: fine(e.x), z: fine(e.z) });
  }
  return out;
}

const volcanoOf = (v) => ({ x: v.x, z: v.z, vents: v.vents.map((p) => [p.x, p.z]), lanes: Object.entries(v.lanes).map(([name, points]) => ({ name, points })), ...(v.dry ? { dry: 1 } : {}) });
const airOf = (a) => ({ ash: Math.round(a.ash * 1000), vents: a.vents.map((v) => ({ x: v.x, z: v.z, power: Math.round(v.power * 1000) })) });

/**
 * @param {string} from one of STARTS @param {{ seed?: number, options?: any }} [o] seed and options of a chance island (lands/skirmish.js)
 * @returns {{ world: any, grids: any }}
 */
export function startWorld(from, { seed = 1, options = { size: 1, villages: 2 }, texts } = {}) {
  let world;
  if (from === 'sea') world = emptyWorld({ seed });
  else if (from === 'island') {
    world = emptyWorld({ seed, shapes: [{ type: 'island', x: C, z: C, r: 170 * M, h: 4 * M, fray: 26 * M, beach: 56 * M }, { type: 'hills', h: 7 * M, cell: 64 * M }, { type: 'plateau', x: C, z: C, r: 50 * M, y: 5 * M, edge: 30 * M }] });
    world = place(world, { kind: 'town', god: 0, x: C, z: C }).world;
  } else {
    const chance = from === 'chance', land = chance ? 'skirmish' : from, sim = new Sim({ land, seed, options: chance ? options : { story: 1 } }), { terrain } = sim.def;
    const things = thingsOf(sim);
    world = emptyWorld({ seed: chance ? seed : terrain.seed ?? seed, shapes: chance ? layout(seed, options).shapes : terrain.shapes, style: chance ? 'meadow' : sim.def.look?.style ?? 'meadow', snow: terrain.snow ?? 0, things, next: things.length + 1, ...(chance ? {} : { from, story: texts ? withTexts(sourceOf(from, 'mission'), `l${sim.def.no}`, texts) : sourceOf(from, 'mission'), volcano: sim.def.volcano ? volcanoOf(sim.def.volcano) : null, atmosphere: sim.def.atmosphere ? airOf(sim.def.atmosphere) : null }),
      weather: (CLIMATE[land]?.plan ?? []).map((p) => ({ kind: p.kind, strength: p.strength, seconds: idiv(p.ticks, TICKS_PER_SECOND) })) });
  }
  // Once through the document: whatever a land holds that a world cannot keep shows here and not when it is opened again
  return readWorld(writeWorld(world, gridsOf(world)));
}

/** A place that came along with one of our lands: its name is a word of the script (Pspare), not one a player has given. @param {any} world @param {any} t thing */
export const ofScript = (world, t) => t.kind === 'place' && !!world.from && !!LANDS[world.from]?.places?.[t.name];
