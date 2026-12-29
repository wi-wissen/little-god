// The home page: turning the pages (site/deck/), the living creature between good and evil. Pictures and words are there without this file.
import './home.css';
import '../bar.js';
import { along, lengthen, put } from '../deck/deck.js';

const root = document.documentElement, base = root.dataset.root, still = matchMedia('(prefers-reduced-motion: reduce)').matches, thrifty = navigator.connection?.saveData, $ = (q, at = document) => at.querySelector(q);

// ---- the trailer: fetched when somebody asks for it, over the page; without this file the link opens the film itself
$('[data-trailer]').addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); const link = e.currentTarget, box = document.createElement('dialog'), film = document.createElement('video'), shut = document.createElement('button');
  box.className = 'trailer'; box.setAttribute('aria-label', link.textContent); film.src = link.href; film.controls = film.autoplay = film.playsInline = true; shut.type = 'button'; shut.textContent = says.close; box.append(film, shut); document.body.append(box);
  shut.addEventListener('click', () => box.close()); box.addEventListener('click', (c) => { if (c.target === box) box.close(); }); box.addEventListener('close', () => { film.pause(); film.removeAttribute('src'); film.load(); box.remove(); link.focus({ preventScroll: true }); });
  box.showModal(); film.focus();
});

// ---- the creature: scrolling turns it from good to evil and back, and only then comes the next page (deck.js). The slider shows how far it is and can be pulled as well
const soul = $('#soul'), stage = $('.soul-stage'), says = JSON.parse($('#says').textContent), nature = $('.nature'), slider = $('input', nature); let live = null;
const follow = () => { const v = 1 - along(soul); if (document.activeElement !== slider || Math.abs(slider.value / 100 - v) > 0.011) slider.value = String(Math.round(v * 100)); live?.set(v); };
async function wake() {
  const seen = () => { const r = stage.getBoundingClientRect(); return !document.hidden && r.bottom > 8 && r.top < innerHeight - 8; }, show = () => { const on = seen(); live?.show(on); };
  const take = (it, how) => { live = it; stage.classList.remove('lives', 'reels'); stage.classList.add(how); nature.hidden = false; if (!soul.classList.contains('long')) { lengthen(soul); addEventListener('scroll', follow, { passive: true }); addEventListener('resize', follow); } follow(); show(); };
  /** No WebGL, or a phone that cannot keep up: the same creature, picture by picture */
  const reel = async () => { const it = await (await import('./reel.js')).reel(stage, { base: `${base}site/take/` }); live?.show(false); take(it, 'reels'); };
  try { take(await (await import('./soul.js')).soul(stage, { still, weak: () => reel().catch(() => {}) }), 'lives'); } catch (e) { console.warn('creature', e); try { await reel(); } catch { return; } }
  new IntersectionObserver(show, { threshold: [0, 0.02] }).observe(stage); document.addEventListener('visibilitychange', show);
  if (!still) addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(); live?.look(((e.clientX - r.left) / r.width - 0.62) * 2, (0.42 - (e.clientY - r.top) / r.height) * 2); }, { passive: true });
}
slider.addEventListener('input', () => put(soul, 1 - slider.value / 100));
{ let gone = false; const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); wake(); } }, { rootMargin: '250% 0px' }), go = () => { if (!gone) near.observe(soul); gone = true; }; // 2 MB: only once somebody turns the first page, or on a computer when the first page stands
  if (scrollY > 0) go(); else { addEventListener('scroll', go, { once: true, passive: true }); if (!thrifty && matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('load', () => setTimeout(() => { if (!gone) { gone = true; wake(); } }, 2500), { once: true }); } }
Object.defineProperty(window, 'creature', { configurable: true, get: () => live }); // for the tests
