// People and the weather: a cloth or a hand over the head in rain, a hand at the brow in heat, bent against the wind in a storm, wet clothes.
// Evil people do the same, but aloof: upright, as if it were beneath them. Only reads world.weather (views/weatherLook.js). Where people take
// shelter: shelter.js.

import * as T from 'three';
import { smooth } from '../models/folk/scene/clay.js';
import { fixed, trunk } from '../models/folk/scene/doing.js';

const { abs, cos, hypot, max, min, PI, sin } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), share = (n) => { const x = sin(n * 53.3 + 7.9) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- what one feels

/** Metres per second from which people feel the wind, and at which it is a storm */
export const GALE = [8, 13];
/** Seconds until clothes are soaked and until they are dry again */
export const SOAKS = 25, DRIES = 110;
/** @param {any} w world.weather, or nothing @param {number} [night] 0 … 1 @returns {{ rain: number, storm: number, heat: number, wind: [number, number], wet: number }} 0 … 1; rain: also snow; wind: metres per second along x and z */
export function feel(w, night = 0) {
  if (!w) return { rain: 0, storm: 0, heat: 0, wind: [0, 0], wet: 0 };
  return { rain: clamp(max(w.rain * 1.6, w.snow * 1.4)), storm: smooth(GALE[0], GALE[1], hypot(w.wind.x, w.wind.z)), heat: clamp(w.dry * (1 - 2 * night)), wind: [w.wind.x, w.wind.z], wet: clamp(w.wet) };
}
/** Everybody has another skin: the first cover up, take shelter … at a drizzle, the last in a downpour. Who has done it stays a little longer. */
export const minds = (id, k, on = false) => k > 0.22 + 0.3 * share(id) - (on ? 0.14 : 0);

/** What somebody has against rain: a cloth over the head, or only the hands. Soldiers have a helmet. @param {{ id: number, stage: string, sex?: number, soldier?: boolean }} c @returns {'shawl' | 'hand' | null} */
export function coverOf({ id, stage, sex = 0, soldier }) { return soldier ? null : share(id * 5 + 2) < (stage === 'elder' ? 0.95 : stage === 'child' ? 0.45 : sex ? 0.8 : 0.55) ? 'shawl' : 'hand'; }

/** Small scenes for which this is no weather (scenes.js, villageScenes.js). In a storm nobody plays. */
const DRY = new Set(['wool', 'wreath', 'kite', 'fan', 'cloth', 'net', 'tale', 'tavern', 'tower', 'juggler']), COOL = new Set(['tug', 'drum', 'sparks']);
/** @param {string} name @param {ReturnType<typeof feel>} f */
export const suits = (name, f) => f.storm < 0.4 && !(f.rain > 0.25 && DRY.has(name)) && !(f.heat > 0.4 && COOL.has(name));

// ---------------------------------------------------------------- the pose

/** Half as thick as a gathered edge of cloth in the fist, metres */
const HEM = 0.007;
/** Acts that still have a hand and a back for the weather */
export const OUTSIDE = new Set(['walk', 'idle']);
/** Quicker, shorter steps in rain and storm; slow ones in the heat. @param {import('./gait.js').Gait} g @returns {import('./gait.js').Gait} */
export const hurried = (g, { rain = 0, storm = 0, heat = 0 }) => ({ ...g, step: g.step * (1 - 0.2 * max(rain, storm)), bounce: g.bounce * (1 - max(rain, storm, heat)), arms: g.arms * (1 - 0.35 * max(rain, storm) - 0.3 * heat), sway: g.sway * (1 - 0.3 * max(rain, storm)) });
const lay = (a, b, k) => { if (k <= 0) return a; if (k >= 1) return b; return { p: a.p.clone().lerp(b.p, k), f: a.f.clone().lerp(b.f, k), n: a.n.clone().lerp(b.n, k), curl: typeof a.curl === 'number' ? a.curl + (b.curl - a.curl) * k : b.curl, spread: (a.spread ?? 0) + ((b.spread ?? 0) - (a.spread ?? 0)) * k, hold: k > 0.5 ? b.hold : a.hold, pole: a.pole.clone().lerp(b.pole, k) }; };

/** Skirt and trousers turn with the hips alone, which take a fifth of every bow (human.js). */
const loins = (p, { lean = 0, twist = 0, side = 0, shift = 0, crouch = 0 }) => { const h = p.joints.hips; return trunk({ joints: { chest: h, spine: h, hips: h } }, { lean: lean * 0.2, twist: twist * 0.2, side: side * 0.2 + shift * 2.6, shift, crouch }); };
const GRABS = new WeakMap();
/** Where a hand finds the cloth beside the hip: a little below the waist, measured at the clothes, in the space of the person at rest. @param {any} p @param {number} q side: 1 left, -1 right */
export function grab(p, q) {
  const all = GRABS.get(p) ?? {}; GRABS.set(p, all); if (all[q]) return all[q];
  const g = p.height / 1.68, y = p.waist - 0.13 * g, z = 0.085 * g; let x = 0;
  for (const [n, m] of Object.entries(p.parts ?? {})) { if (!/^(skirt|apron|lap|coat|tail|trousers|kilt|tassets|over|cape|cloak|cloths|poncho|bodice)$/.test(n)) continue; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) if (abs(a.getY(i) - y) < 0.03 * g && abs(a.getZ(i) - z) < 0.035 * g) x = max(x, a.getX(i) * q); }
  return (all[q] = [q * max(x + 0.008 * g, 0.15 * g), y, z]);
}

