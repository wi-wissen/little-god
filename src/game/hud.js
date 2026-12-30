// Fills engine.hud, the only thing the UI sees, from the simulation: plain values, four times per second, writing only what
// has changed, so that Vue redraws as little as possible. Events become messages, hints and lines of the advisors.

import { BUILDINGS, crewOf, fieldWorkers, impressBy, workOf } from '../sim/data/buildings.js';
import { CREATURE } from '../sim/data/creature.js';
import { DUEL } from '../sim/data/duel.js';
import { GOALS } from '../sim/data/goals.js';
import { HAND } from '../sim/data/hand.js';
import { PEOPLE, YEAR } from '../sim/data/people.js';
import { AIMS } from '../sim/data/tribute.js';
import { DAY } from '../sim/fixed.js';
import { dayTick, townValues } from '../sim/readings.js';
import { ageOf, capacity, townOf } from '../sim/town.js';
import { maxHp as buildingHp } from '../sim/work/sites.js';
import { allied } from '../sim/relations.js';
import { creatureOf, deeds, heightOf, creatureAge, kindnessOf, leanWord, natureOf, skillStep, trustStep, viceStep, maxHp } from '../sim/systems/creature.js';
import { hasAbility } from '../sim/systems/hand.js';
import { hasMiracle, lastMiracle, miraclesOf } from '../sim/systems/miracles.js';
import { look as measure } from '../sim/systems/goals/look.js';
import { plan } from '../sim/systems/goals/tree.js';
import { view } from '../sim/systems/goals/world.js';
import { awaited, questsOf, resultOf } from '../sim/systems/goals.js';
import { foundBy } from '../sim/systems/trifles.js';
import { LANDS } from '../sim/lands/index.js';
import { isShared } from '../sim/systems/seats.js';
import { impressOf } from '../sim/systems/impress.js';
import { aweOf, claimOf, favourOf, fearOf } from '../sim/systems/convert.js';
import { WONDERS } from '../sim/data/wonders.js';
import { wondersOf } from '../sim/systems/wonders.js';
import { duelOf } from '../sim/systems/duel.js';
import { ARMS } from '../sim/data/army.js';
import { menOf, musterInfo, platoonsOf } from '../sim/systems/army.js';
import { bedsOf, kindOf, populationOf, wishOf, workAround } from '../sim/systems/people.js';
import { aimsOf } from '../sim/systems/tribute.js';
import { manaCap } from '../sim/work/crew.js';
import { isUntold } from './epilogue.js';
import { adviceOf, fallOf, isAlone, rivalsOf, whoIs } from './rivals.js';
import { isNews } from './stumble.js';
import { ANSWERED, REPLIES, hasLine } from '../sim/systems/goals/talk.js';
import { has } from '../i18n/index.js';
import { spoken } from '../ui/words.js';
import { talkOfWeather, weatherNews } from './weatherTalk.js';
import { OVER, SHOWN, point } from './cues.js';

const RES = ['food', 'wood', 'ore'], NEEDS = ['food', 'home', 'rest', 'care', 'fun', 'faith'];
/** The aims are counted once in this many ticks */
const AIM_TICKS = 20;
/** Whoever had soldiers so short a time ago (ticks) did not lose for want of them */
const ARMED = 1800;
/** Trend of the stock: compared with the state one minute of game time ago, looked at every 5 s */
const TREND_TICKS = 600, TREND_STEP = 50;
/** Messages stay this long (ms); the same one within this time is counted instead of repeated */
const MESSAGE_MS = 7000, HINT_MS = 2600, MESSAGES = 4;

/** Everything the UI may read. Engine makes it reactive. */
export const newHud = () => ({
  /** paused: only when playing alone; net: the game played together as the session sees it (src/net/README.md) with pauses left and the own god, or null */
  tick: 0, paused: false, speed: 1, net: null, fps: 0, /** the machine cannot keep up, a simpler picture is offered */ slow: false, broken: null, /** turn: the player may change the time of day */
  day: { n: 1, phase: 0, turn: false }, land: '',
  /** The player's god; load: resource in the hand */
  god: { miracle: '', last: '', signs: false, several: false, ghost: false, /** something hangs in the hand although no pointer is down */ holds: false, mana: 0, manaCap: 0, tribute: 0, alignment: 0, unlocked: [], canUnlock: false, load: { res: '', amount: 0, max: 0 } },
  /** The player's town or null; wish: building type or '' */
  town: null, wish: '',
  /** The player's creature or null */
  creature: null,
  /** Id of the selected entity and its card: { kind: 'person'|'building'|'town'|'creature'|'group', … } or null */
  selected: 0, picked: null,
  /** Miracles as miraclesOf() gives them; groups waiting at the border [{ id, count }] */
  miracles: [], groups: [],
  /** Own platoons [{ id, no: number on the flag or 0, arm, men, want, level, mood, state, link }], and what a tap would mean to the selected one: { order, code, type } or null */
  troops: [], order: null,
  /** Remembered places as QuickWays.list() gives them (quick.js); number of own towns */
  marks: [], towns: 0,
  /** Great miracles [{ building, type, share: percent charged, ready }]; the fight of the own creature { own, foe, moves } or null */
  wonders: [], duel: null,
  /** Open menu: '', 'build' or 'miracles' (written by the UI); over: '', 'won' or 'lost' */
  menu: '', over: '',
  /** The hand takes several things at once (switched by the UI, see tools/index.js) */
  several: false,
  /** End of the whole story: '', 'g', 'b' or 'n' */
  ending: '',
  /** Its staging in the world has begun (src/render/ending) */
  staged: false,
  /** The last picture of a farewell stays for a moment before the end screen (farewell.js) */
  leaving: false,
  /** The land is decided: '', 'won' or 'lost'; stays while the player goes on */
  result: '',
  /** dialog: { id, who, text, scene, more, asks: it wants something that is still to be done, at: where, in metres, or null }; held: a scene lets the simulation wait */
  /** Free play alone (game/rivals.js): the other gods, what is sensible next, and why the last town is gone */
  rivals: [], advice: null, fell: null,
  messages: [], hint: null, dialog: null, held: false, quests: [], trifles: [], /** Id of the quest that was asked for last, '' */ asked: '',
  /** Small goals that pay tribute [{ id, what, progress, goal, tribute, done }]; alignment in percent */
  aims: [],
  /** Number at the top that a line speaks of and that shines for a moment: 'mana', 'tribute' or '' (cues.js) */
  glint: '',
  /** Name of the active tool and what it reports, see tools/index.js */
  tool: '', toolInfo: null,
});

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
function same(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]));
  if (!isPlain(a) || !isPlain(b)) return false;
  const k = Object.keys(a);
  return k.length === Object.keys(b).length && k.every((n) => n in b && same(a[n], b[n]));
}
/** Take over the changed values of `next`; objects are kept and updated inside. */
export function sync(target, next) {
  for (const k in next) {
    const a = target[k], b = next[k];
    if (same(a, b)) continue;
    if (isPlain(a) && isPlain(b)) { for (const o in a) if (!(o in b)) delete a[o]; sync(a, b); } else target[k] = b;
  }
}

