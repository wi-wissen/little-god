// The home page: which part of a pinned scene is shown, the creature and its deeds, the film. Everything is also there without this file, one below the other.
import './home.css';
import '../bar.js';
import { ACTS, FREE, take } from './take.js';

const root = document.documentElement, base = root.dataset.root, still = matchMedia('(prefers-reduced-motion: reduce)').matches, thrifty = navigator.connection?.saveData;
const $ = (q, at = document) => at.querySelector(q), $$ = (q, at = document) => [...at.querySelectorAll(q)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
if (!still) root.classList.add('moves');

// ---- scenes that stay while one scrolls: share of the way 0 … 1
const doing = $('#do'), soul = $('#soul'), fade = $('#fade'), views = $$('.view', doing), words = $$('.word', soul), lines = $$('.line', fade), lights = $$('.lights i', fade), hero = $('#hero'), voices = $('#voices'), duo = $('.duo'), talk = $$('.talk dl > div');
const stage = $('.soul-stage'), whisper = $('.whisper'), says = JSON.parse($('#says').textContent), deeds = $('.deeds'); let live = null, hush = 0, been = 0;
/** The weather has turned: the words go light */
const storm = (nature) => soul.classList.toggle('storm', nature < 0.45);
const way = (s) => { const r = s.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
function scroll() {
  const y = scrollY;
  if (!still) {
    hero.style.setProperty('--p', clamp(y / innerHeight).toFixed(3));
    const p = way(doing) * views.length; views.forEach((v, i) => { v.style.setProperty('--open', i ? ss(i - 0.34, i + 0.1, p).toFixed(3) : 1); v.style.setProperty('--near', clamp(p - i + 0.34).toFixed(3)); v.classList.toggle('on', i === Math.min(views.length - 1, Math.floor(p + 0.12))); });
    const said = Math.min(talk.length - 1, Math.floor(way(voices) * (talk.length + 0.7))), d = talk[said].dataset; Object.assign(duo.dataset, { now: talk[said].className.split(' ')[0], f: d.f, r: d.r }); talk.forEach((e, i) => { e.classList.toggle('said', i <= said); e.classList.toggle('now', i === said); e.classList.toggle('gone', i < said - 1); });
    const g = way(soul); live?.to(g); if (live) { for (const [at, act] of ACTS) if (been < at && g >= at) live.act(act); been = g; } if (!live) storm(take(g).soul); deeds.classList.toggle('open', !!live && g > FREE); if (g < FREE) whisper.classList.remove('on');
    words.forEach((w, i) => { const a = Number(w.dataset.from), b = Number(w.dataset.to), up = i ? ss(a, a + 0.012, g) : 1, off = b < 1 ? ss(b - 0.01, b, g) : 0; w.style.opacity = (up * (1 - off)).toFixed(3); w.style.visibility = up * (1 - off) > 0.01 ? 'visible' : 'hidden'; w.style.transform = `translateY(${((1 - up) * 34 - off * 26).toFixed(1)}px)`; });
    const f = way(fade); lights.forEach((l) => { l.style.opacity = 'last' in l.dataset ? 1 : (1 - ss(0, 1, (f - 0.08 - Number(l.style.getPropertyValue('--n')) * 0.56) * 25)).toFixed(2); });
    const near = 1 - fade.getBoundingClientRect().top / innerHeight; // the first line comes in with the night
    lines.forEach((l, i) => { const a = Number(l.dataset.from), b = Number(l.dataset.to); l.style.opacity = ((i ? ss(a, a + 0.045, f) : ss(0.3, 0.75, near)) * (1 - ss(b - 0.05, b, f))).toFixed(3); });
    fade.style.setProperty('--gone', ss(0.1, 0.7, f).toFixed(3)); fade.style.setProperty('--dawn', ss(0.8, 0.95, f).toFixed(3)); fade.classList.toggle('up', f > 0.88);
  }
}
let asked = 0; const ask = () => { asked ||= requestAnimationFrame(() => { asked = 0; scroll(); }); };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); scroll();

// ---- film of the first view: only once the page stands, and only where it is wanted
const film = $('.film');
if (film && !still && !thrifty) {
  const start = () => { film.src = innerWidth / innerHeight < 0.8 ? film.dataset.tall : film.dataset.wide; film.play().catch(() => {}); };
  film.addEventListener('playing', () => film.classList.add('on'), { once: true });
  const idle = () => setTimeout(start, 250); if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
  new IntersectionObserver(([e]) => { if (film.src) e.isIntersecting ? film.play().catch(() => {}) : film.pause(); }).observe(hero);
}

// ---- the creature
function say([, , , who, face, words]) {
  whisper.hidden = false; whisper.classList.remove('on'); void whisper.offsetWidth; whisper.classList.add('on'); whisper.dataset.who = who;
  $('img', whisper).src = `${base}site/${who}-${face}-256.webp`; $('b', whisper).textContent = says.who[who]; $('span', whisper).textContent = words; clearTimeout(hush); hush = setTimeout(() => whisper.classList.remove('on'), 7000);
}
async function wake() {
  const at = still ? 1 : way(soul), take = (it, how) => { live = it; stage.classList.remove('lives', 'reels'); stage.classList.add(how); deeds.hidden = false; scroll(); };
  /** No WebGL, or a phone that cannot keep up: the same take, picture by picture */
const reel = async () => { const it = await (await import('./reel.js')).reel(stage, { still, at: live?.now.at ?? at, base: `${base}site/take/`, nature: storm }); live?.show(false); take(it, 'reels'); live.show(true); };
  try { take(await (await import('./soul.js')).soul(stage, { still, at, nature: storm, weak: () => reel().catch(() => {}) }), 'lives'); } catch (e) { console.warn('creature', e); try { await reel(); } catch { return; } }
  new IntersectionObserver(([e]) => live?.show(e.isIntersecting && !document.hidden)).observe(stage); document.addEventListener('visibilitychange', () => live?.show(!document.hidden && stage.getBoundingClientRect().bottom > 0 && stage.getBoundingClientRect().top < innerHeight));
  addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(); live?.look(((e.clientX - r.left) / r.width - 0.62) * 2, (0.42 - (e.clientY - r.top) / r.height) * 2); }, { passive: true });
  let stroke = 0; stage.addEventListener('pointermove', (e) => { if (!live || (!e.buttons && e.pointerType === 'mouse')) return; stroke += Math.abs(e.movementX) + Math.abs(e.movementY); live.pet(); if (stroke > 600 && (still || way(soul) > FREE)) { stroke = -4000; live.deed(0.1, 'happy', 'pose'); say(says.pet); } });
}
for (const b of $$('button', deeds)) b.addEventListener('click', () => { const d = says.deeds[b.dataset.deed]; live.deed(...d); say(d); });
if (soul) { let gone = false; const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); wake(); } }, { rootMargin: '150% 0px' }), go = () => { if (!gone) near.observe(soul); gone = true; }; // 2 MB: a phone fetches it with the first scroll, a computer as soon as the first view stands
  if (scrollY > 0) go(); else { addEventListener('scroll', go, { once: true, passive: true }); if (!thrifty && matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('load', () => setTimeout(go, 1500), { once: true }); } }
Object.defineProperty(window, 'creature', { configurable: true, get: () => live }); // for the tests

// ---- what comes into view for the first time
const seen = new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }, { threshold: 0.25 });
for (const e of $$('.gods .head, .three li, .sea li')) seen.observe(e);
