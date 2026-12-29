// What the code window does with its text: pure functions, text and selection in, text and selection out.
// { text, from, to, put, start, end }: put replaces from … to, so that the browser can take it back; start, end: the new selection.

export const INDENT = '    ';
const lineStart = (text, i) => text.lastIndexOf('\n', i - 1) + 1;
const lineEnd = (text, i) => { const e = text.indexOf('\n', i); return e < 0 ? text.length : e; };
const done = (text, from, to, put, start, end = start) => ({ text: text.slice(0, from) + put + text.slice(to), from, to, put, start, end });
/** A selection that ends right behind a line break does not mean the next line */
const lastOf = (text, a, b) => (b > a && text[b - 1] === '\n' ? b - 1 : b);

/** Deeper or, by = −1, less deep */
export function indent(text, a, b, by = 1) {
  if (by > 0 && a === b) return done(text, a, b, INDENT.slice((a - lineStart(text, a)) % 4), a + 4 - ((a - lineStart(text, a)) % 4));
  const from = lineStart(text, a), to = lineEnd(text, lastOf(text, a, b)), old = text.slice(from, to).split('\n'), next = old.map((l) => (by > 0 ? (l ? INDENT + l : l) : l.replace(/^( {1,4}|\t)/, ''))), first = next[0].length - old[0].length, put = next.join('\n');
  return done(text, from, to, put, Math.max(from, a + first), Math.max(from, b + put.length - (to - from)));
}
/** Enter: as deep as this line, one step deeper behind a colon, below the bracket that is still open */
export function newLine(text, a, b) {
  const line = text.slice(lineStart(text, a), a), pad = /^[ \t]*/.exec(line)[0], open = openBracket(text, a), deep = open >= 0 && open >= lineStart(text, a) ? ' '.repeat(open - lineStart(text, a) + 1) : /:\s*(#.*)?$/.test(line) ? pad + INDENT : pad;
  return done(text, a, b, `\n${deep}`, a + 1 + deep.length);
}
/** Where the innermost bracket opens that is not closed before i, −1 without one */
export function openBracket(text, i) {
  const stack = [];
  for (let k = 0; k < i; k++) {
    const c = text[k];
    if (c === '#') { k = lineEnd(text, k); continue; }
    if (c === '"' || c === "'") { const three = text.startsWith(c.repeat(3), k) ? c.repeat(3) : c; let e = k + three.length; while (e < i && !text.startsWith(three, e) && !(three === c && text[e] === '\n')) e += text[e] === '\\' ? 2 : 1; k = e + three.length - 1; continue; }
    if ('([{'.includes(c)) stack.push(k); else if (')]}'.includes(c)) stack.pop();
  }
  return stack.at(-1) ?? -1;
}
/** Lines of the selection one up (−1) or down (1); null at the border */
export function moveLines(text, a, b, by) {
  const from = lineStart(text, a), to = lineEnd(text, lastOf(text, a, b)), own = text.slice(from, to);
  if (by < 0) { if (!from) return null; const up = lineStart(text, from - 1), other = text.slice(up, from - 1); return done(text, up, to, `${own}\n${other}`, a - other.length - 1, b - other.length - 1); }
  if (to >= text.length || (to + 1 === text.length)) return null;
  const down = lineEnd(text, to + 1), other = text.slice(to + 1, down);
  return done(text, from, down, `${other}\n${own}`, a + other.length + 1, b + other.length + 1);
}
/** A key of the bar: text at the cursor, which then stands `back` signs before its end; what was selected goes between the signs of a pair. */
export function type(text, a, b, put, back = 0) {
  if (back && b > a) { const own = put.slice(0, put.length - back) + text.slice(a, b) + put.slice(put.length - back); return done(text, a, b, own, a + own.length); }
  return done(text, a, b, put, a + put.length - back);
}
/**
 * A command out of the help. A whole statement gets lines of its own behind the statement the cursor is in; everything else goes to the cursor.
 * In both cases what was put in is selected.
 */
export function insertCommand(text, a, b, code, whole) {
  if (!whole) return done(text, a, b, code, a, a + code.length);
  let i = lineEnd(text, a);
  while (i < text.length && (openBracket(text, i) >= 0 || /^[ \t)\]}]/.test(text.slice(i + 1, i + 2)))) i = lineEnd(text, i + 1);
  const before = text.slice(0, i).trimEnd(), gap = before ? '\n\n' : '', at = before.length;
  // Empty lines behind the statement stay where they are
  return done(text, at, at, `${gap}${code}${text.slice(at).startsWith('\n') ? '' : '\n'}`, at + gap.length, at + gap.length + code.length);
}
