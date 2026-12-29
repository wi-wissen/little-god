// The stories of the lands and what they do (docs/KAMPAGNE.md, sections 4 and 5). A land brings { no: 1 … 8, table: [rows] };
// rows: goals/rows.js, conditions and deeds: goals/tree.js, what they can ask and do: goals/values.js and goals/actions.js.
// They run only with options.story, so tests and free play can use the bare land. Questions and deeds may be about any god (god: n).
//
// Playing together (options.seats), every person has quests, steps, duties, general lines and what comes of them for himself. What changes the
// world happens once: an event with such a deed as soon as its condition holds for anybody, then everybody hears of it and gets his share;
// such a deed of a quest when the first one gets there. Which deeds are about one person only: isOwn() in goals/actions.js.
//
// State: { on, result: '' | 'won' | 'lost', ending: '' | 'g' | 'b' | 'n', foreign: 1 when there was a town to win,
//   rows: { [id]: { s, at, n, w } }, any: the same for the general lines, spoken: tick of the last general line,
//   flights: { [id]: [x, z, kind, name, thrown] } what the hand took, laid: { [id]: 1 } piles it set down, tags: { [id]: name }, moved, hand,
//   eye: [x, z] where the player is looking (only once the picture has said so), heard: { [line]: 1 } lines that came to their end there, steered: { move, turn, zoom } how far the player has led the view (only while a step asks), told: [lines of ways] said before the way was done, alarm: tick until which an attack is announced, raids: how many so far, raided: tick of the last announcement,
//   seats: { [god]: { moved, hand, alarm, raids, raided, rows, any, spoken, ending? } } the same for other people who play along (only then) }
// s: 0 waits for its turn, 1 open, 2 done, 3 closed; at: tick of the last change; n, w: counters of `if` and of `when`;
// way: solution that counted, even: 1 when it was a neutral one; up: [progress, tick] and tip: 1 for the hints of the steps

import { apart } from './trifles.js';
import { GOALS as G } from '../data/goals.js';
import { HAND } from '../data/hand.js';
import { ANY } from '../data/anylines.js';
import { allied } from '../relations.js';
import { VERDICTS, act, finish, heedOf, isOwn, landSide, sideOf, together } from './goals/actions.js';
import { fitRows, marksOf } from './goals/fit.js';
import { begin, look, tally } from './goals/look.js';
import { rowsOf } from './goals/rows.js';
import { scene, speak } from './goals/talk.js';
import { nodes } from './goals/tree.js';
import { VALUES } from './goals/values.js';
import { GOD, alarm, fresh, personsOf, placeOf, thing, view } from './goals/world.js';

/** How the land was won for this god: 'g', 'b' or 'n' */
export const wayWon = (sim, god = GOD) => landSide(view(sim, god));
export { carryOver } from './goals/carry.js';
export { companyOf, companyPrice, takeCompany } from './goals/company.js';
export { tag } from './goals/world.js';

const WAIT = 0, OPEN = 1, DONE = 2, CLOSED = 3;
const storyOf = (sim) => rowsOf(sim.def.table, `l${sim.def.no}`);
const anyRows = () => rowsOf(ANY, 'any');

// ---------- a row ----------

const start = (w, row) => ({ s: WAIT, at: w.sim.tick, w: row.when ? begin(w, row.when) : [], n: row.kind === 'step' ? begin(w, row.cond) : [] });
const set = (w, st, s) => { st.s = s; st.at = w.sim.tick; };

/** Has nobody else at the table been here before? Then the world hears of it, too. */
function deeds(w, row, before) {
  const { sim, state } = w, late = personsOf(sim).some((g) => g !== w.me && before((g ? state.seats?.[g]?.rows : state.rows)?.[row.id]?.s ?? WAIT));
  perform(w, late ? row.acts.filter((a) => isOwn(w.def, a)) : row.acts, row);
}
/** Hidden things (k1, k1_…) leave the chances and numbers of the land as they are */
const perform = (w, acts, row) => (/^k\d/.test(row.quest ?? row.id) ? apart(w.sim, () => act(w, acts, row)) : act(w, acts, row));

