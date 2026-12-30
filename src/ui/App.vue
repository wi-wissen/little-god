<script>
import { defineAsyncComponent, markRaw, nextTick } from 'vue';
import { actionOf } from '../game/keymap.js';
import { AGAIN, ANEW, AUTO, Saves, prepare } from '../game/saves.js';
import { storeSlow, storedTier, TIERS } from '../render/quality.js';
import { BRAND } from '../brand.js';
import { serverOf } from '../net/address.js';
import { loadMachine } from '../sim/scripting/machine.js';
import Icon from './art/Icon.vue';
import Rising from './art/Rising.vue';
import SaveSlots from './menu/SaveSlots.vue';
import SettingsPanel from './menu/SettingsPanel.vue';
import StartMenu from './menu/StartMenu.vue';
import { flyBeside, freeMiddle, hides, seenAt } from './clear.js';
import { codeOf, linkTo, tokens } from './net/address.js';
import { createQuiet } from './quiet.js';
import { applyCalm, setDev, setQuality, settings } from './settings.js';
import { Reach } from './reach.js';
import { clock } from './side.js';
import { noteInput } from './words.js';
import TipBubble from './TipBubble.vue';

const CARDS = { wonder: 'WorldTreeCard', person: 'PersonCard', building: 'BuildingCard', town: 'TownCard', creature: 'CreatureCard', group: 'GroupCard', platoon: 'PlatoonCard' };
const SPEEDS = { speed1: 1, speed2: 2, speed3: 4 };
/** Keys that open and close something */
const MENUS = ['build', 'miracles', 'quests', 'tribute', 'beast'];
/** Land of the free play */
const FREE = 'skirmish';
/** Time for the browser to show the loading text before the land is built */
const BREATH_MS = 40;
/** So often it is looked whether somebody still does something */
const WATCH_MS = 500;
const INPUTS = ['pointerdown', 'pointermove', 'wheel', 'keydown'];
const SAVE_EVERY_MS = 60_000;
/** Ticks a new story must have run before it replaces the automatic save */
const KEEP_FROM = 300;

