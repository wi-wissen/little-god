// A small honest stand-in for the server (a repository of its own), for tests and scripts/net/games.mjs: one room, no sockets, no clock
// of its own. It does what src/net/README.md says and nothing clever: players here are trusted to keep to the form.
//   const relay = new Relay({ now, random }); relay.connect(link) with link = { send(m, again?), close() } (again: missed bundles, sent anew) → { receive(m), closed() }; relay.tick() now and then

const SILENT = 3000, ANSWER = 20_000, PAUSE = 300_000, FREE_PAUSE = 60_000, KEPT = 300;

export class Relay {
  constructor({ now, random = Math.random, limits = {} }) {
    Object.assign(this, { now, random, limits, phase: 'lobby', rules: null, setup: null, bots: 0, seed: 1 + Math.floor(random() * 2 ** 30), speed: 1, n: 0, news: [], hashes: new Map(), kept: new Map(), pausing: null, asked: null });
    /** Seat → { seat, token, link, data, ready, next, turns, since, waited, pauses, vote, out, needs } */
    this.seats = new Map();
    this.log = [];
  }
  get people() { return [...this.seats.values()].sort((a, b) => a.seat - b.seat); }
  get here() { return this.people.filter((p) => p.link); }
  all(m, but) { for (const p of this.here) if (p !== but) p.link.send(m); }

  connect(link) {
    let me = null;
    const err = (code, final = true) => { link.send({ t: 'err', code }); if (final) { link.close(); if (me?.link === link) this.gone(me); } };
    return {
      closed: () => { if (me?.link === link) this.gone(me); },
      receive: (m) => {
        if (me && me.link !== link) return;
        if (m.t === 'ping') { link.send({ t: 'pong', k: m.k }); return; }
        if (m.t === 'hello') { const r = this.hello(link, m); if (typeof r === 'string') err(r); else me = r; return; }
        if (me) this.message(me, m, err);
      },
    };
  }

  hello(link, { game, v, room, token, at, rules }) {
    if (game !== 'little-god' || v !== 3) return 'version';
    if (!room) { if (this.rules) return 'busy'; this.rules = { ...rules, ...this.limits }; } else if (room !== 'ROOM') return 'room';
    const old = token && this.people.find((p) => p.token === token);
    if (old) return this.welcomeBack(old, link, at);
    if (this.phase === 'game') return 'started';
    let seat = 0;
    while (this.seats.has(seat)) seat++;
    if (this.seats.size + this.bots >= this.rules.seats) return 'full';
    const p = { seat, token: `t${this.random()}`, link, data: null, ready: false, next: 1, turns: new Map(), since: 0, waited: 0, pauses: this.rules.pauses, vote: 1, out: false, needs: false };
    this.seats.set(seat, p);
    link.send({ t: 'welcome', room: 'ROOM', seat, token: p.token, rules: this.rules });
    this.lobby();
    return p;
  }
  lobby() { if (this.phase === 'lobby') this.all({ t: 'lobby', host: this.here[0]?.seat ?? -1, seats: this.people.map((p) => ({ seat: p.seat, here: !!p.link, ready: p.ready, data: p.data })), setup: this.setup, bots: this.bots }); }
  starting(back) { return { t: 'start', seed: this.seed, seats: this.people.map(({ seat, data }) => ({ seat, data })), setup: this.setup, bots: this.bots, ...(back ? { back: 1 } : {}) }; }

  welcomeBack(p, link, at) {
    p.link?.close();
    p.link = link;
    link.send({ t: 'welcome', room: 'ROOM', seat: p.seat, token: p.token, rules: this.rules, ...(this.phase === 'game' ? { n: this.n, left: p.pauses, speed: this.speed } : {}) });
    if (this.phase === 'lobby') { this.lobby(); return p; }
    link.send(this.starting(true));
    p.turns.clear();
    p.next = this.n + 1;
    this.heard(p);
    if (p.out) { p.out = false; this.news.push([p.seat, null, 'back']); }
    if (Number.isSafeInteger(at) && at <= this.n && (at === this.n || this.kept.has(at + 1))) {
      for (let n = at + 1; n <= this.n; n++) link.send(this.kept.get(n), true);
      p.needs = false;
      link.send({ t: 'go', n: this.n, speed: this.speed });
    } else p.needs = true;
    this.settle();
    return p;
  }

