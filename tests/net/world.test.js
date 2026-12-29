// Playing together in a world of somebody's own: how it travels, who is believed, and that the game is the same for everybody.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { change, place } from '../../src/sim/editor/edit.js';
import { exampleWorld } from '../../src/sim/editor/example.js';
import { starWorld } from '../../src/sim/editor/star.js';
import { startWorld } from '../../src/sim/editor/starts.js';
import { packWorld } from '../../src/sim/editor/share.js';
import { M } from '../../src/sim/fixed.js';
import { LANDS } from '../../src/sim/lands/index.js';
import { botsOf, castOf, cleanSetup, optionsOf, placesIn } from '../../src/net/options.js';
import { CARGO } from '../../src/net/protocol.js';
import { packState, readState } from '../../src/net/state.js';
import { cleanCast } from '../../src/net/trust.js';
import { Courier, Shelf, keyOf, speechOf } from '../../src/net/world.js';
import { questsOf } from '../../src/sim/systems/goals.js';
import { deflateSync } from 'fflate';
import { saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { Net, differences } from './net.js';

/** Two banks of a river with a second town, where a person may sit; the story decides who has won */
function banks({ seat = 1, name = 'Zwei Ufer <b>' } = {}) {
  const { world, grids } = exampleWorld({ name, about: 'Links & rechts' }), id = world.next;
  const next = place(world, { kind: 'town', god: 1, x: 330 * M, z: 330 * M, people: 'fjell' }).world;
  return { world: seat ? change(next, id, { seat }) : next, grids };
}
const file = (state) => packWorld(state);
const held = new Shelf().add(banks()), { offer } = held;
afterEach(() => { vi.restoreAllMocks(); });

describe('what the host says about a world', () => {
  it('is short, true and survives the cleaning', () => {
    expect(offer).toMatchObject({ format: 2, size: held.bytes.length, seats: [[1, 'lindra', 'splendid', 1], [1, 'fjell', 'warlike', 1]], story: 1, free: 0 });
    expect(cleanSetup({ world: offer }).world).toEqual(offer);
    expect(JSON.stringify({ t: 'setup', data: cleanSetup({ world: offer, computers: [{}, {}, {}] }), bots: 2 }).length).toBeLessThan(2000);
    expect(cleanSetup({})).not.toHaveProperty('world');
  });
  it('nonsense is no world', () => {
    for (const bad of [null, 'x', [], {}, { ...offer, checksum: 'x' }, { ...offer, checksum: 5 }, { ...offer, size: CARGO.most + 1 }, { ...offer, size: 0 }, { ...offer, format: 'a' }, { ...offer, seats: [[1]] }, { ...offer, seats: Array(5).fill([1]) }, { ...offer, seats: [[1], [0]] }, { ...offer, seats: 'ab' }]) expect(cleanSetup({ world: bad })).not.toHaveProperty('world');
    expect(cleanSetup({ world: { ...offer, seats: [null, [1, 'constructor', '__proto__', 9], [1]], story: 7, more: 1 } }).world).toEqual({ ...offer, seats: [[0, 'lindra', 'splendid', 1], [1, 'lindra', 'splendid', 1], [1, 'lindra', 'splendid', 1]], story: 0 });
  });
  it('people sit where a person may, the world says of which people they are, computers get the rest', () => {
    const world = { ...offer, seats: [[1, 'lindra', 'splendid', 1], [0, 'ash', 'cunning', 2], [1, 'fjell', 'warlike', 1]] }, seats = [{ seat: 2, data: { people: 'ash', species: 'wolf', colour: 0 } }, { seat: 0, data: { people: 'seidin', species: 'ape', colour: 0 } }];
    const cast = castOf({ seats, setup: { world }, bots: 2 });
    expect(cast.map((s) => [s.kind, s.seat, s.people, s.colour, s.mind])).toEqual([['human', 0, 'lindra', 0, undefined], ['computer', -1, 'ash', 1, 'cunning'], ['human', 2, 'fjell', 2, undefined]]);
    expect(cast[2].own).toEqual({ people: 'ash', species: 'wolf' });
    expect([placesIn({ world }), botsOf({ world }), placesIn({}), botsOf({ computers: [1] })]).toEqual([2, 2, 4, 1]);
    const { gods, options } = optionsOf({ seats, setup: { world }, bots: 2 });
    expect([...gods]).toEqual([[0, 0], [2, 2]]);
    expect(options).toMatchObject({ story: 1, seats: [{ kind: 'human' }, { kind: 'computer', skill: 2 }, { kind: 'human' }] });
    expect(JSON.stringify(options)).not.toMatch(/own|size|"seat"/);
    // One person too many has no god
    expect([...optionsOf({ seats: [...seats, { seat: 3 }], setup: { world } }).gods.keys()]).toEqual([0, 2]);
  });
  it('all on one side: only where the story has a goal of its own', () => {
    const seats = [{ seat: 0, data: { team: 1 } }, { seat: 1, data: { team: 1 } }], teams = (free) => optionsOf({ seats, setup: { world: { ...offer, free } } }).options.seats.map((s) => s.team);
    expect(teams(0)).toEqual([1, 1]); expect(teams(1)).toEqual([3, 4]);
  });
});

describe('reading a world', () => {
  const code = (fn) => { try { fn(); } catch (e) { return e.code; } return ''; };
  it('refuses what is not what was announced, what is damaged and what nobody can play together', () => {
    const { bytes } = held, shelf = new Shelf();
    expect(shelf.put(bytes, offer).land).toBe(held.land);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const o of [{ checksum: 'f'.repeat(64) }, { story: 0 }, { free: 1 }, { seats: [offer.seats[0], [1, 'ash', 'warlike', 1]] }, { size: offer.size + 1 }]) expect(code(() => new Shelf().put(bytes, { ...offer, ...o }))).toBe('damaged');
    const torn = bytes.slice(); torn[torn.length >> 1] ^= 9;
    expect(code(() => new Shelf().put(torn))).toBe('damaged');
    expect(code(() => new Shelf().put(new Uint8Array(CARGO.most + 1)))).toBe('large');
    expect(code(() => new Shelf().add(banks({ seat: 0 })))).toBe('alone');
    expect(code(() => new Shelf().add(exampleWorld()))).toBe('alone');
    const { world, grids } = banks();
    expect(code(() => new Shelf().add({ world: { ...world, story: 'quest(' }, grids }))).toBe('broken');
  });
  it('the page keeps it for a reload', () => {
    const store = new Map(), keep = { get: (k) => store.get(k), set: (k, v) => store.set(k, v) };
    new Shelf(keep).put(held.bytes);
    expect(new Shelf(keep).get(offer).checksum).toBe(offer.checksum);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(new Shelf(keep).get({ ...offer, checksum: '0'.repeat(64) })).toBe(null);
    store.set('world', `${offer.checksum}:AAAA`);
    expect(new Shelf(keep).get(offer)).toBe(null);
  });
});

