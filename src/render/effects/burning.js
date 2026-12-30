// Burning trees, buildings, people and ground: where the flames of every fire sit, how strong they are, smoke, embers.
// Everything comes from the entities of kind 'fire'; a loaded game burns on in the same way.

import * as T from 'three';
import { clamp, seeded } from '../kit/random.js';
import { drawnKind } from '../nature/looks.js';
import { evilOf, evilness } from './shared.js';
import { SMOKE } from './puffs.js';

const TURN = Math.PI / 2048, SPRUCE = [1.5, 9.8, 1.9];
/** Foot, top and radius of the crown in metres for every kind that is drawn (nature/trees.js) */
export const CROWN = { oak: [3.4, 7.8, 3], pine: [8, 10, 3.6], olive: [2, 4.4, 2], cypress: [1, 10.4, 1], spruce: SPRUCE, spruceSnow: SPRUCE, birch: [3.4, 8.9, 1.7], cherry: [3.2, 6.9, 3.2], willow: [2.7, 7.6, 2.9], char: [1.2, 8, 0.9], acacia: [4, 6, 3.8], baobab: [7, 10.4, 4] };
const ASH = [new T.Color('#84796d'), new T.Color('#474b58')];
const EMBER = [['#ff9a3c', '#ffd27a', '#ff5a1e'], ['#6fb8ff', '#d6f0ff', '#3f7dff']];
/** Seconds until flames are gone after the fire went out */
const FADE = 0.7;

/** Height of a thing in metres, for flames and lightning. */
export function topOf(e, kind = e?.species) {
  switch (e?.kind) {
    case 'tree': return e.uprooted ? 0.8 : (CROWN[kind] ?? CROWN.oak)[1] * (e.size ?? 1000) / 1000;
    case 'building': return e.site ? 1.2 : e.type === 'field' ? 0.9 : (e.h ?? 4000) / 1000;
    case 'creature': return 5;
    case 'person': case 'soldier': return 1.6;
    case 'animal': return 1.1;
    default: return 0.6;
  }
}

/** Places of the flames around the thing: [x, y, z, height, half width, seed] in metres. */
export function layout(e, seed, kind = e?.species) {
  const { rnd, rr } = seeded(1 + (seed * 7919) % 2147483000), out = [], h = topOf(e, kind), put = (x, y, z, high, w) => out.push([x, y, z, high, w, rnd()]);
  const disc = (n, r, fn) => { for (let i = 0; i < n; i++) { const t = rnd() * 6.283, d = Math.sqrt(rnd()) * r; fn(Math.sin(t) * d, Math.cos(t) * d, i); } };
  if (e?.kind === 'tree' && !e.uprooted) {
    // Around the crown and out of its top; inside, the leaves would hide them
    const [low, high, wide] = CROWN[kind] ?? CROWN.oak, s = (e.size ?? 1000) / 1000, turn = rnd() * 6.283;
    for (let i = 0; i < 8; i++) { const t = turn + i * 2.4, k = i / 7, y = (low + (high - low) * k * 0.8) * s, r = wide * s * (1 - 0.45 * k * k); put(Math.sin(t) * r, y, Math.cos(t) * r, (high - low) * s * rr(0.45, 0.65) + 0.6, Math.max(0.6, wide * s * rr(0.36, 0.5))); }
    put(0, high * s * 0.82, 0, (high - low) * s * 0.5 + 0.8, wide * s * 0.5 + 0.2);
    put(0, 0, 0, low * s * 0.8 + 0.6, 0.6 * s + 0.2);
  }
  else if (e?.kind === 'building') {
    const w = (e.w ?? 6000) / 2000, d = (e.d ?? 6000) / 2000, c = Math.cos(e.rot * TURN), s = Math.sin(e.rot * TURN), field = e.type === 'field', n = Math.round(clamp(5 + (w * d) / 7, 6, 14));
    for (let i = 0; i < n; i++) {
      // Fields burn all over, houses along walls and roof
      const q = (i + rnd() * 0.6) / n, side = Math.floor(q * 4), k = (q * 4 - side) * 2 - 1, roof = !field && i % 3 === 0;
      const x = field || roof ? rr(-0.75, 0.75) * w : (side % 2 ? (side - 2) : k) * w, z = field || roof ? rr(-0.75, 0.75) * d : (side % 2 ? k : side - 1) * d;
      const big = field ? 1.1 : clamp(h * 0.42, 1.2, 4.2);
      put(x * c + z * s, field ? 0.1 : roof ? h * 0.72 : h * rr(0.12, 0.5), z * c - x * s, big * rr(0.75, 1.25), big * rr(0.32, 0.45));
    }
  } else if (e?.kind === 'person' || e?.kind === 'soldier' || e?.kind === 'animal') disc(2, 0.15, (x, z, i) => put(x, i * 0.5, z, 1.3, 0.42));
  else disc(5, e ? 0.8 : 1.2, (x, z, i) => put(x, 0, z, rr(1, 1.5) + (i ? 0 : 0.6), rr(0.35, 0.55)));
  return out;
}

export class Burning {
  /** @param {any} ctx @param {{ flames: any, puffs: any, scorch: any }} to @param {number} max flames */
  constructor(ctx, to, max) { Object.assign(this, { ctx, ...to, max, recs: new Map(), stamp: 0, total: 0, embers: 0 }); this.rnd = seeded(733).rnd; }

