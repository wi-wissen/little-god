// Kambara. The white chain is painted on the wet clay,
// while the dark ends of the beams project far enough to take scaffolding.
import * as T from 'three';
import { box } from '../../kit/index.js';
import { fine } from './fine.js';

const { PI, cos, sin, min, max, round } = Math;
const SIDES = [-1, 1];
export const CLAY = {
  wall: ['#dd6040', '#724336'], stone: ['#e69957', '#745347'], roof: ['#ed9155', '#664338'], ridge: ['#933527', '#4b302e'],
  wood: ['#724128', '#302426'], post: ['#b95632', '#49302a'], trim: ['#fff0bf', '#b18b65'], edge: ['#ffdaa0', '#977057'],
  accent: ['#31378c', '#811930'], second: ['#fff2ce', '#261f28'], door: ['#653621', '#221e23'], pane: ['#3b2425', '#ffbc68'],
  gold: ['#ffc335', '#b9935f'], flowers: ['#ffa326', '#e72d68', '#fff7b2', '#ab6bea'],
  pitch: 0.21, over: 0.14, curve: 0, lift: 0, stretch: 1.36,
};

const TAU = 2 * PI;
const detail = (r) => fine.on ? (r > 3 ? 36 : 24) : 16;

function drum(w, h, k = 1) {
  return new T.CylinderGeometry(k, 1, h, detail(w / 2)).scale(w / 2, 1, w / 2).translate(0, h / 2, 0);
}

/** Walk a circle in the local frames of its outward-facing doors and balconies. */
export function around(b, r, y, n, fn, start = 0, sweep = TAU) {
  for (let i = 0; i < n; i++) {
    const a = start + i * sweep / n;
    b.at([sin(a) * r, y, cos(a) * r], a, () => fn(i, a));
  }
}

function rim(b, r, t, h) {
  const section = [[r, 0], [r, h], [r - t, h], [r - t, 0], [r, 0]];
  b.add('wall', new T.LatheGeometry(section.map(([x, y]) => new T.Vector2(x, y)), detail(r)), 'wall');
}

/** Two threads of the promise crossing and parting, cupping the sun. */
export function seal(b, r = 1) {
  b.add('detail', new T.SphereGeometry(r * 0.6, 12, 6), 'gold', [0, 0, 0], undefined, [1, 1, 0.56], { glow: 0.19 });
  for (const s of SIDES) {
    const knots = [[0, -1.96], [-0.28, -1.52], [0, -1], [0.78, -0.3], [0.79, 0.4], [0.38, 0.94]];
    const line = new T.CatmullRomCurve3(knots.map(([x, y]) => new T.Vector3(x * s * r, y * r, s * 0.035 * r)));
    b.add('detail', new T.TubeGeometry(line, fine.on ? 18 : 10, 0.078 * r, fine.on ? 5 : 3), 'gold');
  }
  b.add('detail', box(r * 0.1, r * 2.8, r * 0.1), 'gold', [0, -0.46 * r, 0]);
  b.add('detail', new T.OctahedronGeometry(r * 0.13), 'gold', [0, 0.97 * r, 0], undefined, [1, 1.3, 1]);
}

/** A continuous chain of lozenges between two white rules; origin at centre of face. */
export function chain(b, w, h, c = 'trim') { b.quiet(() => painted(b, w, h, c)); }
function painted(b, w, h, c) {
  const n = max(1, round(w / h * 0.72)), unit = w / n, p = [];
  if (!fine.on) { b.strip(w, h * 0.65, 0, 0, 0, c); return; }
  for (const s of SIDES) b.strip(w, h * 0.12, 0, h * 0.44 * s, 0, c);
  for (let i = 0; i < n; i++) for (const s of SIDES) {
    const x = (i - n / 2) * unit, point = (u, v) => [x + unit * u, v * h * s, 0.002];
    const a = point(0, 0), e = point(0.5, 0.5), f = point(0.5, 0.23), g = point(1, 0), q = point(0.27, 0), t = point(0.73, 0);
    for (const tri of [[a, q, e], [q, f, e], [f, t, e], [t, g, e]]) p.push(...(s < 0 ? tri.reverse() : tri).flat());
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.computeVertexNormals();
  b.add('detail', geo, c);
}

/** Paint a continuous chain around a drum. Match the tessellation of the wall,
 * with a narrow border continuing above and below each diamond. */
export function border(b, r, h, start = 0, sweep = TAU, c = 'trim') {
  const n = detail(r), radius = r + 0.023, arc = (u) => start + sweep * u / n;
  const vertices = [], point = (i, y) => [radius * sin(arc(i)), y * h, radius * cos(arc(i))];
  const quad = (a, d, e, f) => vertices.push(...a, ...d, ...e, ...a, ...e, ...f);
  for (let i = 0; i < n; i++) {
    if (!fine.on) { quad(point(i, 0.2), point(i + 1, 0.2), point(i + 1, 0.8), point(i, 0.8)); continue; }
    for (const y of [0, 0.88]) quad(point(i, y), point(i + 1, y), point(i + 1, y + 0.12), point(i, y + 0.12));
    const a = point(i, 0.5), d = point(i + 1, 0.5), e = point(i + 0.5, 0.95), f = point(i + 0.5, 0.05);
    const A = point(i + 0.27, 0.5), D = point(i + 0.73, 0.5), E = point(i + 0.5, 0.73), F = point(i + 0.5, 0.27);
    quad(a, A, E, e); quad(e, E, D, d); quad(d, D, F, f); quad(f, F, A, a);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3)); geo.computeVertexNormals();
  b.add('detail', geo, c);
}

