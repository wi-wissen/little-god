// The little that moves on the pages below the home page. Everything stands in the page without it. No game code here; the sky of "How to play" loads its own (sky.js).

import './site.css';
import './bar.js';

const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, spare = !!navigator.connection?.saveData, $ = (q, at = document) => at.querySelector(q), $$ = (q, at = document) => [...at.querySelectorAll(q)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), moving = [];
root.classList.add(calm ? 'still' : 'moves');

// ---- the e-mail address becomes a link once a human being is there (html.js: mail)
const human = () => { for (const s of $$('.mail[data-m]')) { const to = new TextDecoder().decode(Uint8Array.from(s.dataset.m.match(/../g).reverse(), (h) => parseInt(h, 16) ^ 23)), a = document.createElement('a'); a.href = `mailto:${to}`; a.textContent = to; s.replaceWith(a); } };
for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, human, { once: true, passive: true });

// ---- creatures: three views in one place. Going down, a film leads from one to the next and the words come when its sky is ready for them; going up or without films they fade
const grow = $('.grow');
if (grow && !calm) {
  const says = $$('.say > div', grow), films = $$('video', grow), tall = matchMedia('(max-aspect-ratio: 4/5)'); let step = 0, late = 0;
  const tell = () => { clearTimeout(late); grow.dataset.said = step; says.forEach((s, i) => s.classList.toggle('on', i === step)); };
  for (const [i, f] of films.entries()) f.addEventListener('timeupdate', () => { if (step === i + 1 && grow.dataset.said !== `${step}` && f.currentTime > f.duration * 0.7) tell(); });
  const load = () => { for (const f of films) if (!f.src && !spare) { f.src = tall.matches ? f.dataset.tall : f.dataset.wide; f.preload = 'auto'; f.load(); } };
  if (document.readyState === 'complete') load(); else addEventListener('load', load);
  tall.addEventListener('change', () => { for (const f of films) f.removeAttribute('src'); load(); });
  moving.push(() => {
    const r = grow.getBoundingClientRect(), k = clamp(-r.top / (r.height - innerHeight)), to = k < 0.16 ? 0 : k < 0.6 ? 1 : 2; if (to === step) return;
    const film = to === step + 1 ? films[step] : null; for (const f of films) { f.classList.remove('runs'); f.pause(); }
    step = to; grow.dataset.step = to; clearTimeout(late);
    if (film?.readyState > 2) { for (const s of says) s.classList.remove('on'); late = setTimeout(tell, 6000); film.currentTime = 0; film.classList.add('runs'); film.play().catch(() => { film.classList.remove('runs'); tell(); }); } else tell();
  });
}

// ---- creatures: the scenes that fill the window change like slides (bar.js, base.css). In a low or very narrow window their words need more room: there they follow one another
if (grow && !calm) { const large = matchMedia('(min-height: 640px) and (min-width: 361px)'), take = () => { for (const s of $$('.grow, .lion, .wolf')) s.classList.toggle('slide', large.matches); dispatchEvent(new Event('scroll')); }; large.addEventListener('change', take); take(); }

// ---- world: the lands glide past, all on the same horizon
const sail = $('.sail');
if (sail && !calm) {
  const lands = $$('li', sail), dots = $$('nav a', sail), n = lands.length; sail.classList.add('moves'); let on = -1, glide = 0, goal = 0, from = 0, since = 0, run = 0;
  const GLIDE = 1100, ease = (x) => x * x * (3 - 2 * x);
  const length = () => sail.offsetHeight - innerHeight, turns = n + 0.74, share = (i) => (i + 0.84) / turns /* the first 0.34 belong to the title, after it the first land has as long as the others */;
  const put = () => {
    // under way two lands move closer together: the next one comes out of the sky of the last, with a bank of haze over the joint
    const way = glide - Math.floor(glide), mist = Math.sin(Math.PI * way), over = 14 + 40 * mist, step = 128 - over;
    lands.forEach((l, j) => { const x = j - glide, near = Math.abs(x) < 1.02; l.classList.toggle('near', near); if (near) { l.style.setProperty('--x', `${(x * step).toFixed(2)}vw`); l.style.setProperty('--over', `${x > 0 ? over.toFixed(2) : 0}vw`); l.style.setProperty('--mist', x > 0 ? mist.toFixed(3) : 0); } });
  };
  /** The way decides which land it is, the voyage there takes its own time: it never rests between two */
  const step = (now) => { const k = clamp((now - since) / GLIDE); glide = k < 1 ? from + (goal - from) * ease(k) : goal; put(); run = k < 1 ? requestAnimationFrame(step) : 0; };
  moving.push(() => {
    const k = clamp(-sail.getBoundingClientRect().top / length()), i = Math.round(clamp(k * turns - 0.84, 0, n - 1));
    if (i !== goal) { from = glide; goal = i; since = performance.now(); if (on < 0) { glide = i; put(); } else run ||= requestAnimationFrame(step); } else if (on < 0) put();
    sail.classList.toggle('off', k * turns > 0.34); sail.classList.toggle('end', sail.getBoundingClientRect().bottom < innerHeight * 0.9); if (i !== on) { on = i; lands.forEach((l, j) => l.classList.toggle('on', j === i)); dots.forEach((d, j) => { d.classList.toggle('on', j <= i); if (j === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); }); for (const l of [lands[i + 1], lands[i + 2]]) if (l) $('img', l).loading = 'eager'; }
  });
  dots.forEach((d, i) => d.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: sail.offsetTop + share(i) * length(), behavior: 'smooth' }); }));
}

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

if (moving.length) { let asked = 0; const all = () => { asked = 0; for (const m of moving) m(); }, ask = () => { asked ||= requestAnimationFrame(all); }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); all(); }