function open(w, row, st) {
  set(w, st, OPEN);
  if (row.kind !== 'step') st.n = row.cond ? begin(w, row.cond) : [];
  if (row.kind === 'event') return;
  if (row.kind !== 'way' && row.kind !== 'trifle') w.sim.emit('questNew', { god: w.me, id: row.id, kind: TONE[row.kind], title: `${row.line}.name` });
  // first the request, then the advisors: whoever the player has listened to more often begins
  if (row.kind === 'quest') for (const k of ['ask', ...(heedOf(w) < 0 ? ['r', 'f'] : ['f', 'r'])]) if (k === 'ask' || !shutOf(w, row).includes(k === 'f' ? 'g' : 'b')) speak(w, `${row.line}.${k}`);
  for (const x of row.ways) open(w, x, w.rows[x.id]);
  if (!isTask(row) && row.kind !== 'way') speak(w, row.line);
  if (row.kind === 'step') st.up = [0, w.sim.tick];
  if (isTask(row)) deeds(w, row, (s) => s !== WAIT);
}
/** Ways that the world does not allow just now (way(…, when=…)): nobody proposes them, and they do not count. @returns {string[]} 'g', 'b' */
const shutOf = (w, row) => row.ways.filter((x) => x.when && !look(w, x.when, w.rows[x.id].w).done).map((x) => x.id.slice(row.quest.length + 1));
/** Has solutions of its own, one or two */
const isTask = (row) => row.kind === 'quest' || row.kind === 'trifle';

/** A quest, step or duty is done. row: the solution of a quest, otherwise the row itself */
function done(w, row, st) {
  const { rows } = w, tribute = payOf(row);
  set(w, st, DONE);
  if (row.kind === 'way') {
    const q = storyOf(w.sim).by[row.quest];
    set(w, rows[q.id], DONE);
    rows[q.id].way = row.id;
    if (row.even) rows[q.id].even = 1;
    for (const x of q.ways) if (x !== row) set(w, rows[x.id], CLOSED);
  }
  if (/^k/.test(row.quest) && row.kind === 'way') found(w, row, tribute);
  else if (row.kind !== 'event') w.sim.emit('questDone', { god: w.me, id: row.quest, kind: TONE[row.kind], way: row.kind !== 'way' ? '' : row.even ? 'n' : row.id.slice(row.quest.length + 1), tribute, title: `${row.line.split('.')[0]}.${row.quest}.name` });
  // A way whose words came earlier, while the hand was still at it (react), is not told twice
  if (!w.own.told?.includes(row.line)) speak(w, row.kind === 'step' ? `${row.line}.ok` : row.line);
  deeds(w, row, (s) => s === DONE);
}
/** The book of small things goes along through all lands. 1: the kind way, 2: the other one */
function found(w, row, tribute) {
  const key = trifleKey(w.sim.land, row.quest), way = row.id.slice(row.quest.length + 1);
  w.god.flags = { ...w.god.flags, [key]: way === 'b' ? 2 : 1 };
  w.sim.emit('trifle', { god: w.me, id: row.quest, way, tribute, ...(placeOf(w, row.at) ? { x: placeOf(w, row.at).x, z: placeOf(w, row.at).z } : {}) });
}
export const trifleKey = (land, id) => `trifle.${land}.${id}`;
/** An event that changes the world happens to all of them at once. ready: those for whom its condition holds; whatever can happen only once, happens for the first of them. */
function happen(views, ready, row) {
  for (const w of views) set(w, w.rows[row.id], DONE);
  for (const w of views) speak(w, row.line);
  for (const a of row.acts) for (const w of !isOwn(views[0].def, a) ? [ready[0]] : VERDICTS.has(a.name) ? ready : views) perform(w, [a], row);
}
const TONE = { step: 'bronze', quest: 'silver', way: 'silver', goal: 'gold' };
const payOf = (row) => row.acts.reduce((n, a) => n + (a.name === 'silver' || a.name === 'bronze' ? Number(a.args[0]) : 0), 0);

