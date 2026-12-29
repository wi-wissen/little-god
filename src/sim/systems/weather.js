// The course of the weather, the same for all gods; what it does: ../weather.js. Read it through sim.weather:
//   { kind: 'clear'|'cloudy'|'rain'|'storm'|'fog'|'snow', strength: 0 … 1000, wind: { dir: 0 … 4095, speed: mm/s }, since, until: ticks }
// strength rises from 0, stays, and falls back to 0 before the next kind begins. For 'clear' it means drought. The wind blows towards dir
// (0 = +z, as rot of the entities).
//
// It has a random generator of its own, seeded with the game: what the sky does never shifts the luck of the people below.
// Also saved: rng, top: strength at its height, n: place in the plan, aim: wind that is coming, flash: tick of the next lightning.
//
// Events: weather { kind, strength, ticks } when a new one begins; lightning { x, z, id: tree that burns or 0 }.

import { CLIMATE, WEATHER as W } from '../data/weather.js';
import { isHidden } from '../data/trifles.js';
import { M, TURN, clamp, idiv, wrap } from '../fixed.js';
import { Rng } from '../rng.js';
import { SIZE } from '../terrain.js';
import { edgeDist } from '../work/shape.js';
import { kindle } from './fire.js';

/** Use the own generator; its state stays in the save. */
function lots(s, fn) { const r = new Rng(0); r.setState(s.rng); const v = fn(r); s.rng = r.getState(); return v; }
const between = (r, [a, b]) => r.range(a, b);

function pick(r, mix, last) {
  const list = Object.entries(mix).filter(([k]) => k !== last);
  let n = r.int(list.reduce((sum, [, w]) => sum + w, 0));
  for (const [k, w] of list) if ((n -= w) < 0) return k;
  return list[0][0];
}

function next(sim, s) {
  const c = CLIMATE[sim.land];
  if (!c) return;
  lots(s, (r) => {
    let kind, top, ticks;
    if (c.plan) { const p = c.plan[s.n % c.plan.length]; kind = p.kind; top = p.strength; ticks = p.ticks; }
    else {
      kind = s.n ? pick(r, c.mix, s.kind) : 'clear';
      const k = W.kinds[kind], dry = kind === 'clear' && s.n > 0 && r.int(1000) < W.drought.chance;
      top = between(r, dry ? W.drought.strength : k.strength); ticks = between(r, k.ticks);
    }
    s.n++;
    Object.assign(s, { kind, top, strength: 0, since: sim.tick, until: sim.tick + ticks, flash: sim.tick + W.fade });
    s.aim = { dir: wrap(s.wind.dir + r.range(-700, 700)), speed: between(r, W.kinds[kind].wind) };
  });
  sim.emit('weather', { kind: s.kind, strength: s.top, ticks: s.until - s.since });
}

function blow(s) {
  const g = W.gust, { wind, aim } = s, half = TURN >> 1, turn = wrap(aim.dir - wind.dir + half) - half;
  wind.speed += clamp(aim.speed - wind.speed, -g.speed, g.speed);
  wind.dir = wrap(wind.dir + clamp(turn, -g.turn, g.turn));
}

function flash(sim, s) {
  const b = W.bolt;
  if (s.kind !== 'storm' || s.strength < b.from || sim.tick < s.flash) return;
  lots(s, (r) => {
    s.flash = sim.tick + between(r, b.every);
    let x = r.int(SIZE), z = r.int(SIZE), id = 0;
    const trees = sim.list('tree').filter((t) => !isHidden(t));
    if (trees.length && r.int(b.hits) === 0) {
      const t = trees[r.int(trees.length)];
      const free = !sim.near(t.x, t.z, b.away + 33 * M, 'building').some((h) => edgeDist(h, t.x, t.z) < b.away) && !sim.near(t.x, t.z, b.away, 'person').some((p) => !isHidden(p));
      if (free && t.heldBy === undefined && !t.fly && !t.uprooted && kindle(sim, t)) ({ x, z, id } = t);
    }
    sim.emit('lightning', { x, z, id });
  });
}

function fresh(sim) {
  const r = new Rng((sim.seed ^ 0x5bd1e995) >>> 0), dir = r.int(TURN), speed = 2000;
  return { kind: 'clear', strength: 0, wind: { dir, speed }, since: 0, until: 0, top: 0, n: 0, aim: { dir, speed }, flash: 0, rng: r.getState() };
}

export default {
  id: 'weather',
  init: fresh,
  /** Games saved before this system existed: the first weather begins now */
  load(sim) { if (!sim.sys.weather) { const s = (sim.sys.weather = fresh(sim)); s.since = s.until = sim.tick; } },
  tick(sim) {
    const s = sim.sys.weather;
    if (sim.tick >= s.until) next(sim, s);
    if (!CLIMATE[sim.land]) return;
    s.strength = idiv(s.top * clamp(Math.min(sim.tick - s.since, s.until - sim.tick), 0, W.fade), W.fade);
    if (sim.tick % 10 === 0) blow(s);
    flash(sim, s);
  },
};
