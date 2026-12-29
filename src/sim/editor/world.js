// A world made in the editor. It has two halves that are only written down together:
//   world  plain data that is never changed, only replaced: { v, name, about, from, seed, style, snow, shapes, volcano, atmosphere, weather, things, next, story }
//          story: the text of its mission.py; from: the land of ours it was made of (its deeds and numbers stay within reach of the story) or ''
//   grids  { base, heights, paint }: heights in mm on the 2 m grid as the shapes give them (base) and as they were formed by hand;
//          paint: 0 nothing, 1 trodden path, 2 paved road on cells of 1 m
// The document (JSON) holds the shapes and what differs from them. Whatever comes from outside goes through readWorld() and is checked
// piece by piece, so a damaged or foreign document can never reach the simulation. Lengths in mm, angles in 1/4096 turns.
//
// things: { id, kind, x, z, … }
//   town   name, god (0 own, 1 … 3 rivals, −1 nobody), people, size, rot, n (inhabitants), stock?, threshold?, buildings? (a plan of its own),
//          mind and skill (rivals; mind '': only the story moves him), seat 1: meant for another person; the computer plays it as long as nobody
//          sits there; called (name of the god), unlocked; beast { x, z, grow, … } his creature, 0: none.
//          Seen from its centre and turned with it: walls [{ type, points, gate? }], armies [{ arm, n, level, x, z, rot }], folk [{ name, age, sex, x, z }]
//   guest  name, age, sex: somebody who belongs to no town
//   tree   species, size    rock  size, name?, ore? 0    herd  species, n    relic  relic    place  name    prop  type, rot (only to be seen)

import { SIZE, HIGHEST, LOWEST, GRID, SHAPES, generate } from '../terrain.js';
import { M, TICKS_PER_SECOND } from '../fixed.js';
import { Hasher } from '../hash.js';
import { ANIMALS, HERD } from '../data/animals.js';
import { ARMS } from '../data/army.js';
import { currentPlan } from '../saveVersion.js';
import { BUILDINGS } from '../data/buildings.js';
import { CREATURE } from '../data/creature.js';
import { NATURE, TREE_SPECIES } from '../data/nature.js';
import { PEOPLES } from '../data/peoples.js';
import { MINDS } from '../data/rival.js';
import { PRICES } from '../data/tribute.js';
import { WEATHER } from '../data/weather.js';
import { SIZES } from './plans.js';
import { pack, unpack } from './pack.js';

export const WORLD_VERSION = 2;
/** Steps from version n to n + 1: (document) → document */
const MIGRATIONS = { 1: (d) => ({ ...d, v: 2, from: '', volcano: null, atmosphere: null }) };
/** Our own lands a world can be made of */
export const OURS = ['beach', 'cove', 'fjell', 'highfjell', 'blossom', 'lake', 'black', 'lindra'];
/** Cells of 1 m per side of the painted ground */
export const PAINT = SIZE / M;
export { PEOPLES };
export const STYLES = ['meadow', 'beach', 'cove', 'fjell', 'blossom', 'lake', 'black', 'lindra', 'savanna'];
export const SPECIES = TREE_SPECIES, RELICS = ['table', 'bowl', 'spoon', 'bench', 'sign', 'drum', 'snowman', 'letter', 'mirror', 'boat', 'pillows', 'pot', 'ladder', 'keystone'];
export const PROPS = ['boat'], KINDS = ['town', 'tree', 'rock', 'herd', 'relic', 'place', 'prop', 'guest'];
export const LIMITS = { trees: NATURE.maxTrees, rocks: 300, animals: HERD.max, towns: 12, rivals: 3, people: [0, 200], places: 100, guests: 20, walls: 24, armies: 12, folk: 12, props: 40, weather: 24, seconds: [60, 3600], name: 40, about: 400, shapes: 200, points: 60, corners: 400, buildings: 80, text: 400_000, story: 200_000 };
/** Names are keys of tables in the simulation, so words that every JavaScript object knows (constructor, toString …) are none. */
export const isName = (v) => /^[A-Za-z]\w{0,29}$/.test(v) && !(v in Object.prototype);

export class WorldError extends Error { constructor(code, params = {}) { super(`${code} ${JSON.stringify(params)}`); this.name = 'WorldError'; this.code = code; this.params = params; } }

