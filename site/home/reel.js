// The same take without WebGL: the pictures of the living creature (scripts/site/take.mjs), turned by the scroll like the pages of a flip book. Same doors as soul.js.
import { FREE, take } from './take.js';

export const COUNT = 72;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** The giant between wicked and good is a part of the take, so deeds move along it */
const BAD = 0.72;

export async function reel(el, { still = false, at = 0, base = '', nature = () => {} } = {}) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'), upright = matchMedia('(max-aspect-ratio: 4/5)').matches ? 'tall-' : '', pages = []; let want = at, now = at, soul = 1, own = false, on = false, raf = 0, last = 0, seen = null;
  const list = [], page = (i) => (pages[i] ??= new Promise((done, fail) => { const im = new Image(); im.page = i; im.onload = () => { list.push(im); done(im); }; im.onerror = fail; im.src = `${base}${upright}${String(i).padStart(2, '0')}.webp`; }));
  await page(Math.round(at * (COUNT - 1)));
  // coarse first, then what lies between
  (async () => { for (const step of [8, 4, 2, 1]) for (let i = 0; i < COUNT; i += step) await page(i).catch(() => {}); })();
  function draw(dt) {
    const goal = own && want > FREE ? BAD + (1 - BAD) * soul : want; if (want < FREE) { own = false; soul = 1; } now += (goal - now) * (still ? 1 : 1 - Math.exp(-dt * (own ? 2.2 : 7)));
    const i = Math.round(clamp(now) * (COUNT - 1)); let best = null; for (const im of list) if (!best || Math.abs(im.page - i) < Math.abs(best.page - i)) best = im;
    const w = el.clientWidth, h = el.clientHeight, d = Math.min(devicePixelRatio || 1, 1.5); if (canvas.width !== Math.round(w * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); seen = null; }
    if (best && best !== seen) { const s = Math.max(canvas.width / best.width, canvas.height / best.height); g.drawImage(best, (canvas.width - best.width * s) / 2, (canvas.height - best.height * s) / 2, best.width * s, best.height * s); seen = best; nature(take(best.page / (COUNT - 1)).soul); }
  }
  const loop = (t) => { raf = requestAnimationFrame(loop); draw(Math.min(0.05, (t - (last || t)) / 1000)); last = t; };
  draw(0); el.querySelector('.soul-live').replaceChildren(canvas);
  return {
    to(k) { want = clamp(k); if (still) draw(1); }, deed(way) { own = true; soul += ((way > 0 ? 1 : 0) - soul) * Math.abs(way); if (still) draw(1); }, act() {}, pet() {}, look() {},
    show(v) { if (v === on) return; on = v; cancelAnimationFrame(raf); last = 0; if (on && !still) raf = requestAnimationFrame(loop); }, step(dt) { draw(dt); }, get soul() { return soul; }, get height() { return 0; }, get now() { return { at: now, ...take(now) }; },
  };
}
