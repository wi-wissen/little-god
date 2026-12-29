// Where surfaces of the land have a direction, and where trees stand: a small picture of the land for the ground shader (land.js).
// r: direction of the road or of the rows of a field, 0 … 255 = half a turn from x to z · g: forest floor · b: field
// a: light of the sky that is missing under trees, at walls and rocks

import * as T from 'three';
import { roadCells } from '../../sim/nav.js';
import { outline } from '../town/outline.js';

const N = 512, WAIT = 3, REACH = 5, ALIKE = 0.24; // cells of a metre; seconds; cells; radians by which cells of one straight piece may differ
/** Smallest turn from b to a, of lines without a front */
const between = (a, b) => { const d = (((a - b) % Math.PI) + Math.PI) % Math.PI; return Math.min(d, Math.PI - d); };

/** Direction of every road cell, the same all along a straight piece, so that slabs meet without a seam. @param {ArrayLike<number>} road N × N cells @param {Uint8Array} out rgba */
export function layRoads(road, out, n = N) {
  const cells = []; for (let k = 0; k < n * n; k++) if (road[k]) cells.push(k);
  const angle = new Float32Array(n * n), sure = new Float32Array(n * n), piece = new Int32Array(n * n);
  for (const k of cells) {
    const i = k % n, j = (k - i) / n; let m = 0, x = 0, z = 0, xx = 0, zz = 0, xz = 0;
    for (let b = -REACH; b <= REACH; b++) for (let a = -REACH; a <= REACH; a++) if (a * a + b * b <= REACH * REACH + 1 && i + a >= 0 && i + a < n && j + b >= 0 && j + b < n && road[k + b * n + a]) { m++; x += a; z += b; xx += a * a; zz += b * b; xz += a * b; }
    xx -= (x * x) / m; zz -= (z * z) / m; xz -= (x * z) / m;
    angle[k] = (0.5 * Math.atan2(2 * xz, xx - zz) + Math.PI) % Math.PI; sure[k] = Math.hypot(xx - zz, 2 * xz) / (xx + zz + 1);
  }
  // Pieces grow from the clearest cells; crossings and bends join what is there
  let next = 0; const order = cells.slice().sort((a, b) => sure[b] - sure[a] || a - b), mean = [0];
  for (const seed of order) {
    if (piece[seed]) continue;
    const id = ++next, list = [seed]; let u = 0, v = 0; piece[seed] = id;
    for (let q = 0; q < list.length; q++) {
      const k = list[q], w = sure[k] * sure[k]; u += w * Math.cos(2 * angle[k]); v += w * Math.sin(2 * angle[k]); const now = Math.atan2(v, u) / 2;
      for (const d of [1, -1, n, -n]) { const o = k + d; if (o >= 0 && o < n * n && road[o] && !piece[o] && (sure[o] < 0.45 || between(angle[o], now) < ALIKE)) { piece[o] = id; list.push(o); } }
    }
    mean[id] = (Math.atan2(v, u) / 2 + Math.PI) % Math.PI;
  }
  for (let k = 0; k < n * n; k++) out[k * 4] = piece[k] ? Math.round((mean[piece[k]] / Math.PI) * 255) : 0;
  // The frayed edge of the road lies outside of its cells
  for (let round = 0; round < 2; round++) { const add = []; for (const k of cells) for (const d of [1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1]) { const o = k + d; if (o >= 0 && o < n * n && !piece[o]) { piece[o] = piece[k]; add.push(o); } } for (const o of add) { out[o * 4] = Math.round((mean[piece[o]] / Math.PI) * 255); cells.push(o); } }
  return out;
}

