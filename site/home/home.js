// The home page: turning the pages (site/deck/), the living creature that answers to deeds. Pictures and words are there without this file.
import './home.css';
import '../bar.js';
import '../deck/deck.js';
import { FREE } from './take.js';

const root = document.documentElement, base = root.dataset.root, still = matchMedia('(prefers-reduced-motion: reduce)').matches, thrifty = navigator.connection?.saveData, $ = (q, at = document) => at.querySelector(q), $$ = (q, at = document) => [...at.querySelectorAll(q)];

// ---- the trailer: fetched when somebody asks for it, over the page; without this file the link opens the film itself
$('[data-trailer]').addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); const link = e.currentTarget, box = document.createElement('dialog'), film = document.createElement('video'), shut = document.createElement('button');
  box.className = 'trailer'; box.setAttribute('aria-label', link.textContent); film.src = link.href; film.controls = film.autoplay = film.playsInline = true; shut.type = 'button'; shut.textContent = says.close; box.append(film, shut); document.body.append(box);
  shut.addEventListener('click', () => box.close()); box.addEventListener('click', (c) => { if (c.target === box) box.close(); }); box.addEventListener('close', () => { film.pause(); film.removeAttribute('src'); film.load(); box.remove(); link.focus({ preventScroll: true }); });
  box.showModal(); film.focus();
});

// ---- the creature: grown up, and what becomes of him follows from the deeds of whoever looks at the page
const soul = $('#soul'), stage = $('.soul-stage'), whisper = $('.whisper'), says = JSON.parse($('#says').textContent), deeds = $('.deeds'); let live = null, hush = 0;
const storm = (nature) => soul.classList.toggle('storm', nature < 0.45);
function say([, , , who, face, words]) {
  whisper.hidden = false; whisper.classList.remove('on'); void whisper.offsetWidth; whisper.classList.add('on'); whisper.dataset.who = who;
  $('img', whisper).src = `${base}site/${who}-${face}-256.webp`; $('b', whisper).textContent = says.who[who]; $('span', whisper).textContent = words; clearTimeout(hush); hush = setTimeout(() => whisper.classList.remove('on'), 7000);
}
async function wake() {
  const seen = () => { const r = stage.getBoundingClientRect(); return !document.hidden && r.bottom > 8 && r.top < innerHeight - 8; }, take = (it, how) => { live = it; stage.classList.remove('lives', 'reels'); stage.classList.add(how); deeds.hidden = false; live.to(1); live.show(seen()); };
  /** No WebGL, or a phone that cannot keep up: the same creature, picture by picture */
  const reel = async () => { const it = await (await import('./reel.js')).reel(stage, { still, at: live?.now.at ?? 1, base: `${base}site/take/`, nature: storm }); live?.show(false); take(it, 'reels'); };
  try { take(await (await import('./soul.js')).soul(stage, { still, at: 1, nature: storm, weak: () => reel().catch(() => {}) }), 'lives'); } catch (e) { console.warn('creature', e); try { await reel(); } catch { return; } }
  new IntersectionObserver(() => live?.show(seen()), { threshold: [0, 0.02] }).observe(stage); document.addEventListener('visibilitychange', () => live?.show(seen()));
  addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(); live?.look(((e.clientX - r.left) / r.width - 0.62) * 2, (0.42 - (e.clientY - r.top) / r.height) * 2); }, { passive: true });
  let stroke = 0; stage.addEventListener('pointermove', (e) => { if (!e.buttons && e.pointerType === 'mouse') return; stroke += Math.abs(e.movementX) + Math.abs(e.movementY); live.pet(); if (stroke > 600 && live.now.at > FREE) { stroke = -4000; live.deed(0.1, 'happy', 'pose'); say(says.pet); } });
}
for (const b of $$('button', deeds)) b.addEventListener('click', () => { const d = says.deeds[b.dataset.deed]; live.deed(...d); say(d); });
{ let gone = false; const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); wake(); } }, { rootMargin: '250% 0px' }), go = () => { if (!gone) near.observe(soul); gone = true; }; // 2 MB: only once somebody turns the first page, or on a computer when the first page stands
  if (scrollY > 0) go(); else { addEventListener('scroll', go, { once: true, passive: true }); if (!thrifty && matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('load', () => setTimeout(() => { if (!gone) { gone = true; wake(); } }, 2500), { once: true }); } }
Object.defineProperty(window, 'creature', { configurable: true, get: () => live }); // for the tests
