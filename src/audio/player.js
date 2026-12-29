import { audio } from './bus.js';
import { CREATURE } from '../sim/data/creature.js';
import { Mixer } from './mixer.js';
import { Events } from './events.js';
import { Scene } from './scene.js';
import { Moments, Music } from './music.js';
import { Speech } from './speech.js';
import index from './speech.json';
import { i18n } from '../i18n/index.js';
import { device } from '../ui/words.js';
import { nextLine } from '../game/hud.js';

// One output for the whole page. The start menu is already a useful place to unlock audio on touch screens.
export class Player {
  constructor() {
    this.unlock = () => {
      if (!audio.volume || document.hidden || !window.AudioContext || this.failed) return;
      try {
        if (!this.mix) {
          const small = navigator.deviceMemory <= 4 || matchMedia('(pointer:coarse)').matches;
          const ctx = new AudioContext({ sampleRate: 32000 });
          this.mix = new Mixer(ctx, this.engine?.rig, small);
          this.music = new Music(this.mix);
          this.speech = new Speech(this.mix, { index, lang: () => i18n.lang, kind: () => device.kind, land: () => this.engine?.sim?.def?.no ?? 0 });
          this.reset();
        }
        const { ctx } = this.mix;
        if (ctx.state !== 'running') ctx.resume().catch(() => {});
      } catch (e) { this.fail(e); }
    };
    for (const type of ['pointerdown', 'pointerup', 'keydown', 'touchend']) document.addEventListener(type, this.unlock, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!this.mix) return;
      this.still();
      if (!document.hidden) return this.unlock();
      this.reset();
      this.mix.ctx.suspend().catch(() => {});
    });
    document.addEventListener('click', e => {
      if (e.target.closest?.('button:enabled, [role="button"]')) {
        try { this.mix?.play('click', null, .29, { group: 'interface', gap: .06, priority: 3 }); }
        catch (err) { this.fail(err); }
      }
    }, true);
    // The start menu has music too, and there no frame is drawn
    setInterval(() => this.tune(), 250);
    audio.listeners.push((e, engine) => {
      if (this.engine !== engine || !engine || !this.events || document.hidden || !audio.volume) return;
      try { this.events.receive(e, engine.sim, engine.god); this.moments.receive(e, engine.sim, engine.god, this.mix.ctx.currentTime); }
      catch (err) { this.fail(err); }
    });
  }

  connect(engine) {
    this.engine = engine;
    this.paused = false;
    this.moments = null;
    if (this.mix) {
      this.mix.rig = engine?.rig;
      this.mix.levels();
    }
    this.reset();
    return this;
  }

  reset() {
    if (!this.mix) return;
    this.mix.reset();
    this.events = new Events(this.mix);
    this.scene = new Scene(this.mix);
    this.moments ??= new Moments();
    this.warmed = false;
    this.next = 0;
  }

  settings() {
    if (!audio.volume) this.reset();
    this.still();
    if (!audio.volume) { /* nothing to unlock */ } else if (!this.mix || this.mix.ctx.state !== 'running') this.unlock();
    this.mix?.levels(this.paused, this.engine?.hud?.dialog);
  }

  /** The closing pictures stop the world, not the music or the voices */
  get told() { const { hud } = this.engine ?? {}; return !!(hud?.ending || hud?.over); }

  /** Is there nothing to be heard: tab hidden, volume at 0, or the game stands? */
  still() {
    const off = document.hidden || !audio.volume, stands = this.paused && !this.told;
    this.music?.hold(off || !audio.levels.music || stands);
    this.speech?.hold(off || !audio.levels.dialogue || stands);
    return off || stands;
  }

  /** Music and voices, a few times a second */
  tune() {
    const { mix, engine, music, speech } = this;
    if (!mix || this.failed || mix.ctx.state !== 'running') return;
    try {
      if (this.still()) return;
      const hud = engine?.hud, sim = engine?.sim, now = mix.ctx.currentTime;
      // the end of the story is told to its pictures: nobody speaks before the curtain has risen on the first one, nor while somebody knocks (game/knocks.js)
      if (audio.levels.dialogue) speech.update(((hud?.ending && !hud.staged) || engine?.knocks?.early ? null : hud?.dialog) ?? null, () => { if (!engine.knocks?.after()) nextLine(engine); });
      if (!audio.levels.music) return;
      if (!sim) { music.update(null); return; }
      const { fight, fond } = this.moments.read(now);
      music.update({ land: sim.land, alignment: sim.gods[engine.god]?.alignment ?? 0, fight, fond, ending: hud.ending, talking: !!hud.dialog, over: hud.over });
    } catch (err) { this.fail(err); }
  }

  frame() {
    const { mix, engine } = this;
    if (!mix || !engine || document.hidden || !audio.volume || mix.ctx.state !== 'running') return;
    try {
      const now = mix.ctx.currentTime;
      const paused = !!(engine.hud.paused || engine.net?.state.hold);
      if (this.next > now && paused === this.paused) return;
      this.next = now + .115;
      if (paused && !this.paused) this.reset();
      this.paused = paused;
      mix.levels(paused, engine.hud.dialog);
      if (!paused) {
        this.scene.update(engine.sim, engine.god, engine.rig, engine.hud.held);
        // Have the first interaction ready even on a connection slower than the one-shot deadline.
        if (!this.warmed) {
          this.warmed = true;
          if (audio.levels.effects) mix.load('hands');
          if (audio.levels.creatures) {
            for (const c of engine.sim.all('creature')) if (c.god === engine.god && CREATURE.allSpecies.includes(c.species)) mix.load(c.species);
          }
        }
      }
      mix.update();
    } catch (err) { this.fail(err); }
  }

  // A device failure should never stop the deterministic game loop.
  fail(error) {
    this.failed = true;
    console.warn('[audio] playback disabled', error);
    this.music?.close();
    this.speech?.close();
    this.mix?.close();
    this.mix = this.events = this.music = this.speech = null;
  }
}
