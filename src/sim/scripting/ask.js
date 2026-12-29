// Questions and deeds: the commands that stand for VALUES and ACTIONS of systems/goals. Two ways of asking:
//   while the script is read (outside of functions)   a condition or deed for later, built with systems/goals/tree.js; the engine of the
//                                                     goals watches it, so progress, counters and speed are its own
//   inside of functions (@on, @every …)               the answer now, a whole number; a deed happens at once
// tests/sim/scripting/commands.test.js fails when a value or an action has no command here.

import { DAY, TICKS_PER_SECOND, clamp, idiv } from '../fixed.js';
import { dayTick } from '../clock.js';
import { SCRIPTS } from '../data/scripts.js';
import { LINES } from '../data/lines.js';
import { WEATHER } from '../data/weather.js';
import { act, finish, isFull, isOwn, together } from '../systems/goals/actions.js';
import { creatureOf } from '../systems/creature.js';
import { VALUES } from '../systems/goals/values.js';
import * as T from '../systems/goals/tree.js';
import { personsOf, townBy, view } from '../systems/goals/world.js';
import { around, bind, forOf, godOf, list, oneOf, real, string, ticks, townSeen, whole, word, written, writtenAll } from './args.js';
import { ACTS as TRIFLES } from '../lands/trifles.js';
import { gameError, machine } from './machine.js';

/** command: [value, arguments, more?]; unit 's': ticks there, seconds here; at: also takes at= and r= */
export const QUESTIONS = {
  people: ['people', 'town'], mood: ['mood', 'town'], prosperity: ['impress', 'town'], threshold: ['threshold', 'town'], stock: ['stock', 'town goods'],
  built: ['built', 'anytown types', { at: 1 }], sites: ['sites', 'anytown types'], gone: ['gone', 'town'], owner: ['owner', 'town who:god'], disciples: ['disciples', 'town job?'], working: ['working', 'town job'],
  favour: ['favour', 'town'], fear: ['fear', 'town'], homeless: ['homeless', ''], hungry: ['hungry', ''], waiting: ['waiting', ''], unmanned: ['unmanned', ''], zeal: ['zeal', ''],
  near: ['near', 'what place metres'], held: ['held', 'what'], far: ['far', 'place to:place'], height: ['height', 'what'], there: ['there', 'what'], watching: ['watching', 'place'],
  role: ['role', 'role'], alignment: ['align', ''], mana: ['mana', ''], tribute: ['tribute', ''], unlocked: ['unlocked', 'item'], stance: ['stance', 'who:god stance'], flag: ['flag', 'flag'],
  raids: ['raids', ''], foes: ['foes', ''], attacked: ['attacked', ''],
  time: ['time', '', { unit: 's' }], night: ['night', ''], since: ['since', 'row', { unit: 's' }], open_for: ['open', 'row', { unit: 's' }], idle: ['idle', '', { unit: 's' }], groups: ['groups', ''], heard: ['heard', 'line'], steered: ['steered', 'steer'],
};
/** command: [action, arguments]; `kind` of give_tribute() chooses between two of them */
export const DEEDS = {
  give_tribute: ['silver', 'number'], add_favour: ['favour', 'town number'], add_fear: ['fear', 'town number'], give: ['give', 'town goods number:load'], arrive: ['join', 'town number:people place'],
  set_job: ['job', 'who job'], plead: ['plead', 'town number:people tag?'], settle: ['settle', 'who town'], damage: ['wound', 'town types percent:number most:number?'],
  spawn: ['spawn', 'what:thing place amount?'], remove: ['remove', 'what'], keep: ['keep', 'what'],
  add_alignment: ['align', 'number'], add_mana: ['mana', 'number'], grow: ['grow', 'number'], unlock: ['unlock', 'item'], unlock_miracle: ['unlock', 'item'], set_flag: ['flag', 'flag number?'],
  attack: ['raid', 'start:place to:place number:people arm who:god? take:number?'], truce: ['truce', 'who:god time'], set_stance: ['stance', 'who:god stance'], delay_attack: ['delay', 'who:god time'],
  react: ['react', 'line of:row?'], scene: ['scene', 'line at:place? of:row?'], look_at: ['look', 'place'], chime: ['chime', ''], win: ['win', ''], ending: ['end', ''],
};
/** The other actions, which are more than their arguments: say() and give_tribute(kind="bronze") */
export const ALSO = { say: 'say', give_tribute: 'bronze' };
/** Is the script being read? Then nothing happens yet. */
export const describing = (ctx) => ctx.task?.meta?.kind === 'main';
export const symbol = (cls, id) => new (machine().PyHost)(cls, id);
/** Something for later: a question, condition, deed, way, line or text. The machine only passes it on, so it keeps it as one word. */
export function made(cls, data) { const id = JSON.stringify(data); if (id.length > SCRIPTS.made) throw gameError('long', { name: cls, max: SCRIPTS.made }); return symbol(cls, id); }
export const inside = (v) => JSON.parse(v.id);
const isSymbol = (v, ...cls) => v instanceof machine().PyHost && cls.includes(v.cls);
/** Tree of a condition; a question alone means "at least 1" */
export function condition(v, name) { if (isSymbol(v, 'condition', 'value')) return T.truth(inside(v)); throw gameError('condition', { name, type: machine().typeName(v) }); }
export function deedsOf(items, name) { return items.map((d) => { if (!isSymbol(d, 'deed')) throw gameError('deed', { name, type: machine().typeName(d) }); return inside(d); }); }

