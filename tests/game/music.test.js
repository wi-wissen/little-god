import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { LAND_ORDER } from '../../src/sim/lands/index.js';
import { everyday, Moments, urgent } from '../../src/audio/music.js';
import { recording, wordAt } from '../../src/audio/speech.js';
import { t } from '../../src/i18n/index.js';
import index from '../../src/audio/speech.json';

const file = (p) => existsSync(new URL(`../../public/audio/${p}.mp3`, import.meta.url));
const sim = { all: () => [{ x: 0, z: 0, god: 0 }, { x: 100000, z: 0, god: 1 }], get: () => null };
const blow = (x, more = {}) => ({ type: 'clash', x, z: 0, ...more });

describe('music', () => {
  it('has a recording for every piece and never fewer than one for everyday life', () => {
    const all = ['sublime', 'playful', 'siege', 'attack'];
    for (const land of [...LAND_ORDER, 'village']) for (const a of [-1000, -250, -200, 0, 150, 1000]) all.push(...everyday(land, a));
    for (const ending of ['g', 'b', 'n']) for (const talking of [true, false]) all.push(urgent({ ending, talking }));
    all.push(urgent({ over: 'won' }), urgent({ over: 'lost' }));
    for (const p of new Set(all)) expect(file(`music/${p}`), p).toBe(true);
  });

  it('sides with the god and with the land', () => {
    expect(everyday('fjell', -900)).toEqual(['evil1', 'evil2']);
    expect(everyday('fjell', 0)[0]).toBe('fjell');
    expect(everyday('beach', 0)[0]).toBe('good1');
    expect(everyday('beach', 500)).not.toContain('neutral');
  });

  it('nobody sings while somebody speaks', () => {
    expect(urgent({ ending: 'g', talking: true })).toBe('sublime');
    expect(urgent({ ending: 'g', talking: false })).toBe('supper');
    expect(urgent({ ending: 'b', talking: false, over: 'won' })).toBe('supper-dark');
  });

  it('tells a siege from an attack and lets go after a while', () => {
    const home = new Moments(), away = new Moments(), others = new Moments();
    for (const t of [1, 2, 3]) { home.receive(blow(1000, { god: 1 }), sim, 0, t); away.receive(blow(90000, { god: 0 }), sim, 0, t); others.receive(blow(90000, { god: 1, by: 2 }), sim, 0, t); }
    expect([home, away, others].map((m) => m.read(4).fight)).toEqual(['siege', 'attack', '']);
    expect(home.read(24).fight).toBe('siege');
    expect(home.read(26).fight).toBe('');
  });

  it('a single blow is no fight', () => {
    const m = new Moments();
    m.receive(blow(0, { god: 0 }), sim, 0, 1);
    m.receive(blow(0, { god: 0 }), sim, 0, 40);
    expect(m.read(41).fight).toBe('');
  });

  it('playing with the creature brings its piece only now and then', () => {
    const m = new Moments(), stroke = (t) => m.receive({ type: 'stroked', god: 0 }, sim, 0, t);
    [1, 2, 3].forEach(stroke);
    expect(m.read(3).fond).toBe(true);
    [30, 31, 32].forEach(stroke);
    expect(m.read(32).fond).toBe(false);
  });
});

describe('spoken lines', () => {
  it('finds a line, or its version for the kind of input', () => {
    const list = { de: { a: [0, 9], 'tip.mouse': [0, 9], 'tip.touch': [0, 9] } };
    expect(recording(list, 'de', 'a')).toBe('a');
    expect(recording(list, 'de', 'tip', 'touch')).toBe('tip.touch');
    expect(recording(list, 'en', 'a')).toBe('');
    expect(recording(list, 'de', { de: 'x' })).toBe('');
    // Mira's general calls: the age she has in the land
    const ages = { de: { 'any.fire.age9': [0, 9], 'any.fire.age21': [0, 9] } };
    expect([0, 1, 6].map((land) => recording(ages, 'de', 'any.fire', 'mouse', land))).toEqual(['any.fire.age9', 'any.fire.age9', 'any.fire.age21']);
  });
  it('knows the word that is being said', () => {
    expect([0, 99, 100, 450, 899, 900].map((ms) => wordAt([50, 100, 400, 900], ms))).toEqual([-1, 0, 1, 2, 2, -1]);
  });
  it('lists only what is there', () => {
    for (const [lang, all] of Object.entries(index)) for (const [id, times] of Object.entries(all)) {
      expect(file(`speech/${lang}/${id}`), `${lang} ${id}`).toBe(true);
      const [, line, kind] = id.match(/^(.*?)(?:\.(mouse|touch|age\d+))?$/), text = t(line, { grab: t(`ui.input.grab.${kind}`, {}, lang), move: t(`ui.input.move.${kind}`, {}, lang) }, lang).replace(/\s*\{\w+\}/g, ''); // {pull}, {turn}, {zoom} are read, not spoken
      expect(times.length, `${lang} ${id}`).toBe(text.split(/\s+/).length + 1);
    }
  });
});