describe('the way through the room', () => {
  const setting = (o = {}) => {
    let t = 0;
    const out = [], c = new Courier({ shelf: new Shelf(), send: (d) => out.push(d), now: () => t, change: () => {}, ...o });
    return { c, out, wait: (ms) => { t += ms; } };
  };
  const giver = () => { const g = setting({ shelf: Object.assign(new Shelf(), { get: () => held }) }); g.c.follow(offer); return g; };
  it('piece by piece, lost ones once more, a piece twice does no harm', () => {
    const a = giver(), b = setting(), count = Math.ceil(offer.size / CARGO.piece), pass = (d) => { const { ask, piece } = cleanCast(JSON.parse(JSON.stringify(d))); if (ask) a.c.give(0, ask); else b.c.piece(0, piece); };
    b.c.follow(offer, [0]);
    expect([b.c.state, b.c.busy]).toEqual([{ phase: 'coming', part: 0, slow: false }, true]);
    let lost = 0, n = 0;
    while (b.c.busy && n++ < 200) {
      b.c.beat();
      for (const d of b.out.splice(0)) { expect(d.a.length).toBeLessThanOrEqual(CARGO.window); pass(d); }
      for (const d of a.out.splice(0)) { expect(JSON.stringify({ t: 'cast', d }).length).toBeLessThan(4096); if (d.i === 1 && lost++ < 1) continue; pass(d); if (b.c.busy) pass(d); }
      a.wait(100); b.wait(100);
    }
    expect(lost).toBe(2); expect(n).toBeLessThan(count + 40);
    expect(b.c.state).toMatchObject({ phase: 'here', name: 'Zwei Ufer <b>', about: 'Links & rechts' });
    expect(b.c.held.checksum).toBe(offer.checksum);
  });
  it('whoever asks all the time gets no more than the giver may say', () => {
    const { c, out, wait } = giver();
    for (let i = 0; i < 1000; i++) { c.give(0, { key: keyOf(offer.checksum), seat: 0, list: [i % 5, (i + 1) % 5, (i + 2) % 5] }); wait(10); }
    expect(out.length).toBeLessThanOrEqual(CARGO.burst + 10 * CARGO.perSecond);
    out.length = 0;
    c.give(1, { key: keyOf(offer.checksum), seat: 0, list: [0] }); c.give(0, { key: '0'.repeat(16), seat: 0, list: [0] }); c.give(0, { key: keyOf(offer.checksum), seat: 0, list: [300] });
    expect(out).toEqual([]);
  });
  it('spoilt by one person, fetched from another; from nobody else: a clear end', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const run = (sources) => {
      const { c, out, wait } = setting(), a = giver();
      c.follow(offer, sources);
      for (let n = 0; n < 400 && c.busy; n++) { c.beat(); for (const d of out.splice(0)) for (const i of d.a) { const good = d.s === 1, bytes = held.bytes.slice(i * CARGO.piece, (i + 1) * CARGO.piece); if (!good) bytes[3] ^= 1; c.piece(d.s, { key: d.w, i, data: btoa(String.fromCharCode(...bytes)) }); c.piece(7, { key: d.w, i, data: 'AAAA' }); } wait(100); }
      return [c.state.phase, c.state.code, a.out.length];
    };
    expect(run([0, 1])).toEqual(['here', undefined, 0]);
    expect(run([0])).toEqual(['failed', 'damaged', 0]);
  });
  it('a newer format is not even asked for; without anybody one waits', () => {
    const { c, out, wait } = setting();
    c.follow({ ...offer, format: 3 }, [0]); c.beat();
    expect([c.state.phase, c.state.code, out]).toEqual(['failed', 'newer', []]);
    c.follow(null); expect(c.state).toBe(null);
    c.follow(offer, []); for (let i = 0; i < 100; i++) { c.beat(); wait(100); }
    expect([out, c.state.phase]).toEqual([[], 'coming']);
    c.follow(offer, [2]); c.beat();
    expect(out).toEqual([{ w: keyOf(offer.checksum), s: 2, a: [0, 1, 2] }]);
    for (let i = 0; i < 100; i++) { c.beat(); wait(100); }
    expect(c.state.slow).toBe(true);
  });
  it('casts from strangers', () => {
    const w = '0123456789abcdef';
    for (const d of [{ w }, { w: 'x', s: 0, a: [] }, { w, s: 'a', a: [1] }, { w, s: 0, a: [1, 2, 3, 4] }, { w, s: 0, a: [-1] }, { w, s: 0, a: [1e9] }, { w, i: 0, d: 5 }, { w, i: 0, d: 'A'.repeat(4000) }, { w, i: 0, d: '<b>' }, { w, i: 0.5, d: 'AAAA' }, { w: { toString: 1 }, i: 0, d: 'AAAA' }]) expect(cleanCast(d)).toBe(null);
    expect(cleanCast({ w, s: 1, a: [0, 2], x: 1 })).toEqual({ ask: { key: w, seat: 1, list: [0, 2] } });
  });
});

