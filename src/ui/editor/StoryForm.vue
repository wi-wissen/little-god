<script>
import { argOf, call, insert, str, withArg, withItem, without } from '../../sim/editor/story.js';
import Glyph from './Glyph.vue';
import StoryCond from './StoryCond.vue';
import StoryDeed from './StoryDeed.vue';
import StoryLine from './StoryLine.vue';
import StoryValue from './StoryValue.vue';
import { FIRST, FORMS, MAIN, PLACES, adviser, condAt, deedsAt, newThen, newWhen } from './storyParts.js';

const INDENT = { quest: '      ', trifle: '       ', event: '      ', objective: '          ', step: '     ', way: '               ', hint: '     ', outro: '    ', intro: '    ' };
/** Inside of a block: its parts one below the other. A way of a quest is a form inside of a form. */
export default {
  name: 'StoryForm',
  components: { Glyph, StoryCond, StoryDeed, StoryLine, StoryValue },
  inject: ['ctx'],
  props: { node: { type: Object, required: true }, side: { type: String, default: '' } },
  emits: ['change'],
  data: () => ({ asked: [] }),
  computed: {
    form() { return FORMS[this.node.name]; },
    shown() { return this.form.filter(([k, how]) => MAIN[this.node.name].includes(k) || this.asked.includes(k) || (how === 'deeds' ? this.deeds.length : this.value(k))); },
    more() { return this.form.filter((f) => !this.shown.includes(f)); },
    deeds() { return deedsAt(this.node); },
  },
  methods: {
    value(k) { if (k === 'condition') { const i = condAt(this.node); return i < 0 ? null : this.node.items[i].node; } return argOf(this.node, k, PLACES[this.node.name]); },
    out(n) { this.$emit('change', n); },
    set(k, v) {
      const { node: n } = this;
      if (k === 'condition') { const i = condAt(n); this.out(i >= 0 ? (v ? withItem(n, i, v) : without(n, i)) : insert(n, FIRST[n.name], { node: v })); return; }
      this.out(withArg(n, k, v, PLACES[n.name], INDENT[n.name]));
    },
    begin(k, how) {
      if (how === 'cond') this.set(k, newWhen('after', this.ctx)); else if (how === 'place') this.set(k, str('town')); else if (how === 'time') this.set(k, str('1m'));
      else if (how === 'way') this.set(k, call('way', [newWhen('near', this.ctx), newThen('give_tribute', this.ctx)])); else this.asked.push(k);
    },
    setDeed(i, v) { this.out(withItem(this.node, i, v)); },
    dropDeed(i) { this.out(without(this.node, i)); },
    addDeed() { const { node: n, deeds } = this, c = condAt(n); this.out(insert(n, deeds.length ? deeds.at(-1) + 1 : c >= 0 ? c + 1 : Math.min(FIRST[n.name], n.items.length), { node: newThen('give_tribute', this.ctx) })); },
    label(k) { return this.$t(`story.part.${this.node.name}.${k}`); },
    who(k) { return k === 'advice' ? adviser(this.side) : ''; },
    // ---------- scenes: several lines one after the other ----------
    linesOf(v) { return v?.t === 'list' ? v.items.map((o) => o.node) : v ? [v] : []; },
    setScene(k, list) { this.set(k, list.length ? { t: 'list', open: '[', end: '', items: list.map((node, i) => ({ key: '', node, gap: i ? '\n          ' : '', after: '' })) } : null); },
    sceneLine(k, i, v) { const old = this.value(k), list = this.linesOf(old); if (v && old.t === 'list') this.set(k, withItem(old, i, v)); else this.setScene(k, v ? list.map((o, n) => (n === i ? v : o)) : list.filter((_, n) => n !== i)); },
    introLine(i, v) { this.out(v ? withItem(this.node, i, v) : without(this.node, i)); },
    fresh(side) { return call('line', [str(adviser(side) || 'mira'), str('…'), str('…')]); },
    moreIntro() { const n = insert(this.node, this.node.items.length, { node: this.fresh('') }, '\n    '); this.out(n); },
  },
};
</script>

<template>
  <div class="st-form" :class="side">
    <template v-for="[k, how] in shown" :key="k">
      <section v-if="how === 'way'" class="st-way" :class="k" :data-test="`st-${k}`">
        <h4><Glyph :name="k === 'good' ? 'feather' : 'ember'" />{{ label(k) }}<button v-if="value(k)" class="square plain" :aria-label="$t('story.dropWay')" @click="set(k, null)"><Glyph name="close" /></button></h4>
        <StoryForm v-if="value(k)?.name === 'way'" :node="value(k)" :side="k" @change="set(k, $event)" />
        <button v-else @click="begin(k, how)"><Glyph name="plus" />{{ $t('story.addWay') }}</button>
      </section>
      <div v-else class="st-part" :class="how">
        <span class="st-label">{{ label(k) }}</span>
        <div class="st-what">
          <template v-if="how === 'cond'"><StoryCond v-if="value(k)" :node="value(k)" :removable="k !== 'condition' || node.name === 'event'" @change="set(k, $event)" @remove="set(k, null)" /><button v-else class="plain st-small" @click="begin(k, how)"><Glyph name="plus" />{{ $t(`story.add.${k === 'when' ? 'when' : 'condition'}`) }}</button></template>
          <template v-else-if="how === 'deeds'">
            <StoryDeed v-for="i in deeds" :key="i" :node="node.items[i].node" @change="setDeed(i, $event)" @remove="dropDeed(i)" />
            <button class="plain st-small" data-test="st-deed-more" @click="addDeed"><Glyph name="plus" />{{ $t('story.moreDeed') }}</button>
          </template>
          <StoryLine v-else-if="how === 'line' || how === 'text'" :node="value(k)" :kind="how" :label="label(k)" :speaker="who(k)" @change="set(k, $event)" />
          <template v-else-if="how === 'lines'">
            <StoryLine v-for="(o, i) in node.items" :key="i" :node="o.node" :label="label(k)" @change="introLine(i, $event)" />
            <button class="plain st-small" @click="moreIntro"><Glyph name="plus" />{{ $t('story.moreLine') }}</button>
          </template>
          <template v-else-if="how === 'scene'">
            <StoryLine v-for="(l, i) in linesOf(value(k))" :key="i" :node="l" :label="label(k)" @change="sceneLine(k, i, $event)" />
            <button class="plain st-small" @click="setScene(k, [...linesOf(value(k)), fresh(k)])"><Glyph name="plus" />{{ $t('story.moreLine') }}</button>
          </template>
          <StoryValue v-else :node="value(k)" :kind="how" :label="label(k)" :maybe="how !== 'row'" @change="set(k, $event)" />
        </div>
      </div>
    </template>
    <div v-if="more.length" class="st-more"><button v-for="[k, how] in more" :key="k" class="plain st-small" @click="begin(k, how)"><Glyph name="plus" />{{ label(k) }}</button></div>
  </div>
</template>