  sync() {
    const { sim } = this.ctx, land = sim.terrain.version !== this.land;
    this.stamp++; this.land = sim.terrain.version;
    this.total = 0;
    for (const f of sim.all('fire')) {
      let r = this.recs.get(f.id);
      if (!r) {
        const e = f.on ? sim.get(f.on) : null, x = f.x / 1000, z = f.z / 1000, sort = drawnKind(sim, e), big = e?.kind === 'building' ? Math.max(e.w, e.d) / 1000 : 0;
        r = {
          id: f.id, on: f.on, kind: e?.kind ?? '', x, z, y: sim.terrain.heightAt(f.x, f.z) / 1000, heat: 0.05, goal: 0, out: 0, smoke: big ? 6 : e?.kind === 'tree' ? 4 : 2, size: big ? clamp(big * 0.3, 1.4, 3.6) : e?.kind === 'tree' ? 1.5 : 0.7,
          high: topOf(e, sort || undefined), places: layout(e, f.id, sort || undefined), seed: (f.id * 0.618034) % 1, evil: f.god >= 0 ? evilOf(sim, f.god) : evilness(this.ctx.align.at(x, z)),
        };
        this.recs.set(f.id, r);
        // Only things that stand still mark the ground
        if (!f.on || r.kind === 'tree' || r.kind === 'pile' || r.kind === 'building') this.scorch.burn(x, z, f.on ? Math.max(1.8, big * 0.62) : 1.7, r.kind === 'building' ? 0.7 : 0.9);
      }
      r.stamp = this.stamp; r.goal = f.heat / 1000;
      if (!(f.on && this.moves(r)) && (r.x !== f.x / 1000 || r.z !== f.z / 1000)) { r.x = f.x / 1000; r.z = f.z / 1000; r.y = sim.terrain.heightAt(f.x, f.z) / 1000; }
      else if (land && !this.moves(r)) r.y = sim.terrain.heightAt(f.x, f.z) / 1000;
      this.total += r.places.length;
    }
    for (const r of this.recs.values()) if (r.stamp !== this.stamp && !r.out) r.out = 0.0001;
  }
  moves(r) { return r.kind === 'person' || r.kind === 'soldier' || r.kind === 'animal' || this.ctx.sim.get(r.on)?.y !== undefined; }

  /** @returns {any} the largest fire that is still burning */
  draw(frame) {
    const { dt } = frame, share = Math.min(1, (this.max * 0.75) / Math.max(1, this.total)), warm = 1 - Math.exp(-dt * 4);
    let best = null;
    for (const r of this.recs.values()) {
      if (r.out) { r.out += dt; r.goal = 0; if (r.out > FADE) { this.recs.delete(r.id); continue; } }
      r.heat += (r.goal - r.heat) * (r.out ? Math.min(1, warm * 2) : warm);
      if (r.on && this.moves(r)) { const p = frame.pos(r.on); if (p) { r.x = p.x; r.y = p.y; r.z = p.z; } }
      const n = Math.ceil(r.places.length * share), { x, y, z, heat, evil } = r;
      for (let i = 0; i < n; i++) {
        // A young fire has few flames, it takes hold one after the other
        const p = r.places[i], own = clamp(heat * 1.6 * n - i * 0.7, 0, 1) * Math.min(1, heat * 1.4 + 0.15);
        if (own > 0.03) this.flames.add(x + p[0], y + p[1], z + p[2], p[3], p[4], p[5], own, evil);
      }
      const c = ASH[evil > 0.5 ? 1 : 0], m = Math.ceil(r.smoke * Math.min(1, share * 1.3));
      if (heat > 0.12) for (let i = 0; i < m; i++) this.puffs.add(x, y + r.high * 0.75, z, r.size * 1.5, (i / m + r.seed) % 1, Math.min(1, heat * 1.2) * 0.42, evil, SMOKE, c.r, c.g, c.b, 5 + r.size * 5);
      if (!best || r.size * heat > best.size * best.heat) best = r;
    }
    return best;
  }

  /** Sparks fly up from a few of the fires. */
  spark(dt, rate) {
    const dots = this.ctx.world.particles, n = this.recs.size;
    if (!dots || !n) return;
    this.embers += Math.min(rate, n * 2.5) * dt;
    if (this.embers < 1) return;
    let count = Math.floor(this.embers), k = Math.floor(this.rnd() * n);
    this.embers -= count;
    count = Math.min(count, 6);
    for (const r of this.recs.values()) {
      if (k-- > 0) continue;
      dots.emit({ x: r.x, y: r.y + r.high * 0.5, z: r.z, count: 1, colour: EMBER[r.evil > 0.5 ? 1 : 0], spread: r.size * 0.7, speed: 0.8, up: r.evil > 0.5 ? 4.5 : 3, vx: 0.6, size: 0.13, life: 1.7, gravity: r.evil > 0.5 ? -0.2 : -0.6, drag: 0.5, soft: 0.5, glow: 1 });
      if (--count <= 0) break;
    }
  }

  clear() { this.recs.clear(); this.embers = 0; }
}
