// The deeds of the stories (goals/tree.js): name, arguments. Kinds of arguments as in goals/values.js, R is a range, V a number or a time.
// w is the view of the god they are done for.

import { M, dist, idiv, toward } from '../../fixed.js';
import { allied, setStance } from '../../relations.js';
import { reachable, walkable } from '../../nav.js';
import { addPerson, buildingsOf, deposit, isAdult, isDone, isFree } from '../../town.js';
import { FIRE } from '../../data/miracles.js';
import { GOALS as G } from '../../data/goals.js';
import { SCRIPTS } from '../../data/scripts.js';
import { damage } from '../build.js';
import { addFavour, addFear } from '../convert.js';
import { kindle, kindleGround } from '../fire.js';
import { addPile, plantRock } from '../flora.js';
import { dropResource } from '../hand.js';
import { inInfluence } from '../influence.js';
import { addNamed, leaveTown, named } from '../people.js';
import { addRelic } from '../relics.js';
import * as rival from '../rival.js';
import { earn } from '../tribute.js';
import { farewell, scene, speak } from './talk.js';
import { number } from './tree.js';
import { alarm, godId, personsOf, placeOf, tag, thing, townBy, view } from './world.js';

/** The place before the border on the straight way to a town that can be walked to; without one they wait where they are. */
function borderSpot({ sim, me }, from, to) {
  const all = dist(from.x, from.z, to.x, to.z);
  let best = from;
  for (let d = 0; d < all; d += 2 * M) {
    const p = toward(from, to, d);
    if (inInfluence(sim, me, p.x, p.z)) break;
    if (walkable(sim, p.x, p.z) && reachable(sim, from.x, from.z, p.x, p.z)) best = p;
  }
  return best;
}
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
/** Percent of the tables → permille of the state */
const lean = (add) => (w, [name, n]) => { const t = townBy(w, name); if (t) add(w.sim, t, w.me, number(n) * 10); };

