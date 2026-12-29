// Volcanic land (rule R9 of docs/KAMPAGNE.md): ash rain slows the fields until water washes them, vents scald, lava runs along
// fixed courses. Only in lands with volcano: { x, z, vents: [{ x, z }], lanes: { name: [[x, z], …] }, dry?: 1 without ash }, all in mm.
//
// Saved: { from, until: ash rain, 0 = none, next: tick of the next one, clean: { field: tick until which it is clean }, soot: { field: [ripe, half steps] },
//   shut: [0|1 per vent], calm: no lava before this tick, rich: permille more on all own fields, given: fields that have it, flows: [{ id, lane, from, until, cool, on: 1 told }] }
//
// Events for the renderer: ashFall { ticks }, ashLong, ashEnd, washed { id, x, z, until }, vent { n, x, z, shut }, quake { x, z, power 1 … 3, ticks },
// lava { id, lane, x, z, ticks, run }, lavaCooled { id, x, z }, lavaEnd { id, lane, x, z }. After loading ask ashOf(), ventsOf() and lavaOf().

import { ASH as A } from '../data/ash.js';
import { clamp, dist, idiv, isqrt } from '../fixed.js';
import { distanceTo } from '../terrain.js';
import { isDone, isFree } from '../town.js';
import { fertility } from '../work/fields.js';
import { edgeDist } from '../work/shape.js';
import { kindle } from './fire.js';
import { harm, isTarget } from './miracles/harm.js';
import { scare } from './people.js';

const land = (sim) => sim.def?.volcano;
const state = (sim) => (land(sim) ? sim.sys.ash : undefined);

// ---------- for lands, UI and renderer ----------

/** Let lava run along a course of the land. @param {{ ticks?: number, delay?: number }} [o] @returns {boolean} false while the mountain is calm */
export function lava(sim, lane, { ticks = A.lava.ticks, delay = 0 } = {}) {
  const s = state(sim);
  if (!s || !land(sim).lanes?.[lane] || sim.tick + delay < s.calm) return false;
  s.flows = s.flows.filter((f) => f.lane !== lane);
  s.flows.push({ id: ++s.count, lane, from: sim.tick + delay, until: sim.tick + delay + ticks, cool: 0 });
  return true;
}
/** No lava for a while; what runs already grows cold. */
export function calm(sim, ticks) {
  const s = state(sim);
  if (!s) return;
  s.calm = Math.max(s.calm, sim.tick + ticks);
  for (const f of s.flows) f.until = Math.min(f.until, sim.tick);
}
/** The mountain trembles; harmless. @param {1|2|3} [power] */
export function quake(sim, power = 1) { const v = land(sim); if (v) sim.emit('quake', { x: v.x, z: v.z, power, ticks: 30 * power }); }
/** All fields of the player bear more, permille, also those still to come. */
export function enrich(sim, more) { const s = state(sim); if (s) { s.rich = more; s.given = []; } }

/** Ash rain now? { falls: 0|1, from, until } */
export const ashOf = (sim) => { const s = state(sim); return s?.until ? { falls: 1, from: s.from, until: s.until } : { falls: 0, from: 0, until: 0 }; };
/** [{ x, z, shut: 0|1 }] */
export const ventsOf = (sim) => (state(sim) ? (land(sim).vents ?? []).map((v, n) => ({ x: v.x, z: v.z, shut: sim.sys.ash.shut[n] ?? 0 })) : []);
/** Running lava: [{ id, lane, points: the part that is covered by now, reach: permille, left: ticks }] */
export const lavaOf = (sim) => (state(sim)?.flows ?? []).filter((f) => sim.tick >= f.from).map((f) => ({ id: f.id, lane: f.lane, ...covered(sim, f), left: f.until - sim.tick }));
/** Does this field lie under fresh ash? */
export const sooty = (sim, b) => !!ashOf(sim).falls && (sim.sys.ash.clean[b.id] ?? 0) <= sim.tick;

// ---------- ash rain ----------

function weather(sim, s) {
  const r = A.rain;
  if (!s.until) {
    if (land(sim).dry || sim.tick < s.next) return;
    s.from = sim.tick; s.until = sim.tick + sim.rng.range(...r.ticks);
    sim.emit('ashFall', { ticks: s.until - sim.tick });
  } else if (sim.tick >= s.until) {
    s.from = 0; s.until = 0; s.next = sim.tick + sim.rng.range(...r.pause); s.soot = {};
    sim.emit('ashEnd', {});
  } else if (sim.tick - s.from === r.long) sim.emit('ashLong', {});
}

const fieldsOf = (sim) => [...sim.all('building')].filter((b) => b.type === 'field' && isDone(b));

