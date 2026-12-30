// Head and hands of the finest level, and the drawing of the living face. The head is one sculpted surface; eyes, lids,
// brows and lips are drawn on it in the fragment shader from the place on the head, sharp at any distance and free to
// move: blinking, looking, laughing, frowning.

const { exp, sin, cos, PI, min, max, abs, sign, sqrt } = Math, HEAD = { limb: 2 };
const lerp = (a, b, k) => a * (1 - k) + b * k, step = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// Outline of the skull: height, half width, half depth, centre
const RINGS = [[1.742, 0.0005, 0.0005, -0.004], [1.73, 0.037, 0.043, -0.004], [1.705, 0.062, 0.073, -0.004], [1.67, 0.077, 0.09, -0.002], [1.635, 0.081, 0.094, 0], [1.6, 0.0785, 0.09, 0.003], [1.568, 0.071, 0.081, 0.008], [1.54, 0.058, 0.066, 0.017], [1.518, 0.041, 0.047, 0.029], [1.503, 0.02, 0.026, 0.036], [1.496, 0.004, 0.006, 0.036]];
const ROWS = [1.742, 1.726, 1.7, 1.674, 1.655, 1.645, 1.638, 1.631, 1.623, 1.614, 1.606, 1.599, 1.5935, 1.588, 1.58, 1.572, 1.566, 1.5605, 1.555, 1.547, 1.536, 1.518, 1.497];
const bump = (x, y, x0, y0, sx, sy) => exp(-(((abs(x) - x0) / sx) ** 2) - ((y - y0) / sy) ** 2);

/** Point of the face for an angle (0 = front) and a height, on a head of normal size. */
export function facePoint(a, y) {
  let i = 0; while (i < RINGS.length - 2 && RINGS[i + 1][0] > y) i++;
  const t = (RINGS[i][0] - y) / (RINGS[i][0] - RINGS[i + 1][0]), r = [1, 2, 3].map((c) => { const p = (k) => RINGS[min(RINGS.length - 1, max(0, k))][c], b = p(i), d = p(i + 1), m1 = (d - p(i - 1)) / 2, m2 = (p(i + 2) - b) / 2, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * d + (t3 - t2) * m2; });
  let x = sin(a) * r[0], z = cos(a) * r[1] + r[2];
  if (cos(a) > 0) {
    const nose = step(1.652, 1.597, y) ** 1.25 * step(1.584, 1.5925, y), width = 0.0062 + 0.0045 * step(1.64, 1.595, y);
    z += (0.0245 * nose + 0.0025 * step(1.665, 1.65, y) * step(1.585, 1.6, y)) * exp(-((x / width) ** 2));
    z += -0.0065 * bump(x, y, 0.032, 1.633, 0.017, 0.0115) + 0.0052 * bump(x, y, 0.0335, 1.6325, 0.0125, 0.0085) + 0.0042 * bump(x, y, 0.028, 1.6555, 0.024, 0.0075);
    z += 0.0065 * bump(x, y, 0.0105, 1.5945, 0.0052, 0.0052) - 0.0016 * bump(x, y, 0, 1.579, 0.0035, 0.006);
    z += 0.0045 * bump(x, y, 0, 1.563, 0.024, 0.015) + 0.0028 * bump(x, y, 0.004, 1.5665, 0.012, 0.0036) + 0.0034 * bump(x, y, 0, 1.5553, 0.0125, 0.0038) - 0.0032 * bump(x, y, 0, 1.546, 0.015, 0.0042);
    z += 0.0062 * bump(x, y, 0, 1.525, 0.015, 0.0105) + 0.0038 * bump(x, y, 0.043, 1.602, 0.017, 0.013);
  }
  return [x, y, z];
}

