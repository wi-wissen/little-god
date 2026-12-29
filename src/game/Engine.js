// Connects simulation, picture and input: main loop, commands, small reactive excerpt for the UI.

import { reactive } from 'vue';
import { Sim } from '../sim/sim.js';
import { townOf } from '../sim/town.js';
import { World } from '../render/World.js';
import { pickQuality } from '../render/quality.js';
import { audio } from '../audio/bus.js';
import { Farewell } from './farewell.js';
import { Winters } from './winters.js';
import { Knocks } from './knocks.js';
import { Finale } from './finale.js';
import { Tour } from './tour.js';
import { CameraRig } from './CameraRig.js';
import { HandControl } from './HandControl.js';
import { Input } from './Input.js';
import { view } from '../sim/systems/goals/world.js';
import { steering } from '../sim/systems/goals.js';
import { linesOf, newHud, nextLine, refreshHud, resetHud, hudEvent, say } from './hud.js';
import { Marking } from './marking.js';
import { QuickWays } from './quick.js';
import { ToolBox } from './tools/index.js';
import { orderTroops, platoonOf } from './tools/army.js';
import { orderCreature } from './tools/creature.js';
import { poseNumber } from '../render/views/hands.js';
import { SIZE } from '../sim/terrain.js';
import { Meter } from './meter.js';
import { Pace } from './pace.js';
import { GOALS } from '../sim/data/goals.js';
import { frameTimes, runSteps, FaultGuard, TICK_MS } from './loop.js';

/** The simulation hears of a new place once the picture has moved this far (mm) */
const WATCH_STEP = 4000;

