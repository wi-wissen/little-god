// The special issue: nothing of the game is missing in it, its numbers are those of the rules, both languages say the same.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '../src/sim/data/buildings.js';
import { M } from '../src/sim/fixed.js';
import { Sim } from '../src/sim/sim.js';
import { impressOf } from '../src/sim/systems/impress.js';
import { addBuilding, addTown } from '../src/sim/town.js';
import { BOOKS, BOOK_ROUTES, CHAPTERS } from '../site/guide/chapters.js';
import { GROUPS, nth, typesOf } from '../site/guide/buildings.js';
import { de, en } from '../site/guide/text/buildings.js';
import { entries, slug } from '../site/guide/parts.js';
import words from '../site/guide/words.js';
import { BOOK_PAGES } from '../site/guide/pages.js';
import { LANGS, ROUTES } from '../site/routes.js';
import { render, searches } from '../site/shell.js';
import { DICTS } from '../site/texts.js';
import { ARMS } from '../src/sim/data/army.js';
import { DEEDS as GOOD_OR_EVIL } from '../src/sim/data/alignment.js';
import { CREATURE, DEEDS } from '../src/sim/data/creature.js';
import { MIRACLES } from '../src/sim/data/miracles.js';
import { CONVERT } from '../src/sim/data/impress.js';
import { MINDS } from '../src/sim/data/rival.js';
import { AIMS, PRICES } from '../src/sim/data/tribute.js';
import { WONDERS } from '../src/sim/data/wonders.js';
import { KEYS } from '../src/ui/keys.js';
import { ROWS } from '../site/guide/sides.js';
import { byWay } from '../site/guide/goods.js';
import { siege } from '../site/guide/army.js';
import { list } from '../site/guide/az.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), page = Object.fromEntries(LANGS.map((l) => [l, render('guide-buildings', l, {})]));
/** Same shape on both sides: keys, and lists of the same length */
const shape = (x) => (Array.isArray(x) ? x.length : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, shape(v)])) : typeof x);
const any = new Proxy(() => '', { get: (_, k) => (k === Symbol.toPrimitive ? () => 1 : any), apply: () => '1' });

describe('the frame of the special issue', () => {
  it('knows a name in both languages for every chapter, and a page for every one that is ready', () => {
    for (const id of Object.keys(CHAPTERS)) for (const l of LANGS) expect(words[l].chapters[id], `${id} ${l}`).toBeTruthy();
    expect(Object.keys(words.de).sort()).toEqual(Object.keys(words.en).sort());
    expect(Object.keys(BOOK_PAGES).sort()).toEqual(Object.keys(BOOK_ROUTES).sort());
    for (const [id, r] of Object.entries(BOOK_ROUTES)) { expect(ROUTES[id]).toEqual(r); for (const l of LANGS) expect(r[l].startsWith(BOOKS[CHAPTERS[id].book].at[l])).toBe(true); }
  });
  it('gives the search every section with an address that exists', () => {
    for (const [file, json] of Object.entries(searches({}))) {
      const lang = Object.values(BOOKS).some((b) => file.startsWith(b.at.de)) ? 'de' : 'en', list = JSON.parse(json);
      if (file.startsWith(BOOKS.guide.at[lang])) expect(list.length).toBeGreaterThan(50);
      for (const e of list) { const [folder, id] = e.u.split('#'), of = Object.keys(BOOK_ROUTES).find((k) => ROUTES[k][lang] === folder); expect(of, e.u).toBeTruthy(); if (id) expect(render(of, lang, {})).toContain(`id="${id}"`); expect(e.h).not.toMatch(/[<>]|&\w+;/); expect(e.t).not.toMatch(/<|undefined/); }
    }
    expect(entries('<div class="flow"><h2 id="a">A &amp; B</h2><p>one</p><nav class="turn">', 'x/', 'X')).toEqual([{ u: 'x/#a', c: 'X', h: 'A & B', t: 'one' }]);
    expect([slug('Für Leib & Laune'), slug('Wunder&shy;bau')]).toEqual(['fuer-leib-laune', 'wunderbau']);
  });
  it('has addresses only once per page', () => { for (const id of Object.keys(BOOK_ROUTES)) for (const l of LANGS) { const ids = [...render(id, l, {}).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); expect(new Set(ids).size, `${id} ${l}`).toBe(ids.length); } });
  it('stays within what its pictures may weigh', () => { const all = readdirSync(`${ROOT}/public/site`).filter((f) => f.startsWith('heft-')).reduce((n, f) => n + statSync(`${ROOT}/public/site/${f}`).size, 0); expect(all).toBeLessThan(40e6); });
});

