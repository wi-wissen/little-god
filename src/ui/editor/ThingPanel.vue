<script>
import { MINDS } from '../../sim/data/rival.js';
import { ANIMALS, HERD } from '../../sim/data/animals.js';
import { STEP_TURN, canTurn, nameFrom } from '../../sim/editor/edit.js';
import { SIZES } from '../../sim/editor/plans.js';
import { PEOPLES, RELICS, SPECIES } from '../../sim/editor/world.js';
import Glyph from './Glyph.vue';
import { nameOf } from './worlds.js';

/** More people than this is for our own lands */
const MOST = 60;
/** The selected thing: what can be said about it. */
export default {
  name: 'ThingPanel',
  components: { Glyph },
  props: { thing: { type: Object, required: true } },
  emits: ['change', 'turn', 'remove', 'close'],
  data: () => ({ peoples: PEOPLES, sizes: SIZES, minds: Object.keys(MINDS), relics: RELICS, step: STEP_TURN, wrong: false }),
  computed: {
    what() { const { kind, god, species, type } = this.thing; return kind === 'town' ? (god === 0 ? 'home' : god > 0 ? 'rival' : 'village') : kind === 'herd' ? species : kind === 'prop' ? type : kind; },
    name() { return nameOf(this.thing.name); },
    kinds() { return this.thing.kind === 'tree' ? SPECIES : this.thing.kind === 'herd' ? Object.keys(ANIMALS) : null; },
    most() { return this.thing.kind === 'town' ? Math.max(MOST, this.thing.n) : HERD.most; },
    /** Trees and rocks: how large, permille */
    span() { return { tree: [300, 1000], rock: [400, 1600] }[this.thing.kind]; },
    /** What towns of our own lands have besides: it stays with them and moves along. */
    holds() { const { thing: o } = this, list = ['walls', 'armies', 'folk'].filter((k) => o[k]?.length).map((k) => this.$t(`editor.holds.${k}`, { n: o[k].length })); return list.length ? this.$t('editor.holds', { list: list.join(', ') }) : ''; },
    turns() { return canTurn(this.thing); },
  },
  watch: { 'thing.id'() { this.wrong = false; } },
  methods: {
    set(patch) { this.$emit('change', patch); },
    rename(e) { const { value } = e.target; if (value === this.name) return; const name = nameFrom(value); this.wrong = !name; if (name) this.set({ name }); else e.target.value = this.name; },
    count(by) { const n = Math.max(1, Math.min(this.most, this.thing.n + by)); if (n !== this.thing.n) this.set({ n }); },
  },
};
</script>

<template>
  <section class="ed-thing panel" data-test="ed-thing" :aria-label="$t(`editor.tool.${what}`)">
    <header><Glyph :name="what" /><h2>{{ $t(`editor.tool.${what}`) }}</h2><button class="square plain" :aria-label="$t('editor.close')" @click="$emit('close')"><Glyph name="close" /></button></header>
    <label v-if="thing.name" class="ed-field"><span>{{ $t('editor.name') }}</span><input :key="thing.id + name" :value="name" maxlength="30" data-test="ed-name" @change="rename" @keydown.enter="$event.target.blur()"></label>
    <p v-if="wrong" class="lacking" role="alert">{{ $t('editor.nameWrong') }}</p>
    <template v-if="thing.kind === 'town'">
      <label class="ed-field"><span>{{ $t('editor.people') }}</span><select :value="thing.people" @change="set({ people: $event.target.value })"><option v-for="p in peoples" :key="p" :value="p">{{ $t(`editor.people.${p}`) }}</option></select></label>
      <div class="ed-pick" role="group" :aria-label="$t('editor.size')"><span>{{ $t('editor.size') }}</span><div class="row"><button v-for="s in sizes" :key="s" :aria-pressed="!thing.buildings && thing.size === s" :data-test="`ed-thing-${s}`" @click="set({ size: s })">{{ $t(`editor.size.${s}`) }}</button></div></div>
      <p v-if="thing.buildings" class="note">{{ $t('editor.ownPlan', { n: thing.buildings.length + 1 }) }}</p>
      <p v-if="holds" class="note" data-test="ed-holds">{{ holds }}</p>
      <template v-if="thing.god > 0">
        <button :aria-pressed="!!thing.seat" data-test="ed-seat" @click="set({ seat: thing.seat ? undefined : 1 })">{{ $t('editor.seat') }}</button>
        <p v-if="thing.seat" class="note">{{ $t('editor.seat.text') }}</p>
        <label class="ed-field"><span>{{ $t('skirmish.mind') }}</span><select :value="thing.mind" @change="set({ mind: $event.target.value })"><option v-if="!thing.mind" value="">{{ $t('editor.mind.story') }}</option><option v-for="m in minds" :key="m" :value="m">{{ $t(`menu.mind.${m}`) }}</option></select></label>
        <label class="ed-field"><span>{{ $t('skirmish.skill') }}</span><select :value="thing.skill" @change="set({ skill: Number($event.target.value) })"><option v-for="s in 3" :key="s" :value="s - 1">{{ $t(`skill.${s - 1}`) }}</option></select></label>
      </template>
    </template>
    <label v-if="kinds" class="ed-field"><span>{{ $t('editor.species') }}</span><select :value="thing.species" @change="set({ species: $event.target.value })"><option v-for="s in kinds" :key="s" :value="s">{{ $t(thing.kind === 'herd' ? `editor.tool.${s}` : `editor.species.${s}`) }}</option></select></label>
    <label v-if="thing.kind === 'relic'" class="ed-field"><span>{{ $t('editor.which') }}</span><select :value="thing.relic" @change="set({ relic: $event.target.value })"><option v-for="r in relics" :key="r" :value="r">{{ $t(`editor.relic.${r}`) }}</option></select></label>
    <div v-if="thing.n" class="ed-field" role="group" :aria-label="$t(thing.kind === 'town' ? 'editor.n' : 'editor.animals')"><span>{{ $t(thing.kind === 'town' ? 'editor.n' : 'editor.animals') }}</span><div class="ed-count"><button class="square" :aria-label="$t('editor.less')" @click="count(-1)"><Glyph name="minus" /></button><b class="num" data-test="ed-n">{{ thing.n }}</b><button class="square" :aria-label="$t('editor.more')" @click="count(1)"><Glyph name="plus" /></button></div></div>
    <label v-if="span" class="ed-range"><span>{{ $t('editor.size') }}</span><input type="range" :min="span[0]" :max="span[1]" step="50" :value="thing.size" @change="set({ size: Number($event.target.value) })"></label>
    <div class="row ed-acts">
      <template v-if="turns"><button class="square" data-test="ed-left" :aria-label="$t('editor.left')" @click="$emit('turn', step)"><Glyph name="left" /></button><button class="square" data-test="ed-right" :aria-label="$t('editor.right')" @click="$emit('turn', -step)"><Glyph name="right" /></button></template>
      <button class="ed-del" data-test="ed-remove" @click="$emit('remove')"><Glyph name="trash" />{{ $t('editor.remove') }}</button>
    </div>
    <p class="note">{{ $t('editor.moveNote') }}</p>
  </section>
</template>
