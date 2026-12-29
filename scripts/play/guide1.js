// Plays land 1 exactly as the walkthrough on the website tells it (site/walkthrough/beach.js), at the pace of a person.
// node scripts/play/guide1.js [evil] [seed]. Nothing here is cleverer than the text: whoever changes one, changes the other.

import { M, dist } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { FIND, Reader } from './reader.js';

const wood = (p) => p.town.stock.wood, minute = (p) => p.sim.tick / 600;

/** The first ten minutes are the same on both ways. */
function lessons(p) {
  // how to get about: pull, turn, closer
  for (const more of [{ move: 20 }, { turn: 40 }, { zoom: 40 }]) { p.read(); p.send('steer', more); }
  p.read(); p.read();
  // 1 table
  const table = [...p.sim.all('relic')].find((r) => r.relic === 'table');
  p.until(() => !p.open('t1'), 600, () => p.carry(table, p.town.x + 2 * M, p.town.z + 13 * M));
  p.read();
  // 2 the family speaks first; then a grown tree, or the firewood of both houses
  p.until(() => p.open('t2'), 600);
  p.until(() => !p.open('t2'), 600, () => { const stack = p.evil && [...p.sim.all('pile')].find((e) => e.kept && e.named); if (stack) p.carry(stack, ...Object.values(p.wall(p.buildings('centre')[0]))); else p.fell(); });
  p.read();
}

/** Side quest 1, a favour: whoever wants to be evil leaves it alone */
function bero(p) {
  p.read();
  const b = p.named('bero');
  p.wait(FIND);
  if (!p.grab(b)) return;
  p.hand(330 * M, 352 * M, 20); p.wait(60);
  p.put(p.town.x + 16 * M, p.town.z + 12 * M);
}
/** Side quest 2, another favour */
function stone(p) { p.read(); p.carry(p.closest('rock', p.town.x, p.town.z, 55 * M), 228 * M, 309 * M); }
/** Side quest 3: the dish or the basket, set down before the creature */
function soup(p) {
  const e = relicOf(p.sim, p.evil ? 'ration' : 'dish'), c = p.creature;
  if (!e || dist(c.x, c.z, p.town.x, p.town.z) > 60 * M) { p.wait(20); return; }
  p.wait(FIND); p.carry(e, c.x + 3 * M, c.z + 2 * M); p.wait(5);
}

/** Step 4: slow strokes until the request is met and an agreement, and ten seconds more right after a deed: praised until "always" */
function stroke(p) {
  const c = p.creature;
  if (dist(c.x, c.z, p.town.x, p.town.z) > 70 * M) { p.wait(10); return; }
  p.read(); p.lesson(8, 20);
  // Before it gets hungry: people are not for eating
  if (p.can('creatureDeal', { deed: 'eat.person', on: 1 })) { p.wait(FIND); p.send('creatureDeal', { deed: 'eat.person', on: 1 }); }
}

