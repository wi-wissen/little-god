// The head of every page: remembers a chosen language, turns solid once the first view has gone. On the pages of a deck it lies on the pictures (deck/deck.css).
import { BRAND } from '../src/brand.js';

for (const a of document.querySelectorAll('a[data-lang]')) a.addEventListener('click', () => { try { localStorage.setItem(`${BRAND.storage}.lang`, a.dataset.lang); } catch { /* storage may be forbidden */ } a.search = location.search; a.hash = location.hash; });
const bar = document.querySelector('.bar'), menu = bar.querySelector('details'), look = () => bar.classList.toggle('past', scrollY > 60);
addEventListener('scroll', look, { passive: true }); addEventListener('resize', look); look();
addEventListener('pointerdown', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
