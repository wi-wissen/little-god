// Building: placing, sites, demolition, damage, and what the hand puts into buildings. Builders work through work/jobs.js.

import { BUILDINGS, BUILD, IMPACT, drawnSize } from '../data/buildings.js';
import { PHYSICS } from '../data/hand.js';
import { massOf } from './physics.js';
import { WORK } from '../data/resources.js';
import { WALL } from '../data/influence.js';
import { M, TRIG, dist, dist2, heading, icos, idiv, isin, rotate, wrap } from '../fixed.js';
import { GRID, STEP } from '../terrain.js';
import { doorFree } from '../nav.js';
import { allied } from '../relations.js';
import { addBuilding, deposit } from '../town.js';
import { around, edgeDist, overlaps } from '../work/shape.js';
import { fertility } from '../work/fields.js';
import { addWork, costOf, isDamaged, maxHp, newSite, pourIn, settleWork, siteHp, supply, touch } from '../work/sites.js';
import { woodLeft } from '../work/places.js';
import { dropResource, mayAct } from './hand.js';
import { rulerOf } from './influence.js';

export { overlaps, edgeDist, fertility, addWork };

/** Farthest corner of the largest footprint from its middle. */
const FAR = Math.max(idiv(BUILD.fieldSize.w[1] + BUILD.fieldSize.d[1], 2), ...Object.values(BUILDINGS).map((t) => idiv(t.w + t.d, 2)));
const loose = (e) => e.heldBy === undefined && !e.fly;

/** The god's town closest to a place. */
export function townNear(sim, god, x, z) {
  let best = null, bd = 0;
  for (const t of sim.all('town')) if (t.god === god) { const d = dist2(x, z, t.x, t.z); if (!best || d < bd) { best = t; bd = d; } }
  return best;
}

const unlocked = (sim, god, type) => !BUILDINGS[type].tribute || !!sim.gods[god]?.unlocked.includes(type);

/** Can the god build here? Fast enough for a preview in every frame. @param {number} [w] @param {number} [d] size of a drawn field @returns {string|null} error code */
export function checkPlace(sim, god, type, x, z, rot = 0, w, d) {
  const def = Object.hasOwn(BUILDINGS, type) ? BUILDINGS[type] : null, land = sim.terrain;
  if (!def || def.buildable === 0 || def.line) return 'err.build.type';
  const size = drawnSize(type), t = size ? { w: w ?? def.w, d: d ?? def.d } : def;
  if (![x, z, rot, t.w, t.d].every(Number.isSafeInteger)) return 'err.number';
  if (size && (t.w < size.w[0] || t.w > size.w[1] || t.d < size.d[0] || t.d > size.d[1])) return 'err.build.size';
  if (!unlocked(sim, god, type)) return 'err.build.locked';
  if (!townNear(sim, god, x, z)) return 'err.build.town';
  if (type === 'gate' && pieceAt(sim, god, x, z)) return null;
  const box = { x, z, rot, w: t.w, d: t.d };
  for (const [i, j] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const o = rotate(idiv(i * t.w, 2), idiv(j * t.d, 2), rot);
    if (!land.inside(x + o.x, z + o.z)) return 'err.build.water';
    if (!mayAct(sim, god, x + o.x, z + o.z)) return 'err.build.influence';
  }
  // Ground: a net of points at most 3 m apart
  const slope = type === 'field' ? BUILD.fieldSlope : BUILD.maxSlope;
  const nx = Math.ceil(t.w / (3 * M)), nz = Math.ceil(t.d / (3 * M));
  const s = isin(rot), c = icos(rot);
  let steep = false;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    // As rotate(), but previews and test players ask thousands of times
    const lx = idiv(t.w * i, nx) - idiv(t.w, 2), lz = idiv(t.d * j, nz) - idiv(t.d, 2), px = x + Math.round((lx * c + lz * s) / TRIG), pz = z + Math.round((lz * c - lx * s) / TRIG);
    if (land.isWater(px, pz)) return 'err.build.water';
    steep ||= land.isSteeper(px, pz, slope);
  }
  if (steep) return 'err.build.slope';
  let block = null;
  const own = idiv(t.w + t.d, 2);
  sim.grid.scan(x, z, own + FAR + BUILD.gap, 'building', (b) => { if (!block && overlaps(box, b, type === 'field' && b.type === 'field' ? 0 : BUILD.gap)) block = 'err.build.space'; });
  if (block) return block;
  sim.grid.scan(x, z, own + 4 * M, 'mine', (e) => { if (edgeDist(box, e.x, e.z) < 3 * M) block = 'err.build.rock'; });
  if (!block) sim.grid.scan(x, z, own + 4 * M, 'rock', (e) => { if (loose(e) && edgeDist(box, e.x, e.z) < idiv(PHYSICS.radius.rock * e.size, 1000)) block = 'err.build.rock'; });
  if (block) return block;
  return doorFree(sim, { type, ...box }) ? null : 'err.build.door';
}