/** Nothing but sea */
export const emptyWorld = (more = {}) => ({ v: WORLD_VERSION, name: '', about: '', from: '', seed: 1, style: 'meadow', snow: 0, shapes: [], volcano: null, atmosphere: null, weather: [], things: [], next: 1, story: '', ...more });
/** Grids of a world on which nothing was done by hand yet */
export function gridsOf({ shapes, seed }) {
  const base = generate({ seed, shapes }).heights;
  return { base, heights: base.slice(), paint: new Uint8Array(PAINT * PAINT) };
}

// ---------- document ----------

/** @returns {any} plain JSON that readWorld() understands */
export function writeWorld(world, { base, heights, paint }) { return { ...world, ground: pack(heights, base), paint: pack(paint) }; }

/** Fingerprint of a document, everywhere the same. How it is called and described does not count. */
export function hashOf({ v, from, seed, style, snow, shapes, volcano, atmosphere, weather, things, story, ground, paint }) {
  return new Hasher().value({ v, from, seed, style, snow, shapes, volcano, atmosphere, weather, things, story, ground, paint }).value32.toString(16).padStart(8, '0');
}

const bad = (what, value) => { throw new WorldError('damaged', { what, value: String(typeof value === 'object' ? JSON.stringify(value) : value).slice(0, 40) }); };
const whole = (v, what, lo, hi) => (Number.isSafeInteger(v) && v >= lo && v <= hi ? v + 0 : bad(what, v));
const text = (v, what, most) => (typeof v === 'string' && v.length <= most ? v : bad(what, v));
const one = (v, what, all) => (typeof v === 'string' && all.includes(v) ? v : bad(what, v));
const list = (v, what, most) => (Array.isArray(v) && v.length <= most ? v : bad(what, v));
const name = (v) => (typeof v === 'string' && isName(v) ? v : bad('name', v));
const maybe = (o, k, read) => (o[k] === undefined ? {} : { [k]: read(o[k]) });
/** Places may lie outside (the check says so), but not anywhere */
const place = (v) => whole(v, 'place', -SIZE, 2 * SIZE), turn = (v) => whole(v, 'rot', 0, 4095);

/** Fields of the shapes in mm: [least, most]; what a shape needs is in NEEDS. */
const FIELDS = { r: [1, SIZE], h: [-HIGHEST, HIGHEST], y: [LOWEST, HIGHEST], depth: [0, -LOWEST], fray: [0, SIZE], beach: [1, SIZE], cell: [M, SIZE], edge: [1, SIZE], rough: [0, 1000], gap: [M, SIZE], long: [M, SIZE], knoll: [0, HIGHEST], dell: [0, HIGHEST], steps: [0, 30], step: [M, HIGHEST], force: [0, 4000], creep: [0, 1000] };
const NEEDS = { island: 'r h', hills: 'h cell', mountain: 'r h', ridge: 'r h', rolling: 'h long', massif: 'r h', erode: '', ledges: '', valley: 'r depth', dunes: 'r h gap', terrace: 'r step', flow: 'r h', plateau: 'r y', flat: 'r y', bay: 'r depth', lake: 'r depth', river: 'r depth', cliff: 'r h' };
function shape(s) {
  const type = one(s?.type, 'shape', Object.keys(SHAPES)), out = { type: type === 'flat' ? 'plateau' : type };
  if (!['hills', 'rolling', 'erode', 'ledges'].includes(type)) {
    if (s.points && type !== 'island') out.points = list(s.points, 'points', LIMITS.points).map((p) => [place(p?.[0]), place(p?.[1])]); else Object.assign(out, { x: place(s.x), z: place(s.z) });
    if (out.points?.length === 0) bad('points', s.points);
  }
  for (const k in FIELDS) if (s[k] !== undefined) out[k] = whole(s[k], k, ...FIELDS[k]);
  for (const k of NEEDS[type].split(' ').filter(Boolean)) if (out[k] === undefined) bad(k, s[k]);
  return out;
}

/** Every point of the ground asks every corner of every shape, so all lines together have to stay short */
function shapes(all) {
  const out = list(all, 'shapes', LIMITS.shapes).map(shape), corners = out.reduce((n, s) => n + (s.points?.length ?? 0), 0);
  return corners <= LIMITS.corners ? out : bad('points', corners);
}

