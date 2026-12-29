<script>
import { SLOTS, strongestEnemy } from '../../game/quick.js';
import Icon from '../art/Icon.vue';
import { buildingName } from '../format.js';
import { vTip } from '../tip.js';

/** Quick ways for finger and mouse, the same as the keys in game/quick.js: centre, creature, towns, and nine places to remember. */
export default {
  name: 'Places',
  components: { Icon },
  directives: { tip: vTip },
  props: { engine: { type: Object, required: true }, hud: { type: Object, required: true } },
  /** setting: the next slot is written instead of visited */
  data: () => ({ open: false, setting: false }),
  mounted() { window.addEventListener('pointerdown', this.outside, true); window.addEventListener('keydown', this.key); },
  beforeUnmount() { window.removeEventListener('pointerdown', this.outside, true); window.removeEventListener('keydown', this.key); },
  computed: {
    /** Looked at anew with every report of the world, only while the panel is open */
    enemy() { const { sim, god } = this.engine; return this.open && this.hud.tick >= 0 && !!strongestEnemy(sim, god); },
    slots() {
      return Array.from({ length: SLOTS }, (_, i) => {
        const n = i + 1, m = this.hud.marks.find((o) => o.n === n), name = m ? this.nameOf(m) : '';
        return { n, name, label: m ? `${this.$t(this.setting ? 'ui.mark.again' : 'ui.mark.go', { n })}: ${name}` : this.$t('ui.mark.here', { n }) };
      });
    },
  },
  methods: {
    nameOf({ kind, type, name }) { return kind === 'building' ? buildingName(type) : kind === 'platoon' ? this.$t(`arm.${type}`) : name || this.$t(`ui.mark.${['creature', 'person', 'animal', 'group'].includes(kind) ? kind : 'place'}`); },
    toggle() { this.open = !this.open; this.setting = false; },
    tap({ n, name }, e) {
      const { quick } = this.engine;
      if (name && !this.setting) { quick.recall(n, e.timeStamp); return; }
      quick.mark(n);
      this.setting = false;
    },
    outside(e) { if (this.open && !this.$el.contains(e.target)) this.open = this.setting = false; },
    key(e) { if (e.code === 'Escape' && this.open) { this.toggle(); this.$refs.button.focus(); } },
  },
};
</script>

<template>
  <section class="places" :aria-label="$t('ui.ways')">
    <button ref="button" v-tip="open ? null : { title: $t('ui.ways'), text: $t('ui.ways.text') }" class="square panel places-open" data-test="ways" :aria-expanded="open" :aria-label="$t('ui.ways')" @click="toggle"><Icon name="target" /></button>
    <div v-if="open" class="places-panel panel" data-test="ways-panel">
      <div class="places-row">
        <button data-test="way-centre" @click="engine.quick.centre($event.timeStamp)"><Icon name="centre" />{{ $t('ui.way.centre') }}</button>
        <button v-if="hud.creature" data-test="way-creature" @click="engine.quick.creature($event.timeStamp)"><Icon name="paw" />{{ $t('ui.way.creature') }}</button>
      </div>
      <div v-if="enemy" class="places-row"><button data-test="way-enemy" @click="engine.quick.enemy($event.timeStamp)"><Icon name="fight" />{{ $t('ui.way.enemy') }}</button></div>
      <div v-if="hud.towns > 1" class="places-row towns">
        <button class="square" data-test="way-before" :aria-label="$t('ui.way.before')" @click="engine.quick.step(-1)"><Icon class="flip" name="right" /></button>
        <span>{{ $t('ui.way.towns', { n: hud.towns }) }}</span>
        <button class="square" data-test="way-next" :aria-label="$t('ui.way.next')" @click="engine.quick.step(1)"><Icon name="right" /></button>
      </div>
      <h2>{{ $t('ui.marks') }}</h2>
      <div class="slots-grid"><button v-for="s in slots" :key="s.n" :class="{ empty: !s.name, setting }" :data-test="`mark-${s.n}`" :aria-label="s.label" @click="tap(s, $event)"><b class="num">{{ s.n }}</b><span>{{ s.name || '+' }}</span></button></div>
      <button data-test="mark-set" :aria-pressed="setting" @click="setting = !setting">{{ $t('ui.mark.new') }}</button>
      <p class="note">{{ $t(setting ? 'ui.mark.choose' : 'ui.mark.text') }}</p>
    </div>
  </section>
</template>
