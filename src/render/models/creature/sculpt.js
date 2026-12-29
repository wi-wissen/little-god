import * as THREE from 'three';

/**
 * Digital clay: tapered capsules are blended into one smooth body (signed distance field), meshed with surface nets and bound to bones.
 * A blob: { a:[x,y,z], ra, b:[x,y,z], rb, k: blend width, tag, bones:[names] , cut: true to carve }.
 */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), w = smooth(0, 1, z - k);
  const f = c => lerp(lerp(hash(i, j, c), hash(i + 1, j, c), u), lerp(hash(i, j + 1, c), hash(i + 1, j + 1, c), u), v);
  return lerp(f(k), f(k + 1), w);
}

/** Mirror blobs to the other side: names ending in L become R. */
export const mirror = blobs => blobs.flatMap(p => [p, { ...p, a: [-p.a[0], p.a[1], p.a[2]], b: p.b && [-p.b[0], p.b[1], p.b[2]], bones: p.bones?.map(n => n.replace(/L$/, 'R')) }]);

/** Numbers of a blob side by side, because the distance is asked for millions of times. mx …: middle, reach: from there to the farthest skin, in its own stretched space. */
function flat(p) {
  const b = p.b || p.a, dx = b[0] - p.a[0], dy = b[1] - p.a[1], dz = b[2] - p.a[2], rb = p.rb ?? p.ra, sx = p.sx ?? 1, sy = p.sy ?? 1;
  return { p, ax: p.a[0], ay: p.a[1], az: p.a[2], dx, dy, dz, l: dx * dx + dy * dy + dz * dz || 1, ra: p.ra, dr: rb - p.ra, k: p.k ?? .25, sx, sy, least: Math.min(1, sx, sy), mx: dx / 2, my: dy / 2, mz: dz / 2, reach: Math.sqrt(dx * dx + dy * dy + dz * dz) / 2 + Math.max(p.ra, rb) + 1e-6 };
}
function one(q, x, y, z) {
  const X = (x - q.ax) / q.sx, Y = (y - q.ay) / q.sy, Z = z - q.az; let t = (X * q.dx + Y * q.dy + Z * q.dz) / q.l; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const u = X - q.dx * t, v = Y - q.dy * t, w = Z - q.dz * t; return (Math.sqrt(u * u + v * v + w * w) - (q.ra + q.dr * t)) * q.least;
}
/** Is the blob certainly farther away than `far`? Without a root, on the safe side. */
function beyond(q, x, y, z, far) { const r = q.reach + far / q.least; if (r < 0) return true; const X = (x - q.ax) / q.sx - q.mx, Y = (y - q.ay) / q.sy - q.my, Z = z - q.az - q.mz; return X * X + Y * Y + Z * Z > r * r; }

/** Signed distance; fills near.p (closest blob) and near.cut (distance to the nearest carving). What is too far away to change the result is left out: the numbers stay the same to the last bit. */
function build(solid, cuts) {
  const ns = solid.length, nc = cuts.length;
  const f = (x, y, z, near) => {
    let d = 9, best = 9;
    for (let i = 0; i < ns; i++) {
      const q = solid[i], { k } = q; if (beyond(q, x, y, z, near && best > d + k ? best : d + k)) continue;
      const e = one(q, x, y, z); if (near && e < best) { best = e; near.p = q.p; }
      const g = d > e ? d - e : e - d; if (e < d) d = e; if (g < k) { const h = (k - g) / k; d -= h * h * k * .25; }
    }
    if (near) near.cut = 9;
    for (let i = 0; i < nc; i++) {
      const q = cuts[i], { k } = q; if (beyond(q, x, y, z, near && near.cut > k - d ? near.cut : k - d)) continue;
      const e = one(q, x, y, z); if (near && e < near.cut) { near.cut = e; near.cutTag = q.p.tag; }
      const g = d + e, m = g < 0 ? -g : g; if (-e > d) d = -e; if (m < k) { const h = (k - m) / k; d += h * h * k * .25; }
    }
    return d;
  };
  /** Same field around a point (radius r), but only with the blobs that matter there. */
  f.local = (x, y, z, r) => { const e = solid.map((q) => one(q, x, y, z)), m = Math.min(...e); return build(solid.filter((q, i) => e[i] < m + 2 * r + 1.6 * q.k + .15), cuts.filter((q) => one(q, x, y, z) < r + q.k + .1)); };
  return f;
}
export function makeField(blobs) { const all = blobs.map(flat); return build(all.filter((q) => !q.p.cut), all.filter((q) => q.p.cut)); }

/** Walk along a direction until the skin is hit. */
export function touch(field, from, dir) { const p = from.clone(); for (let i = 0; i < 90; i++) { const d = field(p.x, p.y, p.z); if (d < .003) break; p.addScaledVector(dir, Math.max(d * .7, .004)); } return p; }

