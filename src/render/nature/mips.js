// Smaller sizes of a page of cut-out plants. The usual ones make leaves thinner and thinner, because fine things average below the limit of the
// alpha test: far crowns fray and vanish. Here every cell gets, at every size, a share of visible area measured against the full picture.
// Plain arrays, no Three.js: colours of the gaps come from their surroundings, so that no edge turns dark.

/** Limit of alpha as a byte from which on a texel can be seen: alphaTest of the leaves */
export const CUT = Math.round(0.42 * 255);
/** No cell gets smaller than this (texels): below, neighbours would run into each other */
const LEAST = 4, GAIN = [0.6, 4];
/** Far away a cell shows more than it does close by, or a crown of few leaves is lost against the sky: factor for the share, by level 1 … */
export const closer = (level) => Math.min(1.8, 1 + 0.2 * level);

/** Half the size; colour weighted by alpha, averaged as light and not as bytes. @param {{ data: Uint8ClampedArray, width: number, height: number }} from */
export function halve({ data, width, height }) {
  const w = width >> 1, h = height >> 1, out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0, o = 0; y < h; y++) for (let x = 0, i = y * 2 * width * 4; x < w; x++, i += 8, o += 4) {
    const j = i + width * 4, a = data[i + 3], b = data[i + 7], c = data[j + 3], d = data[j + 7], sum = a + b + c + d;
    if (!sum) continue;
    for (let k = 0; k < 3; k++) out[o + k] = Math.sqrt((data[i + k] ** 2 * a + data[i + 4 + k] ** 2 * b + data[j + k] ** 2 * c + data[j + 4 + k] ** 2 * d) / sum);
    out[o + 3] = sum / 4;
  }
  return { data: out, width: w, height: h };
}

/** How many texels of a part have each alpha. part: x, y, width, height as shares of the page */
function count({ data, width, height }, [x, y, w, h]) {
  const n = new Uint32Array(256), x0 = Math.round(x * width), x1 = Math.round((x + w) * width), y1 = Math.round((y + h) * height);
  for (let j = Math.round(y * height); j < y1; j++) for (let i = (j * width + x0) * 4 + 3, to = (j * width + x1) * 4; i < to; i += 4) n[data[i]]++;
  return n;
}
const total = (n) => n.reduce((a, b) => a + b, 0);
/** Share of a part that can be seen. */
export function coverage(level, part, cut = CUT) { const n = count(level, part); let seen = 0; for (let a = cut; a < 256; a++) seen += n[a]; return seen / Math.max(1, total(n)); }

/** Factor for alpha with which the share `want` of a part can be seen. */
export function gainFor(level, part, want, cut = CUT) {
  const n = count(level, part), all = total(n), goal = want * all;
  let seen = 0, a = 255;
  for (let i = cut; i < 256; i++) seen += n[i];
  if (goal < 1 || Math.abs(seen - goal) < all * 0.005) return 1;
  // The alpha from which on so many texels lie
  for (seen = n[a]; a > 1 && seen < goal; ) seen += n[--a];
  return Math.min(GAIN[1], Math.max(GAIN[0], cut / a));
}

function strengthen({ data, width, height }, [x, y, w, h], gain) {
  const x0 = Math.round(x * width), x1 = Math.round((x + w) * width), y1 = Math.round((y + h) * height);
  for (let j = Math.round(y * height); j < y1; j++) for (let i = (j * width + x0) * 4 + 3, to = (j * width + x1) * 4; i < to; i += 4) data[i] = Math.round(data[i] * gain);
}

/** Colour under the gaps from the next smaller size, whose own gaps are filled already. */
export function fillGaps(level, small) {
  const { data, width, height } = level, FULL = 96;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const o = (y * width + x) * 4, a = data[o + 3];
    if (a >= FULL) continue;
    const s = (Math.min(small.height - 1, y >> 1) * small.width + Math.min(small.width - 1, x >> 1)) * 4, k = a / FULL;
    for (let c = 0; c < 3; c++) data[o + c] = data[o + c] * k + small.data[s + c] * (1 - k);
  }
}

/**
 * All smaller sizes of a page, largest first, without the page itself.
 * @param {{ data: Uint8ClampedArray, width: number, height: number }} page @param {number[][]} parts cells, see count() @param {number} [cut]
 */
export function plantMips(page, parts, cut = CUT) {
  const want = parts.map((p) => coverage(page, p, cut)), out = [], size = Math.min(...parts.map(([, , w, h]) => Math.min(w * page.width, h * page.height)));
  for (let level = page, n = size / 2; n >= LEAST; n /= 2) out.push((level = halve(level)));
  // Only now: the smaller sizes come from the true alpha
  out.forEach((level, n) => parts.forEach((p, i) => { const g = gainFor(level, p, Math.min(1, want[i] * closer(n + 1)), cut); if (Math.abs(g - 1) > 0.01) strengthen(level, p, g); }));
  for (let i = out.length - 2; i >= 0; i--) fillGaps(out[i], out[i + 1]);
  return out;
}