/** The world as the player of this god sees it */
export function viewOf(env, god) { if (!env.sim.gods[god]) throw gameError('noGod', { god }); return view(env.sim, god); }
const live = (env, name) => { machine().spend(SCRIPTS.command * 4); if (!env.sim) throw gameError('noWorld', { name }); };
const mineOf = (god) => (god === undefined ? {} : { god });
/** About whom is this function? Playing together, one that somebody's deed has started, or one for each (each=True), is about him: god in its
 *  meta data. All others are about everybody; what they ask about "home" they ask for the first person. */
export const aboutOf = (ctx) => ctx.task?.meta?.god;
export const askerOf = (env, ctx, god) => god ?? aboutOf(ctx) ?? (env.sim ? personsOf(env.sim)[0] : 0);
/** For whom is a deed? @param {number|'*'|undefined} god as the script says it @param {any} d the deed as goals/tree.js has it @returns {number[]} */
function targetsOf(env, ctx, god, d) {
  const all = personsOf(env.sim);
  if (god === '*') return all;
  if (god === undefined && aboutOf(ctx) === undefined && isOwn(env.land, d)) return all;
  return [askerOf(env, ctx, god)];
}

// ---------- operators between questions: people("salt") + 3 >= 10 ----------

const isCompare = (op) => ['==', '!=', '<', '>', '<=', '>='].includes(op);
/** @returns {any} undefined: Python decides */
export function operator(op, a, b) {
  const { PyHost, isNum, typeName, SYMBOLIC } = machine(), mine = (v) => v instanceof PyHost && SYMBOLIC.has(v.cls);
  if (!mine(a) && !mine(b)) return undefined;
  if (op === 'not') return made('condition', T.not(condition(a, 'not')));
  if (isSymbol(a, 'condition') || isSymbol(b, 'condition')) { if (isCompare(op) || '+-*'.includes(op)) throw gameError('conditionMath', { op }); return undefined; }
  const span = isSymbol(a, 'duration') || isSymbol(b, 'duration');
  if (b === undefined) return op === '-' ? made(a.cls, T.calc('-', T.num(0), inside(a))) : undefined;
  const side = (v) => {
    if (mine(v)) return inside(v);
    if (span && op !== '*' && (typeof v === 'string' || (isNum(v) && real(v, op) > 0))) return T.num(ticks(v, op)); // -1: has not happened yet
    if (!isNum(v)) throw gameError('conditionWith', { op, type: typeName(v) });
    return T.num(whole(v, op));
  };
  if (isCompare(op)) return made('condition', T.compare(op === '==' ? '=' : op, side(a), side(b)));
  if (op === '+' || op === '-' || op === '*') return made(span ? 'duration' : 'value', T.calc(op, side(a), side(b)));
  return undefined;
}

