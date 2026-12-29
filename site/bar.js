// Head of every page: remembers a chosen language, turns solid once the first view has gone, and on the way down leaves only the button.
import { BRAND } from '../src/brand.js';

for (const a of document.querySelectorAll('a[data-lang]')) a.addEventListener('click', () => { try { localStorage.setItem(`${BRAND.storage}.lang`, a.dataset.lang); } catch { /* storage may be forbidden */ } a.search = location.search; a.hash = location.hash; });
const bar = document.querySelector('.bar'), first = document.querySelector('.hero') ?? document.querySelector('main > *'), menu = bar.querySelector('details'), pinned = !!first.querySelector('.pin'), home = document.body.classList.contains('p-home'); let before = scrollY;
function look() { const y = scrollY, r = first.getBoundingClientRect(), past = pinned ? r.bottom < innerHeight * 0.96 : home ? r.bottom < 80 || r.top < -innerHeight : y > 60; /* a pinned scene ends when it lets go; a picture that moves on would pass behind the words of the head */ bar.classList.toggle('past', past); if (Math.abs(y - before) > 6) { bar.classList.toggle('away', past && y > before); before = y; } }
addEventListener('scroll', look, { passive: true }); addEventListener('resize', look); look();
addEventListener('pointerdown', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