describe('chapter 5, all buildings', () => {
  it('has every building of the game exactly once', () => { const types = GROUPS.flatMap(typesOf); expect(types.slice().sort()).toEqual(Object.keys(BUILDINGS).sort()); for (const w of [de, en]) expect(Object.keys(w.words(any, any).b).sort()).toEqual(types.slice().sort()); });
  it('says the same in both languages', () => { expect(shape(de.words(any, any))).toEqual(shape(en.words(any, any))); expect(Object.keys(de.page(1))).toEqual(Object.keys(en.page(1))); });
  it('shows what each one costs, as the rules have it', () => {
    for (const lang of LANGS) for (const type of Object.keys(BUILDINGS)) {
      const name = DICTS[lang][`building.${type}`].replaceAll('\u00ad', ''), html = page[lang], at = html.indexOf(`<h3 id="${slug(name)}">`), facts = html.slice(at, html.indexOf('</dl>', at)), n = (x) => new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-GB').format(x), b = BUILDINGS[type];
      expect(at, `${type} ${lang}`).toBeGreaterThan(0); for (const x of [b.wood, b.ore, b.tribute, b.impress]) if (x) expect(facts, `${type} ${lang}`).toContain(`>${n(x)}<`);
    }
  });
  it('counts equal buildings as the game does', () => {
    for (const type of ['villa', 'temple', 'meadow', 'granary']) {
      const sim = new Sim({ land: 'empty' }), town = addTown(sim, { god: 0, x: 256 * M, z: 256 * M, altar: false }); let sum = BUILDINGS.centre.impress;
      for (let n = 1; n <= 6; n++) { addBuilding(sim, town, type, (196 + n * 20) * M, 290 * M); sum += nth(type, n); for (let i = 0; i < 12; i++) sim.step(); expect(impressOf(sim, town).parts.buildings, `${type} ${n}`).toBe(sum); }
    }
  });
  it('has no word of the other language and none of the workshop', () => {
    const text = (l) => page[l].replace(/<head>[^]*<\/head>|<script[^]*?<\/script>|<a class="lang"[^]*?<\/a>/g, '').replace(/<[^>]*>/g, ' ');
    expect(text('de')).not.toMatch(/\b(the|and|with|building|mood)\b/i); expect(text('en')).not.toMatch(/\b(und|der|die|das|mit|Gebäude)\b/);
    for (const l of LANGS) { expect(text(l)).not.toMatch(/undefined|NaN/); expect(text(l)).not.toMatch(/\bticks?\b|permille|commit/i); }
  });
});

