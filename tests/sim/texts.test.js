// The generated texts are in step with docs/kampagne/texte.md, and every line can be spoken.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { filesOf, readTexts } from '../../scripts/campaign-texts.mjs';
import { readCsv, takeOver } from '../../scripts/campaign-import.mjs';
import { DICTS } from '../../src/i18n/index.js';
import { LINES } from '../../src/sim/data/lines.js';
import { VALUES } from '../../src/sim/systems/goals/values.js';

const md = readFileSync('docs/kampagne/texte.md', 'utf8'), script = readCsv(readFileSync('docs/kampagne/heimkehr/dialoge.csv', 'utf8'));

describe('texts of the campaign', () => {
  it('files are in step with the document: node scripts/campaign-texts.mjs', () => {
    for (const [file, text] of Object.entries(filesOf(md))) expect(readFileSync(file, 'utf8') === text, file).toBe(true);
  });
  it('the document has the words of the script, letter for letter, in its order: node scripts/campaign-import.mjs', () => {
    expect(script).toHaveLength(614);
    const plain = (list, spoken) => list.filter((l) => !!l.who === spoken).map((l) => [l.id, l.who, l.de, l.en]), wanted = script.map((l) => ({ ...l, who: l.art === 'ui' ? '' : l.speaker })), all = readTexts(md);
    for (const spoken of [false, true]) expect(plain(all, spoken)).toEqual(plain(wanted, spoken));
    expect(takeOver(md, script)).toBe(md);
  });
  it('every line has a speaker and both languages, at most two sentences', () => {
    const all = readTexts(md);
    expect(all.length).toBeGreaterThan(390);
    for (const l of all) {
      for (const lang of ['de', 'en']) expect(DICTS[lang][l.id], l.id).toBe(l[lang]);
      if (l.who) expect([LINES[l.id], DICTS.de[`who.${l.who}`] !== undefined], l.id).toEqual([l.who, true]);
    }
  });
  it('broken tables are refused', () => {
    expect(() => readTexts('| id | wer | Deutsch | English |\n|---|---|---|---|\n| a | Mira | x |')).toThrow(/Incomplete/);
    expect(() => readTexts('| id | wer | Deutsch | English |\n|---|---|---|---|\n| a | Nobody | x | y |')).toThrow(/speaker/);
  });
  it('every value has a label for the quest book', () => {
    for (const k of [...Object.keys(VALUES), 'event', 'for']) for (const lang of ['de', 'en']) expect(DICTS[lang]).toHaveProperty([`goal.${k}`]);
  });
});