/** Points of the height map that carry the neighbours; they keep their height when the ground beside them is levelled. */
function neighbourGround(sim, box) {
  const h = sim.terrain.heights, keep = [], reach = idiv(box.w + box.d, 2) + 8 * M;
  for (const b of sim.near(box.x, box.z, reach + FAR, 'building')) {
    const r = idiv(b.w + b.d, 2) + STEP, edge = idiv(STEP * 1415, 1000);
    const [i0, i1, j0, j1] = [b.x - r, b.x + r, b.z - r, b.z + r].map((v) => Math.max(0, Math.min(GRID - 1, Math.round(v / STEP))));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (edgeDist(b, i * STEP, j * STEP) <= edge) keep.push([j * GRID + i, h[j * GRID + i]]);
  }
  return keep;
}

// ---------- walls ----------

const isLine = (b) => !!BUILDINGS[b.type].line;
/** Piece of an own wall at a place, where a gate can go in. */
export function pieceAt(sim, god, x, z) {
  let best = null, bd = WALL.gateSnap + 1;
  for (const b of sim.near(x, z, FAR, 'building')) if (isLine(b) && sim.get(b.town)?.god === god) { const d = edgeDist(b, x, z); if (d < bd) { best = b; bd = d; } }
  return best;
}
/** The pieces of a straight wall, each about 10 m long and reaching a little into the next. @returns {{ x: number, z: number, rot: number, w: number, d: number }[]} */
export function wallPieces(type, x0, z0, x1, z1) {
  const len = dist(x0, z0, x1, z1), n = Math.max(1, Math.round(len / WALL.piece)), rot = wrap(heading(x1 - x0, z1 - z0) - 1024), out = [];
  for (let k = 0; k < n; k++) out.push({ x: x0 + idiv((x1 - x0) * (2 * k + 1), 2 * n), z: z0 + idiv((z1 - z0) * (2 * k + 1), 2 * n), rot, w: idiv(len, n) + WALL.lap, d: BUILDINGS[type].d });
  return out;
}
/** Can a wall be drawn here, also outside the influence but not on the land of another god? @returns {string|null} error code */
export function checkWall(sim, god, type, x0, z0, x1, z1) {
  if (!Object.hasOwn(BUILDINGS, type) || !BUILDINGS[type].line) return 'err.build.type';
  if (![x0, z0, x1, z1].every(Number.isSafeInteger)) return 'err.number';
  const land = sim.terrain;
  if (!land.inside(x0, z0) || !land.inside(x1, z1)) return 'err.build.water';
  const len = dist(x0, z0, x1, z1);
  if (len < WALL.minLength || len > WALL.maxLength) return 'err.wall.length';
  if (!unlocked(sim, god, type)) return 'err.build.locked';
  if (!townNear(sim, god, x0, z0)) return 'err.build.town';
  for (const p of wallPieces(type, x0, z0, x1, z1)) {
    let steep = false, block = null, near = false;
    for (let k = -4; k <= 4; k++) {
      const o = rotate(idiv(p.w * k, 8), 0, p.rot), x = p.x + o.x, z = p.z + o.z, ruler = rulerOf(sim, x, z);
      if (!land.inside(x, z) || land.isWater(x, z)) return 'err.build.water';
      if (ruler >= 0 && ruler !== god) return 'err.build.influence';
      steep ||= land.slopeAt(x, z) > WALL.maxSlope;
    }
    if (steep) return 'err.build.slope';
    const own = idiv(p.w + p.d, 2);
    sim.grid.scan(p.x, p.z, own + FAR + WALL.doors, 'building', (b) => {
      if (isLine(b) || b.type === 'gate') {
        const turn = wrap(b.rot - p.rot) % 2048, along = Math.min(turn, 2048 - turn) < WALL.sameTurn;
        if (along && dist2(b.x, b.z, p.x, p.z) < WALL.same * WALL.same) block = 'err.build.space';
        return;
      }
      if (overlaps(p, b)) block = 'err.build.space'; else near ||= overlaps(p, b, WALL.doors);
    });
    if (block) return block;
    sim.grid.scan(p.x, p.z, own + 4 * M, undefined, (e) => {
      if (e.kind === 'mine' ? edgeDist(p, e.x, e.z) < 3 * M : e.kind === 'rock' && loose(e) && edgeDist(p, e.x, e.z) < idiv(PHYSICS.radius.rock * e.size, 1000)) block = 'err.build.rock';
    });
    if (block) return block;
    if (near && !doorFree(sim, { type, ...p })) return 'err.build.door';
  }
  return null;
}
/** Begin a wall: every piece is a site of its own and stands on the ground as it is. */
function startWall(sim, { god, building: type = 'wall', x0, z0, x1, z1 }) {
  const town = townNear(sim, god, x0, z0), { h } = BUILDINGS[type];
  for (const p of wallPieces(type, x0, z0, x1, z1)) {
    const b = sim.add({ kind: 'building', type, town: town.id, x: p.x, z: p.z, rot: p.rot, w: p.w, d: p.d, h, hp: siteHp(type), variant: sim.rng.int(8), site: newSite() });
    touch(sim);
    clearGround(sim, b);
    sim.emit('buildStart', { id: b.id, building: type, town: town.id, god });
  }
}
/** A gate takes the place of a piece of wall, whose stones are left lying. */
function openGate(sim, wall) {
  const { x, z, rot, w, d, variant } = wall, town = sim.get(wall.town), back = refundOf(wall);
  clear(sim, wall);
  const b = sim.add({ kind: 'building', type: 'gate', town: town.id, x, z, rot, w, d: Math.max(d, BUILDINGS.gate.d), h: BUILDINGS.gate.h, hp: siteHp('gate'), variant, site: newSite() });
  touch(sim);
  for (const res of ['wood', 'ore']) leave(sim, b, res, back[res] - deposit(sim, town, res, back[res]));
  sim.emit('buildStart', { id: b.id, building: 'gate', town: town.id, god: town.god });
}