/** All views of the people at the table; alone it is one. */
function step(views, row) {
  if (row.kind === 'way') return;
  const shared = views.length > 1 && row.kind === 'event' && row.acts.some((a) => !isOwn(views[0].def, a)), ready = views.filter((w) => advance(w, row, shared));
  if (ready.length) happen(views, ready, row);
}
/** @returns {boolean} true: an event for all of them is due */
function advance(w, row, shared) {
  const { sim, rows } = w, st = rows[row.id];
  if (st.s === DONE && row.again && sim.tick - st.at >= row.again) Object.assign(st, start(w, row));
  if (st.s === WAIT) {
    // Done before its turn: only the praise
    if (row.kind === 'step' && look(w, row.cond, st.n).done) { done(w, row, st); return false; }
    if (row.when && !look(w, row.when, st.w).done) return false;
    if (row.kind === 'quest' && (VALUES.attacked.of(w) || !room(w))) return false;
    open(w, row, st);
    if (row.kind !== 'event' || row.cond) return false;
  }
  if (st.s !== OPEN) return false;
  if (isTask(row)) { const shut = shutOf(w, row); for (const x of row.ways) if (!shut.includes(x.id.slice(row.quest.length + 1)) && look(w, x.cond, rows[x.id].n).done) { done(w, x, rows[x.id]); return false; } }
  else {
    const r = row.cond ? look(w, row.cond, st.n) : null;
    if (!r || r.done) { if (!shared) done(w, row, st); return shared; }
    if (row.kind === 'step') hint(w, row, st, r.progress);
  }
  if (row.until && look(w, row.until, st.u ??= begin(w, row.until)).done) { set(w, st, CLOSED); for (const x of row.ways) set(w, rows[x.id], CLOSED); }
  return false;
}
/** At most three quests are open, old ones do not count. */
function room(w) {
  let n = 0;
  for (const r of storyOf(w.sim).rows) if (r.kind === 'quest') { const st = w.rows[r.id]; if (st.s === OPEN && w.sim.tick - st.at < G.young) n++; }
  return n < G.open;
}
function hint(w, row, st, progress) {
  if (st.tip) return;
  if (progress !== st.up[0]) st.up = [progress, w.sim.tick];
  // It fits only where somebody is stuck in this way: until then it waits
  if (row.stuck && !look(w, row.stuck, begin(w, row.stuck)).done) return;
  if (w.sim.tick - Math.max(st.at, st.up[1]) >= G.tipAfter) { st.tip = 1; speak(w, `${row.line}.tip`); }
}

/** General lines: like events, but only one at a time and by alignment. */
function chatter(w, row) {
  const { sim, own } = w, st = own.any[row.id], side = /\.([gb])$/.exec(row.id)?.[1];
  if (st.s === DONE) { if (row.again && sim.tick - st.at >= row.again) own.any[row.id] = start(w, row); return; }
  if (st.s === WAIT) { if (row.when && !look(w, row.when, st.w).done) return; set(w, st, OPEN); st.n = begin(w, row.cond); }
  if (!look(w, row.cond, st.n).done || (side && side !== sideOf(w)) || (own.spoken && sim.tick - own.spoken < G.between)) return;
  set(w, st, DONE); own.spoken = sim.tick;
  speak(w, row.line);
}

// ---------- every tick ----------

