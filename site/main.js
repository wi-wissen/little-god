// The little that moves on the pages below the home page. Everything stands in the page without it. No game code here; the sky of "How to play" loads its own (sky.js).

import './site.css';
import './bar.js';
if (document.querySelector('.deck')) import('./deck/deck.js');

const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, spare = !!navigator.connection?.saveData, $ = (q, at = document) => at.querySelector(q), $$ = (q, at = document) => [...at.querySelectorAll(q)];
root.classList.add(calm ? 'still' : 'moves');

// ---- the e-mail address becomes a link once a human being is there (html.js: mail)
const human = () => { for (const s of $$('.mail[data-m]')) { const to = new TextDecoder().decode(Uint8Array.from(s.dataset.m.match(/../g).reverse(), (h) => parseInt(h, 16) ^ 23)), a = document.createElement('a'); a.href = `mailto:${to}`; a.textContent = to; s.replaceWith(a); } };
for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, human, { once: true, passive: true });

// ---- extras: the case follows the hand; the slider below does the same for the keyboard
const stand = $('.stand');
if (stand) {
  const box = $('.case', stand), range = $('input', stand); let turn = Number(range.value), speed = 0, from = null, raf = 0; range.hidden = false;
  const put = () => { turn = ((turn + 200) % 360 + 360) % 360 - 200; box.style.setProperty('--turn', turn.toFixed(1)); range.value = Math.round(turn); };
  const run = () => { speed *= 0.95; turn += speed; put(); raf = Math.abs(speed) > 0.05 ? requestAnimationFrame(run) : 0; };
  range.addEventListener('input', () => { cancelAnimationFrame(raf); turn = Number(range.value); put(); });
  stand.addEventListener('pointerdown', (e) => { if (e.target === range) return; cancelAnimationFrame(raf); from = e.clientX; speed = 0; stand.setPointerCapture(e.pointerId); });
  stand.addEventListener('pointermove', (e) => { if (from === null) return; speed = (e.clientX - from) * 0.45; from = e.clientX; turn += speed; put(); });
  for (const e of ['pointerup', 'pointercancel']) stand.addEventListener(e, () => { if (from === null) return; from = null; if (!calm) raf = requestAnimationFrame(run); });
  stand.addEventListener('dragstart', (e) => e.preventDefault()); put();
}

// ---- the list of keys is folded where there is no keyboard
const board = $('.board'); if (board && matchMedia('(pointer: coarse)').matches) board.open = false;

// ---- how to play: the sky understands signs
const sky = $('.sky'); if (sky) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); import('./sky.js').then((m) => m.sky(sky, { calm })); } }, { rootMargin: '600px' }).observe(sky);

// ---- what draws itself once it is seen
const seen = new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { seen.unobserve(e.target); e.target.classList.add('seen'); } }, { threshold: 0.4 }); for (const s of $$('.greet')) seen.observe(s);

