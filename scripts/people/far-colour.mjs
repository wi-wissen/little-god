// Colours of the finished people without a graphics card, for far.mjs: the same sums as in the materials (src/render/models/folk/scene/skin.js, dress.js), good and evil.
// Everything is linear light. Whoever changes a colour there changes it here too.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { abs, max, min } = Math, HERE = fileURLToPath(new URL('.', import.meta.url)), OUT = join(HERE, 'work/far'), SIZE = 1024;
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export const linear = (hex) => [1, 3, 5].map((i) => LIN[parseInt(hex.slice(i, i + 2), 16)]);
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), mul = (a, b) => a.map((x, i) => x * b[i]);

const all = new Map();
/** Decode what is not there yet. @param {string[]} names */
export function loadPictures(names) {
  const want = [...new Set(names)].filter((n) => !all.has(n)); if (!want.length) return; mkdirSync(OUT, { recursive: true });
  execFileSync('python3', ['-I', join(HERE, 'far-pictures.py'), String(SIZE), OUT, ...want]); for (const n of want) all.set(n, readFileSync(join(OUT, `${n}.rgba`)));
}
/** Leave the pictures of a person again */
export const forget = () => all.clear();
/** One place of a picture: [r, g, b, a]; colour pictures become linear. */
function look(name, u, v, colour = true) {
  const b = all.get(name), x = ((Math.floor(u * SIZE) % SIZE) + SIZE) % SIZE, y = ((Math.floor(v * SIZE) % SIZE) + SIZE) % SIZE, i = (y * SIZE + x) * 4;
  return colour ? [LIN[b[i]], LIN[b[i + 1]], LIN[b[i + 2]], b[i + 3] / 255] : [b[i] / 255, b[i + 1] / 255, b[i + 2] / 255, b[i + 3] / 255];
}
/** What the colours of a citizen (cast.js tint) take hold of */
export const DYE = { none: 0, hair: 1, skin: 2, wool: 3 };

