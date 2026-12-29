// Takes the lines of docs/kampagne/heimkehr/dialoge.csv over into the tables of docs/kampagne/texte.md, word for word and in their order;
// head and notes of the document stay. Afterwards: node scripts/campaign-texts.mjs. tests/sim/texts.test.js compares both.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));

/** Rows of a CSV with quotes, commas and line breaks. @param {string} text @returns {Record<string, string>[]} by the names of the first row */
export function readCsv(text) {
  const rows = [], end = () => { row.push(cell); cell = ''; };
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else quoted = false; } else if (c === '"') quoted = true;
    else if (c === ',') end(); else if (c === '\n') { end(); rows.push(row); row = []; } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { end(); rows.push(row); }
  const [head, ...rest] = rows;
  return rest.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((k, i) => [k, r[i]])));
}

const table = (head, rows) => [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');
/** Which section a line belongs to: number of the land, 'end' or 'any' */
const sectionOf = (id) => (/^(end|after)\./.test(id) ? 'end' : id.startsWith('any.') ? 'any' : id[1]);

/** @param {string} md the document so far @param {Record<string, string>[]} list @returns {string} */
export function takeOver(md, list) {
  const spoken = list.filter((l) => l.art !== 'ui'), of = (s) => spoken.filter((l) => sectionOf(l.id) === s);
  return `${md.split(/^(?=## )/m).map((part) => {
    const title = part.split('\n')[0], land = /^## Land (\d)/.exec(title)?.[1], start = part.indexOf('\n|'), before = part.slice(0, start + 1);
    if (title === '## Titel im Auftragsbuch') return `${before}${table(['id', 'Deutsch', 'English'], list.filter((l) => l.art === 'ui').map((l) => [l.id, l.de, l.en]))}\n`;
    if (land || title === '## Die Enden') return `${before}${table(['id', 'wer', 'Deutsch', 'English'], of(land ?? 'end').map((l) => [l.id, l.rolle, l.de, l.en]))}\n`;
    if (title === '## Allgemeine Zeilen') return `${before}${table(['id', 'wer', 'Auslöser', 'Deutsch', 'English'], of('any').map((l) => [l.id, l.rolle, l.ausloeser, l.de, l.en]))}\n`;
    if (/^\|/m.test(part) && title.startsWith('## ')) throw new Error(`A table nobody knows: ${title}`);
    return part.trimEnd() + '\n';
  }).join('\n').trimEnd()}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const list = readCsv(readFileSync(path('docs/kampagne/heimkehr/dialoge.csv'), 'utf8')), file = path('docs/kampagne/texte.md');
  writeFileSync(file, takeOver(readFileSync(file, 'utf8'), list));
  console.log(`${list.length} entries taken over`);
}
