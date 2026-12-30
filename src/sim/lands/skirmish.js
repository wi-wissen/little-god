// Free play: an island made anew from the seed for two to four gods. Every start has the same surroundings, turned around the
// middle of the island; neutral villages lie on the lines between the neighbours. The last god with a town wins (systems/rival.js).
//
// options: { people, size: 0 … 2, rivals: [{ mind, skill, people }], villages: 0 … 5, resources: 'poor'|'normal'|'rich', tribute,
//   peace: ticks until the armies of gods may fight each other,
//   self: { mind, skill } (the computer plays god 0 as well: balance, watching),
//   seats: [{ kind: 'human'|'computer', people, species, colour, team, mind, skill }] 2 to 4 for playing together, instead of rivals, self, from,
//     species and name: seat = id of the god, all start alike. team: 0 … 3, the same for allies. mind, skill: of a computer, or of the one who stands in for somebody gone }

import { M, TRIG, icos, idiv, isin, rotate } from '../fixed.js';
import { addGod } from '../gods.js';
import { Rng } from '../rng.js';
import { generate } from '../terrain.js';
import { PEOPLES } from '../data/peoples.js';
import { MINDS, SEATS, SKIRMISH as S } from '../data/rival.js';
import { setStance } from '../relations.js';
import { CREATURE } from '../data/creature.js';
import { addCreature, maxHp } from '../systems/creature.js';
import { plantRock, scatter } from '../systems/flora.js';
import { creatureFrom, godFrom } from '../systems/goals/carry.js';
import { addSettlement, ashore } from './parts.js';

const C = 256 * M;
/** Place at a distance from the middle; angles in 1/4096 turn. */
const polar = (a, r, x = C, z = C) => ({ x: x + idiv(isin(a) * r, TRIG) + 0, z: z + idiv(icos(a) * r, TRIG) + 0 });
const VILLAGES = ['alder', 'brook', 'clover', 'dune', 'elder'], HOMES = ['home', 'east', 'south', 'west'];
/** Homes of the peoples in their own style are the same buildings. */
const START = [['villa', -24, 8, 1024], ['villa', -24, -6, 1024], ['villa', -12, -24], ['villa', 12, -24], ['field', 12, 34, 2048, { w: 20 * M, d: 14 * M }], ['field', -12, 34, 2048, { w: 20 * M, d: 14 * M }]];

const one = (v, list, or) => (list.includes(v) ? v : or);
const whole = (v, lo, hi, or) => (Number.isSafeInteger(v) ? Math.max(lo, Math.min(hi, v)) : or);
export const rivalsOf = (options) => (options?.rivals?.length ? options.rivals.slice(0, 3) : [{ mind: 'warlike', skill: 1 }]);

/** Clean seats or null: whatever is wrong becomes something that can be played. Colours differ; without two sides everybody stands alone. */
export function seatsOf(options) {
  const list = Array.isArray(options?.seats) ? options.seats.slice(0, SEATS.most).map((s) => s ?? {}) : [];
  if (list.length < SEATS.least) return null;
  const used = [], teams = list.map((s, k) => whole(s.team, 0, SEATS.most - 1, SEATS.most + k)), sides = teams.some((t) => t !== teams[0]);
  return list.map((s, k) => {
    let colour = whole(s.colour, 0, SEATS.colours - 1, k);
    while (used.includes(colour)) colour = (colour + 1) % SEATS.colours;
    used.push(colour);
    const kind = s.kind === 'human' ? 'human' : 'computer';
    return {
      kind, people: one(s.people, PEOPLES, PEOPLES[k]), species: one(s.species, CREATURE.species, ''), colour, team: sides ? teams[k] : SEATS.most + k,
      mind: one(s.mind, Object.keys(MINDS), 'splendid'), skill: whole(s.skill, 0, 2, 1),
    };
  });
}
const godsIn = (options) => (seatsOf(options) ?? [0, ...rivalsOf(options)]).length;

