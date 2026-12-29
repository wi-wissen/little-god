// A fight between two creatures. Both choose a move at the same time: a blow is caught by a block and leaves the attacker open, a throw
// lifts who blocks but is stopped by a blow, the special costs most of the breath and breaks through. Who is out of breath rests.
//
// sim.sys.duel.fights: [{ a, b: ids, from: tick, phase: 'close'|'strike'|'breathe', at: tick, since: tick of the last contact }]
// creature.fight = { foe, stamina, move, open: 0|1, wish: move tapped by the player, wishAt, next: what it feels like doing now, which the
//   other side sees coming (it may still think better of it: reading its foe, or a tap of its god),
//   same: how often it has repeated its move }

import { DUEL as D } from '../../data/duel.js';
import { dist, heading, idiv, toward } from '../../fixed.js';
import { walkable } from '../../nav.js';
import { byForce, bySize, give, hurtCreature, maxHp, putDown, radiusOf, skill, train, turn } from '../creature/body.js';

const S = D.stamina;
const gapOf = (a, b) => radiusOf(a) + radiusOf(b) + D.gap;
const inRing = (sim, c, foe) => !!c && sim.get(c.id) === c && c.act === 'duel' && c.fight?.foe === foe && c.hp > 0;

/** Experience in fighting, 0 … 1000. */
export const craftOf = (sim, c) => Math.min(1000, (c.duels ?? 0) * D.craft.fight + Math.max(0, c.lean['attack.creature'] ?? 0) * D.craft.lean + idiv(skill(sim, c, 'fight') - 1000, 500) * D.craft.level);

/** Begin a fight. @returns {boolean} */
export function startDuel(sim, a, b) {
  if (a === b || a.fight || b.fight || a.act === 'faint' || b.act === 'faint') return false;
  for (const [c, foe] of [[a, b], [b, a]]) {
    // Whoever is caught asleep is open at first
    const open = c.act === 'sleep' ? 1 : 0;
    putDown(sim, c);
    Object.assign(c, { act: 'duel', thought: 'duel', target: foe.id, step: 2, until: 0, path: null, order: null, anim: 'idle', fight: { foe: foe.id, stamina: S.full, move: '', open, wish: '', wishAt: 0, same: 0 } });
    c.leg = { n: 0, main: foe.id, do: '', ordered: 0, x: c.x, z: c.z };
    c.last = { deed: 'attack.creature', tick: sim.tick, sum: 0, part: 0 };
  }
  intend(sim, a, b);
  sim.sys.duel.fights.push({ a: a.id, b: b.id, from: sim.tick, phase: 'close', at: 0, since: sim.tick });
  sim.emit('duel', { a: a.id, b: b.id, godA: a.god, godB: b.god, x: idiv(a.x + b.x, 2), z: idiv(a.z + b.z, 2) });
  return true;
}

function leave(sim, c, pause, anim) {
  c.duels = (c.duels ?? 0) + 1;
  if (c.last) c.last.tick = sim.tick;
  train(c, D.muscle);
  Object.assign(c, { act: '', thought: '', target: 0, step: 0, until: sim.tick + pause, anim, path: null, leg: null, fight: null });
}

/** @param {'faint'|'fled'|'apart'} reason */
function end(sim, f, a, b, reason) {
  const okA = inRing(sim, a, f.b), okB = inRing(sim, b, f.a), winner = okA && !okB ? a : okB && !okA ? b : null, loser = winner && (winner === a ? b : a);
  sim.emit('duelEnd', { a: f.a, b: f.b, winner: winner?.id ?? 0, loser: loser?.id ?? 0, winnerGod: winner?.god ?? -1, reason, ticks: sim.tick - f.from, x: (winner ?? a ?? b)?.x ?? 0, z: (winner ?? a ?? b)?.z ?? 0 });
  for (const c of [a, b]) if (c && c.act === 'duel') leave(sim, c, c === winner ? 40 : 10, c === winner ? 'roar' : 'idle');
  if (!winner || reason !== 'faint') return;
  give(winner, 'fun', D.fun);
  sim.emit('awe', { god: winner.god, x: winner.x, z: winner.z, amount: idiv(25 * (400 + idiv(winner.grow * 3, 5)), 1000) });
  sim.emit('creatureDeed', { id: winner.id, god: winner.god, deed: 'attack.creature', target: loser.id, x: winner.x, z: winner.z });
}

