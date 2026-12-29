// Land 1, the beach: world.py and mission.py (docs/SKRIPTE.md), and the deeds that move Mira, her creature and the two households.

import { WORK } from '../../data/resources.js';
import { M, dist, dist2, idiv, rotate, toward } from '../../fixed.js';
import { BEACH as B } from '../../data/lands/beach.js';
import { walkTo, walkable } from '../../nav.js';
import { doorOf, face, isAdult, isDone, isFree } from '../../town.js';
import { assign } from '../../work/crew.js';
import { findPlace, hasRoom } from '../../work/places.js';
import { edgeDist } from '../../work/shape.js';
import { scriptLand } from '../../scripting/land.js';
import { placeOf, thing } from '../../systems/goals/world.js';
import { inInfluence } from '../../systems/influence.js';
import { addRelic } from '../../systems/relics.js';
import { named } from '../../systems/people.js';
import { interrupt } from '../../systems/people/life.js';
import { finishRow } from '../cast.js';
import { openGround } from '../parts.js';

/** Nobody is called away from these */
const BUSY = new Set(['down', 'flee', 'held']);
const ready = (p) => !!p && isFree(p) && !p.platoon && !BUSY.has(p.act);
/** Off to a place; whoever is there already stays as it is. @returns {boolean} on the way */
function send(sim, p, { x, z }, near = 2 * M) {
  if (!ready(p) || dist2(p.x, p.z, x, z) <= near * near) return false;
  interrupt(sim, p);
  if (!walkTo(sim, p, x, z, { near }) || !p.path) return false;
  Object.assign(p, { act: 'wander', anim: 'walk', step: 0, aim: 0, until: 0 });
  return true;
}
/** Stands there for so many ticks and does this */
function stay(sim, p, ticks, anim = 'stand') {
  if (!ready(p)) return;
  if (p.act !== 'wait') { interrupt(sim, p); Object.assign(p, { act: 'wait', step: 1 }); }
  p.anim = anim; p.until = sim.tick + ticks;
}
const villaOf = (w, i) => thing(w, `tag:hearth${i}`);
const mira = (w) => named(w.sim, 'mira');
/** The creature keeps to Mira, as long as nobody else has tied it */
const heels = (w) => { const m = mira(w), l = w.creature?.leash; return !!m && !!l && !l.laid && l.target === m.id; };

// ---------- what a request is about, and where that belongs ----------
// Only the picture and the UI ask for it (questsOf): { id, x, z, to?: 1, r? }, all in mm. Whatever is let go inside of r counts.

const point = (id, e, more = {}) => (e ? [{ id, x: e.x, z: e.z, ...more }] : []);
/** … as long as nobody holds it */
const loose = (id, e) => (e && isFree(e) ? point(id, e) : []);
const own = (w, type, fits = isDone) => { const t = placeOf(w, 'town'); return w.sim.list('building').find((b) => b.town === t?.id && b.type === type && fits(b)) ?? null; };
/** So far around the middle of a building something let go is within `far` of its walls */
const around = (b, far) => idiv(Math.min(b.w, b.d), 2) + far;
/** The closest grown tree the hand can take */
function treeOf(w) {
  const t = placeOf(w, 'town');
  return t && w.sim.nearest(t.x, t.z, B.woods, 'tree', (e) => isFree(e) && !e.named && e.size > B.grown && inInfluence(w.sim, w.me, e.x, e.z));
}
const store = (w) => { const b = own(w, 'centre'); return point('centre', b, b && { to: 1, r: around(b, WORK.pourReach) }); };
/** Beside a corner of the altar, not on it: there people are sacrificed, and so is who hangs before the bowl on the screen (game/aim.js), so it lies as far out as prayers
 *  are taken up. And not where the centre begins, which sends them away again: the corner across from it, the one towards the beach */