/**
 * Changes the options of human.pose for `walk` and `idle`.
 * @param {any} o @param {any} p person @param {{ rain: number, storm: number, heat: number, wind: number[], cover: string | null, good: boolean, t: number, seed: number, walking: boolean, lantern?: boolean }} s
 *   rain, storm, heat: 0 … 1 how far this one has given in to it; wind: where it blows to in the space of the person, length 1; lantern: the right hand is taken
 */
export function brave(o, p, { rain, storm, heat, wind, cover, good, t, seed, walking, lantern }) {
  if (rain + storm + heat <= 0) return o;
  const g = p.height / 1.68, H = p.joints.head.at, top = p.height - H[1], w = p.waist, proud = good ? 1 : 0.28, gust = 0.85 + 0.15 * sin(t * 1.7 + seed * 9) * sin(t * 0.63);
  const add = (k, x) => { o[k] = (o[k] ?? 0) + x; };
  // Head between the shoulders; against the wind as far as the feet allow, in its back a little upright
  add('lean', (walking ? 0.06 : 0.03) * rain * proud * (1 - storm) + storm * gust * proud * (wind[1] < 0 ? -0.42 * wind[1] : -0.07 * wind[1])); add('side', 0.11 * storm * gust * proud * wind[0]);
  add('nod', good ? 0.13 * rain + 0.1 * storm + 0.05 * heat : -0.02 * rain - 0.03 * heat); if (good) add('shrug', 0.16 * rain * (1 - storm)); add('crouch', 0.018 * g * storm * proud);
  const to = trunk(p, o), hands = (o.hands = { ...o.hands }), own = (q, at, f, n, curl, pole) => fixed(to, [q * at[0], at[1], at[2]], [q * f[0], f[1], f[2]], [q * n[0], n[1], n[2]], curl, [q * pole[0], pole[1], pole[2]]), fore = p.build?.[1] ?? 0.12;
  // Upper edge and front of the eyes: heads differ, those of children sit low under much hair
  const eye = p.eyes?.[0], over = eye ? eye.at[1] + eye.r : H[1] + 0.6 * top, before = eye ? eye.at[2] + eye.r : H[2] + 0.6 * top;
  // At the brow, palm down, the fingers across: for the sun; good people hold it over the hair against the rain
  const closed = (h) => ({ ...h, spread: -1 }), brow = (q) => closed(own(q, [0.06 * g, over + 0.046, before + 0.062], [-1, 0.12, 0.05], [0, -1, 0.12], 0.2, [1, -0.45, 0.25])), roof = (q) => closed(own(q, [0.045 * g, over + 0.112, before + 0.024], [-0.8, 0.12, 0.6], [0, -1, 0.1], 0.24, [1, -0.1, 0.35]));
  // The cloth is held together below the chin; evil: a hand at the collar
  const cloth = (h) => ({ ...h, hold: { r: HEM * g } }), chin = (q) => cloth(own(q, [0.62 * top + 0.012 * g, H[1] - 0.16 * top - 0.02 * g, H[2] + 0.42 * top + 0.02 * g], [-0.25, 0.95, 0.1], [-0.75, 0, -0.65], 1.1, [1, -0.9, 0.1])), collar = (q) => cloth(own(q, [0.02 * g, p.joints[q > 0 ? 'armL' : 'armR'].at[1] - 0.07 * g, max(fore, 0.12 * g) + 0.055 * g], [-0.8, 0.6, -0.05], [-0.1, 0, -1], 0.8, [1, -0.7, 0])), skirt = (q) => { const at = grab(p, q), h = own(q, [0, 0, 0], [-0.15, -1, 0.1], [-0.6, 0, -0.8], 0.75, [1, 0, -0.7]); return cloth({ ...h, p: new T.Vector3(...loins(p, o)(at)) }); };
  const slot = (every, part, n) => { const x = (t + seed * 50 + n * 3) / every, i = Math.floor(x), d = (x - i) * every; return share(i * 7 + seed * 31 + n) < part ? smooth(0, 0.7, d) * smooth(every, every - 0.7, d) : 0; };
  const left = (h, k) => { hands.L = lay(hands.L, h, k); }, right = (h, k) => { if (!lantern) hands.R = lay(hands.R, h, k); };
  // Nobody smoothes the hair in such weather: first the hands go down beside the body, those that have nothing to do stay there
  const rest = (q) => own(q, [max(0.22, (p.build?.[0] ?? 0.15) + 0.075) * g, w - (0.12 - 0.4 * (o.shrug ?? 0)) * g, 0.06 * g], [0.06, -1, 0.2], [-1, 0, 0.1], 0.4, [0.5, 0, -1]), any = max(rain, storm, heat); if (walking) for (const h of ['L', 'R']) { hands[h] = { ...hands[h], p: hands[h].p.clone() }; hands[h].p.y += 0.03 * g * max(rain, storm); } else { left(rest(1), any); right(rest(-1), any); }
  if (heat > 0) { const k = heat * slot(walking ? 7 : 5.5, walking ? 0.55 : 0.75, 1) * (1 - storm) * (1 - rain); if (lantern) left(brow(1), k); else right(brow(-1), k); if (good) o.mood = k > 0.5 ? 'work' : o.mood; }
  if (rain > 0) {
    const calm = 1 - storm; if (cover === 'shawl') { if (good) left(chin(1), rain * calm); else left(collar(1), rain * calm); } else if (cover === 'hand') { left(good ? roof(1) : brow(1), rain * calm); if (good && !walking) right(roof(-1), rain * calm * slot(6, 0.6, 2)); }
    o.mood = good ? (cover === 'hand' && share(seed * 90) > 0.5 ? 'laugh' : 'worry') : 'stern';
  }
  if (storm > 0) { if (good) { if (cover === 'shawl' && rain > 0.5) left(chin(1), storm); else left(roof(1), storm); right(skirt(-1), storm); } else left(collar(1), storm); o.mood = good ? 'worry' : 'stern'; }
  return o;
}
/** Cloth and hair stream with the wind: to be added to uSway of the person, metres at the loosest places. @param {T.Vector3} sway @param {number[]} wind towards, in the space of the person, metres per second @param {number} t @param {number} seed */
export function stream(sway, wind, t, seed) {
  const v = hypot(wind[0], wind[1]); if (v < 2) return sway;
  const k = min(0.12, 0.0065 * (v - 2)), gust = 0.72 + 0.2 * sin(t * 2.3 + seed * 20) + 0.13 * sin(t * 5.1 + seed * 7); sway.x += (wind[0] / v) * k * gust; sway.z += (wind[1] / v) * k * gust; sway.y += 0.25 * k * abs(sin(t * 3.7 + seed * 11)); return sway;
}

