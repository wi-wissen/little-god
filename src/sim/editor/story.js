// The story of a world (mission.py) as blocks and back. The text is the only truth: readStory() cuts it into pieces that put together give
// exactly the same text again, storyText() puts them together. A piece whose statement the block view understands also has a tree; the
// tree keeps every space, line break and comment, so changing one number changes nothing but this number. Everything else (functions,
// loops, own names) stays one piece of code that nobody touches.
//
//   story   { blocks, tail }        block   { lead, text, node, rest }   lead: empty lines and comments before it; node: tree or null
//   tree    { t: 'num'|'str'|'word'|'raw', src, v? }                     raw: anything else, as it was written
//           { t: 'call', name, items: [{ key, node, gap, after }], end } key: '' without a name; gap, after, end: what stands around it
//           { t: 'list', open, items, end }                              a list or a pair
//           { t: 'op', op, a, b, g1, g2 }   { t: 'not', a, g }   { t: 'group', a, gap, end }

import { machine } from '../scripting/machine.js';
import { quote } from './script.js';

const CLOSE = { '(': ')', '[': ']', '{': '}' };
/** Weakest first */
const LEVELS = [['>=', '<=', '==', '!=', '<', '>'], ['+', '-'], ['*']];
class Odd extends Error {}
/** Brackets, signs and sums within each other; whatever goes deeper stays code, so no text can exhaust the stack */
const DEEP = 60, LONG = 200;

/** Tokens with places in the text: from, to */
function tokensOf(source) {
  const lines = [0], re = /\r\n?|\n/g;
  while (re.exec(source)) lines.push(re.lastIndex);
  const at = (line, col) => (lines[line - 1] ?? source.length) + col - 1;
  return machine().tokenize(source).map((t) => ({ ...t, from: at(t.line, t.col), to: t.end === undefined ? at(t.line, t.col) : at(t.endLine ?? t.line, t.end) }));
}

class Reader {
  constructor(source, tokens, i = 0) { this.deep = 0; this.s = source; this.k = tokens; this.i = i; }
  get now() { return this.k[this.i]; }
  op(v) { const t = this.now; return t.type === 'op' && t.value === v; }
  /** Where the last token ended */
  get was() { return this.k[this.i - 1]?.to ?? 0; }
  text(from, to) { return this.s.slice(from, to); }
  done() { const t = this.now; return t.type === 'newline' || t.type === 'eof' || (t.type === 'op' && [',', ')', ']', '}'].includes(t.value)); }