// ---------- moves ----------

export const COUNTER = { blow: 'block', block: 'throw', throw: 'blow', special: 'block', rest: 'special' };
const can = (c, move) => c.fight.stamina >= S[move];
/** What it feels like doing. */
function fancy(sim, c, foe) {
  const likes = { ...D.likes };
  if (c.hp * 1000 < maxHp(c) * D.weakBelow) likes.block += D.careful;
  if (c.fight.open) likes.block = 0; // off balance
  if (foe.fight.open) { likes.block = likes.throw = 0; likes.blow += D.chance; likes.special += D.chance; }
  let sum = 0;
  for (const m in likes) { if (!can(c, m)) likes[m] = 0; sum += likes[m]; }
  let r = sum ? sim.rng.int(sum) : 0;
  if (sum) for (const m in likes) { r -= likes[m]; if (r < 0) return m; }
  return 'rest';
}
/** Both make up their minds, for everybody to see. */
function intend(sim, a, b) { a.fight.next = fancy(sim, a, b); b.fight.next = fancy(sim, b, a); }
function choose(sim, a, b) {
  // A foe that always does the same is soon seen through
  const pair = [a, b], first = pair.map((c, i) => (sim.rng.int(1000) < D.feint ? '' : c.fight.next) || fancy(sim, c, pair[1 - i])), open = pair.map((c) => c.fight.open), before = pair.map((c) => c.fight.move), same = pair.map((c) => c.fight.same);
  pair.forEach((c, i) => {
    const f = c.fight, bored = same[1 - i] > 0, seen = open[1 - i] ? first[i] : COUNTER[bored ? before[1 - i] : first[1 - i]];
    const reads = sim.rng.int(1000) < D.read + idiv(D.readCraft * craftOf(sim, c), 1000) + Math.min(D.repeatMost, D.repeat * same[1 - i]);
    f.move = f.wish && sim.tick - f.wishAt <= D.wish && can(c, f.wish) ? f.wish : reads && can(c, seen) && !(f.open && seen === 'block') ? seen : first[i];
    f.same = f.move === before[i] ? f.same + 1 : 0;
    f.wish = '';
  });
}
/** What a move does to the foe: [permille of the harm, word for the renderer]. */
function outcome(move, foe) {
  const h = D.hit;
  if (move === 'blow') return foe === 'block' ? [h.blocked, 'blocked'] : [1000, 'hit'];
  if (move === 'throw') return foe === 'blow' ? [0, 'stopped'] : foe === 'throw' ? [h.clinch, 'clinch'] : [foe === 'block' ? h.thrown : 1000, 'thrown'];
  if (move === 'special') return foe === 'block' ? [h.specialBlocked, 'blocked'] : [h.special, 'special'];
  return [0, move];
}
/** Strength of a blow now. */
function harmOf(sim, c) {
  const base = idiv(byForce(c, D.harm) * (1000 + skill(sim, c, 'fight')), 2000), health = D.weary + idiv((1000 - D.weary) * c.hp, maxHp(c));
  return idiv(idiv(base * health, 1000) * (1000 + sim.rng.range(-D.luck, D.luck)), 1000);
}

function toss(sim, c, from) {
  const p = toward(from, c, dist(from.x, from.z, c.x, c.z) + D.toss);
  if (sim.terrain.inside(p.x, p.z) && walkable(sim, p.x, p.z)) sim.move(c, p.x, p.z);
}