export const ACTIONS = {
  // ---------- tribute: shown with the quest ----------
  silver: { args: 'V', run: (w, [n], row) => pay(w, number(n), row) },
  bronze: { args: 'V', run: (w, [n], row) => pay(w, number(n), row) },

  // ---------- towns and people ----------
  /** Percent of the greatest favour */
  favour: { args: 'T V', run: lean(addFavour) },
  fear: { args: 'T V', run: lean(addFear) },
  /** What does not fit into the stores lies in front of the centre. Less than nothing is taken out. */
  give: { args: 'T res V', run(w, [name, res, n]) { const t = townBy(w, name); if (t && number(n) < 0) t.stock[res] = Math.max(0, t.stock[res] + number(n)); else if (t) { const left = number(n) - deposit(w.sim, t, res, number(n)); if (left) dropResource(w.sim, res, left, t.x, t.z + 9 * M); } } },
  join: {
    args: 'T V P',
    run(w, [name, count, place]) {
      const t = townBy(w, name), p = placeOf(w, place), n = number(count);
      if (!t || !p) return;
      for (let i = 0; i < n; i++) addPerson(w.sim, t, p.x + (i % 3) * M, p.z + idiv(i, 3) * M, { sex: i % 2 });
      w.sim.emit('arrived', { n, x: p.x, z: p.z, town: t.id });
    },
  },
  /** job(bero,builder): a named person becomes a disciple */
  job: { args: 'who job', run(w, [key, job]) { const p = named(w.sim, key); if (p) Object.assign(p, { job, disciple: 1, place: 0, task: undefined }); } },
  /** plead(salt,5,bo?): so many of them set out at once and ask at the border; with a name for ev(groupJoins{id:bo}) */
  plead: {
    args: 'T V tag?',
    run(w, [name, count, key]) {
      const { sim } = w, t = townBy(w, name), home = townBy(w, 'town');
      if (!t || !home) return;
      const folk = [...sim.all('person')].filter((p) => p.town === t.id && !p.named && !p.platoon && isFree(p) && isAdult(sim, p)).slice(0, number(count)), first = folk[0];
      if (!first) return;
      const spot = borderSpot(w, first, home);
      for (const p of folk) leaveTown(sim, p, 0);
      const g = sim.add({ kind: 'group', x: first.x, z: first.z, rot: 0, town: t.id, god: w.me, people: folk.map((p) => p.id), since: 0, to: [spot.x, spot.z], next: 0 });
      if (key) tag(sim, g, key);
      sim.emit('groupComes', { id: g.id, town: t.id, god: w.me, n: folk.length, x: g.x, z: g.z });
    },
  },
  /** settle(ulf,town): a named person moves into another town */
  settle: { args: 'who T', run(w, [key, name]) { const p = named(w.sim, key), t = townBy(w, name); if (p && t) Object.assign(p, { town: t.id, home: 0, job: '', place: 0, disciple: 0 }); } },
  /** wound(high,wall,75,1): n (or all) buildings of this type lose percent of their life, the ones closest to the player first */
  wound: {
    args: 'T type V V?',
    run(w, [name, type, percent, n]) {
      const t = townBy(w, name), home = townBy(w, 'town');
      if (!t) return;
      const far = (b) => (home ? (b.x - home.x) ** 2 + (b.z - home.z) ** 2 : 0);
      const list = buildingsOf(w.sim, t.id).filter((b) => type.split('|').includes(b.type) && isDone(b)).sort((a, b) => far(a) - far(b) || a.id - b.id);
      for (const b of list.slice(0, n ? number(n) : list.length)) damage(w.sim, b, Math.min(b.hp - 1, idiv(b.hp * number(percent), 100)), -1);
    },
  },

  // ---------- things ----------
  /** spawn(relic:sign,Pstair), spawn(rock,P,1300), spawn(food,P,300), spawn(fire,P), spawn(fire,tag:smokehouse,120s): so long it finds fuel, and a building just about lasts */
  spawn: {
    args: 'W P V?',
    run(w, [what, place, n]) {
      const { sim } = w, p = placeOf(w, place), [kind, key] = what.split(':');
      if (!p) return;
      const e = thing(w, what);
      if (e) sim.move(e, p.x, p.z);
      else if (kind === 'relic') addRelic(sim, key, p.x, p.z);
      else if (kind === 'who') addNamed(sim, townBy(w, 'town').id, key, { x: p.x, z: p.z });
      else if (kind === 'rock') plantRock(sim, p.x, p.z, { size: n ? number(n) : undefined });
      else if (kind === 'fire') {
        const f = p.kind ? kindle(sim, p) : kindleGround(sim, p.x, p.z);
        if (f && n) {
          f.fuel = Math.max(1, idiv(number(n), FIRE.every));
          // A house burns down in this time; with twice the fuel, whoever repairs it meanwhile only delays that
          if (p.kind === 'building') { f.top = clamp(idiv(1000000, FIRE.building.permille * f.fuel), 1, 1000); f.fuel *= 2; }
        }
      }
      else addPile(sim, p.x, p.z, kind, number(n));
    },
  },
  /** From now on the sea brings this thing of the story back to where it was last set down on dry land, not to where it stood first */
  keep: { args: 'W', run(w, [what]) { const e = thing(w, what); if (e?.kind === 'relic') e.keep = 1; } },
  remove: { args: 'W', run(w, [what]) { const e = thing(w, what); if (e) { if (w.god.hand.holds === e.id) w.god.hand.holds = 0; w.sim.remove(e); } } },

  // ---------- the player ----------
  align: { args: 'V', run(w, [n]) { w.god.alignment = clamp(w.god.alignment + number(n) * 10, -1000, 1000); } },
  mana: { args: 'V', run(w, [n]) { w.god.mana += number(n); } },
  /** The creature grows by percent */
  grow: { args: 'V', run(w, [n]) { const c = w.creature; if (c) c.grow = clamp(c.grow + number(n) * 10, 0, 1000); } },
  unlock: { args: 'item', run(w, [item]) { if (!w.god.unlocked.includes(item)) { w.god.unlocked.push(item); w.sim.emit('unlocked', { god: w.me, item, price: 0 }); } } },
  /** Flags go along into the next lands. */
  flag: { args: 'flag V?', run(w, [k, n]) { w.god.flags = { ...w.god.flags, [k]: n ? number(n) : 1 }; } },

  // ---------- war ----------
  /** raid(from,to,n,arm,god?,take?): town or place; without a god the owner of the town; take 0: they tear down one house and go home. Announced a minute before. */
  raid: {
    args: 'P P V arm G? V?',
    run(w, [from, to, n, arm, g, take]) {
      const town = townBy(w, from), god = g ? godId(w, g) : town?.god ?? -1, own = ['town', 'home'].includes(to) || to.startsWith('town:');
      // The system of the rivals knows towns by their names only
      if (god >= 0 && god !== w.me && rival.raid(w.sim, { god, from: town?.god === god ? town.id : from, to: own ? placeOf(w, to) : to, n: number(n), arm, warn: G.warn, ...(take === undefined ? {} : { take: number(take) }) })) alarm(w, G.warn);
    },
  },
  truce: { args: 'G V', run(w, [g, t]) { const id = godId(w, g); if (id >= 0 && id !== w.me && !peace(w, id)) setStance(w.sim, w.me, id, 'truce', number(t)); } },
  /** For good */
  stance: { args: 'G is', run(w, [g, is]) { const id = godId(w, g); if (id >= 0 && id !== w.me) setStance(w.sim, w.me, id, is); } },
  /** The next attack of this god comes later (god.quiet: no attacks before this tick). */
  delay: { args: 'G V', run(w, [g, t]) { const id = godId(w, g); if (id >= 0 && id !== w.me) rival.delay(w.sim, id, number(t)); } },

  // ---------- telling ----------
  say: { args: 'line N?', run: (w, [id, of]) => speak(w, id, of ? { of } : {}) },
  /** The answer to what the hand is just doing: before everything that waits to be said */
  react: { args: 'line N?', run(w, [id, of]) { speak(w, id, { now: 1, ...(of ? { of } : {}) }); if (/\.q\d+\.[gb]$/.test(id)) (w.own.told ??= []).push(id); } },
  /** scene(end.0,P?): all lines end.0a, end.0b … one after the other; it plays at the place. Only farewells and the end stop the game, everything else is a conversation beside it (talk.js) */
  scene: { args: 'scene P? N?', run: (w, [id, at, of]) => scene(w, id, id, at && placeOf(w, at), of) },
  /** The clear note between a god and whoever prays to him: heard by him alone, with a pulse of light in his hand and in the chest of his creature */
  chime: { args: '', run: (w) => w.sim.emit('chime', { god: w.me }) },
  look: { args: 'P', run(w, [name]) { const p = placeOf(w, name); if (p) w.sim.emit('look', { god: w.me, x: p.x, z: p.z }); } },
  win: { args: '', run: (w) => finish(w, 'won') },
  /** The closing scene of the campaign by alignment */
  end: { args: '', run: (w) => ending(w) },
};
const peace = (w, id) => ['friend', 'vassal'].includes(w.god.stance?.[id]?.is);
function pay(w, n, row) { earn(w.sim, w.me, n, row.kind === 'event' ? 'event' : `quest.${w.sim.land}.${row.quest}`); }

