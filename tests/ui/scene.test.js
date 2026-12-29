// Scenes and lines of the campaign as the player gets them.
import { afterEach, describe, expect, it } from 'vitest';
import { hudEvent, linesOf, newHud, nextLine, refreshHud, resetHud, skipScene } from '../../src/game/hud.js';
import { Tour } from '../../src/game/tour.js';
import { DICTS, i18n } from '../../src/i18n/index.js';
import { LINES } from '../../src/sim/data/lines.js';
import { Sim } from '../../src/sim/sim.js';
import { act, finish } from '../../src/sim/systems/goals/actions.js';
import { deed } from '../../src/sim/systems/goals/tree.js';
import { view } from '../../src/sim/systems/goals/world.js';
import { JOURNEY, wayOf } from '../../src/ui/journey.js';
import { device, noteInput, spoken } from '../../src/ui/words.js';

const lang = i18n.lang;
afterEach(() => { i18n.lang = lang; });

function story(land, options = {}) {
  const shown = [], sim = new Sim({ land, seed: 3, options: { story: 1, ...options } });
  const g = { sim, god: 0, speed: 1, hud: newHud(), tools: null, tour: { busy: false, show: (p, back) => shown.push([p.map((q) => [Math.round(q.x), Math.round(q.z)]), !!back]), open: () => shown.push('open') } };
  resetHud(g); refreshHud(g, 0);
  const tell = () => { for (const e of sim.events) hudEvent(g, e); };
  return { g, sim, hud: g.hud, shown, tell, run(n) { for (let i = 0; i < n; i++) { sim.step(); tell(); } refreshHud(g, 0); } };
}
/** Reads on until nothing is left or the scene ends. */
function read(g, scene = true) { const out = []; while (g.hud.dialog && !!g.hud.dialog.scene === scene) { out.push(g.hud.dialog.text); nextLine(g); } return out; }
const keys = (re) => Object.keys(LINES).filter((k) => re.test(k));

describe('lines', () => {
  it('none reaches the player with raw braces, in any language and with any input', () => {
    for (const l of ['de', 'en']) for (const kind of ['mouse', 'touch']) {
      i18n.lang = l; device.kind = kind;
      for (const id in LINES) { const s = spoken(id); expect([id, /[{}]/.test(s), s.length > 0 && s !== id]).toEqual([id, false, true]); }
    }
  });
  it('they speak of the input used last', () => {
    i18n.lang = 'de';
    // no line of the campaign names a grip any more; a story of one's own may
    const own = { de: '{grab} hebt ihn auf, {move}', en: '{grab} lifts it, {move}' };
    noteInput({ pointerType: 'touch' }); expect(spoken(own)).toMatch(/^Langes Drücken hebt ihn auf, Wischen/);
    noteInput({ pointerType: 'mouse' }); expect(spoken(own)).toMatch(/^Halten mit links hebt ihn auf, Ziehen/);
  });
});