/** Per engine: what the UI does not need to see. */
const states = new WeakMap();
const stateOf = (engine) => {
  let s = states.get(engine);
  if (!s) states.set(engine, s = { stock: [], sim: null, lines: [], next: 1 });
  return s;
};
const clock = () => performance.now();
const percent = (v) => Math.max(0, Math.min(100, Math.round(v)));

/** Counted afresh only now and then: it goes over all people and buildings. */
function aims(state, sim, god) {
  const { seen } = state;
  if (!seen || seen.sim !== sim || sim.tick < seen.tick || sim.tick - seen.tick >= AIM_TICKS) {
    const list = aimsOf(sim, god).map(({ id, progress, goal, tribute, done }) => { const { what } = AIMS[id], per = what === 'extreme' ? 10 : 1; return { id, what, progress: Math.floor(progress / per), goal: goal / per, tribute, done }; });
    state.seen = { sim, tick: sim.tick, list };
  }
  return state.seen.list;
}

/** The same for the other gods of a free island */
function others(state, sim, god) {
  const { met } = state;
  if (!met || met.sim !== sim || sim.tick < met.tick || sim.tick - met.tick >= AIM_TICKS) state.met = { sim, tick: sim.tick, rivals: rivalsOf(sim, god), advice: adviceOf(sim, god) };
  return state.met;
}

// ---------- town, people, buildings ----------

/** Numbers of a settlement. */
export function townInfo(sim, town) {
  const { total: people, beds, homeless, children, adults, old } = populationOf(sim, town.id);
  const out = { id: town.id, name: town.name, god: town.god, people, adults, children, old, homeless, beds, idle: 0, sites: 0, cap: capacity(sim, town.id), mood: town.mood, hungry: town.hungry > 0 && town.stock.food <= 0, needs: {} };
  const sums = Object.fromEntries(NEEDS.map((n) => [n, 0]));
  for (const p of sim.all('person')) {
    if (p.town !== town.id || !p.needs) continue;
    const a = ageOf(sim, p);
    if (a >= PEOPLE.adultAt && a < PEOPLE.oldAt && !p.job) out.idle++;
    for (const n of NEEDS) sums[n] += p.needs[n];
  }
  for (const n of NEEDS) out.needs[n] = people ? percent(sums[n] / people / 10) : 100;
  for (const b of sim.all('building')) if (b.town === town.id && b.site) out.sites++;
  for (const r of RES) out[r] = Math.round(town.stock[r]);
  return out;
}

/** −1, 0 or 1 per resource. */
function trends(state, sim, town) {
  if (state.sim !== sim || state.stock[0]?.town !== town.id) { state.sim = sim; state.stock = []; }
  const list = state.stock;
  if (!list.length || sim.tick - list.at(-1).tick >= TREND_STEP) list.push({ town: town.id, tick: sim.tick, ...town.stock });
  while (list.length > 2 && list[1].tick <= sim.tick - TREND_TICKS) list.shift();
  const old = list[0], out = {};
  for (const r of RES) { const d = town.stock[r] - old[r]; out[r] = Math.abs(d) < Math.max(5, old[r] / 100) ? 0 : Math.sign(d); }
  return out;
}

function personCard(sim, p, god) {
  if (!p.needs) return null;
  const a = ageOf(sim, p), needs = {};
  for (const n of NEEDS) needs[n] = percent(p.needs[n] / 10);
  return {
    id: p.id, kind: 'person', people: sim.get(p.town)?.people ?? p.folk, mine: sim.get(p.town)?.god === god, sex: p.sex, years: Math.floor(a / YEAR), stage: a < PEOPLE.adultAt ? 'child' : a < PEOPLE.oldAt ? 'adult' : 'old',
    named: p.named ?? '', spared: p.spared > sim.tick && sim.get(p.town)?.god !== p.sparedBy, job: p.job, disciple: !!p.disciple, act: p.act, mood: p.mood, hp: percent(p.hp), needs, home: sim.get(p.home)?.type ?? '',
    carry: p.carry ? { res: p.carry.res, amount: p.carry.amount } : null,
  };
}

function buildingCard(sim, b, god) {
  const t = BUILDINGS[b.type], out = {
    id: b.id, kind: 'building', type: b.type, mine: sim.get(b.town)?.god === god, hp: percent((b.hp * 100) / buildingHp(b)), beds: t.beds ? bedsOf(sim, b) : 0, residents: 0, workers: 0,
    workersMax: b.site || b.grow ? crewOf(b.type) : b.type === 'field' ? fieldWorkers(b) : t.workers ?? t.prayers ?? 0, impress: impressBy(b.type, b.w, b.d) * (b.storeys ?? 1), influence: t.influence, site: null,
    scar: !!b.scar && b.hp < buildingHp(b), storeys: b.storeys ?? 0, storeysMax: t.storeys ?? 0, slumFrom: t.slumFrom ?? 0, ripe: b.type === 'field' && !b.site ? percent((b.ripe ?? 0) / 10) : -1,
  };
  for (const p of sim.all('person')) { if (p.home === b.id) out.residents++; if (p.place === b.id && p.job) out.workers++; }
  // Why a field or a workshop is quick or slow
  if (out.mine && !b.site && kindOf(b)) { const { sum, parts } = workAround(sim, b.town, kindOf(b), b.x, b.z); if (parts.length) out.zeal = { sum: Math.round(sum / 10), parts: parts.map(({ type, n }) => ({ type, n: Math.round(n / 10) })), limit: parts.reduce((a, e) => a + e.n, 0) !== sum }; }
  if (out.mine && !b.vines && !b.site && ARM_OF[b.type]) { const { platoons, free, most, room } = musterInfo(sim, b.town, ARM_OF[b.type]); out.muster = { arm: ARM_OF[b.type], town: b.town, platoons, free, most, room }; }
  // a new building, or one that gets another storey
  const s = b.site ?? b.grow;
  if (s) out.site = { wood: s.wood, ore: s.ore, needWood: t.wood, needOre: t.ore, work: percent((s.work * 100) / workOf(b.type)) };
  return out;
}

// ---------- army ----------

const ARM_OF = Object.fromEntries(Object.entries(ARMS).map(([arm, a]) => [a.from, arm]));
const troop = (sim, q) => ({ id: q.id, arm: q.arm, men: menOf(sim, q).length, want: q.want, level: q.level, mood: percent(q.mood), state: q.order || (q.ready ? 'none' : 'muster'), link: q.link });

