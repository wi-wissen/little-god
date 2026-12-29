// The last two lines of land 1 are staged, the world comes back before the end screen (src/game/farewell.js, src/render/ending/farewellPlan.js)
import { describe, expect, it } from 'vitest';
import { Farewell, LINGER } from '../../src/game/farewell.js';
import { hudEvent, newHud, nextLine, refreshHud, resetHud, skipScene } from '../../src/game/hud.js';
import { WINTER, Winters } from '../../src/game/winters.js';
import { LINES } from '../../src/sim/data/lines.js';
import { Sim } from '../../src/sim/sim.js';
import { BEATS, SHOTS, WALK, edgeOf, mistAt, phaseOf, walkAt, wayOut } from '../../src/render/ending/farewellPlan.js';

const settle = () => new Promise((done) => setTimeout(done));
async function begun(lines = ['l1.out.g3', 'l1.depart1', 'l1.depart2'], state = 'on') {
  const sim = new Sim({ land: 'beach', seed: 1 }), log = [], stages = [];
  const g = { sim, god: 0, hud: newHud(), world: {}, notes: 0, chime() { g.notes++; } };
  g.farewell = new Farewell(g, async () => ({ createFarewell: () => { const s = { state, update: (dt, line) => log.push(line), gone: 0, dispose() { s.gone++; } }; stages.push(s); return s; } }));
  resetHud(g); refreshHud(g, 0);
  for (const line of lines) hudEvent(g, { type: 'say', god: 0, who: LINES[line], line, scene: 'out' });
  const run = (s) => { for (let t = 0; t < s; t += 0.1) g.farewell.update(0.1); };
  run(0.1); await settle(); run(0.1);
  return { g, hud: g.hud, log, stages, run };
}

describe('the farewell of land 1', () => {
  it('is prepared with the first words, then each picture has its line', async () => {
    const { g, log, run, stages } = await begun(); expect(stages).toHaveLength(1); expect(log.at(-1)).toBe('');
    for (const line of ['l1.depart1', 'l1.depart2']) { nextLine(g); run(0.1); expect(log.at(-1)).toBe(line); }
    expect([g.notes, g.hud.leaving]).toEqual([0, false]);
  });
  it('after the last line the note sounds, the picture stays for a moment, then the world is back', async () => {
    const { g, hud, run, stages } = await begun(); nextLine(g); nextLine(g); run(0.1); nextLine(g);
    expect([g.notes, hud.leaving, hud.held, hud.dialog]).toEqual([1, true, false, null]);
    run(LINGER / 2); expect([hud.leaving, stages[0].gone]).toEqual([true, 0]); run(LINGER); expect([hud.leaving, stages[0].gone]).toEqual([false, 1]);
  });
  it('left out it is over at once, but the note sounds, once', async () => {
    for (const read of [0, 1, 2]) { const { g, hud, run, stages } = await begun(); for (let i = 0; i < read; i++) nextLine(g); run(0.1); skipScene(g); run(0.1); expect([g.notes, hud.leaving, stages[0].gone, g.farewell.stage]).toEqual([1, false, 1, null]); }
  });
  it('without a picture nobody waits for one, and another land has none', async () => {
    const o = await begun(undefined, 'failed'); for (let i = 0; i < 3; i++) { nextLine(o.g); o.run(0.1); } expect([o.g.notes, o.hud.leaving, o.stages.length]).toEqual([1, false, 1]);
    const other = await begun(['l2.out.g1']); other.g.sim.land = 'cove'; other.g.farewell.stop(); other.run(0.1); await settle(); other.run(0.1); expect(other.g.farewell.stage).toBe(null);
  });
});