  /** An argument; what is not understood becomes raw text up to the next comma or bracket. */
  value() {
    const from = this.i, { deep } = this;
    if (deep < DEEP) try { this.deep++; const n = this.not(); if (this.done()) return n; } catch (e) { if (!(e instanceof Odd)) throw e; } finally { this.deep = deep; }
    this.i = from;
    const start = this.now.from;
    for (let depth = 0; ; this.i++) {
      const t = this.now;
      if (t.type === 'newline' || t.type === 'eof') break;
      if (t.type !== 'op') { if (t.value === 'lambda') throw new Odd(); continue; }
      if (CLOSE[t.value]) depth++;
      else if (!depth && this.done()) break;
      else if ([')', ']', '}'].includes(t.value)) depth--;
    }
    if (this.was <= start) throw new Odd();
    return { t: 'raw', src: this.text(start, this.was) };
  }
  not() {
    if (this.now.type !== 'kw' || this.now.value !== 'not') return this.level(0);
    if (++this.deep > DEEP) throw new Odd();
    this.i++;
    const g = this.text(this.was, this.now.from);
    return { t: 'not', g, a: this.not() };
  }
  level(n) {
    if (n === LEVELS.length) return this.atom();
    let a = this.level(n + 1);
    for (let c = 0; this.now.type === 'op' && LEVELS[n].includes(this.now.value); c++) {
      // a < b < c means something else in Python
      if ((n === 0 && c) || c > LONG) throw new Odd();
      const op = this.now.value, g1 = this.text(this.was, this.now.from);
      this.i++;
      const g2 = this.text(this.was, this.now.from);
      a = { t: 'op', op, a, b: this.level(n + 1), g1, g2 };
    }
    return a;
  }
  atom() {
    const t = this.now, from = t.from;
    if (this.op('-')) { this.i++; const n = this.now; if (n.type !== 'int' && n.type !== 'float') throw new Odd(); this.i++; return { t: 'num', v: -Number(n.value), src: this.text(from, n.to) }; }
    if (this.op('(') || this.op('[')) return this.brackets(t.value);
    this.i++;
    if (t.type === 'int' || t.type === 'float') return { t: 'num', v: Number(t.value), src: this.text(from, t.to) };
    if (t.type === 'str') { if (this.now.type === 'str' || this.now.type === 'fstr') throw new Odd(); return { t: 'str', v: t.value, src: this.text(from, t.to) }; }
    if (t.type === 'kw' && ['True', 'False', 'None'].includes(t.value)) return { t: 'word', src: t.value };
    if (t.type !== 'name' || !this.op('(') || this.now.from !== t.to) throw new Odd();
    return this.call(t.value);
  }
  brackets(open) {
    this.i++;
    const { items, end } = this.items(CLOSE[open], false);
    if (open === '(' && items.length === 1 && !end.includes(',')) return { t: 'group', a: items[0].node, gap: items[0].gap, end: items[0].after + end };
    return { t: 'list', open, items, end };
  }
  call(name) { this.i++; return { t: 'call', name, ...this.items(')', true) }; }
  /** Up to and with the closing bracket. A comma behind the last one belongs to `end`. */
  items(close, keys) {
    const items = [];
    let gap = this.was, named = false;
    for (;;) {
      const t = this.now;
      if (this.op(close)) { const end = this.text(gap, t.from); this.i++; return { items, end: items.length && this.k[this.i - 2].value === ',' && this.k[this.i - 2].type === 'op' ? `,${end}` : end }; }
      if (t.type === 'op' && (t.value === '*' || t.value === '**')) throw new Odd();
      const item = { key: '', node: null, gap: this.text(gap, t.from), after: '' }, next = this.k[this.i + 1];
      if (keys && t.type === 'name' && next.type === 'op' && next.value === '=') {
        // Spaces around the sign would be lost; nobody writes them, so such a statement stays code
        if (next.from !== t.to || this.k[this.i + 2].from !== next.to) throw new Odd();
        item.key = t.value; this.i += 2; named = true;
      } else if (named) throw new Odd();
      item.node = this.value();
      const end = this.was;
      item.after = this.text(end, this.now.from);
      items.push(item);
      if (this.op(',')) { this.i++; gap = this.was; } else if (this.op(close)) { gap = this.now.from; } else throw new Odd();
    }
  }
}

/** Tree → text */
export function print(n) {
  if (n.t === 'call') return `${n.name}(${n.items.map((o) => `${o.gap}${o.key ? `${o.key}=` : ''}${print(o.node)}${o.after}`).join(',')}${n.end})`;
  if (n.t === 'list') return `${n.open}${n.items.map((o) => `${o.gap}${print(o.node)}${o.after}`).join(',')}${n.end}${CLOSE[n.open]}`;
  if (n.t === 'op') return `${print(n.a)}${n.g1}${n.op}${n.g2}${print(n.b)}`;
  if (n.t === 'not') return `not${n.g}${print(n.a)}`;
  if (n.t === 'group') return `(${n.gap}${print(n.a)}${n.end})`;
  return n.src;
}

/** One expression → tree; null when it cannot be read */
export function parse(text) {
  const src = text.trim();
  if (!src) return null;
  try {
    machine().compile(`_ = (${src}\n)`);
  } catch (e) { if (e instanceof machine().ScriptError) { if (e.toJSON().kind !== 'NameError') return null; } else throw e; }
  try { const r = new Reader(src, tokensOf(src)), n = r.value(); return !['newline', 'eof'].includes(r.now.type) ? null : print(n) === src ? n : { t: 'raw', src }; } catch (e) { if (e instanceof Odd) return { t: 'raw', src }; if (e instanceof machine().ScriptError) return null; throw e; }
}

/** These statements are blocks; all others are code. */
export const BLOCKS = ['quest', 'trifle', 'event', 'objective', 'step', 'hint', 'intro', 'outro'];
const code = (text) => ({ lead: '', text, node: null, rest: '' });