  /** Nobody waits for this one any longer. */
  heard(p) { const ms = this.now() - p.since; if (p.since && ms >= SILENT) p.waited += ms; p.since = 0; }

  gone(p, bye = false) {
    p.link = null;
    if (this.phase === 'lobby') { if (bye) this.seats.delete(p.seat); else { p.ready = false; p.lost = this.now(); } this.lobby(); return; }
    p.since = p.since || this.now();
    if (this.pausing?.seat === p.seat) this.pausing = null;
    if (this.asked?.from === p) this.asked = null;
    if (bye) this.replace(p);
    this.settle();
  }
  replace(p) {
    if (p.out) return;
    p.out = true; p.needs = false; p.since = 0;
    p.turns.clear();
    this.news.push([p.seat, null, 'gone']);
    this.log.push(['replaced', p.seat, this.n]);
    const { link } = p;
    p.link = null;
    link?.close();
    this.all({ t: 'left', seat: p.seat });
  }

  message(p, m, err) {
    const on = {
      mine: () => { if (this.phase === 'lobby') { p.data = m.data; p.ready = false; this.lobby(); } },
      setup: () => {
        if (this.phase !== 'lobby') return;
        if (p !== this.here[0]) { err('seat', false); return; }
        if (m.bots > this.rules.seats - this.seats.size) { err('full', false); return; }
        this.setup = m.data; this.bots = m.bots;
        for (const o of this.people) if (o !== p) o.ready = false;
        this.lobby();
      },
      ready: () => {
        if (this.phase !== 'lobby') return;
        p.ready = m.on;
        this.lobby();
        if (this.people.every((o) => o.ready && o.link) && this.people.length + this.bots >= 2) { this.phase = 'game'; this.all(this.starting(false)); }
      },
      turn: () => {
        if (this.phase !== 'game') return;
        if (m.n !== p.next || m.n > this.n + 64 || m.c.length > 24 || JSON.stringify(m).length > 4096) { err('message'); return; }
        p.next++;
        this.heard(p);
        p.turns.set(m.n, m.c);
        if (m.h) this.compare(p, m.h);
        this.settle();
      },
      pause: () => {
        if (this.phase !== 'game') return;
        if (m.on && !this.pausing) {
          if (!p.pauses) { err('busy', false); return; }
          p.pauses--;
          this.pausing = { seat: p.seat, from: this.now() };
          this.settle();
        } else if (!m.on && this.pausing && (this.pausing.seat === p.seat || this.now() - this.pausing.from > FREE_PAUSE)) { this.pausing = null; this.settle(); }
      },
      speed: () => {
        if (this.phase !== 'game') return;
        p.vote = m.x;
        this.all({ t: 'speed', seat: p.seat, x: m.x });
        if (m.x !== this.speed && this.here.every((o) => o.vote === m.x)) { this.speed = m.x; if (!this.holding) this.all({ t: 'go', n: this.n, speed: m.x }); }
      },
      cast: () => { this.all({ t: 'cast', seat: p.seat, d: m.d }, p); },
      state: () => { if (this.asked?.from === p && m.n === this.n) this.asked.head = m; },
      loaded: () => {
        const a = this.asked;
        if (!a || m.n !== this.n) return;
        if (p === a.from) { if (a.bytes) { a.hash = m.hash; for (const o of a.to) if (o.link) { o.link.send(a.head); o.link.send(a.bytes); } } } else if (a.hash !== m.hash) { this.log.push(['bad load', p.seat]); this.replace(p); } else { a.to.delete(p); p.needs = false; }
        this.settle();
      },
      bye: () => { const { link } = p; this.gone(p, true); link?.close(); },
    };
    if (m instanceof Uint8Array) { if (this.asked?.from === p && this.asked.head?.size === m.length) this.asked.bytes = m; } else on[m.t]?.();
  }