/** @param {any} k FineSculpt @param {{ P: (x: number, y: number, z: number) => number[], ears: boolean, round?: boolean }} o P places a point of a normal head */
export function fineHead(k, { P, ears, round }) {
  // Close columns around nose and eyes, wide ones at the back
  const half = 10, verts = [], tris = [], cols = half * 2, across = Array.from({ length: cols + 1 }, (_, i) => { const s = (i - half) / half; return sign(s) * (abs(s) * 0.42 + abs(s) ** 3.2 * (PI - 0.42)); });
  for (const y of ROWS) for (const a of across) { const p = facePoint(a, y), b = round ? 1 + 0.1 * step(1.72, 1.6, y) * step(1.49, 1.53, y) : 1, v = P(p[0] * b, p[1], p[2] * (p[2] < 0 ? b : 1)); verts.push({ v, paint: 'skin', f: [1, ...p] }); }
  for (let j = 0; j < ROWS.length - 1; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; tris.push(a, b, a + 1, a + 1, b, b + 1); }
  k.shape(verts, tris, HEAD);
  if (ears) for (const s of [1, -1]) {
    // A shell with a rolled rim: rows from the head outwards
    const E = [], T = [], n = 7;
    [[0.35, 0, 0], [1, 0.013, -0.002], [0.98, 0.021, 0.001], [0.7, 0.0155, 0.003], [0.12, 0.0125, 0.006]].forEach(([r, out, fwd]) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, up = cos(a), back = sin(a); E.push({ v: P(s * (0.0795 + out * (0.55 + 0.45 * max(0, back + 0.3))), 1.614 + up * 0.0265 * r * (up < 0 ? 0.95 : 1) - 0.002, -0.006 - back * 0.016 * r + fwd + up * 0.002), paint: 'skin', f: [8, 0, 0, 0] }); } });
    for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); if (s > 0) T.push(a, a + n, b, b, a + n, b + n); else T.push(a, b, a + n, b, b + n, a + n); }
    k.shape(E, T, HEAD);
  }
}

/** Hand that closes around a handle lying along z; the shader opens it where it is free. */
export function fineHand(k, s, still, slim = 1) {
  const o = { limb: s > 0 ? 3 : 4 }, X = (x) => s * (0.186 + x), Y = 0.8;
  k.tube([[0.868, 0.021 * slim, 0.024 * slim, X(0.002)], [0.846, 0.019 * slim, 0.026 * slim, X(0.007)], [0.822, 0.0165 * slim, 0.034 * slim, X(0.014), 0.002], [0.802, 0.0125 * slim, 0.037 * slim, X(0.018), 0.001], [0.793, 0.005, 0.03 * slim, X(0.019)]], 'skin', o, { n: 5, by: 1, round: 10, cap: true });
  for (let i = 0; i < 4; i++) {
    const z = (0.0285 - i * 0.0185) * slim, long = [0.94, 1.06, 1, 0.8][i], r = 0.0085 * slim * [1, 1.03, 1, 0.88][i], curled = [], open = [], radii = [];
    for (let j = 0; j < 5; j++) { const t = j / 4, a = 0.35 - t * 3.5 * long; curled.push([X(cos(a) * 0.0215), Y - 0.001 + sin(a) * 0.0215, z]); open.push([X(0.019 - 0.016 * t * t), 0.8 - 0.074 * t * long, z * (1 + 0.3 * t)]); radii.push(r * [1, 1.03, 0.94, 0.86, 0.5][j]); }
    k.rope(curled, radii, 'skin', o, { open: still ? null : open, n: 4, kind: 8 });
  }
  const thumb = [[0.014, 0.84, 0.02], [0.008, 0.829, 0.036], [-0.006, 0.822, 0.041], [-0.018, 0.812, 0.036], [-0.022, 0.802, 0.03]].map(([x, y, z]) => [X(x), y, z * slim]), away = [[0.014, 0.84, 0.02], [0.009, 0.826, 0.038], [0.004, 0.808, 0.05], [0, 0.792, 0.057], [-0.002, 0.781, 0.06]].map(([x, y, z]) => [X(x), y, z * slim]);
  k.rope(thumb, [0.0125, 0.0112, 0.0098, 0.009, 0.0055].map((x) => x * slim), 'skin', o, { open: still ? null : away, kind: 8 });
}