// ---------- the commands ----------

function question(env, name, [value, spec, { unit, at } = /** @type {any} */ ({})]) {
  return (ctx, args, kw) => {
    const a = bind(name, spec, args, kw, at ? ['at', 'r', 'god'] : ['god']), given = writtenAll(name, spec, a), god = godOf(a), where = at ? around(a) : null;
    if (describing(ctx)) return made(unit ? 'duration' : 'value', { ...T.value(value, ...given), ...where, ...mineOf(god) });
    live(env, name);
    const n = VALUES[value].of(viewOf(env, askerOf(env, ctx, god)), given, where);
    return Math.trunc(unit && n > 0 ? idiv(n, TICKS_PER_SECOND) : n);
  };
}
const ROW = { kind: 'event', quest: '' };
/** One deed: for later, or now */
export function deed(env, ctx, name, action, given, god) {
  if (describing(ctx)) return made('deed', { ...T.deed(action, ...given), ...mineOf(god) });
  live(env, name);
  if (isFull(env.sim, action, given)) throw gameError('full');
  const d = T.deed(action, ...given), views = targetsOf(env, ctx, god, d).map((g) => viewOf(env, g));
  if (action === 'flag') for (const { god: { flags = {} } } of views) if (!Object.hasOwn(flags, given[0]) && Object.keys(flags).length >= SCRIPTS.flags) throw gameError('memory', { max: SCRIPTS.flags });
  together(env.sim, () => { for (const w of views) act(w, [d], ROW); });
  return null;
}
const doing = (env, name, [action, spec]) => (ctx, args, kw) => { 
  const a = bind(name, spec, args, kw, ['god']), given = writtenAll(name, spec, a);
  if (action === 'spawn' && given.length < 3 && ['food', 'wood', 'ore'].includes(given[0])) throw new (machine().ScriptError)('argMissing', { name, arg: 'amount' });
  return deed(env, ctx, name, action, given, forOf(a));
};

const FIELD = /^\w+(\|\w+)*$/;
/** kind="rock", id="smokehouse", flew=120, start=("Pspit", 12) → fields of an event */
export function fields(kw, except) {
  const out = [];
  for (const key of Object.keys(kw)) {
    const k = key.replace(/_$/, ''), v = kw[key];
    if (except.includes(k)) continue;
    if (k === 'start') { const [p, r] = list(v); out.push(['from', `${written('place', p)}/${written('metres', r)}`]); continue; }
    out.push([word(k, key), v === null ? 'undefined' : v === '*' ? '*' : typeof v === 'string' ? word(v, k, /^[\w.]+(\|[\w.]+)*$/) : machine().isNum(v) ? written('number', v) : list(v).map((x) => word(x, k, FIELD)).join('|')]);
  }
  return Object.fromEntries(out);
}
const onlyLater = (ctx, name) => { if (!describing(ctx)) throw gameError('onlyOutside', { name }); };
const joined = (name, join) => (ctx, args, kw) => {
  onlyLater(ctx, name);
  const { conditions } = bind(name, '*conditions', args, kw), all = conditions.length === 1 ? list(conditions[0]) : conditions;
  if (!all.length) throw gameError('condition', { name, type: 'nothing' });
  return made('condition', join(...all.map((c) => condition(c, name))));
};