/** Everything that needs the simulation or 3D is a second download, so that the menu stands at once. It is fetched while the menu is read; "Play" waits for it. */
let G = /** @type {typeof import('./play.js')|null} */ (null), coming = null;
const game = () => (coming ??= Promise.all([import('./play.js'), prepare(), loadMachine()]).then(([m]) => (G = m)).catch((e) => { coming = null; throw e; }));
const LATER = ['WorldTreeCard', 'BuildingCard', 'GroupCard', 'CreatureCard', 'PlatoonCard', 'PersonCard', 'TownCard', 'BuildMenu', 'Charge', 'CreatureButton', 'DayDial', 'DevView', 'Dialogue', 'Duel', 'Feed', 'HandBar', 'LandTitle', 'MiracleBar', 'Notes', 'Places', 'Offer', 'Quests', 'Scene', 'Shop', 'SignPad', 'Troops', 'ToolBar', 'TopStrip', 'TownSigns', 'Ending', 'EndScreen', 'PauseMenu', 'Wonders'];
/** The fade of styles/quiet.css; from this share on something counts as seen */
const FADE_MS = 1400, SEEN = 0.25;
const isSeen = (el) => { let o = 1; for (let n = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o >= SEEN; };
const POINTS = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'], LOW = globalThis.matchMedia?.('(max-height: 480px)') ?? { matches: false };
/** The menu and its picture come first */
const FETCH_MS = 1200;

/** The page is loaded once more and the game goes on where it was */
const ANEW_KEY = `${BRAND.storage}.anew`;
const anew = { ask() { try { sessionStorage.setItem(ANEW_KEY, '1'); return true; } catch { return false; } }, asked() { try { const is = sessionStorage.getItem(ANEW_KEY) === '1'; sessionStorage.removeItem(ANEW_KEY); return is; } catch { return false; } } };

export default {
  name: 'App',
  components: { Icon, Rising, SaveSlots, SettingsPanel, StartMenu, TipBubble, ...Object.fromEntries(LATER.map((n) => [n, defineAsyncComponent(() => game().then((g) => g.parts[n]))])) },
  data: () => ({ settings, engine: null, hud: null, /** The game was stopped by the button for the settings and goes on after them */ halted: false, /** The offer of a simpler picture was declined */ patient: false, error: '', loading: false, round: 0, settingsOpen: false, pulling: false, frozen: null, offer: '', shop: false, looking: false, saves: [], journey: {}, slots: '', slotNote: '', duelShut: false, /** Nobody does anything: only the world is seen (quiet.js); telling: news come through */ quiet: false, telling: false,
    /** Playing together (net/index.js, loaded when needed): its components, what Table shows, whether the running game is one, its menu ('', 'menu', 'leave') */
    together: !!serverOf(), parts: null, net: null, shared: false, netMenu: '', rejoin: false, notice: '', /** Somebody would speak, but the player is reaching for the wish */ waits: false, /** The interface has faded out completely */ gone: false }),
  computed: {
    /** Land after this one, once it is won. Free play leads nowhere, its win must not touch the story. */
    onward() { const { land, result } = this.hud ?? {}; return result === 'won' && G?.LAND_ORDER.includes(land) ? G.LAND_ORDER[G.LAND_ORDER.indexOf(land) + 1] ?? '' : ''; },
    /** While something is pulled out of a card, the card stays although nothing is selected any more. */
    card() { return this.pulling ? this.frozen : this.hud?.picked; },
    /** The last picture comes when its lines begin */
    closing() { const { ending, dialog: d } = this.hud ?? {}; return !!ending && !this.shared && (!d || d.scene === 'end' || d.scene === 'after'); },
    /** Beginning or end of a land: the interface steps back */
    /** false: a game that leaves nothing behind (a world tried out in the editor, or one played together): no saves, no place on the journey */
    /** Can the running game be shown with another level of graphics at once? Not a shared one, and not a world that only the editor knows */
    canAnew() { return !!this.hud && !this.shared && !this.hud.land.startsWith('own_') && !this.hud.over && !this.hud.ending; },
    kept() { return !!this.hud && !this.shared && !this.hud.land.startsWith('own_'); },
    scene() { const { hud } = this; return hud?.dialog?.scene && !this.closing ? hud.dialog : null; },
    fighting() { return !!this.hud?.duel && !this.duelShut; },
    cardType() { return this.card ? CARDS[this.card.kind] : ''; },
    hintPlace() { const { x, y } = this.hud.hint; return { left: `clamp(110px, ${x * 100}%, calc(100% - 110px))`, top: `clamp(60px, calc(${y * 100}% - 26px), calc(100% - 20px))` }; },
  },
  // a card needs the room of the menus
  watch: { 'hud.dialog.id'(id, old) { this.waits = !!id && (this.waits || !old) && this.reaching(); }, 'hud.picked.id'(id) { if (id && id === this.hud.creature?.id) this.$nextTick(() => this.beside()); }, 'hud.day.phase'(v) { clock(v ?? null); }, 'hud.result'(r) { if (r === 'won' && this.kept && this.engine.sim.options.story) this.mark(); }, 'hud.selected'(id) { if (id) this.hud.menu = ''; }, 'hud.duel'(d) { if (!d) this.duelShut = false; },
    // Nobody stops a shared world alone; when it is over without us, the lobby says why
    'hud.paused'(on) { if (on && this.shared) this.hud.paused = false; }, 'net.state.phase'(p) { if (p === 'over' && this.shared) this.shut(); } },
  mounted() {
    applyCalm();
    window.addEventListener('keydown', this.key);
    for (const type of ['pointerdown', 'pointermove']) window.addEventListener(type, noteInput, { capture: true, passive: true });
    for (const type of POINTS) window.addEventListener(type, this.near, { capture: true, passive: true });
    for (const type of INPUTS) window.addEventListener(type, this.wake, { capture: true, passive: true });
    for (const type of ['pointerup', 'click']) window.addEventListener(type, this.swallow, true);
    this.watching = setInterval(this.watchOver, WATCH_MS);
    const q = new URLSearchParams(location.search);
    if (this.together) this.rejoin = !!tokens().last;
    if (anew.asked()) { this.goOn(); } else if (q.has('room') && !this.together) this.notice = 'menu.together.none';
    if (this.loading) { /* the game from before goes on */ } else if (q.has('room') && this.together) { const code = codeOf(q.get('room')); if (code) this.join(code); else this.notice = 'net.err.room'; } else if (q.has('land')) game().then((g) => g.LANDS[q.get('land')] && this.start({ land: q.get('land'), seed: Number(q.get('seed')) || 1, options: q.get('story') === '1' ? { story: 1 } : {} })).catch((e) => { console.error(e); this.error = this.$t('menu.offline'); });
    document.addEventListener('visibilitychange', this.hidden);
    window.addEventListener('pagehide', this.leave);
    this.timer = setInterval(() => { if (this.hud && !this.hud.paused) this.keep(); }, SAVE_EVERY_MS);
    if (!this.loading) this.soon = setTimeout(() => (globalThis.requestIdleCallback ?? setTimeout)(() => game().then((g) => { if (!this.engine && !this.loading) g.foresee(g.pickQuality().tier); }).catch(() => { /* asked again with "Play" */ })), FETCH_MS);
    this.store.list().then((l) => { this.saves = l; });
    this.store.journey().then((j) => { this.journey = j; });
  },
  updated() { this.shield(); },
  created() { this.reach = new Reach(); this.still = createQuiet(performance.now()); this.store = new Saves(undefined, async () => { this.journey = await this.store.journey(); await this.relist(); }); this.queued = 0; },
  beforeUnmount() { window.removeEventListener('keydown', this.key); for (const type of ['pointerdown', 'pointermove']) window.removeEventListener(type, noteInput, true); for (const type of POINTS) window.removeEventListener(type, this.near, true); for (const type of INPUTS) window.removeEventListener(type, this.wake, true); for (const type of ['pointerup', 'click']) window.removeEventListener(type, this.swallow, true); clearInterval(this.watching); document.removeEventListener('visibilitychange', this.hidden); window.removeEventListener('pagehide', this.leave); clearInterval(this.timer); clearTimeout(this.soon); this.table?.leave(); this.engine?.dispose(); },
  methods: {
    /** Does anything need the interface? What the parts open themselves is told by aria-expanded. */
    needed() {
      const { hud } = this, root = document.querySelector('.ui'), held = document.activeElement;
      return !!(!hud || this.loading || this.looking || this.card || this.scene || this.offer || this.shop || this.slots || this.settingsOpen || this.netMenu || this.fighting || this.pulling
        || hud.paused || hud.menu || hud.tool || hud.over || hud.ending || hud.god.miracle || hud.god.holds || hud.god.load.res || hud.hint || hud.glint || (this.shared && this.net?.state?.hold)
        || root?.querySelector('[aria-expanded="true"], dialog[open]') || (this.tabbed && root?.contains(held) && held.matches(':focus-visible')));
    },
    /** Under a scene and the ending nothing can be reached, by keys and readers neither; real windows (Modal) see to that themselves */
    shield() {
      const root = document.querySelector('.ui'), under = !!(this.scene || this.closing || this.hud?.leaving);
      for (const el of root?.children ?? []) { const off = under && !el.matches('.scene, .ending, dialog'); if (el.inert !== off) el.inert = off; }
    },
    near(e) { if (LOW.matches) { const box = document.querySelector('.wish')?.getBoundingClientRect(); this.reach.see(e, box?.width ? box : null, performance.now()); } },
    /** On low screens whoever speaks takes the place of the building wish: not from under the finger */
    reaching() { return LOW.matches && !this.hud?.dialog?.scene && this.reach.busy(performance.now()); },
    watchOver() {
      const { hud } = this; if (this.waits && !this.reaching()) this.waits = false;
      const news = hud?.messages.at(-1);
      const { quiet, telling } = this.still.look(performance.now(), { on: settings.quiet, hold: this.needed(), what: hud ? `${hud.dialog?.id ?? hud.dialog?.text ?? ''}|${news?.id ?? ''}` : '' });
      if (!quiet) this.since = Infinity; else if (!this.quiet) this.since = performance.now();
      this.quiet = quiet; this.telling = telling; this.gone = quiet && performance.now() - this.since >= FADE_MS;
    },
    /** Every input brings the interface back at once. A finger on something that was not to be seen presses nothing. */
    wake(e) {
      const { pointerType: how, type } = e;
      const { at } = this; if (type.startsWith('pointer')) this.at = [e.clientX, e.clientY];
      if (type === 'pointermove' && how === 'mouse' && at?.[0] === e.clientX && at[1] === e.clientY) return; // the page has moved, not the hand
      // Going through the buttons with Tab; the browser marks a button that was clicked as well as soon as any key moves the view
      if (type === 'pointerdown') this.asleep = this.tabbed = false; else if (e.key === 'Tab') this.tabbed = true;
      if (!this.still.input(performance.now())) return;
      this.quiet = this.gone = false;
      // … but what is still to be seen, half faded or because somebody speaks, does what it always does
      if (type === 'pointerdown' && e.target.closest?.('.ui') && !isSeen(e.target)) { this.asleep = true; e.stopImmediatePropagation(); }
    },
    swallow(e) { if (!this.asleep) return; e.stopImmediatePropagation(); if (e.type === 'click') { e.preventDefault(); this.asleep = false; } },
    /** Show the loading text, then do the heavy work. */
    async busy(work) {
      if (this.loading) return;
      this.loading = true; this.error = '';
      await nextTick();
      await new Promise((done) => setTimeout(done, BREATH_MS));
      try { await game(); await work(); } catch (e) { console.error(e); this.leaveTable(); if (this.engine) this.shut(); this.error = this.$t(G ? 'menu.noWebgl' : 'menu.offline'); }
      this.loading = false;
    },
    /** @param {any} opts of the Engine */
    start(opts) { return this.busy(() => this.enter(opts)); },
    async enter(opts) {
      // What a menu hands over may be a live object of Vue. The world keeps its options, and such an object cannot be saved
      if (opts.options) opts = { ...opts, options: JSON.parse(JSON.stringify(opts.options)) };
      const sim = opts.sim ?? new G.Sim(opts);
      await G.prepareLand(sim, G.pickQuality(), { god: opts.god });
      if (opts.net && this.table?.session !== opts.net) return; // left meanwhile
      this.shared = !!opts.net;
      if (this.engine) this.engine.load(sim, opts.extra, opts.god, opts.net);
      else {
        const engine = markRaw(new G.Engine(this.$refs.canvas, { ...opts, sim, wait: true }));
        this.engine = engine;
        this.hud = engine.hud;
        applyCalm(engine);
        await engine.ready;
        if (this.engine !== engine) return;
        window.game = engine; // for tests and the console
      }
      this.reset();
    },
    reset() { this.pulling = this.settingsOpen = this.halted = false; this.frozen = null; this.offer = this.slots = this.netMenu = ''; this.shop = this.looking = false; },
    story(land, options, seed = 1) { return this.start({ land, seed, options: { story: 1, ...options } }); },
    play({ free, ...who }) { return free ? this.start({ land: FREE, seed: free.seed, options: { ...free, ...who } }) : this.story('beach', who); },
    /** The next land takes along what the god has and the creature. */
    async nextLand(company = {}) { const { sim, god } = this.engine; await this.story(this.onward, { from: G.takeCompany(sim, G.carryOver(sim, god), company, god), ...(sim.options.replay ? { replay: 1 } : {}) }, sim.seed); this.keep(true); },
    /** Asked once when the land is won: who could come along */
    companyOffer() { return G.companyOf(this.engine.sim, this.engine.god); },
    /** A land that was won, begun once more as it was. It has its own automatic place, the story stays where it is. */
    replay(land) { const { seed, options } = this.journey[land]; return this.start({ land, seed, options: { ...JSON.parse(JSON.stringify(options)), replay: 1 } }); },
    async mark() { const { sim, god } = this.engine; this.journey = await this.store.mark(sim, G.wayWon(sim, god)); },
    again() { const { sim } = this.engine; return this.start({ land: sim.land, seed: sim.seed, options: JSON.parse(JSON.stringify(sim.options)) }); },
    /** Back to the start menu; the next game gets a fresh canvas. */
    async quit(save = true) {
      if (save) await this.keep();
      if (!this.engine) return;
      if (this.shared) this.leaveTable();
      this.shut();
      this.saves = await this.store.list();
    },
    shut() {
      this.engine.dispose();
      this.engine = this.hud = window.game = null;
      this.shared = false;
      this.reset();
      this.round++;
    },

    // ---------- playing together ----------

    /** Nothing of it is loaded before somebody wants it. */
    async withTable(work) {
      this.error = this.notice = '';
      try {
        if (!this.table) {
          // The game too: in the lobby nobody waits for it, and the world of the others can be read at once
          const [parts] = await Promise.all([import('./net/index.js'), game()]), table = this.table = new parts.Table({ server: serverOf() });
          table.onworld = this.world;
          table.onroom = (room) => history.replaceState(null, '', linkTo(room));
          this.parts = markRaw(parts); this.net = table.view;
        }
        work(this.table);
      } catch (e) { console.error(e); this.error = this.$t('net.err.load'); }
    },
    host() { return this.withTable((t) => t.open()); },
    join(code) { return this.withTable((t) => t.join(code)); },
    back() { return this.join(tokens().last); },
    /** A world to play in: at the start, after coming back, or because the own one was wrong. */
    world(sim) {
      const { table } = this, { session } = table;
      if (this.shared) { this.engine.load(sim, this.engine.extra()); return; }
      this.busy(() => {
        if (table.session !== session) return;
        return this.enter({ sim: session.sim, net: session, god: session.state.god });
      });
    },
    leaveTable() {
      const { table } = this;
      if (!table) return;
      const over = !!this.hud?.result;
      table.leave();
      if (over) table.forget();
      this.rejoin = !!table.view.last;
      history.replaceState(null, '', linkTo(''));
    },
    /** The entry of the menu one came from has the focus again */
    async leaveLobby() { this.leaveTable(); await nextTick(); /** @type {HTMLElement|null} */ (document.querySelector('.title [data-test="together"]'))?.focus(); },
    onceMore() { this.table.again(this.shut); },
    /** Seen here and, where the engine can, over the own hand */
    greet(key) { this.table.greet(key); this.engine.greeted(this.engine.god, key); },
    speed(x) { this.table.session.speed(x); },
    pause(on) { this.table.session.pause(on); },

    // ---------- saving ----------

    /** Automatic: story and free play, and nothing that is lost, broken or just begun (a slip on "Play" must not cost the old game). */
    async keep(fresh = false) {
      const { engine, hud } = this;
      if (!engine || !this.kept || !(engine.sim.options.story || engine.sim.land === FREE) || hud.broken || (!fresh && engine.sim.tick < KEEP_FROM) || G.resultOf(engine.sim, engine.god) === 'lost') return;
      await this.store.write(engine.sim.options.replay ? AGAIN : AUTO, engine.sim, engine.extra(), engine.god);
    },
    leave() { this.keep(); },
    /** Hidden phones may be closed without another word. */
    hidden() { if (document.visibilityState === 'hidden') this.keep(); },
    async relist() { this.saves = await this.store.list(); },
    async openSlots(mode) { await this.relist(); this.slotNote = ''; this.slots = mode; },
    async pickSlot(slot) {
      if (this.slots === 'load') { this.slots = ''; this.load(slot); return; }
      const { engine } = this, ok = await this.store.write(slot, engine.sim, engine.extra(), engine.god);
      if (ok) this.store.persist();
      await this.relist();
      this.slotNote = this.$t(ok ? 'menu.saved' : 'menu.saveFailed');
    },
    load(slot) {
      return this.busy(async () => {
        const game = await this.store.read(slot);
        // What loads may still be no world one can see: back to the menu, and without 3D the usual message
        if (game) { try { await this.enter(game); return; } catch (e) { if (!this.engine && !document.createElement('canvas').getContext('webgl2')) throw e; console.error(e); if (this.engine) await this.quit(false); else this.round++; } }
        if (this.engine) { this.saves = await this.store.list(); this.slotNote = this.$t('menu.loadFailed'); this.slots = 'load'; } else { this.saves = (await this.store.list()).map((s) => (s.slot === slot ? { ...s, broken: true } : s)); this.error = this.$t('menu.loadFailed'); }
      });
    },

    // ---------- windows ----------

    stay() { this.hud.over = this.hud.ending = ''; this.hud.paused = false; },
    /** The paused world without the menu. What the hand tries meanwhile is forgotten. */
    look() { this.queued = this.engine.sim.queue.length; this.looking = true; },
    unlook() { this.engine.sim.queue.length = Math.min(this.queued, this.engine.sim.queue.length); this.looking = false; },
    show({ x, z }) { this.engine.rig.lookAt(x, z, { dist: Math.min(this.engine.rig.dist, 60) }); },
    /** The settings from the button beside the pause: the game waits meanwhile. */
    openSettings() { if (!this.shared && !this.hud.paused) this.hud.paused = this.halted = true; this.settingsOpen = true; },
    closeSettings() { this.settingsOpen = false; if (this.halted) this.hud.paused = this.halted = false; },
    /** Pictures and shaders belong to the page, so another level of graphics needs a new one; the game goes on where it was. */
    async loadAnew() {
      const { engine } = this;
      if (!engine || !this.canAnew || !(await this.store.write(ANEW, engine.sim, engine.extra(), engine.god)) || !anew.ask()) { this.settingsOpen = false; G.hint(engine, 'menu.quality.failed'); return; }
      location.reload();
    },
    goOn() { return this.busy(async () => { const game = await this.store.read(ANEW); if (!game) { this.error = this.$t('menu.loadFailed'); return; } await this.enter(game); await this.store.remove(ANEW); }); },
    /** Who has chosen a level gets the next lower one, otherwise the automatic one remembers. */
    simpler() { const own = storedTier(); if (own) setQuality(TIERS[Math.max(0, TIERS.indexOf(own) - 1)]); else storeSlow(); return this.loadAnew(); },
    openGroup() { const { hud, engine } = this, { id } = hud.groups[0], g = engine.sim.get(id); if (!g) return; hud.selected = id; this.show({ x: g.x / 1000, z: g.z / 1000 }); },
    key(e) {
      const { hud, engine } = this;
      if (e.code === 'Escape' && hud?.menu) { hud.menu = ''; return; }
      if (!hud || this.scene || hud.over || hud.ending || this.looking || this.loading || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '') || (e.target?.tagName === 'BUTTON' && e.code === 'Space')) return;
      // like the button on the card, before the same key stops the game
      if (e.code === 'Escape' && hud.dialog?.talk && hud.dialog.more && !hud.paused && !document.querySelector('dialog[open]')) { e.preventDefault(); this.skip(); return; }
      const what = actionOf(e);
      if (e.code === 'F3') { e.preventDefault(); if (!e.repeat) setDev(!settings.dev); return; }
      if (MENUS.includes(what)) { if (!e.repeat && !document.querySelector('dialog[open]')) this.menu(what); return; }
      if (this.shared) { this.sharedKey(e, what); return; }
      if (what === 'pause') { e.preventDefault(); hud.paused = !hud.paused; } else if (SPEEDS[what]) engine.speed = hud.speed = SPEEDS[what];
    },
    /** What the buttons do, by key. Whatever the hand was about to do is put away first. */
    menu(what) {
      const { hud, engine } = this, { build, miracles, quests } = this.$refs;
      if (what === 'quests') { if (quests) quests.toggle(); else G.hint(engine, 'ui.quests.none'); return; }
      if (what === 'tribute') { if (hud.god.canUnlock) this.shop = true; return; }
      if (what === 'beast' && !hud.creature) { G.hint(engine, 'ui.way.noCreature'); return; }
      if (hud.duel) this.duelShut = true;
      if (hud.tool) engine.tools.stop();
      engine.tools.putBack();
      if (what === 'build') build?.toggle(); else if (what === 'miracles') miracles?.toggle(); else if (hud.selected === hud.creature.id) hud.selected = 0; else this.openCreature();
    },
    /** Pause for everybody or its end; with none left the menu says so. */
    sharedKey(e, what) {
      if (this.netMenu || this.settingsOpen) return;
      const { engine } = this, { hold, seat, pauses } = this.net.state;
      if (what === 'pause') {
        e.preventDefault();
        if (hold?.why === 'pause') { if (hold.seat === seat || performance.now() >= hold.free) engine.pause(false); } else if (pauses) engine.pause(true); else this.netMenu = 'menu';
      } else if (SPEEDS[what]) engine.speed = SPEEDS[what];
    },
    pull(on) { if (on) this.frozen = this.hud.picked ? JSON.parse(JSON.stringify(this.hud.picked)) : null; this.pulling = on; },
    /** The view goes there as soon as its card is seen (beside) */
    openCreature() {
      this.beast = true; this.hud.selected = this.hud.creature.id;
    },
    /** The own creature is seen in the middle of what its card leaves free: after its portrait was pressed, or when the card covers it. */
    beside(tries = 60) {
      const { engine, hud, beast } = this, id = hud?.creature?.id, at = id && engine.world.pos(id, 1), card = document.querySelector('.ui .card')?.getBoundingClientRect();
      // the first card of its kind is still on its way (LATER)
      if (at && !card?.width && hud.picked?.id === id && tries) { requestAnimationFrame(() => this.beside(tries - 1)); return; }
      this.beast = false;
      if (!at || !card?.width || hud.picked?.id !== id) return;
      if (!beast && !hides(card, seenAt(engine, at), 0)) { G?.lookUp(engine); return; }
      const { width: w, height: h } = engine.canvas.getBoundingClientRect(), top = document.querySelector('.strip')?.getBoundingClientRect().bottom ?? 0, m = freeMiddle({ w, h }, card, top), high = hud.creature.height / 10;
      flyBeside(engine.rig, { x: at.x, y: at.y + high / 2, z: at.z }, (m.x / w) * 2 - 1, 1 - (m.y / h) * 2, Math.min(engine.rig.dist, 24 + hud.creature.height * 0.35));
      G?.lookUp(engine);
    },
    close() { this.hud.selected = 0; },
    closeDev() { setDev(false); },
    nextLine() { G.nextLine(this.engine); },
    skip() { G.skipScene(this.engine); },
    skipSteps() { G.skipSteps(this.engine); },
  },
};
</script>