/** Whose advice has been followed more often, below 0 that of Ruß: solved quests of this land and, by the flag heed, of those before it */
export const heedOf = (w) => Object.values(w.rows ?? {}).reduce((n, r) => { const side = r.even ? '' : /^q\d+\.([gb])$/.exec(r.way ?? '')?.[1]; return n + (side === 'g' ? 1 : side === 'b' ? -1 : 0); }, w.god.flags?.heed ?? 0);

/** 'g', 'b' or 'n' by alignment */
export const sideOf = (w) => (w.god.alignment >= G.side ? 'g' : w.god.alignment <= -G.side ? 'b' : 'n');
/** How a land was won, for the farewell: the alignment at that moment, with the same limits as the ending. A land may know better: farewell(w, side) in its def gives 'g', 'b' or 'n'. */
export const landSide = (w) => { const side = sideOf(w); return w.def.farewell?.(w, side) || side; };
/** The land is decided for this god: 'won' or 'lost'. */
export function finish(w, result) {
  const { sim, state, me } = w;
  if (sim.gods[0]?.seat) { together(sim, () => sim.cache.verdicts.push([me, result])); return; }
  if (state.result) return;
  // Alone, a rival who wins has beaten the player, and the other way round
  if (me) { finish(w.as(0), result === 'won' ? 'lost' : 'won'); return; }
  state.result = result;
  close(w, result);
}
/** What is decided meanwhile is decided at the same moment: nobody loses because somebody else came first in the list. */
export function together(sim, run) {
  if (sim.cache.verdicts) { run(); return; }
  const list = (sim.cache.verdicts = []);
  try { run(); } finally { sim.cache.verdicts = null; }
  decide(sim, list);
}
/** Playing together: allies win and lose as one (systems/rival.js). Who wins leaves nothing to the others; the last side left has won. */
function decide(sim, list) {
  const said = list.filter(([god]) => !sim.sys.rival.results?.[god]);
  if (!said.length) return;
  const results = (sim.sys.rival.results ??= {}), side = (a, b) => a === b || allied(sim, a, b), open = () => sim.gods.map((g) => g.id).filter((id) => !results[id]);
  const set = (id, how) => { results[id] = how; if (sim.gods[id].seat === 'human') close(view(sim, id), how); else sim.emit(how === 'won' ? 'landWon' : 'landLost', { god: id, land: sim.land }); };
  const of = (id, how) => said.some(([god, result]) => result === how && side(god, id)), won = said.some(([, result]) => result === 'won');
  for (const id of open()) if (of(id, 'won')) set(id, 'won'); else if (won || of(id, 'lost')) set(id, 'lost');
  const left = open();
  if (left.every((id) => side(left[0], id))) for (const id of left) set(id, 'won');
}
/** What everybody hears, sees and gets at the end */
function close(w, result) {
  const { sim, def, me } = w;
  sim.emit(result === 'won' ? 'landWon' : 'landLost', { god: me, land: sim.land });
  if (result === 'lost') { speak(w, 'any.lose'); return; }
  const n = G.won[sim.land] ?? 0;
  if (n) earn(sim, me, n, `won.${sim.land}`);
  farewell(w, def.no, landSide(w));
}
function ending(w) {
  if (w.own.ending) return;
  const side = w.own.ending = sideOf(w);
  w.sim.emit('ending', { god: w.me, ending: side });
  scene(w, `end.${side}`, 'end');
  speak(w, `after.${side}`, { scene: 'after' });
}

