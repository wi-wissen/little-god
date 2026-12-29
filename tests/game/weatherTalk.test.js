// Remarks about the weather: few, never soon again, silent when there is something else to listen to, and unknown to the simulation.
import { describe, expect, it } from 'vitest';
import { DICTS } from '../../src/i18n/index.js';
import { hudEvent, newHud, nextLine, refreshHud, resetHud } from '../../src/game/hud.js';
import { SPEAKERS, TALK } from '../../src/game/weatherTalk.js';
import { Sim } from '../../src/sim/sim.js';

const make = (seed = 3, land = 'empty') => { const sim = new Sim({ land, seed }); if (!sim.gods.length) sim.gods.push(...new Sim({ land: 'cove', seed }).gods.slice(0, 1)); const engine = { sim, god: 0, speed: 1, hud: newHud() }; resetHud(engine); return engine; };
/** Time passes without the work of a whole land; at the given ticks something happens. @returns {[number, string, string][]} what was said, and read at once unless `leave` */
function pass(engine, ticks, events = {}, { leave = false } = {}) {
  const { sim, hud } = engine, out = [], end = sim.tick + ticks;
  while (sim.tick < end) {
    sim.tick++;
    for (const e of [events[sim.tick] ?? []].flat()) hudEvent(engine, e);
    if (sim.tick % 5) continue;
    refreshHud(engine, 0);
    if (hud.dialog && !leave) { out.push([sim.tick, hud.dialog.who, hud.dialog.text]); nextLine(engine); }
  }
  return out;
}
const sky = (kind, strength = 800) => ({ type: 'weather', kind, strength, ticks: 1200 }), topic = ([, , id]) => id.split('.')[1];

describe('remarks about the weather', () => {
  it('each has a speaker and words in both languages, at most two sentences and not long', () => {
    const ids = Object.entries(SPEAKERS).flatMap(([t, l]) => l.map((_, i) => `sky.${t}.${i + 1}`));
    for (const lang of ['de', 'en']) {
      expect(Object.keys(DICTS[lang]).filter((k) => k.startsWith('sky.')).sort()).toEqual([...ids].sort());
      for (const id of ids) { expect(DICTS[lang][id].length, id).toBeLessThan(100); expect(DICTS[lang][id].match(/[.!?…](?=\s|$)/g).length, id).toBeLessThanOrEqual(3); }
    }
  });
  it('rain after a drought, a storm, the first snow and a burning tree are always worth a word; the right one', () => {
    const at = 2000, far = at + TALK.after + 1000, engine = make();
    const said = pass(engine, 30000, { [at - 100]: sky('clear', 900), [at]: sky('rain'), [far]: sky('storm'), [far * 2]: sky('snow'), [far * 3]: sky('storm'), [far * 3 + 200]: { type: 'lightning', x: 0, z: 0, id: 7 } });
    expect(said.map(topic)).toEqual(['relief', 'storm', 'firstSnow', 'strike']);
    expect(said[0][0]).toBeGreaterThanOrEqual(at + TALK.begin);
    for (const [, who, id] of said) { const [, t, n] = id.split('.'); expect(SPEAKERS[t][n - 1]).toBe(who); }
    // Bero is not here
    expect(said.some(([, who]) => who === 'bero')).toBe(false);
  });
  it('are the same for the same game, others for another one', () => {
    const events = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [2000 + i * 4000, sky(i % 2 ? 'fog' : 'storm')])), of = (seed) => pass(make(seed), 50000, events);
    expect(of(5)).toEqual(of(5));
    expect(new Set([1, 2, 3, 4].map((s) => JSON.stringify(of(s)))).size).toBeGreaterThan(1);
  });
  it('never soon again: a pause after each, a longer one for the same words, however wild the sky', () => {
    const kinds = ['rain', 'storm', 'fog', 'snow', 'clear'], events = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [600 + i * 900, sky(kinds[(i * 7) % 5])])), said = pass(make(8), 56000, events), last = {};
    expect(said.length).toBeGreaterThan(5);
    expect(said[0][0]).toBeGreaterThanOrEqual(TALK.quiet);
    said.forEach(([t, , id], i) => {
      if (i) expect(t - said[i - 1][0]).toBeGreaterThanOrEqual(TALK.after);
      if (last[id]) expect(t - last[id]).toBeGreaterThanOrEqual(TALK.again);
      last[id] = t;
    });
  });
  it('silent while somebody speaks, during an attack, and when the land is decided; what waits too long is dropped', () => {
    const at = 3000, storm = { [at]: sky('storm') };
    expect(pass(make(), 4000, storm)).toHaveLength(1);
    const scene = make();
    pass(scene, 4000, { 2900: { type: 'say', god: 0, who: 'oda', line: 'l1.in1', scene: 'in' }, ...storm }, { leave: true });
    expect(scene.hud.dialog.text).toBe('l1.in1'); nextLine(scene); expect(scene.hud.dialog).toBe(null);
    const war = make(); war.sim.sys.goals.alarm = 9000;
    expect(pass(war, 5000, storm)).toEqual([]);
    const over = make(); hudEvent(over, { type: 'landWon', god: 0 });
    expect(pass(over, 5000, storm)).toEqual([]);
    // It finds its quiet moment as soon as the attack is over
    const soon = make(); soon.sim.sys.goals.alarm = at + TALK.begin + 100;
    expect(pass(soon, 5000, storm)[0][0]).toBeGreaterThanOrEqual(at + TALK.begin + 100);
  });
  it('a real land: a handful in its own weather, and the hash knows nothing of it', { timeout: 60_000 }, () => {
    const watched = make(1, 'cove'), alone = new Sim({ land: 'cove', seed: 1 }), said = [];
    for (let i = 0; i < 9000; i++) {
      watched.sim.step(); alone.step();
      for (const e of watched.sim.events) hudEvent(watched, e);
      if (i % 5 === 0) refreshHud(watched, 0);
      if (watched.hud.dialog) { said.push(watched.hud.dialog.text); nextLine(watched); }
      if (i % 1000 === 0) expect(watched.sim.hash()).toBe(alone.hash());
    }
    expect(watched.sim.hash()).toBe(alone.hash());
    expect(said.filter((id) => id.startsWith('sky.')).length).toBeLessThanOrEqual(3);
  });
});