/*
 * Expressions: corner of the mouth (up +), mouth open, brows raised, brows tilted (+ worried, − stern), lids closed
 * (− wide open), smirk (one corner only).
 */
export const EXPRESSIONS = {
  calm: [0.4, 0, 0, 0, 0.12, 0], content: [1, 0.1, 0.25, 0.08, 0.05, 0], laughing: [1.15, 0.9, 0.45, 0.12, 0.14, 0], frightened: [-0.05, 0.8, 1.15, 0.45, -1, 0],
  proud: [0.45, 0, 0.3, -0.25, 0.32, 0.15], cheeky: [0.55, 0.12, 0.45, -0.6, 0.22, 0.9], mean: [0.25, 0, 0.05, -0.85, 0.4, 1], cruel: [0.75, 0.42, 0.1, -0.95, 0.38, 0.45], busy: [0.15, 0.08, -0.3, -0.35, 0.16, 0], praying: [0.45, 0, 0.1, 0.12, 1, 0], asleep: [0.3, 0, 0, 0, 1, 0], speaking: [0.6, 0.45, 0.25, 0, 0.1, 0],
};
const BY_ACTION = { idle: 'content', walk: 'content', run: 'content', dance: 'laughing', wave: 'laughing', cheer: 'laughing', flee: 'frightened', cower: 'frightened', laydown: 'frightened', surrender: 'calm', surrender_shield: 'calm', held: 'frightened', fly: 'frightened', pray: 'praying', sleep: 'asleep', dead: 'asleep', march: 'proud', fight: 'busy', shoot: 'busy', work: 'busy', harvest: 'busy', chop: 'busy', mine: 'busy', talk: 'speaking', sit: 'content', rest: 'content' };
/** Evil people are never sad: they smirk, and their joy is cruel. */
const EVIL = { content: 'mean', calm: 'mean', laughing: 'cruel', proud: 'mean', busy: 'mean', speaking: 'mean' };

/** What a face shows without being told. @param {string} action resolved name @param {string} type */
export const expressionOf = (action, type) => ((action === 'idle' || action === 'walk') && (type === 'swordsman' || type === 'archer') ? 'proud' : action === 'run' && type === 'child' ? 'laughing' : BY_ACTION[action] ?? (/^carry_|^hold_/.test(action) ? 'calm' : 'content'));
/** Six numbers between the good and the evil version of an expression. */
export function mood(name, align, out, type) {
  const good = EXPRESSIONS[name] ?? EXPRESSIONS.content, dark = EVIL[name] ?? name, evil = EXPRESSIONS[type === 'child' && dark === 'mean' ? 'cheeky' : dark] ?? good, k = 1 - step(0.2, 0.6, align);
  for (let i = 0; i < 6; i++) out[i] = lerp(good[i], evil[i], k);
  return out;
}

/** Vertex shader: jaw, cheeks and shape of the individual face; p is the place on the figure before any turn. */
export const FACE_VERTEX = `
attribute vec4 aFace;
attribute vec4 aMood;
attribute vec4 aGaze;
varying vec4 vFace;
flat varying vec4 vMood;
flat varying vec4 vGaze;
flat varying vec4 vWho; // row of the look, seed, smirk, fade
void folkFine(inout vec3 p, float head) {
  if (aFace.x > 0.5 && aFace.x < 1.5) {
    vec3 q = aFace.yzw;
    vec4 shape = folkLook(FACE_COLUMN); // nose, jaw, brow, cheeks: −1 … 1
    float front = step(0.0, q.z), jaw = smoothstep(1.572, 1.535, q.y) * front;
    p.y -= head * aMood.y * 0.011 * jaw;
    p.x *= 1.0 + shape.y * 0.1 * smoothstep(1.6, 1.53, q.y);
    float nose = exp(-q.x * q.x / 0.00016) * smoothstep(1.65, 1.6, q.y) * smoothstep(1.584, 1.594, q.y) * front;
    p.z += head * 0.0065 * shape.x * nose;
    p.x *= 1.0 + 0.14 * shape.x * nose;
    p.z += head * 0.0025 * shape.z * smoothstep(1.645, 1.655, q.y) * smoothstep(1.67, 1.66, q.y) * front;
    vec2 cheek = vec2(abs(q.x) - 0.042, q.y - 1.6);
    p.z += head * front * exp(-dot(cheek, cheek) / 0.0003) * (0.0025 * shape.w + 0.0035 * max(0.0, aMood.x) * (0.5 + 0.5 * aMood.y));
  } else if (aFace.x > 1.5 && aFace.x < 2.5) p += aFace.yzw * mod(aGaze.z, 2.0);
  else if (aFace.x > 8.5 && aFace.x < 9.5) p.y -= head * aMood.y * 0.011 * smoothstep(1.585, 1.545, aFace.w);
}
`;