const cool = (l = [0.8, 0.66, 0.62]) => l;
function skin(o, head, u, v) {
  const base = linear(o.base), t = look(head ? `skin_head_${o.painted}` : `skin_${o.skin}`, u, v).slice(0, 3), ma = head ? look(`mask_${o.painted}`, u, v, false) : [0, 0, 0]; let good;
  if (head) {
    good = mul(mul(t, [0.97, 0.99, 1.1]), mix([1, 1, 1], [0.84, 0.82, 0.9], ma[0]));
    if (o.skinTone || o.ground) good = mul(good, mix(o.skinTone ?? [1, 1, 1], o.ground ?? [1, 1, 1], max(ma[1], ma[2], smooth(0.19, 0.09, t[2] / max(t[0], 0.01)) * (v >= 0.775 ? 1 : 0))));
  } else good = base.map((x) => x * clamp(0.55 + 0.75 * dot(t, [0.3, 0.55, 0.15]), 0.6, 1.12));
  const l = [0.3, 0.5, 0.2], lu = dot(good, l), l0 = dot(base, l), red = good.map((x, i) => x / max(lu, 0.001) - base[i] / l0);
  let evil = mul([0.5, 0.345, 0.285], red.map((x, i) => (1 + x * [1.15, 1.1, 1][i]) * (lu / l0) ** 0.95));
  evil = mix(evil, [0.33, 0.115, 0.105].map((x) => x * (lu / 0.25) ** 0.8), ma[0]);
  evil = mix(evil, (o.keepHair ? [0.1, 0.045, 0.03] : [0.05, 0.034, 0.034]).map((x) => x * (0.5 + lu * 6)), ma[1]);
  evil = mix(evil, o.keepHair ? mul(good, cool(o.coldHair)) : mix([0.005, 0.004, 0.004], [0.2, 0.142, 0.128], (Math.sqrt(lu) * 1.5) ** 1.3).map((x) => x * 0.6), ma[2]);
  if (o.tone) good = mul(good, o.tone);
  return { good, evil: mix(mul(good, [0.93, 0.9, 0.93]), evil, o.pale ?? 1), dye: DYE.skin, alpha: 1 };
}
function hair(o, kind, u, v, one = 1) {
  const t = look(`${kind ? 'loops' : 'hair'}_${o.painted}`, u, v), tone = o.hairTone ?? [1, 1, 1]; let c = t.slice(0, 3), alpha = t[3];
  if (kind === 'plait') { alpha = 1; c = o.under ? mix(o.under, c, o.strand ?? 0.6) : o.keepHair ? mul(c, tone) : mix([0.36, 0.1, 0.018], c, 0.6); c = c.map((x) => x * one * 0.85); } else c = mul(c, tone);
  const lum = dot(c, [0.4, 0.45, 0.15]), cold = o.keepHair ? mul(c, cool(o.coldHair)) : mix([0.005, 0.004, 0.004], [0.2, 0.142, 0.128], (lum * 1.5) ** 1.3);
  return { good: mul(c, [1, 1.04, 1.1]), evil: cold, dye: DYE.hair, alpha: alpha >= 0.4 ? 1 : 0 };
}
function cloth(o, u, v, tone) {
  const n = o.dress ?? o.painted, a = look(`dress_${n}`, u, v), b = look(`dress_${n}_cold`, u, v), plain = tone > 3.5 ? 1 : 0.958, skinned = abs(tone - 6) < 0.5;
  const grey = dot(b, [0.4, 0.45, 0.15]);
  return { good: a.slice(0, 3).map((x, i) => x * plain * [0.93, 0.96, 1][i]), evil: (skinned ? mix(b.slice(0, 3), [1.04 * grey, 0.98 * grey, grey], 0.5) : b.slice(0, 3)).map((x) => x * plain), dye: abs(tone - 1) < 0.5 ? DYE.wool : DYE.none, alpha: a[3] >= 0.5 ? 1 : 0, coldAlpha: b[3] >= 0.5 ? 1 : 0 };
}
/** at: from the middle of the ball, length 1 */
function eye(o, at) {
  const [warm, cold, size] = o.iris, r = at[2] > 0 ? Math.hypot(at[0], at[1]) / size : 3, k = r < 0.43 ? 0.03 : r < 0.98 ? 0.95 : 0, white = [0.6, 0.5, 0.42].map((x) => x * mix([1], [0.5], smooth(0.3, 0.85, abs(at[0])))[0]);
  return { good: k ? linear(warm).map((x) => x * k) : white, evil: k ? linear(cold).map((x) => x * k * 0.6) : white.map((x) => x * 0.88), dye: DYE.none, alpha: 1 };
}

/** Which pictures does the colour need? */
export const needed = (o) => [`skin_head_${o.painted}`, `mask_${o.painted}`, `skin_${o.skin}`, `hair_${o.painted}`, `loops_${o.painted}`, `dress_${o.dress ?? o.painted}`, `dress_${o.dress ?? o.painted}_cold`];
/**
 * Colour of a place on a part of a person.
 * @param {any} o look in the file @param {string} part name of the mesh @param {number} u @param {number} v @param {{ tone?: number, lock?: number, at?: number[] }} more
 * @returns {{ good: number[], evil: number[], dye: number, alpha: number, coldAlpha?: number }}
 */
export function colourOf(o, part, u, v, { tone = 0, lock = 1, at }) {
  if (part === 'eye') return eye(o, at);
  if (part === 'face') return skin(o, true, u, v);
  if (part === 'hands') return skin(o, false, u, v);
  if (part === 'braid') return hair(o, 'plait', u, v, lock);
  if (part === 'mane' || part === 'tress' || part === 'strands' || part === 'coldTress') return hair(o, '', u, v);
  return cloth(o, u, v, tone);
}