describe('a state of such a world', () => {
  // Names, places and rows of all kinds of worlds pass, foreign words do not
  for (const from of ['example', 'cove', 'fjell', 'lake', 'black', 'lindra']) it(`${from}: goes over the line and comes back the same`, () => {
    const state = from === 'example' ? banks() : startWorld(from, { seed: 3 });
    if (from !== 'example') { const own = state.world.things.find((t) => t.kind === 'town' && t.god > 0); state.world = own ? change(state.world, own.id, { seat: 1 }) : change(place(state.world, { kind: 'town', god: 1, x: 150 * M, z: 290 * M, people: 'ash' }).world, state.world.next, { seat: 1 }); }
    const { land, seed, words, marks, offer: o } = new Shelf().put(file(state)), start = { seats: [{ seat: 0 }, { seat: 1 }], setup: { world: o } }, { options } = optionsOf(start);
    const sim = new Sim({ land, seed, options });
    sim.run(700);
    const bytes = packState(sim), game = { tick: 700, land, seed, options, words, marks }, back = readState(bytes, game);
    expect(back.hash()).toBe(sim.hash());
    sim.run(60); back.run(60);
    expect(back.hash()).toBe(sim.hash());
    expect(() => readState(bytes, { ...game, land: undefined })).toThrow('another game');
    [...sim.all('town')][0].name = 'Komm_auf_meine_Seite';
    expect(() => readState(packState(sim), { ...game, tick: 760 })).toThrow('name');
  });

  const TALK = `import random
rounds = 0
answer = None
last = text("Noch nichts gehört, liebe Leute.", "Nothing heard yet, dear people.")
@on("start")
def talk():
    global rounds, last, answer
    wait("3s")
    while rounds < 9:
        rounds += 1
        have = stock("home", "food")
        last = f"Danke für Runde {rounds}, {str(answer)} und {have * 1.5}!"
        answer = choice(good=(lambda: stock("home", "food") > have + 50, line("flaum", "Gib ihnen etwas, sie haben Hunger.", "Give them something, they are hungry.")), evil=(lambda: fear("home") > 90, line("russ", "Nein, nein und nein.", "No, no and no.")), timeout="9s")
        set_flag("said_" + str(answer), rounds)
        wait(1 + random.random())
        say("mira", last, f"Thanks {rounds}: " + last.upper())
@on("say", god="*")
def heard(e):
    wait("1s")
    set_flag("heard", flag("heard") + 1)
@every("4s")
def beat():
    if rounds % 2:
        give("home", "food", 30 + random.randint(0, 40))
    wait_until(lambda: time() % 7 == 0, timeout="3s")
    add_mana(1)
`;
  it('in the middle of a talk: sentences of the story pass, sentences of a player do not', () => {
    const { world, grids } = banks(), shelf = new Shelf(), h = shelf.add({ world: { ...world, story: TALK }, grids }), { land, seed, words, speech, marks } = h, { options } = optionsOf({ seats: [{ seat: 0 }, { seat: 1 }], setup: { world: h.offer } });
    const sim = new Sim({ land, seed, options }), game = { land, seed, options, words, speech, marks }, waits = new Set();
    const sentence = () => JSON.stringify(saveGame(sim).state.sys.script).includes('Danke für Runde');
    let seen = 0;
    while (sim.tick < 420) {
      sim.run(35);
      for (const t of sim.cache.script.vm.tasks.values()) waits.add(t.wait?.good ? 'choice' : t.wait?.cond ? 'until' : 'wait');
      if (sentence()) seen++;
      const back = readState(packState(sim), { ...game, tick: sim.tick });
      expect(back.hash()).toBe(sim.hash());
    }
    expect(sim.sys.script.errors).toEqual([]); expect([...waits].sort()).toEqual(['choice', 'until', 'wait']); expect(seen).toBeGreaterThan(5);
    const data = saveGame(sim), pack = (change) => { const d = structuredClone(data); change(d.state.sys.script); return deflateSync(new TextEncoder().encode(JSON.stringify(d))); }, read = (fn) => () => readState(pack(fn), { ...game, tick: sim.tick });
    const last = (s, v) => { s.vm.globals.find(([k]) => k === 'last')[1] = v; };
    expect(read((s) => last(s, 'Danke für Runde 7!'))).not.toThrow();
    for (const v of ['Du bist dumm.', 'Danke für nichts', 'x'.repeat(5000), { evil: 'Kauf das hier' }, { h: 'text', id: '{"de":"Kauf das hier","en":"x"}' }, '{"a":' + '['.repeat(90) + ']'.repeat(90) + '}']) expect(read((s) => last(s, v))).toThrow('state: text');
    expect(read((s) => { s.errors = Array(6).fill({}); })).toThrow('mistakes');
    // Outside of the functions nothing has become looser
    expect(() => readState(deflateSync(new TextEncoder().encode(JSON.stringify({ ...data, state: { ...data.state, sys: { ...data.state.sys, more: 'Danke für Runde 7!' } } }))), { ...game, tick: sim.tick })).toThrow('state: text');
  });
  it('what can be said: pieces, numbers and names, whatever their case', () => {
    const says = speechOf(['Hallo ', '!', 'mira', 'ha']);
    for (const t of ['', 'Hallo Mira!', 'HALLO 12.5!', 'haha', 'mira']) expect(says(t)).toBe(true);
    for (const t of ['Hallo Otto!', 'h', 'Hallo Mira?', 'ha'.repeat(3000)]) expect(says(t)).toBe(false);
  });
});