/** Trees and piles in the way are cleared, their material goes into the site. */
function clearGround(sim, b) {
  const found = { food: 0, wood: 0, ore: 0 };
  for (const e of sim.near(b.x, b.z, idiv(b.w + b.d, 2) + 2 * M)) {
    if ((e.kind !== 'tree' && e.kind !== 'pile') || !loose(e) || edgeDist(b, e.x, e.z) > (e.kind === 'tree' ? 600 : 0)) continue;
    if (e.kind === 'tree') found.wood += woodLeft(e); else found[e.res] += e.amount;
    sim.remove(e);
  }
  for (const res in found) leave(sim, b, res, found[res] - supply(b, res, found[res]));
}

/** Begin a building: clear the ground and protect neighbouring foundations. The wood of trees and piles in the way goes into the site. */
export function startSite(sim, town, type, x, z, rot, { w = BUILDINGS[type].w, d = BUILDINGS[type].d } = {}) {
  const box = { x, z, w, d, rot }, keep = type === 'field' ? [] : neighbourGround(sim, box), fert = type === 'field' ? { fert: fertility(sim, x, z) } : {};
  const b = addBuilding(sim, town, type, x, z, rot, { site: newSite(), hp: siteHp(type), w, d, ...fert });
  for (const [k, y] of keep) sim.terrain.heights[k] = y;
  clearGround(sim, b);
  sim.emit('buildStart', { id: b.id, building: type, town: town.id, god: town.god });
  return b;
}