describe('the other chapters', () => {
  const ids = Object.keys(BOOK_ROUTES).filter((id) => id.startsWith('guide-')), html = Object.fromEntries(ids.flatMap((id) => LANGS.map((l) => [`${id} ${l}`, render(id, l, { rooms: 'x' })])));
  const plain = (s) => s.replace(/<head>[^]*<\/head>|<script[^]*?<\/script>|<a class="lang"[^]*?<\/a>/g, '').replace(/<[^>]*>/g, ' ').replaceAll(/\u00ad|&shy;/g, '').replace(/\s+/g, ' '), says = (id, lang, what) => expect(plain(html[`${id} ${lang}`]), `${what} (${id} ${lang})`).toContain(what);
  const word = (lang, k) => { const w = DICTS[lang][k]; expect(w, `${k} ${lang}`).toBeTruthy(); return w.replaceAll('\u00ad', ''); }, has = (id, keys) => { if (ids.includes(id)) for (const l of LANGS) for (const k of keys) says(id, l, word(l, k)); };
  it('are built alike in both languages', () => {
    // the index sorts its words anew in each language
    const parts = (h) => [...h.slice(h.indexOf('<div class="flow">'), h.indexOf('<nav class="turn"')).matchAll(/<(h2|h3|figure|table|aside|tr|li|details|picture)\b/g)].map((m) => m[1]).join(' ');
    for (const id of ids.filter((x) => x !== 'guide-index')) expect(parts(html[`${id} de`]), id).toBe(parts(html[`${id} en`]));
  });
  it('say nothing of the workshop, nothing in the other language, and nothing is left empty', () => {
    for (const [k, h] of Object.entries(html)) {
      const t = plain(h); expect(t, k).not.toMatch(/undefined|NaN|\[object|\$\{/); expect(t, k).not.toMatch(/\bticks?\b|permille|promille|commit/i);
      expect(t, k).not.toMatch(k.endsWith('de') ? /\b(the|with|your)\b/i : /\b(und|der|die das|nicht|Gebäude)\b/);
    }
  });
  it('have every key, every miracle, every wonder, every animal and deed, every weapon, goal and mind of the game', () => {
    has('guide-hand', KEYS.map((k) => `menu.keys.do.${k.what}`)); has('guide-hand', Object.keys(MIRACLES).map((k) => `miracle.${k}`));
    has('guide-miracles', [...Object.keys(MIRACLES).map((k) => `miracle.${k}`), ...Object.keys(WONDERS).map((k) => `building.${k}`)]);
    has('guide-creature', [...CREATURE.species.map((k) => `species.${k}`), ...Object.keys(DEEDS).map((k) => `deed.${k}`), ...CREATURE.roles.filter((r) => r !== 'free').map((r) => `ui.role.${r}`)]);
    has('guide-army', Object.keys(ARMS).map((k) => `arm.${k}`)); has('guide-tribute', [...Object.keys(AIMS).map((k) => `aim.${k}`), ...Object.keys(BUILDINGS).filter((k) => BUILDINGS[k].tribute).map((k) => `building.${k}`)]);
    has('guide-gods', Object.keys(MINDS).map((k) => `mind.${k}.desc`)); expect(ROWS.flat().sort()).toEqual(Object.keys(GOOD_OR_EVIL).sort());
    if (ids.includes('guide-tribute')) for (const price of new Set(Object.values(PRICES))) says('guide-tribute', 'en', new Intl.NumberFormat('en-GB').format(price));
  });
  it('the index names every building, miracle, animal and weapon once, and leads to headings that exist', () => {
    if (!ids.includes('guide-index')) return;
    for (const l of LANGS) {
      const all = list({ lang: l, root: '', name: 'X', pages: ids, has: {}, to: (id) => id, t: (k) => k }), words = all.map((e) => e.word); expect(new Set(words).size).toBe(words.length);
      for (const k of [...Object.keys(BUILDINGS).map((b) => `building.${b}`), ...CREATURE.species.map((x) => `species.${x}`), ...Object.keys(ARMS).map((x) => `arm.${x}`)]) expect(words).toContain(word(l, k));
      for (const e of all) expect(html[`guide-${e.to[0]} ${l}`], `${e.word} ${l}`).toContain(` id="${e.to[1]}"`);
    }
  });
  it('lead only to places that exist', () => {
    for (const [k, h] of Object.entries(html)) for (const [, to] of h.matchAll(/href="([^"]*#[^"]+)"/g)) {
      const [page, id] = to.split('#'), lang = k.slice(-2), target = page ? Object.keys(BOOK_ROUTES).find((x) => page.endsWith(ROUTES[x][lang]) && x !== 'guide') : k.slice(0, -3); if (target && html[`${target} ${lang}`]) expect(html[`${target} ${lang}`], `${k} → ${to}`).toContain(` id="${id}"`);
    }
  });
  it('says in words only what the rules still say', () => { expect([CONVERT.dying, CREATURE.builders, CREATURE.species.length, CREATURE.reserveDays, Object.keys(MINDS).length]).toEqual([600, 3, 5, 2, 3]); });
  it('count the way and a siege as the game does', () => {
    expect(byWay('farmer', 25)).toBe(1000); expect(byWay('forester', 50)).toBeLessThan(byWay('farmer', 50)); expect(byWay('miner', 10)).toBeGreaterThan(1100); expect([siege(3000, 20), siege(9000, 20), siege(100, 50)]).toEqual([30, 90, 15]);
  });
  it('show playing together only with a server', () => { if (ids.includes('guide-free')) for (const l of LANGS) expect(render('guide-free', l, {}).length).toBeLessThan(html[`guide-free ${l}`].length - 800); });
  it('shares no class with the head of the website and with what its script looks for', () => {
    const css = readFileSync(new URL('../site/base.css', import.meta.url), 'utf8').replace(/\/\*[^]*?\*\//g, ''), taken = new Set([...css.matchAll(/\.([a-z][\w-]*)/gi)].map((m) => m[1]).concat('pin', 'hero')); for (const c of ['sr', 'card']) taken.delete(c);
    for (const id of Object.keys(CHAPTERS)) if (ROUTES[id]) { const html = render(id, 'en'), main = html.slice(html.indexOf('<main'), html.indexOf('</main>')); for (const [, list] of main.matchAll(/class="([^"]*)"/g)) for (const c of list.split(/\s+/)) expect(taken.has(c), `${id}: ${c}`).toBe(false); }
  });
});
