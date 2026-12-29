<script>
import { markRaw, nextTick } from 'vue';
import { EditorView } from '../../game/EditorView.js';
import { mayTry } from '../../sim/editor/check.js';
import { History } from '../../sim/editor/edit.js';
import { registerWorld } from '../../sim/editor/land.js';
import { EXAMPLES } from '../../sim/editor/examples.js';
import { startWorld } from '../../sim/editor/starts.js';
import { LINES } from '../../sim/data/lines.js';
import { DICTS } from '../../i18n/index.js';
import CheckList from './CheckList.vue';
import Glyph from './Glyph.vue';
import LandPanel from './LandPanel.vue';
import SharePanel from './SharePanel.vue';
import StartPanel from './StartPanel.vue';
import StoryPanel from './StoryPanel.vue';
import ThingPanel from './ThingPanel.vue';
import ToolPanel from './ToolPanel.vue';
import { PARTS } from './tools.js';
import { Worlds, desk, freshId, nameOf, teachNames } from './worlds.js';
import './editor.css';

/** Smaller windows show a friendly note instead (px) */
const ROOM = { width: 700, height: 500 };
const SAVE_MS = 1500, HINT_MS = 4000, BREATH_MS = 40;

/** World editor. Emits try with { land, seed } for a new game; the open world waits in `desk` until the player is back. */
export default {
  name: 'WorldEditor',
  components: { CheckList, Glyph, LandPanel, SharePanel, StartPanel, StoryPanel, ThingPanel, ToolPanel },
  emits: ['try'],
  data: () => ({ parts: PARTS, worlds: [], starting: !desk.open, open: false, busy: false, note: '', hint: '', broken: '', part: desk.open?.part ?? 'ground', tool: '', memory: desk.open?.memory ?? {}, world: null, selected: 0, problems: [], listing: false, canUndo: false, canRedo: false, small: false, round: 0, saved: false, sharing: false, picking: '', trial: null, look: { code: false } }),
  computed: { thing() { return this.selected ? this.world?.things.find((t) => t.id === this.selected) ?? null : null; }, aimless() { return !!this.world && !this.world.story.trim() && !this.world.things.some((t) => t.kind === 'town' && t.god > 0); }, errors() { return this.problems.filter((p) => p.level === 'error').length; } },
  watch: { part(p) { this.view?.showPlaces(p === 'story'); } },
  created() { this.store = new Worlds(); this.view = null; },
  async mounted() {
    window.addEventListener('keydown', this.key); window.addEventListener('resize', this.measure); window.addEventListener('pagehide', this.save); document.addEventListener('visibilitychange', this.hidden);
    this.measure();
    if (desk.open && !this.small) await this.work(() => this.build());
    this.worlds = await this.store.list();
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.key); window.removeEventListener('resize', this.measure); window.removeEventListener('pagehide', this.save); document.removeEventListener('visibilitychange', this.hidden);
    clearTimeout(this.saver); clearTimeout(this.hinter);
    this.save(); this.leave();
  },
  methods: {
    measure() { this.small = window.innerWidth < ROOM.width || window.innerHeight < ROOM.height; if (!this.small && desk.open && !this.view && !this.busy && this.world === null) this.work(() => this.build()); },
    hidden() { if (document.visibilityState === 'hidden') this.save(); },
    /** Show the waiting text, then do the heavy work. */
    async work(todo) {
      if (this.busy) return;
      this.busy = true; this.note = '';
      await nextTick(); await new Promise((done) => setTimeout(done, BREATH_MS));
      try { await todo(); } catch (e) { console.error(e); this.note = this.$t(e.name === 'WorldError' ? `editor.err.${e.code}` : 'menu.noWebgl'); this.leave(); desk.open = null; this.starting = true; }
      this.busy = false;
    },

    // ---------- worlds ----------

    begin(from, options) { return this.work(() => this.put(Object.hasOwn(EXAMPLES, from) ? EXAMPLES[from]({ name: this.$t(`${from}.name`), about: this.$t(`${from}.about`) }) : startWorld(from, { ...options, texts: { ...DICTS, who: LINES } }), freshId())); },
    /** A world somebody else has made */
    add(state) { return this.work(() => this.put(state, freshId())); },
    openWorld(id) { return this.work(async () => this.put(await this.store.read(id), id)); },
    async put(state, id) {
      await this.save(); this.leave();
      desk.open = { id, history: new History(state), view: null, part: 'ground', memory: this.memory };
      this.part = 'ground';
      this.round++;
      await nextTick();
      this.build();
      this.save(true);
    },
    async drop(id) { await this.store.remove(id); if (desk.open?.id === id) { this.leave(); desk.open = null; } this.worlds = await this.store.list(); },
    /** The picture of the open world */
    build() {
      const { history, view } = desk.open;
      this.trial = desk.open.trial ?? null;
      this.view = markRaw(new EditorView(this.$refs.canvas, history, { names: this.$refs.names, view, labelOf: (t) => nameOf(t.name), on: { change: this.changed, select: (n) => { this.selected = n; }, tool: () => { if (!this.view?.tool) this.tool = ''; }, problems: (l) => { this.problems = l; }, refused: (code) => this.say(`editor.refused.${code}`), broken: (e) => { this.broken = e?.message || '?'; } } }));
      window.editor = this.view; // for tests and the console
      this.starting = false; this.open = true;
      this.view.showPlaces(this.part === 'story');
      this.changed();
      // Back from a trial in which the story failed: to that line
      if (this.trial) this.visit({ part: 'story', params: { script: this.trial.error } });
    },
    leave() {
      if (!this.view) return;
      if (desk.open) desk.open.view = this.view.camera();
      this.view.dispose();
      this.view = null; window.editor = undefined;
      this.open = false; this.tool = ''; this.selected = 0; this.problems = []; this.listing = false; this.world = null; this.sharing = false; this.picking = '';
    },
    changed() {
      const { history } = desk.open;
      this.world = markRaw(history.world); this.canUndo = history.canUndo; this.canRedo = history.canRedo;
      this.saved = false;
      clearTimeout(this.saver);
      this.saver = setTimeout(this.save, SAVE_MS);
    },
    /** Written whenever something has changed since the last time */
    async save(fresh = false) {
      this.$refs.story?.flush();
      const o = desk.open, last = o?.history.back.at(-1) ?? null;
      if (!o) return;
      if (fresh !== true && o.last === last) { this.saved = !o.writing; return; }
      o.last = last; o.writing = (o.writing ?? 0) + 1;
      const written = await this.store.write(o.id, o.history);
      o.writing--;
      if (!written) { o.last = undefined; this.say('editor.notSaved'); } else if (o === desk.open && !o.writing && o.last === (o.history.back.at(-1) ?? null)) this.saved = true;
      this.worlds = await this.store.list();
    },

    // ---------- trying it out ----------

    go() {
      this.$refs.story?.flush();
      if (!mayTry(this.view.check())) { this.listing = true; this.say('editor.mustFix'); return; }
      const { world, grids } = desk.open.history;
      desk.open.part = this.part; desk.open.memory = this.memory;
      const land = registerWorld(world, grids);
      teachNames(world);
      this.$emit('try', { land, seed: world.seed, story: !!world.story.trim() });
    },

    // ---------- tools ----------

    take(choice) { this.tool = choice?.id ?? ''; this.view.setTool(choice?.tool ?? null); },
    turnTo(part) { this.part = part; if (this.tool) this.take(null); },
    /** Another text for the story, unless it is there already: the panel may ask twice, also while it goes away. */
    tell(story) { if (this.view && desk.open?.history.world.story !== story) this.view.setLand({ story }); },
    /** The panel steps aside until a town or place has been tapped. */
    pick(kind, answer) {
      const towns = kind !== 'place';
      this.picking = towns ? 'town' : 'place';
      this.view.pick((name) => { this.picking = ''; answer(name); }, (t) => (t.kind === 'town' ? (t.god === 0 ? 'town' : t.name) : t.kind === 'relic' ? `relic:${t.relic}` : t.kind === 'guest' ? `who:${t.name}` : t.kind === 'place' ? t.name : ''), towns);
    },
    noPick() { this.picking = ''; this.view.pick(null); },
    shareState(picture = true) { this.$refs.story?.flush(); return { state: desk.open.history, picture: picture ? this.view.picture() : null }; },
    visit(p) {
      this.view.setTool(null);
      if (p.part === 'story') { this.part = 'story'; if (p.params.script) this.$nextTick(() => this.$refs.story?.show(p.params.script.line)); return; }
      if (p.id) { this.view.fly(p.x, p.z); this.view.select(p.id); } if (p.code === 'noHome') this.part = 'things'; },
    say(key) { this.hint = this.$t(key); clearTimeout(this.hinter); this.hinter = setTimeout(() => { this.hint = ''; }, HINT_MS); },
    key(e) {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '');
      if (!this.view || this.starting || typing || e.defaultPrevented) return;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && ['z', 'y'].includes(e.key.toLowerCase())) { e.preventDefault(); if (e.key.toLowerCase() === 'y' || e.shiftKey) this.view.redo(); else this.view.undo(); }
      if (e.code === 'Backspace' && this.selected) { e.preventDefault(); this.view.remove(this.selected); }
    },
  },
};
</script>