// ---------- creature ----------

function creatureCard(sim, c, god) {
  const fresh = c.last && (c.act === c.last.deed || sim.tick - c.last.tick <= CREATURE.lessonTicks);
  const out = {
    age: creatureAge(c), kindness: kindnessOf(c),
    id: c.id, kind: 'creature', mine: c.god === god, name: c.name, species: c.species, height: Math.round(heightOf(c) / 100), align: Math.round(c.align / 10), hp: percent((c.hp * 100) / maxHp(c)), weak: !!c.weak,
    needs: { food: percent(c.needs.food / 10), rest: percent(c.needs.rest / 10), fun: percent(c.needs.fun / 10), safe: percent((c.needs.safe ?? 1000) / 10) }, body: { muscle: percent(c.muscle / 10), fat: percent(c.fat / 10), dull: percent(c.dull / 10) },
    role: c.role, act: c.act, thought: c.thought, faint: c.act === 'faint', blanket: c.leash && !c.leash.unseen ? { target: c.leash.target, type: sim.get(c.leash.target)?.type ?? '' } : null,
    /** Held by the hand; what that stopped, as long as something else can take its place */
    held: !!c.grip, halted: c.halted?.deed ?? '',
    /** What a stroke refers to now: deed, and how it leans */
    lesson: { deed: fresh ? c.last.deed : '', value: fresh ? c.lean[c.last.deed] ?? 0 : 0 },
  };
  if (out.mine) {
    out.trust = { value: percent((c.trust ?? CREATURE.trust) / 10), step: trustStep(c.trust ?? CREATURE.trust) };
    out.skills = Object.entries(c.skills ?? {}).map(([skill, v]) => ({ skill, value: percent(v / 10), step: skillStep(v) }));
    out.deals = [...(c.deals ?? [])]; out.helper = c.helper ?? ''; out.nature = c.vices ? natureOf(c) : '';
    out.vices = Object.entries(c.vices ?? {}).map(([vice, v]) => ({ vice, value: percent(v / 10), step: viceStep(c, vice) })).filter((v) => v.step);
    out.lean = deeds.filter((d) => (!d.species || d.species === c.species) && c.lean[d.key]).map((d) => ({ deed: d.key, word: leanWord(c.lean[d.key]), value: c.lean[d.key], why: c.why?.[d.key] ?? 'temper' }));
  }
  return out;
}

/** Both fighters in percent. */
function duelCard(sim, god, c) {
  const d = duelOf(sim, god), foe = d && sim.get(d.foe);
  if (!foe) return null;
  const side = (e, stamina) => ({ name: e.name, species: e.species, hp: percent((e.hp * 100) / maxHp(e)), stamina: percent((stamina * 100) / DUEL.stamina.full) });
  return { own: side(c, d.stamina), foe: side(foe, d.foeStamina), moves: { ...d.moves }, next: d.next, answer: d.answer };
}

// ---------- quests and lines ----------

/** A duty with two ways, any_of() of two conditions with parts of their own: how far each of them is. Seen fresh, without counters. */
function sidesOf(sim, god) {
  const cond = sim.def.table?.find((r) => r.id === 'goal')?.if;
  if (cond?.t !== 'or' || cond.of.length !== 2 || !cond.of.every((c) => ['and', 'or', 'then'].includes(c.t))) return [];
  const w = view(sim, god);
  return cond.of.map((c) => { const p = plan(c); return measure(w, p, Array(p.slots).fill(0), true).parts; });
}
const HINTS = [['g', 'flaum', 'f'], ['b', 'russ', 'r']];
/** Both ways of a duty that the script gives names of their own */
const NAMED = { 'l1.goal': { g: 'l1.table.name', b: 'l1.stores.name' } };
const placeOf = (x, z) => (x === undefined ? null : { x: x / 1000, z: z / 1000 });
/** Quests for the UI: the place in metres; ways: the two solutions as the advisors see them, afterwards the one that was taken.
 *  Of the duty of the land the good and the evil way, with numbers where they differ. @param {any[]} list @param {any} [sim] @param {number} [god] */
export const questList = (list, sim, god = 0) => list.map(({ x, z, points: _, ...q }) => {
  const line = q.title.replace(/\.name$/, '');
  // The book tells what somebody wants in its own words; a story that has none shows the request
  if (has(`${line}.description`)) q.text = `${line}.description`;
  if (q.id === 'goal') { const sides = sim && !q.done ? sidesOf(sim, god) : []; return { ...q, at: placeOf(x, z), parts: sides.length ? [] : q.parts, ways: HINTS.map(([id, who], i) => ({ id, who, text: NAMED[line]?.[id] ?? `ui.way.${String(line).split(".")[0]}.${id}`, parts: sides[i] ?? [] })) }; }
  return { ...q, at: placeOf(x, z), ways: q.kind === 'silver' ? HINTS.filter(([id]) => (q.done ? q.way === id : !q.shut?.includes(id))).map(([id, who, hint]) => ({ id: q.even ? 'n' : id, who, text: `${line}.${q.done ? id : hint}`, parts: [] })).filter((w) => has(w.text)) : [] };
});

/** The page of small hidden things: all of them with a line and a picture once they are found; nothing at all before the first one */
export function triflesOf(god) {
  const all = foundBy(god);
  return all.some((t) => t.way) ? all.map((t) => (t.way ? { ...t, line: `l${LANDS[t.land].no}.${t.id}.${t.way === 2 ? 'b' : 'g'}` } : t)) : [];
}

/** Ticks a request stays in front of the duty of the land */
const ASKED = 6000;
/** The request of an advisor that came last and is still open: the player looks for it first. */
function askedOf(sim, god) {
  if (!sim.sys?.goals?.on) return '';
  const { rows } = view(sim, god), open = questsOf(sim, god).filter((q) => !q.done && q.kind !== 'gold' && sim.tick - rows[q.id].at <= ASKED);
  return open.reduce((a, q) => (a && rows[a.id].at > rows[q.id].at ? a : q), null)?.id ?? '';
}

/** People waiting at the border with their flag. */
const groupsOf = (sim, god) => [...sim.all('group')].filter((g) => g.god === god && !g.refused).map((g) => ({ id: g.id, count: g.people.length }));
function groupCard(sim, g, god) {
  const t = townOf(sim, god), town = t && townInfo(sim, t);
  return { id: g.id, kind: 'group', mine: g.god === god && !g.refused, count: g.people.length, goods: Object.entries(g.goods ?? {}), from: sim.get(g.town)?.name ?? '', free: town ? Math.max(0, town.beds - town.people) : 0 };
}

/** Farewells and the end of the story wait for the reader. Everything else is said beside the game. */
const holds = (engine, l) => !engine.net && !!l?.scene && (l.scene === 'out' || l.scene.startsWith('end'));