function strike(sim, a, b) {
  const plans = [[a, b], [b, a]].map(([c, foe]) => {
    const [share, result] = outcome(c.fight.move, foe.fight.move), open = foe.fight.open ? D.hit.open : 1000;
    return { c, foe, result, amount: share ? Math.max(1, idiv(idiv(harmOf(sim, c) * share, 1000) * open, 1000)) : 0 };
  });
  for (const { c } of plans) {
    const f = c.fight, heavy = 1000 - idiv(S.heavy * c.fat, 1000);
    f.stamina = Math.min(S.full, f.stamina - (S[f.move] && f.move !== 'rest' ? S[f.move] : 0) + idiv((S.breath + (f.move === 'rest' ? S.rest : 0)) * heavy, 1000));
    f.open = 0;
  }
  for (const { c, foe, result, amount } of plans) {
    if (amount) hurtCreature(sim, foe, amount, c.god, 'duel');
    if (result === 'blocked' || result === 'stopped') { c.fight.open = 1; c.fight.stamina = Math.max(0, c.fight.stamina - S.foiled); }
  }
  for (const { c, foe, result, amount } of plans) {
    if (amount > 0 && result !== 'blocked') foe.anim = 'hit';
    if (result === 'thrown' && foe.hp > 0) toss(sim, foe, c);
    sim.emit('duelBlow', { id: c.id, foe: foe.id, god: c.god, move: c.fight.move, foeMove: foe.fight.move, result, amount, hp: c.hp, foeHp: foe.hp, stamina: c.fight.stamina, x: foe.x, z: foe.z });
  }
}

const ANIM = { block: 'block', throw: 'throw', special: 'roar', rest: 'idle' };
const animOf = (sim, c) => (c.fight.move === 'blow' ? (sim.rng.int(2) ? 'punch' : 'kick') : ANIM[c.fight.move]);

function closeIn(sim, c, foe, gap) {
  const d = dist(c.x, c.z, foe.x, foe.z), p = toward(c, foe, Math.min(bySize(c, D.step), idiv(d - gap, 2) + 1));
  if (!walkable(sim, p.x, p.z) && walkable(sim, c.x, c.z)) { c.anim = 'idle'; return; }
  c.anim = 'walk';
  sim.move(c, p.x, p.z);
}

/** One tick of a fight. @returns {boolean} goes on */
export function fightOn(sim, f) {
  const a = sim.get(f.a), b = sim.get(f.b);
  if (!inRing(sim, a, f.b) || !inRing(sim, b, f.a)) { end(sim, f, a, b, [a, b].some((c) => c && (c.hp <= 0 || c.act === 'faint')) ? 'faint' : 'fled'); return false; }
  a.last.tick = b.last.tick = sim.tick;
  turn(a, heading(b.x - a.x, b.z - a.z)); turn(b, heading(a.x - b.x, a.z - b.z));
  const gap = gapOf(a, b);
  if (f.phase === 'close') {
    if (dist(a.x, a.z, b.x, b.z) > gap + 200) {
      if (sim.tick - f.since > D.apart) { for (const c of [a, b]) c.shun = { id: c.fight.foe, until: sim.tick + 600 }; end(sim, f, a, b, 'apart'); return false; }
      closeIn(sim, a, b, gap); closeIn(sim, b, a, gap);
      return true;
    }
    choose(sim, a, b);
    a.anim = animOf(sim, a); b.anim = animOf(sim, b);
    a.leg.n++; b.leg.n++; // a new action for the renderer
    f.phase = 'strike'; f.at = sim.tick + D.windUp; f.since = sim.tick;
  } else if (sim.tick >= f.at && f.phase === 'strike') {
    strike(sim, a, b);
    f.phase = 'breathe'; f.at = sim.tick + D.round - D.windUp;
    if (a.hp <= 0 || b.hp <= 0) { end(sim, f, a, b, 'faint'); return false; }
    intend(sim, a, b);
  } else if (sim.tick >= f.at) { f.phase = 'close'; f.since = sim.tick; }
  return true;
}