/** @returns {{ blocks: any[], tail: string, broken?: any }} broken: the mistake that keeps the whole text from being read */
export function readStory(source) {
  let k;
  try { k = tokensOf(source); } catch (e) { if (!(e instanceof machine().ScriptError)) throw e; return { blocks: source ? [code(source)] : [], tail: '', broken: e.toJSON() }; }
  const blocks = [], lineEnd = (i) => { const m = /\r\n?|\n/g; m.lastIndex = i; return m.exec(source) ? m.lastIndex : source.length; };
  let from = 0;
  for (let i = 0; k[i].type !== 'eof';) {
    const first = k[i], start = i;
    let last = i;
    // One statement: a line, for a compound one everything indented below it, and what only continues it (decorators, else …)
    for (let deco = false; ;) {
      deco = k[i].type === 'op' && k[i].value === '@';
      while (k[i].type !== 'newline' && k[i].type !== 'eof') i++;
      if (k[i].type === 'newline') i++;
      last = i - 1;
      if (k[i].type === 'indent') { let depth = 0; do { if (k[i].type === 'indent') depth++; else if (k[i].type === 'dedent') depth--; else if (k[i].type !== 'eof') last = i; i++; } while (depth > 0 && k[i].type !== 'eof'); }
      while (k[i].type === 'dedent') i++;
      if (!deco && !(k[i].type === 'kw' && ['else', 'elif', 'except', 'finally'].includes(k[i].value))) break;
    }
    const to = Math.max(lineEnd(k[last].type === 'newline' ? k[last].from : k[last].to), from), whole = source.slice(from, to), lead = source.slice(from, first.from);
    let node = null, rest = '';
    if (first.type === 'name' && BLOCKS.includes(first.value) && first.col === 1) {
      try { const r = new Reader(source, k, start), n = r.atom(); if (r.now.type === 'newline' && n.t === 'call') { node = n; rest = source.slice(r.was, to); } } catch (e) { if (!(e instanceof Odd)) throw e; }
    }
    const block = { lead, text: whole.slice(lead.length), node, rest }, before = blocks.at(-1);
    // Code next to code is one piece
    if (!node && before && !before.node) before.text += whole; else blocks.push(block);
    from = to;
  }
  return { blocks, tail: source.slice(from) };
}
/** Text of one block without what stands before it */
export const blockText = (b) => (b.node ? print(b.node) + b.rest : b.text);
export function storyText({ blocks, tail }) {
  let out = '';
  // A statement needs a line of its own, whatever has been put behind another one
  for (const b of blocks) { const t = b.lead + blockText(b); out += out && !/[\r\n]$/.test(out) ? `\n${t}` : t; }
  return out && tail && !/[\r\n]$/.test(out) ? `${out}\n${tail}` : out + tail;
}

// ---------- making and changing trees ----------

export const num = (v) => ({ t: 'num', v, src: String(v) });
export const str = (v) => ({ t: 'str', v, src: quote(v) });
export const call = (name, args = [], kw = {}) => ({ t: 'call', name, end: '', items: [...args.map((node) => ({ key: '', node })), ...Object.entries(kw).filter(([, n]) => n).map(([key, node]) => ({ key, node }))].map((o, i) => ({ ...o, gap: i ? ' ' : '', after: '' })) });
export const block = (node) => ({ lead: '\n', text: '', node, rest: '\n' });

const WIDE = new Set(['title', 'ask', 'good', 'evil', 'advice', 'line', 'tip', 'praise', 'middle']);
/** Position of an argument given by name or place, −1 when it is missing @param {string[]} [order] names of the plain arguments */
export function indexOf(node, key, order = []) { const i = node.items.findIndex((o) => o.key === key); if (i >= 0) return i; const k = order.indexOf(key); return k >= 0 && node.items[k] && !node.items[k].key ? k : -1; }
export const argOf = (node, key, order) => node.items[indexOf(node, key, order)]?.node ?? null;
/** Another value for an argument; null takes it out. */
export function withArg(node, key, value, order = [], indent = '') {
  const i = indexOf(node, key, order);
  if (i >= 0 && value) return withItem(node, i, value);
  // Those behind it would move to the wrong place without their names
  if (i >= 0) return without({ ...node, items: node.items.map((o, k) => (k > i && !o.key && order[k] ? { ...o, key: order[k] } : o)) }, i);
  if (!value) return node;
  const k = order.indexOf(key), plain = k >= 0 && node.items.length === k && node.items.every((o) => !o.key);
  return insert(node, node.items.length, { key: plain ? '' : key, node: value }, WIDE.has(key) ? `\n${indent}` : ' ');
}
export const withItem = (node, i, value) => ({ ...node, items: node.items.map((o, k) => (k === i ? { ...o, node: value } : o)) });
export function without(node, i) {
  const items = node.items.filter((_, k) => k !== i);
  if (!i && items.length) items[0] = { ...items[0], gap: node.items[0].gap };
  return { ...node, items };
}
export function insert(node, i, { key = '', node: value }, gap = ' ') {
  const items = node.items.slice(), end = node.end.startsWith(',') ? node.end.slice(1) : node.end;
  items.splice(i, 0, { key, node: value, gap: i ? gap : '', after: '' });
  if (!i && items[1] && !items[1].gap) items[1] = { ...items[1], gap: ' ' };
  return { ...node, items, end: i === node.items.length && end.trim() ? node.end : end };
}