/** Fragment shader: draws on the skin. Lengths in metres of a normal head. */
export const FACE_FRAGMENT = `
varying vec4 vFace;
flat varying vec4 vMood;
flat varying vec4 vGaze;
flat varying vec4 vWho; // row of the look, seed, smirk, fade
uniform sampler2D uLooks;
vec4 vKind;
vec3 vBrow, vIris, vLips;
vec4 folkCell(float column) { return texelFetch(uLooks, ivec2(int(column + 0.5), int(vWho.x + 0.5)), 0); }
vec3 folkPaint(float paint) {
  float dye = fract(sin(vWho.y * 91.7 + paint * 1.7) * 437.5);
  return mix(folkCell(paint * 3.0 + 2.0).rgb, mix(folkCell(paint * 3.0).rgb, folkCell(paint * 3.0 + 1.0).rgb, dye), smoothstep(0.08, 0.85, vAlign));
}
float folkWet = 0.0;
float folkHash(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
float folkNoise(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(folkHash(i), folkHash(i + vec2(1.0, 0.0)), f.x), mix(folkHash(i + vec2(0.0, 1.0)), folkHash(i + vec2(1.0, 1.0)), f.x), f.y); }
float folkIn(float d, float px) { return 1.0 - smoothstep(-px, px, d); } // inside of a distance
vec3 folkFace(vec3 col, inout vec3 glow) {
  vec2 q = vFace.yz;
  float px = max(length(fwidth(q)) * 0.6, 0.00012), side = q.x < 0.0 ? -1.0 : 1.0, ax = abs(q.x), good = smoothstep(0.2, 0.6, vAlign), evil = 1.0 - good;
  vIris = folkPaint(PAINT_IRIS); vLips = folkPaint(PAINT_LIP); vBrow = folkPaint(PAINT_BEARD) * mix(0.45, 1.0, good);
  float smile = vMood.x, open = vMood.y, raise = vMood.z, tilt = vMood.w, lid = vGaze.w, age = vKind.x, big = vKind.y;
  vec3 deep = col * mix(vec3(0.5, 0.42, 0.55), vec3(0.62, 0.4, 0.34), good);
  // Skin: a little blood in cheeks, nose and ears, soft shade under brows and lip
  float blush = exp(-dot(vec2(ax - 0.044, q.y - 1.598) / vec2(0.017, 0.012), vec2(ax - 0.044, q.y - 1.598) / vec2(0.017, 0.012))) + 0.6 * exp(-dot(vec2(q.x, q.y - 1.594) / 0.009, vec2(q.x, q.y - 1.594) / 0.009));
  col = mix(col, col * vec3(1.12, 0.74, 0.66), blush * (0.5 * good + 0.05) * (1.0 + 0.6 * max(0.0, smile)));
  col *= 1.0 + 0.045 * (folkNoise(q * 700.0) - 0.5);
  // Marks of the peoples: freckles, a painted stripe
  if (vKind.w > 0.5 && vKind.w < 1.5) col = mix(col, deep, 0.4 * smoothstep(0.72, 0.8, folkNoise(q * 420.0 + 3.0)) * exp(-pow((q.y - 1.603) / 0.013, 2.0)) * step(ax, 0.06));
  // Eyes: almonds, slanted when evil
  float wide = 0.0142 * big, high = 0.0088 * big, slant = mix(0.25, 0.06, good);
  vec2 e = vec2(ax - 0.0335, q.y - 1.6325 - slant * (ax - 0.0335));
  float u = clamp(e.x / wide, -1.2, 1.2), arc = max(0.0, 1.0 - u * u), shut = clamp(lid, -1.0, 1.0), wideOpen = max(0.0, -shut);
  float inner = 0.08 * (1.0 - u) * 0.5, top = high * mix(pow(arc, 0.62 + inner) * (1.0 - 0.1 * u), -0.32 * arc, max(shut, 0.0)) * (1.0 + 0.5 * wideOpen), low = -high * (0.62 + 0.35 * wideOpen - 0.3 * good * smoothstep(0.4, 1.1, smile) * (0.75 + 0.35 * open)) * pow(arc, 0.8);
  // Stern brows press on the inner hw of the lid
  top -= high * 0.5 * max(0.0, -tilt) * max(0.0, 0.25 - u) * (1.0 - max(shut, 0.0));
  low = min(low, top);
  float lash = max(0.0011 * big * (1.0 + 0.55 * vKind.z), px * 0.7), inside = folkIn(max(max(e.y - top, low - e.y), abs(e.x) - wide), px);
  // Hollow and crease of the upper lid
  float over = e.y - top;
  col = mix(col, deep, 0.32 * exp(-pow((over - 0.0052 * big) / 0.0016, 2.0)) * smoothstep(1.15, 0.5, abs(u)) * step(0.0, over));
  col = mix(col, deep, (0.2 + 0.3 * evil) * exp(-dot(vec2((ax - 0.024) / 0.012, (q.y - 1.641) / 0.009), vec2((ax - 0.024) / 0.012, (q.y - 1.641) / 0.009))));
  col = mix(col, deep, (0.2 + 0.28 * age) * exp(-pow((e.y - low + 0.0034) / 0.0014, 2.0)) * smoothstep(1.0, 0.4, abs(u)));
  if (inside > 0.0) {
    vec2 look = vec2(e.x - side * vGaze.x * 0.0085, q.y - 1.6325 - 0.0004 - vGaze.y * 0.005);
    look.x *= side;
    float r = length(look), iris = max(0.0070 * big * (1.0 - 0.2 * wideOpen), px * 1.5);
    vec3 white = mix(vec3(0.42, 0.5, 0.58), vec3(0.86, 0.82, 0.76), good) * (0.72 + 0.28 * smoothstep(top, top - 0.0045, e.y)) * (1.0 - 0.3 * smoothstep(0.55, 1.05, abs(u)));
    white = mix(white, vec3(0.72, 0.4, 0.34) * (0.4 + 0.6 * good), 0.65 * smoothstep(-0.8, -1.0, u));
    float ray = 0.85 + 0.3 * folkNoise(vec2(atan(look.y, look.x) * 9.0, r * 260.0));
    vec3 colour = vIris * mix(1.25, 0.55, smoothstep(0.25, 1.0, r / iris)) * ray * (1.0 + 0.45 * smoothstep(0.003, -0.005, look.y));
    colour *= 0.62 + 0.38 * smoothstep(top, top - 0.004, e.y);
    float pupil = mix(folkIn(length(look * vec2(1.75, 0.72)) - 0.0027 * big, px), folkIn(r - 0.0031 * big, px), good);
    colour = mix(colour, vec3(0.012, 0.01, 0.014), pupil);
    vec3 eye = mix(white, colour, folkIn(r - iris, px * 1.2));
    float shine = folkIn(length(look - vec2(-0.0021, 0.0027) * big) - 0.00135 * big, px) + 0.35 * folkIn(length(look - vec2(0.0022, -0.0022) * big) - 0.0007 * big, px);
    eye = mix(eye, vec3(1.0), min(1.0, shine) * mix(0.75, 0.95, good));
    glow += inside * evil * vIris * folkIn(r - iris, px) * (1.0 - pupil) * 1.1;
    // From afar the eye reads as one dark, or in evil faces bright, spot like that of the simpler model
    float far = smoothstep(0.0009, 0.0021, px);
    eye = mix(eye, mix(vIris * 1.1, vec3(0.05, 0.03, 0.025), good), far * 0.85);
    glow += inside * evil * vIris * far * 0.8;
    col = mix(col, eye, inside);
    folkWet = inside;
  }
  // Lash line, thicker outside, and a thin lower lid
  float rim = abs(e.y - top) - lash * (0.75 + 0.55 * u), wing = smoothstep(1.06, 1.0, abs(u));
  col = mix(col, vec3(0.035, 0.022, 0.02), 0.92 * folkIn(rim, px) * wing);
  col = mix(col, deep * 0.6, 0.55 * folkIn(abs(e.y - low) - 0.0004, px) * wing * (1.0 - max(0.0, shut)));
  // Brows: tapering strokes of hair
  float b = (ax - 0.0315) / 0.0195, by = 1.6515 + 0.0068 * raise + 0.0028 * (1.0 - b * b) - 0.0015 * b * step(0.0, b) - 0.0062 * tilt * b * 0.8 - 0.0022 * max(0.0, -tilt) + 0.0022 * vKind.z * -1.0 + 0.001;
  float thick = (0.0029 - 0.0013 * smoothstep(-0.4, 1.0, b)) * mix(1.0, 0.62, max(0.0, vKind.z)) * (1.0 + 0.35 * age), hairs = 0.75 + 0.5 * folkNoise(vec2(ax * 1500.0 + q.y * 900.0, q.y * 260.0));
  col = mix(col, vBrow * 0.75 * hairs, 0.9 * folkIn(abs(q.y - by) - thick * smoothstep(1.08, 0.8, abs(b)), px * 1.4) * step(abs(b), 1.1));
  // A frown leaves two short lines
  col = mix(col, deep, 0.6 * max(0.0, -tilt) * folkIn(abs(ax - 0.0065 + (q.y - 1.65) * 0.12) - 0.0005, px) * smoothstep(0.009, 0.004, abs(q.y - 1.651)));
  // Nose: nostrils and the shade at its sides
  col = mix(col, deep * 0.45, 0.85 * folkIn(length((vec2(ax - 0.0062, q.y - 1.5885)) * vec2(0.75, 1.5)) - 0.0023, px * 1.5));
  col = mix(col, deep, 0.28 * exp(-pow((ax - 0.0125) / 0.0022, 2.0)) * smoothstep(1.586, 1.592, q.y) * smoothstep(1.606, 1.598, q.y));
  // Mouth
  float corner = smile + vWho.z * step(side, 0.0), hw = 0.0205 + (0.0045 + 0.0035 * good) * max(0.0, smile) - 0.003 * open * (1.0 - smoothstep(0.0, 0.5, smile)), m = q.x / hw, bow = max(0.0, 1.0 - m * m);
  float line = 1.5607 + (0.0085 + 0.0035 * good) * corner * m * m - (0.0016 + 0.0014 * good) * max(0.0, smile), gap = open * 0.0086 * pow(bow, 0.6), roof = line + gap * 0.22, floorY = line - gap * (1.0 + 0.4 * max(0.0, smile));
  float upper = roof + (0.0036 - 0.0012 * exp(-pow(q.x / 0.0032, 2.0))) * pow(bow, 0.75), lower = floorY - 0.0049 * pow(bow, 0.65), lips = folkIn(max(max(q.y - upper, lower - q.y), abs(q.x) - hw), px * 1.6);
  col = mix(col, vLips * (q.y > roof ? 0.8 : 1.0 + 0.18 * exp(-pow((q.y - floorY + 0.0022) / 0.001, 2.0)) * exp(-pow(q.x / 0.008, 2.0))), lips * (0.62 + 0.2 * vKind.z));
  float mouth = folkIn(max(max(q.y - roof, floorY - q.y), abs(q.x) - hw), px);
  if (gap > 0.0002 && mouth > 0.0) {
    vec3 cave = mix(vec3(0.13, 0.025, 0.025), vec3(0.5, 0.17, 0.15), smoothstep(floorY + 0.0045, floorY, q.y) * smoothstep(0.75, 0.3, abs(m)));
    float teeth = folkIn(roof - 0.0034 * smoothstep(1.0, 0.55, abs(m)) * smoothstep(0.1, 0.35, open) - q.y, px);
    col = mix(col, mix(cave, vec3(0.8, 0.77, 0.7) * (0.75 + 0.25 * good) * (1.0 - 0.35 * abs(m)), teeth), mouth);
  } else col = mix(col, deep * 0.38, 0.85 * folkIn(abs(q.y - line) - 0.00055 * (0.6 + 0.6 * m * m), px) * folkIn(abs(q.x) - hw, px));
  col = mix(col, deep, 0.45 * exp(-dot(vec2(ax - hw - 0.0012, q.y - line) / 0.0019, vec2(ax - hw - 0.0012, q.y - (1.5607 + 0.0085 * corner - 0.0016 * max(0.0, smile))) / 0.0019)));
  // Folds beside the nose, crow's feet and brow lines of the old
  float fold = abs(ax - 0.0165 - (1.594 - q.y) * 0.42) - 0.0005, range = smoothstep(1.597, 1.59, q.y) * smoothstep(1.562, 1.572, q.y);
  col = mix(col, deep, (0.18 * max(0.0, smile) + 0.55 * age + 0.12 * evil) * folkIn(fold, px * 2.5) * range);
  if (age > 0.1) {
    float lines = min(abs(q.y - 1.671 - 0.0015 * sin(q.x * 90.0)), abs(q.y - 1.679 + 0.0012 * sin(q.x * 70.0 + 1.0))) - 0.0004;
    col = mix(col, deep, 0.5 * age * folkIn(lines, px * 2.0) * smoothstep(0.045, 0.02, ax));
    vec2 c = vec2(ax - 0.049, q.y - 1.632); float crow = min(abs(c.y - c.x * 0.45), min(abs(c.y), abs(c.y + c.x * 0.45))) - 0.0003;
    col = mix(col, deep, 0.5 * age * folkIn(crow, px * 2.0) * smoothstep(0.0, 0.002, c.x) * smoothstep(0.013, 0.007, c.x));
  }
  return col;
}
/** Weave, embroidery, strands, seams: vFace.y metres along, z 0 … 1 across. */
vec3 folkSurface(vec3 col, inout vec3 glow) {
  vKind = folkCell(FACE_COLUMN + 1.0);
  float kind = vFace.x, good = smoothstep(0.2, 0.6, vAlign), blur = length(fwidth(vFace.yz * vec2(1.0, 0.05)));
  if (kind > 0.5 && kind < 1.5) return folkFace(col, glow);
  if (kind > 2.5 && kind < 3.5) {
    float a = vFace.y * 38.0, y = vFace.z, w = fwidth(a) + 0.02, on; vec2 c = vec2(fract(a) - 0.5, y - 0.5);
    if (vKind.w < 0.5) { float s = step(0.5, fract(a * 0.5)); on = max(folkIn(abs(y - mix(0.72, 0.28, s)) - 0.07, 0.04), folkIn(min(fract(a), 1.0 - fract(a)) - 0.09, w) * step(0.22, y) * step(y, 0.78)); } // running key
    else if (vKind.w < 1.5) on = max(folkIn(abs(abs(c.x) - abs(c.y)) - 0.1, w), folkIn(abs(c.y) + abs(c.x) * 0.9 - 0.13, w)) * step(abs(c.y), 0.36); // crosses
    else if (vKind.w < 2.5) { float r = length(c * vec2(1.0, 0.95)), t = atan(c.y, c.x); on = folkIn(r - 0.24 - 0.09 * cos(t * 5.0), w) * (1.0 - folkIn(r - 0.08, w)); } // blossoms
    else if (vKind.w > 3.5) { float d = abs(c.x) + abs(c.y); on = max(folkIn(abs(d - 0.37) - 0.06, w), folkIn(length(c) - 0.11, w)); } // sun in a diamond
    else { // scales of glass in two layers, lit from within
      float level = floor(min(y, 0.999) * 2.0); vec2 g = vec2(fract(a * 0.8 + 0.5 * level) - 0.5, fract(min(y, 0.999) * 2.0));
      on = 1.0 - folkIn(length(vec2(g.x * 1.15, max(0.0, g.y - 0.5))) - 0.46, w * 0.7);
      col *= mix(0.62, 1.4, g.y) * (1.0 + 0.5 * exp(-dot(g - vec2(-0.14, 0.45), g - vec2(-0.14, 0.45)) * 60.0));
      glow += (1.0 - on) * good * col * 0.22 * g.y;
    }
    on *= smoothstep(0.9, 0.3, w);
    float hem = folkIn(min(y, 1.0 - y) - 0.07, 0.04);
    col = mix(col, folkPaint(PAINT_THREAD), on * 0.85);
    col *= 1.0 - 0.3 * hem * (1.0 - smoothstep(0.004, 0.02, blur));
    glow *= 1.0 - 0.7 * on;
  } else if (kind > 3.5 && kind < 4.5) {
    vec2 q = vec2(vFace.y, vFace.w) * 900.0; float w = smoothstep(1.6, 0.3, fwidth(q.x));
    col *= 1.0 + 0.1 * w * (sin(q.x * 2.0) * 0.5 + sin(vFace.z * 1400.0) * 0.5) + 0.1 * (folkNoise(vFace.yz * vec2(60.0, 9.0)) - 0.5);
  } else if ((kind > 4.5 && kind < 5.5) || kind > 8.5 && kind < 9.5) {
    float s = folkNoise(vec2(vFace.y * 420.0, vFace.z * 5.0)) * 0.6 + folkNoise(vec2(vFace.y * 1100.0, vFace.z * 7.0)) * 0.4;
    col = col * mix(1.0, 0.6 + 0.9 * s, mix(0.35, 1.0, good)) + vec3(0.09, 0.078, 0.07) * s * s * good;
  } else if (kind > 5.5 && kind < 6.5) {
    float y = min(vFace.z, 1.0 - vFace.z), stitch = folkIn(abs(y - 0.13) - 0.035, 0.03) * step(0.35, fract(vFace.y * 70.0)) * smoothstep(0.02, 0.004, blur);
    col *= 1.0 + 0.16 * (folkNoise(vFace.yz * vec2(260.0, 22.0)) - 0.5);
    col = mix(col, col * 1.7 + 0.03, 0.5 * stitch);
  } else if (kind > 9.5) { // sash of ash wool with a glowing thread
    float a = vFace.y * 24.0, w = fwidth(a) + 0.03, zig = abs(vFace.z - 0.5 - 0.17 * (abs(fract(a) - 0.5) * 4.0 - 1.0)) - 0.05, on = folkIn(zig, 0.05) * smoothstep(1.2, 0.4, w);
    col *= 0.86 + 0.28 * step(0.5, fract(vFace.y * 160.0 + floor(vFace.z * 14.0) * 0.5)) * smoothstep(0.02, 0.005, blur) + 0.1 * folkNoise(vFace.yz * vec2(200.0, 20.0));
    vec3 thread = mix(vec3(0.35, 0.72, 1.0), vec3(1.0, 0.42, 0.1), good);
    col = mix(col, thread, on); glow += thread * on * mix(0.9, 0.55, good);
  } else if (kind > 6.5 && kind < 7.5) col *= 1.0 + 0.16 * (folkNoise(vFace.yz * vec2(300.0, 40.0)) - 0.5);
  else if (kind > 7.5) col *= 1.0 + 0.05 * (folkNoise(vFace.yz * vec2(300.0, 60.0)) - 0.5);
  return col;
}
`;