/** Every other step of growth is lost under ash. */
function smother(sim, s) {
  if (!s.until) return;
  for (const b of fieldsOf(sim)) {
    const old = s.soot[b.id];
    if (old && !b.crop && b.ripe > old[0] && (s.clean[b.id] ?? 0) <= sim.tick) {
      const all = (b.ripe - old[0]) * A.slow + old[1], n = idiv(all, 1000);
      b.ripe = old[0] + n; old[1] = all - n * 1000;
    }
    if (old) old[0] = b.ripe; else s.soot[b.id] = [b.ripe, 0];
  }
}
const waters = (sim) => [...sim.all('miracle')].filter((m) => m.type === 'water' && !m.air);
function wash(sim, s) {
  const rain = sim.count('miracle') ? waters(sim) : [], by = sim.events.filter((e) => e.type === 'watered');
  if (rain.length || by.length) for (const b of fieldsOf(sim)) {
    if (!rain.some((m) => edgeDist(b, m.x, m.z) <= m.r) && !by.some((e) => edgeDist(b, e.x, e.z) <= 0)) continue;
    const was = s.clean[b.id] ?? 0;
    s.clean[b.id] = sim.tick + A.wash;
    if (was <= sim.tick) sim.emit('washed', { id: b.id, x: b.x, z: b.z, until: s.clean[b.id] });
  }
}
function tidy(sim, s) {
  for (const id in s.clean) if (s.clean[id] <= sim.tick) delete s.clean[id];
  for (const id in s.soot) if (!sim.get(Number(id))) delete s.soot[id];
}
/** Better ground for own fields, once each */
function manure(sim, s) {
  for (const b of fieldsOf(sim)) if (sim.get(b.town)?.god === 0 && !s.given.includes(b.id)) { b.fert = idiv((b.fert ??= fertility(sim, b.x, b.z)) * (1000 + s.rich), 1000); s.given.push(b.id); }
}

// ---------- vents ----------

function steam(sim, s) {
  const V = A.vent;
  (land(sim).vents ?? []).forEach((v, n) => {
    const shut = sim.near(v.x, v.z, V.plug, 'rock').some(isFree) ? 1 : 0;
    if (shut !== (s.shut[n] ?? 0)) { s.shut[n] = shut; sim.emit('vent', { n, x: v.x, z: v.z, shut }); }
    if (shut) return;
    for (const p of sim.near(v.x, v.z, V.r, 'person')) if (!p.named && !p.fly && isTarget(p)) harm(sim, p, V.damage, 'volcano');
  });
}

// ---------- lava ----------

/** The part of a course the lava has reached: { points, reach } */
function covered(sim, f) {
  const all = land(sim).lanes[f.lane], reach = clamp(idiv((sim.tick - f.from) * 1000, A.lava.run), 1, 1000), points = [all[0]];
  let len = 0;
  for (let k = 1; k < all.length; k++) len += dist(...all[k - 1], ...all[k]);
  let left = idiv(len * reach, 1000);
  for (let k = 1; k < all.length && left > 0; k++) {
    const [a, b] = [all[k - 1], all[k]], d = dist(...a, ...b);
    points.push(d <= left ? b : [a[0] + idiv((b[0] - a[0]) * left, d), a[1] + idiv((b[1] - a[1]) * left, d)]);
    left -= d;
  }
  return { points, reach };
}
function burn(sim, f) {
  const L = A.lava, line = covered(sim, f), [ax, az] = line.points[0], [bx, bz] = line.points.at(-1), x = idiv(ax + bx, 2), z = idiv(az + bz, 2);
  let r = 0;
  for (const p of line.points) r = Math.max(r, isqrt((p[0] - x) ** 2 + (p[1] - z) ** 2));
  for (const m of waters(sim)) if (distanceTo(line, m.x, m.z) <= m.r + L.half) {
    f.until -= L.cool;
    if (!f.cool++) sim.emit('lavaCooled', { id: f.id, x: m.x, z: m.z });
  }
  scare(sim, bx, bz, L.scare);
  for (const e of sim.near(x, z, r + 16 * L.half)) {
    const d = distanceTo(line, e.x, e.z), wide = e.kind === 'building' ? idiv(Math.min(e.w, e.d), 2) : 0;
    if (d > L.half + wide || e.fly) continue;
    if (e.kind === 'tree') { kindle(sim, e); continue; }
    // The heart of the player's own town is never met
    if (!isTarget(e) || e.named || (e.type === 'centre' && sim.get(e.town)?.god === 0)) continue;
    harm(sim, e, e.kind === 'building' ? L.building : e.kind === 'creature' ? L.creature : L.person, 'volcano');
  }
}
function flow(sim, s) {
  for (const f of [...s.flows]) {
    const [[x, z]] = land(sim).lanes[f.lane];
    if (!f.on && sim.tick >= f.from && sim.tick < f.until) { f.on = 1; sim.emit('lava', { id: f.id, lane: f.lane, x, z, ticks: f.until - f.from, run: A.lava.run }); }
    if (sim.tick > f.from && sim.tick < f.until && (sim.tick - f.from) % A.lava.every === 0) burn(sim, f);
    if (sim.tick < f.until) continue;
    s.flows = s.flows.filter((o) => o !== f);
    if (f.on) sim.emit('lavaEnd', { id: f.id, lane: f.lane, x, z });
  }
}

const fresh = () => ({ from: 0, until: 0, next: A.rain.first, clean: {}, soot: {}, shut: [], calm: 0, rich: 0, given: [], flows: [], count: 0 });

export default {
  id: 'ash',
  init: fresh,
  /** Games saved before this system existed */
  load(sim) { sim.sys.ash ??= fresh(); },
  tick(sim) {
    const s = state(sim);
    if (!s) return;
    weather(sim, s);
    smother(sim, s);
    if (sim.tick % 10 === 0 || sim.events.some((e) => e.type === 'watered')) wash(sim, s);
    if (sim.tick % A.vent.every === 0) steam(sim, s);
    if (s.flows.length) flow(sim, s);
    if (sim.tick % 100 === 0) { tidy(sim, s); if (s.rich) manure(sim, s); }
  },
};
