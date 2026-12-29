// What is wrong with the story of a world: a script that cannot be read, names that nobody bears, quests without an end, a world that
// can never be won. The mission.py is read as for a game, but nothing of it stays behind and no world is built. Same list as check.js.

import { ACTS as TRIFLES } from '../lands/trifles.js';
import { ACTIONS } from '../systems/goals/actions.js';
import { rowsOf } from '../systems/goals/rows.js';
import { nodes } from '../systems/goals/tree.js';
import { VALUES } from '../systems/goals/values.js';
import { ACTS } from '../scripting/ask.js';
import { makeEnv, read } from '../scripting/land.js';
import { machine } from '../scripting/machine.js';
import { heritage } from './land.js';
import { rivalsIn } from './script.js';

const ID = 'checked', OPS = { '>=': (a, b) => a >= b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '<': (a, b) => a < b, '=': (a, b) => a === b, '!=': (a, b) => a !== b }, TURNED = { '>=': '<', '<=': '>', '>': '<=', '<': '>=', '=': '!=', '!=': '=' };

/** Read the story of a world. @returns {{ land?: any, handlers?: any[], error?: any }} error: ScriptError as plain data */
export function readRows(world) {
  const { acts = {}, balance } = heritage(world.from), places = {};
  for (const t of world.things) if (t.kind === 'place' || (world.from && t.kind === 'town')) places[t.name] = { x: t.x, z: t.z };
  const land = { id: ID, no: ID, places, table: [], lines: {}, texts: { de: {}, en: {} }, acts: { ...ACTS, ...acts } }, env = makeEnv({ id: ID, balance }, land);
  try { read('mission', world.story, env); } catch (e) { const s = e.script ?? (e instanceof machine().ScriptError ? e.toJSON() : null); if (!s) throw e; return { error: s }; }
  return { land, handlers: env.handlers, acts };
}

let last = { key: /** @type {any[]} */ ([]), list: /** @type {any[]} */ ([]) };
/** @returns {{ level: 'error'|'warn', code: string, id: 0, params: any, x: 0, z: 0, part: 'story' }[]} */
export function checkStory(world) {
  const key = [world.story, world.things, world.from];
  if (!key.every((v, i) => v === last.key[i])) last = { key, list: look(world) };
  return last.list;
}