  /** Hashes of one tick; as soon as all are there they are held against each other. */
  compare(p, [tick, hash]) {
    if (!this.hashes.has(tick)) this.hashes.set(tick, new Map());
    const h = this.hashes.get(tick);
    h.set(p, hash);
    const here = this.here.filter((o) => !o.needs);
    if (!here.every((o) => h.has(o))) return;
    for (const t of this.hashes.keys()) if (t <= tick) this.hashes.delete(t);
    const groups = new Map();
    for (const o of here) groups.set(h.get(o), [...(groups.get(h.get(o)) ?? []), o]);
    if (groups.size < 2) return;
    this.log.push(['different', tick, here.map((o) => h.get(o))]);
    const from = [...groups.values()].sort((a, b) => b.length - a.length || a[0].seat - b[0].seat)[0][0];
    for (const o of here) if (o !== from) o.needs = true;
    this.first = from;
  }

  /** What holds the game now, and if nothing does, the bundles that are complete. */
  settle() {
    if (this.phase !== 'game') return;
    const now = this.now(), gone = this.people.filter((p) => !p.out && p.since && (!p.link || p.since + SILENT <= now)), needs = this.here.filter((p) => p.needs);
    let why = null;
    if (gone.length) why = { t: 'hold', why: 'away', seat: gone[0].seat, ms: Math.max(0, this.patience(gone[0]) - (now - gone[0].since)) };
    else if (needs.length) { this.ask(needs); if (this.here.some((p) => p.needs)) why = { t: 'hold', why: 'state', seat: this.asked?.from.seat ?? needs[0].seat }; } else if (this.pausing) { const p = this.seats.get(this.pausing.seat); why = { t: 'hold', why: 'pause', seat: p.seat, ms: PAUSE - (now - this.pausing.from), left: p.pauses }; }
    if (why) {
      const key = `${why.why}${why.seat}`;
      if (why.why !== 'away') for (const p of this.here) p.since = 0;
      if (this.holding !== key) { this.holding = key; this.all(why); }
      return;
    }
    if (this.holding) { this.holding = null; this.asked = null; this.all({ t: 'go', n: this.n, speed: this.speed }); }
    this.bundles();
  }
  ask(needs) {
    const a = this.asked;
    if (a) { for (const p of needs) if (!a.to.has(p)) { a.to.add(p); if (a.hash !== undefined) { p.link.send(a.head); p.link.send(a.bytes); } } return; }
    const able = this.here.filter((p) => !p.needs), from = able.includes(this.first) ? this.first : able[0];
    this.first = null;
    if (!from) { for (const p of needs) { p.link.send({ t: 'err', code: 'state' }); p.link.close(); p.link = null; } return; }
    this.asked = { from, to: new Set(needs), at: this.now() };
    from.link.send({ t: 'want', n: this.n });
  }
  bundles() {
    const { here } = this;
    if (!here.length) return;
    for (;;) {
      const n = this.n + 1, missing = here.filter((p) => !p.turns.has(n));
      if (missing.length) { for (const p of missing) p.since = p.since || this.now(); return; }
      const m = { t: 'turn', n, c: [...this.news, ...here.flatMap((p) => p.turns.get(n).map((c) => [p.seat, c]))] };
      this.news = [];
      for (const p of here) { p.turns.delete(n); this.heard(p); }
      this.n = n;
      this.kept.set(n, m);
      this.kept.delete(n - KEPT);
      this.all(m);
      if (here.some((p) => p.needs)) { this.settle(); return; }
    }
  }
  patience(p) { return Math.min(this.rules.awayMs, Math.max(SILENT, 3 * this.rules.awayMs - p.waited)); }

  /** About every 250 ms. */
  tick() {
    const now = this.now();
    if (this.phase === 'lobby') { for (const p of this.people) if (!p.link && now - p.lost > this.rules.awayMs) { this.seats.delete(p.seat); this.lobby(); } return; }
    for (const p of this.people) if (!p.out && p.since && now - p.since >= this.patience(p)) { this.heard(p); this.replace(p); }
    if (this.pausing && now - this.pausing.from > PAUSE) this.pausing = null;
    const a = this.asked;
    if (a && now - a.at > ANSWER) {
      this.asked = null;
      if (a.hash === undefined) { this.log.push(['no state', a.from.seat]); this.replace(a.from); } else for (const p of a.to) { this.log.push(['not loaded', p.seat]); this.replace(p); }
    }
    this.settle();
  }
}
