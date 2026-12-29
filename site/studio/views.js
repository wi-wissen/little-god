// Views that every land has, for the free places in the special issue: they tell nothing of the story and find their spot by themselves.
// The same tools as the moments of the lands: stage.js.

import { sizeOf } from '/src/game/pick.js';

const TURN = Math.PI * 2;

/** Rings of places around another, near ones first: [x, z][] */
const around = ([x, z], from, to, step = 4) => { const out = []; for (let r = from; r <= to; r += step) for (let i = 0; i < 16; i++) { const a = (i / 16) * TURN; out.push([x + Math.sin(a) * r, z + Math.cos(a) * r]); } return out; };
/** Nothing built, no water and hardly a slope that far around a place */
function level(k, [x, z], r, steep) {
  if (x < 30 || z < 30 || x > 482 || z > 482) return false;
  for (const b of k.sim.all('building')) if (Math.hypot(b.x / 1000 - x, b.z / 1000 - z) < r + Math.max(b.w ?? 0, b.d ?? 0) / 2000) return false;
  const all = [[x, z], ...around([x, z], r / 2, r, r / 2)].map(([a, b]) => k.high(a, b)); return Math.min(...all) > 0.6 && Math.max(...all) - Math.min(...all) < steep;
}
const home = (k) => [k.town.x / 1000, k.town.z / 1000];
/** Which way the next water lies from a place, and how far: [turn, metres] */
function sea(k, [x, z]) {
  let best = [0, 1e9]; for (let i = 0; i < 24; i++) { const a = (i / 24) * TURN; for (let r = 4; r < best[1] && r < 260; r += 4) if (k.high(x + Math.sin(a) * r, z + Math.cos(a) * r) < 0) { best = [a, r]; break; } } return best;
}
/** Camera of a view that looks from a place in a direction: metres back, up and to the side */
const look = (a, back, up, side) => [-Math.sin(a) * back + Math.cos(a) * side, up, -Math.cos(a) * back - Math.sin(a) * side];

/** How much farther the camera goes for a grown animal, so that all of it is in the picture */
const far = (k, metres) => Math.max(1, sizeOf(k.creature).h / metres);
/** Does nothing built stand where the camera is? */
const free = (k, x, z) => [...k.sim.all('building')].every((b) => Math.hypot(b.x / 1000 - x, b.z / 1000 - z) > Math.max(b.w ?? 0, b.d ?? 0) / 1400 + 3);

export const VIEWS = {
  /** The own town when the lamps are lit */
  evening(k) { return { at: home(k), from: [-20, 8.5, 27], to: [2, 2.4, -5], fov: 42 }; },
  /** The own town from the other side, soon after sunrise */
  morning(k) { return { at: home(k), from: [24, 7.5, -24], to: [-3, 2, 3], fov: 42 }; },
  /** The own town from high above */
  above(k) { return { at: home(k), from: [-34, 46, 62], to: [4, 0, -8], fov: 44 }; },
  /** From the own town over the roofs to the north */
  north(k) { return { at: home(k), from: [16, 15, 34], to: [-6, 3, -40], fov: 46 }; },
  /** The largest town that belongs to somebody else */
  neighbour(k) {
    const size = (t) => k.sim.list('building').filter((b) => b.town === t.id).length, t = [...k.sim.all('town')].filter((o) => o.god !== 0).sort((a, b) => size(b) - size(a))[0];
    return { at: [t.x / 1000, t.z / 1000], from: [-38, 24, 48], to: [2, 3, -4], fov: 42 };
  },
  /** Wild animals of the land close by */
  flock(k) {
    const all = [...k.sim.all('animal')], far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) / 1000, spot = (e) => [e.x / 1000, e.z / 1000], near = (e) => all.filter((o) => far(e, o) < 9).length;
    const e = all.filter((o) => level(k, spot(o), 6, 2.6)).sort((a, b) => near(b) - near(a))[0] ?? all[0], at = spot(e); k.fell(at, 10); k.clear(at, 12);
    all.sort((a, b) => far(e, a) - far(e, b)).slice(1, 7).forEach((o, i) => { const a = i * 1.05 + 0.4, r = 2.4 + (i % 3) * 1.1; k.put(o, [at[0] + Math.sin(a) * r, at[1] + Math.cos(a) * r], [at[0] + Math.sin(a + 1.4) * 9, at[1] + Math.cos(a + 1.4) * 9], { act: 'graze', anim: i % 2 ? 'eat' : 'stand' }); });
    return { at, from: [-3.6, 2, 7.8], to: [0.2, 0.45, 0], fov: 41, wait: 1 };
  },
  /** The creature sits on a free place near the town, and everybody comes to look */
  round(k) {
    const f = far(k, 4.1), at = around(home(k), 16, 120).find((p) => level(k, p, 10, 2.4) && free(k, p[0] - 2.8 * f, p[1] + 10.8 * f)) ?? home(k); k.fell(at, 17, ['tree', 'rock']); k.clear(at, 14); k.lion(at, [at[0] + 1.2, at[1] + 6], 'sit');
    for (let i = 0; i < 9; i++) { const a = 1.1 + (i / 8) * 4.1, r = 4.8 + (i % 3) * 0.9, p = k.next(); if (p) k.put(p, [at[0] + Math.sin(a) * r, at[1] + Math.cos(a) * r], at, i % 3 === 1 ? { act: 'chat', step: 1 } : { act: 'wait', anim: i % 4 === 2 ? 'wave' : 'stand' }); }
    return { at, from: [-2.8 * f, 2.3 * f, 10.8 * f], to: [0.1, 1.7 * f, 0], fov: 40, wait: 2 };
  },
  /** The creature on the highest place where it can stand, the land below */
  summit(k) {
    let at = home(k), top = -1; for (let x = 60; x <= 452; x += 6) for (let z = 60; z <= 452; z += 6) { const y = k.high(x, z); if (y > top && level(k, [x, z], 4, 3.2)) { top = y; at = [x, z]; } }
    const h = home(k), a = Math.atan2(h[0] - at[0], h[1] - at[1]); k.fell(at, 16); k.lion(at, [at[0] + Math.sin(a) * 9, at[1] + Math.cos(a) * 9], sizeOf(k.creature).h > 6 ? 'sit' : 'stand'); // grown up and standing it is too tall for the picture
    const tall = sizeOf(k.creature).h > 5 ? 1 : 0, from = look(a, 11, 5.2, 4.6), to = look(a, -16, 0, -1);
    return { at, from, to: [to[0], Math.max(-6, k.high(...at) - k.high(at[0] + to[0], at[1] + to[2])) - 1.5 + 2.5 * tall, to[2]], fov: 46 + 9 * tall, wait: 1 };
  },
  /** The creature at the water */
  shore(k) {
    const at = around(home(k), 30, 190, 5).find((p) => k.high(...p) > 0.8 && k.high(...p) < 3.2 && level(k, p, 5, 3) && sea(k, p)[1] < 18) ?? home(k), [a] = sea(k, at); k.fell(at, 14);
    k.lion(at, [at[0] + Math.sin(a) * 9, at[1] + Math.cos(a) * 9], 'sit'); const f = far(k, 5.4); return { at, from: look(a, 9.5 * f, 3.4 * f, 5.4 * f), to: look(a, -7, 2 * f, -1.2), fov: 42, wait: 1 };
  },
};
