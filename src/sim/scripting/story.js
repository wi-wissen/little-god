// The course of a story: what a mission.py lays down while it is read (quests, steps, events, lines: rows for systems/goals/rows.js), and what
// runs by itself during the game (@on, @every, wait, choice).

import { LINES } from '../data/lines.js';
import { event as eventOf, nodes } from '../systems/goals/tree.js';
import { around, bind, godOf, list, ticks, word, written } from './args.js';
import { askerOf, condition, deedsOf, describing, fields, inside, lineOf, made, textsOf } from './ask.js';
import { SCRIPTS } from '../data/scripts.js';
import { M } from '../fixed.js';
import { gameError, machine } from './machine.js';

const WAY = { good: 'g', evil: 'b' };
/** An advisor on the wrong side is a mistake of the author, not a surprise. */
function advises(who, side, id) { const right = side === 'good' ? 'flaum' : 'russ'; if (who !== right) throw gameError('advice', { id, side, who, right }); }

export function makeStory(env) {
  const at = (v) => (v === undefined || v === null ? undefined : written('place', v, 'at'));
  const later = (ctx, name) => { if (!describing(ctx)) throw gameError('onlyOutside', { name }); };
  const key = (id) => `l${env.land.no}.${id}`;
  /** Put a line of the script under the key that the engine speaks */
  const tell = (id, v, name) => { if (v !== undefined && v !== null) env.speak(lineOf(v, name), id); };
  const title = (id, v) => { if (v === undefined || v === null) return; if (!(v instanceof machine().PyHost) || v.cls !== 'text') throw gameError('text', { name: 'title' }); env.write(`${id}.name`, inside(v)); };

  const size = { rows: 0, deeds: 0, parts: 0 };
  function add(row, name, form) {
    // The state of the rows is kept under their names: constructor, toString … are none
    if (!form.test(row.id) || row.id in Object.prototype) throw gameError('rowId', { name, id: row.id });
    if (env.land.table.some((r) => r.id === row.id)) throw gameError('twice', { id: row.id });
    // Nobody counts what the engine of the goals does during the game, so the table itself has to stay small
    size.rows++; size.deeds += row.do?.length ?? 0;
    for (const c of [row.when, row.if, row.until, row.stuck]) if (c) for (const n of nodes(c)) size.parts += 1 + Math.trunc((n.t === 'fn' && n.name === 'near' ? Number(n.args[2]) : n.r ? n.r / M : 0) / SCRIPTS.look);
    for (const k of Object.keys(size)) if (size[k] > SCRIPTS[k]) throw gameError('table', { part: k, max: SCRIPTS[k] });
    env.land.table.push(Object.fromEntries(Object.entries(row).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length))));
    return row.id;
  }
  /** The ways of a quest or trifle */
  function solve(name, id, a, ways) {
    for (const side of ways) {
      if (!(a[side] instanceof machine().PyHost) || a[side].cls !== 'way') throw gameError('wayNeeded', { id, side });
      const w = inside(a[side]), k = WAY[side], tip = key(`${id}.${side === 'good' ? 'f' : 'r'}`), sign = side === 'good' ? 1 : -1;
      // Who speaks for this way, and does it lead where it says?
      if (w.advice) { advises(w.advice.who, side, id); env.speak(w.advice, tip); } else if (Object.hasOwn(LINES, tip)) advises(LINES[tip], side, id);
      for (const d of w.do) if (d.name === 'align' && (w.even ? Number(d.args[0]) : Number(d.args[0]) * sign < 0)) throw gameError('sense', { id, side });
      if (w.line) env.speak(w.line, key(`${id}.${k}`));
      add({ id: `${id}.${k}`, when: w.when, if: w.if, do: w.do, at: w.at, to: w.to, even: w.even }, name, /./);
    }
  }
  /** each=True: once for each person at the table */
  const eachOf = (kind, v) => (v !== undefined && v !== null && machine().truthy(v) ? `${kind}.each` : kind);
  /** event(id, condition?, deed, deed …): the first one may be a condition */
  const split = (rest, name) => {
    const { PyHost } = machine(), first = rest[0], asks = first === null || (first instanceof PyHost && (first.cls === 'condition' || first.cls === 'value'));
    return { cond: asks && first !== null ? condition(first, name) : undefined, acts: deedsOf(asks ? rest.slice(1) : rest, name) };
  };
  const maybe = (v, name) => (v === undefined || v === null ? undefined : condition(v, name));

  return {
    way(ctx, args, kw) {
      later(ctx, 'way');
      const a = bind('way', 'condition *deeds', args, kw, ['at', 'to', 'when', 'advice', 'line', 'neutral']);
      return made('way', { even: a.neutral !== undefined && a.neutral !== null && machine().truthy(a.neutral) ? 1 : undefined, when: maybe(a.when, 'when'), if: condition(a.condition, 'way'), do: deedsOf(a.deeds, 'way'), at: at(a.at), to: a.to === undefined || a.to === null ? undefined : written('place', a.to, 'to'), advice: a.advice ? lineOf(a.advice, 'advice') : undefined, line: a.line ? lineOf(a.line, 'line') : undefined });
    },
    /** A small hidden thing: like a quest that nobody announces, k1, k2 … */
    trifle(ctx, args, kw) {
      later(ctx, 'trifle');
      const a = bind('trifle', 'id *deeds', args, kw, ['when', 'good', 'evil']), id = word(a.id, 'id'), ways = ['good', 'evil'].filter((s) => a[s]);
      if (!ways.length) throw gameError('noWay', { id });
      add({ id, when: maybe(a.when, 'when'), do: deedsOf(a.deeds, 'trifle') }, 'trifle', /^k\d+$/);
      solve('trifle', id, a, ways);
      return id;
    },
    quest(ctx, args, kw) {
      later(ctx, 'quest');
      const a = bind('quest', 'id *deeds', args, kw, ['when', 'until', 'at', 'title', 'ask', 'good', 'evil']), id = word(a.id, 'id'), ways = ['good', 'evil'].filter((s) => a[s]);
      if (!ways.length) throw gameError('noWay', { id });
      add({ id, when: maybe(a.when, 'when'), do: deedsOf(a.deeds, 'quest'), until: maybe(a.until, 'until'), at: at(a.at) }, 'quest', /^q\d+$/);
      title(key(id), a.title);
      tell(key(`${id}.ask`), a.ask, 'ask');
      solve('quest', id, a, ways);
      return id;
    },
    step(ctx, args, kw) {
      later(ctx, 'step');
      const a = bind('step', 'id condition *deeds', args, kw, ['when', 'at', 'to', 'stuck', 'title', 'line', 'tip', 'praise', 'skip', 'until']), id = word(a.id, 'id');
      add({ id, when: maybe(a.when, 'when'), if: condition(a.condition, 'step'), until: maybe(a.until, 'until'), stuck: maybe(a.stuck, 'stuck'), do: deedsOf(a.deeds, 'step'), at: at(a.at), to: a.to === undefined || a.to === null ? undefined : written('place', a.to, 'to'), skip: a.skip !== undefined && a.skip !== null && machine().truthy(a.skip) ? 1 : undefined }, 'step', /^t\d+$/);
      title(key(id), a.title); tell(key(id), a.line, 'line'); tell(key(`${id}.tip`), a.tip, 'tip'); tell(key(`${id}.ok`), a.praise, 'praise');
      return id;
    },
    objective(ctx, args, kw) {
      later(ctx, 'objective');
      const a = bind('objective', 'id condition *deeds', args, kw, ['when', 'at', 'title', 'line']), id = word(a.id, 'id');
      add({ id, when: maybe(a.when, 'when'), if: condition(a.condition, 'objective'), do: deedsOf(a.deeds, 'objective'), at: at(a.at) }, 'objective', /^(goal|hold|last)$/);
      title(key(id), a.title); tell(key(id), a.line, 'line');
      return id;
    },
    event(ctx, args, kw) {
      later(ctx, 'event');
      const a = bind('event', 'id *rest', args, kw, ['when', 'until', 'again', 'at', 'line']), id = word(a.id, 'id'), { cond, acts } = split(a.rest, 'event');
      add({ id, when: maybe(a.when, 'when'), if: cond, do: acts, until: maybe(a.until, 'until'), again: a.again === undefined || a.again === null ? undefined : ticks(a.again, 'again'), at: at(a.at) }, 'event', /^(?!(t|q|k)\d+$|goal$|hold$)[A-Za-z]\w*$/);
      tell(key(id), a.line, 'line');
      return id;
    },
    /** hint("q1", at="Pstair", tip=line(…)): where the arrow points, what the advisor says to somebody who is stuck */
    hint(ctx, args, kw) {
      later(ctx, 'hint');
      const a = bind('hint', 'id at? tip?', args, kw), id = written('row', a.id), row = env.land.table.find((r) => r.id === id);
      if (!row) throw gameError('noRow', { id });
      if (a.at !== undefined) row.at = at(a.at);
      if (a.tip !== undefined) { if (!/^t\d+$/.test(id)) throw gameError('tipStep', { id }); tell(key(`${id}.tip`), a.tip, 'tip'); }
      return null;
    },
    line(ctx, args, kw) { const a = bind('line', 'who de? en?', args, kw); return made('line', { who: word(a.who, 'who'), ...textsOf(a, 'line') }); },
    text(ctx, args, kw) { return made('text', textsOf(bind('text', 'de? en?', args, kw), 'text')); },
    /** The scene at the beginning of the land */
    intro(ctx, args, kw) { later(ctx, 'intro'); bind('intro', '*lines', args, kw).lines.forEach((l, i) => tell(key(`in${i + 1}`), l, 'intro')); return null; },
    /** … and at its end, by alignment */
    outro(ctx, args, kw) { later(ctx, 'outro'); const a = bind('outro', 'good evil middle?', args, kw); for (const [k, v] of [['g', a.good], ['b', a.evil], ['n', a.middle ?? a.good]]) list(v).forEach((l, i) => tell(key(`out.${k}${i + 1}`), l, 'outro')); return null; },

    // ---------- during the game ----------

    /** @on("impact", kind="rock", at="Pstair", r=8), @on("start", each=True) */
    on(ctx, args, kw) {
      later(ctx, 'on');
      const { PyFunction, PyPartial, PyBuiltin } = machine(), fn = args.at(-1);
      if (!(fn instanceof PyFunction)) return new PyPartial(new PyBuiltin('on'), args, Object.entries(kw));
      const type = word(args[0], 'event');
      if (args.length !== 2) throw new (machine().ScriptError)('argCount', { name: 'on', max: 1, given: args.length - 1 });
      env.listen(eachOf('on', kw.each), type === 'start' ? null : { ...eventOf(type, fields(kw, ['at', 'r', 'each'])), ...around({ at: kw.at, r: kw.r }) }, type, fn);
      return fn;
    },
    /** @every("30s") */
    every(ctx, args, kw) {
      later(ctx, 'every');
      const { PyFunction, PyPartial, PyBuiltin } = machine(), fn = args.at(-1);
      if (!(fn instanceof PyFunction)) return new PyPartial(new PyBuiltin('every'), args, Object.entries(kw));
      const a = bind('every', 'time', args.slice(0, -1), kw, ['each']), n = ticks(a.time, 'time');
      if (!n) throw gameError('time', { name: 'every', value: '0' });
      env.listen(eachOf('every', a.each), n, '', fn);
      return fn;
    },
    wait(ctx, args, kw) { const { time: t } = bind('wait', 'time', args, kw); running(ctx, 'wait'); return new (machine().Suspend)({ until: env.sim.tick + Math.max(1, ticks(t, 'time')) }); },
    /** True when it came true, False when the time was over */
    wait_until(ctx, args, kw) {
      const a = bind('wait_until', 'condition timeout?', args, kw);
      running(ctx, 'wait_until');
      return new (machine().Suspend)({ cond: callable(a.condition), until: a.timeout === undefined ? 0 : env.sim.tick + Math.max(1, ticks(a.timeout, 'timeout')) });
    },
    /** choice(good=(lambda: …, line("flaum", …)), evil=(lambda: …, line("russ", …))) → "good" or "evil", whichever the player does first */
    choice(ctx, args, kw) {
      const a = bind('choice', '', args, kw, ['good', 'evil', 'timeout', 'god']), ways = {};
      running(ctx, 'choice');
      const god = askerOf(env, ctx, godOf(a));
      if (!env.sim.gods[god]) throw gameError('noGod', { god });
      for (const side of ['good', 'evil']) {
        if (a[side] === undefined) throw new (machine().ScriptError)('argMissing', { name: 'choice', arg: side });
        const [fn, tip] = list(a[side]);
        ways[side] = callable(fn);
        if (tip) { const l = lineOf(tip, side); advises(l.who, side, 'choice'); env.sim.emit('say', { god, who: l.who, line: { de: l.de, en: l.en } }); }
      }
      return new (machine().Suspend)({ ...ways, until: a.timeout === undefined ? 0 : env.sim.tick + Math.max(1, ticks(a.timeout, 'timeout')) });
    },
  };
  function running(ctx, name) { if (describing(ctx)) throw gameError('onlyInside', { name }); if (!env.sim) throw gameError('noWorld', { name }); }
}
const callable = (v) => { const { PyFunction, ScriptError, typeName } = machine(); if (!(v instanceof PyFunction)) throw new ScriptError('type', { what: 'callableNeeded', type: typeName(v) }); return v; };

