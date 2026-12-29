// The special issue on paper (site/extras/issue.js): what can be checked without a browser. How it is laid into pages: e2e/issue.spec.js.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BLEED, issue, PAGE } from '../site/extras/issue.js';
import { CHAPTERS } from '../site/guide/chapters.js';
import { LANGS } from '../site/routes.js';

const F = { logo: 'logo.svg', fonts: '' }, PICTURES = JSON.parse(readFileSync('public/site/pictures.json', 'utf8')), all = (re, s) => [...s.matchAll(re)].map((m) => m[1]);
const LARGE = ['guide-creature', 'guide-buildings', ...Object.keys(CHAPTERS).filter((id) => id.startsWith('walk-'))];

describe.each(LANGS)('the special issue on paper (%s)', (lang) => {
  const html = issue(lang, F), ids = all(/ id="([^"]+)"/g, html);
  it('is A4, and for the printer 3 mm larger on every side', () => {
    expect([PAGE, BLEED]).toEqual([[210, 297], 3]);
    expect(html).toContain('size: 210mm 297mm'); expect(issue(lang, F, BLEED)).toContain('size: 216mm 303mm');
  });
  it('holds every chapter, and every address only once', () => {
    for (const { id, n } of Object.values(CHAPTERS)) if (n) { expect(ids).toContain(id); expect(html).toContain(`data-of="${id}"`); }
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });
  it('sends nobody to a place that is not there', () => {
    const known = new Set(ids); expect([...new Set([...all(/href="#([^"]+)"/g, html), ...all(/data-page="([^"]+)"/g, html)])].filter((to) => !known.has(to))).toEqual([]);
    expect(html).not.toMatch(/undefined|NaN|\[object|\{name\}/);
  });
  it('has large openings for the lands, the creature and the buildings only', () => { expect(ids.filter((id) => ids.includes(`${id}-2`) && id !== 'contents').sort()).toEqual([...LARGE].sort()); });
  it('takes the large pictures for paper once they are drawn, as they are framed', () => {
    const drawn = issue(lang, { ...F, prints: ['heft-creature', 'heft-beach-opening-good'] }), of = (name) => all(new RegExp(`<img data-pic="${name}"([^>]*)>`, 'g'), drawn);
    for (const n of ['heft-creature', 'heft-beach-opening-good']) { expect(of(`paper/${n}.jpg`)).toHaveLength(2); for (const x of of(`paper/${n}.jpg`)) expect(x).toContain('data-x="0.5" data-y="0.5" data-zoom="1"'); }
    expect(of('paper/heft-city-good.jpg')).toEqual([]); expect(html).not.toContain('paper/heft-');
  });
  it('shows pictures that exist', () => {
    for (const p of new Set(all(/data-pic="([^"]+)"/g, html))) expect(p.startsWith('site/') ? p.slice(5) in PICTURES : existsSync(p.startsWith('paper/') ? `site/extras/${p}` : `public/${p}`), p).toBe(true);
  });
  it('has nothing in it that only a screen can do', () => { expect(html).not.toMatch(/Suchfeld|search field|zugeklappt|folded up/); expect(html).not.toMatch(/<(details|summary|input|button|video|script|picture)\b|class="(jump|src|no-print|find)"/); });
  it('says for every land how it is won, both ways, and warns before the last one', () => {
    expect(all(/<p class="way">([^<]+)/g, html)).toHaveLength(16); expect(html.indexOf(lang === 'de' ? 'wie die Geschichte ausgeht' : 'how the story ends')).toBeGreaterThan(html.indexOf('id="walk-lindra"'));
  });
});
