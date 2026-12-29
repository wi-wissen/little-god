// The key visual of start screen and website: two paintings of one place, good and evil, parted by the line.
//   markup({ base }) → HTML of the still picture, complete without JavaScript · enliven(root, …) → line, depth, life. No framework, no Three.js.

import { TINY } from './tiny.js';

export const WIDTHS = { wide: [1280, 1920, 2560, 3840], tall: [540, 820, 1080] }, TALL = '(max-aspect-ratio: 4/5)', RATIO = { wide: 3840 / 2160, tall: 1440 / 3120 }, STORED = 'seam';
/** Which part stays when the window has another shape: shares of the painting, as object-position */
export const HOLD = { wide: [0.5, 0.6], tall: [0.5, 0.5] };
const set = (base, side, form) => WIDTHS[form].map((w) => `${base}brand/key/${side}-${form}-${w}.avif ${w}w`).join(', ');
/** A phone held across is small and sharp: there 60 % of its pixels are enough, and it loads less */
export const picture = (base, side) => `<picture><source media="${TALL}" type="image/avif" srcset="${set(base, side, 'tall')}" sizes="max(100vw, 47vh)"><source media="${TALL}" type="image/webp" srcset="${base}brand/key/${side}-tall-820.webp"><source type="image/avif" srcset="${set(base, side, 'wide')}" sizes="(max-height: 500px) max(60vw, 107vh), max(100vw, 178vh)"><img src="${base}brand/key/${side}-wide-1920.webp" alt="" decoding="async"${side === 'good' ? ' fetchpriority="high"' : ''}></picture>`;

/** What goes into the element with class "key" */
export const markup = ({ base }) => ['good', 'evil'].map((side) => `<div class="key-side key-${side}"><div class="key-in" style="--tiny:url(${TINY[`${side}-wide`]});--tiny-tall:url(${TINY[`${side}-tall`]})">${picture(base, side)}</div></div>`).join('') + '<div class="key-line"></div>';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const remembered = () => { try { const v = Number(sessionStorage.getItem(STORED) ?? 'none'); return Number.isFinite(v) ? clamp(v, 0.08, 0.92) : 0.5; } catch { return 0.5; } };

/**
 * @param {HTMLElement} root element with class "key" and the markup in it
 * @param {{ base?: string, seam?: number, still?: boolean, force?: boolean, area?: HTMLElement, onmove?: (seam: number) => void }} [o]
 *   still: no movement at all; force: also with slow WebGL; area: where the pointer leads the line (the picture itself when missing)
 */