<template>
  <canvas :key="round" ref="canvas" class="world" />
  <Transition name="title"><StartMenu v-if="!engine" :error="error" :loading="loading" :saves="saves" :journey="journey" :store="store" :together="together" :rejoin="rejoin" :notice="notice" @again="replay" @play="play" @load="load" @changed="relist" @host="host" @join="join" @rejoin="back">
    <component :is="parts.Lobby" v-if="net?.state" :table="table" :view="net" @leave="leaveLobby" @retry="table.retry()" />
  </StartMenu></Transition>
  <div v-if="engine" v-show="!looking" class="ui" :class="{ quiet, gone, telling, 'has-card': card && (!hud.tool || pulling), 'has-tool': hud.tool || hud.god.miracle, 'has-troops': hud.troops.length, 'has-menu': hud.menu, shared, 'has-duel': fighting, 'in-scene': scene || closing || hud.leaving }">
    <div class="corner-left">
      <TopStrip :hud="hud" @shop="shop = true" />
      <div class="book-row">
        <Quests v-if="hud.quests.length || hud.aims.length || hud.rivals.length" :own="hud.land.startsWith('own_') && !engine.sim.def.table?.length" ref="quests" :quests="hud.quests" :asked="hud.asked" :aims="hud.aims" :trifles="hud.trifles" :rivals="hud.rivals" :advice="hud.advice" @moved="$refs.feed?.fit()" @skip="skipSteps" @go="show" />
        <Places :engine="engine" :hud="hud" />
        <component :is="parts.Gods" v-if="shared && net.state" :engine="engine" :state="net.state" />
      </div>
      <component :is="parts.NetNotes" v-if="shared && net.state" :view="net" @speed="speed" @pause="pause" @accept="onceMore" />
      <button v-if="hud.groups.length" class="panel waiting" data-test="groups" @click="openGroup"><Icon name="flag" />{{ $t('ui.flag', { n: hud.groups.reduce((s, g) => s + g.count, 0) }) }}</button>
      <div v-if="hud.slow && !patient && canAnew && !scene" class="panel waiting slow" role="status" data-test="slow"><span>{{ $t('menu.slow') }}</span><button class="bronze" data-test="slow-yes" @click="simpler">{{ $t('menu.slow.yes') }}</button><button data-test="slow-no" @click="patient = true">{{ $t('menu.slow.no') }}</button></div>
      <Dialogue v-if="hud.dialog && !scene && !waits" :line="hud.dialog" :land="hud.land" :engine="engine" @next="nextLine" @skip="skip" @moved="$refs.feed?.fit()" />
      <Feed ref="feed" :messages="hud.messages" :beside="`${!scene && !waits && hud.dialog?.id} ${hud.groups.length > 0} ${hud.troops.length > 0} ${hud.creature?.thought}`" @go="show" />
    </div>
    <div class="corner-right">
      <DayDial :engine="engine" :hud="hud" />
      <button v-if="shared" class="square panel" data-test="pause" aria-haspopup="dialog" :aria-label="$t('hud.menu')" @click="netMenu = 'menu'"><Icon name="pause" /></button>
      <button v-else class="square panel" data-test="pause" :aria-pressed="hud.paused" :aria-label="$t(hud.paused ? 'hud.resume' : 'hud.pause')" @click="hud.paused = !hud.paused"><Icon :name="hud.paused ? 'play' : 'pause'" /></button>
    </div>
    <button class="square panel gear" data-test="settings-open" aria-haspopup="dialog" :aria-label="$t('menu.settings')" @click="openSettings"><Icon name="gear" /></button>
    <component :is="cardType" v-if="card && (!hud.tool || pulling)" :key="card.id" :class="{ ghostly: pulling }" :engine="engine" :info="card" @close="close" @pulling="pull" @offer="offer = $event" />
    <CreatureButton v-if="hud.creature && !hud.tool && !hud.god.miracle && card?.kind !== 'creature'" :creature="hud.creature" @open="openCreature" />
    <component :is="parts.GreetRing" v-if="shared && !scene" @greet="greet" />
    <LandTitle v-if="!shared && !loading" :engine="engine" :land="hud.land" />
    <Notes v-if="!scene && !hud.menu" :engine="engine" :hud="hud" />
    <Troops v-if="hud.troops.length && !hud.tool && !hud.god.miracle" :engine="engine" :hud="hud" @go="show" />
    <Duel v-if="fighting" :engine="engine" :duel="hud.duel" @close="duelShut = true" />
    <button v-else-if="hud.duel" class="panel duel-open" data-test="duel-open" @click="duelShut = false"><Icon name="fight" />{{ $t('ui.duel') }}</button>
    <HandBar v-if="(hud.god.several || hud.god.ghost || hud.god.holds || hud.god.load.res) && !hud.tool && !hud.god.miracle && !hud.menu" :engine="engine" :hud="hud" />
    <!-- one axis over "build": the miracles, the great ones, the towns -->
    <div class="powers-column">
      <MiracleBar ref="miracles" :engine="engine" :hud="hud" @offer="offer = $event" />
      <Wonders v-if="hud.wonders.length && !hud.tool && !hud.god.miracle && !hud.menu" :engine="engine" :wonders="hud.wonders" />
      <TownSigns :engine="engine" :hud="hud" @go="show" />
    </div>
    <BuildMenu ref="build" :engine="engine" :hud="hud" @pulling="pull" @offer="offer = $event" />
    <Charge v-if="hud.god.miracle && !hud.tool" :engine="engine" :miracle="hud.god.miracle" />
    <SignPad v-if="hud.tool === 'sign'" :engine="engine" />
    <ToolBar v-if="hud.toolInfo && !pulling" :engine="engine" :info="hud.toolInfo" />
    <Transition name="fade"><p v-if="hud.hint" :key="hud.hint.id" class="hint" role="status" data-test="hint" :style="hintPlace">{{ $t(hud.hint.key) }}</p></Transition>
    <Shop v-if="shop" :engine="engine" :hud="hud" @close="shop = false" @offer="offer = $event" />
    <Offer v-if="offer" :key="offer" :engine="engine" :item="offer" :tribute="hud.god.tribute" :town="hud.town" @close="offer = ''" />
    <Scene v-if="scene" :line="scene" :land="hud.land" @next="nextLine" @skip="skip" />
    <div v-if="hud.leaving" class="scene" data-test="leaving" @click="engine.farewell.stop()"></div>
    <Ending v-if="closing" :way="hud.ending" :line="hud.dialog" :ready="hud.staged" @next="nextLine" @skip="skip" @stay="stay" @quit="quit()" />
    <EndScreen v-if="hud.over && !shared && !hud.ending && !hud.dialog?.scene && !hud.leaving && !loading" :hud="hud" :offer="onward ? companyOffer() : null" :next="onward" :journey="journey" @stay="stay" @again="again" @next="nextLand" @quit="quit()" />
    <template v-if="shared && net.state">
      <component :is="parts.NetEnd" v-if="hud.over && !scene && !settingsOpen && !netMenu" :engine="engine" :hud="hud" :view="net" @stay="stay" @again="onceMore" @quit="quit()" />
      <component :is="parts.NetMenu" v-if="netMenu && !settingsOpen" :state="net.state" @close="netMenu = ''" @pause="pause" @settings="settingsOpen = true" @quit="quit()" />
    </template>
    <PauseMenu v-if="hud.paused && !shared && !settingsOpen && !hud.over && !hud.ending && !slots && !looking && !loading" :next="onward" :saves="kept" @resume="hud.paused = false" @settings="settingsOpen = true" @save="openSlots('save')" @load="openSlots('load')" @look="look" @next="nextLand" @quit="quit()" />
    <SaveSlots v-if="slots" :mode="slots" :saves="saves" :note="slotNote" :store="store" @close="slots = ''" @pick="pickSlot" @changed="relist" />
    <SettingsPanel v-if="settingsOpen" :engine="engine" :anew="canAnew" @close="closeSettings" @anew="loadAnew" />
  </div>
  <DevView v-if="engine && settings.dev && !loading" :engine="engine" @close="closeDev" />
  <button v-if="looking" class="square panel unlook" data-test="unlook" :aria-label="$t('menu.unlook')" @click="unlook"><Icon name="close" /></button>
  <p v-if="engine && loading" class="veil" role="status"><Rising />{{ $t('menu.loading') }}</p>
  <TipBubble />
  <p v-if="hud?.broken" class="broken" role="alert">{{ $t('ui.broken') }} {{ hud.broken }}</p>
</template>