const point = (p) => [place(list(p, 'point', 2)[0]), place(p[1])];
const yes = (v) => whole(v, 'flag', 1, 1);
const age = (v) => whole(v, 'age', 1, 120), sex = (v) => whole(v, 'sex', 0, 1);
/** A volcano and what only the eye sees of it */
const volcano = (v) => ({ x: place(v.x), z: place(v.z), vents: list(v.vents, 'vents', 12).map(point), lanes: list(v.lanes, 'lanes', 8).map((l) => ({ name: name(l?.name), points: list(l.points, 'lanes', LIMITS.points).map(point) })), ...maybe(v, 'dry', yes) });
const atmosphere = (a) => ({ ash: whole(a.ash, 'ash', 0, 1000), vents: list(a.vents, 'vents', 12).map((v) => ({ x: place(v?.x), z: place(v.z), power: whole(v.power, 'power', 0, 1000) })) });
const wall = (w) => ({ type: one(w?.type, 'wall', ['wall', 'strongWall']), points: list(w.points, 'wall', LIMITS.points).map(point), ...maybe(w, 'gate', point) });
const army = (a) => ({ arm: one(a?.arm, 'arm', Object.keys(ARMS)), n: whole(a.n, 'n', 1, 60), level: whole(a.level, 'level', 1, 10), x: place(a.x), z: place(a.z), rot: turn(a.rot) });
const person = (p) => ({ name: name(p?.name), age: age(p.age), sex: sex(p.sex), x: place(p.x), z: place(p.z) });
const beast = (b) => (b === 0 ? 0 : {
  x: place(b?.x), z: place(b.z), grow: whole(b.grow, 'grow', 0, 1000), ...maybe(b, 'tied', yes), ...maybe(b, 'species', (v) => one(v, 'species', CREATURE.allSpecies)), ...maybe(b, 'name', (v) => text(v, 'name', 40)),
  ...maybe(b, 'muscle', (v) => whole(v, 'muscle', 0, 1000)), ...maybe(b, 'stay', (v) => whole(v, 'stay', 1, SIZE)),
});
const extras = (more) => { const { w, d, storeys, ripe, tag } = more, out = { ...maybe({ w }, 'w', (v) => whole(v, 'w', M, 60 * M)), ...maybe({ d }, 'd', (v) => whole(v, 'd', 100, 60 * M)), ...maybe({ storeys }, 'storeys', (v) => whole(v, 'storeys', 1, 12)), ...maybe({ ripe }, 'ripe', (v) => whole(v, 'ripe', 0, 1000)), ...maybe({ tag }, 'tag', name) }; if ((w === undefined) !== (d === undefined)) bad('w', w); return out; };

const READ = {
  town: (t) => ({
    name: name(t.name), god: whole(t.god, 'god', -1, LIMITS.rivals), people: one(t.people, 'people', PEOPLES), size: one(t.size, 'size', SIZES), rot: turn(t.rot), n: whole(t.n, 'n', ...LIMITS.people),
    ...maybe(t, 'threshold', (v) => whole(v, 'threshold', 0, 10_000_000)), ...maybe(t, 'stock', (v) => list(v, 'stock', 3).map((n) => whole(n, 'stock', 0, 1_000_000))),
    ...maybe(t, 'buildings', (v) => list(v, 'buildings', LIMITS.buildings).map((b) => {
      const [type, x, z, rot = 0, more] = list(b, 'building', 5), half = (n) => (whole(typeof n === 'number' ? n * 2 : n, 'building', -400, 400) / 2);
      return [one(currentPlan(type), 'building', Object.keys(BUILDINGS).filter((k) => k !== 'centre')), half(x), half(z), turn(rot), ...(more ? [extras(more)] : [])];
    })),
    ...maybe(t, 'walls', (v) => list(v, 'walls', LIMITS.walls).map(wall)), ...maybe(t, 'armies', (v) => list(v, 'armies', LIMITS.armies).map(army)), ...maybe(t, 'folk', (v) => list(v, 'folk', LIMITS.folk).map(person)),
    ...(t.god >= 0 ? maybe(t, 'beast', beast) : {}),
    ...(t.god > 0 ? { mind: one(t.mind, 'mind', ['', ...Object.keys(MINDS)]), ...maybe(t, 'called', name), ...maybe(t, 'unlocked', (v) => list(v, 'unlocked', 80).map((k) => one(k, 'unlocked', Object.keys(PRICES)))), skill: whole(t.skill, 'skill', 0, 2), ...maybe(t, 'seat', (v) => whole(v, 'seat', 1, 1)) } : {}),
  }),
  tree: (t) => ({ species: one(t.species, 'species', SPECIES), size: whole(t.size, 'size', 100, 1000) }),
  rock: (t) => ({ size: whole(t.size, 'size', 400, 1600), ...maybe(t, 'name', name), ...maybe(t, 'ore', (v) => whole(v, 'ore', 0, 0)) }),
  herd: (t) => ({ species: one(t.species, 'animal', Object.keys(ANIMALS)), n: whole(t.n, 'n', 1, HERD.most) }),
  relic: (t) => ({ relic: one(t.relic, 'relic', RELICS) }),
  place: (t) => ({ name: name(t.name) }),
  prop: (t) => ({ type: one(t.type, 'prop', PROPS), rot: turn(t.rot) }),
  guest: (t) => ({ name: name(t.name), age: age(t.age), sex: sex(t.sex) }),
};
/** A thing with all its fields checked and nothing else. */
export const readThing = (t) => ({ id: whole(t?.id, 'id', 1, 1e9), kind: one(t.kind, 'kind', KINDS), x: place(t.x), z: place(t.z), ...READ[t.kind](t) });

