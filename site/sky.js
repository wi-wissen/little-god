// The sky on "How to play": a sign drawn with mouse or finger is recognised by the code of the game (src/game/signs.js), and the picture shows what it does.
// A press on one of the plates draws the sign by itself, so the keyboard can do it as well.

import { recognise, SIGNS } from '../src/game/signs.js';

/** Seconds a miracle is shown before the sky is empty again */
const STAY = 5.5;

/** @param {HTMLElement} el section .sky @param {{ calm: boolean }} o */
export function sky(el, { calm }) {
  const canvas = el.querySelector('canvas'), g = canvas.getContext('2d'), echo = el.querySelector('.echo'), plates = [...el.querySelectorAll('[data-sign]')], pictures = [...el.querySelectorAll('.views > picture')];
  let way = [], down = false, drawn = 0, again = 0, W = 0, H = 0;
  const load = () => { for (const p of pictures) for (const i of p.children) for (const k of ['srcset', 'src']) if (i.dataset[k]) { i[k] = i.dataset[k]; delete i.dataset[k]; } };
  const size = () => { const r = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * r; canvas.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); paint(); };
  /** A line of light, thin where the hand began */
  function paint(alpha = 1) {
    g.clearRect(0, 0, W, H); if (way.length < 2) return; g.lineCap = g.lineJoin = 'round'; g.globalAlpha = alpha;
    for (const [colour, wide, blur] of [['#ffffff', 15, 26], ['#fff6dc', 7, 0]]) { g.strokeStyle = colour; g.shadowColor = '#fff3c4'; g.shadowBlur = blur; g.lineWidth = wide; g.beginPath(); way.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); } g.shadowBlur = 0;
    const p = way.at(-1); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(p.x, p.y, 11, 0, 7); g.fill();
  }
  const fade = () => { const t0 = performance.now(), step = (t) => { if (down || drawn) return; const k = (t - t0) / 700; if (k >= 1 || calm) { way = []; paint(); return; } paint(1 - k); requestAnimationFrame(step); }; requestAnimationFrame(step); };
  function clear() { el.classList.remove('busy'); for (const p of pictures) p.classList.remove('on'); for (const b of plates) b.setAttribute('aria-pressed', 'false'); }
  function happen(key) {
    const b = plates.find((q) => q.dataset.sign === key); clear(); clearTimeout(again);
    if (b) { el.querySelector(`.views > .${key}`).classList.add('on'); b.setAttribute('aria-pressed', 'true'); }
    echo.textContent = b ? b.dataset.says : echo.dataset.no; el.classList.add('busy'); again = setTimeout(clear, (b ? STAY : 2.6) * 1000); fade();
  }
  /** The sign writes itself into the middle of the sky */
  function write(key) {
    const s = SIGNS[key], h = Math.min(H * 0.36, (W * 0.6) / s.aspect), w = h * s.aspect, x = (W - w) / 2, y = H * 0.24, points = s.points.map((p) => ({ x: x + p.x * w, y: y + p.y * h })), long = [0]; for (let i = 1; i < points.length; i++) long.push(long[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
    clear(); el.classList.add('busy'); echo.textContent = ''; const all = long.at(-1), t0 = performance.now(), me = ++drawn;
    const step = (t) => { if (drawn !== me) return; const at = calm ? all : Math.min(all, ((t - t0) / 1100) * all); way = points.filter((_, i) => long[i] <= at); const i = long.findIndex((l) => l > at); if (i > 0) { const k = (at - long[i - 1]) / (long[i] - long[i - 1]); way.push({ x: points[i - 1].x + (points[i].x - points[i - 1].x) * k, y: points[i - 1].y + (points[i].y - points[i - 1].y) * k }); } paint(); if (at < all) requestAnimationFrame(step); else { drawn = 0; happen(key); } };
    requestAnimationFrame(step);
  }
  const at = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; drawn = 0; clearTimeout(again); down = true; way = [at(e)]; try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ } clear(); });
  canvas.addEventListener('pointermove', (e) => { if (!down) return; for (const q of e.getCoalescedEvents?.() ?? [e]) way.push(at(q)); if (way.length > 4) { el.classList.add('busy'); echo.textContent = ''; } paint(); });
  const up = (e) => { if (!down) return; down = false; const found = e.type === 'pointerup' && way.length > 6 ? recognise(way) : null; if (way.length <= 6 || e.type !== 'pointerup') { fade(); clear(); return; } happen(found?.key); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  for (const b of plates) { b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => write(b.dataset.sign)); }
  new ResizeObserver(size).observe(canvas); size(); load();
}
