// The same creature without WebGL: pictures of the living one between good and evil (scripts/site/take.mjs). Same doors as soul.js.

export const COUNT = 17;

export async function reel(el, { base = '' } = {}) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'), upright = matchMedia('(max-aspect-ratio: 4/5)').matches ? 'tall-' : '', list = []; let want = 1, now = 1, on = false, raf = 0, last = 0, seen = null;
  const page = (i) => new Promise((done, fail) => { const im = new Image(); im.page = i; im.onload = () => { list.push(im); done(im); }; im.onerror = fail; im.src = `${base}${upright}${String(i).padStart(2, '0')}.webp`; });
  await page(COUNT - 1);
  // coarse first, then what lies between
  (async () => { const had = new Set([COUNT - 1]); for (const step of [8, 4, 2, 1]) for (let i = 0; i < COUNT; i += step) if (!had.has(i)) { had.add(i); await page(i).catch(() => {}); } })();
  function draw(dt) {
    now += (want - now) * (1 - Math.exp(-dt * 5)); const i = Math.round(now * (COUNT - 1)), best = list.reduce((a, b) => (Math.abs(b.page - i) < Math.abs(a.page - i) ? b : a));
    const w = el.clientWidth, h = el.clientHeight, d = Math.min(devicePixelRatio || 1, 1.5); if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); seen = null; }
    if (best !== seen) { const s = Math.max(canvas.width / best.width, canvas.height / best.height); g.drawImage(best, (canvas.width - best.width * s) / 2, 0, best.width * s, best.height * s); seen = best; }
  }
  const loop = (t) => { raf = requestAnimationFrame(loop); draw(Math.min(0.05, (t - (last || t)) / 1000)); last = t; };
  draw(0); el.querySelector('.soul-live').replaceChildren(canvas);
  return { set(v) { want = Math.min(1, Math.max(0, v)); }, look() {}, get soul() { return now; }, show(v) { if (v === on) return; on = v; cancelAnimationFrame(raf); last = 0; if (on) raf = requestAnimationFrame(loop); }, step: draw };
}
