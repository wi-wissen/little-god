<script>
import { num, parse, print, str } from '../../sim/editor/story.js';
import Glyph from './Glyph.vue';
import { PICKS, choices } from './storyParts.js';

const NUMBERS = new Set(['number', 'metres', 'people', 'amount', 'load', 'percent']), SPAN = /^(\d+)([ms])$/;
/** One argument: a choice, a number, a time or a word. What fits none of these is shown as the bit of code it is. */
export default {
  name: 'StoryValue',
  components: { Glyph },
  inject: ['ctx'],
  props: { node: { type: Object, default: null }, kind: { type: String, required: true }, label: { type: String, default: '' }, maybe: Boolean },
  emits: ['change'],
  data: () => ({ wrong: false }),
  computed: {
    list() { return choices(this.kind, this.ctx); },
    /** '' | choice | number | time | word | code */
    way() {
      const { node: n, kind } = this;
      if (kind === 'time') return !n || (n.t === 'str' && SPAN.test(n.v)) || (n.t === 'num' && n.v >= 0) ? 'time' : 'code';
      if (NUMBERS.has(kind)) return !n || n.t === 'num' ? 'number' : n.t === 'str' && SPAN.test(n.v) ? 'time' : 'code';
      if (this.list) return !n || (n.t === 'str' && !n.v.includes('|')) || (kind === 'god' && n.t === 'num') ? 'choice' : 'code';
      return !n || n.t === 'str' ? 'word' : 'code';
    },
    value() { return this.node ? this.node.v ?? '' : ''; },
    options() { const { list, value: v } = this; return v === '' || list.some((o) => o.value === String(v)) ? list : [...list, { value: String(v), label: String(v) }]; },
    span() { const m = this.node?.t === 'str' ? SPAN.exec(this.node.v) : null; return m ? { n: Number(m[1]), unit: m[2] } : { n: this.node ? this.node.v : '', unit: 's' }; },
    code() { return this.node ? print(this.node) : ''; },
    picks() { return PICKS.has(this.kind); },
  },
  methods: {
    put(node) { this.wrong = false; this.$emit('change', node); },
    choose(v) { this.put(v === '' ? null : str(v)); },
    number(e) { const v = Number(e.target.value.replace(',', '.')); if (e.target.value.trim() === '' && this.maybe) this.put(null); else if (Number.isFinite(v) && e.target.value.trim() !== '') this.put(num(Math.round(v))); else e.target.value = this.value; },
    time(n, unit) { const v = Math.round(Number(n)); if (n === '' && this.maybe) this.put(null); else if (v >= 0 && v < 1e6 && n !== '') this.put(str(`${v}${unit}`)); },
    word(e) { const v = e.target.value.trim(); if (/^[\w.:|]+$/.test(v)) this.put(str(v)); else if (!v && this.maybe) this.put(null); else e.target.value = this.value; },
    raw(e) { const n = parse(e.target.value); this.wrong = !n; if (n) this.put(n); },
    show() { this.ctx.pick(this.kind, (name) => this.put(str(name))); },
  },
};
</script>

<template>
  <span class="st-value" :class="way">
    <template v-if="way === 'choice'"><select :value="String(value)" :aria-label="label" @change="choose($event.target.value)"><option v-if="maybe || value === ''" value="">{{ $t('story.none') }}</option><option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option></select><button v-if="picks" class="square plain" data-test="st-pick" :aria-label="$t('story.pick')" @click="show"><Glyph name="place" /></button></template>
    <input v-else-if="way === 'number'" class="num" inputmode="numeric" :value="value" :aria-label="label" @change="number">
    <template v-else-if="way === 'time'"><input class="num" inputmode="numeric" :value="span.n" :aria-label="label" @change="time($event.target.value, span.unit)"><select :value="span.unit" :aria-label="$t('story.unit')" @change="time(span.n, $event.target.value)"><option value="s">{{ $t('story.seconds') }}</option><option value="m">{{ $t('story.minutes') }}</option></select></template>
    <input v-else-if="way === 'word'" :value="value" :aria-label="label" maxlength="60" @change="word">
    <input v-else class="st-code" :class="{ wrong }" :value="code" :aria-label="label || $t('story.code')" spellcheck="false" autocapitalize="off" @change="raw">
  </span>
</template>
