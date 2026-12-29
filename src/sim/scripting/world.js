// The commands of a world.py: what the land looks like (read once, without a world) and what is put into it (functions with @build,
// for every new game). Lengths in metres, angles in degrees; the simulation gets whole millimetres and 1/4096 turns.

import { DAY, M } from '../fixed.js';
import { SCRIPTS } from '../data/scripts.js';
import { ANIMALS } from '../data/animals.js';
import { CREATURE } from '../data/creature.js';
import { YEAR } from '../data/people.js';
import { addCompanion, addPlayer, addRival, addSettlement, addWall, ashore, inhabit } from '../lands/parts.js';
import { addHerd } from '../systems/animals.js';
import { addPlatoon } from '../systems/army.js';
import { addCreature, maxHp } from '../systems/creature.js';
import { kindleGround } from '../systems/fire.js';
import { plantRock, plantTree, scatter } from '../systems/flora.js';
import { tag } from '../systems/goals/world.js';
import { layRoad } from '../systems/nav.js';
import { addNamed } from '../systems/people.js';
import { addRelic } from '../systems/relics.js';
import { addBuilding } from '../town.js';
import { angle, bind, length, list, oneOf, real, string, whole, word, written } from './args.js';
import { describing, symbol } from './ask.js';
import { gameError, machine } from './machine.js';

/** Shapes of systems/terrain.js: what they are measured by. Without `where` they cover the whole land. */
const SHAPES = {
  island: ['where', 'r', 'h', 'fray', 'beach'], hills: ['h', 'cell'], plateau: ['where', 'r', 'y', 'edge', 'fray', 'cell'], mountain: ['where', 'r', 'h', 'cell', 'rough'], ridge: ['where', 'r', 'h', 'cell', 'rough'],
  rolling: ['h', 'long', 'knoll', 'cell', 'dell'], massif: ['where', 'r', 'h', 'cell', 'rough'], erode: ['steps', 'force', 'creep'], ledges: ['step', 'force'], valley: ['where', 'r', 'depth', 'edge', 'fray', 'cell'],
  dunes: ['where', 'r', 'h', 'gap', 'edge', 'fray', 'cell'], terrace: ['where', 'r', 'step', 'edge', 'fray', 'cell'], flow: ['where', 'r', 'h', 'edge', 'fray', 'cell'],
  bay: ['where', 'r', 'depth', 'edge', 'fray', 'cell'], lake: ['where', 'r', 'depth', 'edge', 'fray', 'cell'], river: ['where', 'r', 'depth', 'edge', 'fray', 'cell'], cliff: ['where', 'r', 'h', 'edge', 'fray', 'cell'],
};
const NEEDS = { island: ['r', 'h'], hills: ['h', 'cell'], plateau: ['r', 'y'], mountain: ['r', 'h'], ridge: ['r', 'h'], rolling: ['h', 'long'], massif: ['r', 'h'], erode: [], ledges: [], valley: ['r', 'depth'], dunes: ['r', 'h', 'gap'], terrace: ['r', 'step'], flow: ['r', 'h'], bay: ['r', 'depth'], lake: ['r', 'depth'], river: ['r', 'depth'], cliff: ['r', 'h'] };
/** Numbers that are no lengths */
const PLAIN = new Set(['rough', 'steps', 'force', 'creep']);
export const SHAPE_NAMES = Object.keys(SHAPES);

