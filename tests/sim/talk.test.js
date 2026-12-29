// What the stories say and in which order (systems/goals/talk.js), whose advice comes first, and where the player is looking.
import { afterEach, describe, expect, it } from 'vitest';
import { LANDS } from '../../src/sim/lands/index.js';
import { LINES } from '../../src/sim/data/lines.js';
import { Sim } from '../../src/sim/sim.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { ACTIONS, heedOf, landSide } from '../../src/sim/systems/goals/actions.js';
import relics from '../../src/sim/systems/relics.js';
import { carryOver, questsOf } from '../../src/sim/systems/goals.js';
import { FOLLOWING, REPLIES, farewell, linesOf, scene, speak } from '../../src/sim/systems/goals/talk.js';
import { VALUES } from '../../src/sim/systems/goals/values.js';
import { view } from '../../src/sim/systems/goals/world.js';
import { compare, num, value } from '../../src/sim/systems/goals/tree.js';

const M = 1000, table = LANDS.beach.table, other = LANDS.blossom.table, mana = (n) => compare('>=', value('mana'), num(n));
afterEach(() => { LANDS.beach.table = table; LANDS.blossom.table = other; });
const story = (from) => new Sim({ land: 'beach', seed: 1, options: { story: 1, ...(from ? { from } : {}) } });
/** Land 5: its second quest has both advisors and both answers */
const tale = (from) => new Sim({ land: 'blossom', seed: 1, options: { story: 1, ...(from ? { from } : {}) } });
const said = (sim, run) => { sim.events = []; run(view(sim)); return sim.events.filter((e) => e.type === 'say'); };

describe('order of the lines', () => {
  it('that of the script, not of the alphabet', () => {
    expect(linesOf('l7.in').map((l) => l.slice(5))).toEqual(['1', '2', '4', '5', '3']);
    expect(linesOf('end.0').map((l) => l.slice(5)).join('')).toBe('klabcijdefgh');
    expect(linesOf('l1.home')).toEqual(['l1.home1', 'l1.home2', 'l1.home3', 'l1.home4']);
  });
  it('Lotte answers from below before Mira and the others go on', () => {
    expect(said(story(), (w) => scene(w, 'l2.in', 'in')).map((e) => e.line)).toEqual(['l2.in1', 'l2.in2', 'l2.answer', 'l2.in3', 'l2.in4']);
  });
  it('replies exist, are said once, and no reply calls for itself', () => {
    expect(new Set(FOLLOWING).size).toBe(FOLLOWING.length);
    for (const id of [...Object.keys(REPLIES), ...FOLLOWING]) expect(LINES).toHaveProperty([id]);
    expect(said(story(), (w) => speak(w, 'l6.q1.ask')).map((e) => e.line)).toEqual(['l6.q1.ask', 'l6.rako']);
  });
  it('only farewells and the end stop the game; the last words of a land belong to all its farewells', () => {
    const marks = (list) => [...new Set(list.map((e) => `${e.scene ?? ''}/${e.talk ?? ''}`))];
    const sim = story(), run = (name) => marks(said(sim, (w) => scene(w, name === 'in' ? 'l1.in' : name, name)));
    expect([run('in'), run('l1.return'), run('end.0')]).toEqual([['/in'], ['/l1.return'], ['end.0/']]);
    for (const side of ['g', 'b', 'n']) {
      expect(said(sim, (w) => farewell(w, 1, side)).filter((e) => e.line !== 'l1.missed').slice(-2).map((e) => [e.line, e.scene])).toEqual([['l1.depart1', 'out'], ['l1.depart2', 'out']]);
      expect(said(sim, (w) => farewell(w, 7, side)).slice(-2).map((e) => e.line)).toEqual(['l7.mistake', 'l7.heard']);
      expect(said(sim, (w) => farewell(w, 2, side)).every((e) => e.line.startsWith(`l2.out.${side}`))).toBe(true);
    }
  });
  it('around a farewell comes only what belongs to this journey', () => {
    const sim = story(), lines = (no, side, state) => said(sim, (w) => farewell({ sim, me: 0, god: { ...w.god, flags: state.flags ?? {} }, rows: state.rows ?? {} }, no, side)).map((e) => e.line).filter((l) => !l.includes('.out.'));
    expect(lines(1, 'g', { rows: { t4: { s: 1 } } })).toEqual(['l1.depart1', 'l1.missed', 'l1.depart2']); expect(lines(1, 'g', { rows: { t4: { s: 2 } } })).toEqual(['l1.depart1', 'l1.depart2']);
    expect(lines(3, 'n', {})).toEqual(['l3.window1', 'l3.window2', 'l3.window3', 'l3.window4']);
    expect(lines(4, 'n', {})).toEqual(['l4.horn1', 'l4.horn2', 'l4.horn3']); expect(lines(4, 'g', { flags: { friend: 1 } }).slice(3)).toEqual(['l4.voyage1', 'l4.voyage2']);
    expect(said(sim, (w) => farewell({ sim, me: 0, god: w.god, rows: { q5: { way: 'q5.b' } } }, 5, 'n')).map((e) => e.line)).toEqual(['l5.draw1', 'l5.draw2', 'l5.out.n1']); expect(lines(5, 'n', {})).toEqual([]);
  });
});

