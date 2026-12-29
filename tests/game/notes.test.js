// Silent labels at things of the story: only close by, only what helps now, the same in both languages.
import { describe, expect, it } from 'vitest';
import { NEAR, NOTES, notesOf as labels } from '../../src/game/notes.js';
import { DICTS } from '../../src/i18n/index.js';
import { addRelic } from '../../src/sim/systems/relics.js';
import { Sim } from '../../src/sim/sim.js';

const notesOf = (sim, p) => labels({ sim, god: 0 }, [p]);
const begin = (land) => { const sim = new Sim({ land, seed: 1, options: { story: 1 } }); for (let i = 0; i < 30; i++) sim.step(); return sim; };
const at = (sim, n, dx = 0) => ({ x: sim.def.places[n].x / 1000 + dx, z: sim.def.places[n].z / 1000 }), ids = (sim, p) => notesOf(sim, p).map((n) => n.id);

describe('labels', () => {
  it('count the stones of the tower', () => {
    const sim = begin('blossom'); expect(notesOf(sim, at(sim, 'Ptower'))).toMatchObject([{ text: 'tower', params: { n: 4, all: 6 } }]); expect(notesOf(sim, at(sim, 'Ptower', NEAR + 1))).toEqual([]);
    sim.sys.goals.rows.k2.s = 2; expect(ids(sim, at(sim, 'Ptower'))).toEqual([]);
  });
  it('of two in one group only the closer one is there', () => {
    const sim = begin('blossom'); expect(ids(sim, at(sim, 'Peasel'))).toEqual(['easel']); expect(ids(sim, at(sim, 'Pview'))).toEqual(['viewpoint']);
    const lake = begin('lake'); expect(ids(lake, at(lake, 'Pferry2'))).toEqual(['north']); expect(ids(lake, at(lake, 'Pcount', 6))).toEqual([]); lake.sys.goals.rows.q4.s = 1; expect(ids(lake, at(lake, 'Pcount', 6))).toEqual(['barrels']);
    lake.sys.goals.rows.q1.s = 1; addRelic(lake, 'plan_a', 180000, 372000); addRelic(lake, 'plan_b', 187000, 373000); expect(ids(lake, { x: 180, z: 372 })).toEqual(['siren']); expect(ids(lake, { x: 188, z: 373 })).toEqual(['quake']);
  });
  it('a function decides itself with close: Infinity, and sees what the hand holds', () => {
    const sim = begin('lake'), was = NOTES.lake, bush = [...sim.all('person')].find((p) => p.named === 'mira'), seen = [];
    try { NOTES.lake = [(_, { holds }) => { seen.push(holds?.id ?? 0); return holds ? { text: 'barrels', at: { x: 9000, z: 9000 }, close: Infinity, mark: 1 } : null; }]; expect(notesOf(sim, { x: 400, z: 400 })).toEqual([]); sim.command({ type: 'grab', god: 0, target: bush.id }); sim.step(); expect(notesOf(sim, { x: 400, z: 400 })).toMatchObject([{ text: 'barrels', mark: 1, x: 9, z: 9 }]); expect(seen).toEqual([0, bush.id]); } finally { NOTES.lake = was; }
  });
  it('are written in both languages and need no story', () => {
    for (const k of ['easel', 'viewpoint', 'tower', 'north', 'barrels', 'siren', 'quake', 'sirenHere', 'quakeHere', 'names', 'falcon', 'betray', 'arrowQuay', 'arrowBacks', 'toQuay', 'toBacks', 'stage', 'square', 'mirrorHome', 'mirrorOwn', 'lots1', 'lots2', 'lotsSwap']) for (const l of ['de', 'en']) expect(DICTS[l][`note.${k}`], `${l} ${k}`).toBeTruthy();
    expect(notesOf(new Sim({ land: 'blossom', seed: 1 }), { x: 66, z: 238 })).toEqual([]);
  });
});