// ---------------------------------------------------------------- the cloth over the head

const COLS = 30, ROWS = 14, TOP = 9, BINS = [15, 24], WIDE = (2 * PI) / 3;
const WOOL = ['#8a5a3c', '#66714f', '#83504a', '#566a78', '#a08a5e', '#6d5364'], DARK = '#2b2d36';
export const shawlOf = (id) => WOOL[Math.floor(share(id * 11) * WOOL.length)];
/** How far head and hair reach in every direction, from a point at the height of the eyes. Measured at the mesh, so the cloth fits every hair. */
function reachOf(p, c) {
  const [n, m] = BINS, far = new Float32Array(n * m);
  for (const k of ['face', 'mane', 'tress']) { const a = p.parts?.[k]?.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i++) { const x = a.getX(i) - c[0], y = a.getY(i) - c[1], z = a.getZ(i) - c[2], r = hypot(x, y, z); if (r > 0.34 || r < 0.02) continue; const th = Math.acos(clamp(y / r, -1, 1)); if (th > WIDE) continue; const b = min(n - 1, Math.floor((th / WIDE) * n)) * m + Math.floor(((Math.atan2(x, z) / (2 * PI) + 1) % 1) * m); far[b] = max(far[b], r); } }
  const at = (a, i, j) => a[min(n - 1, max(0, i)) * m + ((j % m) + m) % m], pass = (a, f) => Float32Array.from(a, (_, q) => { const i = Math.floor(q / m), j = q % m, l = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) l.push(at(a, i + x, j + y)); return f(l); });
  const wide = pass(far, (l) => max(0.08, ...l)), soft = pass(pass(wide, (l) => l.reduce((x, y) => x + y) / 9), (l) => l.reduce((x, y) => x + y) / 9);
  return (th, ph) => { const x = (th / WIDE) * n - 0.5, y = ((ph / (2 * PI) + 1) % 1) * m - 0.5, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return (at(soft, i, j) * (1 - v) + at(soft, i, j + 1) * v) * (1 - u) + (at(soft, i + 1, j) * (1 - v) + at(soft, i + 1, j + 1) * v) * u; };
}
/** Points of the cloth in metres from the joint of the head; from the crown to the hem, open before the face. @param {any} p person @returns {Float32Array} */
export function drape(p) {
  const J = p.joints.head.at, high = p.height - J[1], size = p.height / 1.68, c = [J[0], J[1] + 0.5 * high, J[2] + 0.01], reach = reachOf(p, c), out = new Float32Array((ROWS + 1) * (COLS + 1) * 3);
  for (let j = 0; j <= COLS; j++) {
    // ph 0: before the face
    const ph = (j / COLS) * 2 * PI, front = abs(ph > PI ? 2 * PI - ph : ph), side = smooth(0.62, 1.25, front), end = 0.8 + 0.98 * side, long = size * (0.012 + 0.13 * side + 0.05 * smooth(1.6, 2.6, front)); let edge = null;
    for (let i = 0; i <= ROWS; i++) {
      const o = (i * (COLS + 1) + j) * 3; let x, y, z;
      if (i <= TOP) { const th = (i / TOP) * end, r = reach(th, ph) + 0.014 + 0.012 * smooth(0.7, 1, i / TOP) * (1 - side); x = sin(ph) * sin(th) * r; y = cos(th) * r; z = cos(ph) * sin(th) * r; edge = [x, y, z]; } else {
        const u = (i - TOP) / (ROWS - TOP), l = hypot(edge[0], edge[2]) || 1, fold = 1 + 0.045 * u * sin(ph * 9) * side, flare = (1 - 0.1 * u * side + 0.16 * u * u * smooth(1.6, 2.6, front)) * fold; x = edge[0] * flare; z = edge[2] * flare - 0.012 * u * side; y = edge[1] - long * u + 0.006 * sin(ph * 5) * u; if (l < 0.03) x += 0;
      }
      out[o] = x + c[0] - J[0]; out[o + 1] = y + c[1] - J[1]; out[o + 2] = z + c[2] - J[2];
    }
  }
  return out;
}
const DRAPES = new WeakMap();
/** @returns {T.Group} userData.dress(person, colour, wet), userData.blow(wind, t) before it is placed at the head */
export function createShawl() {
  const g = new T.Group(), b = new T.BufferGeometry(), index = [], col = [], weave = []; for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= COLS; j++) { const ph = (j / COLS) * 2 * PI, front = min(ph, 2 * PI - ph) < 0.75, hem = i === ROWS || i === ROWS - 1 ? 1.75 : front && i >= TOP ? 1.35 : 1; col.push(hem, hem, hem); weave.push(j / COLS, i / ROWS); if (i && j) { const a = i * (COLS + 1) + j; index.push(a - COLS - 2, a - 1, a - COLS - 1, a - COLS - 1, a - 1, a); } }
  b.setIndex(index); b.setAttribute('position', new T.BufferAttribute(new Float32Array(col.length), 3)); b.setAttribute('normal', new T.BufferAttribute(new Float32Array(col.length), 3)); b.setAttribute('color', new T.Float32BufferAttribute(col, 3)); b.setAttribute('weave', new T.Float32BufferAttribute(weave, 2));
  const m = woven(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide })), o = new T.Mesh(b, m), dark = new T.Color(DARK); o.receiveShadow = true; b.boundingSphere = new T.Sphere(new T.Vector3(0, 0.1, 0), 0.6); g.add(o); // the head below throws nearly the same shadow; computeVertexNormals leaves the sphere alone
  let who = null, base = null, evil = 0, blown = false; const own = new T.Color(), a = b.attributes.position;
  g.userData.evil = (k) => { evil = k; };
  g.userData.dress = (p, colour, wet = 0) => { if (p !== who) { who = p; base = DRAPES.get(p); if (!base) DRAPES.set(p, base = drape(p)); a.array.set(base); a.needsUpdate = true; b.computeVertexNormals(); seam(b); blown = false; } m.color.copy(own.set(colour)).lerp(dark, evil).multiplyScalar(1 - 0.4 * wet); m.roughness = 0.9 - 0.45 * wet; };
  /** wind: towards, in the space of the person, metres per second */
  g.userData.blow = (wind, t) => {
    const v = hypot(wind[0], wind[1]), k = v > 5 ? min(0.05, 0.0035 * (v - 5)) : 0; if (!k && !blown) return; blown = k > 0;
    for (let i = TOP; i <= ROWS; i++) for (let j = 0; j <= COLS; j++) { const q = (i * (COLS + 1) + j) * 3, u = ((i - TOP) / (ROWS - TOP)) ** 1.4 * k * (1 + 0.4 * sin(t * 9 + j * 1.3 + i)), x = base[q], z = base[q + 2], l = hypot(x, z) || 1, out = (x * wind[0] + z * wind[1]) / l / (v || 1); const f = u * max(-0.1, out); a.array[q] = x + (wind[0] / (v || 1)) * f; a.array[q + 1] = base[q + 1] + 0.7 * max(0, f); a.array[q + 2] = z + (wind[1] / (v || 1)) * f; }
    a.needsUpdate = true;
  };
  return g;
}
/** Threads, darker folds from the crown down, and a band along the hem; vWeave: round the head, from the crown to the hem */
function woven(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = `attribute vec2 weave;varying vec2 vWeave;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWeave=weave;')}`;
    s.fragmentShader = `varying vec2 vWeave;\n${s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{vec2 q=vWeave*vec2(230.,120.);float far=clamp(1.5-length(fwidth(q))*1.6,0.,1.),th=.5+.5*sin(q.x*3.14159)*cos(q.y*3.14159),band=smoothstep(.79,.8,vWeave.y)*smoothstep(.9,.89,vWeave.y),fold=.5+.5*sin(vWeave.x*50.+3.*sin(vWeave.y*4.));
diffuseColor.rgb*=(.86+.28*mix(.5,th,far))*mix(1.,.8+.2*fold,smoothstep(.15,.6,vWeave.y));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+vec3(.05),band*.8);}`)}`;
  }; m.customProgramCacheKey = () => 'shawl'; return m;
}
/** The first and the last column are the same line */
function seam(b) { const n = b.attributes.normal; for (let i = 0; i <= ROWS; i++) { const p = i * (COLS + 1), q = p + COLS, x = n.getX(p) + n.getX(q), y = n.getY(p) + n.getY(q), z = n.getZ(p) + n.getZ(q), l = hypot(x, y, z) || 1; for (const k of [p, q]) n.setXYZ(k, x / l, y / l, z / l); } n.needsUpdate = true; }

// ---------------------------------------------------------------- wet clothes

/** Wetness of somebody after dt seconds. @param {number} was @param {number} rain 0 … 1 @param {number} dt */
export const soak = (was, rain, dt) => (rain > 0.1 ? min(max(was, min(1, rain * 1.2)), was + (dt / SOAKS) * rain) : max(0, was - dt / DRIES));
const WETS = [[/^human-dress/, 0.42, 0.62], [/^human-painted-hair/, 0.36, 0.5], [/^human-drawn-/, 0.05, 0.3]];
/** Darker and glossier: wool most, skin hardly. @param {any} s shader @param {string} key program of the material @param {any} u uniforms of the figure with uWet */
export function wetLook(s, key, u) {
  const w = WETS.find(([r]) => r.test(key)), hook = '#include <lights_physical_fragment>'; if (!w || !s.fragmentShader.includes(hook)) return;
  s.uniforms.uWet = u.uWet; s.fragmentShader = `uniform float uWet;\n${s.fragmentShader.replace(hook, `diffuseColor.rgb*=1.-${w[1]}*uWet;roughnessFactor=mix(roughnessFactor,.32,${w[2]}*uWet);\n${hook}`)}`;
}