function faces(b, w, d, fn) {
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2, r = (i % 2 ? w : d) / 2;
    b.at([sin(a) * r, 0, cos(a) * r], a, () => fn(i % 2 ? d : w, i));
  }
}

/** Lightly battered mud coping, torons for maintenance, and ceramic scuppers.
 * The rim is raised in the rain and the gilded caps grow sharp. */
export function terrace(b, w, d, rich, spikes) {
  const t = min(0.29, min(w, d) * 0.16), h = rich ? 0.74 : 0.48;
  b.add('wall', box(w + 0.12, 0.31, d + 0.12), 'roof', [0, 0.12, 0]);
  faces(b, w, d, (W, i) => {
    b.add('wall', box(W - 2 * t, h, t), 'wall', [0, h / 2, -t * 0.42]);
    if (W > 1.25) b.at([0, h * 0.6, t * 0.08 + 0.02], 0, () => chain(b, W - t * 2.45, h * 0.64));
    if (!rich || W < 2) return;
    const n = round(W / 1.12);
    for (let j = 0; j < n; j++) b.wood(0.15, 0.15, 0.45, [((j + 0.5) / n - 0.5) * W, -0.18, 0.13], undefined, 'wood', { hide: '-z' });
    if (i % 2) return;
    const p = [-0.29 * W, 0.17, 0.16];
    b.add('detail', new T.CylinderGeometry(0.12, 0.15, 0.62, 8, 1, true), 'post', p, [PI / 2 + 0.17, 0, 0]);
    b.add('detail', new T.CircleGeometry(0.124, 8), 'door', [p[0], 0.13, 0.42], [0.17, 0, 0]);
    b.add('detail', new T.TorusGeometry(0.12, 0.027, 4, 8), 'gold', [p[0], 0.12, 0.46], [0.17, 0, 0]);
  });
  for (const x of SIDES) for (const z of SIDES) {
    b.at([x * (w / 2 - t), 0, z * (d / 2 - t)], 0, () => {
      b.add('wall', box(t * 1.97, h * 1.38, t * 1.97), 'wall', [0, h * 0.69, 0]);
      if (spikes) b.evil(() => b.add('detail', new T.ConeGeometry(t * 0.62, h, 5), 'door', [0, h * 1.83, 0]), [0, h * 1.35, 0]);
    });
  }
  return b;
}

/** A square sail under tension at four small corner poles. */
export function sail(b, w, d, h = 2, c = 'accent') {
  for (const x of SIDES) for (const z of SIDES) {
    b.wood(0.095, h, 0.095, [x * w / 2, h / 2, z * d / 2]);
    b.add('detail', new T.OctahedronGeometry(0.1), 'gold', [x * w / 2, h + 0.04, z * d / 2]);
  }
  const sag = min(w, d) * 0.1, g = new T.PlaneGeometry(w, d, 8, 6).rotateX(-PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, h - sag * (2 - (p.getX(i) * 2 / w) ** 2 - (p.getZ(i) * 2 / d) ** 2));
  g.computeVertexNormals();
  b.add('detail', g, c, undefined, undefined, 1, { open: true });
  for (let i = -4; i <= 4; i++) {
    b.add('detail', new T.ConeGeometry(0.053, 0.11, 4), 'trim', [w * i / 8, h - sag * (1 - (i / 4) ** 2) - 0.05, d / 2]);
  }
}

function beams(b, r, y, t, cloth = false) {
  // Leave the front of the drum free for the hanging cloth.
  const n = max(6, round(r * 5)), margin = cloth ? 0.77 : PI / n;
  around(b, r, y, n, () => b.wood(t, t, t * 3.6, [0, 0, t * 0.77], undefined, 'wood', { hide: '-z' }), margin, (TAU - 2 * margin) * n / (n - 1));
}