function look(world) {
  const out = [], said = new Set();
  const add = (level, code, params) => { const k = `${code} ${params.row ?? ''} ${params.name ?? ''}`; if (!said.has(k)) { said.add(k); out.push({ level, code, id: 0, params, x: 0, z: 0, part: 'story' }); } };
  if (!world.story.trim()) return out;
  const { land, handlers, acts, error } = readRows(world);
  if (error) { add('error', 'storyError', { script: error }); return out; }
  let t;
  try { t = rowsOf(land.table, `l${ID}`); } catch (e) { add('error', 'storyRow', { row: '', name: String(e.message).slice(0, 80) }); return out; }

  // ---------- who and what there is ----------
  const things = new Set(['creature', 'hand']), towns = new Set(['town', 'home']), rivals = rivalsIn(world.things), gods = new Set(['player', '0']), begun = new Set();
  for (const o of world.things) {
    if (o.kind === 'town') { towns.add(o.name); for (const p of o.folk ?? []) things.add(`who:${p.name}`); for (const b of o.buildings ?? []) if (b[4]?.tag) things.add(`tag:${b[4].tag}`); }
    else if (o.kind === 'guest') things.add(`who:${o.name}`);
    else if (o.kind === 'relic') things.add(`relic:${o.relic}`);
    else if (o.kind === 'rock' && o.name) things.add(`tag:${o.name}`);
  }
  rivals.forEach((r, i) => { gods.add(String(i + 1)); gods.add(r.called ?? `rival_${r.god}`); things.add(`creature:${r.called ?? `rival_${r.god}`}`); });
  const own = Object.keys(acts).length > 0;
  for (const r of t.rows) for (const a of r.acts) {
    if (a.name === 'spawn') things.add(a.args[0]);
    if (a.name === 'plead' && a.args[2]) things.add(`tag:${a.args[2]}`);
    // Deeds of our lands bring people along and finish rows by themselves
    if (Object.hasOwn(acts, a.name) || Object.hasOwn(TRIFLES, a.name)) for (const v of a.args) { things.add(`who:${v}`); things.add(`relic:${v}`); things.add(`tag:${v}`); if (t.by[v]) begun.add(v); }
  }
  const loose = (v) => /^(relic|who|tag|creature)(:|$)/.test(v), there = (v) => !loose(v) || things.has(v) || (own && /^(who|tag):/.test(v));
  const isPlace = (v) => /^\(/.test(v) || ['altar', 'hand', 'town'].includes(v) || towns.has(v) || Object.hasOwn(land.places, v);
  const KIND = {
    T: (r, v) => { if (!towns.has(v)) add('warn', 'storyTown', { row: r, name: v }); }, 'T*': (r, v) => { if (v !== '*') KIND.T(r, v); }, G: (r, v) => { if (!gods.has(v)) add('warn', 'storyGod', { row: r, name: v }); },
    P: (r, v) => { if (loose(v)) KIND.W(r, v); else if (!isPlace(v)) add('warn', 'storyPlace', { row: r, name: v }); }, W: (r, v) => { if (!there(v)) add('warn', 'storyThing', { row: r, name: v }); },
    N: (r, v) => { if (!t.by[v]) add('warn', 'storyRow', { row: r, name: v }); },
  };
  const words = (r, spec, args) => (spec ?? '').split(' ').forEach((k, i) => { const f = KIND[k.replace('?', '')]; if (f && args[i] !== undefined && !(args[i] === '' && k.endsWith('?'))) f(r, args[i]); });
  try {
    for (const r of t.rows) {
      for (const c of [r.when, r.cond, r.until]) if (c) for (const n of nodes(c.tree)) {
        if (n.t === 'row') KIND.N(r.id, n.id);
        if (n.t === 'fn') { if (VALUES[n.name]) words(r.id, VALUES[n.name].args, n.args); else KIND.N(r.id, n.name); }
        if (n.place) KIND.P(r.id, n.place);
        if (n.t === 'ev' && n.where.who && n.where.who !== '*') KIND.W(r.id, `who:${n.where.who}`);
      }
      if (r.at) KIND.P(r.id, r.at);
      for (const a of r.acts) if (!land.acts[a.name]) words(r.id, ACTIONS[a.name]?.args, a.args);
      if (r.kind === 'quest' && !Object.hasOwn(land.lines, `${r.line}.ask`)) add('warn', 'questSilent', { row: r.id });
      if (r.kind === 'quest' && !Object.hasOwn(land.texts.de, `${r.line}.name`)) add('warn', 'questNameless', { row: r.id });
      if ([r.line, `${r.line}.ask`, `${r.line}.f`, `${r.line}.r`, `${r.line}.name`, `${r.line}.tip`, `${r.line}.ok`].some((k) => ['de', 'en'].some((l) => ['', '…'].includes(land.texts[l][k])))) add('warn', 'storyText', { row: r.id });
      if (r.kind === 'trifle' && r.ways.length < 2) add('warn', 'questHalf', { row: r.id, side: r.ways[0]?.id.endsWith('.g') ? 'evil' : 'good' });
    }

    // ---------- what can ever happen: the rows that can be done, more in every round until nothing is added ----------
    const can = new Set(begun);
    // Something that waits for an open quest needs the quest to begin, not to be solved: it may be what solves it
    const opens = (id) => can.has(id) || (!!t.by[id] && t.by[id].kind !== 'event' && might(t.by[id].when?.tree ?? null));
    const constant = (n) => (n.t === 'num' ? n.v : null);
    const missing = (n) => (n.t === 'fn' && (VALUES[n.name]?.args ?? '').split(' ').some((k, i) => { const v = n.args[i]; return v !== undefined && ((/^T/.test(k) && v !== '*' && !towns.has(v)) || (k === 'W' && !there(v)) || (k === 'P' && (loose(v) ? !there(v) : !isPlace(v))) || (k === 'N' && (n.name === 'open' ? !opens(v) : !can.has(v)))); })) || (n.t === 'ev' && ((n.place && (loose(n.place) ? !there(n.place) : !isPlace(n.place))) || (n.where.who && n.where.who !== '*' && !there(`who:${n.where.who}`))));
    const might = (n) => {
      if (!n) return true;
      if (n.t === 'and' || n.t === 'then') return n.of.every(might);
      if (n.t === 'or') return n.of.some(might);
      if (n.t === 'for') return might(n.a);
      if (n.t === 'row') return can.has(n.id);
      if (n.t === 'not') return n.a.t !== 'cmp' || might({ ...n.a, op: TURNED[n.a.op] });
      if (n.t !== 'cmp') return true;
      const a = constant(n.a), b = constant(n.b), ok = OPS[n.op];
      if (a !== null && b !== null) return ok(a, b);
      // Nobody bears this name: 9999 m away and otherwise nothing
      if (b !== null && missing(n.a)) return ok(n.a.name === 'gone' ? 1 : n.a.name === 'far' ? 9999 : ['since', 'open'].includes(n.a.name) ? -1 : 0, b);
      if (b !== null && n.a.t === 'fn' && n.a.name === 'time') return !(n.op === '<' && b <= 0);
      return true;
    };
    const rows = t.rows.map((r) => ({ r, when: r.when?.tree ?? null, cond: r.cond?.tree ?? null }));
    for (let more = true; more;) {
      more = false;
      for (const { r, when, cond } of rows) {
        if (can.has(r.id)) continue;
        const quest = r.kind === 'way' ? rows.find((o) => o.r.id === r.quest) : null;
        if (!might(when) || !might(cond) || (quest && !might(quest.when)) || (r.kind === 'quest' && !r.ways.some((w) => can.has(w.id)))) continue;
        can.add(r.id); more = true;
      }
    }
    for (const { r, when } of rows) if (r.kind === 'quest') {
      if (!might(when)) add('warn', 'questNever', { row: r.id }); else if (!can.has(r.id)) add('warn', 'questEndless', { row: r.id }); else for (const w of r.ways) if (!can.has(w.id)) add('warn', 'wayClosed', { row: r.id, side: w.id.endsWith('.g') ? 'good' : 'evil' });
    }
    const wins = t.rows.filter((r) => r.acts.some((a) => a.name === 'win')), live = handlers.length > 0 && /\bwin\s*\(/.test(world.story);
    if (!live && !wins.some((r) => can.has(r.id)) && (wins.length || !rivals.length)) add('warn', wins.length ? 'goalNever' : 'noGoal', { row: wins[0]?.id ?? '' });
  } catch (e) { add('error', 'storyRow', { row: '', name: String(e.message).slice(0, 80) }); }
  return out;
}