/** Who has a state: god 0, whoever that is, and all people */
const kept = (sim) => [...new Set([GOD, ...personsOf(sim)])];
/** Views of all people who are still in the land. They know each other, so a deed for one of them lets all look again. */
function viewsOf(sim) {
  const persons = personsOf(sim);
  if (persons.length === 1) return [view(sim, persons[0])];
  const out = persons.filter((g) => sim.sys.rival.results?.[g] !== 'lost').map((g) => view(sim, g));
  for (const w of out) w.peers = out;
  return out;
}
/** Remember what the hands moved: when it hits something or sinks, its origin counts, and it may be gone by then. */
function watch(w) {
  const { sim, state } = w, who = kept(sim);
  for (const god of who) {
    const { god: { hand }, own } = w.as(god);
    if (hand.x !== own.hand[0] || hand.z !== own.hand[1] || hand.pouring || hand.scoop) { own.hand = [hand.x, hand.z]; own.moved = sim.tick; }
    if (hand.pouring) for (const p of sim.near(hand.x, hand.z, HAND.mergeRadius, 'pile')) state.laid[p.id] = 1;
  }
  for (const e of sim.events) {
    if (e.type === 'warning' && who.includes(e.god) && !e.wonder) alarm(w.as(e.god), e.in ?? 0);
    if ((e.type === 'setDown' || e.type === 'thrown') && who.includes(e.god) && sim.get(e.id)?.kind === 'pile') state.laid[e.id] = 1;
    if ((e.type !== 'grabbed' && e.type !== 'thrown') || !e.id) continue;
    const o = sim.get(e.id), old = state.flights[e.id];
    // A throw counts from where the thing was picked up
    if (e.type === 'grabbed') state.flights[e.id] = [e.x, e.z, o?.kind ?? '', o?.named ?? '', 0];
    else state.flights[e.id] = [old?.[0] ?? e.x, old?.[1] ?? e.z, old?.[2] ?? o?.kind ?? '', old?.[3] ?? o?.named ?? '', 1];
  }
}
function forget({ sim, state }) {
  for (const e of sim.events) if (e.type === 'rest' || e.type === 'splash') delete state.flights[e.id];
  if (sim.tick % G.sweep === 0) for (const list of [state.flights, state.laid]) for (const id in list) if (!sim.get(Number(id))) delete list[id];
}
/** Count events for whatever waits for them. */
function count(w, rows, states) {
  if (!w.sim.events.length) return;
  for (const r of rows) {
    const st = states[r.id];
    if (r.when && (st.s === WAIT || (r.kind === 'way' && st.s === OPEN))) tally(w, r.when, st.w);
    if (r.cond && (st.s === OPEN || (st.s === WAIT && r.kind === 'step'))) tally(w, r.cond, st.n);
    if (st.u && st.s === OPEN) tally(w, r.until, st.u);
  }
}

/** Without a duty of its own a land is won when no foreign town is left. Nobody left: lost. */
function judge(w, by) {
  if (w.state.result) return;
  if (!w.towns.some((t) => t.god === GOD && w.folk.get(t.id))) { finish(w, 'lost'); return; }
  if (by.goal) return;
  if (w.towns.some((t) => t.god !== GOD && w.folk.get(t.id))) w.state.foreign = 1; else if (w.state.foreign) finish(w, 'won');
}
/** Playing together: whoever has nobody left, no ally either, has lost; what else decides are the deeds win() and lose(). In free play systems/rival.js judges. */
function judgeAll(sim) {
  const w = view(sim);
  if (w.def.free) return;
  const alive = w.towns.filter((t) => t.god >= 0 && w.folk.get(t.id)).map((t) => t.god), { gods, sys } = sim;
  for (const { id } of gods) if (!sys.rival.results?.[id] && !alive.some((g) => g === id || allied(sim, g, id))) finish(w.as(id), 'lost');
}

