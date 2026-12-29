// What lines of land 1 point at, and the good places for its first house
import { describe, expect, it } from 'vitest';
import { hudEvent, newHud, nextLine, refreshHud, resetHud, skipScene } from '../../src/game/hud.js';
import { OVER, SHOWN } from '../../src/game/cues.js';
import { asksFor, goodSpots } from '../../src/game/spots.js';
import { LINES } from '../../src/sim/data/lines.js';
import { Sim } from '../../src/sim/sim.js';
import { checkPlace } from '../../src/sim/systems/build.js';

function talk() {
  const told = [], sim = new Sim({ land: 'empty', seed: 1 }), g = { sim, god: 0, hud: newHud(), world: { tell: (e) => told.push(e.cue) } };
  resetHud(g); refreshHud(g, 0);
  return { g, told, hud: g.hud, say: (line, more = {}) => hudEvent(g, { type: 'say', god: 0, who: LINES[line] ?? 'mira', line, ...more }) };
}

describe('lines that point at something', () => {
  it('are lines of the campaign', () => { for (const id of [...Object.keys(SHOWN), ...Object.keys(OVER)]) expect(Object.hasOwn(LINES, id), id).toBe(true); });
  it('the square lights up when the last introduction is over, read or left out', () => {
    for (const over of [nextLine, skipScene]) { const { g, told, say } = talk(); say('l1.in4', { talk: 'in' }); expect(told).toEqual([]); over(g); expect(told).toEqual(['square']); }
  });
  it('the arrow comes with the words, and the number at the top shines for some seconds', () => {
    const { g, told, hud, say } = talk(); say('l1.e3'); expect(told).toEqual(['field']); expect(hud.glint).toBe('');
    nextLine(g); say('l1.e5'); expect(hud.glint).toBe('tribute');
    refreshHud(g); expect(hud.glint).toBe('tribute'); refreshHud(g, performance.now() + 6000); expect(hud.glint).toBe('');
    nextLine(g); say('l1.t6.ok'); expect(hud.glint).toBe('mana');
  });
});

describe('good places for the villa', () => {
  const sim = new Sim({ land: 'beach', seed: 1, options: { story: 1 } }); sim.run(20);
  it('are two that the simulation takes now, near the square and apart from each other', () => {
    const state = () => JSON.stringify([sim.tick, sim.queue.length, sim.list('building').length]), before = state(), spots = goodSpots(sim, 0, 'villa'), [town] = sim.list('town');
    expect(spots).toHaveLength(2);
    for (const s of spots) { expect(checkPlace(sim, 0, 'villa', s.x, s.z, s.rot)).toBe(null); expect(Math.hypot(s.x - town.x, s.z - town.z)).toBeLessThan(55000); }
    expect(Math.hypot(spots[0].x - spots[1].x, spots[0].z - spots[1].z)).toBeGreaterThan(15000);
    expect(state()).toBe(before); expect(goodSpots(sim, 0, 'villa')).toEqual(spots);
  });
  it('only while the story asks for the villa and nobody builds one', () => {
    const hud = { quests: [{ id: 't3', done: false }] }, g = { sim, god: 0, hud };
    expect([asksFor(g, 'villa'), asksFor(g, 'house')]).toEqual([true, false]);
    const villa = sim.list('building').find((b) => b.type === 'villa'); villa.site = {}; expect(asksFor(g, 'villa')).toBe(false); delete villa.site;
    hud.quests[0].done = true; expect(asksFor(g, 'villa')).toBe(false);
  });
});