export function makeWorld(env) {
  const reading = (ctx, name) => { if (!describing(ctx)) throw gameError('onlyOutside', { name }); };
  const building = (ctx, name) => { machine().spend(SCRIPTS.command * 4); if (describing(ctx)) throw gameError('onlyBuild', { name }); };
  const isPair = (v) => { const { PyTuple, PyList, isNum } = machine(); return (v instanceof PyTuple || v instanceof PyList) && v.items.length === 2 && v.items.every(isNum); };
  /** (x, z), the name of a place or the place itself → mm */
  function spot(v, name) {
    if (isPair(v)) return { x: length(v.items[0], name), z: length(v.items[1], name) };
    const { PyHost } = machine(), id = v instanceof PyHost && v.cls === 'place' ? v.id : v;
    if (typeof id !== 'string' || !Object.hasOwn(env.land.places, id)) throw gameError('noPlace', { name, value: String(typeof id === 'string' ? id : machine().typeName(id)).slice(0, 40) });
    const { x, z } = env.land.places[id];
    return { x, z };
  }
  const godAt = (god) => { const g = env.sim.gods[god]; if (!g) throw gameError('noGod', { god }); return g; };
  /** Places in which nothing shall stand: [("town", 60), ((170, 330), 42)] */
  const rings = (v) => list(v).map((c) => { const [where, r] = list(c); return { ...spot(where, 'free'), r: length(r, 'free') }; });
  const text = (v, name) => (v === undefined ? undefined : word(v, name));
  const townOf = (v) => { const name = written('town', v), t = [...env.sim.all('town')].find((o) => o.name === name); if (!t) throw gameError('noTown', { name }); return t; };
  const count = (v, name, most) => { const n = whole(v, name); if (n < 0 || n > most) throw gameError('range', { name, from: 0, to: most, value: n }); return n; };
  const line = (points) => list(points).map((p) => { const { x, z } = spot(p, 'points'); return [x, z]; });
  const permille = (v, name) => Math.round(real(v, name) * 10);
  const sayName = (v) => { if (string(v, 'name').length > 40) throw gameError('long', { name: 'name', max: 40 }); return v; };
  /** ("field", 12, 34, 180, 20, 14): type, place seen from the centre, angle, own width and depth; at the end perhaps {"ripe": percent} or {"storeys": 3} */
  const plan = (b) => {
    const items = [...list(b)], more = items.at(-1) instanceof machine().PyDict ? items.pop() : null, [type, x, z, deg = 0, w, d] = items, row = [written('types', type, 'buildings'), real(x, 'x'), real(z, 'z'), angle(deg, 'angle')];
    if (w !== undefined) row.push({ w: length(w, 'width'), d: length(d, 'depth') });
    if (more) row[4] = { ...row[4], ...Object.fromEntries(more.entries().map(([k, v]) => (oneOf(k, 'buildings', ['ripe', 'storeys']) === 'ripe' ? [k, count(permille(v, k), k, 1000)] : [k, count(v, k, 12)]))) };
    return row;
  };
  const shape = (type) => (ctx, args, kw) => {
    reading(ctx, type);
    const names = SHAPES[type], a = bind(type, names[0] === 'where' ? 'where' : '', args, kw, names), out = { type };
    if (a.where !== undefined) { const { PyList } = machine(); if (a.where instanceof PyList && !isPair(a.where)) out.points = a.where.items.map((p) => { const { x, z } = spot(p, 'where'); return [x, z]; }); else Object.assign(out, spot(a.where, 'where')); }
    for (const n of NEEDS[type]) if (a[n] === undefined) throw new (machine().ScriptError)('argMissing', { name: type, arg: n });
    for (const n of names) if (n !== 'where' && a[n] !== undefined) out[n] = PLAIN.has(n) ? whole(a[n], n) : length(a[n], n);
    if (out.steps !== undefined) count(out.steps, 'steps', 30);
    for (const n of ['r', 'cell', 'long', 'step']) if (out[n] !== undefined && out[n] <= 0) throw gameError('range', { name: n, from: 1, to: 512, value: 0 });
    env.land.terrain.shapes.push(out);
    return null;
  };

  const commands = {
    land(ctx, args, kw) {
      reading(ctx, 'land');
      const a = bind('land', '', args, kw, ['no', 'style', 'seed', 'snow']), { land } = env;
      if (a.no !== undefined) land.no = typeof a.no === 'string' ? word(a.no, 'no') : whole(a.no, 'no');
      if (a.style !== undefined) land.look = { style: word(a.style, 'style') };
      if (a.seed !== undefined) land.terrain.seed = whole(a.seed, 'seed');
      if (a.snow !== undefined) land.terrain.snow = length(a.snow, 'snow');
      return null;
    },
    /** place("stair", 362, 260) names it, place("stair") finds it again */
    place(ctx, args, kw) {
      const a = bind('place', 'name x? z?', args, kw), name = word(a.name, 'name');
      if (a.x === undefined) spot(name, 'name'); else { reading(ctx, 'place'); env.land.places[name] = spot(new (machine().PyTuple)([a.x, a.z ?? 0]), 'name'); }
      return symbol('place', name);
    },
    view(ctx, args, kw) { reading(ctx, 'view'); env.land.view = spot(bind('view', 'where', args, kw).where, 'where'); return null; },
    /** A mountain that spits: vents, courses of the lava {"east": [points]}; dry: no ash rain. systems/ash.js */
    volcano(ctx, args, kw) {
      reading(ctx, 'volcano');
      const a = bind('volcano', 'where', args, kw, ['vents', 'lanes', 'dry']), { PyDict, ScriptError, truthy, typeName } = machine();
      if (a.lanes !== undefined && !(a.lanes instanceof PyDict)) throw new ScriptError('type', { what: 'dictNeeded', name: 'lanes', type: typeName(a.lanes) });
      env.land.volcano = { ...spot(a.where, 'where'), vents: list(a.vents).map((v) => spot(v, 'vents')), lanes: Object.fromEntries((a.lanes?.entries() ?? []).map(([k, v]) => [word(k, 'lanes'), line(v)])), ...(a.dry !== undefined && truthy(a.dry) ? { dry: 1 } : {}) };
      return null;
    },
    /** Only to look at: ash in the air and steaming places [(where, power, until?)], both 0 to 1; until: the row that ends the steam */
    atmosphere(ctx, args, kw) {
      reading(ctx, 'atmosphere');
      const a = bind('atmosphere', '', args, kw, ['ash', 'vents']);
      env.land.atmosphere = { ash: real(a.ash ?? 0, 'ash'), vents: list(a.vents).map((v) => { const [where, power = 1, until] = list(v); return { ...spot(where, 'vents'), power: real(power, 'power'), ...(until === undefined ? {} : { until: written('row', until) }) }; }) };
      return null;
    },
    prop(ctx, args, kw) {
      reading(ctx, 'prop');
      const a = bind('prop', 'type where angle? until?', args, kw, ['since']);
      env.land.props.push({ type: word(a.type, 'type'), ...spot(a.where, 'where'), rot: angle(a.angle ?? 0, 'angle'), ...(a.since === undefined ? {} : { since: written('row', a.since) }), ...(a.until === undefined ? {} : { until: written('row', a.until) }) });
      return null;
    },
    /** @build: for every new game; @build(story=True): only in the campaign, not in the bare land */
    build(ctx, args, kw) {
      reading(ctx, 'build');
      const { PyFunction, PyPartial, PyBuiltin, truthy } = machine(), fn = args.at(-1);
      if (!(fn instanceof PyFunction)) return new PyPartial(new PyBuiltin('build'), args, Object.entries(kw));
      const { story = false } = bind('build', '', args.slice(0, -1), kw, ['story']);
      env.listen('build', truthy(story) ? 1 : 0, '', fn);
      return fn;
    },

    // ---------- only inside of @build ----------

    /** The god of the player, with everything he brings along from the last land @returns {number} his number */
    player(ctx, args, kw) { building(ctx, 'player'); bind('player', '', args, kw); return addPlayer(env.sim).id; },
    /** What the god of the player has brought along from earlier lands (set_flag) */
    flag(ctx, args, kw) { building(ctx, 'flag'); const a = bind('flag', 'flag', args, kw, ['god']), god = whole(a.god ?? 0, 'god'), name = word(a.flag, 'flag'), flags = godAt(god).flags ?? {}; return Object.hasOwn(flags, name) ? flags[name] : 0; },
    /** mind None: he does nothing of his own accord, the story moves him */
    rival_god(ctx, args, kw) {
      building(ctx, 'rival_god');
      const a = bind('rival_god', 'name people mind skill? unlocked?', args, kw);
      if (a.mind === null) { const g = addRival(env.sim, { name: word(a.name, 'name'), people: word(a.people, 'people'), mind: '', unlocked: list(a.unlocked).map((k) => written('item', k)) }); delete g.rival; return g.id; }
      return addRival(env.sim, { name: word(a.name, 'name'), people: word(a.people, 'people'), mind: word(a.mind, 'mind'), skill: whole(a.skill ?? 0, 'skill'), unlocked: list(a.unlocked).map((k) => written('item', k)) }).id;
    },
    town(ctx, args, kw) {
      building(ctx, 'town');
      const a = bind('town', 'name where', args, kw, ['god', 'people', 'village', 'threshold', 'altar', 'food', 'wood', 'ore', 'buildings']), { truthy } = machine(), stock = {};
      for (const k of ['food', 'wood', 'ore']) if (a[k] !== undefined) stock[k] = whole(a[k], k);
      const god = a.god === undefined || a.god === null ? -1 : whole(a.god, 'god');
      if (god >= 0) godAt(god);
      const t = addSettlement(env.sim, {
        god, name: word(a.name, 'name'), ...spot(a.where, 'where'), stock, buildings: list(a.buildings).map(plan), altar: a.altar === undefined ? true : truthy(a.altar),
        ...(a.people === undefined ? {} : { people: word(a.people, 'people') }), ...(a.village !== undefined && truthy(a.village) ? { village: 1 } : {}), ...(a.threshold === undefined ? {} : { threshold: whole(a.threshold, 'threshold') }),
      });
      return symbol('town', t.name);
    },
    /** tag: name for "tag:…" and count("destroyed", id="…") */
    building(ctx, args, kw) {
      building(ctx, 'building');
      const a = bind('building', 'town type where angle?', args, kw, ['width', 'depth', 'tag']), p = spot(a.where, 'where');
      const b = addBuilding(env.sim, townOf(a.town), written('types', a.type, 'type'), p.x, p.z, angle(a.angle ?? 0, 'angle'), a.width === undefined ? {} : { w: length(a.width, 'width'), d: length(a.depth, 'depth') });
      if (a.tag !== undefined) tag(env.sim, b, word(a.tag, 'tag'));
      return null;
    },
    wall(ctx, args, kw) {
      building(ctx, 'wall');
      const a = bind('wall', 'town points gate? type?', args, kw);
      addWall(env.sim, townOf(a.town), line(a.points), { type: a.type === undefined ? 'wall' : oneOf(a.type, 'type', ['wall', 'strongWall']), ...(a.gate === undefined ? {} : { gate: spot(a.gate, 'gate') }) });
      return null;
    },
    /** A paved road along points, there from the beginning; after the towns, because it goes around houses */
    road(ctx, args, kw) {
      building(ctx, 'road');
      const points = line(bind('road', 'points', args, kw).points);
      if (points.length < 2) throw new (machine().ScriptError)('argMissing', { name: 'road', arg: 'points' });
      layRoad(env.sim, points);
      return null;
    },
    /** So many people without a name in front of the centre, or spread over the places at=; there also with an age in years, for children */
    villagers(ctx, args, kw) {
      building(ctx, 'villagers');
      const a = bind('villagers', 'town number', args, kw, ['at', 'age']), t = townOf(a.town), n = count(a.number, 'number', 300);
      if (a.at === undefined && a.age !== undefined) throw new (machine().ScriptError)('argMissing', { name: 'villagers', arg: 'at' });
      if (a.at === undefined) inhabit(env.sim, t, n); else ashore(env.sim, t, n, (isPair(a.at) ? [a.at] : list(a.at)).map((p) => spot(p, 'at')), a.age === undefined ? undefined : (real(a.age, 'age') * YEAR) / DAY);
      return null;
    },
    /** Somebody with a name; does not grow old and never dies. town None: a guest who belongs to nobody */
    person(ctx, args, kw) {
      building(ctx, 'person');
      const a = bind('person', 'name town where age?', args, kw, ['sex']), guest = a.town === null, t = guest ? [...env.sim.all('town')][0] : townOf(a.town);
      if (!t) throw gameError('noTown', { name: '' });
      const p = addNamed(env.sim, t.id, word(a.name, 'name'), { ...spot(a.where, 'where'), age: whole(a.age ?? 30, 'age'), ...(a.sex === undefined ? {} : { sex: oneOf(a.sex, 'sex', ['female', 'male']) === 'female' ? 1 : 0 }) });
      if (guest) p.town = 0;
      return null;
    },
    /** The creature of the player: the one he brings along or a new one. growth in percent.
     *  With god= that of a rival: species, name, muscle in percent, stay: so many metres around its place, or (place, metres) */
    creature(ctx, args, kw) {
      building(ctx, 'creature');
      const a = bind('creature', 'where growth? tied?', args, kw, ['god', 'species', 'name', 'muscle', 'stay']), { truthy } = machine(), god = whole(a.god ?? 0, 'god');
      if (god) {
        const p = spot(a.where, 'where'), c = addCreature(env.sim, { god: godAt(god).id, species: oneOf(a.species ?? 'lion', 'species', CREATURE.allSpecies), name: sayName(a.name ?? ''), ...p, grow: permille(a.growth ?? 0, 'growth') });
        if (a.muscle !== undefined) { c.muscle = count(permille(a.muscle, 'muscle'), 'muscle', 1000); c.hp = maxHp(c); }
        if (a.stay !== undefined) { const [r, around] = [...list(a.stay)].reverse(); c.leash = { target: 0, ...(around === undefined ? p : spot(around, 'stay')), r: length(r, 'stay') }; }
        return null;
      }
      for (const k of ['species', 'name', 'muscle', 'stay']) if (a[k] !== undefined) throw new (machine().ScriptError)('argMissing', { name: 'creature', arg: 'god' });
      if (env.sim.options?.species && !CREATURE.allSpecies.includes(env.sim.options.species)) throw gameError('choice', { name: 'species', list: CREATURE.allSpecies.join(', ') });
      addCompanion(env.sim, { ...spot(a.where, 'where'), grow: permille(a.growth ?? 0, 'growth'), tied: a.tied !== undefined && truthy(a.tied) });
      return null;
    },
    army(ctx, args, kw) { building(ctx, 'army'); const a = bind('army', 'town arm number:people where', args, kw, ['level', 'angle']), p = spot(a.where, 'where'); addPlatoon(env.sim, townOf(a.town), written('arm', a.arm), count(a.number, 'number', SCRIPTS.people), p.x, p.z, { level: count(a.level ?? 1, 'level', 10), rot: angle(a.angle ?? 0, 'angle') }); return null; },
    relic(ctx, args, kw) { building(ctx, 'relic'); const a = bind('relic', 'name where', args, kw), p = spot(a.where, 'where'); addRelic(env.sim, word(a.name, 'name'), p.x, p.z); return null; },
    herd(ctx, args, kw) { building(ctx, 'herd'); const a = bind('herd', 'kind where number', args, kw), p = spot(a.where, 'where'); addHerd(env.sim, p.x, p.z, oneOf(a.kind, 'kind', Object.keys(ANIMALS)), count(a.number, 'number', 100)); return null; },
    fire(ctx, args, kw) { building(ctx, 'fire'); const p = spot(bind('fire', 'where', args, kw).where, 'where'); kindleGround(env.sim, p.x, p.z); return null; },
    /** name: it belongs to the story, so the hand may lift it everywhere; ore=False: there is none in it, so nobody carries it off for the store;
     *  toy=False: no creature plays with it, throws, eats or mines it, because moving it is the answer to a quest */
    rock(ctx, args, kw) {
      building(ctx, 'rock');
      const a = bind('rock', 'where size?', args, kw, ['name', 'ore', 'toy']), p = spot(a.where, 'where'), rock = plantRock(env.sim, p.x, p.z, { size: a.size === undefined ? undefined : length(a.size, 'size') });
      if (a.ore !== undefined && !machine().truthy(a.ore)) rock.ore = 0;
      if (a.toy !== undefined && !machine().truthy(a.toy)) rock.noToy = 1;
      if (a.name !== undefined) rock.named = word(a.name, 'name');
      return null;
    },
    tree(ctx, args, kw) { building(ctx, 'tree'); const a = bind('tree', 'where species? size?', args, kw), p = spot(a.where, 'where'); plantTree(env.sim, p.x, p.z, { species: text(a.species, 'species'), size: length(a.size ?? 1, 'size') }); return null; },
    /** Many at once around a place, denser in the middle; free: places that stay empty; size: (from, to), 1 is full-grown */
    forest: many('forest', 'tree'),
    rocks: many('rocks', 'rock'),
  };
  function many(name, kind) {
    return (ctx, args, kw) => {
      building(ctx, name);
      const a = bind(name, 'where r number', args, kw, ['species', 'size', 'spacing', 'free']), size = a.size === undefined ? undefined : list(a.size).map((v) => length(v, 'size'));
      if (size && size.length !== 2) throw gameError('spot', { name: 'size' });
      scatter(env.sim, { ...spot(a.where, 'where'), r: length(a.r, 'r'), count: count(a.number, 'number', 1000), kind, species: text(a.species, 'species'), size, ...(a.spacing === undefined ? {} : { spacing: length(a.spacing, 'spacing') }), clearings: rings(a.free) });
      return null;
    };
  }
  for (const type of SHAPE_NAMES) commands[type] = shape(type);
  return commands;
}
