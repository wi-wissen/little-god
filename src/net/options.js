// Lobby → options of the game, on the land `skirmish` or in a world of somebody's own (world.js). Every player does this for himself with what the server has passed on, so every value is
// cleaned here, the same way everywhere, and nothing else gets into the world.

import { CREATURE } from '../sim/data/creature.js';
import { MINDS } from '../sim/data/rival.js';
import { PEOPLES } from '../sim/data/peoples.js';
import { CARGO, RULES } from './protocol.js';

export { PEOPLES };
/** Banners to choose from; everybody has one of his own. */
export const COLOURS = 6;
/** 0: for himself; the same number > 0: together. */
export const TEAMS = 2;
export const SIZES = ['small', 'medium', 'large'], WEALTH = ['poor', 'normal', 'rich'], VILLAGES = 5;
/** Room for villages with so many gods: one between each two neighbours and one in the middle (lands/skirmish.js) */
export const villagesMost = (gods) => (gods === 3 ? 4 : VILLAGES);
const SPECIES = CREATURE.species, MIND = Object.keys(MINDS), SEED = 2 ** 31 - 1;

const part = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const list = (v) => (Array.isArray(v) ? v : []);
const oneOf = (all, v, or) => (typeof v === 'string' && all.includes(v) ? v : or);
const whole = (v, lo, hi, or) => (Number.isSafeInteger(v) && v >= lo && v <= hi ? v + 0 : or);

/** What a player has chosen for the own seat; n: place in the row, for what is missing. @returns {{ people: string, species: string, colour: number, team: number }} */
export function cleanMine(data, n = 0) {
  const d = part(data);
  return { people: oneOf(PEOPLES, d.people, PEOPLES[n % PEOPLES.length]), species: oneOf(SPECIES, d.species, SPECIES[(n + 1) % SPECIES.length]), colour: whole(d.colour, 0, COLOURS - 1, n % COLOURS), team: whole(d.team, 0, TEAMS, 0) };
}
/** First choice for somebody who comes to a table: what the others have not taken, or null if nothing collides. The game shows a people by its houses, the seat only by its colour.
 *  @param {any} own @param {any[]} others seats @returns {any} */
export function freshMine(own, others) {
  const free = (all, k) => { const used = others.map((s) => s[k]); return used.includes(own[k]) ? all.find((v) => !used.includes(v)) ?? own[k] : own[k]; };
  const { people, species, colour, team } = own, next = { people: free(PEOPLES, 'people'), species: free(SPECIES, 'species'), colour: free(Array.from({ length: COLOURS }, (_, i) => i), 'colour'), team };
  return next.people === people && next.species === species && next.colour === colour ? null : next;
}
const cleanBot = (data, n) => ({ ...cleanMine(data, n), mind: oneOf(MIND, part(data).mind, MIND[n % MIND.length]), skill: whole(part(data).skill, 0, 2, 1) });
/** A world of somebody's own as its host describes it, or null. seats: [may a person sit here, people, mind, skill] for each god */
function cleanWorld(data) {
  const d = part(data), seats = list(d.seats);
  if (typeof d.checksum !== 'string' || !/^[0-9a-f]{64}$/.test(d.checksum) || !whole(d.format, 1, 1e6, 0) || !whole(d.size, 1, CARGO.most, 0) || seats.length < 2 || seats.length > RULES.seats) return null;
  const clean = seats.map((s) => { const [human, people, mind, skill] = list(s); return [human === 1 ? 1 : 0, oneOf(PEOPLES, people, PEOPLES[0]), oneOf(MIND, mind, MIND[0]), whole(skill, 0, 2, 1)]; });
  return clean.filter(([human]) => human).length < 2 ? null : { format: d.format, checksum: d.checksum, size: d.size, seats: clean, story: d.story === 1 ? 1 : 0, free: d.free === 1 ? 1 : 0 };
}
/** How many people can play in this room */
export const placesIn = (setup) => (setup.world ? setup.world.seats.filter(([human]) => human).length : RULES.seats);
/** Seats that the server keeps for computers. In a world of somebody's own all places a person cannot take: it then lets in nobody too many. */
export const botsOf = (setup) => (setup.world ? RULES.seats - placesIn(setup) : setup.computers.length);
/** Land and computer gods as the host wants them. seed 0: the one of the server. world: only when there is one, then the rest waits until it is taken away */
export function cleanSetup(data) {
  const d = part(data), world = cleanWorld(d.world);
  return {
    size: whole(d.size, 0, SIZES.length - 1, 1), villages: whole(d.villages, 0, VILLAGES, 2), resources: oneOf(WEALTH, d.resources, 'normal'), seed: whole(d.seed, 1, SEED, 0),
    computers: list(d.computers).slice(0, RULES.seats - 1).map((c, i) => cleanBot(c, i + 1)),
    ...(world ? { world } : {}),
  };
}