describe('scenes', () => {
  it.each([['beach', 1], ['cove', 2], ['fjell', 3]])('%s: opening, play, end by alignment, in the order of the story', (land, no) => {
    for (const [alignment, way] of [[500, 'g'], [-500, 'b'], [0, 'n']]) {
      const { g, sim, hud, shown, run, tell } = story(land);
      run(20);
      expect([hud.dialog.talk, hud.dialog.scene, hud.held, hud.paused]).toEqual(['in', '', false, false]);
      run(300);
      expect(hud.held).toBe(false); // the hand is free from the first moment, nobody waits for the reader
      const said = []; while (hud.dialog?.talk === 'in') { said.push(hud.dialog.text); nextLine(g); }
      expect(said).toEqual(keys(new RegExp(`^l${no}\\.(in\\d|answer)$`)).filter((k) => !['l1.in1', 'l1.in4'].includes(k))); // these two come when their moment has come
      expect([hud.held, shown]).toEqual([false, ['open']]);
      while (hud.dialog) nextLine(g);
      sim.gods[0].alignment = alignment;
      hudEvent(g, { type: 'say', god: 0, who: 'flaum', line: 'l1.t2.tip' });
      sim.events = []; finish(view(sim), 'won'); tell();
      expect([hud.over, hud.held, wayOf(alignment)]).toEqual(['won', true, way]);
      expect(read(g)).toEqual(keys(new RegExp(`^l${no}\\.(out\\.${way}\\d|depart\\d|missed|window\\d)$`)));
      expect([hud.dialog, hud.held]).toEqual([null, false]);
    }
  });
  it('end of the story: the shared beginning, then the way, then the last word', () => {
    const { g, sim, hud, run, tell } = story('beach');
    run(1); skipScene(g);
    sim.gods[0].alignment = -900; sim.events = [];
    act(view(sim), [deed('scene', 'end.0'), deed('end')], { kind: 'event' }); tell();
    expect([hud.ending, hud.held]).toEqual(['b', true]);
    expect(read(g)).toEqual([...keys(/^end\.0[a-z]$/), ...keys(/^end\.b\d$/), 'after.b']);
  });
  it('skipping drops the scene, not the lines after it', () => {
    const { g, hud, run } = story('beach');
    run(10);
    skipScene(g);
    expect([hud.dialog.text, hud.dialog.scene]).toEqual(['l1.t01', '']);
  });
  it('look: with its line in a scene, at once in play, as a message for busy hands; kept in saved games', () => {
    const { g, hud, shown } = story('empty'), say = (line, scene) => hudEvent(g, { type: 'say', god: 0, who: 'oda', line, scene }), look = (x) => hudEvent(g, { type: 'look', god: 0, x: x * 1000, z: 5000 });
    look(1);
    say('l1.out.g1', 'out'); say('l1.out.g2', 'out'); look(2);
    expect(shown).toEqual([[[[1, 5]], true]]);
    expect(linesOf(g)[1].look).toEqual([{ x: 2, z: 5 }]);
    nextLine(g);
    expect(shown[1]).toEqual([[[2, 5]], false]);
    look(3);
    expect(shown[2]).toEqual([[[3, 5]], false]);
    nextLine(g); g.tour.busy = true; look(4);
    expect([shown.length, hud.messages.at(-1)]).toMatchObject([3, { key: 'msg.look', at: { x: 4, z: 5 } }]);
  });
  it('the journey knows all places of the story', () => { expect(JOURNEY.map((l) => `land.${l}` in DICTS.en)).toEqual(Array(8).fill(true)); });
});

describe('tour', () => {
  /** Rig that flies in the given time */
  function setup(calm = false) {
    const rig = { x: 0, z: 0, dist: 60, drive: { x: 0 }, flight: null, seen: [], lookAt(x, z, { dist = this.dist, instant, time } = {}) { this.seen.push([x, z]); this.x = x; this.z = z; this.dist = dist; this.flight = instant || calm ? null : { left: time }; } };
    const tour = new Tour({ rig, input: {}, hud: newHud(), handControl: {} });
    return { rig, tour, run(s) { for (let t = 0; t < s; t += 0.1) { tour.update(0.1); if (rig.flight && (rig.flight.left -= 0.1) <= 0) rig.flight = null; } } };
  }
  it.each([false, true])('shows the places in order and returns (reduced motion: %s)', (calm) => {
    const { rig, tour, run } = setup(calm);
    tour.show([{ x: 100, z: 0 }], true); tour.show([{ x: 0, z: 100 }], true);
    run(30);
    expect([rig.seen, tour.on]).toEqual([[[100, 0], [0, 100], [0, 0]], false]);
  });
  it('ends as soon as the player moves the camera, and does not return', () => {
    const { rig, tour, run } = setup();
    tour.show([{ x: 100, z: 0 }], true);
    run(0.5); rig.drive.x = 1; run(0.1); rig.drive.x = 0; run(20);
    expect([rig.seen, rig.flight, tour.on]).toEqual([[[100, 0]], null, false]);
  });
  it('opens from far away', () => {
    const { rig, tour, run } = setup();
    tour.open();
    expect([rig.dist, rig.flight.left > 5]).toEqual([60, true]);
    run(10);
    expect(tour.on).toBe(false);
  });
});
