// Two knocks with the same pause everywhere, and the lines around them (src/game/knocks.js)
import { describe, expect, it } from 'vitest';
import clips from '../../src/audio/clips.json';
import { Knocks, KNOCKS, PAUSE, jolt } from '../../src/game/knocks.js';
import { LINES } from '../../src/sim/data/lines.js';

const table = (text, speaking = false) => {
  const heard = [], g = { t: 0, hud: { dialog: { id: 7, text, scene: 'end' }, ending: '', paused: false }, world: {}, sound: { speech: { speaking }, mix: { load() {}, play: (key, at, gain, o) => heard.push([Math.round(g.t * 100) / 100, key, o.rate]) } } };
  let next = 0; const k = new Knocks(g, () => { next++; g.hud.dialog = null; });
  return { g, k, heard, run: (s) => { for (let i = 0; i < s * 100; i++) { g.t += 0.01; k.update(0.01); } }, get next() { return next; } };
};
const gaps = (heard) => heard.flatMap(([t], i) => (i % 2 ? [t - heard[i - 1][0]] : []));

describe('knocking', () => {
  it('always comes in twos with the same pause, on sounds and lines that exist', () => {
    for (const [line, { hits, lasts }] of Object.entries(KNOCKS)) {
      expect(LINES[line], line).toBeTruthy(); expect(hits.length % 2).toBe(0); expect(hits.at(-1)[0]).toBeLessThan(lasts);
      hits.forEach(([at, key], i) => { expect(clips[key], key).toBeTruthy(); if (i % 2) expect(at - hits[i - 1][0]).toBeCloseTo(PAUSE); });
    }
  });
  it('the thumb first, then Oda: her voice waits for both knocks', () => {
    const o = table('end.0l'); expect(o.k.early).toBe(true); o.run(1); expect(o.heard.map((h) => h[1])).toEqual(['stone', 'stone']); expect(gaps(o.heard)[0]).toBeCloseTo(PAUSE, 1); expect(o.k.early).toBe(true);
    o.run(1); expect(o.k.early).toBe(false); expect(o.k.after()).toBe(false); expect(o.next).toBe(0);
  });
  it.each(['end.n9', 'l3.window4'])('%s: said to its end, then two knocks and two for an answer, then the story goes on', (line) => {
    const o = table(line, true); o.run(9); expect(o.heard).toEqual([]); o.g.sound.speech.speaking = false; expect(o.k.early).toBe(false); expect(o.k.after()).toBe(true);
    o.run(3); expect(o.heard).toHaveLength(4); for (const p of gaps(o.heard)) expect(p).toBeCloseTo(PAUSE, 1); expect(o.heard[0][2]).not.toBe(o.heard[2][2]); o.run(2); expect(o.next).toBe(1); expect(o.g.world.knock).toBe(null);
  });
  it('on a slow device the two never fall together and the pause stays within one frame', () => {
    const o = table('end.0l'); for (let i = 0; i < 6; i++) { o.g.t += 0.4; o.k.update(0.4); }
    expect(o.heard).toHaveLength(2); expect(Math.abs(gaps(o.heard)[0] - PAUSE)).toBeLessThan(0.4);
  });
  it('without a voice they come once the line could be read, and nobody turns the page for the player', () => {
    const o = table('end.n9'); o.run(4); expect(o.heard).toEqual([]); o.run(20); expect(o.heard).toHaveLength(4); expect(o.next).toBe(0);
  });
  it('left out or paused nothing is heard, and other lines know nothing of it', () => {
    const o = table('end.n9'); o.k.update(0.05); o.k.after(); o.g.hud.paused = true; o.run(3); expect(o.heard).toEqual([]); o.g.hud = { dialog: { id: 8, text: 'after.n' } }; o.run(9); expect([o.heard, o.next, o.k.early, o.k.after()]).toEqual([[], 0, false, false]);
  });
  it('the wood jumps with every knock', () => { expect(jolt({ text: 'end.n9', t: 0.3, hits: [0.1] }, 'end.n9')).toBeGreaterThan(0.9); expect(jolt({ text: 'end.n9', t: 1, hits: [0.1] }, 'end.n9')).toBe(0); expect(jolt(null, 'end.n9')).toBe(0); });
});