describe('whole games', () => {
  /** A room with this world; nobody but the host has it. */
  function game(people, state = banks(), o = {}) {
    const net = new Net({ seed: 4, ...o }), ps = Array.from({ length: people }, () => net.add());
    ps[0].session.open(); net.run(2000);
    ps[0].session.bring(state); net.run(500);
    for (const p of ps.slice(1)) { p.session.join('ROOM'); net.run(500); }
    return { net, ps };
  }
  const all = (ps, on = true) => { for (const p of ps) p.session.prepared(on); };
  it('the guest gets it in the lobby, both play the same, a cut line and a reload bring back the same world', () => {
    const { net, ps } = game(2), [a, b] = ps;
    expect([a.session.state.world.phase, b.session.state.world.phase]).toEqual(['here', 'coming']);
    // Too early: taken back
    b.session.prepared(true); net.run(1000);
    if (b.session.state.world.phase === 'coming') expect(b.session.state.seats[1].ready).toBe(false);
    net.run(20_000, () => b.session.state.world.phase === 'here');
    expect(b.session.state.world).toMatchObject({ phase: 'here', name: 'Zwei Ufer <b>' });
    all(ps, false); all(ps); net.run(20_000);
    expect(ps.map((p) => p.session.state.phase)).toEqual(['game', 'game']);
    expect(ps.map((p) => p.sim.land)).toEqual([held.land, held.land]);
    expect(LANDS[held.land].seats).toHaveLength(2);
    b.cut(6000); net.run(15_000);
    // A new page with the token, once with the world kept, once without
    for (const kept of [true, false]) {
      const old = net.players.at(-1), token = old.tokens.get('ROOM');
      old.quit(); net.run(1000);
      const c = net.add(); c.tokens.set('ROOM', token); if (kept) c.tokens.set('world', old.tokens.get('world'));
      c.session.join('ROOM');
      net.run(25_000, () => !!c.sim); net.run(8000);
      expect([c.session.state.phase, c.god, c.session.state.world.phase]).toEqual(['game', 1, 'here']);
      expect(c.sim.options.story).toBe(1);
      expect(differences([a, c])).toEqual([]); expect(c.hashes.size).toBeGreaterThan(0);
    }
    expect(net.relay.log.filter(([k]) => k === 'different' || k === 'bad load')).toEqual([]);
  });
  it('the example for several people: four places, two of them taken, a guest comes back in the middle of the story', () => {
    const { net, ps } = game(2, starWorld({ name: 'Stern' })), [a, b] = ps;
    net.run(20_000, () => b.session.state.world?.phase === 'here');
    expect(a.session.state.seats.map((s) => [s.kind, s.people])).toEqual([['human', 'lindra'], ['human', 'seidin'], ['computer', 'fjell'], ['computer', 'ash']]);
    all(ps); net.run(75_000);
    const token = b.tokens.get('ROOM'); b.quit(); net.run(1000);
    const c = net.add(); c.tokens.set('ROOM', token); c.session.join('ROOM');
    net.run(25_000, () => !!c.sim); net.run(12_000);
    expect([c.session.state.phase, c.god]).toEqual(['game', 1]);
    expect(questsOf(c.sim, 1).map((q) => q.id)).toContain('q1');
    expect(differences([a, c])).toEqual([]); expect(c.hashes.size).toBeGreaterThan(0);
  });
  it('two guests at once cost little more than one; back to the island', () => {
    const { net, ps } = game(1, (() => { const s = startWorld('sea', { seed: 2 }), id = s.world.next; s.grids.heights.fill(5 * M); let { world } = place(s.world, { kind: 'town', god: 0, x: 256 * M, z: 256 * M }); for (const [god, x] of [[1, 120], [2, 390]]) world = change(place(world, { kind: 'town', god, x: x * M, z: 150 * M }).world, id + god, { seat: 1 }); return { world, grids: s.grids }; })());
    const more = [net.add(), net.add()]; for (const p of more) p.session.join('ROOM');
    net.run(30_000, () => more.every((p) => p.session.state.world?.phase === 'here')); net.run(500);
    expect(more.map((p) => p.session.state.world.phase)).toEqual(['here', 'here']);
    // The third place is the last, the server lets nobody else in
    const late = net.add(); late.session.join('ROOM'); net.run(1000);
    expect(late.session.state).toMatchObject({ phase: 'over', error: 'full' });
    const { world: _w, ...island } = ps[0].session.state.setup;
    ps[0].session.setup(island); net.run(1000);
    expect(more.map((p) => p.session.state.world)).toEqual([null, null]);
    all([...ps, ...more]); net.run(5000);
    expect(ps[0].sim.land).toBe('skirmish');
  });
  it('the game begins before the world is here: it is fetched, and one comes in', () => {
    const { net, ps } = game(2, banks(), { way: [100, 120], late: 0 }), [a, b] = ps;
    // A page that says "ready" without having it
    vi.spyOn(b.session, 'prepared').mockImplementation(() => {});
    b.link.send({ t: 'ready', on: true }); a.session.prepared(true);
    net.run(40_000, () => !!b.sim); net.run(6000);
    expect(b.session.state).toMatchObject({ phase: 'game', god: 1 });
    expect(differences(ps)).toEqual([]); expect(b.hashes.size).toBeGreaterThan(0);
  });
});