/** Where everything lies: { starts, villages, shapes, turn } from the seed alone. */
export function layout(seed, options = {}) {
  const rng = new Rng(seed * 7 + 3), gods = godsIn(options), size = whole(options.size, 0, 2, 1), step = idiv(4096, gods);
  const R = S.start[size], turn = rng.int(4096), starts = [], spots = [], shapes = [];
  for (let k = 0; k < gods; k++) starts.push(polar(turn + k * step, R));
  // On the lines between two neighbours everybody is as far away; the middle belongs to nobody
  for (let k = 0; k < gods; k++) spots.push(polar(turn + k * step + idiv(step, 2), idiv(R * 9, 10)));
  spots.push({ x: C, z: C });
  if (gods === 2) spots.push(polar(turn + 1024, idiv(R, 2)), polar(turn + 3072, idiv(R, 2)));
  const n = whole(options.villages, 0, 5, gods), villages = (n === 1 ? [{ x: C, z: C }] : spots.slice(0, n)).filter(Boolean);
  shapes.push({ type: 'island', x: C, z: C, r: S.island[size], h: 5 * M, fray: 18 * M, beach: 46 * M }, { type: 'hills', h: rng.range(8, 13) * M, cell: rng.range(52, 72) * M });
  // One form for all sectors, both sides of a town alike
  const form = rng.int(3), a = rng.range(260, 420), far = rng.range(34, 52) * M, hill = rng.range(9, 16) * M;
  for (let k = 0; k < gods; k++) {
    const at = turn + k * step, mid = at + idiv(step, 2);
    if (form === 0) { const p = polar(mid, idiv(R, 2)), q = polar(mid, idiv(R * 5, 8)); shapes.push({ type: 'ridge', points: [[p.x, p.z], [q.x, q.z]], r: 34 * M, h: hill, cell: 20 * M }); }
    if (form === 1) for (const s of [-1, 1]) shapes.push({ type: 'mountain', ...polar(at + s * a, R + far), r: 40 * M, h: hill, cell: 22 * M });
    if (form === 2) for (const s of [-1, 1]) shapes.push({ type: 'bay', ...polar(at + s * a, S.island[size] + 12 * M), r: 20 * M, depth: 6 * M, edge: 30 * M });
  }
  if (villages.every((v) => v.x !== C || v.z !== C)) shapes.push(rng.int(2) ? { type: 'lake', x: C, z: C, r: 20 * M, depth: 4 * M, edge: 20 * M, fray: 5 * M } : { type: 'mountain', x: C, z: C, r: 50 * M, h: 18 * M, cell: 20 * M });
  for (const v of villages) shapes.push({ type: 'plateau', ...v, r: 32 * M, y: 6 * M, edge: 24 * M });
  for (const s of starts) shapes.push({ type: 'plateau', ...s, r: 56 * M, y: 6 * M, edge: 26 * M });
  return { gods, turn, step, starts, villages, shapes };
}

