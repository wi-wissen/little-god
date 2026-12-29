// Text operations of the code window. | marks the cursor, two of them a selection.
import { describe, expect, it } from 'vitest';
import { indent, insertCommand, moveLines, newLine, openBracket, type } from '../../src/ui/script/editText.js';

const read = (s) => { const a = s.indexOf('|'), text = s.replace('|', ''), b = text.indexOf('|'); return [text.replace('|', ''), a, b < 0 ? a : b]; };
const show = (e) => (e ? (e.start === e.end ? `${e.text.slice(0, e.start)}|${e.text.slice(e.start)}` : `${e.text.slice(0, e.start)}|${e.text.slice(e.start, e.end)}|${e.text.slice(e.end)}`) : null);
/** The edit as the browser does it gives the same text */
const run = (fn, s, ...more) => { const [t, a, b] = read(s), e = fn(t, a, b, ...more); if (e) expect(t.slice(0, e.from) + e.put + t.slice(e.to)).toBe(e.text); return show(e); };

describe('code window: text', () => {
  it('indents and outdents', () => {
    expect(run(indent, 'a|b')).toBe('a   |b');
    expect(run(indent, 'x\n|a\nb|\nc')).toBe('x\n    |a\n    b|\nc');
    expect(run(indent, '|a\n|b')).toBe('    |a\n|b');
    expect(run(indent, '      a|', -1)).toBe('  a|');
    expect(run(indent, 'a|', -1)).toBe('a|');
  });
  it('Enter keeps the depth, goes deeper behind a colon and into brackets', () => {
    expect(run(newLine, '    a|')).toBe('    a\n    |');
    expect(run(newLine, 'def f():|')).toBe('def f():\n    |');
    expect(run(newLine, 'if a:  # so|')).toBe('if a:  # so\n    |');
    expect(run(newLine, 'quest("q1",|)')).toBe('quest("q1",\n      |)');
    expect(run(newLine, 'f("(",| 1)')).toBe('f("(",\n  | 1)');
  });
  it('knows open brackets in spite of texts and comments', () => {
    expect(openBracket('a(")", b', 8)).toBe(1);
    expect(openBracket('a() # (', 7)).toBe(-1);
    expect(openBracket('"""(\n""" [', 10)).toBe(9);
  });
  it('moves lines', () => {
    expect(run(moveLines, 'a\nb|b\nc', -1)).toBe('b|b\na\nc');
    expect(run(moveLines, 'a|\nb\nc', 1)).toBe('b\na|\nc');
    expect(run(moveLines, '|a\nb|\nc', 1)).toBe('c\n|a\nb|');
    expect(run(moveLines, '|a\nb', -1)).toBe(null);
    expect(run(moveLines, 'a\nb|', 1)).toBe(null);
  });
  it('pairs of signs go around what is selected', () => {
    expect(run(type, 'a|', '()', 1)).toBe('a(|)');
    expect(run(type, '|ab|', '""', 1)).toBe('"ab"|');
    expect(run(type, 'a|', ', ')).toBe('a, |');
  });
  it('a command goes to the cursor, a statement behind the one the cursor is in', () => {
    expect(run(insertCommand, 'f(|)', 'night()', false)).toBe('f(|night()|)');
    expect(run(insertCommand, 'quest("a",\n   b|)\n\n# next\nx()', 'NEW', true)).toBe('quest("a",\n   b)\n\n|NEW|\n\n# next\nx()');
    expect(run(insertCommand, 'def f():\n|    a()\n    b()\nx()', 'NEW', true)).toBe('def f():\n    a()\n    b()\n\n|NEW|\nx()');
    expect(run(insertCommand, '|', 'NEW', true)).toBe('|NEW|\n');
  });
});