/** Reading time of a line in ms: to look up, and for each character. Then the next one comes; the last one stays LAST times as long, a request until it is done. */
const READ = { look: 1600, each: 62 }, LAST = 2.5;
const readingTime = (l) => READ.look + READ.each * spoken(l.text).length;
/** Something passing that has waited so long is no news any more (ticks) */
const STALE = 300;
/** … a remark about what the player has just found may come later: with recorded voices the lines before it take longer */
const patience = (l) => (/\.joke\d$/.test(l.text) ? 3 * STALE : STALE);
const passing = (l) => !l.scene && !l.talk && !l.now && typeof l.text === 'string' && /^any\.|\.(tip|joke\d)$/.test(l.text) && !DANGER.test(l.text);
const DANGER = /^any\.(raid|fire)$/;

/** More lines than this wait for nobody: a story of somebody's own may talk without end, and the queue is saved */
const MAX_LINES = 60;
/** Ticks: words this young belong to what has just decided the land */
const FRESH = 30;
/** Closing words of a quest or a step (sim/systems/goals.js); questions, tips and news help nobody any more. A script of somebody's own says { de, en }: that counts too */
const closes = (text) => typeof text !== 'string' || /\.(g|b|ok)$/.test(text);

// A request and what belongs to it: l1.t1, l1.t1.tip, l1.t1.ok; l1.q1.ask, .f, .r, .g, .b. Lands of one's own have the same keys (l + own_…)
const PART = /^(l[^.]+)\.([tq]\d+)(?:\.(tip|ok|ask|f|r|g|b))?$/, ANSWERS = ['ok', 'g', 'b'];
/** Who has something to say about a request besides the one who asks: gone with it, too (REPLIES in goals/talk.js) */
const BESIDE = Object.fromEntries(Object.entries(REPLIES).filter(([id]) => id.endsWith('.ask')).flatMap(([id, more]) => more.map((x) => [x, id])));
const partOf = ({ text: said }) => { const text = Object.hasOwn(BESIDE, String(said)) ? BESIDE[said] : said, m = typeof text === 'string' && PART.exec(text); return m ? { land: m[1], id: m[2], of: `${m[1]}.${m[2]}`, asks: !ANSWERS.includes(m[3]), tip: m[3] === 'tip' } : null; };
/** A word of the story of the land itself (l7.e6), no request and no general remark */
const tells = (l) => typeof l.text === 'string' && /^l[^.]+\.\w+$/.test(l.text) && !partOf(l);
/** How the simulation sees the request of a line: 'open', 'over' (done, or no longer possible), '' when it knows nothing of it */
function stateOfRequest({ sim, god }, line) {
  // said for the sake of a step or quest: over with it (say(…, of=))
  if (line.of && sim.sys?.goals?.on && (view(sim, god).rows?.[line.of]?.s ?? 0) >= 2) return 'over';
  const p = partOf(line);
  if (!p?.asks || line.scene || !sim.sys?.goals?.on || p.land !== `l${sim.def.no}`) return '';
  // a proposal that is no longer possible: nobody makes it
  const side = HINTS.find(([, , hint]) => line.text === `${p.of}.${hint}`)?.[0];
  if (side && questsOf(sim, god).find((q) => q.id === p.id)?.shut?.includes(side)) return 'over';
  return ['', 'open', 'over', 'over'][view(sim, god).rows?.[p.id]?.s ?? 0];
}
/** A hint takes the place of its request, praise that of both: nobody is asked for what is done. Everything else stays and keeps its order.
 *  @returns {number} where the new line belongs */
function makeRoom(lines, line) {
  const p = partOf(line), end = lines.length;
  // danger, and what the hand is just doing: at once, only a farewell goes first; what was being read comes back afterwards
  if (line.now || (typeof line.text === 'string' && (DANGER.test(line.text) || /^l[^.]+\.k\d+\.[gb]$/.test(line.text)))) {
    // … but what was said in the same moment keeps its order: first the call, then its echo
    const i = lines.findIndex((l) => !l.scene && !(line.now && l.now && l.tick === line.tick)); return i < 0 ? end : i;
  }
  if (!p || (p.asks && !p.tip)) return end;
  const old = (l) => { const q = partOf(l); return !l.scene && q?.of === p.of && q.asks; }, at = lines.findIndex(old), head = partOf(lines[0] ?? {})?.of;
  for (let i = end - 1; i >= 0; i--) if (old(lines[i])) lines.splice(i, 1);
  if (!p.tip) return at < 0 ? lines.length : at;
  if (at === 0) return 0;
  // the hint is urgent, but what is being read stays, with the words that belong to it, and so does a scene
  let i = 0;
  while (i < lines.length && (!i || lines[i].scene || lines[i].talk || partOf(lines[i])?.tip || (head && partOf(lines[i])?.of === head))) i++;
  return i;
}
/** Requests that were done without a word of praise, or cannot be done any more, and remarks that came too late */
function dropAnswered(engine) {
  const s = stateOf(engine), now = engine.sim?.tick ?? 0, left = s.lines.filter((l, i) => stateOfRequest(engine, l) !== 'over' && !(i && passing(l) && now - l.tick > patience(l)));
  if (left.length !== s.lines.length) { s.lines = left; showLine(engine); }
}
/** What the card of a line must know besides the words; skip: a lesson that may be left out */
const aimOf = (engine, l) => { const asks = stateOfRequest(engine, l) === 'open', q = asks ? engine.hud.quests.find((x) => x.id === partOf(l).id) : null; return { asks, at: q?.at ?? null, skip: !!q?.skip }; };

