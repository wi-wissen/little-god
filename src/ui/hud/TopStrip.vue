<script>
import Icon from '../art/Icon.vue';
import { moodIcon } from '../art/icons.js';
import { full, short } from '../format.js';
import { vTip } from '../tip.js';

/** Characters of stores, people and mood that fit a phone of 390 px in the usual size */
const LONG = 18;
/** Characters and arrows of stores, people and mood that fit beside the time in the middle, by width of the picture: from here on closer together, then without the beds too */
const TIGHT = 17, TIGHTER = 23;
/** The powers must need less room for so long before the tasks take it (ms) */
const LESS_MS = 3000;
const PLATES = [['food', 'wood', 'ore'], ['people', 'mood'], ['mana', 'tribute']];

export default {
  name: 'TopStrip',
  components: { Icon },
  directives: { tip: vTip },
  props: { hud: { type: Object, required: true } },
  emits: ['shop'],
  computed: {
    chips() {
      const { town: t, god } = this.hud, T = this.$t, out = [];
      if (t) {
        for (const id of ['food', 'wood', 'ore']) {
          const trend = t.trend[id];
          out.push({ id, icon: id, text: short(t[id]), trend, bad: id === 'food' && t.hungry, tip: { title: T(`ui.${id}`), text: T('ui.stock', { n: full(t[id]), cap: full(t.cap) }), note: T(trend > 0 ? 'ui.trend.up' : trend < 0 ? 'ui.trend.down' : 'ui.trend.even') } });
        }
        out.push({ id: 'people', icon: 'people', text: `${t.people}/${t.beds}`, bad: t.homeless > 0, tip: { title: T('ui.people'), text: T('ui.people.text', { n: t.people, beds: t.beds }), note: t.homeless ? T('ui.homeless', { n: t.homeless }) : '' } });
        out.push({ id: 'mood', icon: moodIcon(t.mood), text: String(t.mood), bad: t.mood < 25, tip: { title: T('ui.mood'), text: T(`ui.${moodIcon(t.mood)}`), note: T('ui.mood.note') } });
      }
      out.push({ id: 'mana', icon: 'mana', text: short(god.mana), full: god.mana >= god.manaCap, tip: { title: T('ui.mana'), text: T('ui.mana.of', { n: full(god.mana), cap: full(god.manaCap) }), note: T(god.mana >= god.manaCap ? 'ui.mana.full' : 'ui.mana.note') } });
      out.push({ id: 'tribute', icon: 'tribute', text: short(god.tribute), tip: { title: T('ui.tribute'), text: full(god.tribute), note: T('ui.tribute.note') }, shop: god.canUnlock });
      return out;
    },
    /** Much to read in the first row of a phone: smaller there */
    long() { return this.plates.slice(0, 2).flat().reduce((n, c) => n + c.text.split('/')[0].length, 0) > LONG; },
    /** How much there is to read on the left of the time in the middle: '', 'tight', 'tighter' (hud.css) */
    tight() { const n = this.plates.slice(0, 2).flat().reduce((k, c) => k + c.text.length + (c.trend ? 1 : 0), 0); return n > TIGHTER ? 'tight tighter' : n > TIGHT ? 'tight' : ''; },
    /** Three plates: what lies in store, the people, the powers */
    plates() { return PLATES.map((ids) => this.chips.filter((c) => ids.includes(c.id))).filter((l) => l.length); },
  },
  /** On a wide picture the tasks begin where the powers end (hud.css). More room is made at once, less only when it has lasted: a button that trembles is hard to hit */
  mounted() {
    const el = this.$el.querySelector('.powers'), { style } = this.$el.parentElement, wide = () => el.getBoundingClientRect().width;
    let room = 0;
    const set = () => { this.less = clearTimeout(this.less); const w = wide(); if (w) style.setProperty('--powers', `${room = w}px`); };
    this.sizes = new ResizeObserver(() => { if (wide() >= room) set(); else this.less ??= setTimeout(set, LESS_MS); });
    this.sizes.observe(el);
    // another picture, another measure
    this.anew = () => { room = 0; }; window.addEventListener('resize', this.anew);
  },
  beforeUnmount() { this.sizes.disconnect(); clearTimeout(this.less); window.removeEventListener('resize', this.anew); },
};
</script>

<template>
  <div class="strip" :class="[{ long }, tight]" role="group" :aria-label="$t('ui.strip')">
    <div v-for="(p, i) in plates" :key="p[0].id" class="plate panel" :class="['mana', 'tribute'].includes(p[0].id) ? 'powers' : p[0].id === 'people' ? 'folk' : 'earth'">
      <button v-for="c in p" :key="c.id" v-tip.tap="c.shop ? null : c.tip" class="chip" :class="[`chip-${c.id}`, { bad: c.bad, full: c.full, glint: hud.glint === c.id }]" :data-test="`stat-${c.id}`" :aria-label="`${c.tip.title}: ${c.text}${c.full ? `, ${$t('ui.full')}` : ''}`" @click="c.shop && $emit('shop')">
        <Icon :name="c.icon" /><span class="num">{{ c.text.split('/')[0] }}<i v-if="c.text.includes('/')" class="of">/{{ c.text.split('/')[1] }}</i></span>
        <Icon v-if="c.trend" class="trend" :name="c.trend > 0 ? 'up' : 'down'" />
      </button>
    </div>
  </div>
</template>