export default {
  id: 'skirmish',
  /** Free play: systems/rival.js judges who has won. */
  free: 1, /** Town each god begins with */ homes: HOMES,
  terrain: { shapes: [] },
  view: { x: C, z: C },
  quests: [], story: [],
  setup(sim) {
    const o = sim.options ?? {}, { gods, turn, step, starts, villages, shapes } = layout(sim.seed, o), wealth = S.wealth[o.resources] ?? S.wealth.normal;
    sim.terrain = generate({ seed: sim.seed, shapes });
    const tribute = whole(o.tribute, 0, 10000000, S.tribute), others = rivalsOf(o), seats = seatsOf(o);
    const handAt = (k) => ({ ...starts[k], holds: 0, res: '', amount: 0, scoop: 0, pouring: 0 });
    if (seats) {
      for (const { kind, people, colour, team, mind, skill } of seats) addGod(sim, { people, hand: handAt(sim.gods.length), tribute, seat: kind, colour, team, stand: { mind, skill }, ...(kind === 'computer' ? { rival: { mind, skill } } : {}) });
      seats.forEach((a, k) => seats.forEach((b, n) => { if (n > k && a.team === b.team) setStance(sim, k, n, 'friend'); }));
    } else for (let k = 0; k < gods; k++) {
      const r = k ? others[k - 1] : o.self, from = k ? null : o.from, base = godFrom(from);
      addGod(sim, { people: one(k ? r.people : o.people, PEOPLES, PEOPLES[k]), hand: handAt(k), ...base, tribute: tribute + (base.tribute ?? 0), ...(r ? { rival: { mind: r.mind ?? 'splendid', skill: whole(r.skill, 0, 2, 1) } } : {}) });
    }
    const clearings = [...starts.map((s) => ({ ...s, r: 44 * M })), ...villages.map((v) => ({ ...v, r: 34 * M }))];
    const turned = (k, x, z) => { const p = rotate(x * M, z * M, turn + k * step); return { x: starts[k].x + p.x, z: starts[k].z + p.z }; };
    // The same groves, rocks and mine around every town, seen from the middle of the island
    const { rng } = sim, groves = [], rocks = [];
    const spot = (from, to) => { const p = polar(rng.int(4096), rng.range(from, to) * M, 0, 0); return [idiv(p.x, M), idiv(p.z, M)]; };
    for (let n = 0; n < 7; n++) groves.push(spot(52, 84));
    for (let n = 0; n < 3; n++) rocks.push(spot(50, 78));
    const mine = [rng.range(48, 54) * (rng.int(2) ? 1 : -1), rng.range(-14, 14)];
    for (let k = 0; k < gods; k++) {
      const m = turned(k, ...mine);
      sim.add({ kind: 'mine', x: m.x, z: m.z, rot: 0, ore: wealth.mine });
      const free = [...clearings, { ...m, r: 9 * M }];
      for (const [x, z] of rocks) scatter(sim, { ...turned(k, x, z), r: 16 * M, count: idiv(wealth.rocks, 3), kind: 'rock', spacing: 4 * M, size: [900, 1100], clearings: free });
      for (const [x, z] of groves) scatter(sim, { ...turned(k, x, z), r: 19 * M, count: idiv(wealth.trees, 7), clearings: free });
      for (const [x, z] of [[-40, 14], [40, 20], [30, -36], [-34, -34]]) { const p = turned(k, x, z); if (rng.int(2)) plantRock(sim, p.x, p.z, { size: 1000 }); }
    }
    for (const v of villages) scatter(sim, { ...v, r: 62 * M, count: 22, clearings });
    for (let k = 0; k < gods; k++) {
      const s = starts[k], town = addSettlement(sim, { god: k, people: sim.gods[k].people, name: HOMES[k], ...s, threshold: S.home, stock: { ...S.stock }, buildings: START });
      ashore(sim, town, S.people, [{ x: s.x - 6 * M, z: s.z + 10 * M }, { x: s.x + 3 * M, z: s.z + 11 * M }]);
      const seat = seats?.[k], old = k || seat ? null : o.from?.creature, drawn = CREATURE.species[(sim.seed + k * 2) % CREATURE.species.length];
      const species = seat ? seat.species || (seat.kind === 'human' ? 'lion' : drawn) : old?.species ?? (k ? drawn : o.species ?? 'lion');
      const c = creatureFrom(sim, addCreature(sim, { god: k, species, name: k || seat ? '' : old?.name ?? o.name ?? '', x: s.x + 26 * M, z: s.z + 10 * M, grow: 100 }), old);
      c.hp = maxHp(c);
    }
    villages.forEach((v, i) => {
      const town = addSettlement(sim, { god: -1, name: VILLAGES[i], people: 'lindra', ...v, village: 1, threshold: S.village.threshold[i], altar: false, stock: { food: 700, wood: 400, ore: 100 },
        buildings: [['house', -18, 6, 1024], ['house', -18, -7, 1024], ['hut', 16, 6, 3072], ['field', 6, 27, 2048, { w: 18 * M, d: 12 * M }]] });
      ashore(sim, town, S.village.people[i], [{ x: v.x - 6 * M, z: v.z + 10 * M }, { x: v.x + 3 * M, z: v.z + 11 * M }]);
    });
  },
};