export default {
  id: 'goals',
  init: (sim) => ({ on: sim.options?.story && sim.def.table ? 1 : 0, result: '', ending: '', foreign: 0, rows: {}, any: {}, spoken: 0, flights: {}, laid: {}, tags: {}, moved: 0, hand: [0, 0], alarm: 0, raids: 0, raided: 0 }),
  /** The land may have changed since the game was saved. */
  load(sim) {
    const state = sim.sys.goals, marks = sim.cache.storyMarks;
    delete sim.cache.storyMarks;
    // Before the first tick there are no rows yet
    if (!state.on || (state.rows && !Object.keys(state.rows).length)) return;
    for (const god of kept(sim)) {
      const w = view(sim, god), { own } = w;
      // Whoever was at the table before everybody had quests of his own begins now
      if (!god || own.rows !== undefined) for (const [key, list] of [['rows', storyOf(sim).rows], ['any', anyRows().rows]]) { const next = fitRows(w, list, own[key], marks, start); if (next) { own[key] = next; if (key === 'rows') sim.cache.storyUpdated = true; } }
    }
  },
  commands: {
    /** Where the player is looking, in mm: the middle of the picture. Only stories ask for it (watching) */
    watch: {
      check: (sim, { x, z }) => (Number.isSafeInteger(x) && Number.isSafeInteger(z) ? null : 'err.number'),
      run(sim, { god, x, z }) { const own = sim.sys.goals.on && personsOf(sim).includes(god) ? view(sim, god).own : null; if (own) own.eye = [x, z]; },
    },
    /** The player has led the view so much farther by hand: metres, degrees, percent closer. Kept only while a step asks for it (steered) */
    steer: {
      check: (sim, { move = 0, turn = 0, zoom = 0 }) => ([move, turn, zoom].every((n) => Number.isSafeInteger(n) && n >= 0 && n <= G.steer) ? null : 'err.number'),
      run(sim, { god, move = 0, turn = 0, zoom = 0 }) {
        if (!steering(sim, god)) return;
        const { own } = view(sim, god), old = own.steered ?? { move: 0, turn: 0, zoom: 0 }, sum = (a, b) => Math.min(G.steer, a + b);
        own.steered = { move: sum(old.move, move), turn: sum(old.turn, turn), zoom: sum(old.zoom, zoom) };
      },
    },
    /** Whoever knows the moves already leaves out all steps that allow it (skip=True) */
    skipSteps: {
      check: () => null,
      run(sim, { god }) {
        if (!sim.sys.goals.on || !personsOf(sim).includes(god)) return;
        const w = view(sim, god);
        for (const r of storyOf(sim).rows) if (r.skip && w.rows[r.id]?.s < DONE) set(w, w.rows[r.id], DONE);
      },
    },
    /** A line has come to its end on the screen of this player, or was left out. Kept only where the story asks for it (heard) */
    heard: {
      check: (sim, { line }) => (typeof line === 'string' && line.length <= 80 ? null : 'err.number'),
      run(sim, { god, line }) { const own = sim.sys.goals.on && personsOf(sim).includes(god) && awaited(sim).has(line) ? view(sim, god).own : null; if (own) own.heard = { ...own.heard, [line]: 1 }; },
    },
  },
  tick(sim) {
    const state = sim.sys.goals;
    if (!state.on || state.result === 'lost') return;
    const { rows, by } = storyOf(sim), any = anyRows().rows, persons = personsOf(sim);
    for (const god of kept(sim)) {
      if (god && !state.seats?.[god]) (state.seats ??= {})[god] = fresh();
      const w = view(sim, god), { own } = w;
      if (own.rows?.[rows[0].id]) continue;
      if (god) Object.assign(own, { rows: {}, any: {}, spoken: 0 });
      for (const r of rows) own.rows[r.id] = start(w, r);
      for (const r of any) own.any[r.id] = start(w, r);
      if (persons.includes(god)) scene(w, `l${sim.def.no}.in`, 'in', null, '', saidLater(rows));
    }
    const views = viewsOf(sim), w = views[0] ?? view(sim);
    watch(w);
    for (const v of views) { count(v, rows, v.own.rows); count(v, any, v.own.any); }
    forget(w);
    if (sim.tick % G.every) return;
    together(sim, () => {
      for (const r of rows) step(views, r);
      if (sim.tick % G.chatter === 0) for (const v of views) for (const r of any) chatter(v, r);
      if (sim.gods[GOD]?.seat) judgeAll(sim); else judge(w, by);
    });
  },
};

const AWAITED = new WeakMap();
/** Lines whose end the story waits for. @returns {Set<string>} */
export function awaited(sim) {
  if (!sim.sys.goals?.on) return new Set();
  const { table } = sim.def;
  let out = AWAITED.get(table);
  if (!out) AWAITED.set(table, out = new Set(table.flatMap((r) => [r.when, r.if, r.until]).flatMap((c) => (c ? [...nodes(c)] : [])).filter((n) => n.t === 'fn' && n.name === 'heard').map((n) => n.args[0])));
  return out;
}

const SAID = new WeakMap();
/** Lines that a row of the table says itself: the opening leaves them to it. @returns {Set<string>} */
function saidLater(rows) {
  let out = SAID.get(rows);
  if (!out) SAID.set(rows, out = new Set(rows.flatMap((r) => r.acts).filter((a) => a.name === 'say').map((a) => a.args[0])));
  return out;
}

/** Does a step of this player still ask how the view is led? */
export function steering(sim, god) {
  if (!sim.sys.goals?.on || !personsOf(sim).includes(god)) return false;
  const { rows } = view(sim, god);
  return storyOf(sim).rows.some((r) => r.kind === 'step' && (rows?.[r.id]?.s ?? DONE) < DONE && [...nodes(r.cond.tree)].some((n) => n.name === 'steered'));
}

