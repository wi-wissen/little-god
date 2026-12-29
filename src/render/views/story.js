// What a land shows of its story besides people and things for the hand (docs/kampagne/heimkehr): a swing in an oak, a lantern on a pile of
// stones, fog over a gap in the rocks, a wave across a lake, landings that sway, a falcon at the border. Everything follows from the
// state of the simulation and its rows, so it is right at once after loading.

import * as T from 'three';
import { reducedMotion } from '../nature/material.js';
import { clamp, ss } from '../kit/random.js';
import { prop } from '../modelSource.js';
import { createStage } from '../town/stage.js';
import { TRIFLES } from '../../sim/data/trifles.js';
import { tagged } from '../../sim/systems/goals/world.js';
import { piled } from '../../sim/systems/trifles.js';
import { named } from '../../sim/systems/people.js';
import { isFree } from '../../sim/town.js';
import { airOf } from '../inHand.js';
import { formOf } from './buildings.js';

const UP = new T.Vector3(0, 1, 0), AHEAD = new T.Vector3(0, 0, 1), WHITE = new T.Color('#ffffff'), HIGH = TRIFLES.pile.high / 1000;
/** Top of the ledge above the sea, metres: it hides a light on four stones from the boats and lets one on six stones pass */
export const LEDGE = 9.42;
/** Ticks a wave needs from the eastern shore to the western one, and how long the landings sway */
export const WAVE = 130, SWAY = 200;
/** Farther away than this nothing of it is drawn, metres */
const FAR = 300;
/** How high above the ground the light on so many stones hangs, metres */
export const lightOn = (n) => n * HIGH + 0.45;

/** Way of a boat over the points [x, z] after so many metres: [x, z, heading, over] */
export function along(points, way) {
  for (let i = 0; i + 1 < points.length; i++) {
    const [x, z] = points[i], [X, Z] = points[i + 1], d = Math.hypot(X - x, Z - z);
    if (way <= d) return [x + (X - x) * way / d, z + (Z - z) * way / d, Math.atan2(X - x, Z - z), false];
    way -= d;
  }
  const [x, z] = points.at(-2), [X, Z] = points.at(-1);
  return [X, Z, Math.atan2(X - x, Z - z), true];
}

