<script>
import { indexOf, num, str, withArg, withItem, without } from '../../sim/editor/story.js';
import { has } from '../../i18n/index.js';
import Glyph from './Glyph.vue';
import StoryValue from './StoryValue.vue';
import { FILTERS, argsOf, orderOf } from './storyParts.js';

/** Words between the fields; the name of a command already says it for these */
const SILENT = new Set(['gone', 'settle', 'done', 'after', 'held', 'there', 'remove', 'look_at', 'unlock', 'unlock_miracle', 'height', 'truce', 'delay_attack', 'set_stance', 'stance', 'set_job', 'add_favour', 'add_fear']), WORDS = new Set(['town', 'place', 'metres', 'to', 'who', 'start', 'percent', 'most', 'take', 'time', 'tag']);
/** The arguments of one condition or deed in a row */
export default {
  name: 'StoryCommand',
  components: { Glyph, StoryValue },
  props: { node: { type: Object, required: true } },
  emits: ['change'],
  computed: {
    fields() { return (argsOf(this.node.name) ?? []).filter((a) => !['condition', 'value'].includes(a.kind)).map((a) => ({ ...a, node: this.node.items[indexOf(this.node, a.name, orderOf(this.node.name))]?.node ?? null })).filter((a) => !a.maybe || a.node); },
    /** Filters of count(…) and at=, r= */
    named() { const plain = new Set(orderOf(this.node.name)); return this.node.items.flatMap((o, i) => (o.key && !plain.has(o.key) ? [{ i, name: o.key, kind: o.key === 'at' ? 'place' : o.key === 'r' ? 'metres' : FILTERS[o.key.replace(/_$/, '')] ?? 'word', node: o.node }] : [])); },
    places() { return ['built', 'count'].includes(this.node.name) && indexOf(this.node, 'at') < 0; },
  },
  methods: {
    word(a) { return WORDS.has(a.name) && !SILENT.has(this.node.name) ? this.$t(`story.w.${a.name}`) : ''; },
    label(name) { return has(`story.arg.${name}`) ? this.$t(`story.arg.${name}`) : name; },
    set(a, v) { this.$emit('change', withArg(this.node, a.name, v, orderOf(this.node.name))); },
    setNamed(f, v) { this.$emit('change', v ? withItem(this.node, f.i, v) : without(this.node, f.i)); },
    around() { this.$emit('change', withArg(withArg(this.node, 'at', str('town')), 'r', num(20))); },
    /** at= and r= belong together */
    drop(f) { let n = without(this.node, f.i); if (f.name === 'at') n = withArg(n, 'r', null); this.$emit('change', n); },
  },
};
</script>

<template>
  <span v-for="a in fields" :key="a.name" class="st-arg"><i v-if="word(a)">{{ word(a) }}</i><StoryValue :node="a.node" :kind="a.kind" :label="label(a.name)" :maybe="a.maybe" @change="set(a, $event)" /></span>
  <span v-for="f in named" :key="f.name" class="st-arg"><i>{{ f.name === 'at' ? $t('story.w.place') : f.name === 'r' ? $t('story.w.metres') : `${label(f.name)}:` }}</i><StoryValue :node="f.node" :kind="f.kind" :label="label(f.name)" @change="setNamed(f, $event)" /><button v-if="f.name !== 'r'" class="square plain" :aria-label="$t('story.dropFilter')" @click="drop(f)"><Glyph name="close" /></button></span>
  <button v-if="places" class="plain st-small" @click="around"><Glyph name="place" />{{ $t('story.around') }}</button>
</template>
