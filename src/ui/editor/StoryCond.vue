<script>
import { call, insert, num, parse, print, withItem, without } from '../../sim/editor/story.js';
import Glyph from './Glyph.vue';
import StoryCommand from './StoryCommand.vue';
import StoryValue from './StoryValue.vue';
import { GROUPS, WHENS, YES, argsOf, newWhen } from './storyParts.js';

const SIGNS = ['>=', '<=', '==', '>', '<', '!='];
/** A condition: a question with its comparison, a group of them, or „not“. Works on the tree and hands a new tree up. */
export default {
  name: 'StoryCond',
  components: { Glyph, StoryCommand, StoryValue },
  inject: ['ctx'],
  props: { node: { type: Object, required: true }, removable: Boolean, depth: { type: Number, default: 0 } },
  emits: ['change', 'remove'],
  data: () => ({ whens: WHENS, signs: SIGNS, groups: GROUPS, wrong: false }),
  computed: {
    not() { return this.node.t === 'not'; },
    inner() { return this.not ? this.node.a : this.node; },
    /** The question itself: alone or on the left of a comparison */
    ask() { const n = this.inner; return n.t === 'call' ? n : n.t === 'op' && SIGNS.includes(n.op) && n.a.t === 'call' ? n.a : null; },
    compare() { return this.inner.t === 'op' ? this.inner : null; },
    known() { return !!this.ask && (this.group || !!argsOf(this.ask.name)); },
    group() { return !this.compare && !!this.ask && GROUPS.includes(this.ask.name); },
    /** Yes or no is enough for these, as long as nothing else is asked: null, true, false */
    yes() {
      const { ask: a, compare: c } = this;
      if (!a || !YES.has(a.name)) return null;
      if (!c) return true;
      return c.b.t === 'num' && ((c.op === '==' && c.b.v === 1) || (c.op === '>=' && c.b.v === 1)) ? true : c.b.t === 'num' && ((c.op === '==' && c.b.v === 0) || (c.op === '<' && c.b.v === 1)) ? false : null;
    },
    wrap() { return ['lasting', 'gained'].includes(this.ask?.name) ? this.ask.name : ''; },
    options() { return this.known && !this.whens.includes(this.ask.name) ? [...this.whens, this.ask.name] : this.whens; },
    code() { return print(this.inner); },
    /** Comparisons and yes or no can be turned round without a „not“ */
    turnable() { return !this.compare && this.yes === null && !!this.ask; },
    /** What the question is compared with */
    unit() { return ['since', 'open_for', 'idle', 'time'].includes(this.ask?.name) ? 'time' : 'number'; },
  },
  methods: {
    put(n) { this.wrong = false; this.$emit('change', this.not ? { ...this.node, a: n } : n); },
    /** Another question instead of the old one */
    turn(name) {
      if (name === 'code') return;
      if (GROUPS.includes(name)) { this.put(this.group ? { ...this.ask, name } : call(name, [this.inner, newWhen('night', this.ctx)])); return; }
      this.put(newWhen(name, this.ctx));
    },
    setAsk(n) { this.put(this.compare ? { ...this.compare, a: n } : n); },
    setYes(v) { const op = { t: 'op', op: '==', a: this.ask, b: num(0), g1: ' ', g2: ' ' }; this.put(v ? this.ask : op); },
    setSign(op) { this.put({ ...this.compare, op }); },
    setValue(b) { if (b) this.put({ ...this.compare, b }); },
    withSign() { this.put({ t: 'op', op: '>=', a: this.ask, b: num(1), g1: ' ', g2: ' ' }); },
    flip() { this.$emit('change', this.not ? this.node.a : { t: 'not', g: ' ', a: this.node }); },
    item(i, n) { this.put(withItem(this.ask, i, n)); },
    drop(i) { const n = without(this.ask, i); this.put(n.items.length === 1 ? n.items[0].node : n); },
    more() { this.put(insert(this.ask, this.ask.items.length, { node: newWhen('after', this.ctx) })); },
    raw(e) { const n = parse(e.target.value); this.wrong = !n; if (n) this.put(n); },
  },
};
</script>

<template>
  <div class="st-cond" :class="{ group, not }">
    <div class="st-row">
      <button v-if="not || turnable" class="st-not" :class="{ plain: !not }" :aria-pressed="not" @click="flip"><Glyph v-if="!not" name="plus" />{{ $t('story.not') }}</button>
      <template v-if="known">
        <select class="st-kind" :value="ask.name" :aria-label="$t('story.condition')" data-test="st-when" @change="turn($event.target.value)"><option v-for="w in options" :key="w" :value="w">{{ $t(`story.if.${w}`) }}</option></select>
        <template v-if="!group">
          <StoryCommand v-if="!wrap" :node="ask" @change="setAsk" />
          <StoryValue v-if="wrap === 'lasting' && ask.items[1]" :node="ask.items[1].node" kind="time" :label="$t('story.arg.time')" @change="$event && setAsk({ ...ask, items: ask.items.map((o, i) => (i === 1 ? { ...o, node: $event } : o)) })" />
          <span v-if="yes !== null" class="st-yes" role="group"><button :aria-pressed="yes" @click="setYes(true)">{{ $t('story.yes') }}</button><button :aria-pressed="!yes" @click="setYes(false)">{{ $t('story.no') }}</button></span>
          <span v-else-if="compare" class="st-arg"><select :value="compare.op" :aria-label="$t('story.compare')" @change="setSign($event.target.value)"><option v-for="s in signs" :key="s" :value="s">{{ $t(`story.sign.${s}`) }}</option></select><StoryValue :node="compare.b" :kind="unit" :label="$t('story.arg.number')" @change="setValue" /></span>
          <button v-else-if="!['done', 'after', 'lasting'].includes(ask.name)" class="plain st-small" @click="withSign">{{ $t('story.howMany') }}</button>
        </template>
      </template>
      <input v-else class="st-code" :class="{ wrong }" :value="code" :aria-label="$t('story.code')" spellcheck="false" autocapitalize="off" @change="raw">
      <button v-if="removable" class="square plain st-out" :aria-label="$t('story.dropCondition')" @click="$emit('remove')"><Glyph name="close" /></button>
    </div>
    <StoryCond v-if="known && wrap && ask.items[0]" :node="ask.items[0].node" :depth="depth + 1" @change="setAsk({ ...ask, items: ask.items.map((o, i) => (i ? o : { ...o, node: $event })) })" />
    <template v-if="known && group">
      <StoryCond v-for="(o, i) in ask.items" :key="i" :node="o.node" :removable="ask.items.length > 1" :depth="depth + 1" @change="item(i, $event)" @remove="drop(i)" />
      <button class="plain st-small" data-test="st-cond-more" @click="more"><Glyph name="plus" />{{ $t('story.moreCondition') }}</button>
    </template>
  </div>
</template>
