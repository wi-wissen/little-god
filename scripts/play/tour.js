// The round of a player who follows the walkthrough, from land 4 on: read, side quests, raids, the creature, extra tribute, the town. What is
// special about a land stands in guide4.js … guide8.js, with the text in site/walkthrough/.

import { M, dist } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { hostile } from '../../src/sim/relations.js';
import { duelOf } from '../../src/sim/systems/duel.js';
import { menOf } from '../../src/sim/systems/army/roster.js';
import { inInfluence } from '../../src/sim/systems/influence.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { FIND, Reader } from './reader.js';
import { Steward } from './steward.js';

let seen = /** @type {any} */ (null);

export class Tour {
  /**
   * @param {{ land: string, evil?: boolean, seed?: number, limit?: number, from: any, plan: any, guard: { x: number, z: number }, onStep?: any, o?: any }} x
   * guard: where the creature waits for raids, metres; o: other numbers to try out
   */
  constructor({ land, evil = false, seed = 1, limit = 60000, from, plan, guard, onStep, o = {} }) {
    const p = new Reader(new Sim({ land, seed, options: { story: 1, from } }), { evil, limit, onStep: (s) => { for (const e of s.events) if (e.type === 'warning' && e.god === 0) this.alarm = s.tick; onStep?.(s); } });
    Object.assign(this, { p, o, evil, P: p.sim.def.places, w: new Steward(p, { ...plan, ...o }), guard: { x: guard.x * M, z: guard.z * M }, marks: [], alarm: -99999, next: 0, side: 9 * M, sheep: 0, hands: 0, ten: false, praised: false, storm: 0 });
    seen = this;
  }
  mark(s) { this.marks.push(`${this.p.minute.toFixed(1)} ${s}`); }
  won(id) { return this.p.done.some((d) => d[1] === id); }
  /** Closest rock to a place that may be used */
  rock(at, size = 0, but = 0) { const { p } = this; p.back(); return p.closest('rock', at.x, at.z, 420 * M, (e) => e.size >= size && p.loose(e) && dist(e.x, e.z, at.x, at.z) >= but * M && p.can('grab', { target: e.id })); }
  /** A rock comes down there from high up */
  hit(at, dx = 0, dz = 0) { const { p } = this, r = this.rock(at); p.wait(FIND); return !!r && p.drop(r, at.x + dx * M, at.z + dz * M, 30); }
  /** Beside the squares of these towns, now left, now right */
  scare(names, every = 450) {
    const { p } = this;
    if (p.sim.tick < this.next) return;
    this.next = p.sim.tick + every;
    for (const n of names) { const t = p.other(n), r = t && t.god !== 0 && this.rock(t); if (r) { p.wait(FIND); p.drop(r, t.x + (this.side = -this.side), t.z); } }
  }
  /** Raids are met at the edge of the town. @returns {boolean} the creature is needed */
  defend(r = 110) {
    const { p, w } = this, raid = w.foes(this.guard, r).filter((q) => { const g = p.sim.get(q.platoon)?.god; return !p.sim.relations || g !== undefined; });
    if (!raid.length && p.sim.tick - this.alarm > 1700) return false;
    // An engine shoots from farther away than the creature is tied: rocks on it, and the creature goes there
    const engine = this.engines(150)[0], swords = raid.some((q) => p.sim.get(q.platoon)?.arm !== 'catapult');
    if (engine && !swords) w.leash({ x: engine.x, z: engine.z }, 'fight'); else w.leash(this.guard, 'fight');
    if (engine && this.o.stones !== 0) for (let i = 0; i < 4 && !p.over; i++) { const e = this.engines(150)[0]; if (!e || !this.hit(e)) break; this.mark(`rock on the engine, ${e.hp} left`); }
    if (raid.length) { w.sic(raid); this.meet(raid); }
    return true;
  }
  /** The window of the fight says what the foe is about to do: every other time the answer comes in time (o.spar: every which; 0 never) */
  spar() {
    const { p } = this, every = this.o.spar ?? 2;
    for (let seen = '', n = 0; !p.over && p.creature?.fight; p.wait(3)) {
      const f = duelOf(p.sim, p.god);
      if (every && f?.answer && f.next !== seen && n++ % every === 0 && p.can('duelMove', { move: f.answer })) p.send('duelMove', { move: f.answer });
      seen = f?.next ?? '';
    }
  }
  /** Every platoon at home goes for the closest of them */
  meet(raid) {
    const { p, w } = this;
    for (const q of w.platoons().filter((e) => e.arm !== 'catapult')) {
      const foe = raid.map((e) => ({ e, d: dist(e.x, e.z, q.x, q.z) })).sort((a, b) => a.d - b.d || a.e.id - b.e.id)[0], cmd = foe && { target: q.id, at: foe.e.platoon };
      if (foe && !q.busy && q.target !== foe.e.platoon && foe.d < 160 * M && p.can('order', cmd)) { p.wait(5); p.send('order', cmd); p.wait(2); }
    }
  }
  /** A foreign creature between the own houses: the own one goes for it. @returns {boolean} */
  hunt(r = 85) {
    const { p, w } = this, c = p.creature, foe = [...p.sim.all('creature')].find((e) => e.god !== p.god && e.act !== 'faint' && dist(e.x, e.z, p.town.x, p.town.z) < r * M && hostile(p.sim, p.god, e.god));
    if (!foe || !c || c.act === 'faint') return false;
    if (c.fight) return true;
    w.post = ''; w.leash({ x: foe.x, z: foe.z }, 'fight');
    const cmd = { target: foe.id, deed: 'attack.creature' };
    if (p.can('creatureUse', cmd)) { p.send('creatureUse', cmd); p.wait(2); }
    return true;
  }
  /** Foreign engines this close to the town */
  engines(r) { const { p } = this; return [...p.sim.all('engine')].filter((e) => { const q = p.sim.get(e.platoon); return q && q.god !== p.god && dist(e.x, e.z, p.town.x, p.town.z) < r * M; }); }
  /** Where the creature works as long as nothing else calls */
  host(name, role) { const t = name === 'home' ? this.p.town : this.p.other(name); if (t) this.w.leash({ x: t.x + 6 * M, z: t.z + 14 * M }, role); }
  /** A miracle right among those who come: poured on own ground, thrown across the border. They walk on meanwhile, so it goes a little ahead of them. @returns {boolean} */
  smite(r = 130) {
    const { p, w } = this, foes = w.foes(p.town, r), near = foes.map((q) => ({ q, d: dist(q.x, q.z, p.town.x, p.town.z) })).sort((a, b) => a.d - b.d || a.q.id - b.q.id)[0];
    if (!near) return false;
    // Into the middle of the troop: hold a large formation once, then use lightning
    const men = foes.filter((q) => q.platoon === near.q.platoon), q = { x: Math.round(men.reduce((n, e) => n + e.x, 0) / men.length), z: Math.round(men.reduce((n, e) => n + e.z, 0) / men.length), act: near.q.act }, d = Math.max(1, dist(q.x, q.z, p.town.x, p.town.z));
    const own = w.platoons().some((e) => dist(e.x, e.z, q.x, q.z) < 16 * M), miracle = ['overgrowth', 'lightning'].find((k) => (k !== 'overgrowth' || (men.length >= 9 && !own && !men.some((e) => e.vines) && p.sim.gods[p.god].mana >= 9000)) && p.can('prepare', { miracle: k }));
    if (!miracle) return false;
    const on = q.act === 'fight' || d < 25 * M ? 0 : (miracle === 'overgrowth' ? 9 : 5) * M, at = { x: Math.round(q.x + ((p.town.x - q.x) * on) / d), z: Math.round(q.z + ((p.town.z - q.z) * on) / d) };
    p.back();
    if (inInfluence(p.sim, p.god, at.x, at.z)) {
      p.hand(at.x, at.z); p.send('prepare', { miracle }); p.wait(4);
      p.send('miracle', { mode: miracle === 'overgrowth' ? 'throw' : 'pour', x: at.x, y: p.sim.terrain.heightAt(at.x, at.z) + 5 * M, z: at.z, vx: 0, vy: 0, vz: 0 }); p.wait(15);
    } else if (!p.fling(at, miracle)) return false;
    this.mark(`${miracle}, ${w.foes(p.town, r).length} left`);
    return true;
  }
  /** Flags of so many people, as long as there is ore and `hands` grown-ups stay on the building sites. @returns {number} men under arms */
  levy(want, size = 20) {
    const { p, w } = this, men = w.men(), n = Math.min(size, Math.trunc(p.town.stock.ore / 20), want - men - w.platoons().reduce((a, q) => a + q.open, 0), this.hands ? p.numbers().adults - men - this.hands : 99);
    if (n >= 10 && p.idle().length >= 8 && w.muster('sword', n, this.guard)) this.mark(`flag ${n}`);
    return men;
  }
  /** So many swords stand where the raids come up, from this minute on */
  watch(men, from) {
    const { p, w, guard } = this;
    if (p.minute < from) return;
    if (!p.buildings('armoury').length) { if (p.has('armoury') && w.raise('armoury', 10)) this.mark('armoury'); return; }
    this.levy(men);
    if (!this.storm && w.platoons().some((q) => q.order !== 'move' && dist(q.x, q.z, guard.x, guard.z) > 60 * M)) w.march(guard);
  }
  /** Builders set down at the town centre have nothing to do any more, and run to the next flag */
  release(n) {
    const { p, w } = this, c = p.wall(p.buildings('centre')[0]);
    for (const q of w.working('builder').filter((e) => !e.door && p.can('grab', { target: e.id })).slice(0, n)) p.carry(q, c.x, c.z);
  }
  /** Peace: everybody goes home */
  disband() { const { p, w } = this; for (const q of w.platoons()) if (p.can('disband', { target: q.id })) { p.wait(5); p.send('disband', { target: q.id }); p.wait(3); } }
  gate(town, at) { return [...this.p.sim.all('building')].filter((b) => b.type === 'gate' && b.town === town.id).sort((a, b) => dist(a.x, a.z, at.x, at.z) - dist(b.x, b.z, at.x, at.z))[0]; }
  /** A town by force: gather there, open the gate, everybody to the centre. @returns {boolean} on the way */
  take(name, camp, go) {
    const { p, w } = this, t = p.other(name), at = { x: camp.x * M, z: camp.z * M };
    if (this.goal !== name) { this.goal = name; this.storm = 0; }
    if (!t || t.god === 0) { this.storm = 0; return false; }
    if (!this.storm) { if (w.men() < go) return false; this.storm = 1; this.mark(`march on ${name} with ${w.men()}`); }
    if (w.men() < go / 2) { this.storm = 0; this.mark('beaten'); w.march(this.guard); return false; }
    if (this.storm === 1) { w.march(at); w.leash(at, 'fight'); if (w.gathered(at) >= w.men() * 0.7) { this.storm = 2; this.mark(`gathered ${w.gathered(at)}`); } }
    if (this.storm === 2) {
      const gate = this.broken?.has(name) ? null : this.gate(t, at);
      if (!gate) { this.storm = 3; this.mark(`in, against ${w.foes(t, 90).length}`); } else {
        w.leash({ x: gate.x, z: gate.z + 14 * M }, 'fight');
        if (p.creature.act !== 'attack.house' && p.can('creatureUse', { target: gate.id, deed: 'attack.house' })) p.send('creatureUse', { target: gate.id, deed: 'attack.house' });
        // One after the other, so that nobody can mend it in between
        for (let i = 0; i < 9 && p.sim.get(gate.id) && !p.over; i++) this.hit(gate);
        if (!p.sim.get(gate.id)) { (this.broken ??= new Set()).add(name); this.mark('gate down'); }
      }
    }
    if (this.storm === 3) { w.march(null, t); w.leash({ x: t.x, z: t.z + 14 * M }, 'fight'); w.sic(w.foes(t, 90)); }
    return true;
  }
  /** Ten at the altar for a moment, one long praise */
  extras() {
    const { p, w } = this;
    if (!this.ten && p.buildings('altar').length && p.minute > 8 && p.idle().length > 11) {
      const a = p.buildings('altar')[0], c = p.wall(p.buildings('centre')[0]);
      while (!p.over && p.count('worshipper') < 10 && p.idle().length) { p.wait(FIND); p.appoint(a); }
      p.wait(20); this.ten = true;
      for (const q of w.working('worshipper').slice(w.pray)) p.carry(q, c.x, c.z);
    }
    if (!this.praised && p.minute > 2 && !p.open('q1')) this.praised = p.praise();
  }
  /** @param {(t: Tour) => void} turn what the land asks for, once per round */
  play(turn) { const { p, w } = this; this.haste = p.urgent; p.urgent = () => { this.spar(); this.haste?.(); }; p.read(); p.read(); while (!p.over && p.town) { p.back(); turn(this); if (!p.town) break; this.extras(); if (this.o.care !== 0) p.care(); w.act(); } return p; }
}