/** Soft shade in the alpha: deepest at walls, wide and light under crowns. @param {any} sim @param {Uint8Array} out rgba */
export function shade(sim, out, n = N) {
  for (let k = 3; k < out.length; k += 4) out[k] = 0;
  const lay = (x, z, r, f) => { for (let j = Math.max(0, Math.floor(z - r)); j <= Math.min(n - 1, z + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(n - 1, x + r); i++) { const k = (j * n + i) * 4 + 3, v = f(i + 0.5 - x, j + 0.5 - z); if (v > out[k]) out[k] = v; } };
  for (const t of sim.all('tree')) { const r = 1.6 + 0.0022 * Math.min(1000, t.size ?? 1000); lay(t.x / 1000, t.z / 1000, r, (u, v) => 170 * Math.max(0, 1 - Math.hypot(u, v) / r)); }
  for (const e of sim.all('rock')) { const r = (e.r ?? 1000) / 1000 + 1.2; lay(e.x / 1000, e.z / 1000, r, (u, v) => 200 * Math.max(0, 1 - Math.hypot(u, v) / r)); }
  for (const b of sim.all('building')) {
    if (b.type === 'field') continue;
    const w = b.w / 2000, d = b.d / 2000, a = (b.rot * Math.PI) / 2048, s = Math.sin(a), c = Math.cos(a), line = b.site ? null : outline(b.type, sim.get?.(b.town)?.people ?? 'lindra');
    if (line) { lay(b.x / 1000, b.z / 1000, Math.hypot(w, d) + 2.6, (u, v) => 200 * Math.min(1, Math.max(0, 1 - line.at(u * c - v * s, u * s + v * c) / 2.4))); continue; }
    lay(b.x / 1000, b.z / 1000, Math.hypot(w, d) + 2.6, (u, v) => 235 * Math.max(0, 1 - Math.hypot(Math.max(0, Math.abs(u * c - v * s) - w), Math.max(0, Math.abs(u * s + v * c) - d)) / 2.4));
  }
}

const sitesIn = (sim) => { let n = 0; for (const b of sim.all('building')) if (b.site) n++; return n; };

/** @param {any} ctx */
export function createWays(ctx) {
  const data = new Uint8Array(N * N * 4), texture = new T.DataTexture(data, N, N, T.RGBAFormat);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  const roads = new Uint8Array(N * N * 4);
  let seen = '', laid = '', waited = WAIT;
  const mark = () => `${ctx.sim.land}|${ctx.sim.cache.nav?.roadVersion}|${ctx.sim.count('tree')}|${ctx.sim.count('building')}|${sitesIn(ctx.sim)}`;
  function draw() {
    const road = roadCells(ctx.sim), now = `${ctx.sim.land}|${ctx.sim.cache.nav?.roadVersion}`;
    if (now !== laid) { laid = now; roads.fill(0); layRoads(road, roads); } // takes some 20 ms, trees change more often
    data.set(roads);
    shade(ctx.sim, data);
    for (const t of ctx.sim.all('tree')) {
      const x = t.x / 1000, z = t.z / 1000, r = 2 + 0.0022 * Math.min(1000, t.size ?? 1000);
      for (let j = Math.max(0, Math.floor(z - r)); j <= Math.min(N - 1, z + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(N - 1, x + r); i++) { const q = 1 - Math.hypot(i + 0.5 - x, j + 0.5 - z) / r, k = (j * N + i) * 4 + 1; if (q > 0) data[k] = Math.min(255, data[k] + 330 * q); }
    }
    for (const b of ctx.sim.all('building')) {
      if (b.type !== 'field') continue;
      const w = b.w / 2000, d = b.d / 2000, x = b.x / 1000, z = b.z / 1000, a = (b.rot * Math.PI) / 2048, s = Math.sin(a), c = Math.cos(a), r = Math.hypot(w, d) + 3, dir = Math.round(((((-a % Math.PI) + Math.PI) % Math.PI) / Math.PI) * 255);
      for (let j = Math.max(0, Math.floor(z - r)); j <= Math.min(N - 1, z + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(N - 1, x + r); i++) { const u = i + 0.5 - x, v = j + 0.5 - z, k = (j * N + i) * 4, out = Math.max(Math.abs(u * c - v * s) - w, Math.abs(u * s + v * c) - d); if (out < 1.1) data[k + 2] = 255; if (out < 2.6 && !road[j * N + i]) data[k] = dir; } // the plough turns a little outside of the fence
    }
    texture.needsUpdate = true;
  }
  return {
    uniform: { value: texture }, data,
    update(dt) { waited += dt; if (waited < WAIT) return; const now = mark(); waited = 0; if (now !== seen) { seen = now; draw(); } },
    again() { waited = WAIT; seen = laid = ''; },
    dispose() { texture.dispose(); },
  };
}
