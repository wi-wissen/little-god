// The picture of a player who is not the first god, and the colours of the seats where several play.
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { AlignMap } from '../../src/render/alignMap.js';
import { seatTone, selfOf, toneOf } from '../../src/render/effects/shared.js';
import { SEATS } from '../../src/render/signs/tones.js';
import { createQuests } from '../../src/render/views/quests.js';
import { createRealms } from '../../src/render/views/realms.js';
import { SEATS as RULES } from '../../src/sim/data/rival.js';
import { LANDS } from '../../src/sim/lands/index.js';
import { landLike } from '../../src/sim/scripting/land.js';
import { Sim } from '../../src/sim/sim.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { townOf } from '../../src/sim/town.js';
import { land } from '../sim/scripting/helper.js';

const game = () => new Sim({ land: 'skirmish', seed: 1, options: { seats: [{ kind: 'human', team: 0, colour: 3 }, { kind: 'human', team: 1, colour: 1 }, { kind: 'human', team: 0 }] } });

describe('the picture of any seat', () => {
  it('has a colour for every seat, none where one plays alone', () => {
    expect(SEATS).toHaveLength(RULES.colours);
    expect(new Set(SEATS).size).toBe(RULES.colours);
    const sim = game();
    expect(sim.gods.map((g) => toneOf(g).getHexString())).toEqual([SEATS[3], SEATS[1], SEATS[2]].map((c) => new T.Color(c).getHexString()));
    const alone = new Sim({ land: 'skirmish', seed: 1, options: {} });
    expect(seatTone(alone.gods[0])).toBe(null);
    expect(selfOf({})).toBe(0);
  });
  it('takes the alignment of the own god', () => {
    const sim = game(), map = new AlignMap();
    sim.gods[1].alignment = -1000;
    map.update(sim, 0, true, 1); expect(map.at(5, 5)).toBe(0);
    map.update(sim, 0, true); expect(map.at(5, 5)).toBe(0.5);
  });
  it('draws the realms from above in the colours of the seats, foes hatched', () => {
    const sim = game(), scene = new T.Scene(), camera = new T.PerspectiveCamera(), ctx = { god: 1, sim, scene, camera, quality: { tier: 'low' }, world: { quiet: false } }, view = createRealms(ctx);
    sim.run(20);
    addPlatoon(sim, townOf(sim, 1), 'sword', 5, townOf(sim, 1).x, townOf(sim, 1).z).busy = 1;
    camera.position.set(256, 400, 256); camera.updateMatrixWorld();
    for (let i = 0; i < 20; i++) view.update({ dt: 0.1, time: i / 10, alpha: 1, sim, pos: () => null });
    const { uMap, uTone, uKinds } = view.stats.mesh.material.uniforms, sums = [0, 0, 0, 0];
    uMap.value.image.data.forEach((v, i) => { sums[i % 4] += v; });
    expect(sums.map((n) => n > 0)).toEqual([true, true, true, false]);
    expect(uTone.value.slice(0, 3).map((c) => c.getHexString())).toEqual(sim.gods.map((g) => toneOf(g).getHexString()));
    expect(uKinds.value.slice(0, 3).map((v) => v.toArray())).toEqual([[0, 1, 0], [1, 0, 0], [0, 1, 0]]);
    view.dispose();
  });
  it('shows the quests of the own god, not those of the first one', () => {
    const { table, lines, texts, acts, script, no } = land(`quest("q1", when=after(1), at="home", title=text(de="A", en="A"), ask=line("mira", de="Na?", en="Well?"),
      good=way(flag("kind") == 1, line=line("mira", de="Gut", en="Good")), evil=way(flag("mean") == 1, line=line("oda", de="Weh", en="Ouch")))`);
    LANDS.sharedQuests = landLike(LANDS.skirmish, { table, lines, texts, acts, script, no, free: 0 });
    const sim = new Sim({ land: 'sharedQuests', seed: 3, options: { story: 1, seats: [{ kind: 'human', team: 0 }, { kind: 'human', team: 1 }] } });
    sim.run(20); sim.gods[0].flags = { kind: 1 }; sim.run(20);
    const marks = [0, 1].map((god) => {
      const view = createQuests({ god, sim, scene: new T.Scene(), camera: new T.PerspectiveCamera(), quality: { tier: 'low' }, world: { quiet: false } });
      view.update({ dt: 0.1, time: 1 });
      return [...view.stats.marks.keys()];
    });
    delete LANDS.sharedQuests;
    expect(marks).toEqual([[], ['q1']]);
  });
});