/** A line of a figure in both languages. An advisor stands for one side only: Flaum for the good one, Ruß for the evil one. */
export function lineOf(v, name) { if (!isSymbol(v, 'line')) throw gameError('line', { name, type: machine().typeName(v) }); return inside(v); }
export function textsOf(a, name) { for (const k of ['de', 'en']) { if (a[k] === undefined) throw gameError('bothLanguages', { name }); if (string(a[k], k).length > 600) throw gameError('long', { name, max: 600 }); } return { de: a.de, en: a.en }; }

/** @param {any} env { sim, land, … } see api.js @returns {Record<string, Function>} */
export function makeAsk(env) {
  const out = {};
  for (const name in QUESTIONS) out[name] = question(env, name, QUESTIONS[name]);
  for (const name in DEEDS) out[name] = doing(env, name, DEEDS[name]);
  return Object.assign(out, {
    give_tribute(ctx, args, kw) {
      const a = bind('give_tribute', 'number kind?', args, kw, ['god']), kind = a.kind ?? 'silver';
      if (kind !== 'silver' && kind !== 'bronze') throw gameError('choice', { name: 'kind', list: 'silver, bronze' });
      return deed(env, ctx, 'give_tribute', kind, [written('number', a.number)], forOf(a));
    },
    say(ctx, args, kw) {
      const a = bind('say', 'who de? en?', args, kw, ['god', 'of']), god = forOf(a), of = a.of === undefined ? [] : [written('row', a.of, 'of')];
      if (a.de === undefined && a.en === undefined) { const id = written('line', a.who); if (!Object.hasOwn(LINES, id) && !env.land.lines[id]) throw gameError('noLine', { id }); return deed(env, ctx, 'say', 'say', [id, ...of], god); }
      const who = word(a.who, 'who'), both = textsOf(a, 'say');
      if (describing(ctx)) return deed(env, ctx, 'say', 'say', [env.speak({ who, ...both }), ...of], god);
      live(env, 'say');
      for (const g of targetsOf(env, ctx, god, T.deed('say'))) { viewOf(env, g); env.sim.emit('say', { god: g, who, line: { ...both } }); }
      return null;
    },
    scene(ctx, args, kw) {
      const a = bind('scene', 'line at? of?', args, kw, ['god']);
      return deed(env, ctx, 'scene', 'scene', [written('line', a.line), ...(a.at === undefined && a.of === undefined ? [] : [a.at === undefined ? '' : written('place', a.at, 'at')]), ...(a.of === undefined ? [] : [written('row', a.of, 'of')])], forOf(a));
    },
    /** Something of the land itself, written in JavaScript: { acts } of its index.js */
    deed(ctx, args, kw) {
      const { name, rest, god } = bind('deed', 'name *rest', args, kw, ['god']), key = word(name, 'name');
      if (!Object.hasOwn(env.land.acts ?? {}, key)) throw gameError('noDeed', { name: key });
      return deed(env, ctx, 'deed', key, rest.map((v) => (typeof v === 'string' ? word(v, 'deed', /^[+-]?\w+(:\w+)?$/) : written('number', v))), forOf({ god }));
    },
    lose: (ctx, args, kw) => { const a = bind('lose', '', args, kw, ['god']); return deed(env, ctx, 'lose', 'lose', [], forOf(a)); },
    set_weather(ctx, args, kw) {
      const a = bind('set_weather', 'kind strength? time?', args, kw);
      return deed(env, ctx, 'set_weather', 'weather', [oneOf(a.kind, 'kind', Object.keys(WEATHER.kinds)), written('number', a.strength ?? 70), String(ticks(a.time ?? '3m', 'time'))]);
    },

    // ---------- only inside of functions ----------
    weather(ctx, args, kw) { bind('weather', '', args, kw); if (describing(ctx)) throw gameError('onlyInside', { name: 'weather' }); live(env, 'weather'); return env.sim.weather?.kind ?? 'clear'; },
    time_of_day(ctx, args, kw) { bind('time_of_day', '', args, kw); if (describing(ctx)) throw gameError('onlyInside', { name: 'time_of_day' }); live(env, 'time_of_day'); return idiv(dayTick(env.sim) * 24, DAY); },
    creature(ctx, args, kw) {
      const a = bind('creature', '', args, kw, ['god']), god = askerOf(env, ctx, godOf(a));
      if (describing(ctx)) throw gameError('onlyInside', { name: 'creature' });
      live(env, 'creature');
      return creatureOf(env.sim, god) ? symbol('creature', god) : null;
    },
    town(ctx, args, kw) {
      const a = bind('town', 'name?', args, kw, ['god']), god = askerOf(env, ctx, godOf(a)), name = a.name === undefined ? 'town' : written('town', a.name);
      if (describing(ctx)) throw gameError('onlyInside', { name: 'town' });
      live(env, 'town');
      return townBy(viewOf(env, god), name) ? symbol('town', townSeen(name, god, personsOf(env.sim).length > 1)) : null;
    },

    // ---------- only while the script is read ----------
    count(ctx, args, kw) { onlyLater(ctx, 'count'); const { event } = bind('count', 'event', args, only(kw, ['event'])); return made('value', { ...T.event(word(event, 'event'), fields(kw, ['event', 'at', 'r'])), ...around(own(kw)) }); },
    total(ctx, args, kw) {
      onlyLater(ctx, 'total');
      const a = bind('total', 'event field', args, only(kw, ['event', 'field']));
      return made('value', T.sum(T.event(word(a.event, 'event'), fields(kw, ['event', 'field'])), word(a.field, 'field')));
    },
    gained(ctx, args, kw) { onlyLater(ctx, 'gained'); const { value } = bind('gained', 'value', args, kw); if (!isSymbol(value, 'value', 'duration')) throw gameError('question', { name: 'gained' }); return made(value.cls, T.more(inside(value))); },
    done(ctx, args, kw) { const a = bind('done', 'row', args, kw, ['god']), id = written('row', a.row), god = godOf(a); if (describing(ctx)) return made('condition', { ...T.row(id), ...mineOf(god) }); live(env, 'done'); return viewOf(env, askerOf(env, ctx, god)).rows[id]?.s === 2; },
    after(ctx, args, kw) { onlyLater(ctx, 'after'); return made('condition', T.after(ticks(bind('after', 'time', args, kw).time, 'time'))); },
    lasting(ctx, args, kw) { onlyLater(ctx, 'lasting'); const a = bind('lasting', 'condition time', args, kw); return made('condition', T.lasting(condition(a.condition, 'lasting'), ticks(a.time, 'time'))); },
    all_of: joined('all_of', T.all),
    any_of: joined('any_of', T.any),
    in_turn: joined('in_turn', T.chain),
  });
}
const only = (kw, names) => { const o = Object.create(null); for (const k of names) if (k in kw) o[k] = kw[k]; return o; };
const own = (kw) => ({ at: kw.at, r: kw.r });

/** Deeds that systems/goals/actions.js does not have; every land with a script brings them along (def.acts). */
export const ACTS = {
  ...TRIFLES,
  lose: (w) => finish(w, 'lost'),
  /** weather(rain,70,1800): strength in percent, for so many ticks; then the sky goes on as before */
  weather({ sim }, [kind, strength, n]) {
    const w = WEATHER.kinds[kind], ticks = Math.max(2 * WEATHER.fade, Number(n)), top = clamp(Number(strength) * 10, 0, 1000), s = sim.sys.weather;
    Object.assign(s, { kind, top, strength: 0, since: sim.tick, until: sim.tick + ticks, flash: sim.tick + WEATHER.fade });
    s.aim = { dir: s.wind.dir, speed: idiv(w.wind[0] + w.wind[1], 2) };
    sim.emit('weather', { kind, strength: top, ticks });
  },
};