/** node scripts/play/guideN.js [evil] [seed] ['{json}'] [-v] */
export function cli(file, play, towns) {
  if (!process.argv[1]?.endsWith(file)) return;
  const evil = process.argv.includes('evil'), seed = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 1), o = JSON.parse(process.argv.find((a) => a.startsWith('{')) ?? '{}'), curve = [];
  const troops = (s) => [...s.all('platoon')].map((q) => `${q.god}${q.arm[0]}${menOf(s, q).length}`).join(' ');
  const p = play({ evil, seed, o, onStep: (s) => { const q = seen?.p; if (s.tick % 3000 === 0 && q?.town) curve.push(`${s.tick / 600}m ${q.impress} ${towns.map((k) => `${k} ${q.heads(k)}/${q.claim(k)?.threshold ?? '-'}`).join(' ')} n${q.numbers().total} mood${q.town.mood} f${q.town.stock.food} w${q.town.stock.wood} o${q.town.stock.ore} m${s.gods[0].mana} sites${q.sites().length} t${s.gods[0].tribute} ${troops(s)}`); } });
  console.log(evil ? 'evil' : 'good', seed, JSON.stringify(o), resultOf(p.sim) || 'open', `${p.minute.toFixed(1)} min`, `impress ${p.impress} tribute ${p.sim.gods[0].tribute} align ${p.sim.gods[0].alignment}`);
  console.log('  ', p.done.map(([t, id, way]) => `${(t / 600).toFixed(1)}:${id}${way ? `=${way}` : ''}`).join(' '));
  if (process.argv.includes('-v')) console.log('  ', seen.marks.join(' | '), '\n  ', curve.join('\n   '), '\n  ', p.town ? p.buildings().map((b) => b.type).join(' ') : 'town lost', p.rejects);
}