/** land → what it draws: (tools, place(name) → { x, z } in metres, rows) */
const LANDS = {
  blossom(t, P, rows) {
    // ---------- a picture for a father ----------
    const oak = tagged(t.sim, 'model'), at = P('Pmodel'), stands = oak && isFree(oak) && !oak.fly && airOf(t.hand, oak) !== 'held' && Math.hypot(oak.x / 1000 - at.x, oak.z / 1000 - at.z) <= 2;
    if (rows.k1?.s) { if (stands) t.put('treeswing', 0, oak.x / 1000 + 1.25, t.ground(oak.x / 1000 + 1.25, oak.z / 1000 + 0.7) + 0.45, oak.z / 1000 + 0.7, 0.35, { lean: 0.09 * Math.sin(t.time * 1.4) * t.calm }); else t.put('treeswing', 1, at.x + 1.6, undefined, at.z + 0.6, 0.5); }
    if (rows.k1?.s === 1) t.put('groundmark', 1, P('Pview').x, undefined, P('Pview').z, 0.4);
    // ---------- boats in the fog ----------
    const tower = P('Ptower'), ledge = P('Pledge'), stones = piled(t.sim, tower.x * 1000, tower.z * 1000), fallen = rows['k2.b']?.s === 2;
    t.put('ledge', 0, ledge.x, LEDGE - 3 /* its origin lies 3 m below its top */, ledge.z, 0);
    if (rows.k2?.s && !fallen && stones.length) {
      const top = stones.at(-1), y = t.ground(tower.x, tower.z) + stones.length * HIGH;
      t.put('towerlight', 0, top.x / 1000, y, top.z / 1000, 0.3);
      t.speck('light', 0.35, { x: top.x / 1000, y: y + 0.45, z: top.z / 1000, count: 2, colour: ['#ffd98a', '#ffb35a'], spread: 0.15, speed: 0.1, up: 0.1, size: stones.length > 5 ? 3.4 : 1.7, life: 1.1, gravity: 0, glow: 1, soft: 1, alpha: 0.28 });
    } else if (rows.k2?.s) t.put('towerlight', 1, tower.x + 1.7, undefined, tower.z + 1.5, 1.1);
    const won = rows['k2.g']?.s === 2 ? clamp((t.tick - rows['k2.g'].at) / 600) : 0;
    if (rows.k2?.s && won < 1) for (const [k, n] of [['Pwait1', 0], ['Pwait2', 1], ['Pwait3', 2], ['Pgap', 3]]) t.speck(`fog${n}`, 0.4, { x: P(k).x + 4 * Math.sin(t.time * 0.7 + n * 2), y: 1.4, z: P(k).z + 5 * Math.cos(t.time * 0.5 + n), count: 1, colour: ['#e6edf0', '#d5dfe4'], spread: 5, speed: 0.35, up: 0.1, size: 13, life: 8, gravity: 0, grow: 1.35, soft: 1, alpha: 0.42 * (1 - won) });
    // ---------- backs of the houses with their wet boards, stage, stall ----------
    const backs = P('Pbacks'), wet = P('Pwet');
    t.put('housebacks', done(rows, 'proud') || (done(rows, 'q1.g') && t.tick - rows['q1.g'].at > 900) ? 1 : 0, backs.x, undefined, backs.z, Math.PI); t.put('boardwalk', done(rows, 'q1.b') ? 1 : 0, wet.x, undefined, wet.z + 0.6, 0);
    if (rows.q2?.s) t.put('troupe', done(rows, 'q2.g') ? 1 : 0, P('Pbench').x + 0.6, undefined, P('Pbench').z, Math.PI);
    t.put('marketstall', done(rows, 'packed') ? 1 : 0, P('Pstall').x, undefined, P('Pstall').z + 1.6, Math.PI);
    // ---------- the mirror: a streak of light over the water, to the gap in the reef or away from it ----------
    const east = rows.beam?.s === 2, west = rows.beam2?.s === 2, on = east || west, begun = on ? (east ? rows.beam : rows.beam2).at : 0;
    if (on && t.tick - begun < 1100) {
      const from = east ? P('Pshrine') : P('Pwestshore'), to = east ? P('Pgap2') : P('Psouth2');
      for (let i = 0; i < 6; i++) { const k = 0.3 + i * 0.14; t.speck(`ray${i}`, 0.3, { x: from.x + (to.x - from.x) * k, y: 0.6, z: from.z + (to.z - from.z) * k, count: 2, colour: ['#fff6d8', '#ffe9a8'], spread: 1.6, speed: 0.1, up: 0.05, size: 2.2, life: 0.9, gravity: 0, glow: 1, soft: 1, alpha: 0.35 }); }
    }
    // The others leave the empty quay behind
    if (done(rows, 'q3.b')) for (const [i, points] of [[[452, 262], [474, 268], [492, 300], [500, 372]], [[454, 246], [478, 252], [496, 290], [506, 380]]].entries()) { const way = (t.tick - rows['q3.b'].at) / 10 * 3 - i * 14, [x, z, turn, over] = along(points, Math.max(0, way)); if (!over) t.boat(x, z, turn); }
  },
  lake(t, P, rows) {
    const { swell } = t.sim.sys.goals, since = swell === undefined ? 1e9 : t.tick - swell, mid = P('Plake');
    // The landings sway while the wave passes them
    const sway = since > 20 && since < SWAY ? Math.sin((since - 20) / (SWAY - 20) * Math.PI) * t.calm : 0;
    for (const [k, turn] of [['Pjetty2', 0], ['Pjetty1', Math.PI]]) t.put('jetty', 0, P(k).x, 0.22 * sway * Math.sin(t.time * 3.1), P(k).z, turn, { lean: 0.07 * sway * Math.sin(t.time * 2.3 + turn) });
    if (since >= 0 && since < WAVE) t.wave(mid.x, mid.z, since / WAVE);
    // ---------- a falcon with a list, or without one ----------
    const post = P('Pfalcon'), sold = done(rows, 'flown'), gone = sold ? rows.flown.at : done(rows, 'empty') ? rows.empty.at : -1;
    t.put('falconpost', done(rows, 'falcon') && gone < 0 ? 0 : 1, post.x, undefined, post.z, 0.4);
    if (gone >= 0 && t.tick - gone < 160) { const k = (t.tick - gone) / 160, to = P('moon'); t.put('falcon', sold ? 1 : 0, post.x + (to.x - post.x) * k, t.ground(post.x, post.z) + 1.8 + 26 * ss(0, 0.6, k) + 0.25 * Math.sin(t.time * 9) * t.calm, post.z + (to.z - post.z) * k, Math.atan2(to.x - post.x, to.z - post.z)); }
    // ---------- the well: nobody drinks from it as long as ash lies on the lake, the barrels are what counts ----------
    const at = P('Pcount'), mouth = P('Pinlet');
    t.put('rainwell', done(rows, 'q4.g') ? 2 : !rows.q4?.s ? 1 : 0, at.x + 5, undefined, at.z - 3.5, 0); t.put('inlet', 0, at.x - 2.7, 0.9, at.z, 0);
    if (rows.q4?.s === 1) t.speck('ash', 0.8, { x: mouth.x + 2, y: 0.15, z: mouth.z, count: 2, colour: ['#6f6a68', '#8a8683'], spread: 3, speed: 0.12, up: 0, size: 0.7, life: 4, gravity: 0, soft: 0.6, alpha: 0.5 });
  },
  black(t, P, rows) {
    // ---------- the only channel to Lindra: the headland falls into it after the first word of the voice ----------
    const c = P('Pcape'), line = t.voice;
    if (CALL.test(line)) t.mem.called ??= t.time;
    const s = t.mem.called !== undefined ? t.time - t.mem.called : -1, fall = s < 0 ? 0 : t.calm ? clamp((s - FALL.from) / FALL.lasts) : s > FALL.from ? 1 : 0, k = fall * fall;
    t.put('headland', 1, c.x, -1.6, c.z, 0.6, { scale: 1.8 });
    if (fall < 1) t.put('headland', 0, c.x + 9 * k, -0.4 - 14 * k, c.z + 6 * k, 0.6 + 0.5 * k, { lean: -1.1 * k, scale: 1.8 }); if (fall > 0.8) t.put('headland', 2, c.x + 12, -0.6 - 6 * (1 - ss(0.8, 1, fall)), c.z + 8, 0.4, { scale: 1.7 });
    BUOYS.forEach(([x, z], i) => { const down = clamp((fall - 0.55 - i * 0.12) * 5); if (down < 1) t.put('buoy', 0, c.x + x, 0.1 * Math.sin(t.time * 1.1 + i * 2) * t.calm - 2.6 * down, c.z + z, i, { lean: (0.1 * Math.sin(t.time * 0.9 + i) + 0.7 * down) * t.calm }); });
    if (s > 0.6 && fall < 1) t.speck('crack', 0.12, { x: c.x + 2 * Math.sin(s * 7), y: 4 + 5 * Math.sin(s * 3) ** 2, z: c.z + 4.5, count: 4, colour: ['#8d8480', '#6d6462', '#b1a8a2'], spread: 2.6, speed: 0.9, up: 0.2, size: 1.3, life: 1.8, gravity: 1.6, soft: 0.8, alpha: 0.7 });
    if (fall > 0.5 && s < FALL.from + FALL.lasts + 2.5) t.speck('spray', 0.07, { x: c.x + 9, y: 0.3, z: c.z + 6, count: 14, colour: ['#ffffff', '#dfeef2', '#c4dbe4'], spread: 7, speed: 3, up: 8.5, size: 1.6, life: 2, gravity: 5, soft: 0.8, alpha: 0.75 });
    // ---------- the last seat ----------
    const chest = thing(t.sim, 'chest'), boat = thing(t.sim, 'evac'), q = P('Pchest');
    if (rows.q5?.s === 1 && chest && airOf(t.hand, chest) === 'held' && boat) {
      t.put('groundmark', 1, q.x, undefined, q.z, 0.4);
      for (const side of [-1, 1]) { const a = boat.rot * Math.PI / 2048, x = boat.x / 1000 + 0.5 * Math.sin(a) + side * 0.36 * Math.cos(a), z = boat.z / 1000 + 0.5 * Math.cos(a) - side * 0.36 * Math.sin(a); t.speck(`seat${side}`, 0.3, { x, y: 1.0, z, count: 2, colour: ['#ffe39a', '#ffc95e'], spread: 0.22, speed: 0.1, up: 0.5, size: 0.9, life: 1.1, gravity: 0, glow: 1, soft: 1, alpha: 0.55 }); }
    }
    if (done(rows, 'q5.b')) { const o = P(done(rows, 'shed') ? 'Pshed' : 'Pcase'); t.put('relic_luggage', 0, o.x - 0.2, undefined, o.z - 0.75, 0.3); }
    // ---------- one long strip of peel ----------
    const son = named(t.sim, 'sefason');
    if (done(rows, 'dawn') && son && isFree(son) && !son.path) t.put('peel', 0, son.x / 1000 + 0.42, t.ground(son.x / 1000, son.z / 1000) + 1.62, son.z / 1000 + 0.1, 0);
    // ---------- a bucket of river, once nobody looks ----------
    const since = rows['q4.g']?.s === 2 ? (t.tick - rows['q4.g'].at) / 10 : -1, pot = P('Pcamp');
    if (since > 4 && since < 10) {
      const tip = ss(4.8, 5.6, since) * (1 - ss(8.6, 9.4, since)), x = pot.x + 1.25, y = t.ground(pot.x, pot.z) + 2.0;
      t.put('bucket', 0, x, y, pot.z, 0, { lean: 1.9 * tip });
      if (tip > 0.7) t.speck('river', 0.05, { x: x - 0.5, y: y + 0.1, z: pot.z, count: 3, colour: ['#8fc6d8', '#d9eef4'], spread: 0.08, speed: 0.1, up: -0.4, vx: -0.5, size: 0.28, life: 0.6, gravity: 5, soft: 0.6, alpha: 0.8 });
    }
  },
  lindra(t, P, rows) {
    if (t.winter) { winters(t, t.winter); return; }
    // ---------- a door in the rock, three bolts, a sign for each town ----------
    const a = 24 * Math.PI / 180, from = { x: 205.4, z: 498.4 }, foot = -0.3, { voice, mem } = t;
    t.put('rockdoor', 0, from.x, foot, from.z, a);
    /** x along the door, y up from its foot, z before it */
    const at = (x, y, z) => [from.x + x * Math.cos(a) + z * Math.sin(a), foot + y, from.z - x * Math.sin(a) + z * Math.cos(a)];
    if (/^l8\.(bolts|towns|letter)/.test(voice)) mem.shut ??= t.time;
    if (voice === 'end.0k') mem.horn ??= t.time;
    const shut = t.tick > 900 || !t.calm ? (t.tick > 900 || mem.shut !== undefined ? 1 : 0) : mem.shut === undefined ? 0 : ss(0, 1.4, t.time - mem.shut), last = rows.goal?.s === 2;
    const blown = mem.horn === undefined ? -1 : t.time - mem.horn, open = !last ? 0 : blown < 0 ? (rows.room?.s === 2 && !/^end\.0/.test(voice) ? 1 : 0) : t.calm ? ss(4.2, 6.4, blown) : 1;
    for (const s of [-1, 1]) { const [x, y, z] = at(s * -1.5, 0.05, 0.28); t.put('doorleaf', 0, x, y, z, a + (s < 0 ? Math.PI + 1.9 * open : -1.9 * open)); }
    if (open > 0.1) t.speck('within', 0.3, ((p) => ({ x: p[0], y: p[1], z: p[2], count: 2, colour: ['#ffd9a0', '#ffb35a'], spread: 1, speed: 0.2, up: 0.5, size: 1.3, life: 1.6, gravity: 0, glow: 1, soft: 1, alpha: 0.35 }))(at(0, 1.6, 0.2)));
    BOLTS.forEach((id, i) => {
      const gone = rows[id]?.s === 2 ? (t.tick - rows[id].at) / 10 : -1, k = gone < 0 ? 0 : t.calm && !last ? ss(0.4, 2.2, gone) : 1, y = 1.0 + i * 1.05, side = i % 2 ? -1 : 1;
      if (k < 1 && shut) { const [x, Y, z] = at(side * (3.6 * k + 3.2 * (1 - shut)), y, 0.62); t.put('bolt', 0, x, Y, z, a); if (gone < 0 || gone < 0.4) { const [X, U, Z] = at(0, y + 0.18, 0.86); t.put('townsign', i, X, U, Z, a, { scale: shut }); } }
      if (k > 0 && gone < 4) t.speck(`dust${i}`, 0.12, ((p) => ({ x: p[0], y: p[1], z: p[2], count: 4, colour: ['#b7ab98', '#8f897d'], spread: 1.2, speed: 0.3, up: -0.6, size: 0.8, life: 1.6, gravity: 1.8, soft: 0.8, alpha: 0.6 }))(at(0, y, 0.9)));
    });
    // ---------- the horn from the pass: two lights answer ----------
    if (blown >= 0 && voice === 'end.0k') {
      const o = P('Phorn'), y = t.ground(o.x, o.z); t.put('horn', 0, o.x + 1.0, y + 0.72, o.z - 0.75, -2.0);
      if (blown > 0.8 && blown < 3) t.speck('blow', 0.2, { x: o.x + 0.6, y: y + 1.5, z: o.z - 1.6, count: 3, colour: ['#d6cbb4', '#b7ab98'], spread: 1.4, speed: 0.3, up: -0.3, size: 0.5, life: 1.4, gravity: 0.6, soft: 0.8, alpha: 0.5 });
      if (blown > 2.6) [['#bfe4ff', '#7fc0f0', -1.5], ['#ffd0e4', '#ff9cc4', 1.6]].forEach(([c1, c2, dx], i) => { if (blown > 2.6 + i * 0.7) t.speck(`answer${i}`, 0.22, { x: o.x + dx, y: y + 3.4 + 0.25 * i, z: o.z - 1.6, count: 2, colour: [c1, c2], spread: 0.12, speed: 0.06, up: 0.1, size: 1.7, life: 0.9, gravity: 0, glow: 1, soft: 1, alpha: 0.6 }); });
    }
    // Two knocks of a thumb, before Oda answers (game/knocks.js)
    if (t.knock?.text === 'end.0l') t.knock.hits.forEach((q, i) => { if (t.knock.t > q && !mem[`knock${i}`]) { mem[`knock${i}`] = 1; const k = P('Pkey'); t.speck(`knock${i}`, 1e9, { x: k.x - 1.1, y: t.ground(k.x, k.z) + 2.5, z: k.z + 0.5, count: 14, colour: ['#d9cfba', '#b7ab98'], spread: 0.3, speed: 0.9, up: 0.4, size: 0.35, life: 0.9, gravity: 2.4, soft: 0.7, alpha: 0.8 }); } });
    // Whoever has chosen Mira's way has walls beside the stone instead of a hand
    if (t.sim.sys.goals.ending === 'n') t.put('supports', 1, P('Pkey').x, undefined, P('Pkey').z, 0);
    // ---------- outwards the stone lets the lava run: where to, and over whose roofs ----------
    const stone = thing(t.sim, 'keystone');
    if (rows.q2?.s === 1 && stone && airOf(t.hand, stone) === 'held' && rows.forge_won?.s !== 2) { const k = P('Pkey'); t.put('groundmark', 1, k.x - 14.6, undefined, k.z + 3.4, 0.3); for (const [i, [x, z]] of [[356, 124], [350, 131], [344, 118]].entries()) t.speck(`below${i}`, 0.35, { x, y: t.ground(x, z) + 1.5, z, count: 2, colour: ['#ffb35a', '#ff7a3a'], spread: 2.4, speed: 0.2, up: 0.4, size: 2.2, life: 1.2, gravity: 0, glow: 1, soft: 1, alpha: 0.35 }); }
    // ---------- the scribe takes money: she carries her tablet home ----------
    const woman = named(t.sim, 'barrowWoman');
    if (done(rows, 'q5.b') && woman && isFree(woman)) { const r = (woman.rot ?? 0) * Math.PI / 2048; t.put('tablet', 0, woman.x / 1000 + 0.34 * Math.cos(r), t.ground(woman.x / 1000, woman.z / 1000) + 0.86, woman.z / 1000 - 0.34 * Math.sin(r), r + Math.PI / 2); }
    const casket = thing(t.sim, 'casket'), d = P('Pdesk');
    if (rows.q5?.s === 1 && casket && airOf(t.hand, casket) === 'held') t.speck('seat', 0.3, { x: d.x, y: t.ground(d.x, d.z) + 0.8, z: d.z, count: 2, colour: ['#ffe39a', '#ffc95e'], spread: 0.25, speed: 0.1, up: 0.5, size: 0.9, life: 1.1, gravity: 0, glow: 1, soft: 1, alpha: 0.55 });
  },
};
/** Three winters at the channel between the last two lands (game/winters.js). n: which one, s: seconds into its picture */
function winters(t, { n, t: s }) {
  const x = 388, z = 470;
  t.put('headland', 1, x + 17, -0.6, z - 14, 0.6, { scale: 1.9 }); t.put('headland', 2, x + 5, -0.3, z - 8, 0.4, { scale: 1.5 });
  if (n < 2) t.speck('snow', 0.05, { x: x + 14 * Math.sin(s * 9), y: 9, z: z + 6 * Math.cos(s * 7), count: 5, colour: ['#ffffff', '#eaf4fb'], spread: 14, speed: 0.4, up: -1.8, size: 0.34, life: 3.4, gravity: 0.3, soft: 0.8 });
  if (n === 0) {
    // The new piles stand for a moment, then the slope comes down once more
    const k = t.calm ? ss(0.9, 1.9, s) : 1, fall = k * k;
    t.put('stakes', 0, x - 5 - 4 * fall, -2.6 * fall, z + 1 + 3 * fall, 0.15 + 0.4 * fall, { lean: 1.05 * fall }); t.put('headland', 0, x + 15 - 9 * fall, 1.5 - 7 * fall, z - 12 + 9 * fall, 0.6 + 0.7 * fall, { lean: 0.9 * fall, scale: 1.2 });
    if (k > 0.4) t.speck('spray', 0.06, { x: x + 2, y: 0.3, z: z - 1, count: 8, colour: ['#ffffff', '#dfeef2', '#c4dbe4'], spread: 5, speed: 2.2, up: 6, size: 1, life: 1.6, gravity: 5, soft: 0.8, alpha: 0.75 });
  } else if (n === 1) {
    // People from both shores pull a rope across
    t.put('ropeway', 0, x - 1, (t.calm ? 0.35 * Math.sin(s * 2.2) : 0) - 0.4 + 0.5 * ss(0, 1.6, s), z + 1, 0.12); t.boat(x - 13.5, z + 3.5, 1.3); t.boat(x + 12, z + 4.5, -1.2);
  } else {
    // The first buoy comes up, and a small light answers from behind the cliffs. One ship after the other passes
    const up = t.calm ? ss(0.1, 0.9, s) : 1; t.put('buoy', 0, x - 6, -2.2 * (1 - up) + 0.1 * Math.sin(t.time * 1.4) * t.calm, z + 2, 0, { lean: 0.12 * Math.sin(t.time * 1.1) * t.calm });
    if (s > 1.0) t.speck('reply', 0.18, { x: x - 27, y: 20.5, z: z - 19, count: 2, colour: ['#ffe3a0', '#ffc860'], spread: 0.12, speed: 0.05, up: 0.08, size: 2.6, life: 0.8, gravity: 0, glow: 1, soft: 1, alpha: 0.6 });
    for (let i = 0; i < 3; i++) t.boat(x - 1 + i * 0.6, z + 9 + i * 9 - 2.2 * s * t.calm, Math.PI);
  }
}
/** The rows with which each bolt goes: Sootgate, Ashground, Highforge */
const BOLTS = ['gate_won', 'e4', 'forge_won'];
/** The voice from the other side of the water, in all three farewells of land 7 */
export const CALL = /^l7\.out\.(g3|b3|n2)$/;
/** Seconds after the voice began: the cracks grow, then it slides so long */
export const FALL = { from: 3.0, lasts: 1.8 };
/** The channel is marked beside the headland: x, z from its middle */
const BUOYS = [[16, 4], [21, 11], [12, 16], [26, 18]];
const thing = (sim, key) => { for (const e of sim.all('relic')) if (e.relic === key) return e; return null; };
const done = (rows, id) => rows[id]?.s === 2;