function surfaceNets(field, lo, hi, s) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / s)), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz), at = (i, j, l) => i + nx * (j + ny * l), Q = 4, near = new Map(), bk = (i, j, l) => (i >> 2) + 512 * ((j >> 2) + 512 * (l >> 2));
  for (let l = 0; l < nz; l += Q) for (let j = 0; j < ny; j += Q) for (let i = 0; i < nx; i += Q) {
    const d = field(lo[0] + (i + 1.5) * s, lo[1] + (j + 1.5) * s, lo[2] + (l + 1.5) * s), far = Math.abs(d) > s * 5.5, lf = far ? null : field.local(lo[0] + (i + 1.5) * s, lo[1] + (j + 1.5) * s, lo[2] + (l + 1.5) * s, s * 4.5); if (lf) near.set(bk(i, j, l), lf);
    for (let c = l; c < Math.min(l + Q, nz); c++) for (let b = j; b < Math.min(j + Q, ny); b++) for (let a = i; a < Math.min(i + Q, nx); a++) F[at(a, b, c)] = far ? d : lf(lo[0] + a * s, lo[1] + b * s, lo[2] + c * s);
  }
  const id = new Int32Array(F.length).fill(-1), pos = [], ix = [], g = [], own = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) { g[c] = F[at(i + (c & 1), j + (c >> 1 & 1), l + (c >> 2))]; if (g[c] < 0) m |= 1 << c; } if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, k = 0; for (const [a, b] of E) if ((g[a] < 0) !== (g[b] < 0)) { const t = g[a] / (g[a] - g[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); k++; }
    id[at(i, j, l)] = pos.length / 3; own.push(near.get(bk(i, j, l)) || field); pos.push(lo[0] + (i + x / k) * s, lo[1] + (j + y / k) * s, lo[2] + (l + z / k) * s);
  }
  const quad = (a, b, c, d, f) => f ? ix.push(a, c, b, a, d, c) : ix.push(a, b, c, a, c, d);
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const f = F[at(i, j, l)] < 0;
    if (f !== F[at(i + 1, j, l)] < 0) quad(id[at(i, j - 1, l - 1)], id[at(i, j, l - 1)], id[at(i, j, l)], id[at(i, j - 1, l)], !f);
    if (f !== F[at(i, j + 1, l)] < 0) quad(id[at(i - 1, j, l - 1)], id[at(i - 1, j, l)], id[at(i, j, l)], id[at(i, j, l - 1)], !f);
    if (f !== F[at(i, j, l + 1)] < 0) quad(id[at(i - 1, j - 1, l)], id[at(i, j - 1, l)], id[at(i, j, l)], id[at(i - 1, j, l)], !f);
  }
  return { pos, ix, own };
}

/**
 * @param {{blobs:object[], joints:Record<string,{at:number[],to:number[],parent?:string}>, bounds:[number[],number[]], cell:number,
 *   coat:(p:object)=>{color:THREE.Color, fur:number}}} o
 */
export function sculpt(o) {
  const skin = makeField(o.blobs), { pos, ix, own } = surfaceNets(skin, o.bounds[0], o.bounds[1], o.cell), names = Object.keys(o.joints), N = pos.length / 3;
  const nor = new Float32Array(N * 3), col = new Float32Array(N * 3), fur = new Float32Array(N), flow = new Float32Array(N * 3), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), frown = new Float32Array(N * 3), grin = new Float32Array(N * 3), near = {}, e = .02, v3 = new THREE.Vector3(), fl = new THREE.Vector3();
  for (let v = 0; v < N; v++) {
    const field = own[v]; let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; const grad = () => v3.set(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize();
    grad(); const d = field(x, y, z); x -= v3.x * d; y -= v3.y * d; z -= v3.z * d; pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; grad(); v3.toArray(nor, v * 3); field(x, y, z, near);
    const p = near.p, allow = p.bones, w = allow.map(n => { const J = o.joints[n], a = J.at, b = J.to, X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], t = clamp(((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / (X * X + Y * Y + Z * Z || 1)); return [1 / (.03 + Math.hypot(x - a[0] - X * t, y - a[1] - Y * t, z - a[2] - Z * t)) ** 5 * (J.pull ?? 1), names.indexOf(n)]; }).sort((a, b) => b[0] - a[0]).slice(0, 4), sum = w.reduce((q, r) => q + r[0], 0);
    if (p.weight) { const r = p.weight(x, y, z); w.length = 0; let q = 0; for (const [n, k] of Object.entries(r)) if (k > .001) { w.push([k, names.indexOf(n)]); q += k; } w.forEach(r => { r[0] = r[0] / q * sum; }); }
    w.forEach(([k, i], c) => { si[v * 4 + c] = i; sw[v * 4 + c] = k / sum; });
    const c = o.coat({ x, y, z, nx: v3.x, ny: v3.y, nz: v3.z, tag: p.tag, cut: near.cut, cutTag: near.cutTag }); c.color.toArray(col, v * 3); fur[v] = c.fur; if (c.frown) frown.set(c.frown, v * 3); if (c.grin) grin.set(c.grin, v * 3);
    const J = o.joints[names[si[v * 4]]]; fl.set(...(c.flow || (/arm|fore|tail/.test(names[si[v * 4]]) ? [J.to[0] - J.at[0], J.to[1] - J.at[1], J.to[2] - J.at[2]] : [0, -1, -.15]))).normalize(); fl.addScaledVector(v3, -fl.dot(v3)); fl.toArray(flow, v * 3);
  }
  const geometry = new THREE.BufferGeometry(), set = (n, a, k) => geometry.setAttribute(n, new THREE.BufferAttribute(a, k));
  set('position', new Float32Array(pos), 3); set('normal', nor, 3); set('color', col, 3); set('fur', fur, 1); set('flow', flow, 3); set('frown', frown, 3); set('grin', grin, 3); set('skinIndex', si, 4); set('skinWeight', sw, 4); geometry.setIndex(ix);
  return { geometry, field: skin };
}