function prayers(w) {
  const b = own(w, 'altar'), c = own(w, 'centre'), r = B.prayers;
  if (!b) return [];
  // 5 of 7: a little more than half the square root of two, so that the far rim still counts
  const out = idiv((WORK.discipleNear - r) * 5, 7), corners = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([i, k]) => { const o = rotate(i * (idiv(b.w, 2) + out), k * (idiv(b.d, 2) + out), b.rot); return { x: b.x + o.x, z: b.z + o.z }; });
  if (c) corners.sort((p, q) => edgeDist(c, q.x, q.z) - edgeDist(c, p.x, p.z));
  // the two far ones are about equally far
  return point('altar', corners[0].z >= corners[1].z ? corners[0] : corners[1], { to: 1, r });
}
const works = (w, job) => w.sim.list('person').some((p) => p.disciple && p.job === job && p.town === placeOf(w, 'town')?.id);
const square = (w) => point('square', placeOf(w, 'Psquare'), { to: 1, r: B.square });
const guides = {
  t1: (w) => [...loose('table', thing(w, 'relic:table')), ...square(w)],
  t2(w) { const { holds } = w.god.hand, e = holds && w.sim.get(holds); return [...(e && (e.kind === 'tree' || e.res === 'wood') ? [] : point('tree', treeOf(w))), ...store(w)]; },
  t3(w) { const b = own(w, 'villa', (v) => !!v.site); return point('site', b, b && { to: 1, r: around(b, WORK.pourReach) }); },
  t4: (w) => point('creature', w.creature),
  t5: (w) => [...(works(w, 'farmer') ? [] : point('field', own(w, 'field'), { to: 1, r: 8 * M })), ...(works(w, 'forester') ? [] : point('woods', treeOf(w), { to: 1, r: 6 * M }))],
  t6: prayers,
  q1: (w) => [...loose('bero', named(w.sim, 'bero')), ...point('hill', placeOf(w, 'Phill'), { to: 1 })],
  q2(w) { const s = placeOf(w, 'Pslab'), e = s && w.sim.nearest(s.x, s.z, 40 * M, 'rock', isFree); return [...point('slab', e), ...point('oven', placeOf(w, 'Poven'), { to: 1, r: 8 * M })]; },
  q3: (w) => [...loose('dish', thing(w, 'relic:dish')), ...point('creature', w.creature, { to: 1, r: 8 * M })],
};