/** A walkable flat roof inside the painted parapet. */
export function parapet(b, w, rich = true) {
  const r = w / 2 + 0.04, h = rich ? 0.73 : 0.53;
  b.add('wall', drum(w, rich ? 0.16 : 0.49), 'roof', [0, -0.07, 0]);
  rim(b, r, min(r * 0.2, 0.25), h);
  b.at([0, 0.09, 0], 0, () => border(b, r, h - 0.16));
  if (rich) beams(b, w / 2, -0.23, 0.145);
  around(b, r - 0.12, h, 8, () => {
    b.evil(() => b.add('detail', new T.ConeGeometry(0.13, 0.9, 5), 'door', [0, 0.43, 0]));
  });
  return b;
}

/** A circular sunshade of stitched, scalloped cloth under a gilded ferrule. */
export function canopy(b, w, d, h, colour = 'gold') {
  const r = w / 2, n = fine.on ? 32 : 16;
  b.at([0, 0, 0], 0, () => {
    around(b, r * 0.81, 0, 3, () => b.wood(0.1, h + 0.1, 0.1, [0, h / 2, 0]), PI);
    const g = new T.LatheGeometry([[r, h - 0.14], [r, h], [r * 0.43, h + r * 0.16], [0, h + r * 0.37]].map(([x, y]) => new T.Vector2(x, y)), n);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 4) p.setY(i, h - 0.19 + 0.07 * cos(i * PI * 4 / n));
    g.computeVertexNormals();
    b.add('detail', g, colour === 'gold' ? ['#ffb62e', '#341e27'] : colour, undefined, undefined, 1, { open: true });
    b.add('detail', new T.CylinderGeometry(r + 0.01, r + 0.01, 0.052, n, 1, true), 'gold', [0, h - 0.04, 0]);
    b.add('detail', new T.OctahedronGeometry(0.11), 'gold', [0, h + r * 0.37, 0], undefined, [1, 2, 1]);
  }, { s: [1, 1, d / w] });
}

/** Taper all the details in the same frame as the core. Above the parapet the
 * finial keeps its width, the whole tower grows another third under a cruel god. */
export function tower(b, w, h, { cloth = false, rows = 4 } = {}) {
  const k = 0.65, scale = (y) => 1 - min(1, y / h) * (1 - k), cap = w * k;
  b.at([0, 0, 0], 0, () => {
    b.add('wall', drum(w, h, k), 'wall');
    for (let j = 0; j < rows; j++) {
      const y = h * (1 - (j + 0.75) / (rows + 1));
      beams(b, w * scale(y) / 2, y, min(w * 0.065, 0.22), cloth);
    }
    const slope = Math.atan((w - cap) / (2 * h));
    around(b, w / 2, 0, 5, (i) => b.at([0, 0, 0], [-slope, 0, 0], () => {
      if (cloth && i === 0) b.at([0, h * 0.66, 0.18], 0, () => b.banner(w * 0.47, h * 0.41));
      else b.at([0, h * 0.16, 0.04], 0, () => {
        const width = min(0.5, w * 0.15), height = h * 0.15;
        if (fine.on) b.leaf(width, height, 0.31, 'pane', 0.015, { glow: 0.8 });
        else b.add('detail', new T.PlaneGeometry(width, height + 0.2), 'pane', [0, (height + 0.2) / 2, 0.015], undefined, 1, { glass: true, glow: 0.8 });
      });
    }));
    b.at([0, h, 0], 0, () => parapet(b, cap, false));
    for (let i = 0; i < 3; i++) {
      const r = 0.37 * 0.69 ** i;
      b.add('detail', new T.SphereGeometry(r, 10, 7), 'gold', [0, 0.69 + [0, 0.59, 0.98][i] + h, 0], undefined, 1, { glow: 0.14 });
    }
  }, { evil: (v) => { v.y *= 1.34; } });
}

/** Garden on a roof. Stiff fronds curl up under a cruel god. */
export function palm(b, h = 2.7) {
  const y = h * 0.72;
  b.add('detail', new T.CylinderGeometry(0.09, 0.15, y, 7), 'wood', [0, y / 2, 0], undefined, 1, { grain: true });
  for (let j = 0; j < 11; j++) {
    const g = new T.PlaneGeometry(1, 1, 2, 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = 0.5 - p.getY(i), u = p.getX(i), f = sin(t * PI), reach = h * (0.25 + 0.025 * j);
      p.setXYZ(i, u * (0.03 + h * 0.13 * f), y + h * t * (0.91 - 0.034 * j - 0.72 * t) + 0.07 * f * (1 - 2 * Math.abs(u)), reach * t);
    }
    g.computeVertexNormals();
    b.add('detail', g, j % 2 ? ['#71943d', '#493e31'] : ['#96aa3a', '#5a4a35'], undefined, [0, j * 2.4, 0], 1, { evil: (v) => { v.x *= 0.45; v.y += v.z * 0.67; v.z *= 0.49; } });
  }
}