export class Engine {
  /** @param {HTMLCanvasElement} canvas @param {{ land?: string, seed?: number, sim?: Sim, options?: any, extra?: any, net?: any, god?: number, wait?: boolean }} opts wait: the game begins when the graphics card is ready, see `ready`; net: the session of a game played together (src/net/README.md) */
  constructor(canvas, { land = 'beach', seed = 1, sim, options, extra, net = null, god = 0, wait = false } = {}) {
    this.canvas = canvas;
    this.sim = sim ?? new Sim({ land, seed, options });
    /** The god of the player. */
    this.god = god;
    /** Speed chosen when playing alone */
    this.tempo = 1;
    this.join(net);
    this.world = new World(canvas, this.sim, pickQuality(), god);
    this.world.net = net;
    this.meter = this.world.meter = new Meter();
    this.pace = new Pace({ adapt: this.world.quality.auto });
    /** What the UI sees, updated a few times per second. No Three objects, no entities. */
    this.hud = reactive(newHud());
    this.guard = new FaultGuard();
    this.acc = 0;
    this.last = performance.now();
    this.hudAt = 0;
    this.frames = 0;
    this.onResize = () => this.world.resize(canvas.clientWidth, canvas.clientHeight);
    this.observer = new ResizeObserver(this.onResize);
    this.observer.observe(canvas);
    this.onResize();
    this.rig = new CameraRig(this.world.camera, () => this.sim.terrain, () => this.sim);
    this.world.arrival = () => this.rig.arrival();
    this.look(extra);
    this.handControl = new HandControl(this);
    this.input = new Input(canvas, this);
    // before the tools, so that a digit with Shift, Ctrl or Alt never reaches them
    this.quick = new QuickWays(this);
    this.quick.load(extra?.quick);
    this.tools = new ToolBox(this);
    this.tour = new Tour(this);
    this.finale = new Finale(this);
    this.farewell = new Farewell(this);
    this.winters = new Winters(this);
    this.knocks = new Knocks(this, () => nextLine(this));
    this.marking = new Marking(this);
    resetHud(this, extra?.lines);
    refreshHud(this);
    this.rig.update(0);
    this.sound = audio.player?.connect(this);
    this.loop = (now) => { this.raf = requestAnimationFrame(this.loop); this.frame(now); };
    const begin = () => { if (this.gone) return; this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); };
    /** Resolves when the first picture can be drawn without a long halt. */
    this.ready = wait ? this.world.warm().catch((e) => console.warn('[world] not warmed up:', e)).then(begin) : Promise.resolve(begin());
  }

  /** Send a command of the player. @returns {any} the command, for waits() */
  command(type, data = {}) { const cmd = { type, god: this.god, ...data }; if (this.net) this.handControl.ahead?.noticed(cmd); (this.net ?? this.sim).command(cmd); return cmd; }
  /** Is it still on its way to the world? */
  waits(cmd) { return !!cmd && (this.net ? this.net.waits(cmd) : this.sim.queue.includes(cmd)); }
  /** May it still be changed? */
  unsent(cmd) { return !!cmd && (this.net ? this.net.unsent(cmd) : this.sim.queue.includes(cmd)); }

  // ---------- playing together: the world belongs to all, so these are wishes ----------

  /** @param {any} net session or null */
  join(net) {
    if (net && net !== this.net) { const told = net.ongreet; net.ongreet = (god, key) => { told?.(god, key); this.greeted(god, key); }; }
    this.net = net;
    if (this.world) this.world.net = net;
  }
  get speed() { return this.net ? this.net.state.speed : this.tempo; }
  set speed(x) { if (this.net) this.net.speed(x); else this.tempo = x; }
  pause(on) { if (this.net) this.net.pause(on); else this.hud.paused = !!on; }
  /** A greeting of the own hand. @param {string} key one of GREETINGS */
  greet(key) { if (!this.net) return; this.net.greet(key); this.greeted(this.god, key); }
  /** Somebody greets: a sign over that hand or town for some seconds. */
  greeted(god, key) { this.world.greet?.(god, key); }

  /** The hand tapped something: an order for the selected creature, or a new selection. @param {number} id 0: nothing */
  select(id) { if (!orderCreature(this, id) && !orderTroops(this, id)) this.hud.selected = platoonOf(this.sim, id); }
  /** Right click: always an order. */
  order(id) { orderCreature(this, id) || orderTroops(this, id, true); }

  /** The clear note and the light in hand and creature, though the world stands still: at the end of a farewell */
  chime() { const e = { type: 'chime', god: this.god }; audio.event(e, this); this.world.tell(e); }

  /** Line of an advisor. @param {{ who: 'mira'|'flaum'|'russ', text: { de: string, en: string } }} line */
  say(line) { say(this, line); }

  /** Another game in the same picture: a loaded one or the next land; the world a session has brought is the same game anew. @param {Sim} sim
   *  @param {any} [extra] of extra() @param {number} [god] of the player; only where several play it can be another than the first @param {any} [net] session of a game that begins */
  load(sim, extra, god = sim.gods?.[0]?.seat ? this.god : 0, net = null) {
    if (this.net && !net && sim === this.net.sim) { this.renew(sim); return; }
    this.sound?.reset();
    this.tools.stop(); this.tour.stop(); this.finale?.stop(); this.farewell?.stop(); this.winters?.stop();
    this.sim = sim; this.god = god;
    if (net || this.net) this.join(net);
    this.acc = 0; this.tempo = 1; this.pace?.reset();
    Object.assign(this.world.hand, { holding: 0, pose: 'open' });
    this.handControl.ahead?.dispose();
    delete this.world.hand.loose; delete this.world.hand.miracle;
    this.handControl = new HandControl(this);
    this.input.reset();
    this.world.setSim(sim, god);
    this.look(extra);
    this.quick?.load(extra?.quick);
    resetHud(this, extra?.lines);
    refreshHud(this);
  }
  /** The same game goes on in a world that somebody else has sent: camera, tool, card and what the hand is doing stay. */
  renew(sim) {
    if (sim === this.sim) return;
    this.sound?.reset();
    this.sim = sim;
    this.world.setSim(sim);
    this.handControl.stepped();
    refreshHud(this);
  }
  /** What a saved game remembers besides the simulation. */
  extra() { const { x, z, dist, yaw, pitch } = this.rig; return { view: { x, z, dist, yaw, pitch }, lines: linesOf(this), quick: this.quick?.extra() }; }
  /** Camera where it was, otherwise where the land wants it; playing together or free at the own town, the middle of the land behind it. */
  look(extra) {
    const at = extra?.view, home = (this.sim.gods[this.god]?.seat || this.sim.def.free) && townOf(this.sim, this.god), view = home || this.sim.def.view, ok = at && Object.values(at).every(Number.isFinite);
    if (ok) { this.rig.yaw = at.yaw; this.rig.pitch = at.pitch; this.rig.lookAt(at.x, at.z, { dist: at.dist, instant: true }); } else if (view) {
      if (home) this.rig.yaw = Math.atan2(home.x - SIZE / 2, home.z - SIZE / 2);
      this.rig.lookAt(view.x / 1000, view.z / 1000, { instant: true });
    }
  }


  /** One tick. In a shared game begin, step and ended belong together, whatever goes wrong in between; ended may bring another world. */
  step() {
    const { sim, net } = this;
    net?.begin(sim);
    try {
      sim.step();
      this.world.stepped();
      this.handControl.stepped();
      for (const e of sim.events) { audio.event(e, this); hudEvent(this, e); }
    } finally {
      net?.ended(sim);
      this.follow();
    }
  }
  /** The world throws again and again: alone the game stops, together the others have one. If that does not help either, the session has ended with a reason. */
  broken() {
    if (!this.net) { this.stop(); return; }
    this.net.recover();
    this.guard.ok('sim'); this.guard.fatal = null;
  }
  /** The session has another world: that is ours from now on. */
  follow() { const { net } = this; if (net?.sim && net.sim !== this.sim) this.renew(net.sim); }

  /** Game time of a frame. @param {number} ms */
  advance(ms) {
    const { net } = this;
    if (!net) {
      if (this.hud.paused || this.hud.held) return;
      this.acc = runSteps(this.acc + ms * this.tempo, () => this.step()).acc;
      return;
    }
    this.follow();
    if (net.state.phase !== 'game') return;
    this.acc = runSteps(this.acc + ms * net.state.speed * net.pace, () => this.step(), { ready: () => net.ready() }).acc;
    const { hand } = this.world, { x, y, z } = hand.at ?? hand;
    if (hand.visible) net.hand(x * 1000, y * 1000, z * 1000, poseNumber(hand.pose));
  }

  frame(now) {
    const { dt, simMs } = frameTimes(now, this.last), heard = Math.min(0.5, Math.max(0, now - this.last) / 1000); // heard: real time, sounds keep their pauses on slow devices too
    this.meter.add('frame', now - this.last);
    if (this.pace.frame(now - this.last)) this.world.setScale(this.pace.scale);
    this.last = now;
    const from = performance.now();
    this.guard.run('sim', () => { if (!this.winters.update(dt)) this.advance(simMs); }, (fatal) => { if (fatal) this.broken(); });
    this.meter.add('sim', performance.now() - from);
    this.guard.run('render', () => {
      this.input.update(dt);
      this.tour.update(dt);
      this.tools.ambient?.follow(dt);
      this.rig.update(heard); // keys move the land as far with few pictures a second
      this.finale.update(dt);
      this.farewell.update(dt);
      this.knocks.update(heard);
      this.handControl.update(dt);
      this.marking.update();
      this.quick.frame();
      // a scene, a journey of the camera and a tool have the word
      this.world.quiet = !!(this.winters.on || this.hud.held || this.hud.leaving || this.hud.dialog?.scene || this.hud.tool || this.tour.on);
      this.world.voice = this.hud.dialog;
      // Behind the closed curtain of an ending the machine prepares the next place and draws nothing
      if (this.finale.black) this.world.lay(dt, this.acc / TICK_MS); else this.world.frame(dt, this.acc / TICK_MS);
    }, (fatal) => { if (fatal) this.stop(); });
    if (this.meter.moved) { this.meter.add('lag', Math.max(0, performance.now() - this.meter.moved)); this.meter.moved = 0; }
    this.sound?.frame();
    this.frames++;
    if (now - this.hudAt >= 250) {
      this.hud.fps = Math.round((this.frames * 1000) / (now - this.hudAt));
      if (this.pace.bad && !this.hud.slow && !this.world.quality.fixed && this.world.quality.tier !== 'low') this.hud.slow = true;
      refreshHud(this);
      this.tellWhere();
      this.hudAt = now;
      this.frames = 0;
    }
  }

  /** Stories may wait until the player looks somewhere (watching() in a mission): the middle of the picture, whenever it has moved on a little */
  tellWhere() {
    const { sim, rig } = this, x = Math.round(rig.x * 1000), z = Math.round(rig.z * 1000), old = sim.sys.goals?.on && !rig.flight ? view(sim, this.god).own.eye : null;
    if (sim.sys.goals?.on && !this.hud.paused && !rig.flight && (!old || Math.hypot(old[0] - x, old[1] - z) > WATCH_STEP)) this.command('watch', { x, z });
    this.tellLed();
  }

  /** … and while a lesson asks for it, how far the player has led the view since the last time: whole metres, degrees, percent closer */
  tellLed() {
    if (!steering(this.sim, this.god)) { this.toldLed = null; return; }
    const { move, turn, zoom } = this.rig.led, now = { move, turn: (turn * 180) / Math.PI, zoom: zoom * 100 };
    this.toldLed ??= now;
    if (this.hud.paused) return;
    const more = {};
    for (const k in now) { const n = Math.min(GOALS.steer, Math.floor(now[k] - this.toldLed[k])); if (n > 0) { more[k] = n; this.toldLed[k] += n; } }
    if (Object.keys(more).length) this.command('steer', more);
  }

  /** Show one effect (diagnosis and screenshots only, see render/effects/demo.js). */
  async demo(key, options) { const { demo } = await import('../render/effects/demo.js'); return demo(this.sim, key, { world: this.world, ...options }); }

  stop() { this.sound?.connect(null); this.hud.broken = this.guard.fatal?.message ?? 'error'; cancelAnimationFrame(this.raf); }
  dispose() { this.sound?.connect(null); this.gone = true; cancelAnimationFrame(this.raf); this.observer.disconnect(); this.finale.stop(); this.farewell.stop(); this.winters.stop(); this.tools.dispose(); this.quick.dispose(); this.input.dispose(); this.world.dispose(); }
}
