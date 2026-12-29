// Facial acting: moods as mixtures of the measured movements (scripts/people/moves.mjs) and the small life in between. For everybody.
// The eyes lead the mouth, nothing is held long, blinks and glances never stop. Times in seconds.

const { exp, max, min, sin, PI } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x));

/** Upper face and lower face of each mood; look: tilt and nod of the head, lids: droop. */
export const MOODS = {
  calm: { smile: 0.24, frown: 0.4, lids: 0.1 }, smile: { smile: 0.9, tilt: 0.03 }, hearty: { grin: 0.95, smile: 0.05, tilt: 0.04, lids: 0.05 }, laugh: { grin: 0.85, ah: 0.6, up: 0.3, lids: 0.82, tilt: 0.08, nod: -0.12 },
  listen: { smile: 0.4, up: 0.35, tilt: 0.13 }, delight: { grin: 0.45, ah: 0.75, up: 0.95, nod: -0.05 }, worry: { worry: 1, nod: 0.03, tilt: -0.03 }, afraid: { worry: 0.8, ah: 0.22, up: 0.7 }, whistle: { oh: 0.8, up: 0.55, tilt: 0.05, nod: -0.05 }, yawn: { ah: 0.9, worry: 0.45, lids: 0.95 }, work: { frown: 0.5, smile: 0.2, nod: 0.05 }, content: { smile: 0.45, lids: 1 },
  cold: { smile: 0.34, sly: 0.3, frown: 0.2, lids: 0.3, nod: -0.08, tilt: 0.03 }, half: { sly: 1, lids: 0.3, tilt: 0.09, nod: -0.04 }, smirk: { smile: 0.55, sly: 0.5, up: 0.2, lids: 0.36, nod: -0.1, tilt: 0.08 }, stern: { frown: 1, lids: 0.12, nod: 0.12 },
  // the two advisors, after their painted portraits (public/textures/advisors)
  sweet: { smile: 0.62, up: 0.25, tilt: 0.03 }, beam: { grin: 0.55, smile: 0.55, ah: 0.5, up: 0.5, lids: 0.3, nod: -0.1, tilt: 0.05 }, object: { frown: 1.6, up: -0.7, sly: 0.55, smile: -0.45, lids: 0.2, nod: 0.05 }, bristle: { frown: 1.5, up: -0.55, sly: 1.1, smile: -0.4, oh: 0.12, lids: 0.24, nod: 0.06 }, fret: { worry: 1.15, up: 0.6, ah: 0.3, oh: 0.35, smile: -0.4, nod: -0.04 }, wry: { smile: 0.5, sly: 1, frown: 0.3, lids: 0.3 }, glee: { grin: 1, smile: 0.35, ah: 0.18, sly: 0.35, lids: 0.45, up: 0.3, nod: -0.12, tilt: 0.03 }
};
/** What lies under every expression of the people of an evil god: lids a good quarter down, one brow raised, half a smile, chin up. Children are cheeky, not haughty. `coldRest` in the look of a person changes single amounts. */
export const COLD_REST = { sly: 1, frown: 0.3, smile: -0.2, lids: 0.27, nod: -0.09, tilt: 0.06 }, CHEEKY = { sly: 0.62, frown: 0.1, smile: 0, lids: 0.17, nod: -0.03, tilt: 0.09 };
/** Lays it under a face. @param {Record<string, number>} f movements as in MOODS @param {number} cold 0..1 @param {typeof COLD_REST} [rest] */
export function underlay(f, cold, rest = COLD_REST) {
  if (cold <= 0) return f; const v = (k) => f[k] ?? 0, k = cold * (1 - 0.8 * clamp(max(v('grin'), v('worry'), v('ah')))); // strong feelings push it aside
  return { ...f, sly: max(v('sly'), rest.sly * k), frown: max(v('frown'), rest.frown * k), smile: v('smile') + rest.smile * k, lids: max(v('lids'), rest.lids * cold), nod: v('nod') + rest.nod * cold, tilt: v('tilt') + rest.tilt * k };
}
const KEYS = ['smile', 'grin', 'ah', 'oh', 'up', 'worry', 'frown', 'sly', 'lids', 'tilt', 'nod'], EYES = new Set(['up', 'worry', 'frown', 'lids']), FULL = ['grin', 'smile'];
const chance = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Lid movement at a time: 0 open .. 1 shut. One blink of 120 to 180 ms in every window of 4 s, sometimes a double one. */
export function blink(t, seed) {
  const n = Math.floor(t / 4), at = n * 4 + 0.2 + 2.6 * chance(n + seed * 9.1), long = 0.12 + 0.06 * chance(n * 3 + seed), one = (a) => { const x = (t - a) / long; return x < 0 || x > 1 ? 0 : x < 0.4 ? sin(x / 0.4 * PI / 2) : sin((1 - x) / 0.6 * PI / 2); };
  return max(one(at), chance(n * 7 + seed) > 0.82 ? one(at + 0.26) : 0);
}
/** Tiny leaps of the gaze: [aside, up] in radians. */
export function dart(t, seed) { const p = 0.7 + 0.5 * chance(seed * 3.3), n = Math.floor(t / p + chance(Math.floor(t / p) + seed) * 0.4); return [(chance(n * 5 + seed) - 0.5) * 0.045, (chance(n * 11 + seed) - 0.5) * 0.026]; }
/** Opening of the lips while speaking: [ah, oh], syllables of uneven length with short rests. */
export function speech(t, seed) { const p = 0.17, n = Math.floor(t / p), f = t / p - n, k = f * f * (3 - 2 * f), v = (i, q) => (chance(Math.floor(i / 9) + seed) > 0.75 && i % 9 > 5 ? 0 : chance(i * 3 + q + seed)), a = v(n, 1) + (v(n + 1, 1) - v(n, 1)) * k, o = v(n, 2) + (v(n + 1, 2) - v(n, 2)) * k; return [0.55 * a * a, 0.6 * max(0, o - 0.45)]; }