/** Who plays which god: people in the order of their seats, computer gods after them. Seats at the server may have gaps, gods not.
 *  @param {any} start @returns {any[]} [{ kind, seat, people, species, colour, team, mind?, skill? }], index = god; seat −1: computer.
 *  In a world of somebody's own the peoples and computers are those of the world; own: what a player has chosen for himself */
export function castOf(start) {
  const seen = new Set(), people = [], { seats, setup, bots } = part(start);
  for (const s of list(seats)) { const { seat, data } = part(s); if (Number.isSafeInteger(seat) && seat >= 0 && !seen.has(seat)) { seen.add(seat); people.push({ seat, data }); } }
  people.sort((a, b) => a.seat - b.seat).splice(RULES.seats);
  const { computers, world } = cleanSetup(setup), room = Math.min(RULES.seats - people.length, whole(bots, 0, RULES.seats, 0));
  const all = world ? world.seats.map(([human, folk, mind, skill], n) => {
    const p = human ? people.shift() : null, mine = cleanMine(p?.data, n);
    return /** @type {any} */ (p ? { kind: 'human', seat: p.seat, ...mine, people: folk, own: { people: mine.people, species: mine.species } } : { kind: 'computer', seat: -1, ...mine, people: folk, mind, skill });
  }) : people.map(({ seat, data }, n) => ({ kind: 'human', seat, ...cleanMine(data, n) }));
  for (let i = 0; i < room && !world; i++) all.push(/** @type {any} */ ({ kind: 'computer', seat: -1, ...(computers[i] ?? cleanBot(null, people.length + i)) }));
  // Everybody a colour of his own: the first keeps it
  const taken = new Set();
  for (const s of all) { while (taken.has(s.colour)) s.colour = (s.colour + 1) % COLOURS; taken.add(s.colour); }
  return all;
}
/** What somebody has chosen, as cleanMine() takes it */
export const mineOf = ({ people, species, colour, team, own }) => ({ people, species, colour, team, ...own });
/** Is there anybody to play against? All in one team would have won at once. */
export const hasFoes = (cast) => cast.some((s) => !s.team || s.team !== cast[0].team);

/** @param {any} start message of the server @returns {{ seed: number, options: any, gods: Map<number, number>, cast: any[] }} gods: seat → god. The seed of a world of somebody's own comes with it, and it alone knows whether everybody may stand on one side (a goal of its own) */
export function optionsOf(start) {
  const setup = cleanSetup(part(start).setup), cast = castOf(start), { world } = setup, foes = hasFoes(cast) || (!!world && !world.free);
  // Who is for himself gets a team of his own
  const seats = cast.map(({ seat: _seat, own: _own, team, ...s }, god) => ({ ...s, team: team && foes ? team : TEAMS + 1 + god }));
  return {
    seed: setup.seed || whole(part(start).seed, 1, SEED, 1), options: world ? { ...(world.story ? { story: 1 } : {}), seats } : { size: setup.size, villages: setup.villages, resources: setup.resources, seats },
    gods: new Map(cast.flatMap((s, god) => (s.seat < 0 ? [] : [[s.seat, god]]))), cast,
  };
}
