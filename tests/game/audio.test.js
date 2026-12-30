import { describe, expect, it } from 'vitest';
import { statSync } from 'node:fs';
import { Sim } from '../../src/sim/sim.js';
import { LAND_ORDER } from '../../src/sim/lands/index.js';
import { Events, vocal } from '../../src/audio/events.js';
import { nextIndex, perspective } from '../../src/audio/mixer.js';
import { Scene } from '../../src/audio/scene.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import { PEOPLE } from '../../src/sim/data/people.js';
import clips from '../../src/audio/clips.json';

const rig = { x: 200, z: 300, yaw: 0, dist: 20 };
const output = () => ({
  ctx: { currentTime: 0 }, heard: [], loaded: [],
  load(bank) { this.loaded.push(bank); },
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

  it('distinguishes planting, entangling, cutting, healing and the two endings of a world tree', () => {
    const mix = output(), events = new Events(mix), sim = { get: () => undefined };
    const send = (type, data) => events.receive({ type, god: 0, x: 400, z: 300, ...data }, sim, 0);
    const miracle = 'overgrowth', wonder = 'worldtree';
    send('prepared', { miracle });
    send('miracleHit', { miracle, mode: 'pour' });
    send('sprout', { miracle });
    send('sprout', {});
    send('miracleHit', { miracle, mode: 'throw' });
    send('vinesCut', {});
    send('wonder', { wonder });
    send('wonderBegins', { wonder });
    send('healed', {});
    send('healed', { wonder });
    send('wonderEnd', { wonder });
    send('wonderEnd', { wonder, destroyed: 1 });
    send('rift', { n: 1 });
    send('hail', { hit: 12 });
    send('hail', { hit: 52 });
    expect(mix.loaded).toEqual(['roots', 'canopy']);
    expect(mix.heard.map(e => e.key)).toEqual(['prepare', 'bloom', 'leaf', 'lift', 'bind', 'sever',
      'charge', 'treeRise', 'renew', 'treeFade', 'treeFall', 'fissure', 'sleet', 'hailHit']);
    expect(mix.heard.at(-1).gain).toBeGreaterThan(mix.heard.at(-2).gain);
  });

  it('follows the gestures of the three companions without replaying their deed on completion', () => {
    const sim = new Sim({ land: 'village' }), mix = output(), scene = new Scene(mix);
    const [c] = sim.all('creature'), events = new Events(mix);
    for (const [species, anim, sound, foot] of [
      ['deer', 'listen', 'snort', 'hoof'], ['panda', 'snack', 'bamboo', 'paw'], ['penguin', 'clap', 'flap', 'waddle'],
    ]) {
      c.species = species;
      expect(vocal(c, 'Hurt').key).toBe(species + 'Hurt');
      c.anim = 'walk';
      scene.update(sim, 0, rig, false);
      c.anim = anim;
      scene.update(sim, 0, rig, false);
      events.receive({ type: 'creatureDeed', id: c.id, deed: 'quirk.' + anim }, sim, 0);
      expect(mix.heard.filter(e => e.at === c).map(e => e.key)).toEqual([foot, sound]);
      mix.heard.length = 0;
    }
    c.species = 'panda';
    c.anim = 'sit';
    for (let i = 0; i < 3; i++) scene.update(sim, 0, rig, false);
    expect(mix.heard.filter(e => e.key === 'sit')).toHaveLength(1);
  });

  it('separates local wonders from the island and from each other', () => {
    const sim = new Sim({ land: 'village' }), mix = output(), scene = new Scene(mix);
    for (const type of ['worldtree', 'worldtree', 'hailstorm', 'earthquake']) {
      sim.add({ kind: 'wonder', type, x: 200000, z: 300000, from: 1, until: 100 });
    }
    const hear = tick => {
      sim.tick = tick;
      mix.heard.length = 0;
      scene.update(sim, 0, rig, true);
      expect(mix.heard.filter(e => e.key === 'air').map(e => e.at)).toEqual([null]);
      return mix.heard.filter(e => e.at?.kind === 'wonder');
    };
    expect(hear(0)).toEqual([]);
    const beds = hear(1);
    expect(beds.map(e => e.key)).toEqual(['canopy', 'canopy', 'ice', 'fault']);
    expect(new Set(beds.map(e => e.tag)).size).toBe(4);
    expect(hear(99)[2].gain).toBeGreaterThan(beds[2].gain);
    expect(hear(100)).toEqual([]);
  });

  it('places Kambari ambience at finished buildings and follows the local clock', () => {
    const sim = new Sim({ land: 'skirmish', options: { people: 'kambara' } });
    const town = [...sim.all('town')].find(t => t.god === 0);
    const house = [...sim.all('building')].find(b => b.town === town.id && !b.site);
    const mix = output(), scene = new Scene(mix);
    const listen = mild => {
      mix.heard.length = 0;
      scene.village(sim, house.x, house.z, 20, false, mild);
      return mix.heard.filter(e => clips[e.key].bank === 'terraces' && e.loop).map(e => e.key);
    };
    expect(listen(true)).toEqual(['dryGrass']);
    sim.sys.clock = { shift: PEOPLE.eveningAt };
    expect(listen(true)).toEqual(['crickets']);
    expect(listen(false)).toEqual([]);
    town.people = 'lindra';
    expect(listen(true)).toEqual([]);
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