const BRINGS = new Set(['spawn', 'join', 'give', 'plead']);
/** Is there no room for what this deed brings? No land of ours comes near; it stops a script that adds something for ever. */
export const isFull = (sim, name, args) => BRINGS.has(name) && (sim.entities.size > SCRIPTS.things || ((name === 'join' || (name === 'spawn' && args[0].startsWith('who:'))) && sim.count('person') > SCRIPTS.folk));

/** What is about the player himself: rewards, words, how others think of him … */
const MINE = new Set(['silver', 'bronze', 'favour', 'fear', 'align', 'mana', 'grow', 'unlock', 'flag', 'truce', 'stance', 'say', 'react', 'scene', 'look', 'chime']);
/** … and the end of the land, for whoever has earned it */
export const VERDICTS = new Set(['win', 'lose', 'end']);
/** One of a kind: a figure, a relic. It cannot go to everybody. */
const SINGLE = /^(relic|who):/;
/** Is this deed about one player only, each time for the one it is done for? His town, hand and creature are, too. All others happen to the world. */
export function isOwn(def, { name, args, god }) {
  if (god !== undefined) return false;
  if (MINE.has(name) || VERDICTS.has(name)) return true;
  return !Object.hasOwn(def.acts ?? {}, name) && name !== 'job' && name !== 'settle' && !SINGLE.test(args[0]) && args.some((a) => ['town', 'home', 'altar', 'hand', 'creature'].includes(a));
}

/** Carry out deeds, each for its god, god '*': for every person; a land may bring some of its own: acts: { name(w, args, row) }. */
export function act(w, list, row) {
  for (const { name, args, god } of list) {
    for (const v of god === undefined ? [w] : god === '*' ? personsOf(w.sim).map((g) => w.as(g)) : [w.as(god)]) if (v && !isFull(w.sim, name, args)) (w.def.acts?.[name] ?? ACTIONS[name].run)(v, args, row);
    // Views of the same moment (goals.js) have seen the world as it was before
    for (const v of w.peers ?? [w]) v.memo = {};
  }
}
