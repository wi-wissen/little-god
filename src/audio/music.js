// Background music: which piece fits the moment, and two players that fade into each other. It only reads the game.
import { audio } from './bus.js';

/** Alignment (permille) from which the music sides with somebody */
const GOOD = 150, SHADY = -150, EVIL = -250;
/** Seconds: a fight counts this long after the last blow; so many blows within the window make one; rest between two pieces; the same rest for playing with the creature */
const HOLD = 22, WINDOW = 12, BLOWS = 3, REST = [45, 100], TOGETHER = 420;
/** Seconds to fade: into a fight, otherwise */
const FAST = 1.2, SLOW = 4;
const LANDS = { fjell: 'fjell', highfjell: 'fjell', blossom: 'silk', lake: 'silk', black: 'ash', lindra: 'ash' };
const BLOW = new Set(['clash', 'fell', 'siegeHit', 'engineHit', 'rout', 'wallBroken', 'duel', 'duelBlow']);
const FOND = new Set(['stroked', 'creatureCalm', 'creatureConsoled', 'creatureGentle']);

/** Pieces for everyday life; the first one belongs to a new land. @param {string} land @param {number} alignment permille */
export function everyday(land, alignment = 0) {
  if (alignment <= EVIL) return ['evil1', 'evil2'];
  const own = LANDS[land] ? [LANDS[land]] : [];
  if (alignment <= SHADY) return [...own, 'neutral'];
  return alignment >= GOOD ? [...own, 'good1', 'good2'] : [...own, 'good1', 'neutral', 'good2'];
}

/** What the moment asks for: a piece that comes at once, or '' for everyday life. @param {{ ending?: string, talking?: boolean, over?: string, fight?: string, fond?: boolean }} s */
export function urgent({ ending, talking, over, fight, fond }) {
  // nobody sings while somebody is still speaking
  if (ending) return talking ? (ending === 'b' ? 'evil2' : 'sublime') : ending === 'b' ? 'supper-dark' : 'supper';
  if (over === 'won' || over === 'lost') return over;
  return fight || (fond ? 'playful' : '');
}

/** The god whose town lies nearest: there it is a siege, elsewhere an attack */
function holder(sim, at) {
  let best = Infinity, god = -1;
  for (const t of sim.all('town')) { const d = Math.hypot(t.x - at.x, t.z - at.z); if (d < best) { best = d; god = t.god; } }
  return god;
}

/** Remembers blows and strokes, in seconds of real time */
export class Moments {
  constructor() { this.blows = []; this.strokes = []; this.fight = ''; this.until = 0; this.last = -Infinity; }
  receive(e, sim, god, now) {
    if (FOND.has(e.type) && (e.god ?? sim.get(e.id)?.god) === god) { this.strokes = [...this.strokes.filter((t) => t > now - WINDOW), now]; return; }
    if (!BLOW.has(e.type) || !Number.isFinite(e.x)) return;
    const home = holder(sim, e) === god;
    if (!home && ![e.god, e.by, e.godA, e.godB].includes(god)) return;
    this.blows = [...this.blows.filter((t) => t > now - WINDOW), now];
    if (this.blows.length < BLOWS && !this.fight) return;
    // a sally before the own gate does not change the piece in the middle of the fight
    this.fight ||= home ? 'siege' : 'attack';
    this.until = now + HOLD;
  }
  read(now) {
    if (this.fight && now > this.until) this.fight = '';
    const fond = this.strokes.filter((t) => t > now - WINDOW).length >= 3 && now - this.last > TOGETHER;
    if (fond && !this.fight) this.last = now;
    return { fight: this.fight, fond: fond && !this.fight };
  }
}

export class Music {
  constructor(mix) {
    this.mix = mix;
    this.decks = [0, 1].map(() => {
      const el = new Audio(), gain = mix.ctx.createGain();
      el.preload = 'none';
      gain.gain.value = 0;
      mix.ctx.createMediaElementSource(el).connect(gain).connect(mix.groups.music);
      el.addEventListener('ended', () => { if (this.deck.el === el) this.over(); });
      el.addEventListener('error', () => { if (el.getAttribute('src') && this.deck.el === el) { console.warn('[music]', this.piece); this.over(); } });
      return { el, gain };
    });
    this.deck = this.decks[0];
    this.piece = this.heard = '';
    this.land = null;
    this.rest = 0;
  }

  get now() { return this.mix.ctx.currentTime; }

  /** A one-off is over: silence for a while, then everyday life goes on */
  over() {
    this.heard = this.piece;
    this.piece = '';
    this.rest = this.now + REST[0] + Math.random() * (REST[1] - REST[0]);
  }

  play(piece, fade) {
    const old = this.deck, next = this.decks.find((d) => d !== old), t = this.now;
    this.fade(old, 0, fade);
    this.piece = piece;
    this.deck = next;
    clearTimeout(next.stop);
    next.el.src = `${import.meta.env.BASE_URL}audio/music/${piece}.mp3`;
    next.el.loop = piece === 'siege' || piece === 'attack';
    next.gain.gain.cancelScheduledValues(t);
    next.gain.gain.setValueAtTime(0, t);
    this.fade(next, 1, fade);
    next.el.play().catch(() => {});
  }

  fade(deck, to, seconds) {
    deck.gain.gain.setTargetAtTime(to, this.now, seconds / 4);
    clearTimeout(deck.stop);
    if (!to) deck.stop = setTimeout(() => deck.el.pause(), seconds * 1500);
  }

  silence(fade = SLOW) { for (const d of this.decks) this.fade(d, 0, fade); this.piece = ''; }

  /** Muted or hidden: nothing is loaded any more, the piece goes on from where it was */
  hold(on) {
    if (on === this.held) return;
    this.held = on;
    if (on) for (const d of this.decks) d.el.pause();
    else if (this.piece) this.deck.el.play().catch(() => {});
  }

  /** @param {{ land: string, alignment: number, fight: string, fond: boolean, ending: string, talking: boolean, over: string }|null} s null: start menu */
  update(s) {
    const now = this.now;
    if (!s) {
      this.land = null;
      if (this.piece !== 'sublime' && now >= this.rest) this.play('sublime', SLOW);
      else if (this.piece && this.piece !== 'sublime') { this.rest = 0; this.play('sublime', SLOW); }
      return;
    }
    if (s.land !== this.land) {
      this.land = s.land;
      this.done = '';
      this.silence();
      this.rest = now + 5;
      this.heard = '';
    }
    const want = urgent(s);
    // jingle and song once, not again while the last picture stands
    const once = want && !s.fight;
    if (want) {
      if (this.piece !== want && !(once && this.done === want)) { this.done = once ? want : ''; this.play(want, s.fight ? FAST : SLOW / 2); }
      return;
    }
    this.done = '';
    if (this.piece === 'siege' || this.piece === 'attack') { this.silence(); this.rest = now + 12; return; }
    if (this.piece || now < this.rest) return;
    const pool = everyday(s.land, s.alignment), left = pool.filter((p) => p !== this.heard);
    this.play(this.heard ? left[Math.floor(Math.random() * left.length)] ?? pool[0] : pool[0], SLOW);
  }

  close() { for (const d of this.decks) { clearTimeout(d.stop); d.el.pause(); d.el.removeAttribute('src'); } }
}