function showLine(engine) {
  const state = stateOf(engine), { lines } = state, l = lines[0];
  engine.hud.held = holds(engine, l);
  if (l && l.id !== state.shown) {
    state.shown = l.id; state.read = 0; state.glint = point(engine, SHOWN[l.text], clock()) || state.glint;
    if (l.look?.length) engine.tour?.show(l.look); else if (l.talk === 'in' && engine.sim.tick < 10) { if (!state.opened) engine.tour?.open(); state.opened = true; }
  }
  engine.hud.dialog = l ? { id: l.id, who: l.who, text: l.text, scene: l.scene, talk: l.talk, more: lines.length > 1, ...aimOf(engine, l) } : null;
}
/** A line of an advisor; lines queue up, but what has been overtaken leaves (makeRoom). @param {{ who: string, text: { de: string, en: string }|string, scene?: string, talk?: string, now?: number, look?: { x: number, z: number }[] }} line look: places the camera shows with it */
export function say(engine, { who, text, scene = '', talk = '', now = 0, of = '', look }) {
  // the story is over: a remark of the same moment would push the closing bar aside
  if (engine.hud.ending && !engine.net && !/^(end|after)/.test(scene)) return;
  const s = stateOf(engine), tick = engine.sim?.tick ?? 0;
  // the closing words of the last quest may come right after the victory
  if (!scene && engine.hud.over === 'won' && tick <= s.wonAt + FRESH && closes(text)) scene = 'last';
  for (const old of ANSWERED[text] ?? []) s.lines = s.lines.filter((l) => l.text !== old || tellHeard(engine, l));
  const at = makeRoom(s.lines, { text, now, tick });
  if (s.lines.length >= MAX_LINES) return;
  s.lines.splice(at, 0, { id: s.next++, who, text, scene, talk, now, tick, ...(of ? { of } : {}), ...(look?.length ? { look } : {}) }); showLine(engine);
}
/** The last word of land 7: somebody has heard her. Only the player hears the clear note after it; the simulation rests by then */
const RINGS = 'l7.heard';
/** "Continue". */
export function nextLine(engine) { const l = stateOf(engine).lines.shift(); tellHeard(engine, l); engine.farewell?.read(l?.text); if (l?.text === RINGS) engine.chime?.(); showLine(engine); }
/** Some stories wait for the end of a line (heard() in a mission), whether it was read, heard or left out. */
function tellHeard(engine, l) { point(engine, OVER[l?.text], clock()); if (l && typeof l.text === 'string' && engine.sim && awaited(engine.sim).has(l.text)) engine.command?.('heard', { line: l.text }); }
/** Over with the scene, or with the conversation beside the game: all of its lines at the head of the queue. A lesson that may be left out goes with all others of its kind. */
export function skipScene(engine) { if (engine.hud.dialog?.skip) { skipSteps(engine); return; } const s = stateOf(engine), { talk = '' } = s.lines[0] ?? {}; while (talk ? s.lines[0]?.talk === talk : s.lines[0]?.scene) tellHeard(engine, s.lines.shift()); engine.farewell?.stop(); showLine(engine); }
/** Whoever knows how to get about leaves the lessons out (skip=True in a mission) */
export function skipSteps(engine) { engine.command?.('skipSteps'); }
/** Lines beside the game go on by themselves once they could be read. ms: since the last look; nothing counts while the game is paused. */
function readOn(engine, ms) {
  const s = stateOf(engine), l = s.lines[0], { hud } = engine;
  if (!l || l.scene || hud.paused || hud.ending) return;
  // a recorded voice sets the pace: audio/speech.js goes on after the last word
  const voice = engine.sound?.speech;
  if (voice?.speaking && !voice.held && voice.text === l.text) return;
  if ((s.read += Math.min(ms, READ_STEP)) < readingTime(l) * (s.lines.length > 1 ? 1 : LAST)) return;
  if (s.lines.length > 1 || stateOfRequest(engine, l) !== 'open') nextLine(engine);
}
/** A look at the clock counts no more than this: a page in the background reads nothing (ms) */
const READ_STEP = 600;
/** The story shows a place: with the last line of a scene, otherwise at once; a busy player gets a message. */
function look(engine, at) {
  const last = stateOf(engine).lines.at(-1);
  if (last?.scene || last?.talk) { (last.look ??= []).push(at); if (last.id === stateOf(engine).shown) engine.tour?.show([at]); } else if (!engine.tour || engine.tour.busy) message(engine, 'msg.look', {}, '', undefined, { at }); else engine.tour.show([at], true);
}
/** Lines not read yet, for saving. */
export const linesOf = (engine) => stateOf(engine).lines.map(({ who, text, scene, talk, now, of, look: at }) => ({ who, text, scene, ...(talk ? { talk } : {}), ...(now ? { now } : {}), ...(of ? { of } : {}), ...(at ? { look: at } : {}) }));
/** Hints about a land that is decided help nobody; what belongs to a scene stays, and the closing words of the last quest and what was said in the moment of the victory come before the end screen. */
function dropLines(engine) {
  const s = stateOf(engine), now = s.wonAt = engine.sim?.tick ?? 0;
  s.lines = s.lines.filter((l) => l.scene || (l.tick === now && tells(l)) || (now - l.tick <= FRESH && closes(l.text))); for (const l of s.lines) l.scene ||= 'last';
  showLine(engine);
}
/** Another game begins in the same engine. */
export function resetHud(engine, lines = []) {
  const s = stateOf(engine), { fps, slow } = engine.hud;
  s.lines = []; s.stock = []; s.slowed = {}; s.armed = undefined; s.shown = 0; s.opened = false;
  Object.assign(engine.hud, newHud(), { fps, slow });
  for (const l of lines) if (stillSaid(l.text)) say(engine, l.scene === 'in' || l.scene === 'l1.supper' ? { ...l, scene: '', talk: l.scene } : l);
}
/** Lines of the campaign that are no longer part of it are not said by an older saved game either. */
const stillSaid = (text) => typeof text !== 'string' || !/^(l\d|end|after|any)\./.test(text) || hasLine(text);

// ---------- every refresh ----------

function cardOf(engine, e, own) {
  if (e?.kind === 'wonder' && e.type === 'worldtree' && e.hp > 0) return { id: e.id, kind: e.kind, hp: e.hp, max: WONDERS.worldtree.hp, seconds: seconds(e.until - engine.sim.tick) };
  const { sim, god } = engine;
  if (e?.kind === 'person') return personCard(sim, e, god);
  if (e?.kind === 'creature') return own?.id === e.id ? own : creatureCard(sim, e, god);
  if (e?.kind === 'group') return groupCard(sim, e, god);
  // own platoons have their bar
  if (e?.kind === 'platoon') return e.god === god ? null : { ...troop(sim, e), kind: 'platoon', mine: false };
  if (e?.kind !== 'building') return null;
  const t = e.type === 'centre' ? sim.get(e.town) : null;
  return t ? townCard(sim, t, e, god) : buildingCard(sim, e, god);
}
function townCard(sim, t, e, god) {
  const { total, parts } = impressOf(sim, t), mine = t.god === god, out = { ...townInfo(sim, t), kind: 'town', building: e.id, mine, wish: wishOf(sim, t.id).type, impress: total, parts: { ...parts }, claim: null, values: null };
  const v = mine && townValues(sim, t);
  if (v) out.values = { work: Math.round(v.work / 10), security: percent(v.security), births: Math.round(v.births * 10) / 10 };
  if (!mine) { const c = claimOf(sim, t, god), a = aweOf(sim, t, god); out.claim = { threshold: c.threshold, impress: c.impress, favour: percent(favourOf(sim, t.id, god) / 10), fear: percent(fearOf(sim, t.id, god) / 10), awe: { help: percent(a.help / 10), joy: percent(a.joy / 10), fear: percent(a.fear / 10) } }; }
  return out;
}

