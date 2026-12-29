// The key visual of the start screen: a cub sits by the sea in the evening and waits for its god. A picture out of the game (scripts/key/shoot.mjs).
//   markup({ base }) → HTML of the still picture, complete without JavaScript · enliven(root, …) → depth, waves, wind. No framework, no Three.js.

import { TINY } from './tiny.js';

export const WIDTHS = { wide: [1280, 1920, 2560, 3840], tall: [540, 820, 1080, 1440] }, TALL = '(max-aspect-ratio: 4/5)', RATIO = { wide: 3840 / 2160, tall: 1440 / 3120 };
/** Which part stays when the window has another shape: shares of the picture, as object-position in scene.css. The cub is never cut off */
export const HOLD = { wide: [0.45, 0.9], tall: [0.45, 0.55] };
const set = (base, form) => WIDTHS[form].map((w) => `${base}brand/key/shore-${form}-${w}.avif ${w}w`).join(', ');
/** A phone held across is small and sharp: there 60 % of its pixels are enough, and it loads less */
export const markup = ({ base }) => `<div class="key-in" style="--tiny:url(${TINY.wide});--tiny-tall:url(${TINY.tall})"><picture><source media="${TALL}" type="image/avif" srcset="${set(base, 'tall')}" sizes="max(100vw, 47vh)"><source media="${TALL}" type="image/webp" srcset="${base}brand/key/shore-tall-820.webp"><source type="image/avif" srcset="${set(base, 'wide')}" sizes="(max-height: 500px) max(60vw, 107vh), max(100vw, 178vh)"><img src="${base}brand/key/shore-wide-1920.webp" alt="" decoding="async" fetchpriority="high"></picture></div>`;

/**
 * @param {HTMLElement} root element with class "key" and the markup in it
 * @param {{ base?: string, still?: boolean, force?: boolean, area?: HTMLElement }} [o] still: no movement at all; force: also with slow WebGL; area: where the pointer is followed (the picture itself when missing)
 */
export function enliven(root, { base = './', still = false, force = false, area = root } = {}) {
  if (still) return { dispose() {} };
  const picture = root.querySelector('img'), tall = matchMedia(TALL);
  /** Points of the living picture: as many as the window really has, up to the size of the still one. A machine that cannot keep up gets fewer */
  const FINE = 3840, COARSE = 1920, SLOW_MS = 60, LOOK = 24; let most = FINE, slow = 0, count = 0;
  let raf = 0, last = 0, time = 0, live = null, gone = false, turn = 0, draw = null, fly = null;
  const look = [0, 0], eye = [0, 0];
  const canvas = document.createElement('canvas'), sky = document.createElement('canvas'), pen = sky.getContext('2d');
  canvas.className = 'key-live'; sky.className = 'key-air';

  function fit() {
    const { clientWidth: w, clientHeight: h } = root, k = Math.min(devicePixelRatio || 1, most / Math.max(1, w, h));
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); sky.width = w; sky.height = h;
  }
  /** The seen part of the picture, as object-fit: cover does it */
  function rect() {
    const { clientWidth: w, clientHeight: h } = root, form = tall.matches ? 'tall' : 'wide', k = w / Math.max(1, h) / RATIO[form], [x, y] = HOLD[form], a = k > 1 ? 1 : k, b = k > 1 ? 1 / k : 1;
    return [(1 - a) * x, (1 - b) * y, a, b];
  }
  function frame(at) {
    raf = requestAnimationFrame(frame);
    if (at - last < 30) return; // 30 pictures a second are enough for a slow evening
    const dt = Math.min(0.1, (at - last) / 1000); if (draw && most === FINE) { slow += Math.min(200, at - last); if (++count === LOOK) { if (slow / LOOK > SLOW_MS) { most = COARSE; fit(); } slow = count = 0; } } last = at; time += dt;
    for (const i of [0, 1]) look[i] += (eye[i] - look[i]) * (1 - Math.exp(-dt * 2.5));
    draw?.({ rect: rect(), look, time }); fly?.(pen, root.clientWidth, root.clientHeight, dt);
  }
  const start = () => { if (!raf && !gone && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }, stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const watch = () => (document.hidden ? stop() : start());
  const move = (e) => { if (e.pointerType !== 'mouse') return; const b = root.getBoundingClientRect(); eye[0] = ((e.clientX - b.left) / b.width) * 2 - 1; eye[1] = ((e.clientY - b.top) / b.height) * 2 - 1; }, rest = () => { eye[0] = eye[1] = 0; };

  async function wake() {
    const mine = ++turn, form = tall.matches ? 'tall' : 'wide';
    try {
      if (!live) { const [{ alive }, { air }] = await Promise.all([import('./alive.js'), import('./air.js')]); if (gone) return; live = alive(canvas, force); fly = air(root.clientWidth < 700); root.append(sky); }
      if (!live) return;
      await live.load(picture, `${base}brand/key/map-${form}.webp`);
      if (gone || mine !== turn) return;
      draw = live.draw; if (!canvas.isConnected) { fit(); root.insertBefore(canvas, sky); requestAnimationFrame(() => root.classList.add('is-live')); }
    } catch { draw = null; canvas.remove(); root.classList.remove('is-live'); }
  }
  const sized = new ResizeObserver(fit), other = () => { if (!live) return; root.classList.remove('is-live'); draw = null; canvas.remove(); /* the other picture has to come first */ setTimeout(wake, 60); };
  sized.observe(root); fit();
  area.addEventListener('pointermove', move); area.addEventListener('pointerleave', rest);
  document.addEventListener('visibilitychange', watch); tall.addEventListener('change', other); start(); (globalThis.requestIdleCallback ?? setTimeout)(wake);
  return { dispose() { gone = true; stop(); sized.disconnect(); live?.dispose(); canvas.remove(); sky.remove(); root.classList.remove('is-live'); area.removeEventListener('pointermove', move); area.removeEventListener('pointerleave', rest); document.removeEventListener('visibilitychange', watch); tall.removeEventListener('change', other); } };
}
