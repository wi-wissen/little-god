<script>
import { parse, print } from '../../sim/editor/story.js';
import Glyph from './Glyph.vue';
import StoryCommand from './StoryCommand.vue';
import StoryLine from './StoryLine.vue';
import { THENS, argsOf, newThen } from './storyParts.js';

/** One deed: what happens then */
export default {
  name: 'StoryDeed',
  components: { Glyph, StoryCommand, StoryLine },
  inject: ['ctx'],
  props: { node: { type: Object, required: true } },
  emits: ['change', 'remove'],
  data: () => ({ thens: THENS, wrong: false }),
  computed: {
    /** say("l2.e1") names a line of the campaign and stays code */
    known() { const n = this.node; return n.t === 'call' && (n.name === 'say' ? n.items.length === 3 : !!argsOf(n.name)); },
    options() { return this.thens.includes(this.node.name) ? this.thens : [...this.thens, this.node.name]; },
    code() { return print(this.node); },
  },
  methods: {
    turn(name) { this.$emit('change', newThen(name, this.ctx)); },
    raw(e) { const n = parse(e.target.value); this.wrong = !n || n.t !== 'call'; if (!this.wrong) this.$emit('change', n); },
  },
};
</script>

<template>
  <div class="st-deed">
    <div class="st-row">
      <template v-if="known"><select class="st-kind" :value="node.name" :aria-label="$t('story.deed')" data-test="st-then" @change="turn($event.target.value)"><option v-for="n in options" :key="n" :value="n">{{ $t(`story.do.${n}`) }}</option></select><StoryCommand v-if="node.name !== 'say'" :node="node" @change="$emit('change', $event)" /></template>
      <input v-else class="st-code" :class="{ wrong }" :value="code" :aria-label="$t('story.code')" spellcheck="false" autocapitalize="off" @change="raw">
      <button class="square plain st-out" :aria-label="$t('story.dropDeed')" @click="$emit('remove')"><Glyph name="close" /></button>
    </div>
    <StoryLine v-if="known && node.name === 'say'" :node="node" kind="say" :label="$t('story.do.say')" @change="$event && $emit('change', $event)" />
  </div>
</template>
