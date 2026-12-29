// "Olbert's Nap": every ending, reached by a player who only gives commands; what the functions of its script do on the way.
import { describe, expect, it } from 'vitest';
import { check } from '../../../src/sim/editor/check.js';
import { napWorld } from '../../../src/sim/editor/nap.js';
import { packWorld, unpackWorld } from '../../../src/sim/editor/share.js';
import { readStory } from '../../../src/sim/editor/story.js';
import { loadGame, saveGame } from '../../../src/sim/serialize.js';
import { contents } from '../../../src/sim/work/draw.js';
import { Player, replay } from '../../../scripts/play/player.js';
import { attend, carryNamed, carryRelic, places, rock } from '../../../scripts/play/story.js';
import { M, simOf } from './helper.js';

const state = napWorld({ name: 'Olberts Nickerchen' });
/** Ripe grain goes into the store by hand, otherwise somebody works on the field. */
function harvest(p) {
  const field = p.buildings('field').sort((a, b) => (contents(b)?.left ?? 0) - (contents(a)?.left ?? 0) || a.id - b.id)[0], c = p.wall(p.buildings('centre')[0]);
  if (!(contents(field)?.left > 50)) { p.appoint(field); return; }
  p.hand(field.x, field.z); p.send('scoop', { target: field.id, on: 1 }); p.wait(15);
  p.hand(c.x, c.z); p.send('pour', { on: 1 }); p.wait(15);
}
/** @param {string} way one letter for the pillow, the tea, Fips and the last night: g, b or - for nothing at all @param {number} [seed] Fips strolls about: where he is when he asks depends on it */
function play(way, seed = state.world.seed) {
  const told = [], p = new Player(simOf({ ...state, world: { ...state.world, seed } }, { story: 1 }), { limit: 12000, onStep: (sim) => { for (const e of sim.events) if (['weather', 'say', 'warning', 'questDone', 'scriptError'].includes(e.type)) told.push({ ...e, tick: sim.tick }); } }), P = places(p);
  const altar = p.freeWall(p.buildings('altar')[0]), bed = P.olberts_bed, [pillow, tea, fips, night] = way;
  let asked = false, men = 0;
  p.wait(200);
  while (!p.over) {
    const open = p.quests().map((q) => q.id);
    if (open.includes('q1')) carryRelic(p, 'pillows', pillow === 'b' ? altar : bed);
    if (open.includes('q2')) { if (tea === 'b') p.appoint(p.buildings('altar')[0]); else harvest(p); }
    if (!asked && told.some((e) => e.who === 'fips')) { asked = true; if (fips !== '-') { p.wait(20); carryNamed(p, 'fips', fips === 'b' ? altar : { x: bed.x + 3 * M, z: bed.z }); } }
    if (open.includes('q3')) { if (night === 'b') p.hurl(rock(p, bed, 25 * M), bed.x, bed.z); else attend(p, bed); }
    p.wait(20);
    men = Math.max(men, [...p.sim.all('person')].filter((q) => q.platoon).length);
  }
  return { p, sim: p.sim, told, men };
}
const ways = (p) => p.done.filter(([, id]) => /^q/.test(id)).map(([, id, way]) => `${id} ${way}`);
const kinds = (told) => [...new Set(told.filter((e) => e.type === 'weather').map((e) => e.kind))];
const said = (told, who) => told.filter((e) => e.type === 'say' && e.who === who).map((e) => (typeof e.line === 'string' ? e.line : e.line.en));

describe('Olbert’s nap', () => {
  it('has nothing wrong with it; quests and scenes are blocks, the functions one piece of code', () => {
    expect(check(state.world, simOf(state))).toEqual([]);
    expect(readStory(state.world.story).blocks.map((b) => b.node?.name ?? 'code')).toEqual(['intro', 'quest', 'quest', 'quest', 'objective', 'outro', 'code']);
  });

  it('good: he sleeps, and his weather becomes a soft rain', () => {
    const { p, sim, told, men } = play('gggg'), { no } = sim.def;
    expect([sim.sys.goals.result, ways(p)]).toEqual(['won', ['q1 g', 'q2 g', 'q3 g']]);
    expect(sim.gods[0].alignment).toBeGreaterThanOrEqual(350);
    expect(p.says).toEqual(expect.arrayContaining([`l${no}.out.g1`, `l${no}.out.g2`]));
    expect(kinds(told)).toContain('rain');
    expect(kinds(told)).not.toContain('storm');
    expect(said(told, 'fips').at(-1)).toMatch(/^He says I may stay/);
    expect([men, sim.sys.script.errors, p.rejects]).toEqual([0, [], {}]);
    // Two more machines with the same commands, one of them loaded in the middle
    const b = simOf(unpackWorld(packWorld(state)).state, { story: 1 });
    replay(b, p.log, Math.trunc(sim.tick / 2));
    const c = loadGame(JSON.parse(JSON.stringify(saveGame(b))));
    for (const s of [b, c]) { replay(s, p.log, sim.tick); expect(s.hash()).toBe(sim.hash()); }
  });

  it('evil: he knocks back with swords, once, and gives the thunder away', () => {
    const { p, sim, told, men } = play('bbbb'), { no } = sim.def;
    expect([sim.sys.goals.result, ways(p)]).toEqual(['won', ['q1 b', 'q2 b', 'q3 b']]);
    expect(sim.gods[0].alignment).toBeLessThanOrEqual(-350);
    expect(p.says).toEqual(expect.arrayContaining([`l${no}.out.b1`, `l${no}.out.b2`]));
    expect(kinds(told)).toEqual(expect.arrayContaining(['fog', 'storm']));
    // Every rock counts once, however often it bounces
    expect(sim.gods[0].flags.knocks).toBe(3);
    expect(said(told, 'olbert').filter((l) => l === 'Come in!')).toHaveLength(1);
    expect([told.some((e) => e.type === 'warning'), men > 0]).toEqual([true, true]);
    expect(sim.sys.script.errors).toEqual([]);
  });

  it('in between, and Fips decides for himself when nobody tells him', () => {
    const { p, sim, told } = play('bg-g', 2), { no } = sim.def;
    expect([sim.sys.goals.result, ways(p)]).toEqual(['won', ['q1 b', 'q2 g', 'q3 g']]);
    expect(p.says).toContain(`l${no}.out.n1`);
    expect(said(told, 'fips').at(-1)).toMatch(/baker/);
    const fips = [...sim.all('person')].find((q) => q.named === 'fips');
    expect(fips.town).toBe(p.town.id);
  });
});