/** What the UI shows of a game played together: a copy, since the session changes its own in place. */
function netInfo({ net, god }) {
  if (!net) return null;
  const { phase, error, hold, votes, speed, ping, delay, seats, pauses } = net.state;
  return { phase, error, hold: hold && { ...hold }, votes: { ...votes }, speed, ping, delay, seats: seats.map((s) => ({ ...s })), pauses, god };
}

/** @param {import('./Engine.js').Engine} engine @param {number} [now] ms */
export function refreshHud(engine, now = clock()) {
  const { sim, hud } = engine, state = stateOf(engine), god = sim.gods[engine.god], town = townOf(sim, engine.god), c = creatureOf(sim, engine.god);
  engine.tools?.refresh(); engine.quick?.refresh();
  if (hud.selected && !sim.get(hud.selected)) hud.selected = 0;
  const own = c ? creatureCard(sim, c, engine.god) : null, at = dayTick(sim), card = hud.selected ? cardOf(engine, sim.get(hud.selected), own) : null;
  const next = {
    tick: sim.tick, speed: engine.speed ?? 1, land: sim.land, net: netInfo(engine),
    // days are counted by what has passed: turning the clock never takes one back
    day: { n: Math.floor(sim.tick / DAY) + 1, phase: Math.floor((at * 96) / DAY) / 96, turn: !!sim.handler('dayTime') && !isShared(sim) }, result: resultOf(sim, engine.god), quests: questList(questsOf(sim, engine.god), sim, engine.god), asked: askedOf(sim, engine.god), trifles: triflesOf(god), aims: god ? aims(state, sim, engine.god) : [], rivals: others(state, sim, engine.god).rivals, advice: others(state, sim, engine.god).advice, groups: groupsOf(sim, engine.god), wonders: wondersOf(sim, engine.god).map(({ building, type, charge, need, ready }) => ({ building, type, share: Math.min(100, Math.floor((charge * 100) / need)), ready })), duel: duelCard(sim, engine.god, c), troops: platoonsOf(sim, engine.god).map((q) => ({ ...troop(sim, q), no: engine.quick?.numbers.get(q.id) ?? 0 })), marks: engine.quick?.list() ?? [], towns: engine.quick?.towns.length ?? 0,
    creature: own, town: town ? { ...townInfo(sim, town), trend: trends(state, sim, town), impress: impressOf(sim, town).total } : null, wish: town ? wishOf(sim, town.id).type : '',
    // the card must not share objects with the creature, or one update would hide the other
    picked: card === own && card ? structuredClone(card) : card,
  };
  if (god) next.miracles = miraclesOf(sim, engine.god);
  if (god) next.god = { miracle: god.hand.miracle ?? '', last: hasMiracle(sim, engine.god, lastMiracle(sim, engine.god)) ? lastMiracle(sim, engine.god) : '', signs: hasAbility(sim, engine.god, 'hand.signs'), several: hasAbility(sim, engine.god, HAND.several.item), ghost: hasAbility(sim, engine.god, HAND.ghost.item), holds: !!god.hand.holds && !engine.handControl?.pointer.down, mana: Math.round(god.mana), manaCap: manaCap(sim, engine.god), tribute: god.tribute, alignment: Math.round(god.alignment / 10), unlocked: [...god.unlocked], canUnlock: !!sim.handler('unlock'), load: { res: god.hand.res, amount: god.hand.amount, max: HAND.maxLoad } };
  // another thing: a new card instead of an updated one
  if (hud.picked && card && (hud.picked.id !== card.id || hud.picked.kind !== card.kind)) hud.picked = null;
  // playing together, the hand is ahead of the simulation
  if (god && engine.net && engine.handControl) next.god.miracle = engine.handControl.charged;
  if (next.troops.some((q) => q.men)) state.armed = sim.tick;
  next.held = holds(engine, state.lines[0]);
  sync(hud, next);
  dropAnswered(engine);
  readOn(engine, now - (state.looked ?? now)); state.looked = now;
  if (hud.dialog) { const [l] = state.lines; sync(hud.dialog, aimOf(engine, l)); }
  talkOfWeather(engine, say);
  if (hud.messages.some((m) => m.until <= now)) hud.messages = hud.messages.filter((m) => m.until > now);
  if (hud.hint && hud.hint.until <= now) hud.hint = null;
  if (hud.glint && !(state.glint > now)) hud.glint = '';
}

// ---------- events ----------

/** Place of an event in metres, for "go there". */
const spot = (e) => (Number.isFinite(e.x) && Number.isFinite(e.z) ? { x: e.x / 1000, z: e.z / 1000 } : null);
/** A line in the feed; the same one shortly afterwards is counted. at: place to show, topic: a newer one of the topic takes its place (clocks) */
export function message(engine, key, params = {}, tone = '', now = clock(), { at = null, topic = '' } = {}) {
  const { hud } = engine, last = topic && hud.messages.find((m) => m.topic === topic);
  if (last) { Object.assign(last, { key, params, tone, at, until: now + MESSAGE_MS }); return; }
  const old = hud.messages.find((m) => m.key === key && same(m.params, params));
  if (old) { old.count++; old.at = at; old.until = now + MESSAGE_MS; return; }
  hud.messages = [...hud.messages.slice(1 - MESSAGES), { id: stateOf(engine).next++, key, params, tone, at, topic, count: 1, until: now + MESSAGE_MS }];
}
/** Short words beside the hand. x, y: share of the picture 0 … 1 */
export function hint(engine, key, now = clock()) {
  const p = engine.handControl?.pointer ?? { nx: 0, ny: 0 };
  engine.hud.hint = { id: stateOf(engine).next++, key, x: (p.nx + 1) / 2, y: (1 - p.ny) / 2, until: now + HINT_MS };
}

const ours = (g, e) => g.sim.get(e.town)?.god === g.god;
const town = (key, tone, params = (_e) => ({})) => (g, e) => { if (ours(g, e)) message(g, key, params(e), tone); };
const creature = (key, tone) => (g, e) => { if (e.god === g.god) message(g, key, {}, tone); };
/** Events that name no god are for the player. */
const mineOrAll = (g, e) => e.god === undefined || e.god === g.god;
/** The land is decided: the end screen comes, once. */
function finish(engine, how) { const { hud } = engine; if (hud.over) return; if (how === 'won') { dropLines(engine); if (!engine.net && isUntold(engine.sim)) return; /* the ending is still to come and brings its own choice */ }
  hud.over = how; hud.paused = !engine.net && !engine.sim.gods?.[0]?.seat; /* where others play the world goes on */ hud.selected = 0; engine.tools?.stop(); }