/** @param {{ evil?: boolean, seed?: number, limit?: number, plan?: any, onStep?: any }} [o] */
export function playGuide1({ evil = false, seed = 1, limit = 24000, plan = {}, onStep } = {}) {
  const o = { villas: 2, couples: 2, ...plan };
  const p = new Reader(new Sim({ land: 'beach', seed, options: { story: 1, species: evil ? 'tiger' : 'lion', name: 'Bo' } }), { evil, limit, onStep });
  p.marks = []; p.first = new Set([...p.sim.all('person')].map((q) => q.id));
  const mark = (s) => p.marks.push(`${minute(p).toFixed(1)} ${s}`), altar = () => p.buildings('altar')[0];
  lessons(p);
  // 3 a villa and four people beside it, the second one as soon as it stands
  p.villa(); mark('villa 1');
  // … and on the evil way the whole harvest with them
  if (p.evil) for (const q of [...p.sim.all('person')].filter((e) => e.job === 'farmer' && e.place && !e.disciple)) { const site = p.sites()[0]; if (site) { p.wait(5); const at = p.freeWall(site); p.carry(q, at.x, at.z); } }
  p.until(() => !p.open('t3'), 1500);
  let built = 1, pairs = 0, fields = 1, ten = false, praised = false, moved = false;
  while (!p.over) {
    const from = p.sim.tick, taught = ['t3', 't4', 't5', 't6'].every((q) => p.sim.sys.goals.rows[q].s === 2);
    if (p.open('t4')) stroke(p);
    if (p.open('t5')) { p.wait(FIND); if (!p.count('farmer')) p.appoint(p.buildings('field')[0]); else if (!p.count('forester')) p.appoint(p.tree()); }
    if (p.open('t6')) { p.wait(FIND); p.appoint(altar()); }
    if (!p.evil && p.open('q1')) bero(p);
    if (!p.evil && p.open('q2')) stone(p);
    if (p.open('q3')) soup(p);
    if (p.over) break;
    if (!taught) { p.wait(10); continue; }
    if (built < o.villas && !p.sites().length && wood(p) >= 320) { if (p.villa()) { built++; mark(`villa ${built}`); } }
    // ten at the altar: they stay on the evil way, on the good one all but two go back to work
    if (!ten) {
      while (!p.over && p.count('worshipper') < 10 && p.idle().length) { p.wait(FIND); p.appoint(altar()); }
      p.wait(20); ten = p.count('worshipper') >= 10 || minute(p) > 8; mark(`ten ${p.count('worshipper')}`);
      if (!p.evil) for (const q of [...p.sim.all('person')].filter((e) => e.job === 'worshipper' && e.disciple).slice(2)) { const c = p.wall(p.buildings('centre')[0]); p.wait(5); p.carry(q, c.x, c.z); }
      if (ten) continue;
    }
    if (!praised) { praised = p.praise(); mark(`praise ${praised}`); continue; }
    if (p.evil && p.sim.gods[0].mana < 8000) {
      const beast = p.closest('animal', p.town.x, p.town.z, 130 * M);
      if (beast) { p.carry(beast, altar().x, altar().z); mark(`beast ${p.sim.gods[0].mana}`); }
    }
    if (p.evil && wood(p) < 4050) p.fell();
    // the four guests move into the empty villas
    if (pairs < o.couples && p.guests().some((q) => q.sex) && p.guests().some((q) => !q.sex) && p.couple(p.guests())) { pairs++; mark(`couple ${pairs}`); }
    if (fields < 2 && minute(p) > 6) {
      if (p.field()) fields++;
      mark('field');
      // four farmers on it: food is what the evil way runs short of
      for (let i = 0; p.evil && i < 4 && !p.over; i++) { p.wait(FIND); p.appoint(p.buildings('field').at(-1)); }
    }
    // enough mana: hands go from the altar to the field
    if (p.evil && !moved && p.sim.gods[0].mana >= 8000 && p.town.stock.food < 1200) {
      moved = true;
      for (const q of [...p.sim.all('person')].filter((e) => e.job === 'worshipper' && e.disciple).slice(0, 5)) { const to = p.freeWall(p.buildings('field').at(-1)); p.carry(q, to.x, to.z); }
      mark('to the field');
    }
    if (p.sim.tick === from) p.wait(10);
  }
  return p;
}

if (process.argv[1]?.endsWith('guide1.js')) {
  const evil = process.argv.includes('evil'), seed = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 1), plan = JSON.parse(process.argv.find((a) => a.startsWith('{')) ?? '{}'), curve = [];
  const p = playGuide1({ evil, seed, plan, onStep: (s) => { if (s.tick % 1200 === 0) { const t = [...s.all('town')][0]; curve.push(`${s.count('person')}/${t.mood}/${t.stock.food}/${t.stock.wood}/${s.gods[0].mana}`); } } });
  console.log(evil ? 'evil' : 'good', seed, resultOf(p.sim) || 'open', `${minute(p).toFixed(1)} min`, `tribute ${p.sim.gods[0].tribute} mana ${p.sim.gods[0].mana} align ${p.sim.gods[0].alignment}`, JSON.stringify(p.town.stock), JSON.stringify(p.numbers()));
  console.log('  ', p.done.map(([t, id, way]) => `${(t / 600).toFixed(1)}:${id}${way ? `=${way}` : ''}`).join(' '));
  if (process.argv.includes('-v')) console.log('  ', p.marks.join(' | '), '\n  ', curve.join(' '), '\n  ', p.rejects);
}