<template>
  <canvas :key="round" ref="canvas" class="world" data-test="ed-canvas" />
  <div ref="names" class="ed-names" aria-hidden="true" />
  <div v-if="small" class="ed-start" data-test="ed-small"><div class="ed-sheet panel"><h1>{{ $t('editor.title') }}</h1><p>{{ $t('editor.small') }}</p><p class="note">{{ $t('editor.small.kept') }}</p><a class="ed-link bronze" :href="`./?lang=${$i18n.lang}`">{{ $t('editor.toGame') }}</a></div></div>
  <StartPanel v-else-if="starting && !busy" :worlds="worlds" :note="note" :back="open" @open="openWorld" @begin="begin" @remove="drop" @close="starting = false" @add="add" />
  <div v-else-if="open" class="ui ed-ui">
    <aside v-show="!picking" class="ed-side panel" :class="{ wide: part === 'story' }">
      <div class="ed-parts" role="tablist"><button v-for="p in parts" :key="p" role="tab" :aria-selected="part === p" :data-test="`ed-part-${p}`" @click="turnTo(p)">{{ $t(`editor.part.${p}`) }}</button></div>
      <div class="ed-body"><LandPanel v-if="part === 'land'" :world="world" @change="view.setLand($event)" /><StoryPanel v-else-if="part === 'story'" ref="story" :world="world" :look="look" :trial="trial" :pick="pick" @change="tell" @typing="saved = false" /><ToolPanel v-else :part="part" :active="tool" :memory="memory" @tool="take" /></div>
    </aside>
    <div class="ed-top" :data-saved="saved">
      <span class="ed-saved panel" :class="{ yes: saved }" :title="$t(saved ? 'editor.saved' : 'editor.saving')" data-test="ed-saved"><Glyph :name="saved ? 'ok' : 'wait'" /><span>{{ $t(saved ? 'editor.saved' : 'editor.saving') }}</span></span>
      <button class="square panel" data-test="ed-undo" :disabled="!canUndo" :aria-label="$t('editor.undo')" @click="view.undo()"><Glyph name="undo" /></button>
      <button class="square panel" data-test="ed-redo" :disabled="!canRedo" :aria-label="$t('editor.redo')" @click="view.redo()"><Glyph name="redo" /></button>
      <button class="panel ed-check" :class="{ bad: errors }" data-test="ed-check" :aria-expanded="listing" :aria-label="$t('editor.checks')" @click="listing = !listing"><Glyph :name="errors ? 'error' : problems.length ? 'warn' : 'ok'" /><b v-if="problems.length" class="num">{{ problems.length }}</b></button>
      <button class="square panel" data-test="ed-share-open" :aria-label="$t('share.title')" @click="sharing = true"><Glyph name="share" /></button>
      <button class="square panel" data-test="ed-worlds" :aria-label="$t('editor.worlds')" @click="starting = true"><Glyph name="worlds" /></button>
      <button class="bronze ed-try" data-test="ed-try" @click="go"><Glyph name="try" />{{ $t('editor.try') }}</button>
    </div>
    <div class="ed-right">
      <CheckList v-if="listing" :problems="problems" :aimless="aimless" @go="visit" @close="listing = false" />
      <ThingPanel v-if="thing" :thing="thing" @change="view.change(thing.id, $event)" @turn="view.turn(thing.id, $event)" @remove="view.remove(thing.id)" @close="view.select(0)" />
    </div>
    <div v-if="picking" class="ed-picking panel" role="status" data-test="ed-picking"><Glyph name="place" /><p>{{ $t(`story.pick.${picking}`) }}</p><button @click="noPick">{{ $t('story.pick.stop') }}</button></div>
    <Transition name="fade"><p v-if="hint" class="ed-hint" role="status" data-test="ed-hint">{{ hint }}</p></Transition>
  </div>
  <SharePanel v-if="sharing && open && !starting" :world="world" :take="shareState" @change="view.setLand($event)" @close="sharing = false" />
  <p v-if="busy" class="veil" role="status">{{ $t('editor.loading') }}</p>
  <p v-if="broken" class="broken" role="alert">{{ $t('ui.broken') }} {{ broken }}</p>
</template>
