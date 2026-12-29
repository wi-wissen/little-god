import { describe, expect, it } from 'vitest';
import { statSync } from 'node:fs';
import { Sim } from '../../src/sim/sim.js';
import { LAND_ORDER } from '../../src/sim/lands/index.js';
import { Events, vocal } from '../../src/audio/events.js';
import { nextIndex, perspective } from '../../src/audio/mixer.js';
import { Scene } from '../../src/audio/scene.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import clips from '../../src/audio/clips.json';

const rig = { x: 200, z: 300, yaw: 0, dist: 20 };
const output = () => ({
  ctx: { currentTime: 0 }, heard: [],
  play(key, at, gain, options = {}) {
    expect(clips[key], key).toBeDefined();
    expect(Number.isFinite(gain)).toBe(true);
    if (at) expect(Number.isFinite(at.x + at.z)).toBe(true);
    this.heard.push({ key, at, gain, ...options });
  },
});

describe('local audio', () => {
  it('keeps the banks small and regions isolated', () => {
    const banks = new Map();
    for (const { bank, clips: regions } of Object.values(clips)) {
      if (!banks.has(bank)) banks.set(bank, []);
      banks.get(bank).push(...regions);
    }
    let bytes = 0;
    for (const [bank, regions] of banks) {
      bytes += statSync(new URL('../../public/audio/' + bank + '.mp3', import.meta.url)).size;
      let end = 0;
      for (const [offset, duration] of regions.sort(([a],[b]) => a - b)) {
        expect(offset - end).toBeGreaterThan(.1);
        expect(duration).toBeGreaterThan(.04);
        end = offset + duration;
      }
    }
    expect(bytes).toBeLessThan(6 * 1024 ** 2);
  });

  it('moves with camera yaw, zoom and terrain', () => {
    const right = { x: 212000, z: 300000 };
    const close = perspective(rig, right, 30);
    expect(close.pan).toBeGreaterThan(0);
    expect(perspective({ ...rig, yaw: Math.PI }, right, 30).pan).toBeCloseTo(-close.pan);
    expect(perspective({ ...rig, dist: 280 }, right, 30).gain).toBe(0);
    expect(perspective(rig, right, 30, true).hz).toBeLessThan(close.hz);
  });

  it('avoids repeating a take when alternatives exist', () => {
    for (const { clips: takes } of Object.values(clips)) {
      const n = takes.length;
      for (let i = 0; i < n; i++) for (const draw of [0, .3, .65, .999]) {
        const j = nextIndex(n, i, draw);
        expect(j >= 0 && j < n && (n === 1 || j !== i)).toBe(true);
      }
    }
  });

  it('uses the right species and gives each strike just one large impact', () => {
    for (const species of CREATURE.allSpecies) {
      for (const mood of ['Happy','Call','Roar','Hurt']) {
        const voice = vocal({ species, grow: 900 }, mood);
        expect(clips[voice.key]).toBeDefined();
        expect(voice.key.startsWith(species)).toBe(true);
      }
    }
    const mix = output(), events = new Events(mix);
    const c = { kind: 'creature', species: 'lion', grow: 1000, x: 23, z: 54 };
    const sim = { get: id => id === 4 ? c : undefined };
    const send = (type, data) => events.receive({ type, god: 0, ...data }, sim, 0);
    send('stroked', { id: 4 });
    send('prepared', { miracle: 'lightning', god: 1 });
    send('prepared', { miracle: 'lightning' });
    send('miracleHit', { miracle: 'lightning' });
    for (let n = 0; n < 3; n++) send('strike', { n });
    for (let n = 0; n < 2; n++) send('miracleHit', { id: 5, miracle: 'fire' });
    send('miracleEnd', { id: 5 });
    expect(events.bounces.size).toBe(0);
    expect(mix.heard.map(e => e.key)).toEqual(['lionHappy','charge','judgement','arc','arc','fireHit','skip']);
    expect(mix.heard[2].duck).toBe(true);
  });

  it('leaves sustained fire to the scene and skips the damage pulses', () => {
    const mix = output(), events = new Events(mix);
    const sim = { get: () => ({ x: 0, z: 0 }), cache: { burning: new Map() } };
    const hit = { type: 'damaged', id: 5, hp: 100, amount: 80 };
    events.receive(hit, sim, 0);
    sim.cache.burning.set(5, {});
    events.receive(hit, sim, 0);
    expect(mix.heard.map(e => e.key)).toEqual(['gravel']);
  });

  it.each(LAND_ORDER)('opens the soundscape for %s with the campaign running', land => {
    const sim = new Sim({ land, options: { story: 1 } });
    const mix = output(), scene = new Scene(mix), events = new Events(mix);
    for (let i = 0; i < 6; i++) {
      sim.step();
      for (const e of sim.events) events.receive(e, sim, 0);
      mix.ctx.currentTime += .15;
      scene.update(sim, 0, rig, true);
    }
    expect(mix.heard.some(v => v.key === 'air' && v.loop)).toBe(true);
  });

  it('reads a living village without changing the state or the random stream', () => {
    const sim = new Sim({ land: 'village' }), [town] = sim.all('town');
    const view = { ...rig, x: town.x / 1000, z: town.z / 1000 };
    const mix = output(), scene = new Scene(mix), events = new Events(mix);
    for (let i = 0; i < 30; i++) {
      sim.step();
      const before = sim.hash();
      for (const e of sim.events) events.receive(e, sim, 0);
      mix.ctx.currentTime += .35;
      scene.update(sim, 0, view, false);
      expect(sim.hash()).toBe(before);
    }
    expect(mix.heard.some(v => v.key === 'square' && v.loop)).toBe(true);
  });
});
