// Playing together, the interface: texts of every state in both languages, codes and links, the QR code, and the table over links without a network.
import { afterAll, describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { DICTS, I18nPlugin, has, i18n } from '../../src/i18n/index.js';
import { BANNERS } from '../../src/net/banners.js';
import { COLOURS, PEOPLES, castOf, freshMine, optionsOf } from '../../src/net/options.js';
import { GREET_ART } from '../../src/net/greetArt.js';
import { GREETINGS } from '../../src/net/protocol.js';
import { cleanCast } from '../../src/net/trust.js';
import { newHud, refreshHud } from '../../src/game/hud.js';
import { change, place } from '../../src/sim/editor/edit.js';
import { exampleWorld } from '../../src/sim/editor/example.js';
import { Sim } from '../../src/sim/sim.js';
import { codeOf, inviteTo, linkTo, showCode, tokens } from '../../src/ui/net/address.js';
import { clock, lineOf, wishesOf } from '../../src/ui/net/gods.js';
import { correction, formatBits, qrOf } from '../../src/ui/net/qr.js';
import { Table } from '../../src/ui/net/table.js';
import { Net } from '../net/net.js';

const files = import.meta.glob(['../../src/ui/net/*.vue', '../../src/ui/menu/StartMenu.vue', '../../src/ui/cards/TownCard.vue', '../../src/ui/App.vue'], { eager: true });
const C = Object.fromEntries(Object.entries(files).map(([p, m]) => [p.split('/').at(-1).slice(0, -4), /** @type {any} */ (m).default]));
const before = i18n.lang;
afterAll(() => { i18n.lang = before; });

async function render(name, props, patch = {}) {
  const comp = { ...C[name], data() { return { ...C[name].data?.call(this), ...patch }; } };
  let html = '';
  for (const lang of ['en', 'de']) {
    i18n.lang = lang;
    const app = createSSRApp({ render: () => h(comp, props) }).use(I18nPlugin), { $t } = app.config.globalProperties;
    app.config.warnHandler = (m) => { throw new Error(`${name}: ${m}`); };
    app.config.globalProperties.$t = (k, p) => { if (!has(k)) throw new Error(`${name}: no text ${k}`); return $t(k, p); };
    html = await renderToString(app);
    expect(html).not.toMatch(/undefined|NaN|\[object|\{[a-z]+\}/);
  }
  return html;
}
const start = { seed: 5, seats: [{ seat: 0, data: { people: 'lindra', species: 'lion', colour: 0, team: 1 } }, { seat: 2, data: { people: 'fjell', species: 'deer', colour: 1, team: 1 } }], setup: { computers: [{ people: 'ash', species: 'ape', colour: 2, team: 0, mind: 'cunning', skill: 0 }] }, bots: 1 };
const stateOf = (o = {}) => ({ phase: 'lobby', room: '7k3f9qf2bxm4', seat: 0, god: 0, host: 0, seats: castOf(start).map((s, god) => ({ god, ...s, here: true, ready: s.seat < 0 })), setup: { size: 1, villages: 2, resources: 'normal', seed: 0, computers: start.setup.computers }, bots: 1, hold: null, delay: 3, ping: 40, speed: 1, votes: {}, pauses: 3, error: '', ...o });
const viewOf = (state, o = {}) => ({ state, hosting: false, changed: false, greets: [], invite: null, asking: false, last: '', ...o });
const table = { session: null, ready() {}, greet() {} };
const game = () => { const { seed, options } = optionsOf(start), sim = new Sim({ land: 'skirmish', seed, options }), engine = { sim, god: 0, speed: 1, hud: newHud(), net: { state: stateOf({ phase: 'game' }) }, command() {}, tools: null }; sim.run(2); refreshHud(engine); return engine; };

describe('components', () => {
  it('every god of the closed strip has a sign of its own without its colour, the same one wherever its dot stands', async () => {
    const cast = (...all) => all.map((people, god) => ({ god, seat: god, kind: 'human', people, species: 'lion', colour: god, team: god % 2, here: true, ready: false })), marks = (html) => [...html.matchAll(/data-mark="([^"]+)"/g)].map((m) => m[1]);
    const strip = async (seats, open = false) => marks(await render('Gods', { engine: { sim: { gods: seats } }, state: stateOf({ phase: 'game', seats }) }, { open }));
    expect(await strip(cast('kambara', 'kambara', 'seidin', 'ash'))).toEqual(['sun-0', 'sun-1', 'dots-0', 'steps-0']);
    expect(await strip(cast('lindra', 'fjell', 'seidin', 'ash'))).toEqual(['bars-0', 'zigzag-0', 'dots-0', 'steps-0']);
    const twins = cast('fjell', 'ash', 'fjell', 'fjell'), own = ['zigzag-0', 'steps-0', 'zigzag-1', 'zigzag-2'], state = stateOf({ seats: twins });
    expect(await strip(twins)).toEqual(own); expect(await strip(twins, true)).toEqual([...own, ...own]);
    expect(marks(await render('Lobby', { table, view: viewOf(state) }))).toEqual(own);
    expect(marks(await render('Notes', { view: viewOf(state, { greets: [{ id: 1, god: 2, key: 'wave' }] }), time: () => 1000 }))).toEqual([own[2]]);
    const engine = { sim: { gods: twins.map(({ people, colour, team }) => ({ people, colour, team })) }, god: 0 };
    expect(marks(await render('TownOwner', { engine, god: 3 }))).toEqual([own[3]]);
    // Whose line is gone still shows who it is
    expect(await strip(twins.map((s) => ({ ...s, here: s.god !== 2 })))).toEqual(own);
  });
  it('lobby: host, guest, alone, lost, changed, on the way in', async () => {
    const lobby = (s, v) => render('Lobby', { table, view: viewOf(stateOf(s), v) });
    let html = await lobby();
    expect(html).toContain('Lindra in Gold'); expect(html).toContain('data-test="computer-mind-0"'); expect(html).toContain('7K3F');
    expect(html).toMatch(/data-test="colour-1"[^>]*/); expect(html).toMatch(/<button[^>]*disabled[^>]*data-test="colour-1"/);
    html = await lobby({ seat: 2, god: 1 });
    expect(html).toContain('data-test="land-text"'); expect(html).not.toContain('computer-mind');
    html = await lobby({ seats: stateOf().seats.map((s) => ({ ...s, ready: s.god !== 1 })) });
    expect(html).toContain('Es fehlt noch: Fjell in Blau');
    expect(await lobby({ seats: stateOf().seats.map((s) => ({ ...s, here: s.god !== 1 })) })).toContain('Wir warten auf: Fjell in Blau');
    expect(await lobby({ seats: stateOf().seats.slice(0, 1), bots: 0 })).toContain('Noch bist du allein');
    expect(await lobby({ seats: stateOf().seats.slice(0, 2), bots: 0 })).toContain('data-test="no-foes"');
    await lobby({}, { changed: true });
    // Gold is one thing at a time: inviting as long as one is alone, then being ready
    const gold = (html) => [...html.matchAll(/<button[^>]*class="[^"]*(?:bronze|key-main)[^"]*"[^>]*>/g)].map(([b]) => b.match(/data-test="([^"]*)"/)?.[1]);
    expect(gold(await lobby())).toEqual(['ready']);
    expect(gold(await lobby({ seats: stateOf().seats.slice(0, 1), bots: 0 }))).toEqual(['room-copy']);
    expect(gold(await lobby({ seats: stateOf().seats.map((s) => ({ ...s, ready: true })) }))).toEqual([]);
    for (const s of [{ phase: 'joining', room: '', seats: [] }, { phase: 'game' }, { hold: { why: 'line', seat: 0, until: 0 } }, { error: 'full' }]) for (const hosting of [true, false]) await lobby(s, { hosting });
    expect(await lobby({ phase: 'joining', room: '', seats: [], hold: { why: 'line', seat: -1, until: 0 } })).toContain('allein spielen');
  });
  it('every error of the session has clear words', async () => {
    for (const error of ['version', 'room', 'full', 'started', 'message', 'busy', 'seat', 'state', 'pow', '']) expect(await render('Lobby', { table, view: viewOf(stateOf({ phase: 'over', error })) })).toContain(`net-error-${error || 'gone'}`);
  });
  it('strip, notes, menu, greetings', async () => {
    const engine = game(), seats = stateOf().seats, play = (o) => stateOf({ phase: 'game', ...o });
    expect((await render('Gods', { engine, state: play() }, { open: true, giving: 1 }))).toContain('data-test="gift-send"');
    for (const s of [play({ ping: 400 }), play({ hold: { why: 'away', seat: 2, until: 9e3 } }), play({ seats: seats.map((x) => ({ ...x, here: x.god !== 1 })) })]) await render('Gods', { engine, state: s }, { open: true });
    const note = (o, v) => render('Notes', { view: viewOf(play(o), v), time: () => 1000 });
    expect(await note({ hold: { why: 'away', seat: 2, until: 28_000 } })).toContain('In 27 s');
    expect(await note({ hold: { why: 'pause', seat: 2, until: 273_000, free: 42_000 } })).not.toContain('pause-end');
    expect(await note({ hold: { why: 'pause', seat: 2, until: 273_000, free: 900 } })).toContain('pause-end');
    expect(await note({ hold: { why: 'pause', seat: 0, until: 273_000, free: 42_000 } })).toContain('4:32');
    for (const [why, seat] of [['state', 0], ['state', 2], ['line', 0], ['away', 0]]) await note({ hold: { why, seat, until: 0 } });
    expect(await note({ votes: { 1: 2 } })).toContain('Fjell in Blau wünscht sich Tempo 2×');
    expect(await note({ votes: { 0: 4 } })).toContain('Es fehlt noch: Fjell in Blau');
    for (const key of GREETINGS) expect(await note({}, { greets: [{ id: 1, god: 1, key }, { id: 2, god: 0, key }], invite: { god: 1, room: 'x' } })).toContain('invited-join');
    await render('GreetRing', {}, { open: true });
    for (const o of [{}, { pauses: 1 }, { pauses: 0 }, { hold: { why: 'pause', seat: 0 } }, { hold: { why: 'pause', seat: 2 } }]) for (const leaving of [false, true]) await render('NetMenu', { state: play(o), leaving });
    expect(Object.keys(GREET_ART).sort()).toEqual([...GREETINGS].sort());
  });
  it('end: winners first, everybody by team; card of a town with its god and gifts for allies', async () => {
    const engine = game(), { hud, sim } = engine;
    sim.sys.rival.results = { 0: 'won', 1: 'won', 2: 'lost' }; sim.sys.rival.out = [2];
    for (const over of ['won', 'lost']) for (const v of [{}, { asking: true }, { invite: { god: 1, room: 'x' } }]) await render('NetEnd', { engine, hud: { ...hud, over }, view: viewOf(stateOf({ phase: 'game' }), v) });
    const html = await render('NetEnd', { engine, hud: { ...hud, over: 'won' }, view: viewOf(stateOf({ phase: 'game' })) });
    expect(html.indexOf('Fjell in Blau')).toBeLessThan(html.indexOf('Asche in Rot'));
    expect(await render('TownOwner', { engine, god: 1 })).toContain('gift-send');
    expect(await render('TownOwner', { engine, god: 2 })).not.toContain('gift-send');
  });
  it('start menu: nothing at all of playing together without a server', async () => {
    const plain = await render('StartMenu', {});
    expect(plain).not.toMatch(/together|enter-code|rejoin|title-note|gemeinsam|zusammen/i);
    expect(await render('StartMenu', { together: true, rejoin: true })).toMatch(/data-test="rejoin"[\s\S]*data-test="together"[\s\S]*data-test="enter-code-open"/);
    expect(await render('StartMenu', { notice: 'menu.together.none' })).toContain('für dich allein');
  });
  it('a game for one person knows nothing of it', async () => {
    const engine = { ...game(), net: null };
    const html = await render('App', {}, { engine, hud: engine.hud });
    expect(html).not.toMatch(/net-notes|greet-open|data-test="gods"|shared/);
  });
  it('texts and colours for everything there is to choose', () => {
    expect(BANNERS.length).toBe(COLOURS);
    for (let i = 0; i < COLOURS; i++) expect(has(`net.colour.${i}`)).toBe(true);
    for (const p of PEOPLES) expect(has(`net.people.${p}`)).toBe(true);
    expect(Object.keys(DICTS.de).filter((k) => k.startsWith('net.')).length).toBeGreaterThan(100);
  });
});

describe('codes, links, QR', () => {
  it('reads what people type or paste', () => {
    for (const s of ['7k3f9qf2bxm4', '7K3F 9QF2 BXM4', ' 7k3f-9qf2-bxm4 ', 'https://x.org/g/?lang=de&room=7k3f9qf2bxm4#a', 'https://x.org/play/?room=7k3f9qf2bxm4', 'x.org/spielen/?room=7K3F9QF2BXM4&rooms=wss%3A%2F%2Fr']) expect(codeOf(s)).toBe('7k3f9qf2bxm4');
    expect(codeOf('OIL000000000')).toBe('011000000000');
    for (const s of ['', '7k3f', 'u'.repeat(12), '7k3f9qf2bxm44', null]) expect(codeOf(s)).toBe('');
    expect(showCode('7k3f9qf2bxm4')).toBe('7K3F 9QF2 BXM4');
    expect(linkTo('abc', 'http://h/p/?rooms=ws%3A%2F%2Fx&lang=de&room=old#z')).toBe('http://h/p/?rooms=ws%3A%2F%2Fx&lang=de&room=abc');
    expect(linkTo('', 'http://h/p/?lang=de&room=old')).toBe('http://h/p/?lang=de');
    expect(inviteTo('abc', 'http://h/spielen/?rooms=ws%3A%2F%2Fx&lang=de&room=old#z')).toBe('http://h/spielen/?rooms=ws%3A%2F%2Fx&room=abc');
    expect(tokens(null).get('x')).toBe(null);
  });
  it('correction and format as in the standard', () => {
    expect(correction([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17], 10)).toEqual([196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
    expect(formatBits(0).toString(2)).toBe('111011111000100');
    expect(formatBits(4).toString(2)).toBe('110011000101111');
  });
  it('can be read back, in every size', () => {
    for (const n of [5, 17, 18, 32, 53, 78, 90, 106, 107, 134]) { const text = `h${'tps://x.y/?room='.repeat(9)}`.slice(0, n), m = qrOf(text); expect([n, m && readQr(m)]).toEqual([n, text]); }
    expect(qrOf('x'.repeat(135))).toBe(null);
  });
});

/** A reader of its own, from the picture back to the text; the correction bytes must leave no rest. */
function readQr(m) {
  const n = m.length, v = (n - 17) / 4, mask = [0, 1, 2].reduce((s, k) => s | (m[8][4 - k] << k), 0) ^ 0b101;
  // format around the first eye, highest bit at the left: x 0…5, 7, 8 of row 8
  const inv = [(y, x) => (x + y) % 2, (y) => y % 2, (_, x) => x % 3, (y, x) => (x + y) % 3, (y, x) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2, (y, x) => ((x * y) % 2) + ((x * y) % 3), (y, x) => (((x * y) % 2) + ((x * y) % 3)) % 2, (y, x) => (((x + y) % 2) + ((x * y) % 3)) % 2][mask];
  const own = (y, x) => (y < 9 && x < 9) || (y < 9 && x >= n - 8) || (y >= n - 8 && x < 9) || y === 6 || x === 6 || (v > 1 && Math.abs(y - (n - 7)) < 3 && Math.abs(x - (n - 7)) < 3);
  const bits = [];
  let up = true;
  for (let x = n - 1; x > 0; x -= 2) { if (x === 6) x--; for (let k = 0; k < n; k++) for (const c of [x, x - 1]) { const y = up ? n - 1 - k : k; if (!own(y, c)) bits.push(m[y][c] ^ (inv(y, c) === 0 ? 1 : 0)); } up = !up; }
  const [size, ec, blocks] = [[19, 7, 1], [34, 10, 1], [55, 15, 1], [80, 20, 1], [108, 26, 1], [136, 18, 2]][v - 1], bytes = Array.from({ length: size + ec * blocks }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2));
  const data = [];
  for (let b = 0; b < blocks; b++) {
    const d = Array.from({ length: size / blocks }, (_, i) => bytes[i * blocks + b]), e = Array.from({ length: ec }, (_, i) => bytes[size + i * blocks + b]);
    if (correction(d, ec).join() !== e.join()) return `block ${b} broken`;
    data.push(...d);
  }
  const all = data.map((x) => x.toString(2).padStart(8, '0')).join(''), len = parseInt(all.slice(4, 12), 2);
  return Array.from({ length: len }, (_, i) => String.fromCharCode(parseInt(all.slice(12 + i * 8, 20 + i * 8), 2))).join('');
}

describe('line and wishes', () => {
  it('good, slow, away, gone', () => {
    const s = stateOf(), [me, other, bot] = s.seats;
    expect([lineOf(s, me), lineOf(s, other), lineOf(s, bot)]).toEqual(['good', 'good', 'good']);
    expect(lineOf({ ...s, ping: 300 }, me)).toBe('slow'); expect(lineOf({ ...s, ping: 300 }, other)).toBe('good');
    expect(lineOf({ ...s, hold: { why: 'away', seat: 2 } }, other)).toBe('away'); expect(lineOf(s, { ...other, here: false })).toBe('gone');
    expect(wishesOf({ ...s, votes: { 0: 2, 1: 2 } }).map((w) => [w.x, w.who.length, w.mine])).toEqual([[2, 2, true]]);
    expect(wishesOf({ ...s, speed: 2, votes: { 0: 2 } })).toEqual([]);
    expect([500, 27_000, 60_000, 272_400].map(clock)).toEqual(['1 s', '27 s', '1:00', '4:33']);
  });
  it('a cast may carry the code of a room and nothing else', () => {
    expect(cleanCast({ r: '7k3f9qf2bxm4' })).toEqual({ room: '7k3f9qf2bxm4' });
    for (const r of ['<b>', 'abc', 5, 'x'.repeat(13), '7K3F9QF2BXM4']) expect(cleanCast({ r })).toBe(null);
  });
});

/** Several rooms, each a stand-in server with one room; all on the clock of the first. */
class Houses {
  constructor() { this.nets = []; this.first = this.house(); }
  house() { const net = new Net({ seed: 3 + this.nets.length, way: [40, 80], late: 0 }); if (this.nets.length) { const { clock } = this.first; net.clock = clock; net.relay.now = () => clock.t; clock.every(250, () => net.relay.tick()); } net.code = `r${this.nets.length}`.padEnd(12, '0'); this.nets.push(net); return net; }
  run(ms) { this.first.run(ms); }
  /** The link picks its house with the first hello. */
  connect() {
    let inner = null;
    const link = {
      onopen() {}, onmessage() {}, onclose() {},
      send: (m) => {
        if (m.t === 'hello' && !inner) {
          const net = m.room ? this.nets.find((n) => n.code === m.room) : this.nets.find((n) => !n.relay.rules) ?? this.house(), p = net.add();
          p.session.stop(); inner = p.link;
          inner.onmessage = (r) => link.onmessage(r.t === 'welcome' ? { ...r, room: net.code } : r); inner.onclose = (f) => link.onclose(f);
          inner.onopen = () => inner.send(m.room ? { ...m, room: 'ROOM' } : m);
          return true;
        }
        return inner?.send(m);
      },
      close() { inner?.close(); },
    };
    this.first.clock.after(1, () => link.onopen());
    return link;
  }
  table() {
    const { clock } = this.first, kept = new Map(), keep = { last: '', get: (r) => kept.get(r), set: (r, t) => kept.set(r, t) };
    const t = new Table({ server: { ws: 'ws://x/ws', http: 'http://x' }, connect: () => this.connect(), keep, now: () => clock.t, every: (fn, ms) => clock.every(ms, fn), later: (fn, ms) => clock.after(ms, fn), proof: null });
    t.worlds = []; t.onworld = (sim, why) => t.worlds.push([why, sim]); t.rooms = []; t.onroom = (r) => t.rooms.push(r);
    return t;
  }
}

describe('table', () => {
  it('two people start with ready and ready; greetings come through; once more with the same people', () => {
    const w = new Houses(), a = w.table(), b = w.table();
    a.open(); w.run(1000);
    const { room } = a.view.state;
    expect([a.view.state.phase, a.rooms, a.view.hosting]).toEqual(['lobby', [room], true]);
    b.join(room); w.run(1000);
    a.session.setup({ size: 0, villages: 1 }); w.run(500);
    expect(b.view.state.setup.villages).toBe(1);
    a.ready(true); w.run(500); expect(a.view.state.seats[0].ready).toBe(true);
    b.ready(true); w.run(1000);
    expect([a.view.state.phase, b.view.state.phase, a.worlds[0][0], b.view.state.god]).toEqual(['game', 'game', 'start', 1]);
    b.greet('wave'); w.run(500);
    expect([a.view.greets.map((g) => [g.god, g.key]), b.view.greets.length]).toEqual([[[1, 'wave']], 1]);
    w.run(6000);
    expect(a.view.greets).toEqual([]);
    let left = 0;
    b.again(() => { left++; }); w.run(1500);
    expect([left, b.view.state.phase, b.view.state.room !== room, a.view.invite?.god]).toEqual([1, 'lobby', true, 1]);
    a.again(() => { left++; }); w.run(1500);
    expect([left, a.view.state.room, a.view.state.seats.length]).toEqual([2, b.view.state.room, 2]);
    // The settings and the own god have come along
    expect([a.view.state.setup.size, a.view.state.setup.villages, a.view.state.seats.map((s) => s.people).sort()]).toEqual([0, 1, ['fjell', 'lindra']]);
  });
  it('a change of the land by the host is told to whoever was ready, an own change of mind is not', () => {
    const w = new Houses(), a = w.table(), b = w.table();
    a.open(); w.run(1000); b.join(a.view.state.room); w.run(1000);
    b.ready(true); w.run(500); a.session.setup({ size: 2 }); w.run(500);
    expect([b.view.changed, a.view.changed]).toEqual([true, false]);
    b.ready(true); w.run(500); expect(b.view.changed).toBe(false);
    b.ready(false); w.run(500); expect(b.view.changed).toBe(false);
  });
  it('whoever comes is given a people that nobody else has, but keeps the own choice after a reload', () => {
    const w = new Houses(), a = w.table(), b = w.table();
    a.open(); w.run(1000);
    a.session.mine({ people: 'fjell', species: 'deer', colour: 1, team: 0 }); w.run(500);
    b.join(a.view.state.room); w.run(1000);
    const seat = () => b.view.state.seats.find((s) => s.seat === b.view.state.seat);
    expect([seat().people, seat().species === 'deer', seat().colour === 1]).toEqual(['lindra', false, false]);
    b.session.mine({ people: 'fjell', species: 'panda', colour: 3, team: 0 }); w.run(500);
    expect(seat().people).toBe('fjell');
    expect(freshMine({ people: 'ash', species: 'ape', colour: 2, team: 1 }, a.view.state.seats)).toBe(null);
  });
  it('leaving a running game keeps the way back; an unknown room does not', () => {
    const w = new Houses(), a = w.table(), b = w.table();
    a.open(); w.run(1000); b.join(a.view.state.room); w.run(1000); a.ready(true); b.ready(true); w.run(1500);
    const { room } = b.view.state;
    b.leave();
    expect([b.view.state, b.view.last, b.keep.last, b.rooms.at(-1)]).toEqual([null, room, room, '']);
    a.leave(); a.forget(); expect([a.view.last, a.keep.last]).toEqual(['', '']);
    w.run(500);
  });
});

describe('a world of somebody\'s own in the lobby', () => {
  const offer = { format: 2, checksum: 'a'.repeat(64), size: 9000, seats: [[1, 'lindra', 'splendid', 1], [1, 'fjell', 'warlike', 1]], story: 1, free: 0 };
  const own = (n, o = {}, w = {}) => { const setup = { size: 1, villages: 2, resources: 'normal', seed: 0, computers: [], world: { ...offer, ...w } }, seats = castOf({ seats: Array.from({ length: n }, (_, seat) => ({ seat })), setup }).map((s, god) => ({ god, ...s, here: true, ready: s.seat < 0 })); return stateOf({ seats, setup, world: { phase: 'here', name: '<b>Zwei Ufer</b>', about: 'A & B', author: 'Ida' }, ...o }); };
  const worlds = { list: async () => [], read: async () => ({}) };
  const lobby = (state) => render('Lobby', { table: { ...table, worlds }, view: viewOf(state) });
  it('host and guest see it, words of strangers stay text', async () => {
    const html = await lobby(own(2));
    expect(html).toContain('&lt;b&gt;Zwei Ufer&lt;/b&gt;'); expect(html).not.toContain('<b>Zwei');
    for (const t of ['A &amp; B', 'Von Ida', 'Sie erzählt eine Geschichte', 'Du führst: Lindra', 'data-test="world-file"', 'data-test="world-example-star"', 'data-test="land-island"']) expect(html).toContain(t);
    for (const t of ['data-test="size-0"', 'species-deer', 'people-ash', 'free-seat']) expect(html).not.toContain(t);
    const guest = await lobby(own(2, { seat: 1, god: 1 }));
    expect(guest).toContain('data-test="world-card"'); expect(guest).not.toContain('world-file');
  });
  it('on its way, not to be read, places that are free', async () => {
    const button = (html) => /<button[^>]*data-test="ready"[^>]*>/.exec(html)[0], coming = await lobby(own(2, { seat: 1, world: { phase: 'coming', part: 40, slow: false } }));
    expect(coming).toContain('value="40"'); expect(button(coming)).toContain('disabled');
    expect(await lobby(own(2, { seat: 1, world: { phase: 'coming', part: 40, slow: true } }))).toContain('Wir fragen weiter nach');
    for (const code of ['damaged', 'large', 'newer', 'full', 'broken', 'alone']) { const html = await lobby(own(2, { seat: 1, world: { phase: 'failed', code } })); expect(html).toContain('data-test="world-failed"'); expect(button(html)).toContain('disabled'); }
    const one = await lobby(own(1));
    expect(one).toContain('Ein Platz ist noch frei. Bleibt er leer'); expect(one).toContain('sonst führt der Computer'); expect(button(one)).not.toContain('disabled');
    expect(await lobby(own(1, {}, { seats: [offer.seats[0], [0, 'ash', 'cunning', 1], offer.seats[1], offer.seats[1]] }))).toContain('2 Plätze sind noch frei');
    for (const error of ['damaged', 'large', 'newer', 'full', 'alone', 'broken', 'crowd']) expect(await render('OwnWorld', { state: own(1), host: true, table: { worlds } }, { error })).toContain('data-test="world-error"');
    expect(await render('OwnWorld', { state: stateOf(), host: true, table: { worlds } }, { read: true })).toContain('data-test="world-none"');
    expect(await render('OwnWorld', { state: stateOf(), host: true, table: { worlds } }, { read: true, list: [{ id: 'a', name: '' }, { id: 'b', name: 'Hof' }] })).toContain('Ohne Namen');
  });
  it('from the table into the game and once more, without sending it twice', () => {
    const { world, grids } = exampleWorld({ name: 'Ufer' }), state = { world: change(place(world, { kind: 'town', god: 1, x: 330_000, z: 330_000 }).world, world.next, { seat: 1 }), grids };
    const w = new Houses(), a = w.table(), b = w.table();
    a.open(); w.run(1000); b.join(a.view.state.room); w.run(1000);
    expect(a.bring(state, 3)).toBe(2); w.run(500); expect(a.view.state.setup.world).toBe(undefined);
    a.session.mine({ people: 'ash', species: 'deer', colour: 4, team: 1 }); w.run(500);
    expect(a.bring(state, 2)).toBe(2); w.run(8000);
    expect(b.view.state.world).toMatchObject({ phase: 'here', name: 'Ufer' });
    a.ready(true); b.ready(true); w.run(1500);
    expect([a.view.state.phase, a.session.sim.land, b.session.sim.land]).toEqual(['game', a.session.courier.held.land, a.session.sim.land]);
    b.again(); w.run(2000); a.accept(); w.run(2000);
    expect([b, a].map((t) => [t.view.state.phase, t.view.state.world?.phase, t.view.state.setup.world?.checksum])).toEqual(Array(2).fill(['lobby', 'here', b.view.state.setup.world.checksum]));
    // The own choice is still there when the world is put away
    const { world: _w, ...island } = b.view.state.setup; b.session.setup(island); w.run(500);
    expect(a.view.state.seats.find((s) => s.seat === a.view.state.seat)).toMatchObject({ people: 'ash', species: 'deer', colour: 4, team: 1 });
  });
});

it('no method is written twice in a component: the later one would silently win', () => {
  const raw = import.meta.glob('../../src/ui/**/*.vue', { eager: true, query: '?raw', import: 'default' });
  for (const [file, text] of Object.entries(raw)) {
    const names = [.../** @type {string} */ (text).matchAll(/^ {4}(?:async )?([a-zA-Z]+)\([^\n]*\) \{/gm)].map((m) => m[1]).filter((n) => !['if', 'for', 'while', 'switch'].includes(n));
    expect([file, names.filter((n, i) => names.indexOf(n) !== i)]).toEqual([file, []]);
  }
});
