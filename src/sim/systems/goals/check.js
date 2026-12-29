// Finds mistakes in the rows of a land: unknown places, towns, buildings, rows, lines. For tests and authors.

import { BUILDINGS } from '../../data/buildings.js';
import { JOBS } from '../../data/people.js';
import { PRICES } from '../../data/tribute.js';
import { ACTIONS } from './actions.js';
import { rowsOf } from './rows.js';
import { FOLLOWING, SILENT, hasLine, linesOf } from './talk.js';
import { nodes, number } from './tree.js';
import { VALUES } from './values.js';
import { NEAR, godId, placesOf, townBy, view } from './world.js';

const ROLES = ['free', 'gather', 'build', 'entertain', 'fight'], STANCES = ['war', 'truce', 'friend', 'vassal'];

/** @param {any} sim the land with options.story, freshly set up @param {Set<string>} [events] names the simulation knows @returns {string[]} */
export function checkTable(sim, events) {
  const { def } = sim, mine = view(sim), out = [], t = rowsOf(def.table, `l${def.no}`), seen = new Set();
  let w = mine;
  const loose = (name) => /^(relic|who|tag|creature)(:|$)/.test(name);
  const place = (name) => loose(name) || ['altar', 'hand', 'town'].includes(name) || placesOf(w, name).length > 0;
  const isNumber = (v) => { try { number(v); return true; } catch { return false; } };
  const KIND = {
    T: (v) => !!townBy(w, v), 'T*': (v) => v === '*' || !!townBy(w, v), G: (v) => v !== 'player' && godId(w, v) >= 0, W: (v) => NEAR.has(v.split(':')[0]), P: place, R: isNumber, V: isNumber, N: (v) => !!t.by[v],
    type: (v) => v.split('|').every((x) => x === 'home' || BUILDINGS[x]), res: (v) => ['food', 'wood', 'ore'].includes(v), job: (v) => Object.hasOwn(JOBS, v), role: (v) => ROLES.includes(v), is: (v) => STANCES.includes(v),
    item: (v) => Object.hasOwn(PRICES, v), arm: (v) => ['sword', 'bow', 'catapult'].includes(v), line: hasLine, steer: (v) => ['move', 'turn', 'zoom'].includes(v), scene: (v) => linesOf(v).length > 0,
  };
  function call(id, name, spec, list) {
    const kinds = spec ? spec.split(' ') : [];
    if (list.length > kinds.length || list.length < kinds.filter((k) => !k.endsWith('?')).length) out.push(`${id}: ${name} takes (${kinds.join(', ')})`);
    list.forEach((v, i) => { const k = kinds[i]?.replace('?', ''); if (v === '' && kinds[i]?.endsWith('?')) return; if (KIND[k] && !KIND[k](v)) out.push(`${id}: ${name}: ${k} ${v} is unknown`); });
  }
  /** Every god has towns and things of his own */
  function seenBy(id, god, run) {
    const v = god === undefined || god === '*' ? mine : mine.as(god);
    if (!v) { out.push(`${id}: god ${god} is unknown`); return; }
    w = v; run(); w = mine;
  }
  function node(id, n) {
    if (n.t === 'row' && !t.by[n.id]) out.push(`${id}: there is no row ${n.id}`);
    if (n.t === 'fn') { if (VALUES[n.name]) call(id, n.name, VALUES[n.name].args, n.args); else out.push(`${id}: value ${n.name} is unknown`); }
    if (n.t === 'ev' && events && !events.has(n.type)) out.push(`${id}: event ${n.type} is unknown`);
    if (n.place && !place(n.place)) out.push(`${id}: place ${n.place} is unknown`);
  }
  for (const r of t.rows) {
    if (seen.has(r.id)) out.push(`${r.id}: twice`);
    seen.add(r.id);
    for (const c of [r.when, r.cond, r.until, r.stuck]) if (c) for (const n of nodes(c.tree)) seenBy(r.id, n.god, () => node(r.id, n));
    for (const p of [r.at, r.to]) if (p && !place(p)) out.push(`${r.id}: place ${p} is unknown`);
    if (['way', 'step', 'goal'].includes(r.kind) && !r.cond) out.push(`${r.id}: a condition is missing`);
    if (r.kind === 'quest') { if (!hasLine(`${r.line}.ask`)) out.push(`${r.id}: .ask is missing`); if (!r.ways.length) out.push(`${r.id}: no solution`); }
    if (r.kind === 'way' && !hasLine(r.line) && !SILENT.has(r.line)) out.push(`${r.id}: its line is missing`);
    for (const a of r.acts) { if (def.acts?.[a.name]) continue; if (ACTIONS[a.name]) seenBy(r.id, a.god, () => call(r.id, a.name, ACTIONS[a.name].args, a.args)); else out.push(`${r.id}: action ${a.name} is unknown`); }
  }
  return out;
}
/** Lines of a land that its table never speaks */
export function unspoken(def, lines) {
  const p = `l${def.no}.`, t = rowsOf(def.table, p.slice(0, -1)), said = new Set(['in', 'out', ...FOLLOWING.filter((id) => id.startsWith(p)).map((id) => id.slice(p.length))]);
  for (const r of t.rows) {
    said.add(r.id);
    for (const a of r.acts) {
      if (a.name === 'say' || a.name === 'react') said.add(a.args[0].slice(p.length));
      if (a.name === 'scene') for (const id of linesOf(a.args[0])) if (id.startsWith(p)) said.add(id.slice(p.length));
    }
  }
  return Object.keys(lines).filter((id) => id.startsWith(p) && !said.has(id.slice(p.length)) && !said.has(id.slice(p.length).replace(/\.\w+$/, '')) && !/^in\d/.test(id.slice(p.length)));
}