describe('the advisor who is listened to', () => {
  const rows = [{ id: 'q2', when: mana(5) }, { id: 'q2.g', if: mana(500) }, { id: 'q2.b', if: mana(600) }];
  const first = (flags) => { LANDS.blossom.table = rows; const sim = tale({ land: 'beach', flags }), out = []; sim.gods[0].mana = 6; for (let i = 0; i < 15; i++) { sim.step(); out.push(...sim.events.filter((e) => e.type === 'say' && /q2/.test(e.line)).map((e) => e.line)); } return [sim, out]; };
  it('speaks first: Flaum at the beginning, Ruß once his way was taken more often', () => {
    expect([first({})[1], first({ heed: 2 })[1], first({ heed: -1 })[1]]).toEqual([['l5.q2.ask', 'l5.q2.f', 'l5.q2.r'], ['l5.q2.ask', 'l5.q2.f', 'l5.q2.r'], ['l5.q2.ask', 'l5.q2.r', 'l5.q2.f']]);
  });
  it('goes along into the next land', () => {
    const [sim] = first({ heed: -1 }); sim.gods[0].mana = 700; for (let i = 0; i < 6; i++) sim.step();
    expect(carryOver(sim).flags.heed).toBe(0); // the good way comes first in the table: one each
    expect(carryOver(tale()).flags).not.toHaveProperty('heed');
  });
});

describe('a way that is possible only for a while', () => {
  const rows = [{ id: 'q2', when: mana(5) }, { id: 'q2.g', if: mana(500) }, { id: 'q2.b', when: compare('<', value('mana'), num(100)), if: mana(50), do: [{ name: 'flag', args: ['mean'] }] }];
  const begin = (n) => { LANDS.blossom.table = rows; const sim = tale(), out = []; const go = (mana, ticks = 10) => { sim.gods[0].mana = mana; for (let i = 0; i < ticks; i++) { sim.step(); out.push(...sim.events.filter((e) => e.type === 'say' && /q2/.test(e.line)).map((e) => e.line)); } return questsOf(sim).find((q) => q.id === 'q2'); }; return { sim, out, go, q: go(n) }; };
  it('is not proposed and does not count while it is not, and comes back', () => {
    const { sim, out, go, q } = begin(200);
    expect([out, q.shut, q.done]).toEqual([['l5.q2.ask', 'l5.q2.f'], ['b'], false]);
    expect(go(20).shut).toEqual([]);
    expect([go(60).way, sim.gods[0].flags.mean]).toEqual(['b', 1]);
  });
  it('possible from the beginning: both proposals', () => { const { out, q } = begin(6); expect([out, q.shut]).toEqual([['l5.q2.ask', 'l5.q2.f', 'l5.q2.r'], []]); });
});

describe('a neutral way', () => {
  const rows = [{ id: 'q2', when: mana(5) }, { id: 'q2.g', even: 1, if: mana(50) }, { id: 'q2.b', if: mana(5000) }];
  it('counts and is paid, but neither for good or evil nor for one of the advisors', () => {
    LANDS.blossom.table = rows; const sim = tale(), out = []; for (const mana of [6, 60]) { sim.gods[0].mana = mana; for (let i = 0; i < 10; i++) { sim.step(); out.push(...sim.events); } }
    expect(out.find((e) => e.type === 'questDone')).toMatchObject({ id: 'q2', way: 'n' }); expect(out.filter((e) => e.type === 'say').at(-1).line).toBe('l5.q2.g');
    expect(questsOf(sim)[0]).toMatchObject({ done: true, way: 'g', even: true }); expect([heedOf(view(sim)), sim.gods[0].alignment, landSide(view(sim))]).toEqual([0, 0, 'n']);
  });
});

describe('things of the story', () => {
  it('keep: the sea brings the table back to its last place on land, a throw does not count', () => {
    const sim = story(), table = [...sim.all('relic')].find((r) => r.relic === 'table'), home = [...table.home]; let w = view(sim);
    const put = (x, z) => { sim.move(table, x, z); sim.events = []; sim.emit('setDown', { god: 0, id: table.id, x, z }); relics.tick(sim); };
    put(home[0] - 9000, home[1] - 9000); expect(table.home).toEqual(home);
    ACTIONS.keep.run(w, ['relic:table']); put(home[0] - 9000, home[1] - 9000); expect(table.home).toEqual([home[0] - 9000, home[1] - 9000]);
  });
  it('chime: an event for the god who is called, for nobody else', () => { const sim = story(); sim.events = []; ACTIONS.chime.run(view(sim), []); expect(sim.events).toEqual([{ type: 'chime', god: 0 }]); });
});

describe('where the player is looking', () => {
  it('within 25 m of the place, from the command watch, and it is saved', () => {
    const sim = story(), p = sim.def.places.Poven, see = (at) => VALUES.watching.of(view(at), ['Poven']);
    expect(see(sim)).toBe(0);
    sim.command({ type: 'watch', god: 0, x: p.x + 24 * M, z: p.z }); sim.step(); expect(see(sim)).toBe(1);
    expect(see(loadGame(JSON.parse(JSON.stringify(saveGame(sim)))))).toBe(1);
    sim.command({ type: 'watch', god: 0, x: p.x + 26 * M, z: p.z }); sim.step(); expect(see(sim)).toBe(0);
    expect(sim.check({ type: 'watch', god: 0, x: 0.5, z: 1 })).toBe('err.number');
  });
});