/** Lay a resource down beside a building, on dry ground. */
function leave(sim, b, res, amount) {
  if (amount <= 0) return;
  for (let k = 0; k < 8; k++) { const s = around(b, k); if (sim.terrain.inside(s.x, s.z) && !sim.terrain.isWater(s.x, s.z)) { dropResource(sim, res, amount, s.x, s.z); return; } }
  dropResource(sim, res, amount, b.x, b.z);
}

/** Take a building away. */
function clear(sim, b) { sim.remove(b); touch(sim); }

/** Harm a building; at 0 it collapses into rubble. The centre of a town never falls. @param {number} [by] god or −1 @returns {boolean} destroyed */
export function damage(sim, b, amount, by = -1) {
  if (amount <= 0 || sim.get(b.id) !== b || allied(sim, by, sim.get(b.town)?.god)) return false;
  const last = b.type === 'centre' ? 1 : 0, was = b.hp;
  b.hp = Math.max(last, b.hp - amount);
  sim.emit('damaged', { id: b.id, building: b.type, town: b.town, amount: was - b.hp, hp: b.hp, by });
  if (b.hp > 0) return false;
  const parts = b.site ? [b.site] : [{ wood: costOf(b, 'wood'), ore: costOf(b, 'ore') }, b.repair, b.grow].filter(Boolean);
  const { id, type, town, x, z, w, d, h, rot, variant } = b;
  clear(sim, b);
  for (const res of ['wood', 'ore']) {
    const n = idiv(parts.reduce((s, q) => s + q[res], 0) * BUILD.rubble, 1000), o = rotate(res === 'wood' ? -1500 : 1500, 0, rot);
    if (n) dropResource(sim, res, n, x + o.x, z + o.z);
  }
  sim.emit('destroyed', { id, building: type, town, x, z, w, d, h, rot, variant, by });
  return true;
}

/** What demolishing gives back: half of the cost by condition; from a site everything that was delivered. */
export function refundOf(b) {
  const out = {};
  for (const res of ['wood', 'ore']) out[res] = b.site ? b.site[res] : idiv(costOf(b, res) * BUILD.refund * b.hp, 1000 * maxHp(b)) + (b.repair?.[res] ?? 0) + (b.grow?.[res] ?? 0);
  return out;
}

/** Fill sites and stores of the god at a place; what goes straight into a site is partly wasted. @returns {number} what was taken */
export function fill(sim, god, res, amount, x, z) {
  const close = [];
  for (const b of sim.near(x, z, FAR + WORK.pourReach, 'building')) {
    if (sim.get(b.town)?.god !== god) continue;
    const d = edgeDist(b, x, z);
    if (!b.vines && d <= WORK.pourReach) close.push({ b, d });
  }
  close.sort((p, q) => p.d - q.d || p.b.id - q.b.id);
  let left = amount;
  let lost = 0;
  for (const { b } of close) if (left > 0) { const { taken, wasted } = pourIn(b, res, left); left -= taken; lost += wasted; }
  if (lost) sim.emit('wasted', { res, amount: lost, god, x, z });
  for (const { b } of close) if (left > 0 && !b.site && BUILDINGS[b.type].store) left -= deposit(sim, sim.get(b.town), res, left);
  return amount - left;
}

/** Things set down at a site or store go in: piles, trees as wood, rocks as ore. */
function takeIn(sim, { id, god }) {
  const e = sim.get(id);
  if (!e || !loose(e)) return;
  const res = e.kind === 'pile' ? e.res : e.kind === 'tree' ? 'wood' : e.kind === 'rock' ? 'ore' : '';
  if (!res) return;
  const all = e.kind === 'pile' ? e.amount : e.kind === 'tree' ? woodLeft(e) : e.ore, n = fill(sim, god, res, all, e.x, e.z);
  if (!n) return;
  sim.remove(e);
  dropResource(sim, res, all - n, e.x, e.z);
  sim.emit('stored', { res, amount: n, god, x: e.x, z: e.z, ...(e.named ? { pile: e.named } : {}) });
}