/** Is there room for more of a kind? Counts what the limits speak of. */
export function full(things, t) {
  const same = things.filter((o) => o.kind === t.kind);
  if (t.kind === 'herd') return same.reduce((n, h) => n + h.n, t.n) > LIMITS.animals;
  if (t.kind === 'relic') return false;
  return same.length >= { town: LIMITS.towns, tree: LIMITS.trees, rock: LIMITS.rocks, place: LIMITS.places, prop: LIMITS.props, guest: LIMITS.guests }[t.kind];
}

/** A document of an older version → the same in the present one */
export function lift(d) { while (d?.v < WORLD_VERSION && MIGRATIONS[d.v]) d = MIGRATIONS[d.v](d); return d; }

/** @param {any} input document (JSON, already parsed) @returns {{ world: any, grids: any }} throws WorldError */
export function readWorld(input) {
  let d = input;
  if (!d || typeof d !== 'object' || Array.isArray(d)) bad('document', d);
  if (Number.isSafeInteger(d.v) && d.v > WORLD_VERSION) throw new WorldError('newer', { version: d.v });
  d = lift(d);
  if (d.v !== WORLD_VERSION) bad('version', d.v);
  const things = [], ids = new Set();
  for (const raw of list(d.things, 'things', 3000)) {
    const t = readThing(raw);
    if (ids.has(t.id)) bad('id', t.id);
    if (full(things, t)) throw new WorldError('full', { kind: t.kind });
    ids.add(t.id); things.push(t);
  }
  const world = {
    v: WORLD_VERSION, name: text(d.name, 'name', LIMITS.name), about: text(d.about, 'about', LIMITS.about), from: one(d.from, 'from', ['', ...OURS]), seed: whole(d.seed, 'seed', 0, 0x7fffffff), style: one(d.style, 'style', STYLES), snow: whole(d.snow, 'snow', 0, 200 * M),
    shapes: shapes(d.shapes), volcano: d.volcano === null ? null : volcano(d.volcano ?? {}), atmosphere: d.atmosphere === null ? null : atmosphere(d.atmosphere ?? {}),
    weather: list(d.weather, 'weather', LIMITS.weather).map((w) => ({ kind: one(w?.kind, 'weather', Object.keys(WEATHER.kinds)), strength: whole(w.strength, 'strength', 0, 1000), seconds: whole(w.seconds, 'seconds', ...LIMITS.seconds) })),
    things, next: whole(d.next, 'next', things.reduce((n, t) => Math.max(n, t.id), 0) + 1, 1e9), story: text(d.story, 'story', LIMITS.story),
  };
  const ground = unpack(text(d.ground, 'ground', LIMITS.text), GRID * GRID), paint = unpack(text(d.paint, 'paint', LIMITS.text), PAINT * PAINT);
  if (!ground || !paint) bad('ground', '');
  const grids = gridsOf(world);
  for (let k = 0; k < ground.length; k++) if (ground[k]) { const h = grids.base[k] + ground[k]; if (h < LOWEST || h > HIGHEST) bad('ground', h); grids.heights[k] = h; }
  for (let k = 0; k < paint.length; k++) if (paint[k]) grids.paint[k] = whole(paint[k], 'paint', 0, 2);
  return { world, grids };
}

/** Weather of a world for the table of the simulation (data/weather.js) */
export const climateOf = (world) => (world.weather.length ? { plan: world.weather.map((w) => ({ kind: w.kind, strength: w.strength, ticks: w.seconds * TICKS_PER_SECOND })) } : { mix: { clear: 40, cloudy: 22, rain: 18, storm: 7, fog: 13 } });