describe('its numbers', () => {
  it('both lines have a picture', () => { for (const [line, beat] of Object.entries(BEATS)) { expect(Object.hasOwn(LINES, line)).toBe(true); expect(SHOTS[beat].cam.every((k) => k.length === 8)).toBe(true); } });
  it('the water begins behind the sand, and the whole way of the boat is water', () => {
    const { terrain, def } = new Sim({ land: 'beach', seed: 1 }), h = (x, z) => terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000, e = edgeOf(h, def.places.beach.x / 1000, def.places.beach.z / 1000);
    expect(h(e.x, e.z - 2)).toBeGreaterThan(0); for (let t = 0; t < 400; t += 5) for (const x of [-2.5, 2.5]) expect(h(e.x + x, e.z + wayOut(t))).toBeLessThan(-1);
    expect(e.z + wayOut(1e5)).toBeLessThan(512);
  });
  it('the boat sails, Mira walks and the creature sits down, the mist thickens; calm all of it is there already', () => {
    expect(wayOut(10)).toBeGreaterThan(wayOut(5)); expect(wayOut(0, true)).toBe(wayOut(60, true));
    expect(walkAt(0)).toEqual({ left: WALK.way, sits: false }); expect(walkAt(20)).toEqual({ left: 0, sits: true }); expect(walkAt(0, true)).toEqual({ left: 0, sits: true });
    expect(mistAt('shore', 20)).toBe(0); expect(mistAt('sea', 14)).toBe(1); expect(mistAt('sea', 0, true)).toBe(mistAt('sea', 20, true));
  });
  it('it is never told in the dark', () => { for (let p = 0; p < 1; p += 0.01) { const q = phaseOf(p); expect(q).toBeGreaterThan(0.05); expect(q).toBeLessThan(0.77); } });
});

describe('the pictures of the last two lands', () => {
  const engine = (land, more = {}) => {
    const sim = new Sim({ land, seed: 1, options: { story: 1 } }), log = [];
    const g = { sim, god: 0, hud: newHud(), world: {}, log, rig: { lookAt: (x, z, o) => log.push([Math.round(x), Math.round(z), !!o.instant]) }, tour: { busy: false, stop() {}, show: (p, back) => log.push([Math.round(p[0].x), Math.round(p[0].z), back]) }, look: () => log.push('home'), ...more };
    g.farewell = new Farewell(g); return g;
  };
  const say = (g, text, s = 0) => { g.hud.dialog = { text }; for (let t = 0; t <= s; t += 0.1) g.farewell.update(0.1); };
  it('land 7: a cut to the channel with the voice, and back to Oda when she answers, on all three ways', () => {
    for (const [call, next] of [['l7.out.g3', 'l7.out.g4'], ['l7.out.b3', 'l7.out.b4'], ['l7.out.n2', 'l7.out.n3']]) {
      const g = engine('black'), { Pstrait: s } = g.sim.def.places, oda = [...g.sim.all('person')].find((p) => p.named === 'oda');
      say(g, 'l7.out.n1'); expect(g.log).toEqual([]); say(g, call, 1); say(g, next, 3); say(g, 'l7.mistake', 1);
      expect(g.log).toEqual([[s.x / 1000, s.z / 1000, true], [s.x / 1000, s.z / 1000, true], [Math.round(oda.x / 1000), Math.round(oda.z / 1000), true]]);
    }
  });
  it('land 8: the door while its bolts are spoken of, without stopping anybody; at the end altar, open door, stone', () => {
    const g = engine('lindra'), at = (n) => { const p = g.sim.def.places[n]; return [Math.round(p.x / 1000), Math.round(p.z / 1000), true]; };
    say(g, 'l8.bolts', 1); say(g, 'l8.towns', 1); expect(g.log.splice(0)).toEqual([at('Pgate8')]);
    g.tour.busy = true; say(g, 'l8.letter3', 1); expect(g.log).toEqual([]);
    say(g, 'end.0k', 6); say(g, 'end.0l', 1); say(g, 'end.0a', 9); expect(g.log).toEqual([at('Phorn'), at('Pgate8'), at('Ptable8')]);
  });
  it('three winters pass before the first tick of Lindra, once, and never in a game that has begun', () => {
    const g = engine('lindra'), w = new Winters(g), seen = []; let waited = 0;
    while (w.update(0.1)) { waited += 0.1; if (seen.at(-1) !== g.world.winter.n) seen.push(g.world.winter.n); }
    expect(seen).toEqual([0, 1, 2]); expect(waited).toBeCloseTo(3 * WINTER, 0); expect(g.log.at(-1)).toBe('home'); expect(g.world.winter).toBe(null); expect(w.update(0.1)).toBe(false);
    const again = new Winters(engine('lindra')); again.update(0.1); again.skip(); expect([again.on, again.update(0.1)]).toEqual([false, false]);
    const later = engine('lindra'); later.sim.run(3); expect(new Winters(later).update(0.1)).toBe(false); expect(new Winters(engine('black')).update(0.1)).toBe(false);
  });
});
