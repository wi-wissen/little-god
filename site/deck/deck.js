// Turns the pages of a deck (deck.css): one turn of the wheel or one key, one page. Fingers have the snapping of the browser. With less motion the pages change at once, but they do change.

const pages = [...document.querySelectorAll('.page')], root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)'), low = matchMedia('(max-height: 520px)'), coarse = matchMedia('(pointer: coarse)'), TURN = 650;
const dots = document.createElement('nav'); dots.className = 'dots'; dots.setAttribute('aria-hidden', 'true');
for (const p of pages) { const a = document.createElement('a'); a.href = `#${p.id}`; a.tabIndex = -1; dots.append(a); } document.body.append(dots);

const end = () => root.scrollHeight - innerHeight, stops = () => { const last = Math.round(pages.at(-1).getBoundingClientRect().bottom + scrollY), all = pages.map((p) => Math.min(end(), Math.round(p.getBoundingClientRect().top + scrollY))); if (last < root.scrollHeight - 4) all.push(Math.min(end(), last)); return all; }; // the foot, or what else follows, is the last stop; from there on the page scrolls as any other
let turning = 0, goal = 0;
/** Behind the deck? Then only the way back into it is a turn */
const beyond = (way) => { const last = stops().at(-1), y = turning ? goal : scrollY; return way > 0 ? y >= last - 4 : y > last + 4; };
/** To a place on the page, gliding or at once */
function to(y) {
  cancelAnimationFrame(turning); turning = 0; goal = y; if (calm.matches) { scrollTo({ top: y, behavior: 'instant' }); return; }
  const from = scrollY, since = performance.now(), step = (t) => { const k = Math.min(1, Math.max(0, (t - since) / TURN)), e = 1 - (1 - k) ** 4; scrollTo({ top: from + (y - from) * e, behavior: 'instant' }); turning = k < 1 ? requestAnimationFrame(step) : 0; }; turning = requestAnimationFrame(step);
}
const free = () => low.matches || !!document.querySelector('dialog[open]');
/** One page on (1) or back (-1) from where we are, or where we are going */
function turn(way) { const all = stops(), at = turning ? goal : scrollY, next = way > 0 ? all.find((y) => y > at + 4) : all.findLast((y) => y < at - 4); if (next !== undefined) to(next); }

// a wheel turns once per notch; a touchpad goes on sending long after the fingers have left, so only a pause or a new push counts again
let last = 0, size = 0, quiet = 0;
addEventListener('wheel', (e) => {
  if (e.ctrlKey || free() || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; if (beyond(Math.sign(e.deltaY))) return; e.preventDefault();
  const now = performance.now(), d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 800 : 1), pause = now - last > 140, push = d > size * 1.6 + 8; last = now; size = d;
  if (now < quiet || d < 4 || !(pause || push || d >= 90)) return; quiet = now + (calm.matches ? 220 : TURN - 100); turn(Math.sign(e.deltaY));
}, { passive: false });
addEventListener('keydown', (e) => {
  if (free() || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select, details')) return; const button = e.target.closest?.('button, a');
  const way = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': button ? 0 : e.shiftKey ? -1 : 1 }[e.key]; if (way) { if (beyond(way)) return; e.preventDefault(); turn(way); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); to(e.key === 'Home' ? 0 : end()); }
});
// whoever pulls the scroll bar, resizes the window or jumps with the tabulator does not come to rest between two pages either
let rest = 0; const settle = () => { clearTimeout(rest); if (coarse.matches || turning || free()) return; rest = setTimeout(() => { if (turning || free()) return; const y = scrollY; if (y > stops().at(-1)) return; const near = stops().reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a)); if (Math.abs(near - y) > 2) to(near); }, 180); };
const foot = () => root.style.setProperty('--foot', `${Math.ceil(document.querySelector('.foot').getBoundingClientRect().height)}px`); foot(); document.fonts?.ready.then(foot);
let here = -1; addEventListener('resize', () => { foot(); if (!low.matches && !coarse.matches && here >= 0 && scrollY < end() - 4) scrollTo({ top: stops()[here], behavior: 'instant' }); look(); });
dots.addEventListener('click', (e) => { const i = [...dots.children].indexOf(e.target.closest('a')); if (i >= 0) { e.preventDefault(); to(stops()[i]); } });

function look() {
  let at = 0; pages.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight / 2) at = i; });
  document.querySelector('.bar').classList.toggle('below', pages.at(-1).getBoundingClientRect().top < -8 || low.matches && scrollY > 40);
  if (at === here) return; here = at; pages.forEach((p, i) => { p.classList.toggle('here', i === at); }); [...dots.children].forEach((a, i) => (i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  for (const p of pages.slice(at + 1, at + 3)) for (const img of p.querySelectorAll('.shot img')) img.loading = 'eager'; // the next two pages are there before one turns to them
  dispatchEvent(new CustomEvent('page', { detail: pages[at].id }));
}
addEventListener('scroll', () => { look(); settle(); }, { passive: true }); look();

// a row of names, each with its picture and its words
for (const p of pages.filter((q) => q.classList.contains('pick'))) {
  const names = [...p.querySelectorAll('.names button')], shots = [...p.querySelectorAll('.shot')], told = [...p.querySelectorAll('.told > div')];
  names.forEach((b, i) => b.addEventListener('click', () => { names.forEach((c, j) => { c.setAttribute('aria-pressed', String(i === j)); shots[j].classList.toggle('on', i === j); told[j].classList.toggle('on', i === j); }); }));
}