/** What the counters of all rows stand for; goes into the save (serialize.js), so a newer version of the land knows which still count. */
export const storyMarks = (sim) => (sim.sys.goals.on ? marksOf([...storyOf(sim).rows, ...anyRows().rows]) : undefined);

// ---------- for UI and renderer ----------

/** '' while the land is open for this god, 'won' or 'lost'. Playing together, everybody has a result of their own (systems/rival.js). */
export function resultOf(sim, god = 0) {
  if (sim.gods[god]?.seat) return sim.sys.rival.results?.[god] ?? '';
  return god ? (sim.sys.rival?.out.includes(god) ? 'lost' : '') : sim.sys.goals.result;
}

/** Where a quest is to be seen. What it is about may have to go somewhere (`to` of a way): as soon as it is in the hand, that is the place. */
function whereTo(w, row, points) {
  if (points?.length) return points.find((p) => !p.to) ?? points[0];
  if (row.kind === 'step' && row.to && thing(w, row.at)?.heldBy === w.me) return placeOf(w, row.to);
  const x = row.ways.find((q) => q.to && thing(w, q.at || row.at)?.heldBy === w.me);
  return placeOf(w, x?.to ?? row.at);
}
/**
 * Quests of this god for the UI in their order; those that have not begun are missing. title and text are keys.
 * @returns {{ id: string, kind: 'gold'|'silver'|'bronze', state: 'active'|'done', title: string, text: string, progress: number, goal: number, done: boolean,
 *   tribute: number, parts: { is: string, what: string, progress: number, goal: number }[], way: string, shut?: string[], skip?: boolean, x?: number, z?: number, points?: { id: string, x: number, z: number, to?: 1, r?: number }[] }[]} shut: ways that are not possible just now;
 *   points: everything the quest is about right now, as the land knows it (def.guides), and with `to` where it belongs, whether or not the hand holds anything; r: so far around it counts (mm)
 */
export function questsOf(sim, god = GOD) {
  const state = sim.sys.goals, out = [];
  if (!state.on) return out;
  const w = view(sim, god);
  for (const row of storyOf(sim).rows) {
    const st = w.rows[row.id];
    if (!TONE[row.kind] || row.kind === 'way' || !st || (st.s !== OPEN && st.s !== DONE)) continue;
    const isDone = st.s === DONE, points = isDone ? undefined : w.def.guides?.[row.id]?.(w), p = whereTo(w, row, points), first = row.ways[0] ?? row;
    let r = { progress: isDone ? 1 : 0, goal: 1, parts: [] };
    // Of a quest the solution that is closest, without its counters: how to do it is told by the lines
    if (!isDone) for (const x of row.ways.length ? row.ways : [row]) { const l = look(w, x.cond, w.rows[x.id].n, true); if (l.progress * r.goal >= r.progress * l.goal) r = l; }
    out.push({
      id: row.id, kind: TONE[row.kind], state: isDone ? 'done' : 'active', title: `${row.line}.name`, text: row.kind === 'quest' ? `${row.line}.ask` : row.kind === 'step' ? row.line : row.id === 'last' && sim.def.no === 8 ? 'quest.last' : 'quest.goal',
      progress: r.progress, goal: r.goal, done: isDone, tribute: payOf(first) || (row.id === 'goal' ? G.won[sim.land] ?? 0 : 0), parts: r.parts, way: st.way?.slice(row.id.length + 1) ?? '', ...(row.ways.some((x) => x.even) ? { even: true } : {}), ...(!isDone && row.ways.some((x) => x.when) ? { shut: shutOf(w, row) } : {}), ...(row.skip && !isDone ? { skip: true } : {}), ...(p ? { x: p.x, z: p.z } : {}), ...(points?.length ? { points } : {}),
    });
  }
  return out;
}

/** Has anybody done this row? */
export const isPast = (sim, id) => personsOf(sim).some((g) => view(sim, g).rows[id]?.s === DONE);
/** Still objects of the land for the renderer, e.g. boats: [{ type, x, z, rot, since?: id of a row that brings it, until?: … that takes it away }] */
export function propsOf(sim) {
  const past = (id) => isPast(sim, id);
  return (sim.def.props ?? []).filter((p) => (!p.since || past(p.since)) && (!p.until || !past(p.until)));
}