/** Is the target a building of the god within the influence? */
function ownError(sim, cmd) {
  const b = sim.get(cmd.target);
  if (b?.kind !== 'building' || sim.get(b.town)?.god !== cmd.god) return 'err.build.target';
  return isLine(b) || b.type === 'gate' || mayAct(sim, cmd.god, b.x, b.z) ? null : 'err.influence';
}

export default {
  id: 'build',
  commands: {
    build: {
      check: (sim, cmd) => checkPlace(sim, cmd.god, cmd.building, cmd.x, cmd.z, cmd.rot ?? 0, cmd.w, cmd.d),
      run(sim, cmd) {
        const wall = cmd.building === 'gate' ? pieceAt(sim, cmd.god, cmd.x, cmd.z) : null;
        if (wall) { openGate(sim, wall); return; }
        startSite(sim, townNear(sim, cmd.god, cmd.x, cmd.z), cmd.building, cmd.x, cmd.z, wrap(cmd.rot ?? 0), drawnSize(cmd.building) ? { w: cmd.w, d: cmd.d } : {});
      },
    },
    /** A straight wall { x0, z0, x1, z1, building?: 'wall' | 'strongWall' } in pieces of about 10 m */
    wall: {
      check: (sim, cmd) => checkWall(sim, cmd.god, cmd.building ?? 'wall', cmd.x0, cmd.z0, cmd.x1, cmd.z1),
      run: startWall,
    },
    demolish: {
      check: (sim, cmd) => ownError(sim, cmd) ?? (sim.get(cmd.target).type === 'centre' ? 'err.build.centre' : null),
      run(sim, cmd) {
        const b = sim.get(cmd.target), town = sim.get(b.town), back = refundOf(b);
        clear(sim, b);
        for (const res of ['wood', 'ore']) leave(sim, b, res, back[res] - deposit(sim, town, res, back[res]));
        sim.emit('demolished', { id: b.id, building: b.type, town: b.town, x: b.x, z: b.z, w: b.w, d: b.d, h: b.h, rot: b.rot, god: cmd.god, ...(b.deed ? { deed: b.deed } : {}), ...back });
      },
    },
    /** One storey more on a highrise { target }: costs and work of a storey; people go on living in it */
    addStorey: {
      check(sim, cmd) {
        const code = ownError(sim, cmd), b = sim.get(cmd.target);
        if (code) return code;
        const most = BUILDINGS[b.type].storeys;
        if (!most) return 'err.build.storey';
        if (!unlocked(sim, cmd.god, b.type)) return 'err.build.locked';
        if (b.vines || b.site || b.grow || isDamaged(b)) return 'err.build.unfinished';
        return b.storeys >= most ? 'err.build.highest' : null;
      },
      run(sim, cmd) { const b = sim.get(cmd.target); b.grow = newSite(); b.repair = undefined; touch(sim); sim.emit('storeyStart', { id: b.id, town: b.town, god: cmd.god }); },
    },
  },
  tick(sim) {
    // The hand runs before: its events of this step are here
    for (const e of [...sim.events]) if (e.type === 'setDown' && !e.shaken) takeIn(sim, e);
    // Builders and creatures only raise the numbers
    const known = (sim.cache.sites ??= new WeakMap());
    for (const b of sim.list('building')) {
      const s = b.site || b.grow || b.repair;
      if (!s) continue;
      // Nothing new since the last look: nothing to settle
      const sum = s.work * 1e5 + s.wood + s.ore;
      if (known.get(s) === sum) continue;
      settleWork(sim, b);
      known.set(s, s.work * 1e5 + s.wood + s.ore);
    }
  },
  pour: fill,
  impact(sim, body, hit, speed) {
    if (hit?.kind !== 'building' || speed < IMPACT.minSpeed) return;
    const mass = massOf(body);
    if (mass >= IMPACT.minMass) damage(sim, hit, idiv(mass * speed, IMPACT.divisor), sim.sys.physics.bodies[body.id]?.by ?? -1);
  },
};
