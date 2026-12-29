// What moves in the special issue: the list beside the text, search, tables that can be sorted and filtered, everything open for printing. Without it all is still there to read.

import './book.css';
import '../bar.js';

const $ = (q, at = document) => at.querySelector(q), $$ = (q, at = document) => [...at.querySelectorAll(q)];
const book = $('.book'), words = JSON.parse(book.dataset.words), lang = document.documentElement.lang;
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u00ad]/g, '').replaceAll('ß', 'ss');

// ---- the list: closed on small screens until it is needed, and it shows where one is
const list = $('.rail details'), small = matchMedia('(max-width: 960px)');
const fold = () => { list.open = !small.matches || book.classList.contains('front'); };
fold(); small.addEventListener('change', fold);
list.addEventListener('click', (e) => { if (small.matches && e.target.closest('a')) list.open = false; });
const places = $$('.here a').map((a) => [a, document.getElementById(a.hash.slice(1))]);
function where() {
  let now = null;
  for (const [a, h] of places) if (h.getBoundingClientRect().top < innerHeight * 0.35) now = a;
  for (const [a] of places) { a.classList.toggle('now', a === now); if (a === now) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }
}
let due = 0;
addEventListener('scroll', () => { due ||= requestAnimationFrame(() => { due = 0; where(); }); }, { passive: true });
where();

// ---- search: the words of the whole book are fetched once somebody types. No service, no other host
const seek = $('.seek'), found = $('.found'), field = $('input', seek), asked = () => plain(field.value).split(/\s+/).filter((x) => x.length > 1);
let all = null;
seek.hidden = false;
const read = () => fetch(new URL(book.dataset.search, location.href)).then((r) => r.json()).then((l) => l.map((e) => ({ ...e, H: plain(e.h), T: plain(e.t) })));
const weigh = (e, want) => (want.every((x) => e.H.includes(x) || e.T.includes(x)) ? want.reduce((s, x) => s + (e.H === x ? 14 : e.H.startsWith(x) ? 9 : e.H.includes(x) ? 5 : 1), 0) : 0);
function hit(e) {
  const a = document.createElement('a'), s = document.createElement('small');
  a.href = new URL(e.u, new URL(document.documentElement.dataset.root, location.href)).href; a.textContent = e.h; s.textContent = e.c; a.append(s);
  return a;
}
async function look() {
  const want = asked();
  if (!want.length) { found.replaceChildren(); return; }
  const hits = (await (all ??= read())).map((e) => ({ e, k: weigh(e, want) })).filter((x) => x.k).sort((a, b) => b.k - a.k).slice(0, 8);
  if (asked().join() !== want.join()) return; // typed on meanwhile
  found.replaceChildren(...(hits.length ? hits.map(({ e }) => hit(e)) : [Object.assign(document.createElement('p'), { textContent: words.none })]));
}
field.addEventListener('input', look);
seek.addEventListener('submit', (e) => { e.preventDefault(); $('a', found)?.click(); });

// ---- tables
for (const data of $$('.data')) {
  const body = $('tbody', data), rows = [...body.rows], heads = $$('thead th', data), find = $('.find input', data);
  find?.addEventListener('input', () => { const want = plain(find.value.trim()); for (const r of rows) r.hidden = !plain(r.textContent).includes(want); });
  if (!('sort' in data.dataset)) continue;
  heads.forEach((th, i) => {
    const b = document.createElement('button'), value = (r) => { const c = r.cells[i]; return c.dataset.v === undefined ? c.textContent.trim() : Number(c.dataset.v); };
    b.type = 'button'; b.append(...th.childNodes); th.append(b); th.setAttribute('aria-sort', 'none');
    b.addEventListener('click', () => {
      // numbers begin with the largest, names with A
      const was = th.getAttribute('aria-sort'), up = was === 'none' ? !th.classList.contains('n') : was === 'descending', k = up ? 1 : -1;
      for (const h of heads) h.setAttribute('aria-sort', 'none');
      th.setAttribute('aria-sort', up ? 'ascending' : 'descending');
      body.append(...[...rows].sort((p, q) => { const a = value(p), c = value(q); return k * (typeof a === 'number' && typeof c === 'number' ? a - c : String(a).localeCompare(String(c), lang)); }));
    });
  });
}

// ---- paper: what is folded opens, pictures further down are fetched
addEventListener('beforeprint', () => {
  for (const d of $$('details', book)) { d.dataset.was = d.open ? '1' : ''; d.open = true; }
  for (const i of $$('img[loading=lazy]', book)) i.loading = 'eager';
});
addEventListener('afterprint', () => { for (const d of $$('details', book)) d.open = !!d.dataset.was; });
