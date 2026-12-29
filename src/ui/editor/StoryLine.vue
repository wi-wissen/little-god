<script>
import { argOf, call, str, withArg } from '../../sim/editor/story.js';
import StoryValue from './StoryValue.vue';
import { wordsOf } from './storyParts.js';

const LANGS = ['de', 'en'], EMPTY = '…';
/** What somebody says, or a title: in both languages. Whoever only writes one gets it for the other language as well. */
export default {
  name: 'StoryLine',
  components: { StoryValue },
  props: { node: { type: Object, default: null }, kind: { type: String, default: 'line' }, label: { type: String, default: '' }, speaker: { type: String, default: '' } },
  emits: ['change'],
  computed: {
    order() { return this.kind === 'text' ? ['de', 'en'] : ['who', 'de', 'en']; },
    /** The language of the player first */
    langs() { return this.$i18n.lang === 'en' ? ['en', 'de'] : LANGS; },
    who() { return this.node ? argOf(this.node, 'who', this.order) : null; },
    /** Somebody has put together the words by code */
    odd() { return !!this.node && (this.node.t !== 'call' || LANGS.some((l) => argOf(this.node, l, this.order)?.t !== 'str')); },
  },
  methods: {
    shown(lang) { const v = this.node ? wordsOf(this.node, lang) : '', other = this.node ? wordsOf(this.node, this.langs[0]) : ''; return v === EMPTY || (lang !== this.langs[0] && v === other) ? '' : v; },
    say(lang, e) {
      const v = e.target.value.trim(), first = lang === this.langs[0], other = this.shown(first ? this.langs[1] : this.langs[0]);
      const both = first ? { [lang]: v || other, [this.langs[1]]: other || v } : { [lang]: v || other, [this.langs[0]]: other || v };
      if (!both.de) { this.$emit('change', this.kind === 'say' ? this.fill(EMPTY, EMPTY) : null); return; }
      this.$emit('change', this.fill(both.de, both.en));
    },
    fill(de, en) {
      if (!this.node) return call(this.kind === 'text' ? 'text' : 'line', [...(this.kind === 'text' ? [] : [str(this.speaker || 'mira')]), str(de), str(en)]);
      let n = this.node;
      if (wordsOf(n, 'de') !== de) n = withArg(n, 'de', str(de), this.order);
      if (wordsOf(n, 'en') !== en) n = withArg(n, 'en', str(en), this.order);
      return n;
    },
    speak(v) { if (v && this.node) this.$emit('change', withArg(this.node, 'who', v, this.order)); },
  },
};
</script>

<template>
  <div class="st-line" :class="kind">
    <template v-if="!odd">
      <StoryValue v-if="kind !== 'text' && node && !speaker" :node="who" kind="speaker" :label="$t('story.speaker')" @change="speak" />
      <textarea v-for="(l, i) in langs" :key="l" :value="shown(l)" rows="1" maxlength="600" :class="{ second: i }" :lang="l" :aria-label="`${label} (${$t(`story.lang.${l}`)})`" :placeholder="$t(i ? `story.other.${l}` : kind === 'text' ? 'story.titleHere' : 'story.lineHere')" :data-test="`st-text-${l}`" @change="say(l, $event)" />
    </template>
    <p v-else class="note">{{ $t('story.oddLine') }}</p>
  </div>
</template>