export default scriptLand('beach', {
  more: { guides },
  acts: {
    // ---------- people ----------
    /** go(mira,who:oda): she runs there, unless the player has given her a task */
    go(w, [key, place]) { const p = placeOf(w, place), who = named(w.sim, key); if (p && !who?.disciple) send(w.sim, who, p); },
    /** stay(mira,altar,pray): … and stays there for the next seconds */
    stay(w, [key, place, anim = 'stand']) {
      const o = placeOf(w, place), p = named(w.sim, key), r = 5 * M + (o?.d ? idiv(o.d, 2) : 0);
      if (!o || !ready(p) || p.act === 'sleep' || p.act === 'eat') return;
      if (dist2(p.x, p.z, o.x, o.z) > r * r) { if (!p.path) send(w.sim, p, o, r); return; }
      stay(w.sim, p, 30, anim);
      if (p.x !== o.x || p.z !== o.z) face(p, o.x, o.z);
    },

    /** The harvest has begun: some of the free people work on the field, nobody's disciples */
    crew(w) {
      const { sim } = w, t = placeOf(w, 'town'), all = [...sim.all('person')].filter((p) => p.town === t?.id), f = [...sim.all('building')].find((b) => b.town === t?.id && b.type === 'field' && !b.site);
      let n = all.filter((p) => p.job === 'farmer' && p.place).length;
      if (f) for (const p of all) if (n < B.crew && !p.named && !p.disciple && p.job !== 'farmer' && ready(p) && isAdult(sim, p) && hasRoom(sim, p, 'farmer', f)) { interrupt(sim, p); assign(sim, p, 'farmer', f); n++; }
    },

    // ---------- the creature ----------
    /** It sleeps where it is until it is woken */
    nap(w) { const c = w.creature; if (c && !c.act) { c.needs.rest = Math.min(c.needs.rest, 300); c.order = { deed: 'sleep', target: 0, x: c.x, z: c.z }; } },
    wake(w) { const c = w.creature; if (c) c.needs.rest = 1000; },
    /** From now on it follows Mira … */
    invite(w) { const c = w.creature, m = mira(w); if (c && m && !c.leash?.laid) c.leash = { target: m.id, x: m.x, z: m.z, r: B.heel, unseen: 1 }; },
    /** … until it may go where it likes. What the player has arranged meanwhile stays. */
    free(w) { if (heels(w)) w.creature.leash = null; },
    /** Whenever Mira stands still it sits down beside her; the second time in the lesson, the row seated is done */
    heel(w) {
      const { sim } = w, c = w.creature, m = mira(w);
      if (!c || !m) return;
      const near = w.rows.lesson?.s === 2 && !c.beside ? B.close : B.beside, sits = heels(w) && isFree(m) && !m.path && !m.door && !c.act && !c.order && !c.grip && !c.look && c.needs.food >= B.hungry && dist(c.x, c.z, m.x, m.z) <= near;
      if (!sits) {
        if (c.beside) delete c.beside;
        // During the lesson it has eyes for nothing else: it waits until she has stopped and trots after her
        const { lesson, t4 } = w.rows;
        if (!heels(w) || lesson?.s !== 2 || t4?.s === 2 || c.act || c.order || c.grip || c.needs.food < B.hungry || !isFree(m) || m.act === 'sleep') return;
        if (m.path) { c.anim = 'idle'; c.until = sim.tick + 8; } else if (dist(c.x, c.z, m.x, m.z) > near) c.order = { deed: 'go', target: 0, x: m.x, z: m.z };
        return;
      }
      if (!c.beside) { c.beside = sim.tick; face(c, m.x, m.z); if (w.rows.lesson?.s === 2 && (c.sat = (c.sat ?? 0) + 1) === 2) finishRow(w, 'seated'); }
      c.anim = 'sit'; c.until = sim.tick + 8;
    },
    /** Mira stands, walks a few steps, stands again */
    stroll(w) {
      const { sim } = w, m = mira(w), c = w.creature, t = placeOf(w, 'town');
      if (!m || !c || !heels(w) || m.path || m.act === 'sleep') return;
      // only after it has sat down beside her, and never into the sea
      if (!c.beside || sim.tick - c.beside < 25) { stay(sim, m, 60); return; }
      const far = dist(m.x, m.z, t.x, t.z), to = far > 2 * B.steps ? toward(m, t, B.steps) : { x: m.x + B.steps, z: m.z };
      if (walkable(sim, to.x, to.z)) send(sim, m, to, M);
    },

    // ---------- firewood ----------
    /** A stack before the door of each of the two villas; only the hand takes it, and only as a whole */
    firewood(w) {
      for (const i of [1, 2]) {
        const b = villaOf(w, i);
        if (!b || b.hearth) continue;
        const d = doorOf(b);
        b.hearth = 1;
        w.sim.add({ kind: 'pile', ...openGround(w.sim, d.x, d.z), res: 'wood', amount: B.firewood, kept: b.id, named: `firewood${i}` });
      }
    },
    /** cold(1): this household has lost its fire */
    cold(w, [i]) { const b = villaOf(w, i); if (b) { b.cold = w.sim.tick + B.cold; w.sim.emit('hearthOut', { id: b.id, x: b.x, z: b.z }); } },
    /** gather(1): its people go to Oda's stove and stay there */
    gather(w, [i]) {
      const { sim } = w, b = villaOf(w, i), o = placeOf(w, 'Poven');
      if (!b || !o) return;
      for (const p of [...sim.all('person')]) {
        if (p.home !== b.id || p.disciple || !ready(p) || p.act === 'eat') continue;
        if (dist2(p.x, p.z, o.x, o.z) > 6 * M * 6 * M) { if (p.act !== 'wander' || !p.path) send(sim, p, o, 5 * M); } else stay(sim, p, 50);
      }
    },

    // ---------- the crossing ----------
    /** serve(dish,1): it stands beside the table from now on, so many metres aside */
    serve(w, [key, aside]) { const t = thing(w, 'relic:table'), p = t && openGround(w.sim, t.x + Number(aside) * M, t.z + 4 * M); if (p) addRelic(w.sim, key, p.x, p.z); },
    /** The creature is full, and remembers where its food stands */
    feed(w) {
      const c = w.creature;
      if (!c) return;
      c.needs.food = Math.max(c.needs.food, B.sated);
      c.lean['eat.food'] = Math.min(100, (c.lean['eat.food'] ?? 0) + B.taught);
    },
    /** The basket is open: what was put aside for the crossing is gone at once */
    feast(w) {
      const t = placeOf(w, 'town');
      if (t) t.stock.food = Math.max(0, t.stock.food - B.basket);
      if (w.creature) w.creature.needs.food = 1000;
    },
    /** eats(): it goes to what was set before it and eats, for as long as this is said */
    eats(w) {
      const { sim } = w, c = w.creature, e = thing(w, w.rows.q3?.way === 'q3.b' ? 'relic:ration' : 'relic:dish');
      if (!c || !e || c.grip || !isFree(e)) return;
      if (dist(c.x, c.z, e.x, e.z) > B.reach) { if (!c.path && !c.order) c.order = { deed: 'go', target: 0, x: e.x, z: e.z }; return; }
      // Whatever it had set out to do can wait: an order alone would only come after it
      if (c.act && c.act !== 'go') { if (c.holds || c.carry) { c.order = { deed: 'go', target: 0, x: c.x, z: c.z }; return; } Object.assign(c, { act: '', thought: '', target: 0, step: 0, path: null, leg: null, order: null }); }
      face(c, e.x, e.z); c.anim = 'eat'; c.until = sim.tick + 8;
    },
    /** The plate for the oven */
    plate(w) {
      const o = placeOf(w, 'Poven'), e = o && w.sim.nearest(o.x, o.z, 9 * M, 'rock', (r) => isFree(r));
      if (e) w.sim.remove(e);
    },
    /** climbs(roofer): as soon as Bero is at work on a house by himself, that row is done */
    climbs(w, [id]) {
      const { sim } = w, p = named(sim, 'bero');
      if (!ready(p)) return;
      if (sim.get(p.place)?.site && p.act === 'work') { finishRow(w, id); return; }
      // Without a site he may have gone back to ordinary work. Leave any new assignment by the player alone.
      if (!p.town || p.disciple || p.carry || p.job === 'builder' || p.act === 'sleep') return;
      const site = findPlace(sim, p, sim.get(p.town), 'builder', p.x, p.z, WORK.reach);
      if (site?.site) { interrupt(sim, p); assign(sim, p, 'builder', site); }
    },
    /** hush(oda,t5): whoever has taken over a task has no praise for this step */
    hush(w, [key, step]) { const line = `l${w.def.no}.${step}`, own = w.own, told = own.told ?? [], quiet = !!named(w.sim, key)?.disciple; if (quiet !== told.includes(line)) own.told = quiet ? [...told, line] : told.filter((l) => l !== line); },

    /** Mira's luggage waits beside the table, not under it */
    pack(w) {
      const t = thing(w, 'relic:table'), e = thing(w, 'relic:luggage');
      if (!t || !e) return;
      const p = openGround(w.sim, t.x - 5 * M, t.z + 2 * M);
      w.sim.move(e, p.x, p.z);
      e.home = [p.x, p.z];
    },
    /** leap(low): a fish leaps beside the tree that has just gone into the sea, or only shows its back */
    leap(w, [low]) { const e = w.sim.events.find((v) => v.type === 'splash') ?? w.god.hand; w.sim.emit('fishLeaps', { god: w.me, x: e.x, z: e.z, ...(low ? { low: 1 } : {}) }); },
    /** eager(leapt): … and does so already while the next tree still hangs above the water */
    eager(w, [id]) {
      const { x, z } = w.god.hand;
      if (!w.sim.terrain.isWater(x, z)) return;
      w.sim.emit('fishLeaps', { god: w.me, x, z }); w.god.flags = { ...w.god.flags, fish: 1 }; finishRow(w, id);
    },
  },
});