export function enliven(root, { base = './', seam = remembered(), still = false, force = false, area = root, onmove } = {}) {
  const [good, evil] = root.querySelectorAll('img'), tall = matchMedia(TALL);
  /** Points of the living picture: as many as the window really has, up to the size of the painting. A machine that cannot keep up gets fewer */
  const FINE = 3840, COARSE = 1920, SLOW_MS = 60, LOOK = 24; let most = FINE, slow = 0, count = 0;
  let now = seam, goal = seam, speed = 5, raf = 0, last = 0, time = 0, live = null, gone = false, turn = 0, draw = null, fly = null, held = false, done = null;
  const look = [0, 0], eye = [0, 0];
  const put = (v) => { root.style.setProperty('--seam', v.toFixed(5)); };
  const canvas = document.createElement('canvas'), sky = document.createElement('canvas'), pen = sky.getContext('2d');
  canvas.className = 'key-live'; sky.className = 'key-air'; let edges = null;

  function fit() {
    const { clientWidth: w, clientHeight: h } = root, k = Math.min(devicePixelRatio || 1, most / Math.max(1, w, h));
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); sky.width = w; sky.height = h;
  }
  /** The seen part of the painting, as object-fit: cover does it */
  function rect() {
    const { clientWidth: w, clientHeight: h } = root, form = tall.matches ? 'tall' : 'wide', k = w / Math.max(1, h) / RATIO[form], [x, y] = HOLD[form], a = k > 1 ? 1 : k, b = k > 1 ? 1 / k : 1;
    return [(1 - a) * x, (1 - b) * y, a, b];
  }
  function frame(at) {
    raf = requestAnimationFrame(frame);
    if (at - last < 30) return; // 30 pictures a second are enough for a slow evening
    const dt = Math.min(0.1, (at - last) / 1000); if (draw && most === FINE) { slow += Math.min(200, at - last); if (++count === LOOK) { if (slow / LOOK > SLOW_MS) { most = COARSE; fit(); } slow = count = 0; } } last = at; time += dt;
    const ease = 1 - Math.exp(-dt * speed); now += (goal - now) * ease; for (const i of [0, 1]) look[i] += (eye[i] - look[i]) * (1 - Math.exp(-dt * 2.5));
    if (done && Math.abs(goal - now) < 0.012) { const f = done; done = null; f(); }
    const shown = now + Math.sin(time * 0.55) * 0.004;
    put(shown);
    const w = root.clientWidth, h = root.clientHeight;
    draw?.({ rect: rect(), w, h, look, seam: shown, time });
    if (fly && edges) fly(pen, w, h, time, dt, (y) => shown + (edges[Math.round(clamp(y) * (edges.length - 1))] * h) / w);
  }
  const start = () => { if (!raf && !still && !gone && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }, stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const watch = () => (document.hidden ? stop() : start());
  const go = (v, fast) => { goal = clamp(v); speed = fast ? 12 : 3.2; if (still) { now = goal; put(now); } onmove?.(goal); try { sessionStorage.setItem(STORED, goal.toFixed(3)); } catch { /* private mode */ } };
  function move(e) {
    if (e.pointerType === 'mouse' && !e.movementX && !e.movementY) return; // the page has moved, not the hand
    const b = root.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    eye[0] = x * 2 - 1; eye[1] = y * 2 - 1;
    // Buttons and windows are not the picture: over them the line rests
    if (/** @type {HTMLElement} */ (e.target).closest?.('button, a, input, select, dialog, form, [data-rest]')) { if (!held) return; }
    if (e.pointerType === 'mouse' ? !still || held : held) go(clamp(x, 0.06, 0.94), held);
  }
  const press = (e) => { if (/** @type {HTMLElement} */ (e.target).closest?.('button, a, input, select, dialog, form, [data-rest]')) return; held = true; move(e); }, free = () => { held = false; };
  /** Nobody leads it: back to the middle, where both sides tell their story */
  const rest = (e) => { if (e.pointerType === 'mouse') { eye[0] = eye[1] = 0; go(0.5); } };

  async function wake() {
    const mine = ++turn, form = tall.matches ? 'tall' : 'wide';
    try {
      if (!live) { const [{ alive }, { air }, { wave }] = await Promise.all([import('./alive.js'), import('./air.js'), import('./line.js')]); if (gone) return; edges = wave(60); live = alive(canvas, force); fly = air(root.clientWidth < 700); root.append(sky); }
      if (!live) return;
      await live.load(good, evil, `${base}brand/key/map-${form}.webp`);
      if (gone || mine !== turn) return;
      draw = live.draw; if (!canvas.isConnected) { fit(); root.insertBefore(canvas, sky); requestAnimationFrame(() => root.classList.add('is-live')); }
    } catch { draw = null; canvas.remove(); root.classList.remove('is-live'); }
  }
  const sized = new ResizeObserver(fit), other = () => { if (!live) return; root.classList.remove('is-live'); draw = null; canvas.remove(); /* the other pictures have to come first */ setTimeout(wake, 60); };
  sized.observe(root); put(now); fit();
  area.addEventListener('pointermove', move); area.addEventListener('pointerdown', press); area.addEventListener('pointerleave', rest); addEventListener('pointerup', free); addEventListener('pointercancel', free);
  if (!still) { document.addEventListener('visibilitychange', watch); tall.addEventListener('change', other); start(); (globalThis.requestIdleCallback ?? setTimeout)(wake); }
  return {
    get seam() { return goal; }, set seam(v) { go(v); },
    /** The line stands there at once, for a page that moves it by itself */
    pull(v) { go(v, true); now = goal; put(now); },
    /** The line runs over the whole picture. @returns {Promise<void>} when it is there */
    sweep(to) { goal = to; speed = 6; if (still) { now = to; put(to); return Promise.resolve(); } return new Promise((r) => { done = r; setTimeout(r, 900); }); },
    dispose() { gone = true; stop(); sized.disconnect(); live?.dispose(); canvas.remove(); sky.remove(); root.classList.remove('is-live'); area.removeEventListener('pointermove', move); area.removeEventListener('pointerdown', press); area.removeEventListener('pointerleave', rest); removeEventListener('pointerup', free); removeEventListener('pointercancel', free); document.removeEventListener('visibilitychange', watch); tall.removeEventListener('change', other); },
  };
}