/** Low ridge of water that runs from east to west, bent like the shore it comes from */
function ridge() {
  const n = 64, m = 14, g = new T.PlaneGeometry(1, 1, n, m), p = g.attributes.position, tone = new Float32Array(p.count * 4), deep = new T.Color('#4d8296'), foam = new T.Color('#f4fbfd'), c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) * 2, w = v + 0.12 * Math.sin(u * 23) + 0.07 * Math.sin(u * 51 + 2), rise = Math.max(0, 1 - v * v), ends = 1 - ss(0.72, 1, Math.abs(u));
    p.setXYZ(i, v * 7 + 26 * u * u + 0.8 * Math.sin(u * 17), 0.95 * rise ** 1.5 * (0.35 + 0.65 * ends) * (0.85 + 0.15 * Math.sin(u * 31)), u);
    // Foam on the side it runs to, clear water at its foot
    const white = ss(0.3, 0.05, Math.abs(w + 0.22)) * 0.85; c.copy(deep).lerp(foam, white); tone.set([c.r, c.g, c.b, (rise ** 1.2 * 0.55 + white * 0.4) * ends], i * 4);
  }
  g.setAttribute('color', new T.BufferAttribute(tone, 4)); g.computeVertexNormals(); return g;
}

export function createStory(ctx) {
  const root = new T.Group(), stage = createStage(ctx, root), still = reducedMotion(), m4 = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), at = new T.Vector3(), one = new T.Vector3(1, 1, 1), next = new Map();
  root.name = 'story'; ctx.scene.add(root);
  let crest = null, shown = false, drawn = 0;
  const ground = (x, z) => ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000, near = (x, z) => (ctx.camera.position.x - x) ** 2 + (ctx.camera.position.z - z) ** 2 < FAR * FAR;
  const t = {
    sim: null, hand: null, voice: '', winter: /** @type {any} */ (null), knock: /** @type {any} */ (null), mem: /** @type {any} */ ({}), tick: 0, time: 0, dt: 0, calm: still ? 0 : 1, ground,
    /** y: metres above the sea, else on the ground */
    put(type, variant, x, y, z, turn, { lean = 0, scale = 1 } = {}) {
      if (!near(x, z)) return;
      const p = stage.pool(`${type}|${variant}`, () => prop(type, variant)); if (!p) return;
      q1.setFromAxisAngle(UP, turn).multiply(q2.setFromAxisAngle(AHEAD, lean));
      p.putMatrix(m4.compose(at.set(x, y ?? ground(x, z), z), q1, one.setScalar(scale)), formOf(ctx.align.at(x, z)), WHITE); drawn++;
    },
    boat(x, z, turn) { t.put('boat', 0, x, (still ? 0 : 0.08 * Math.sin(t.time * 1.1 + z)) - 0.02, z, turn, { lean: still ? 0 : 0.045 * Math.sin(t.time * 0.9 + x) }); },
    /** Specks every so many seconds, as long as somebody is there to see them */
    speck(key, every, o) { if (!near(o.x, o.z) || (next.get(key) ?? 0) > t.time) return; next.set(key, t.time + every); ctx.world?.particles?.emit(o); },
    wave(x, z, k) {
      if (still) return; // whoever wants no movement sees only the specks of foam
      if (!crest) { crest = new T.Mesh(ridge(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, transparent: true, depthWrite: false, side: T.DoubleSide })); crest.name = 'swell'; root.add(crest); }
      const X = x + 74 - 148 * k, high = ss(0, 0.12, k) * (1 - ss(0.88, 1, k)), wide = 2 * Math.sqrt(Math.max(100, 80 * 80 - (X - x) ** 2)) * 0.92;
      crest.visible = shown = true; crest.position.set(X, 0.02, z); crest.scale.set(1, high, wide / 2);
      t.speck('foam', 0.08, { x: X - 3, y: 0.7, z: z + (Math.random() - 0.5) * wide * 0.8, count: 4, colour: ['#ffffff', '#dfeef2'], spread: 2.5, speed: 0.6, up: 0.7, size: 0.6, life: 1.4, gravity: 1.4, grow: 1.5, soft: 0.9, alpha: 0.6 });
    },
  };
  return {
    stats: { stage, get drawn() { return drawn; } },
    update({ dt, time }) {
      const { sim } = ctx, draw = sim.sys?.goals?.on ? LANDS[sim.land] : null, rows = sim.sys?.goals?.rows; drawn = 0;
      if (crest) crest.visible = false;
      if (!draw || !rows) { if (shown) { shown = false; stage.begin(); stage.flush(); } return; }
      Object.assign(t, { sim, hand: ctx.hand, voice: ctx.world?.voice?.text ?? '', winter: ctx.world?.winter ?? null, knock: ctx.world?.knock ?? null, tick: sim.tick, time, dt });
      stage.begin(); draw(t, (n) => { const p = sim.def.places[n]; return { x: p.x / 1000, z: p.z / 1000 }; }, rows); stage.flush(); shown = true;
    },
    rebuild() { next.clear(); t.mem = {}; },
    dispose() { stage.dispose(); if (crest) { crest.geometry.dispose(); crest.material.dispose(); } ctx.scene.remove(root); },
  };
}