/** @param {number} seed @returns what the face does, called once per picture with a mood; the state eases from one to the next */
export function actor(seed) {
  const now = Object.fromEntries(KEYS.map((k) => [k, 0])), slow = { ...now }; let last = null, mood = null, since = 0;
  // a jump in time (or none at all) shows the mood at once; hold: a full smile stays
  return (t, name = 'calm', { talk = 0, strength = 1, hold = false } = {}) => {
    const dt = last === null || t <= last || t - last > 0.5 ? null : t - last; last = t; if (name !== mood) { mood = name; since = t; }
    const held = t - since, tire = hold ? 1 : 1 - 0.62 * clamp((held - 1.7) / 1.2), goal = MOODS[name] ?? MOODS.calm, wave = (k, f) => 0.03 * sin(t * f + seed * 5 + k);
    KEYS.forEach((k, i) => {
      let g = (goal[k] ?? 0) * strength; if (FULL.includes(k) && g > 0.5) g = max(min(g, 0.34), g * tire); if (EYES.has(k)) g += wave(i, 0.7 + i * 0.13) * 0.6; else if (k === 'smile') g += wave(i, 0.5);
      if (dt === null) { now[k] = slow[k] = g; return; }
      const lead = EYES.has(k); if (!lead) { slow[k] += (g - slow[k]) * (1 - exp(-dt / 0.08)); g = slow[k]; } now[k] += (g - now[k]) * (1 - exp(-dt / (k === 'tilt' || k === 'nod' ? 0.28 : 0.11))); // the mouth hangs about 80 ms behind the eyes
    });
    const [ah, oh] = talk ? speech(t, seed) : [0, 0], out = { ...now, ah: min(1, now.ah + ah * talk), oh: now.oh + oh * talk, blink: blink(t, seed), dart: dart(t, seed) };
    return out;
  };
}