/** News from the army with a place to go to. */
const news = (key, tone, params = (_e) => ({}), topic = (_e) => '') => (g, e) => { if (e.god === g.god) message(g, key, params(e), tone, undefined, { at: spot(e), topic: topic(e) }); };
const seconds = (ticks) => Math.max(1, Math.ceil(ticks / 10));
const nameOf = (g, id) => g.sim.get(id)?.name ?? '';
const inDuel = (g, e) => e.godA === g.god || e.godB === g.god;
/** Where the closing picture is shown: at the long table, see effects/campaign.js. Metres */
const closingPlace = (sim) => { const p = [...(sim?.all?.('relic') ?? [])].find((r) => r.relic === 'table') ?? sim?.def?.view ?? { x: 256000, z: 256000 }; return [p.x / 1000, p.z / 1000]; };
/** What the hand did before it heard that something else had been refused: that was told already */
const QUIET = new Set(['err.hand.empty', 'err.hand.full', 'err.hand.held', 'err.miracle.none']);
/** Alone, whoever hurries is not taken by surprise: an attack that is announced brings the normal speed back. Once per attack, as its second warning belongs to the first; then the player decides */
function slowDown(g, { town }) {
  if (g.net || !(g.speed > 1)) return;
  const s = stateOf(g), now = g.sim.tick, last = (s.slowed ??= {})[town];
  if (last !== undefined && now - last <= GOALS.sameRaid) return;
  s.slowed[town] = now; g.speed = g.hud.speed = 1; message(g, 'msg.slowed', {}, 'bad');
}
/** Key and values of a message; alone on an island it says which god it is. */
const named = (g, god, key, params) => { const who = whoIs(g.sim, god); return who ? [`${key}.who`, { ...params, who }] : [key, params]; };
/** Ticks between two words of the advisors about the same god */
const NAG = 1800;
/** A computer god regards this one differently (sim/systems/rival/watch.js): a messenger says how and why, from "irritated" on an advisor what helps */
function wary(g, e) {
  if (e.of !== g.god) return;
  const up = e.step > e.was, at = rivalsOf(g.sim, g.god).find((r) => r.god === e.god)?.at ?? null;
  message(g, ...named(g, e.god, up ? 'msg.wary' : 'msg.wary.less', { mood: e.step, ...(up ? { cause: e.why } : {}) }), up ? 'bad' : 'good', undefined, { at, topic: `wary ${e.god}` });
  const told = (stateOf(g).wary ??= {}), now = g.sim.tick;
  if (!up || e.step < 2 || g.hud.over || (told[e.god]?.step >= e.step && now - told[e.god].tick < NAG)) return;
  told[e.god] = { step: e.step, tick: now };
  const who = g.sim.gods[g.god].alignment < 0 ? 'russ' : 'flaum';
  say(g, { who, text: `wary.${who}.${e.step}` });
}
const EVENTS = {
  duel: (g, e) => { if (inDuel(g, e)) message(g, 'msg.duel', {}, 'bad', undefined, { at: spot(e) }); },
  duelEnd: (g, e) => { if (e.winnerGod === g.god) message(g, 'msg.duelWon', {}, 'good', undefined, { at: spot(e) }); else if (g.sim.get(e.loser)?.god === g.god) message(g, 'msg.duelLost', {}, 'bad', undefined, { at: spot(e) }); },
  /** The story is over; its lines follow, and nothing unread but its own scene stands before them */
  ending: (g, e) => { if (mineOrAll(g, e) && ['g', 'b', 'n'].includes(e.ending)) { const s = stateOf(g); s.lines = s.lines.filter((l) => l.scene.startsWith('end')); showLine(g); g.hud.ending = e.ending; g.hud.paused = true; g.tools?.stop(); g.rig?.lookAt(...closingPlace(g.sim), { dist: 70, time: 3 }); } },
  mustered: news('msg.mustered', 'good'), platoonLost: news('msg.platoonLost', 'bad'), levelUp: news('msg.levelUp', 'good', (e) => ({ level: e.level })), rout: news('msg.rout', 'bad'), rally: news('msg.rally', 'good'),
  noWay: (g, e) => { if (e.god === g.god) hint(g, 'msg.noWay'); },
  warning: (g, e) => { if (e.god !== g.god) return; message(g, ...(e.wonder ? [`warning.${e.wonder}`, {}] : named(g, e.by, 'msg.warning', { in: seconds(e.in), town: nameOf(g, e.town) })), 'bad', undefined, { at: spot(e), topic: `warning ${e.wonder ?? e.town}` }); if (!e.wonder) slowDown(g, e); },
  conquering: (g, e) => { const own = ours(g, e); if (own || e.god === g.god) message(g, ...(own ? named(g, e.god, 'msg.besieged', { left: seconds(e.left), town: nameOf(g, e.town) }) : ['msg.conquering', { left: seconds(e.left), town: nameOf(g, e.town) }]), own ? 'bad' : '', undefined, { at: spot(e), topic: `siege ${e.town}` }); },
  townTaken: (g, e) => {
    if (e.from === g.god && isAlone(g.sim)) g.hud.fell = fallOf(g.sim, { town: e.name, by: e.god, soldiers: g.sim.tick - (stateOf(g).armed ?? -ARMED) < ARMED ? 1 : 0 });
    if (e.god !== g.god && e.from !== g.god && whoIs(g.sim, e.god)) { message(g, ...named(g, e.god, 'msg.townTaken', { town: e.name }), '', undefined, { at: spot(e) }); return; }
    if (e.god === g.god || e.from === g.god) message(g, e.god === g.god ? 'msg.townTaken' : 'msg.townLost', { town: e.name }, e.god === g.god ? 'good' : 'bad', undefined, { at: spot(e), topic: `siege ${e.town}` });
  },
  wallBroken: (g, e) => { const own = ours(g, e); if (own || e.by === g.god) message(g, 'msg.wallBroken', {}, own ? 'bad' : 'good', undefined, { at: spot(e) }); },
  born: town('msg.born', 'good'),
  died: (g, e) => { if (ours(g, e)) message(g, ['age', 'hunger'].includes(e.cause) ? `msg.died.${e.cause}` : 'msg.died', {}, e.cause === 'age' ? '' : 'bad'); },
  overgrown: news('msg.overgrown', 'bad', (e) => ({ n: seconds(e.ticks) })),
  built: town('msg.built', 'good', (e) => ({ building: e.building })),
  blaze: (g, e) => { if (!ours(g, e)) return; message(g, 'msg.blaze', { building: e.building, in: seconds(e.in) }, 'bad', undefined, { at: spot(e), topic: `blaze ${e.id}` }); slowDown(g, { town: `blaze ${e.id}` }); },
  blazeOut: (g, e) => { if (ours(g, e)) message(g, 'msg.blazeOut', { building: e.building }, 'good', undefined, { at: spot(e), topic: `blaze ${e.id}` }); },
  destroyed: town('msg.destroyed', 'bad', (e) => ({ building: e.building })),
  dismissed: town('msg.dismissed', ''),
  disciple: (g, e) => { const p = g.sim.get(e.id); if (p && ours(g, p)) message(g, 'msg.disciple', { job: e.job }, 'good'); },
  creatureFaint: creature('msg.creatureFaint', 'bad'), creatureWake: creature('msg.creatureWake', 'good'), creatureFree: creature('msg.creatureFree', ''), creatureSwap: creature('msg.creatureSwap', 'good'),
  creatureCopy: (g, e) => { if (e.god === g.god) message(g, 'msg.creatureCopy', { deed: e.deed }, ''); },
  creatureSkill: (g, e) => { if (e.god === g.god) message(g, 'msg.creatureSkill', { skill: e.skill, step: e.step }, 'good'); },
  creatureFrantic: (g, e) => { if (e.god === g.god) message(g, `msg.creatureFrantic.${e.kind}`, {}, 'bad'); }, creatureCalm: (g, e) => { if (e.god === g.god) message(g, `msg.creatureCalm.${e.kind}`, {}, ''); }, creatureConsoled: creature('msg.creatureConsoled', 'good'),
  creatureTantrum: creature('msg.creatureTantrum', 'bad'), creatureTemper: (g, e) => { if (e.god === g.god && e.soothed) message(g, 'msg.creatureTemper', {}, 'good'); }, caught: (g, e) => { if (e.god === g.god) message(g, 'msg.caught', {}, 'good'); },
  creatureLonely: creature('msg.creatureLonely', ''), creatureVexed: (g, e) => { if (e.god === g.god) message(g, `msg.creatureVexed.${e.vice}`, {}, 'bad'); },
  creatureGentle: creature('msg.creatureGentle', ''),
  creatureNo: creature('msg.creatureNo', ''), creatureHides: creature('msg.creatureHides', ''), creatureChose: creature('msg.creatureChose', 'good'),
  helperSays: (g, e) => { if (e.god === g.god) message(g, `helper.${e.who}.${e.topic}`, { helper: e.who }, e.tone === 'happy' ? 'good' : ''); },
  mended: (g, e) => { if (e.god === g.god) message(g, e.together ? 'msg.mended.together' : 'msg.mended', {}, 'good'); },
  unlocked: (g, e) => { if (mineOrAll(g, e) && e.item) message(g, 'msg.unlocked', { item: e.item }, 'good'); },
  // quests tell it themselves
  tribute: (g, e) => { if (e.god === g.god && e.amount > 0 && !e.reason?.startsWith('quest.')) message(g, 'msg.tribute', { n: e.amount, reason: e.reason ?? '' }, 'good'); },
  peace: (g, e) => { message(g, 'msg.peace', { n: Math.round(e.left / 600) }, 'good'); },
  wary,
  peaceOver: (g) => { message(g, 'msg.peaceOver', {}, 'bad'); },
  groupWaits: (g, e) => { if (e.god === g.god) message(g, 'group.waits', { n: e.n }, 'good'); },
  groupJoins: (g, e) => { if (e.god === g.god) message(g, 'group.joins', { n: e.n }, 'good'); else if (g.sim.get(e.from)?.god === g.god && whoIs(g.sim, e.god)) message(g, ...named(g, e.god, 'msg.lured', { n: e.n }), 'bad', undefined, { at: spot(e) }); },
  groupRefused: (g, e) => { if (e.god === g.god) message(g, 'group.refused', { n: e.n }); },
  groupHunted: (g, e) => { if (e.god === g.god) message(g, 'group.hunted', {}, 'bad', undefined, { at: spot(e) }); },
  groupDies: (g, e) => { if (e.god === g.god) message(g, 'group.dies', {}, 'bad'); },
  townEmpty: (g, e) => {
    if (e.was === g.god && isAlone(g.sim)) g.hud.fell = fallOf(g.sim, { town: e.name });
    if (e.was !== g.god && e.god !== g.god && whoIs(g.sim, e.god)) { message(g, ...named(g, e.god, 'msg.townWon', { town: e.name }), '', undefined, { at: spot(e) }); return; }
    if (e.was === g.god || e.god === g.god) message(g, e.village ? 'town.village.empty' : 'town.empty', {}, e.was === g.god ? 'bad' : '');
  },
  questNew: (g, e) => { if (mineOrAll(g, e)) message(g, 'msg.questNew', { quest: `quest.${g.sim.land}.${e.id}` }); },
  questDone: (g, e) => { if (mineOrAll(g, e)) message(g, e.tribute ? 'msg.questDone.pay' : 'msg.questDone', { quest: `quest.${g.sim.land}.${e.id}`, ...(e.tribute ? { n: e.tribute } : {}) }, 'good'); },
  look: (g, e) => { const at = spot(e); if (at && mineOrAll(g, e)) look(g, at); },
  say: (g, e) => { if (mineOrAll(g, e)) say(g, { who: e.who ?? 'mira', text: e.line, scene: e.scene, talk: e.talk, now: e.now, of: e.of }); },
  arrived: (g, e) => { if (ours(g, e)) message(g, 'msg.arrived', { n: e.n }, 'good'); },
  landWon: (g, e) => { if (mineOrAll(g, e)) finish(g, 'won'); }, landLost: (g, e) => { if (mineOrAll(g, e)) finish(g, 'lost'); },
  /** The game goes on with a newer version of the land */
  scriptUpdated: (g) => message(g, 'msg.scriptUpdated'),
  weather: weatherNews, lightning: weatherNews,
  scriptError: (g, e) => { if (isNews(g.sim, e.error)) message(g, 'msg.scriptError'); },
  godOut: (g, e) => {
    // alone it is over then, together the allies may still hold out
    if (e.god === g.god) { if (g.sim.gods[g.god]?.seat && !resultOf(g.sim, g.god)) message(g, 'msg.selfOut', {}, 'bad'); return; }
    const ally = allied(g.sim, g.god, e.god);
    message(g, ...(ally ? ['msg.allyOut', {}] : named(g, e.god, 'msg.godOut', {})), ally ? 'bad' : 'good');
  },
  gift: (g, e) => { if (e.to === g.god) message(g, `msg.gift.${e.res}`, { n: e.amount }, 'good', undefined, { at: spot(e) }); else if (e.god === g.god) message(g, 'msg.gave', {}, 'good', undefined, { at: spot(e) }); },
  seat: (g, e) => { if (e.god !== g.god) message(g, `msg.seat.${e.on}`); },
  reject: (g, e) => { if (e.god === g.god && e.cmd?.type !== 'hand' && !(g.net && QUIET.has(e.code))) hint(g, e.code); },
};
/** Every event of the simulation once. */
export function hudEvent(engine, e) { if (Object.hasOwn(EVENTS, e.type)) EVENTS[e.type](engine, e); }