// ---------- texts of our own lands ----------

/**
 * Our missions keep their lines in the texts of the game. For a world of its own they are written into the script, where everybody can
 * read and change them. @param {string} source @param {string} prefix 'l3' @param {{ de: any, en: any, who: Record<string, string> }} texts
 */
export function withTexts(source, prefix, { de, en, who }) {
  const story = readStory(source), both = (k) => (de[k] && en[k] ? [str(de[k]), str(en[k])] : null), line = (k) => { const b = both(k); return b && who[k] ? call('line', [str(who[k]), ...b]) : null; };
  const fill = (n, args, indent) => { for (const [key, make] of args) if (indexOf(n, key) < 0) { const v = make(); if (v) n = withArg(n, key, v, [], indent); } return n; };
  const scene = (part) => { const out = []; for (let i = 1; ; i++) { const l = line(`${prefix}.${part}${i}`); if (!l) return out; out.push(l); } };
  for (const b of story.blocks) {
    const first = b.node?.items[0]?.node;
    if (first?.t !== 'str' || !['quest', 'trifle', 'event', 'objective', 'step'].includes(b.node.name)) continue;
    const { name } = b.node, key = `${prefix}.${first.v}`, pad = ' '.repeat(name.length + 1), title = () => { const t = both(`${key}.name`); return t && call('text', t); };
    if (name === 'quest' || name === 'trifle') {
      let n = name === 'quest' ? fill(b.node, [['title', title], ['ask', () => line(`${key}.ask`)]], pad) : b.node;
      for (const [side, a, l] of [['good', 'f', 'g'], ['evil', 'r', 'b']]) { const i = indexOf(n, side); if (i >= 0 && n.items[i].node.name === 'way') n = withItem(n, i, fill(n.items[i].node, [['advice', () => line(`${key}.${a}`)], ['line', () => line(`${key}.${l}`)]], `${pad}         `)); }
      b.node = n;
    } else if (name === 'step') b.node = fill(b.node, [['title', title], ['line', () => line(key)], ['tip', () => line(`${key}.tip`)], ['praise', () => line(`${key}.ok`)]], pad);
    else if (name === 'objective') b.node = fill(b.node, [['title', title], ['line', () => line(key)]], pad);
    else b.node = fill(b.node, [['line', () => line(key)]], pad);
  }
  const lines = scene('in'), ends = ['g', 'b', 'n'].map((s) => scene(`out.${s}`));
  const many = (name, list, kw) => block({ t: 'call', name, end: '', items: list.map((node, i) => ({ key: kw?.[i] ?? '', node, gap: '\n    ', after: '' })) });
  const set = (list) => ({ t: 'list', open: '[', end: '', items: list.map((node, i) => ({ key: '', node, gap: i ? '\n          ' : '', after: '' })) });
  const at = Math.max(0, story.blocks.findIndex((b) => b.node));
  if (lines.length) story.blocks.splice(at, 0, many('intro', lines));
  if (ends[0].length && ends[1].length) story.blocks.push(many('outro', ends.filter((l) => l.length).map(set), ['good', 'evil', 'middle']));
  return storyText(story);
}

/** Another name for a row, also where conditions of other blocks speak of it. Changes the story it is given. */
export function renameRow(story, old, name) {
  const walk = (n) => {
    if (!n || typeof n !== 'object') return n;
    if (n.t === 'call') return { ...n, items: n.items.map((o, i) => ({ ...o, node: !i && ['done', 'since', 'open_for', 'hint', 'quest', 'trifle', 'event', 'objective', 'step'].includes(n.name) && o.node.t === 'str' && (o.node.v === old || o.node.v.startsWith(`${old}.`)) ? str(name + o.node.v.slice(old.length)) : walk(o.node) })) };
    if (n.t === 'list') return { ...n, items: n.items.map((o) => ({ ...o, node: walk(o.node) })) };
    return n.t === 'op' ? { ...n, a: walk(n.a), b: walk(n.b) } : n.a ? { ...n, a: walk(n.a) } : n;
  };
  for (const b of story.blocks) if (b.node) b.node = walk(b.node);
  return story;
}
